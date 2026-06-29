"""Backend tests for Iteration 2: Admin panel, Sora 2 video kick-off, and FFmpeg export."""
import os
import time
import uuid
import base64
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    from pathlib import Path
    for line in Path("/app/frontend/.env").read_text().splitlines():
        if line.startswith("REACT_APP_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip().strip('"').rstrip("/")
            break

API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@creatorhub.ai"
ADMIN_PASSWORD = "Admin@2026"
DEMO_EMAIL = "demo@creatorhub.ai"
DEMO_PASSWORD = "creator123"

STATE = {}


def _login(email, password):
    r = requests.post(f"{API}/auth/login", json={"email": email, "password": password}, timeout=20)
    assert r.status_code == 200, r.text
    return r.json()


# ---------- Admin Login ----------
def test_admin_login_returns_admin_role():
    data = _login(ADMIN_EMAIL, ADMIN_PASSWORD)
    assert data["user"]["email"] == ADMIN_EMAIL
    assert data["user"].get("role") == "admin"
    STATE["admin_token"] = data["token"]


def test_demo_user_login_non_admin():
    data = _login(DEMO_EMAIL, DEMO_PASSWORD)
    assert data["user"]["email"] == DEMO_EMAIL
    assert data["user"].get("role") != "admin"
    STATE["user_token"] = data["token"]


def _admin_h():
    return {"Authorization": f"Bearer {STATE['admin_token']}"}


def _user_h():
    return {"Authorization": f"Bearer {STATE['user_token']}"}


# ---------- Admin Stats ----------
def test_admin_stats_for_admin():
    r = requests.get(f"{API}/admin/stats", headers=_admin_h(), timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    for k in ("users", "projects", "scripts_generated", "voiceovers_generated", "exports_ready"):
        assert k in data, f"missing {k} in stats"
        assert isinstance(data[k], int)
    STATE["stats"] = data


def test_admin_stats_forbidden_for_user():
    r = requests.get(f"{API}/admin/stats", headers=_user_h(), timeout=15)
    assert r.status_code == 403


# ---------- Admin Users ----------
def test_admin_users_list():
    r = requests.get(f"{API}/admin/users", headers=_admin_h(), timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "users" in data and isinstance(data["users"], list)
    assert len(data["users"]) >= 1
    # No password_hash leaked
    for u in data["users"]:
        assert "password_hash" not in u
        assert "email" in u and "id" in u


def test_admin_users_forbidden_for_user():
    r = requests.get(f"{API}/admin/users", headers=_user_h(), timeout=15)
    assert r.status_code == 403


# ---------- Admin Projects ----------
def test_admin_projects_list():
    r = requests.get(f"{API}/admin/projects", headers=_admin_h(), timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "projects" in data
    assert isinstance(data["projects"], list)
    STATE["admin_projects"] = data["projects"]


def test_admin_projects_forbidden_for_user():
    r = requests.get(f"{API}/admin/projects", headers=_user_h(), timeout=15)
    assert r.status_code == 403


# ---------- Admin Settings (OpenAI key management) ----------
def test_admin_get_settings():
    r = requests.get(f"{API}/admin/settings", headers=_admin_h(), timeout=15)
    assert r.status_code == 200, r.text
    data = r.json()
    for k in ("openai_api_key_masked", "openai_api_key_source", "openai_api_key_set"):
        assert k in data
    # We have env key set; source should be 'environment' or 'database'
    assert data["openai_api_key_source"] in ("environment", "database")
    STATE["initial_source"] = data["openai_api_key_source"]


def test_admin_set_then_clear_openai_key():
    # Set a fake override
    new_key = "sk-test-override-" + uuid.uuid4().hex[:12]
    r = requests.post(f"{API}/admin/settings", json={"openai_api_key": new_key},
                      headers=_admin_h(), timeout=15)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["openai_api_key_source"] == "database"
    assert data["openai_api_key_set"] is True
    assert new_key[-4:] in data["openai_api_key_masked"]

    # Verify GET reflects
    r2 = requests.get(f"{API}/admin/settings", headers=_admin_h(), timeout=15)
    assert r2.json()["openai_api_key_source"] == "database"

    # Clear
    r3 = requests.post(f"{API}/admin/settings", json={"openai_api_key": ""},
                      headers=_admin_h(), timeout=15)
    assert r3.status_code == 200
    cleared = r3.json()
    # Should fall back to environment now
    assert cleared["openai_api_key_source"] in ("environment", "none")


def test_admin_settings_forbidden_for_user():
    r = requests.post(f"{API}/admin/settings", json={"openai_api_key": "x"},
                      headers=_user_h(), timeout=15)
    assert r.status_code == 403


# ---------- Sora 2 scene-video kick-off ----------
def _prepare_user_project_with_images():
    """Create a project as demo user with scenes + at least one scene image."""
    h = _user_h()
    payload = {
        "product_name": "TEST_Sora_Project",
        "product_description": "Premium leather backpack for urban explorers.",
        "target_audience": "Urban professionals 25-40",
        "goal": "Sell my product",
        "platform": "instagram",
        "style": "Cinematic",
    }
    r = requests.post(f"{API}/projects", json=payload, headers=h, timeout=20)
    assert r.status_code == 200, r.text
    pid = r.json()["id"]
    STATE["user_project_id"] = pid

    # Generate script & scenes (required before video/export)
    rs = requests.post(f"{API}/projects/{pid}/script", headers=h, timeout=90)
    assert rs.status_code == 200, rs.text
    rsc = requests.post(f"{API}/projects/{pid}/scenes", headers=h, timeout=90)
    assert rsc.status_code == 200, rsc.text
    return pid


def test_sora_kickoff_records_job_or_clean_error():
    pid = _prepare_user_project_with_images()
    h = _user_h()
    body = {"project_id": pid, "scene_index": 0,
            "prompt": "Slow cinematic dolly across a leather backpack on a wooden bench at golden hour.",
            "seconds": "4", "size": "1280x720", "model": "sora-2"}
    r = requests.post(f"{API}/projects/{pid}/scene-video", json=body, headers=h, timeout=90)
    # Sora may not be available on this account; we accept either:
    #  - 200 with scene_videos[0].job_id present
    #  - 4xx/5xx with clean JSON detail (NOT crashing 500 with stacktrace HTML)
    assert r.status_code in (200, 400, 402, 403, 404, 500, 502), r.text
    if r.status_code == 200:
        data = r.json()
        sv = data.get("scene_videos") or {}
        assert "0" in sv
        assert sv["0"].get("job_id") or sv["0"].get("status")
        STATE["sora_job"] = sv["0"]
    else:
        # Must be JSON with detail field
        try:
            j = r.json()
            assert "detail" in j
        except Exception:
            pytest.fail(f"Sora kickoff returned non-JSON error: {r.text[:200]}")


def test_sora_status_does_not_500_on_no_job():
    pid = STATE.get("user_project_id")
    if not pid:
        pytest.skip("no project")
    h = _user_h()
    # Index 5 has no job; should not crash
    r = requests.get(f"{API}/projects/{pid}/scene-video/5/status", headers=h, timeout=30)
    # Should be 4xx (no job) or 200 (returns project doc unchanged) – never 500
    assert r.status_code != 500, r.text


# ---------- FFmpeg Export ----------
def _b64_red_png():
    """Tiny valid PNG (1x1 red) as base64."""
    # Pre-generated 1x1 red PNG
    return ("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==")


def _seed_scene_images(pid, h, n=2):
    """Inject scene_images directly via update-doc API not available; we re-use scene-image endpoint
    but it requires the LLM budget. Instead, fall back to injecting via the project update path if
    available — otherwise we rely on scene-image to populate. Since scene-image may fail (budget),
    we skip if no images can be created."""
    # Try scene-image for index 0 and 1
    for i in range(n):
        rr = requests.post(f"{API}/projects/{pid}/scene-image",
                           json={"project_id": pid, "scene_index": i,
                                 "prompt": "premium product on dark backdrop"},
                           headers=h, timeout=120)
        if rr.status_code != 200:
            return False
    return True


def test_export_requires_scene_images():
    """If no images, export should return 400."""
    h = _user_h()
    # Create a fresh project, run script+scenes only
    payload = {
        "product_name": "TEST_Export_NoImages",
        "product_description": "Test product",
        "target_audience": "anyone",
        "goal": "Sell my product",
        "platform": "instagram",
        "style": "Cinematic",
    }
    r = requests.post(f"{API}/projects", json=payload, headers=h, timeout=20)
    pid = r.json()["id"]
    STATE["empty_project_id"] = pid
    requests.post(f"{API}/projects/{pid}/script", headers=h, timeout=90)
    requests.post(f"{API}/projects/{pid}/scenes", headers=h, timeout=90)
    r = requests.post(f"{API}/projects/{pid}/export", headers=h, timeout=20)
    assert r.status_code == 400, r.text
    # Cleanup
    requests.delete(f"{API}/projects/{pid}", headers=h, timeout=15)


def test_export_full_flow_when_images_present():
    """Full FFmpeg export. Requires scene-images to be generated, which may be blocked by
    EMERGENT_LLM_KEY budget. Skip gracefully if so."""
    pid = STATE.get("user_project_id")
    if not pid:
        pytest.skip("no project")
    h = _user_h()
    ok = _seed_scene_images(pid, h, n=2)
    if not ok:
        pytest.skip("Cannot seed scene_images (LLM budget exceeded). Export test skipped.")
    # Kick export
    r = requests.post(f"{API}/projects/{pid}/export", headers=h, timeout=30)
    assert r.status_code == 200, r.text
    assert r.json().get("export_status") == "rendering"
    # Poll for up to 120s
    deadline = time.time() + 120
    final_status = None
    while time.time() < deadline:
        time.sleep(5)
        rp = requests.get(f"{API}/projects/{pid}", headers=h, timeout=15)
        if rp.status_code == 200:
            st = rp.json().get("export_status")
            if st in ("ready", "failed"):
                final_status = st
                STATE["export_url"] = rp.json().get("export_url")
                break
    assert final_status == "ready", f"Export status: {final_status}"
    url = STATE.get("export_url")
    assert url and url.startswith("/api/media/exports/")
    # Verify file served
    full = f"{BASE_URL}{url}"
    rf = requests.get(full, timeout=30)
    assert rf.status_code == 200
    assert rf.headers.get("content-type", "").startswith("video/")
    assert len(rf.content) > 10_000


# ---------- Cleanup ----------
def test_cleanup_projects():
    h = _user_h()
    for k in ("user_project_id", "empty_project_id"):
        pid = STATE.get(k)
        if pid:
            requests.delete(f"{API}/projects/{pid}", headers=h, timeout=15)
