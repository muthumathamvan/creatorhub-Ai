"""Backend tests for Brand Kit endpoints (GET/POST/DELETE /api/brand-kit).

Covers:
- Empty GET returns all-null fields with 200
- POST upsert + partial update preserves prior fields
- DELETE clears the kit
- Auth required (401 without token)
- Per-user isolation (demo vs admin)
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"

DEMO = {"email": "demo@creatorhub.ai", "password": "creator123"}
ADMIN = {"email": "admin@creatorhub.ai", "password": "Admin@2026"}


def _login(creds):
    r = requests.post(f"{API}/auth/login", json=creds, timeout=30)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def demo_token():
    return _login(DEMO)


@pytest.fixture(scope="module")
def admin_token():
    return _login(ADMIN)


@pytest.fixture(scope="module", autouse=True)
def _clean_demo(demo_token, admin_token):
    # ensure clean state before tests
    requests.delete(f"{API}/brand-kit", headers={"Authorization": f"Bearer {demo_token}"}, timeout=30)
    requests.delete(f"{API}/brand-kit", headers={"Authorization": f"Bearer {admin_token}"}, timeout=30)
    yield
    requests.delete(f"{API}/brand-kit", headers={"Authorization": f"Bearer {demo_token}"}, timeout=30)
    requests.delete(f"{API}/brand-kit", headers={"Authorization": f"Bearer {admin_token}"}, timeout=30)


# ------------------------------------------------------------------
# Auth requirements
# ------------------------------------------------------------------
class TestBrandKitAuth:
    def test_get_requires_auth(self):
        r = requests.get(f"{API}/brand-kit", timeout=30)
        assert r.status_code in (401, 403), f"expected 401/403, got {r.status_code}"

    def test_post_requires_auth(self):
        r = requests.post(f"{API}/brand-kit", json={"brand_name": "X"}, timeout=30)
        assert r.status_code in (401, 403)

    def test_delete_requires_auth(self):
        r = requests.delete(f"{API}/brand-kit", timeout=30)
        assert r.status_code in (401, 403)


# ------------------------------------------------------------------
# Empty / null behavior
# ------------------------------------------------------------------
class TestBrandKitEmpty:
    def test_get_empty_returns_nulls(self, demo_token):
        r = requests.get(f"{API}/brand-kit", headers={"Authorization": f"Bearer {demo_token}"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        # all model fields should be None / null
        for k in ["brand_name", "tagline", "logo_b64", "logo_mime",
                  "primary_color", "accent_color", "website", "voice_tone", "updated_at"]:
            assert k in data, f"missing key {k}"
            assert data[k] is None, f"expected {k}=None on empty kit, got {data[k]!r}"


# ------------------------------------------------------------------
# Upsert + partial update
# ------------------------------------------------------------------
class TestBrandKitUpsert:
    def test_post_full_payload(self, demo_token):
        payload = {
            "brand_name": "TEST_HaloAudio",
            "tagline": "Sleep deeper.",
            "primary_color": "#F5A623",
            "accent_color": "#FFC462",
            "website": "haloaudio.test",
            "voice_tone": "Calm, confident",
            "logo_b64": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9ZjSyKkAAAAASUVORK5CYII=",
            "logo_mime": "image/png",
        }
        r = requests.post(f"{API}/brand-kit", json=payload,
                          headers={"Authorization": f"Bearer {demo_token}"}, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["brand_name"] == "TEST_HaloAudio"
        assert data["tagline"] == "Sleep deeper."
        assert data["primary_color"] == "#F5A623"
        assert data["website"] == "haloaudio.test"
        assert data["voice_tone"] == "Calm, confident"
        assert data["logo_mime"] == "image/png"
        assert data["logo_b64"] and len(data["logo_b64"]) > 10
        assert data["updated_at"] is not None
        assert isinstance(data["updated_at"], str)

    def test_get_after_post_returns_values(self, demo_token):
        r = requests.get(f"{API}/brand-kit", headers={"Authorization": f"Bearer {demo_token}"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data["brand_name"] == "TEST_HaloAudio"
        assert data["tagline"] == "Sleep deeper."

    def test_partial_update_preserves_other_fields(self, demo_token):
        # post only tagline — brand_name etc. should remain
        r = requests.post(f"{API}/brand-kit", json={"tagline": "Engineered for sleep."},
                          headers={"Authorization": f"Bearer {demo_token}"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data["tagline"] == "Engineered for sleep."
        assert data["brand_name"] == "TEST_HaloAudio", "partial update should NOT clear brand_name"
        assert data["primary_color"] == "#F5A623"
        assert data["website"] == "haloaudio.test"

        # verify persistence via GET
        r2 = requests.get(f"{API}/brand-kit", headers={"Authorization": f"Bearer {demo_token}"}, timeout=30)
        d2 = r2.json()
        assert d2["tagline"] == "Engineered for sleep."
        assert d2["brand_name"] == "TEST_HaloAudio"


# ------------------------------------------------------------------
# Per-user isolation
# ------------------------------------------------------------------
class TestBrandKitIsolation:
    def test_admin_does_not_see_demo_kit(self, admin_token):
        r = requests.get(f"{API}/brand-kit", headers={"Authorization": f"Bearer {admin_token}"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        # admin has no kit set (cleaned in fixture)
        assert data["brand_name"] is None
        assert data["tagline"] is None


# ------------------------------------------------------------------
# Delete
# ------------------------------------------------------------------
class TestBrandKitDelete:
    def test_delete_clears_kit(self, demo_token):
        r = requests.delete(f"{API}/brand-kit", headers={"Authorization": f"Bearer {demo_token}"}, timeout=30)
        assert r.status_code == 200
        assert r.json().get("ok") is True

        r2 = requests.get(f"{API}/brand-kit", headers={"Authorization": f"Bearer {demo_token}"}, timeout=30)
        assert r2.status_code == 200
        data = r2.json()
        for k in ["brand_name", "tagline", "logo_b64", "primary_color",
                  "accent_color", "website", "voice_tone", "updated_at"]:
            assert data[k] is None, f"after delete {k} should be None, got {data[k]!r}"
