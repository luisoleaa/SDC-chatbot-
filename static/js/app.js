(() => {
  "use strict";

  const root = document.documentElement;
  const chatLog = document.getElementById("chat-log");
  const form = document.getElementById("composer-form");
  const input = document.getElementById("composer-input");
  const sendBtn = document.getElementById("send-btn");
  const micBtn = document.getElementById("mic-btn");
  const themeBtn = document.getElementById("theme-btn");
  const contrastBtn = document.getElementById("contrast-btn");

  // ---- history sent to the backend; mirrors app.py's answer()'s expected shape ----
  let history = [
    { role: "assistant", content: document.querySelector(".msg-text").textContent.trim() },
  ];
  let busy = false;

  // ---------------------------------------------------------------- theme / contrast / text size
  function syncThemeIcon(isDark) {
    themeBtn.querySelector(".icon-moon").style.display = isDark ? "none" : "inline";
    themeBtn.querySelector(".icon-sun").style.display = isDark ? "inline" : "none";
    themeBtn.querySelector(".label-to-dark").style.display = isDark ? "none" : "inline";
    themeBtn.querySelector(".label-to-light").style.display = isDark ? "inline" : "none";
  }

  function setTheme(isDark, persist = true) {
    root.setAttribute("data-theme", isDark ? "dark" : "light");
    themeBtn.setAttribute("aria-pressed", String(isDark));
    syncThemeIcon(isDark);
    if (persist) localStorage.setItem("aggie-theme", isDark ? "dark" : "light");
  }

  function setContrast(isHigh, persist = true) {
    if (isHigh) root.setAttribute("data-contrast", "high");
    else root.removeAttribute("data-contrast");
    contrastBtn.setAttribute("aria-pressed", String(isHigh));
    if (persist) localStorage.setItem("aggie-contrast", isHigh ? "high" : "");
  }

  function setTextSize(size, persist = true) {
    if (size === "default") root.removeAttribute("data-text-size");
    else root.setAttribute("data-text-size", size);
    document.querySelectorAll(".textsize-btn").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.size === size));
    });
    if (persist) localStorage.setItem("aggie-text-size", size);
  }

  themeBtn.addEventListener("click", () => setTheme(root.getAttribute("data-theme") !== "dark"));
  contrastBtn.addEventListener("click", () => setContrast(root.getAttribute("data-contrast") !== "high"));
  document.querySelectorAll(".textsize-btn").forEach((b) => {
    b.addEventListener("click", () => setTextSize(b.dataset.size));
  });

  const savedTheme = localStorage.getItem("aggie-theme")
    || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  setTheme(savedTheme === "dark", false);
  setContrast(localStorage.getItem("aggie-contrast") === "high", false);
  setTextSize(localStorage.getItem("aggie-text-size") || "default", false);

  // ---------------------------------------------------------------- tiny markdown-lite renderer
  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function renderInline(text) {
    let out = escapeHtml(text);
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    return out;
  }

  function renderMarkdown(text) {
    const lines = text.split("\n");
    let html = "";
    let listType = null; // "ul" | "ol" | null
    const closeList = () => { if (listType) { html += `</${listType}>`; listType = null; } };
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) { closeList(); continue; }
      const bullet = line.match(/^[-*]\s+(.*)/);
      const numbered = line.match(/^\d+[.)]\s+(.*)/);
      if (bullet) {
        if (listType !== "ul") { closeList(); html += "<ul>"; listType = "ul"; }
        html += `<li>${renderInline(bullet[1])}</li>`;
      } else if (numbered) {
        if (listType !== "ol") { closeList(); html += "<ol>"; listType = "ol"; }
        html += `<li>${renderInline(numbered[1])}</li>`;
      } else {
        closeList();
        html += `<p style="margin:0 0 6px">${renderInline(line)}</p>`;
      }
    }
    closeList();
    return html;
  }

  // ---------------------------------------------------------------- bot/user avatar markup
  const BOT_AVATAR_SVG = document.querySelector(".msg-avatar").outerHTML;

  function scrollToBottom() {
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  // ---- pick a warm, clearly-female voice instead of the OS's flat default ----
  const FEMALE_VOICE_HINTS = [
    "samantha", "victoria", "karen", "moira", "tessa", "fiona", "susan",
    "zira", "hazel", "aria", "jenny", "female", "woman",
  ];
  let cachedVoice = null;

  function pickVoice() {
    if (cachedVoice) return cachedVoice;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
    const pool = english.length ? english : voices;
    const byHint = pool.find((v) => FEMALE_VOICE_HINTS.some((h) => v.name.toLowerCase().includes(h)));
    cachedVoice = byHint || pool.find((v) => v.name.toLowerCase().includes("google us english")) || pool[0];
    return cachedVoice;
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.addEventListener("voiceschanged", () => { cachedVoice = null; pickVoice(); });
  }

  // ---- only one answer can be read aloud at a time; track its Listen/Stop pair ----
  let activeSpeech = null; // { listenBtn, stopBtn }

  function setSpeaking(listenBtn, stopBtn, speaking) {
    listenBtn.style.display = speaking ? "none" : "inline-flex";
    stopBtn.style.display = speaking ? "inline-flex" : "none";
  }

  function stopSpeaking() {
    window.speechSynthesis.cancel();
    if (activeSpeech) {
      setSpeaking(activeSpeech.listenBtn, activeSpeech.stopBtn, false);
      activeSpeech = null;
    }
  }

  function speak(text, listenBtn, stopBtn) {
    if (!("speechSynthesis" in window)) return;
    stopSpeaking();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickVoice();
    if (voice) utter.voice = voice;
    utter.pitch = 1.15;  // a touch lighter, less flat/robotic
    utter.rate = 0.97;
    utter.onend = utter.onerror = () => {
      setSpeaking(listenBtn, stopBtn, false);
      if (activeSpeech && activeSpeech.listenBtn === listenBtn) activeSpeech = null;
    };
    activeSpeech = { listenBtn, stopBtn };
    setSpeaking(listenBtn, stopBtn, true);
    window.speechSynthesis.speak(utter);
  }

  // Adds a "Stop" button right after a message's Listen button, hidden until
  // that message is the one being read aloud.
  function wireListen(bubble, text) {
    const listenBtn = bubble.querySelector(".listen-btn");
    if (!listenBtn) return;
    const stopBtn = document.createElement("button");
    stopBtn.type = "button";
    stopBtn.className = "press listen-btn stop-btn";
    stopBtn.style.display = "none";
    stopBtn.setAttribute("aria-label", "Stop reading this answer aloud");
    stopBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>Stop';
    stopBtn.addEventListener("click", stopSpeaking);
    listenBtn.after(stopBtn);
    listenBtn.addEventListener("click", () => speak(text, listenBtn, stopBtn));
  }

  // Wire up the greeting that's already in the page before any message is sent.
  wireListen(document.querySelector(".bot-bubble"), history[0].content);

  function addUserMessage(text) {
    const el = document.createElement("div");
    el.className = "msg user-msg";
    el.textContent = text;
    chatLog.appendChild(el);
    scrollToBottom();
  }

  function addBotMessage(text, sources) {
    const wrap = document.createElement("div");
    wrap.className = "msg bot-msg";
    const bubble = document.createElement("div");
    bubble.className = "bot-bubble";

    const textEl = document.createElement("span");
    textEl.className = "msg-text";
    textEl.innerHTML = renderMarkdown(text);
    bubble.appendChild(textEl);

    if (sources && sources.length) {
      const src = document.createElement("div");
      src.className = "sources-block";
      const links = sources
        .map(([title, link]) => `<li><a href="${escapeHtml(link)}" target="_blank" rel="noopener">${escapeHtml(title)}</a></li>`)
        .join("");
      src.innerHTML = `<strong>Sources</strong><ul>${links}</ul>`;
      bubble.appendChild(src);
    }

    const listenBtn = document.createElement("button");
    listenBtn.type = "button";
    listenBtn.className = "press listen-btn";
    listenBtn.setAttribute("aria-label", "Read this answer aloud");
    listenBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>Listen';
    bubble.appendChild(listenBtn);
    wireListen(bubble, text);

    wrap.innerHTML = BOT_AVATAR_SVG;
    wrap.appendChild(bubble);
    chatLog.appendChild(wrap);
    scrollToBottom();
  }

  function addThinking() {
    const wrap = document.createElement("div");
    wrap.className = "msg bot-msg";
    wrap.id = "thinking-msg";
    wrap.innerHTML = BOT_AVATAR_SVG;
    const bubble = document.createElement("div");
    bubble.className = "bot-bubble";
    bubble.innerHTML = '<span class="thinking-dots"><span></span><span></span><span></span></span>';
    wrap.appendChild(bubble);
    chatLog.appendChild(wrap);
    scrollToBottom();
    return wrap;
  }

  // ---------------------------------------------------------------- sending
  async function send(text) {
    const q = (text || "").trim();
    if (!q || busy) return;
    busy = true;
    sendBtn.disabled = true;
    input.value = "";
    addUserMessage(q);
    const thinkingEl = addThinking();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, history }),
      });
      const data = await res.json();
      thinkingEl.remove();
      if (!res.ok) {
        addBotMessage(data.error || "Something went wrong. Please try again.", []);
      } else {
        addBotMessage(data.answer, data.sources || []);
        history.push({ role: "user", content: q });
        history.push({ role: "assistant", content: data.answer });
      }
    } catch (err) {
      thinkingEl.remove();
      addBotMessage("I couldn't reach the server. Please check your connection and try again.", []);
    } finally {
      busy = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value);
  });

  document.querySelectorAll("[data-ask]").forEach((btn) => {
    btn.addEventListener("click", () => send(btn.dataset.ask));
  });

  // ---------------------------------------------------------------- mic (speech-to-text)
  const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognitionCtor) {
    micBtn.style.display = "none";
  } else {
    const recognizer = new SpeechRecognitionCtor();
    // the bot replies in whatever language the student writes in (see app.py's system
    // prompt), so transcribe in the browser's language instead of forcing English
    recognizer.lang = navigator.language || "en-US";
    recognizer.interimResults = false;
    let listening = false;

    recognizer.addEventListener("result", (e) => {
      const transcript = e.results[0][0].transcript;
      input.value = transcript;
      input.focus();
    });
    recognizer.addEventListener("end", () => {
      listening = false;
      micBtn.setAttribute("data-listening", "false");
    });

    micBtn.addEventListener("click", () => {
      if (listening) {
        recognizer.stop();
        return;
      }
      listening = true;
      micBtn.setAttribute("data-listening", "true");
      try {
        recognizer.start();
      } catch (err) {
        listening = false;
        micBtn.setAttribute("data-listening", "false");
      }
    });
  }
})();
