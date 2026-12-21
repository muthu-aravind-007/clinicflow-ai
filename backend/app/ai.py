import json, os, re
import httpx
from .db import rows

FALLBACK = "I can't answer that reliably, so I've flagged it for clinic staff."
SENSITIVE = re.compile(r"pain|bleed|symptom|medicine|medication|dose|prescri|diagnos|treatment|emergency", re.I)

def answer(history: list[dict]) -> dict:
    last = history[-1]["content"]
    if SENSITIVE.search(last):
        return {"reply": "I can't give medical advice. Staff will follow up. If this is urgent, call emergency services.", "escalate": True}
    key = os.getenv("GROQ_API_KEY")
    if not key:
        return {"reply": FALLBACK + " (AI is not configured.)", "escalate": True}
    info = {t: [{k: r[k] for k in r if k in ("name", "value", "question", "answer")} for r in rows(t)] for t in ("settings", "faqs")}
    system = ("You are a clinic receptionist. Use only this info: " + json.dumps(info) +
              ". Never diagnose or advise treatment. Escalate if unsure. To book, collect name, phone and preferred date/time. "
              "Appointments are requests until staff approve. Reply as JSON: {\"reply\": str, \"escalate\": bool, "
              "\"appointment\": null or {\"name\": str, \"phone\": str, \"start\": \"YYYY-MM-DDTHH:MM\"}}. "
              "Set appointment only once, when all three are first known.")
    from datetime import date
    system += f" Today is {date.today():%A %d %B %Y}."
    try:
        r = httpx.post("https://api.groq.com/openai/v1/chat/completions", timeout=30,
                       headers={"Authorization": f"Bearer {key}"},
                       json={"model": os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"),
                             "response_format": {"type": "json_object"},
                             "messages": [{"role": "system", "content": system}, *history]})
        r.raise_for_status()
        out = json.loads(r.json()["choices"][0]["message"]["content"])
        return out if out.get("reply") else {"reply": FALLBACK, "escalate": True}
    except (httpx.HTTPError, ValueError, KeyError) as e:
        body = e.response.text if isinstance(e, httpx.HTTPStatusError) else str(e)
        print("GROQ ERROR:", body)
        return {"reply": FALLBACK, "escalate": True}
