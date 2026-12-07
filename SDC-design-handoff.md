# Aggie Access: Design Handoff

**Concept:** "Clover the cow". A chat-first accessibility helper for UC Davis students
**Themes covered:** Light (white) and Dark (navy)
**Live design:** https://claude.ai/code/artifact/d6e4af1a-9b3b-4f13-9146-c7214ac6f83e
(artboards `B · Clover the cow` and `B · Clover, dark mode`)

> **Status: independent student prototype.** Aggie Access is not an official UC Davis or Student Disability Center product, and nothing in the UI should say it is. The copy in this document stays neutral on purpose. Branding and official contact details get added only if the center adopts the project.

---

## 1. What the page does

A student lands on the page and can do one of three things right away:

1. **Ask anything** in the chat by typing or by voice.
2. **Pick a common topic** from the "Start with one of these" list, which sends that question to the chat.
3. **Adjust the page to fit them** with text size, high contrast, and light or dark mode, all in the header.

Every bot answer can be read aloud.

---

## 2. Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│ [logo] Aggie Access                 [Aa Aa Aa] [High contrast] [Dark]│  header, 1px bottom rule
│        Accessibility questions, answered                             │
├──────────────────────────────────────────────────────────────────────┤
│  ┌─ aside (flex 1 1 300px) ─┐   ┌─ chat (flex 999 1 560px) ────────┐ │
│  │ speech bubble            │   │ H1 + intro line                  │ │
│  │ Clover illustration      │   │ ┌ chat well (470px tall) ──────┐ │ │
│  │                          │   │ │ bot / user bubbles           │ │ │
│  │ "Start with one of these"│   │ └──────────────────────────────┘ │ │
│  │  row ─────────────── →   │   │ [chip] [chip] [chip]             │ │
│  │  row ─────────────── →   │   │ [ input ........ 🎤  Send → ]    │ │
│  │  row ─────────────── →   │   │ disclaimer                       │ │
│  │  row ─────────────── →   │   └──────────────────────────────────┘ │
│  └──────────────────────────┘                                        │
└──────────────────────────────────────────────────────────────────────┘
```

| Property | Value |
|---|---|
| Content max-width | 1180px, centered |
| Page padding | 40px top, 32px sides, 72px bottom |
| Gap between aside and chat | 56px |
| Header padding | 16px × 32px |
| Responsive | Aside and chat sit in a `flex-wrap` row. Below roughly 940px the aside stacks above the chat. Header controls wrap onto a second line on phones. |

---

## 3. Color tokens

### Light (default)

| Token | Hex | Use |
|---|---|---|
| `bg` | `#FFFFFF` | Page background |
| `surface` | `#FFFFFF` | Bubbles, buttons, composer |
| `well` | `#F6F7F9` | Chat history area |
| `ink` | `#142B43` | Primary text (14.4:1 on white) |
| `muted` | `#4A5D72` | Secondary text (6.8:1 on white, 6.3:1 on well) |
| `accent` | `#022851` | Aggie Blue: user bubbles, Send, selected text size |
| `onAccent` | `#FFFFFF` | Text on accent (14.7:1) |
| `line` | `#E3E7EC` | 1px borders and dividers |
| `inputLine` | `#CBD3DC` | 1.5px composer border |
| `rowHover` | `#F5F7F9` | Quick-help row hover |
| `selection` | `#FFE08A` bg / `#142B43` text | Text selection |

### Dark (navy)

| Token | Hex | Use |
|---|---|---|
| `bg` | `#050F22` | Page background, deep midnight navy |
| `surface` | `#0B1D3B` | Bubbles, buttons, composer |
| `well` | `#08172F` | Chat history area |
| `ink` | `#EEF2F8` | Primary text (17.0:1 on bg) |
| `muted` | `#A9B8CC` | Secondary text (9.5:1 on bg, 8.3:1 on surface) |
| `accent` | `#FFBF00` | Aggie Gold: user bubbles, Send, selected text size |
| `onAccent` | `#050F22` | Text on gold (11.6:1) |
| `line` | `#1B3456` | 1px borders and dividers |
| `inputLine` | `#2D4A70` | 1.5px composer border |
| `rowHover` | `#0F2443` | Quick-help row hover |
| `link` | `#FFD66B` | Links |
| `selection` / caret / focus ring | `#FFBF00` | Gold everywhere the browser draws for you |

> Accent swap: light mode uses **blue as the action color**, dark mode uses **gold**. Blue on navy would disappear.

### High contrast (works with either theme)

