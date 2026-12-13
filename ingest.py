# Builds the search library. Owner: Engineer 1
# Step 1: Load the SDC documents listed in sources.csv (web pages + files in data/)
# Step 2: Chunk them into passages
# Step 3: Embed each passage with the Hugging Face model
# Step 4: Store everything in Chroma (chroma_db/)

import csv
import re
import shutil
from pathlib import Path

import requests
from bs4 import BeautifulSoup
from langchain_community.document_loaders import BSHTMLLoader, PyPDFLoader, TextLoader
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma

DATA_DIR = Path("data")
SOURCES_CSV = Path("sources.csv")
PERSIST_DIR = Path("chroma_db")
CACHE_DIR = DATA_DIR / ".cache"   # last known-good text for each fetched URL
SKIPPED_CSV = Path("skipped_file.csv")

LOADERS_BY_SUFFIX = {
    ".pdf": PyPDFLoader,
    ".html": BSHTMLLoader,
    ".htm": BSHTMLLoader,
    ".txt": TextLoader,
}

# tried in order; first container with real content wins over nav/footer boilerplate
CONTENT_SELECTORS = ("main", "article", "div#main", "div#main-content")


def extract_main_text(html):
    soup = BeautifulSoup(html, "html.parser")
    for selector in CONTENT_SELECTORS:
        tag = soup.select_one(selector)
        if tag and len(tag.get_text(strip=True)) > 200:
            return tag.get_text()
    return soup.get_text()


def normalize_text(text):
    # collapse runs of blank lines so chunking doesn't waste space on whitespace
    lines = []
    blank_lines = 0
    for line in text.splitlines():
        line = line.strip()
        if line:
            lines.append(line)
            blank_lines = 0
        elif blank_lines < 2:
            lines.append("")
            blank_lines += 1
    return "\n".join(lines).strip()


def looks_blocked(text):
    # Cloudflare/bot-challenge pages ("Just a moment...") return tiny, JS-only HTML
    return len(text.strip()) < 200 or "just a moment" in text.lower()


def cache_path_for(url):
    return CACHE_DIR / (re.sub(r"[^a-zA-Z0-9]+", "_", url).strip("_")[:120] + ".txt")


# Loads Individual Source. Returns (docs, skip_reason) - skip_reason is None on success
def load_source(title, link, source_url=None):
    if link.startswith("http://") or link.startswith("https://"):
        if link.lower().split("?")[0].endswith(".pdf"):
            # a remote PDF, not an HTML page - the HTML text extractor below would just see raw PDF bytes
            docs = PyPDFLoader(link).load()
            for doc in docs:
                doc.page_content = normalize_text(doc.page_content)
                doc.metadata["title"] = title
                if source_url:
                    doc.metadata["source"] = source_url
            return docs, None
        cache_path = cache_path_for(link)
        try:
            response = requests.get(link, timeout=15)
            response.raise_for_status()   # a 404/500 error page is not real content
            response.encoding = response.apparent_encoding   # avoid mojibake when the server omits/misstates charset
            text = normalize_text(extract_main_text(response.text))
        except requests.RequestException as e:
            text = ""
            print(f"Warning: '{title}' fetch failed ({e})")
        if looks_blocked(text):
            if cache_path.exists():
                print(f"Warning: '{title}' looks blocked (bot challenge?) - using last known-good cached copy")
                text = cache_path.read_text(encoding="utf-8")
            else:
                reason = "fetch looks blocked (bot challenge?) and no cached copy to fall back on"
                print(f"Skipping '{title}': {reason}")
                return [], reason
        else:
            CACHE_DIR.mkdir(parents=True, exist_ok=True)
            cache_path.write_text(text, encoding="utf-8")
        docs = [Document(page_content=text, metadata={"source": link})]
    else:
        path = DATA_DIR / link
        loader_cls = LOADERS_BY_SUFFIX.get(path.suffix.lower())
        if not path.exists():
            reason = f"file not found at {path}"
            print(f"Skipping '{title}': {reason}")
            return [], reason
        if loader_cls is None:
            reason = f"unsupported file type {path.suffix}"
            print(f"Skipping '{title}': {reason}")
            return [], reason
        docs = loader_cls(str(path)).load()
        for doc in docs:
            doc.page_content = normalize_text(doc.page_content)

    for doc in docs:
        doc.metadata["title"] = title
        if source_url:                            # locally-saved snapshot: cite the real page, not the local file
            doc.metadata["source"] = source_url
    return docs, None

# Loads all sources from sources.csv, and records any that were skipped
def load_all_sources():
    docs = []
    skipped = []
    seen_links = set()  # two rows for the same link would otherwise embed the same content twice

    def record_skip(row, title, link, reason):
        skipped.append({
            "title": title,
            "link": link,
            "date_collected": row.get("date_collected", "").strip(),
            "notes": row.get("notes", "").strip(),
            "reason": reason,
        })

    with open(SOURCES_CSV, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            title, link = row["title"].strip(), row["link"].strip()
            source_url = row.get("source_url", "").strip() or None
            if not link:
                continue
            if link in seen_links:
                reason = f"duplicate: '{link}' was already loaded by an earlier row"
                print(f"Skipping '{title}': {reason}")
                record_skip(row, title, link, reason)
                continue
            seen_links.add(link)
            new_docs, skip_reason = load_source(title, link, source_url) # uses previously defined function
            docs.extend(new_docs)
            if skip_reason:
                record_skip(row, title, link, skip_reason)

    with open(SKIPPED_CSV, "w", newline="", encoding="utf-8") as f:   # fresh each run, not accumulated
        writer = csv.DictWriter(f, fieldnames=["title", "link", "date_collected", "reason", "notes"])
        writer.writeheader()
        writer.writerows(skipped)

    return docs


if __name__ == "__main__":
    docs = load_all_sources()                                # 1. load + strip HTML/PDF text

    splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=150)
    chunks = splitter.split_documents(docs)                   # 2. chunk (metadata kept)

    embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")

    if PERSIST_DIR.exists():                                  # rebuild from scratch each run,
        shutil.rmtree(PERSIST_DIR)                             # so old/removed sources don't linger

    db = Chroma.from_documents(chunks, embeddings,             # 3. embed + store
                               persist_directory=str(PERSIST_DIR))

    print(f"Ingested {len(docs)} document(s) -> {len(chunks)} chunk(s) -> {PERSIST_DIR}/")
