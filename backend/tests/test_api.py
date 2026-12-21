import os, tempfile
os.environ.update(STAFF_TOKEN="t", GROQ_API_KEY="", DATABASE_URL=f"sqlite:///{tempfile.mkdtemp()}/t.db")
from fastapi.testclient import TestClient
from app.main import app

c, h = TestClient(app), {"Authorization": "Bearer t"}

def test_flow():
    a = {"name": "Demo", "phone": "000", "start": "2030-01-01T10:00"}
    first = c.post("/api/appointments", json={**a, "status": "confirmed"}, headers=h)
    assert first.status_code == 200
    second = c.post("/api/appointments", json={**a, "status": "pending"}, headers=h).json()["id"]
    assert c.patch(f"/api/appointments/{second}", json={"status": "confirmed"}, headers=h).status_code == 409
    assert c.get("/api/patients").status_code == 401
    assert c.post("/api/chat", json={"history": [{"role": "user", "content": "I have pain"}]}).status_code == 200
    assert c.get("/api/stats", headers=h).status_code == 200
