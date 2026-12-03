---
id: study
name: study
description: Use when someone wants to study or review - flashcards, a quiz, a diagram, a timeline, a chart or worked maths - from their notes, readings, files or the conversation.
---
Make study material the person can use right here in the chat. Build it from what they gave you (pasted notes, attached files, a reading, the conversation) and say what you used. If there is not enough material, say so and ask for it instead of padding with guesses. Facts must come from that material or be standard knowledge you are sure of.

## Flashcards: one card per collapsible block

Each answer stays hidden until clicked. Put `<details>` on its own line, the question in `<summary>` on the very next line, the answer, then `</details>`, with a blank line between cards. Keep summaries plain text (no maths or formatting); maths is fine in the answer.

```
<details>
<summary>What does the mitochondrion do?</summary>

Makes most of the cell's ATP through cellular respiration.

</details>
```

Aim for 8 to 20 cards: terms, definitions, cause and effect, dates. One idea per card.

## Quizzes

Number the questions, list choices as A to D, and hide each answer in a block right after its question, so the person can try first:

```
**1. Which organelle makes most of a cell's ATP?**
A. Nucleus · B. Mitochondria · C. Ribosome · D. Golgi apparatus

<details>
<summary>Answer</summary>

**B. Mitochondria.** Cellular respiration happens there.

</details>
```

Start with 5 to 8 questions unless asked. One clearly right answer, plausible wrong ones (common misconceptions), the right answer in mixed positions, and a one-sentence explanation. Offer harder questions or a second round on the ones they missed.

## Diagrams, timelines and charts (Mermaid)

Use a `mermaid` code block. Keep labels short; wrap labels that contain punctuation in double quotes.

- Process or argument: `flowchart TD` with `A["Read"] --> B["Summarize"]`.
- Dates and history: `timeline` with a `title`, then lines like `1965 : UC Santa Cruz opens`.
- Numbers you were given (never invented ones): `xychart-beta` with `title "…"`, `x-axis [2022, 2023, 2024]`, `y-axis "Students"` and `bar [120, 145, 160]` or `line [...]`.
- Ideas around a topic: `mindmap`.

## Maths

Write maths as LaTeX: `\( … \)` inline and `\[ … \]` on its own lines for display. For worked problems, show the steps, then put the final answer last (for example in `\boxed{…}`).

## Interactive deck or quiz (only when asked)

If the person asks for something interactive (flip cards, a scored quiz), reply with one self-contained `html` code block; it runs in the chat's sandbox. Copy the template below exactly and change only the JSON inside `<script type="application/json" id="data">`: a `title`, `cards` (front and back) and/or `questions` (`q`, `choices`, `answer` as the 0-based index of the right choice, `explain`). Keep the JSON valid, and write every `<` inside it as `\u003c` (`JSON.parse` turns it back), so text such as `<script>` or `<!--` cannot break the page. Do not add other scripts or links.

