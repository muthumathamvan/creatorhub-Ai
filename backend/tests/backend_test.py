"""End-to-end backend API tests for CreatorHub.AI.

Covers: health, auth (signup/login/me), projects CRUD, AI script + scenes,
voices, voiceover (ElevenLabs), scene-image (gpt-image-1), templates.
"""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") if os.environ.get("REACT_APP_BACKEND_URL") else None
if not BASE_URL:
    # fallback: load from frontend/.env
    from pathlib import Path
    env_path = Path("/app/frontend/.env")
    for line in env_path.read_text().splitlines():
        if line.startswith("REACT_APP_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip().strip('"').rstrip("/")
            break

API = f"{BASE_URL}/api"
LONG_TIMEOUT = 120  # for AI image gen
MED_TIMEOUT = 90    # for AI text gen / voiceover

# Shared state across tests
STATE = {}


# ---- Health ----
def test_health():
    r = requests.get(f"{API}/", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "ok"
    assert data.get("app") == "CreatorHub AI"


# ---- Auth ----
def test_signup_new_user():
    email = f"test_user_{uuid.uuid4().hex[:8]}@example.com"
    payload = {"email": email, "password": "testpass123", "name": "Test User"}
    r = requests.post(f"{API}/auth/signup", json=payload, timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and len(data["token"]) > 10
    assert data["user"]["email"] == email
    assert data["user"]["name"] == "Test User"
    assert data["user"]["credits"] == 100
    STATE["token"] = data["token"]
    STATE["user"] = data["user"]
    STATE["email"] = email


def test_signup_duplicate_email():
    email = STATE.get("email")
    if not email:
        pytest.skip("signup test must run first")
    r = requests.post(f"{API}/auth/signup",
                      json={"email": email, "password": "testpass123", "name": "Dup"},
                      timeout=15)
    assert r.status_code == 400


def test_login_demo_user():
    r = requests.post(f"{API}/auth/login",
                      json={"email": "demo@creatorhub.ai", "password": "creator123"},
                      timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data
    assert data["user"]["email"] == "demo@creatorhub.ai"


def test_login_invalid():
    r = requests.post(f"{API}/auth/login",
                      json={"email": "demo@creatorhub.ai", "password": "wrongpw"},
                      timeout=15)
    assert r.status_code == 401


def test_me_with_token():
    token = STATE.get("token")
    assert token
    r = requests.get(f"{API}/auth/me",
                     headers={"Authorization": f"Bearer {token}"}, timeout=15)
    assert r.status_code == 200
    assert r.json()["email"] == STATE["email"]


def test_me_without_token():
    r = requests.get(f"{API}/auth/me", timeout=15)
    assert r.status_code == 401


# ---- Templates (public-ish but requires no auth) ----
def test_list_templates():
    r = requests.get(f"{API}/templates", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert "templates" in data
    assert len(data["templates"]) == 8
    for t in data["templates"]:
        assert {"id", "title", "category", "description", "thumbnail", "style", "platform"} <= set(t.keys())


# ---- Voices ----
def test_list_voices_auth_required():
    r = requests.get(f"{API}/voices", timeout=15)
    assert r.status_code == 401


def test_list_voices():
    token = STATE["token"]
    r = requests.get(f"{API}/voices", headers={"Authorization": f"Bearer {token}"}, timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert "voices" in data
    assert len(data["voices"]) == 9
    assert all("voice_id" in v and "name" in v for v in data["voices"])


# ---- Projects CRUD ----
def _auth():
    return {"Authorization": f"Bearer {STATE['token']}"}


def test_create_project():
    payload = {
        "product_name": "TEST_Aether Watch",
        "product_description": "Minimalist titanium smartwatch with cinematic UI.",
        "target_audience": "Affluent professionals 28-45",
        "goal": "Sell my product",
        "platform": "instagram",
        "style": "Cinematic",
    }
    r = requests.post(f"{API}/projects", json=payload, headers=_auth(), timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["product_name"] == payload["product_name"]
    assert data["status"] == "draft"
    assert "id" in data
    STATE["project_id"] = data["id"]


def test_get_project():
    pid = STATE["project_id"]
    r = requests.get(f"{API}/projects/{pid}", headers=_auth(), timeout=15)
    assert r.status_code == 200
    assert r.json()["id"] == pid


def test_list_projects_contains_created():
    r = requests.get(f"{API}/projects", headers=_auth(), timeout=15)
    assert r.status_code == 200
    ids = [p["id"] for p in r.json()]
    assert STATE["project_id"] in ids


def test_get_project_unauthorized():
    pid = STATE["project_id"]
    r = requests.get(f"{API}/projects/{pid}", timeout=10)
    assert r.status_code == 401


# ---- AI generation (long-running) ----
def test_generate_script():
    pid = STATE["project_id"]
    r = requests.post(f"{API}/projects/{pid}/script", headers=_auth(), timeout=MED_TIMEOUT)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["status"] == "script_ready"
    s = data["script"]
    assert s is not None
    for key in ("hook", "story", "problem", "solution", "emotional_trigger", "cta"):
        assert key in s and isinstance(s[key], str) and len(s[key]) > 5


def test_generate_scenes():
    pid = STATE["project_id"]
    r = requests.post(f"{API}/projects/{pid}/scenes", headers=_auth(), timeout=MED_TIMEOUT)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["status"] == "scenes_ready"
    scenes = data["scenes"]
    assert isinstance(scenes, list) and len(scenes) == 6
    for sc in scenes:
        for key in ("title", "visual_prompt", "camera_movement", "background_music", "voiceover"):
            assert key in sc and isinstance(sc[key], str)


def test_generate_voiceover():
    pid = STATE["project_id"]
    payload = {
        "project_id": pid,
        "voice_id": "21m00Tcm4TlvDq8ikWAM",  # Rachel
        "text": "Welcome to the future of cinematic advertising.",
    }
    r = requests.post(f"{API}/projects/{pid}/voiceover", json=payload, headers=_auth(), timeout=MED_TIMEOUT)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["voiceover_b64"]
    assert len(data["voiceover_b64"]) > 1000  # non-trivial mp3
    assert data["voice_id"] == payload["voice_id"]


def test_generate_scene_image():
    pid = STATE["project_id"]
    payload = {
        "project_id": pid,
        "scene_index": 0,
        "prompt": "A sleek titanium smartwatch resting on dark marble under amber light.",
    }
    r = requests.post(f"{API}/projects/{pid}/scene-image", json=payload, headers=_auth(), timeout=LONG_TIMEOUT)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "scene_images" in data
    assert "0" in data["scene_images"]
    assert len(data["scene_images"]["0"]) > 1000


# ---- Cleanup ----
def test_delete_project():
    pid = STATE["project_id"]
    r = requests.delete(f"{API}/projects/{pid}", headers=_auth(), timeout=15)
    assert r.status_code == 200
    # Verify gone
    r2 = requests.get(f"{API}/projects/{pid}", headers=_auth(), timeout=10)
    assert r2.status_code == 404