| | Light HC | Dark HC |
|---|---|---|
| bg / surface / well | `#FFFFFF` | `#020A1C` |
| ink | `#000000` | `#FFFFFF` |
| muted | `#1F1F1F` | `#F2F2F2` |
| accent / onAccent | `#000000` / `#FFFFFF` | `#FFD23F` / `#000000` |
| borders | 2px solid `#000000` | 2px solid `#FFFFFF` |
| shadows | none | none |

### Mascot palette (same in every theme)

White body `#FFFFFF`, outline and patch `#142B43`, nose and inner ears `#F6B8C4`, nostrils `#C9677D`, horns `#FFF4D6`, bell `#FFBF00`, ground shadow `#142B43` at 8%.

---

## 4. Typography

| Role | Font | Size | Weight | Notes |
|---|---|---|---|---|
| Body / UI | **Atkinson Hyperlegible** | 16px base, line-height 1.55 | 400 / 700 | Designed by the Braille Institute for low-vision readers. Keep it as the body font. |
| Display (H1, H2, wordmark) | **Young Serif** | H1 2.6em, H2 1.3em, wordmark 1.35em | 400 | H1 letter-spacing -0.01em, line-height 1.1, `text-wrap: balance` |
| Secondary lines | Atkinson | 0.85–0.9em | 400 | `muted` color |
| Buttons | Atkinson | 0.85–1em | 700 | |

Google Fonts:
```
https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Young+Serif&display=swap
```

**Text size control:** three steps scale the root font size. Every size inside uses `em`, so the whole page scales together.

| Step | Scale | Root |
|---|---|---|
| Smaller | 0.9 | 14.4px |
| Default | 1.0 | 16px |
| Larger | 1.2 | 19.2px |

---

## 5. Shape and depth

| Element | Radius |
|---|---|
| Chat well | 22px |
| Bot bubble | 6 / 20 / 20 / 20 (tail top-left, by the avatar) |
| User bubble | 20 / 6 / 20 / 20 (tail top-right) |
| Composer | 18px; inner buttons 13px |
| Header controls | 14px outer, 11px inner |
| Chips / Listen button | 12px / 10px |
| Question-bubble variant | 20 / 20 / 20 / 6 |

Shadows are kept minimal and only appear in light mode: bot bubble `0 1px 2px rgba(20,43,67,.05)`, composer `0 2px 8px rgba(20,43,67,.06)`. Dark mode separates layers with surface color instead of shadows.

---

## 6. Components

### Header
- **Wordmark:** small cow face (40px SVG) plus "Aggie Access" in Young Serif, with the tagline "Accessibility questions, answered" in `muted`.
- **Text size:** `role="group" aria-label="Text size"` with three 44×44 buttons, each `aria-pressed` and labeled "Smaller text" / "Default text" / "Larger text". The selected one is filled with `accent`.
- **High contrast:** 52px-tall button with `aria-pressed`.
- **Dark mode:** 52px-tall button. Its label names the action: "Dark mode" with a moon icon in light mode, "Light mode" with a sun icon in dark mode.

### Clover panel (aside)
- **Speech bubble:** bordered, with an SVG tail pointing down at Clover. Copy: *"Hi, I'm Clover! I'll explain things in plain words, and you can always ask me to slow down."*
- **Illustration:** 220×200 inline SVG with `role="img"` and an `aria-label` describing Clover. The eyes blink every 5.2s, and the blink is off under reduced motion.
- **Production note:** Clover is built from basic shapes for now. Have an illustrator redraw her before launch.

### Quick help ("Start with one of these")
Two variants are built. Switch between them with the artboard's `quickStyle` tweak.

**A. Text list (default).** Full-width `<button>` rows with 16px vertical padding and 1px dividers. Each row has a bold title, a muted one-line description, and an arrow. There are **no icon tiles**, on purpose.

| Title | Description | Sends |
|---|---|---|
| Request accommodations | Clover walks you through the application | "How do I request accommodations?" |
| Schedule an exam | Book testing that uses your accommodations | "Can I take my midterm with extra time?" |
| Upload documents | What to send, and how to send it | "What paperwork do I need?" |
| Talk to a real person | Get connected with a Disability Specialist | "Can I talk to a real person?" |

**B. Question bubbles.** The same four topics, written as questions in the student's own words and styled as left-tailed speech bubbles.