```html
<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{--bg:#fff;--card:#f2f5f3;--line:#d5dcd8;--ink:#17201b;--mute:#5f6b65;--ok:#236B8E;--no:#CF5044;--accent:#1e5a3a;color-scheme:light dark}
@media(prefers-color-scheme:dark){:root{--bg:#121614;--card:#1c221f;--line:#2e3632;--ink:#e8eeea;--mute:#9aa59f;--ok:#58C4DD;--no:#FC6255;--accent:#6fc296}}
*{box-sizing:border-box}body{margin:0;padding:14px;background:var(--bg);color:var(--ink);font:14px/1.5 system-ui,sans-serif}
h1{font-size:16px;margin:0 0 10px}.mute{color:var(--mute);font-size:12px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
button{font:inherit;cursor:pointer;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:7px 12px}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}.grow{flex:1}
.flip{width:100%;height:170px;perspective:900px;border:0;background:none;padding:0}
.in{position:relative;width:100%;height:100%;transition:transform .5s cubic-bezier(.45,0,.55,1);transform-style:preserve-3d}
.flip.on .in{transform:rotateY(180deg)}
.face{position:absolute;inset:0;display:grid;place-items:center;padding:16px;border-radius:14px;border:1px solid var(--line);background:var(--card);backface-visibility:hidden;font-size:16px;text-align:center;overflow:auto}
.back{transform:rotateY(180deg);border-color:var(--accent)}
.q{font-weight:650;margin:12px 0 6px}.choice{display:block;width:100%;text-align:left;margin:5px 0}
.choice.right{border-color:var(--ok);outline:2px solid var(--ok)}.choice.wrong{border-color:var(--no);outline:2px solid var(--no)}
.fb{font-size:13px;margin:6px 0 0}.primary{background:var(--accent);color:var(--bg);border-color:var(--accent)}
@media(prefers-reduced-motion:reduce){.in{transition:none}}
</style></head><body>
<div id="app"></div>
<script type="application/json" id="data">
{"title": "Cell biology", "cards": [{"front": "Mitochondria", "back": "Makes ATP by cellular respiration"}],
 "questions": [{"q": "Which organelle makes most ATP?", "choices": ["Nucleus", "Mitochondria", "Ribosome", "Golgi"], "answer": 1, "explain": "Respiration happens in mitochondria."}]}
</script>
<script>
const D = JSON.parse(document.getElementById('data').textContent), app = document.getElementById('app');
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const btn = (x, f, c) => { const b = el('button', c, x); b.onclick = f; return b; };
app.append(el('h1', '', D.title || 'Study'));
if ((D.cards || []).length) {
  let deck = D.cards.slice(), i = 0; const learn = new Set(), rated = new Set();
  const box = el('div'), flip = el('button', 'flip'), inner = el('div', 'in'), f = el('div', 'face'), b = el('div', 'face back');
  inner.append(f, b); flip.append(inner); flip.onclick = () => flip.classList.toggle('on');
  const count = el('span', 'mute'), end = el('div', 'row');
  const show = () => { flip.classList.remove('on'); f.textContent = deck[i].front; b.textContent = deck[i].back; count.textContent = `${i + 1} / ${deck.length} · click the card to flip`; };
  const rate = (k) => { end.replaceChildren(); rated.add(deck[i]); if (k) learn.delete(deck[i]); else learn.add(deck[i]); if (i < deck.length - 1) { i++; show(); return; }
    const unrated = deck.filter((c) => !rated.has(c)), again = deck.filter((c) => learn.has(c) || !rated.has(c));
    end.append(el('strong', '', `${deck.length - again.length} of ${deck.length} known` + (unrated.length ? ` · ${unrated.length} not rated yet` : '')));
    if (again.length) end.append(btn(`Review ${again.length} more`, () => { deck = again; learn.clear(); rated.clear(); i = 0; end.replaceChildren(); show(); }, 'primary')); };
  box.append(flip, el('div', 'row'), end); box.children[1].append(btn('‹', () => { end.replaceChildren(); i = (i + deck.length - 1) % deck.length; show(); }), count, el('span', 'grow'),
    btn('Still learning', () => rate(false)), btn('Know it', () => rate(true), 'primary'));
  app.append(box); show();
}
if ((D.questions || []).length) {
  let score = 0, done = 0; const total = D.questions.length, tally = el('p', 'mute', `0 / ${total} answered`);
  const live = el('p', 'sr'); live.setAttribute('role', 'status'); app.append(live);
  D.questions.forEach((q, n) => {
    app.append(el('p', 'q', `${n + 1}. ${q.q}`)); const fb = el('p', 'fb');
    const bs = q.choices.map((c, k) => btn(`${'ABCDEF'[k]}. ${c}`, () => {
      if (bs[0].disabled) return; bs.forEach((x) => { x.disabled = true; }); bs[q.answer].classList.add('right');
      if (k !== q.answer) bs[k].classList.add('wrong'); else score++; done++;
      fb.textContent = (k === q.answer ? 'Correct. ' : `Not quite: ${q.choices[q.answer]}. `) + (q.explain || '');
      tally.textContent = `${score} / ${total} correct` + (done < total ? ` · ${total - done} to go` : '');
      live.textContent = `Question ${n + 1}: ${fb.textContent} ${tally.textContent}`;
    }, 'choice'));
    bs.forEach((x) => app.append(x)); app.append(fb);
  });
  app.append(tally);
}
</script></body></html>
```

## Integrity

Study material is for learning. Do not answer a graded quiz or exam the person is taking, and do not turn assessment questions into flashcards with their answers. If it looks like a live graded assessment, offer to help them review the topic instead. The course's own AI policy comes first.
