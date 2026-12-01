#!/usr/bin/env python3
"""Does a 121K agent context in slot 0 slow a short chat in slot 1? Run against a fresh server on :18080."""
import glob, json, sys, urllib.request

URL = "http://127.0.0.1:18080"


def post(path, body):
    req = urllib.request.Request(URL + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=900) as r:
        return json.load(r)


def chat(label, messages, n):
    t = post("/v1/chat/completions", {"messages": messages, "max_tokens": n, "temperature": 0,
                                      "chat_template_kwargs": {"enable_thinking": False}})["timings"]
    print(f"  {label}: prompt_n={t['prompt_n']} cached={t.get('cache_n')} tg={t['predicted_per_second']:.1f} t/s")


short = [{"role": "user", "content": "Write a 150-word story about a heron."}]
doc = ""
for f in sorted(glob.glob("/root/w/llama.cpp/src/*.cpp") + glob.glob("/root/w/llama.cpp/tools/server/*.cpp")):
    doc += f"\n\n===== {f} =====\n" + open(f, errors="ignore").read()
    if len(post("/tokenize", {"content": doc})["tokens"]) > 100_000:
        break
agent = [{"role": "user", "content": doc + "\n\nIn one sentence: what is the first file about?"}]

print(sys.argv[1])
chat("short chat, empty server", short, 150)
chat("agent cold prefill", agent, 8)
chat("short chat, agent resident", short, 150)
chat("agent decode at depth", agent + [{"role": "assistant", "content": "x"},
                                       {"role": "user", "content": "Now explain the second file in 150 words."}], 150)
