#!/usr/bin/env python3
"""Prefix-cache, deep-context TG, and tool-call smoke test against llama-server on :18080.

llama-server's per-response `timings.prompt_n` counts prompt tokens actually
processed, so prompt_n << prompt length means the prefix cache (KV + DeltaNet
checkpoints) was reused.
"""
import glob, json, time, urllib.request

URL = "http://127.0.0.1:18080"


def post(path, body):
    req = urllib.request.Request(URL + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    t = time.time()
    with urllib.request.urlopen(req, timeout=1800) as r:
        out = json.load(r)
    return out, time.time() - t


def chat(messages, max_tokens, think=False, **kw):
    body = {"messages": messages, "max_tokens": max_tokens, "temperature": 0.7, "top_p": 0.8,
            "chat_template_kwargs": {"enable_thinking": think}, **kw}
    out, wall = post("/v1/chat/completions", body)
    t = out.get("timings", {})
    msg = out["choices"][0]["message"]
    print(f"  prompt_n={t.get('prompt_n')} cached={t.get('cache_n')} pp={t.get('prompt_per_second', 0):.0f} t/s "
          f"({t.get('prompt_ms', 0)/1000:.1f}s) | gen={t.get('predicted_n')} tg={t.get('predicted_per_second', 0):.1f} t/s "
          f"| wall={wall:.1f}s")
    return msg


# ~100K tokens of real source code as the "agent context"
doc, files = "", sorted(glob.glob("/root/w/llama.cpp/src/*.cpp") + glob.glob("/root/w/llama.cpp/tools/server/*.cpp"))
for f in files:
    doc += f"\n\n===== {f} =====\n" + open(f, errors="ignore").read()
    if len(post("/tokenize", {"content": doc})[0]["tokens"]) > 100_000:
        break
ntok = len(post("/tokenize", {"content": doc})[0]["tokens"])
print(f"context doc: {ntok} tokens from {doc.count('=====')//2} files")

sys_msg = {"role": "system", "content": "You are a coding agent. Answer tersely."}
msgs = [sys_msg, {"role": "user", "content": doc + "\n\nIn one sentence: what is the first file above about?"}]

print("[1] cold prefill of ~100K context")
a1 = chat(msgs, 64)
msgs += [{"role": "assistant", "content": a1.get("content") or ""},
         {"role": "user", "content": "Name three functions defined in the second file."}]

print("[2] append-only follow-up (expect small prompt_n)")
a2 = chat(msgs, 64)
msgs += [{"role": "assistant", "content": a2.get("content") or ""},
         {"role": "user", "content": "Write a 300-word explanation of how the server schedules slots."}]

print("[3] another append + TG at ~100K depth")
chat(msgs, 400)

print("[4] interleaved short chat (other slot), then agent resumes")
chat([{"role": "user", "content": "Hi! What's a good name for a cat?"}], 40)
msgs += [{"role": "user", "content": "Thanks. One more: which file is longest?"}]
chat(msgs, 40)

print("[5] tool call + reasoning smoke test")
tools = [{"type": "function", "function": {"name": "get_weather", "description": "Current weather for a city",
          "parameters": {"type": "object", "properties": {"city": {"type": "string"}}, "required": ["city"]}}}]
m = chat([{"role": "user", "content": "What's the weather in Santa Cruz, CA right now?"}], 1500, think=True,
         tools=tools, temperature=1.0, top_p=0.95)
print("  reasoning chars:", len(m.get("reasoning_content") or ""), "| tool_calls:", json.dumps(m.get("tool_calls")),
      "| content:", (m.get("content") or "")[:120])
