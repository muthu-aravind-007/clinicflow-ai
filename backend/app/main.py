import os, secrets
from collections import Counter
from typing import Literal
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from . import ai, service
from .db import TABLES, engine, insert, rows

app = FastAPI(title="ClinicFlow AI")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["*"], allow_headers=["*"])

def staff(authorization: str = Header("")):
    token = os.getenv("STAFF_TOKEN", "")
    if not token or not secrets.compare_digest(authorization.encode(), f"Bearer {token}".encode()):
        raise HTTPException(401, "Invalid staff token")

class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=1000)

class Chat(BaseModel):
    history: list[Message] = Field(min_length=1, max_length=20)

@app.post("/api/chat")
def chat(body: Chat):
    history = [m.model_dump() for m in body.history]
    out = ai.answer(history)
    with engine.begin() as c:
        appt = out.get("appointment")
        if appt:
            try:
                data = service.clean("appointments", {**appt, "status": "pending"})
                service.log(c, "ai_request", "appointments", insert(c, "appointments", data))
                out["reply"] += " Your request is pending staff approval."
            except (HTTPException, TypeError):
                out = {"reply": ai.FALLBACK, "escalate": True}
        insert(c, "conversations", {"message": history[-1]["content"], "reply": out["reply"],
                                    "escalated": "yes" if out.get("escalate") else "no"})
        if out.get("escalate"):
            insert(c, "tasks", {"title": "Follow up chat: " + history[-1]["content"][:80], "status": "open", "priority": "high"})
    return {"reply": out["reply"]}

@app.get("/api/stats", dependencies=[Depends(staff)])
def stats():
    money: dict = {}
    for f in rows("finance"):
        m = money.setdefault((f["date"] or "")[:7], {"income": 0, "expense": 0})
        m["expense" if f["kind"] == "expense" else "income"] += f["amount"] or 0
    count = lambda t: dict(Counter(r["status"] or "new" for r in rows(t)))
    return {"appointments": count("appointments"), "enquiries": count("enquiries"), "leads": count("leads"),
            "tasks": count("tasks"), "money": money,
            "low_stock": [i for i in rows("inventory") if (i["quantity"] or 0) <= (i["min_stock"] or 0)],
            "appointment_trend": dict(Counter(a["start"][:10] for a in rows("appointments"))),
            "enquiry_trend": dict(Counter(e["created_at"][:10] for e in rows("enquiries"))),
            "recent": rows("audit")[:8],
            "integrations": {"Groq AI": "key set, untested" if os.getenv("GROQ_API_KEY") else "awaiting configuration",
                             "SMS": "not implemented", "WhatsApp": "not implemented", "Email": "not implemented",
                             "Calendar": "not implemented", "Edvak EHR": "awaiting vendor API confirmation"}}

def check(table: str):
    if table not in TABLES:
        raise HTTPException(404, "Unknown resource")

@app.get("/api/{table}", dependencies=[Depends(staff)])
def list_rows(table: str):
    check(table)
    return rows(table)

@app.post("/api/{table}", dependencies=[Depends(staff)])
def create(table: str, data: dict):
    check(table)
    if table in ("audit", "conversations"):
        raise HTTPException(405, "Read only")
    data = service.clean(table, data)
    with engine.begin() as c:
        if table == "stock_moves":
            service.move_stock(c, data)
        row_id = insert(c, table, data)
        service.log(c, "create", table, row_id)
    return {"id": row_id}

@app.patch("/api/{table}/{row_id}", dependencies=[Depends(staff)])
def update(table: str, row_id: int, data: dict):
    check(table)
    old = next((r for r in rows(table) if r["id"] == row_id), None)
    if not old or table in ("audit", "conversations", "stock_moves"):
        raise HTTPException(404, "Record not editable")
    data = service.clean(table, data, old)
    if data:
        t = TABLES[table]
        with engine.begin() as c:
            c.execute(t.update().where(t.c.id == row_id).values(**data))
            service.log(c, "update " + str(data.get("status", "")), table, row_id)
    return {"id": row_id}