### Chat
- **History well:** `aria-live="polite"`, 470px tall, scrolls, and auto-scrolls to the newest message. Thin scrollbar themed to the palette.
- **Bot message:** 36px Clover avatar plus a surface bubble, with a **Listen** button (play icon, `aria-label="Read this answer aloud"`) under every answer.
- **User message:** right-aligned `accent` bubble, max 78% width.
- **Suggestion chips:** "I'm new here", "Explain that more simply", "Give me the steps as a list". The last two help students who need answers simplified or broken into steps.
- **Composer:** visually hidden `<label>` "Type a message to Clover", input placeholder "Ask Clover anything…", mic button (`aria-label="Speak your message"`), and a **Send** submit button. Enter submits.
- **Disclaimer under the composer:** *"Clover can make mistakes, so double-check important details with a Disability Specialist."*

---

## 7. States and interaction

| State | Treatment |
|---|---|
| Press (all buttons) | `transform: scale(0.97)`, 160ms `cubic-bezier(0.23, 1, 0.32, 1)` |
| Row hover | Background becomes `rowHover`, arrow nudges `translateX(3px)` |
| Chip hover | Border darkens (light `#9AA7B5`, dark `#5F7FA8`) |
| Hover rules | Only inside `@media (hover: hover) and (pointer: fine)`, so touch devices don't get stuck hover states |
| Focus | 3px solid outline, 3px offset. Navy `#022851` in light, gold `#FFBF00` in dark. Never removed. |
| Theme switch | Background and text color fade over 200ms ease |
| Empty input + Send | No-op (ignore blank messages) |

---

## 8. Motion

| What | How | Why |
|---|---|---|
| New messages | Fade in and rise 6px over 260ms using `@starting-style` | Shows where the new content arrived |
| Clover blink | `scaleY` keyframe, about 120ms closed every 5.2s | A small sign of life, the one decorative animation on the page |
| Button press | scale 0.97, 160ms | Tactile feedback |

Use transitions rather than keyframes for anything a student can trigger quickly.

**`prefers-reduced-motion: reduce`:** no blink, no press scale, and messages fade only (no movement).

---

## 9. Accessibility checklist

- [ ] All text meets 4.5:1 contrast. The ratios are listed in section 3.
- [ ] Every control is a real `<button>`, `<input>`, or `<a>`, with no clickable `<div>`s.
- [ ] Icon-only buttons (mic, Listen) have an `aria-label`. Decorative SVGs have `aria-hidden="true"`.
- [ ] Touch targets are at least 44×44px.
- [ ] Toggles expose `aria-pressed`.
- [ ] Chat history is an `aria-live="polite"` region.
- [ ] The input has a real (visually hidden) `<label>`.
- [ ] The page works at 200% browser zoom and with the in-app "Larger" text size combined.
- [ ] Color is never the only signal for meaning.
- [ ] Respect `prefers-reduced-motion`. Default to dark when `prefers-color-scheme: dark` is set, and save the student's choice.

---

## 10. Implementation notes

- **Voice input:** Web Speech API `SpeechRecognition` (falls back to hiding the mic where it isn't supported).
- **Read aloud:** `speechSynthesis.speak()` on each bot message. Show a Stop state while it's speaking.
- **Theme:** set a `data-theme="light|dark"` and `data-contrast="high"` attribute on `<html>`, and drive all colors from CSS custom properties named after the tokens above.
- **Persistence:** save text size, contrast, and theme in `localStorage`.
- **Bot answers:** every reply in the mockup is a placeholder (`[Answer from the knowledge base goes here]`). Answers should come from reviewed source material and link to the official page they're based on.

---

## 11. Copy deck (neutral, no official affiliation)

| Location | Copy |
|---|---|
| Wordmark tagline | Accessibility questions, answered |
| H1 | Welcome in. Let's figure it out together. |
| Intro | Type, talk, or pick a topic. Every answer has a play button if you'd rather listen. |
| Clover speech bubble | Hi, I'm Clover! I'll explain things in plain words, and you can always ask me to slow down. |
| First bot message | Hi, I'm Clover! I can help with accommodations, exams, paperwork, or finding the right person to talk to. What's on your mind? |
| Quick-help heading | Start with one of these |
| Input placeholder | Ask Clover anything… |
| Disclaimer | Clover can make mistakes, so double-check important details with a Disability Specialist. |

---

## 12. Open items before showing the center

- [ ] Final illustration of Clover by an illustrator
- [ ] Real answer content, reviewed for accuracy
- [ ] Decide on the quick-help style: text list or question bubbles
- [ ] If the center adopts it: add official name, logo usage approval, and contact details
- [ ] Usability test with students who use screen readers, voice input, and magnification
