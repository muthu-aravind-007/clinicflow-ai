from datetime import datetime, timedelta
from fastapi import HTTPException
from .db import REQUIRED, TABLES, insert, rows

NUMERIC = {"duration", "quantity", "min_stock", "unit_cost", "change", "amount", "item_id"}

def clean(table: str, data: dict, old: dict | None = None) -> dict:
    cols = set(TABLES[table].c.keys()) - {"id", "clinic_id", "created_at"}
    out = {k: v for k, v in data.items() if k in cols}
    try:
        for k in NUMERIC & out.keys():
            out[k] = float(out[k] or 0)
        if out.get("start"):
            datetime.fromisoformat(out["start"])
    except (ValueError, TypeError):
        raise HTTPException(422, "Invalid number or date")
    merged = {**(old or {}), **out}
    missing = [k for k in REQUIRED[table] if not merged.get(k)]
    if missing:
        raise HTTPException(422, "Required: " + ", ".join(missing))
    if table == "appointments":
        check_slot(merged)
    return out

def span(a: dict):
    s = datetime.fromisoformat(a["start"])
    return s, s + timedelta(minutes=a.get("duration") or 30)

def check_slot(a: dict):
    if a.get("status") != "confirmed":
        return
    s, e = span(a)
    for b in rows("appointments"):
        if b["id"] != a.get("id") and b["status"] == "confirmed":
            bs, be = span(b)
            if s < be and bs < e:
                raise HTTPException(409, f"Time clashes with {b['name']} at {b['start']}")

def move_stock(c, data: dict):
    t = TABLES["inventory"]
    item = next((i for i in rows("inventory") if i["id"] == data.get("item_id")), None)
    if not item:
        raise HTTPException(404, "Inventory item not found")
    qty = (item["quantity"] or 0) + data.get("change", 0)
    if qty < 0:
        raise HTTPException(409, "Not enough stock")
    c.execute(t.update().where(t.c.id == item["id"]).values(quantity=qty))

def log(c, action: str, table: str, row_id: int):
    insert(c, "audit", {"action": action, "table_name": table, "row_id": row_id})
