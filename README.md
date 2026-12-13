# SDC Accommodations Chatbot

A chatbot that answers UC Davis students' questions about Student Disability Center accommodations, using official SDC documents and showing its sources.

Built by AI Student Collective @ UC Davis, Fall 2026.

## How it works
1. `ingest.py` loads, chunks and embeds the SDC documents into a Chroma database.
2. `app.py` finds the most relevant passages for a question, sends them to Gemini, and shows the answer with sources in a web chat window (plain HTML/CSS/JS, served over HTTP).

## Files
- `data/` – SDC documents
- `sources.csv` – where each document came from
- `ingest.py` – builds the search library
- `app.py` – the chatbot
- `static/` – the web chat window (HTML/CSS/JS)
- `requirements.txt` – libraries to install
- `eval/` – test questions

The API key is never committed. Use Colab Secrets while building, and an environment variable
(e.g. a Render environment variable) when deployed.

## Deploying on Render
1. Push this repo to GitHub, then create a new Blueprint on [Render](https://render.com) pointing at it.
   Render reads `render.yaml` and sets up the web service automatically.
2. In the service's Environment settings, add `GEMINI_API_KEY` with your key (not committed anywhere).
3. Deploy. The build step installs `requirements.txt` and runs `ingest.py` to rebuild `chroma_db/`
   (it isn't committed, since it's rebuilt on every deploy); the start step runs `app.py`, which
   binds to the `$PORT` Render assigns.
