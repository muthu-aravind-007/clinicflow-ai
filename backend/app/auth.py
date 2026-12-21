import os
import httpx
from fastapi import Header, HTTPException
from .db import rows

def staff(authorization: str = Header("")) -> str:
    """Accept a Supabase session only for a verified, approved email."""
    url, key = os.getenv("SUPABASE_URL", ""), os.getenv("SUPABASE_ANON_KEY", "")
    if not url or not key:
        raise HTTPException(503, "Sign-in is not configured on the server")
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "Please sign in")
    try:
        r = httpx.get(f"{url}/auth/v1/user", timeout=10, headers={"apikey": key, "Authorization": authorization})
    except httpx.HTTPError:
        raise HTTPException(503, "Cannot reach the sign-in service")
    if r.status_code != 200:
        raise HTTPException(401, "Please sign in again")
    user = r.json()
    email = (user.get("email") or "").lower()
    allowed = os.getenv("ADMIN_EMAILS", "").split(",") + [s["email"] or "" for s in rows("staff")]
    open_demo = os.getenv("ALLOW_ANY_EMAIL") == "true"
    approved = email in [a.strip().lower() for a in allowed]
    if not email or not user.get("email_confirmed_at") or not (open_demo or approved):
        raise HTTPException(403, "This email is not approved. Ask your clinic admin to add you.")
    return email
