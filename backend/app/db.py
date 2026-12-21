import os
from datetime import datetime
from dotenv import load_dotenv
from sqlalchemy import Column, Float, Integer, MetaData, String, Table, create_engine

load_dotenv()
CLINIC = int(os.getenv("CLINIC_ID", "1"))
engine = create_engine(os.getenv("DATABASE_URL") or "sqlite:///clinic.db")
meta = MetaData()
SPEC = {
    "patients": "name! phone email notes",
    "enquiries": "name! phone source status follow_up notes",
    "appointments": "name! phone! start! duration# type status reminder notes",
    "leads": "name! phone service source status assignee follow_up notes",
    "inventory": "name! category quantity# min_stock# unit_cost# supplier",
    "stock_moves": "item_id# change# note",
    "finance": "kind! amount# category date! method description",
    "tasks": "title! assignee due priority status",
    "staff": "name! email role",
    "faqs": "question! answer!",
    "settings": "name! value",
    "conversations": "message reply escalated",
    "audit": "action table_name row_id#",
}
TABLES, REQUIRED = {}, {}
for name, spec in SPEC.items():
    cols, REQUIRED[name] = [], []
    for f in spec.split():
        key = f.rstrip("!#")
        if f.endswith("!"):
            REQUIRED[name].append(key)
        cols.append(Column(key, Float if f.endswith("#") else String))
    TABLES[name] = Table(name, meta, Column("id", Integer, primary_key=True),
                         Column("clinic_id", Integer, index=True), Column("created_at", String), *cols)
meta.create_all(engine)

def rows(t):
    q = TABLES[t].select().where(TABLES[t].c.clinic_id == CLINIC).order_by(TABLES[t].c.id.desc())
    with engine.connect() as c:
        return [dict(r._mapping) for r in c.execute(q)]

def insert(c, t, data):
    data = {**data, "clinic_id": CLINIC, "created_at": datetime.now().isoformat(timespec="seconds")}
    return c.execute(TABLES[t].insert().values(**data)).inserted_primary_key[0]
