"""CreatorHub AI - FastAPI backend
Premium AI video creation SaaS.
"""
from fastapi import FastAPI, APIRouter, HTTPException, Depends, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import base64
import json
import subprocess
import bcrypt
import httpx
import jwt as pyjwt
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Union
from datetime import datetime, timezone, timedelta

# from emergentintegrations.llm.chat import LlmChat, UserMessage
# from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration
from openai import OpenAI
from elevenlabs.client import ElevenLabs
from elevenlabs import VoiceSettings

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# ------------------------------------------------------------------
# Config
# ------------------------------------------------------------------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]
ELEVENLABS_API_KEY = os.environ["ELEVENLABS_API_KEY"]
JWT_SECRET = os.environ["JWT_SECRET"]
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@creatorhub.ai")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "Admin@2026")
MEDIA_DIR = Path(os.environ.get("MEDIA_DIR", str(ROOT_DIR / "media")))
MEDIA_DIR.mkdir(parents=True, exist_ok=True)
(MEDIA_DIR / "videos").mkdir(parents=True, exist_ok=True)
(MEDIA_DIR / "exports").mkdir(parents=True, exist_ok=True)
(MEDIA_DIR / "tmp").mkdir(parents=True, exist_ok=True)

JWT_ALG = "HS256"
JWT_EXPIRES_HOURS = 24 * 7

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

eleven_client = ElevenLabs(api_key=ELEVENLABS_API_KEY)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("creatorhub")

app = FastAPI(title="CreatorHub AI")
api_router = APIRouter(prefix="/api")
bearer_scheme = HTTPBearer(auto_error=False)

# ------------------------------------------------------------------
# Models
# ------------------------------------------------------------------
class UserSignup(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: str
    email: str
    name: str
    credits: int
    role: str = "user"
    created_at: str

class AuthResponse(BaseModel):
    token: str
    user: UserOut

class ProjectCreate(BaseModel):
    product_name: str
    product_description: str
    target_audience: str
    goal: str
    platform: str
    style: str = "Cinematic"

class ScriptOut(BaseModel):
    hook: str
    story: str
    problem: str
    solution: str
    emotional_trigger: str
    cta: str

class SceneOut(BaseModel):
    title: str
    visual_prompt: str
    camera_movement: str
    background_music: str
    voiceover: str

class SceneVideoOut(BaseModel):
    job_id: Optional[str] = None
    status: str = "idle"  # idle | queued | in_progress | completed | failed
    progress: Optional[int] = None
    url: Optional[str] = None
    error: Optional[str] = None

class ProjectOut(BaseModel):
    id: str
    user_id: str
    product_name: str
    product_description: str
    target_audience: str
    goal: str
    platform: str
    style: str
    script: Optional[ScriptOut] = None
    scenes: List[SceneOut] = []
    voiceover_b64: Optional[str] = None
    voice_id: Optional[str] = None
    scene_images: dict = {}
    scene_videos: dict = {}  # idx -> {job_id, status, url, error}
    export_url: Optional[str] = None
    export_status: str = "idle"  # idle | rendering | ready | failed
    created_at: str
    status: str = "draft"

class VoiceRequest(BaseModel):
    project_id: str
    voice_id: str
    text: str

class SceneImageRequest(BaseModel):
    project_id: str
    scene_index: int
    prompt: str

class SceneVideoRequest(BaseModel):
    scene_index: int
    prompt: str
    model: str = "sora-2"
    size: str = "1280x720"
    seconds: Union[str, int] = "4"  # accepts "4"/"8"/"12" or 4/8/12

class AdminSettingsIn(BaseModel):
    openai_api_key: Optional[str] = None

class BrandKitIn(BaseModel):
    brand_name: Optional[str] = None
    tagline: Optional[str] = None
    logo_b64: Optional[str] = None  # base64-encoded image (PNG/JPG/SVG)
    logo_mime: Optional[str] = None  # e.g. "image/png"
    primary_color: Optional[str] = None  # e.g. "#F5A623"
    accent_color: Optional[str] = None
    website: Optional[str] = None
    voice_tone: Optional[str] = None  # e.g. "Confident, witty"

class BrandKitOut(BaseModel):
    brand_name: Optional[str] = None
    tagline: Optional[str] = None
    logo_b64: Optional[str] = None
    logo_mime: Optional[str] = None
    primary_color: Optional[str] = None
    accent_color: Optional[str] = None
    website: Optional[str] = None
    voice_tone: Optional[str] = None
    updated_at: Optional[str] = None

# ------------------------------------------------------------------
# Helpers
# ------------------------------------------------------------------
def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_pw(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRES_HOURS),
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

async def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer_scheme)) -> dict:
    if not creds:
        raise HTTPException(status_code=401, detail="Missing token")
    try:
        payload = pyjwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALG])
        user_id = payload["sub"]
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return user

def user_to_out(u: dict) -> UserOut:
    return UserOut(
        id=u["id"], email=u["email"], name=u["name"],
        credits=u.get("credits", 100),
        role=u.get("role", "user"),
        created_at=u["created_at"],
    )

async def get_openai_key() -> str:
    """Runtime OpenAI key — settings doc takes precedence over env."""
    s = await db.settings.find_one({"_id": "global"})
    if s and s.get("openai_api_key"):
        return s["openai_api_key"]
    return os.environ.get("OPENAI_API_KEY", "")

# ------------------------------------------------------------------
# Auth Routes
# ------------------------------------------------------------------
@api_router.post("/auth/signup", response_model=AuthResponse)
async def signup(body: UserSignup):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": body.email.lower(),
        "name": body.name,
        "password_hash": hash_pw(body.password),
        "credits": 100,
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    return AuthResponse(token=create_token(user_id), user=user_to_out(doc))

@api_router.post("/auth/login", response_model=AuthResponse)
async def login(body: UserLogin):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_pw(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return AuthResponse(token=create_token(user["id"]), user=user_to_out(user))

@api_router.get("/auth/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return user_to_out(user)

# ------------------------------------------------------------------
# AI Services (script + scenes)
# ------------------------------------------------------------------



def llm_chat(session_id: str, system_msg: str, user_message: str):
    client = OpenAI(api_key=OPENAI_API_KEY)
    response = client.responses.create(
        model="gpt-5",
        instructions=system_msg,
        input=user_message,
    )

    return response.output_text

def _parse_json(text: str, arr: bool = False):
    text = (text or "").strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.startswith("json"):
            text = text[4:]
    open_c, close_c = ("[", "]") if arr else ("{", "}")
    s = text.find(open_c)
    e = text.rfind(close_c)
    if s >= 0 and e > s:
        text = text[s:e + 1]
    return json.loads(text)

async def generate_script_ai(p: dict) -> ScriptOut:
    system = (
        "You are CreatorHub AI's elite Creative Director — Hollywood commercials for Nike, Apple, Tesla. "
        "Respond ONLY with valid JSON, no markdown."
    )
    style_brief = {
        "Luxury": "Premium, slow-burn, evocative.",
        "Corporate": "Confident, polished, ROI-focused.",
        "Viral": "Punchy hook, fast cuts, scroll-stopping.",
        "Cinematic": "Hollywood arc, sweeping imagery.",
        "Emotional": "Heartfelt, story-led, vulnerable.",
        "Educational": "Informative, value-first.",
    }.get(p.get("style", "Cinematic"), "Cinematic")
    prompt = (
        f"Write a 6-part video script.\nProduct: {p['product_name']}\n"
        f"Description: {p['product_description']}\nAudience: {p['target_audience']}\n"
        f"Goal: {p['goal']}\nPlatform: {p['platform']}\nStyle: {style_brief}\n\n"
        f"Return JSON with keys: hook, story, problem, solution, emotional_trigger, cta. "
        f"Each 1-2 punchy sentences."
    )
    chat = llm_chat(f"script-{uuid.uuid4()}", system)
    resp = await chat.send_message(UserMessage(text=prompt))
    return ScriptOut(**_parse_json(resp if isinstance(resp, str) else str(resp)))

async def generate_scenes_ai(p: dict, script: ScriptOut) -> List[SceneOut]:
    system = "CreatorHub AI's cinematic scene director. Convert script into 6 scenes. Return ONLY valid JSON array."
    prompt = (
        f"Product: {p['product_name']} - {p['product_description']}\nStyle: {p.get('style','Cinematic')}\n"
        f"Hook: {script.hook}\nStory: {script.story}\nProblem: {script.problem}\nSolution: {script.solution}\n"
        f"Emotional: {script.emotional_trigger}\nCTA: {script.cta}\n\n"
        f"Generate 6 scenes. Each MUST have keys: title (e.g. 'Product Introduction', 'Problem', "
        f"'Transformation', 'Benefits', 'Social Proof', 'CTA'), visual_prompt (vivid Hollywood-grade "
        f"visual description, 1-2 sentences), camera_movement, background_music, voiceover (1 sentence). "
        f"Return JSON array of 6 objects."
    )
    chat = llm_chat(f"scenes-{uuid.uuid4()}", system)
    resp = await chat.send_message(UserMessage(text=prompt))
    arr = _parse_json(resp if isinstance(resp, str) else str(resp), arr=True)
    return [SceneOut(**s) for s in arr][:6]

# ------------------------------------------------------------------
# Project Routes
# ------------------------------------------------------------------
@api_router.post("/projects", response_model=ProjectOut)
async def create_project(body: ProjectCreate, user: dict = Depends(get_current_user)):
    project_id = str(uuid.uuid4())
    doc = {
        "id": project_id, "user_id": user["id"],
        "product_name": body.product_name, "product_description": body.product_description,
        "target_audience": body.target_audience, "goal": body.goal,
        "platform": body.platform, "style": body.style,
        "script": None, "scenes": [], "voiceover_b64": None, "voice_id": None,
        "scene_images": {}, "scene_videos": {},
        "export_url": None, "export_status": "idle",
        "status": "draft",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.projects.insert_one(doc)
    doc.pop("_id", None)
    return ProjectOut(**doc)

@api_router.get("/projects", response_model=List[ProjectOut])
async def list_projects(user: dict = Depends(get_current_user)):
    docs = await db.projects.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [ProjectOut(**d) for d in docs]

@api_router.get("/projects/{project_id}", response_model=ProjectOut)
async def get_project(project_id: str, user: dict = Depends(get_current_user)):
    doc = await db.projects.find_one({"id": project_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectOut(**doc)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, user: dict = Depends(get_current_user)):
    res = await db.projects.delete_one({"id": project_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"ok": True}

@api_router.post("/projects/{project_id}/script", response_model=ProjectOut)
async def gen_script(project_id: str, user: dict = Depends(get_current_user)):
    doc = await db.projects.find_one({"id": project_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    try:
        script = await generate_script_ai(doc)
    except Exception as e:
        logger.exception("Script gen failed")
        raise HTTPException(status_code=500, detail=f"Script generation failed: {e}")
    await db.projects.update_one({"id": project_id}, {"$set": {"script": script.model_dump(), "status": "script_ready"}})
    doc["script"] = script.model_dump()
    doc["status"] = "script_ready"
    return ProjectOut(**doc)

@api_router.post("/projects/{project_id}/scenes", response_model=ProjectOut)
async def gen_scenes(project_id: str, user: dict = Depends(get_current_user)):
    doc = await db.projects.find_one({"id": project_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    if not doc.get("script"):
        raise HTTPException(status_code=400, detail="Generate script first")
    try:
        scenes = await generate_scenes_ai(doc, ScriptOut(**doc["script"]))
    except Exception as e:
        logger.exception("Scenes gen failed")
        raise HTTPException(status_code=500, detail=f"Scene generation failed: {e}")
    scene_dicts = [s.model_dump() for s in scenes]
    await db.projects.update_one({"id": project_id}, {"$set": {"scenes": scene_dicts, "status": "scenes_ready"}})
    doc["scenes"] = scene_dicts
    doc["status"] = "scenes_ready"
    return ProjectOut(**doc)

@api_router.post("/projects/{project_id}/voiceover", response_model=ProjectOut)
async def gen_voiceover(project_id: str, body: VoiceRequest, user: dict = Depends(get_current_user)):
    doc = await db.projects.find_one({"id": project_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    try:
        audio_iter = eleven_client.text_to_speech.convert(
            text=body.text, voice_id=body.voice_id, model_id="eleven_multilingual_v2",
            voice_settings=VoiceSettings(stability=0.55, similarity_boost=0.75, style=0.35, use_speaker_boost=True),
        )
        audio_bytes = b"".join(audio_iter)
        b64 = base64.b64encode(audio_bytes).decode()
    except Exception as e:
        logger.exception("Voiceover failed")
        raise HTTPException(status_code=500, detail=f"Voiceover generation failed: {e}")
    await db.projects.update_one({"id": project_id}, {"$set": {"voiceover_b64": b64, "voice_id": body.voice_id, "status": "voice_ready"}})
    doc["voiceover_b64"] = b64
    doc["voice_id"] = body.voice_id
    doc["status"] = "voice_ready"
    return ProjectOut(**doc)

@api_router.post("/projects/{project_id}/scene-image", response_model=ProjectOut)
async def gen_scene_image(project_id: str, body: SceneImageRequest, user: dict = Depends(get_current_user)):
    doc = await db.projects.find_one({"id": project_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    try:
        image_gen = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
        images = await image_gen.generate_images(
            prompt=f"Cinematic, photorealistic, premium ad visual. {body.prompt}. 35mm film, shallow DOF, dramatic lighting.",
            model="gpt-image-1", number_of_images=1,
        )
        if not images:
            raise HTTPException(status_code=500, detail="No image generated")
        b64 = base64.b64encode(images[0]).decode()
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Scene image failed")
        raise HTTPException(status_code=500, detail=f"Image generation failed: {e}")
    scene_images = doc.get("scene_images", {}) or {}
    scene_images[str(body.scene_index)] = b64
    await db.projects.update_one({"id": project_id}, {"$set": {"scene_images": scene_images}})
    doc["scene_images"] = scene_images
    return ProjectOut(**doc)

# ------------------------------------------------------------------
# Sora 2 Video Generation (uses user-owned OpenAI key)
# ------------------------------------------------------------------
OPENAI_API_BASE = "https://api.openai.com/v1"

@api_router.post("/projects/{project_id}/scene-video", response_model=ProjectOut)
async def kick_scene_video(project_id: str, body: SceneVideoRequest, user: dict = Depends(get_current_user)):
    doc = await db.projects.find_one({"id": project_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    key = await get_openai_key()
    if not key:
        raise HTTPException(status_code=400, detail="OpenAI API key not configured. Admin must set it in /admin.")
    try:
        async with httpx.AsyncClient(timeout=60.0) as cli:
            r = await cli.post(
                f"{OPENAI_API_BASE}/videos",
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                json={
                    "model": body.model,
                    "prompt": f"Cinematic, photorealistic, premium ad. {body.prompt}",
                    "size": body.size,
                    "seconds": str(body.seconds),
                },
            )
            if r.status_code >= 400:
                raise HTTPException(status_code=502, detail=f"OpenAI Sora error: {r.text}")
            data = r.json()
            job_id = data.get("id")
            status = data.get("status", "queued")
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Sora kick failed")
        raise HTTPException(status_code=500, detail=f"Failed to start video: {e}")

    scene_videos = doc.get("scene_videos", {}) or {}
    scene_videos[str(body.scene_index)] = {
        "job_id": job_id, "status": status, "url": None, "error": None,
    }
    await db.projects.update_one({"id": project_id}, {"$set": {"scene_videos": scene_videos}})
    doc["scene_videos"] = scene_videos
    return ProjectOut(**doc)

@api_router.get("/projects/{project_id}/scene-video/{scene_index}/status", response_model=ProjectOut)
async def scene_video_status(project_id: str, scene_index: int, user: dict = Depends(get_current_user)):
    doc = await db.projects.find_one({"id": project_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    scene_videos = doc.get("scene_videos", {}) or {}
    entry = scene_videos.get(str(scene_index))
    if not entry or not entry.get("job_id"):
        raise HTTPException(status_code=404, detail="Video job not found")
    if entry.get("status") == "completed" and entry.get("url"):
        return ProjectOut(**doc)

    key = await get_openai_key()
    if not key:
        raise HTTPException(status_code=400, detail="OpenAI key not configured")
    job_id = entry["job_id"]
    try:
        async with httpx.AsyncClient(timeout=60.0) as cli:
            r = await cli.get(f"{OPENAI_API_BASE}/videos/{job_id}", headers={"Authorization": f"Bearer {key}"})
            if r.status_code >= 400:
                entry["status"] = "failed"
                entry["error"] = r.text[:500]
                scene_videos[str(scene_index)] = entry
                await db.projects.update_one({"id": project_id}, {"$set": {"scene_videos": scene_videos}})
                doc["scene_videos"] = scene_videos
                return ProjectOut(**doc)
            data = r.json()
            status = data.get("status", "in_progress")
            progress = data.get("progress")
            entry["status"] = status
            entry["progress"] = progress
            if status == "completed":
                # download MP4
                dl = await cli.get(
                    f"{OPENAI_API_BASE}/videos/{job_id}/content",
                    headers={"Authorization": f"Bearer {key}"},
                    params={"variant": "video"},
                    follow_redirects=True,
                )
                if dl.status_code >= 400:
                    entry["status"] = "failed"
                    entry["error"] = f"download: {dl.text[:200]}"
                else:
                    fname = f"{project_id}_scene_{scene_index}_{job_id}.mp4"
                    fpath = MEDIA_DIR / "videos" / fname
                    fpath.write_bytes(dl.content)
                    entry["url"] = f"/api/media/videos/{fname}"
            elif status == "failed":
                entry["error"] = json.dumps(data.get("error", "failed"))
    except Exception as e:
        logger.exception("Sora poll failed")
        entry["status"] = "failed"
        entry["error"] = str(e)[:500]

    scene_videos[str(scene_index)] = entry
    await db.projects.update_one({"id": project_id}, {"$set": {"scene_videos": scene_videos}})
    doc["scene_videos"] = scene_videos
    return ProjectOut(**doc)

# ------------------------------------------------------------------
# FFmpeg Export (Ken Burns slideshow + voiceover)
# ------------------------------------------------------------------
def _run_ffmpeg(args: List[str]) -> None:
    proc = subprocess.run(args, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg failed: {proc.stderr[-1200:]}")

def _build_export(project: dict, out_path: Path) -> None:
    """Render scene_images (Ken Burns) + voiceover into single mp4 at out_path."""
    pid = project["id"]
    scenes = project.get("scenes", []) or []
    scene_images = project.get("scene_images", {}) or {}
    voice_b64 = project.get("voiceover_b64")
    if not scenes:
        raise RuntimeError("No scenes to export")
    indices = [i for i in range(len(scenes)) if scene_images.get(str(i))]
    if not indices:
        raise RuntimeError("No scene images rendered yet. Generate visuals first.")

    tmp = MEDIA_DIR / "tmp" / pid
    tmp.mkdir(parents=True, exist_ok=True)
    clip_files: List[Path] = []

    # Each scene: 5s clip with Ken Burns pan/zoom (zoompan filter)
    duration = 5
    fps = 30
    total_frames = duration * fps
    target = "1280:720"

    for i in indices:
        img_b64 = scene_images[str(i)]
        img_bytes = base64.b64decode(img_b64)
        img_path = tmp / f"scene_{i}.png"
        img_path.write_bytes(img_bytes)
        clip_path = tmp / f"clip_{i}.mp4"
        # zoompan: gentle zoom-in from 1.0 → 1.15 over total_frames
        zp = (
            f"scale=8000:-1,"
            f"zoompan=z='min(zoom+0.0007,1.15)':"
            f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
            f"d={total_frames}:s={target.replace(':', 'x')}:fps={fps},"
            f"format=yuv420p"
        )
        _run_ffmpeg([
            "ffmpeg", "-y", "-loop", "1", "-i", str(img_path),
            "-vf", zp, "-t", str(duration), "-r", str(fps),
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast",
            str(clip_path),
        ])
        clip_files.append(clip_path)

    # Concat clips
    concat_list = tmp / "concat.txt"
    concat_list.write_text("\n".join(f"file '{p}'" for p in clip_files))
    concat_path = tmp / "concat.mp4"
    _run_ffmpeg([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list),
        "-c", "copy", str(concat_path),
    ])

    # Add voiceover audio if present
    if voice_b64:
        audio_path = tmp / "voice.mp3"
        audio_path.write_bytes(base64.b64decode(voice_b64))
        _run_ffmpeg([
            "ffmpeg", "-y", "-i", str(concat_path), "-i", str(audio_path),
            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
            str(out_path),
        ])
    else:
        _run_ffmpeg(["ffmpeg", "-y", "-i", str(concat_path), "-c", "copy", str(out_path)])


async def _export_task(project_id: str):
    """Background task: render export and update project doc."""
    doc = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not doc:
        return
    out_name = f"{project_id}.mp4"
    out_path = MEDIA_DIR / "exports" / out_name
    try:
        await db.projects.update_one({"id": project_id}, {"$set": {"export_status": "rendering"}})
        # ffmpeg in a thread (subprocess.run is sync)
        import asyncio
        await asyncio.get_event_loop().run_in_executor(None, _build_export, doc, out_path)
        await db.projects.update_one(
            {"id": project_id},
            {"$set": {"export_status": "ready", "export_url": f"/api/media/exports/{out_name}"}},
        )
    except Exception as e:
        logger.exception("Export failed")
        await db.projects.update_one(
            {"id": project_id},
            {"$set": {"export_status": "failed", "export_error": str(e)[:800]}},
        )


@api_router.post("/projects/{project_id}/export", response_model=ProjectOut)
async def export_project(
    project_id: str,
    bg: BackgroundTasks,
    user: dict = Depends(get_current_user),
):
    doc = await db.projects.find_one({"id": project_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    if not doc.get("scenes"):
        raise HTTPException(status_code=400, detail="Generate scenes first")
    scene_images = doc.get("scene_images") or {}
    if not scene_images:
        raise HTTPException(status_code=400, detail="Generate scene visuals first")
    await db.projects.update_one({"id": project_id}, {"$set": {"export_status": "rendering", "export_url": None}})
    doc["export_status"] = "rendering"
    doc["export_url"] = None
    bg.add_task(_export_task, project_id)
    return ProjectOut(**doc)

# ------------------------------------------------------------------
# Brand Kit
# ------------------------------------------------------------------
@api_router.get("/brand-kit", response_model=BrandKitOut)
async def get_brand_kit(user: dict = Depends(get_current_user)):
    doc = await db.brand_kits.find_one({"user_id": user["id"]}, {"_id": 0, "user_id": 0})
    return BrandKitOut(**(doc or {}))

@api_router.post("/brand-kit", response_model=BrandKitOut)
async def upsert_brand_kit(body: BrandKitIn, user: dict = Depends(get_current_user)):
    update = {k: v for k, v in body.model_dump().items() if v is not None}
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.brand_kits.update_one(
        {"user_id": user["id"]},
        {"$set": update, "$setOnInsert": {"user_id": user["id"], "created_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    saved = await db.brand_kits.find_one({"user_id": user["id"]}, {"_id": 0, "user_id": 0})
    return BrandKitOut(**(saved or {}))

@api_router.delete("/brand-kit")
async def delete_brand_kit(user: dict = Depends(get_current_user)):
    await db.brand_kits.delete_one({"user_id": user["id"]})
    return {"ok": True}

# ------------------------------------------------------------------
# Voices & Templates
# ------------------------------------------------------------------
CURATED_VOICES = [
    {"voice_id": "21m00Tcm4TlvDq8ikWAM", "name": "Rachel", "gender": "female", "accent": "American", "vibe": "Warm, narrative"},
    {"voice_id": "AZnzlk1XvdvUeBnXmlld", "name": "Domi", "gender": "female", "accent": "American", "vibe": "Strong, confident"},
    {"voice_id": "EXAVITQu4vr4xnSDxMaL", "name": "Bella", "gender": "female", "accent": "American", "vibe": "Soft, friendly"},
    {"voice_id": "ErXwobaYiN019PkySvjV", "name": "Antoni", "gender": "male", "accent": "American", "vibe": "Well-rounded, modern"},
    {"voice_id": "MF3mGyEYCl7XYWbV9V6O", "name": "Elli", "gender": "female", "accent": "American", "vibe": "Emotional, youthful"},
    {"voice_id": "TxGEqnHWrfWFTfGW9XjX", "name": "Josh", "gender": "male", "accent": "American", "vibe": "Deep, grounded"},
    {"voice_id": "VR6AewLTigWG4xSOukaG", "name": "Arnold", "gender": "male", "accent": "American", "vibe": "Crisp, authoritative"},
    {"voice_id": "pNInz6obpgDQGcFmaJgB", "name": "Adam", "gender": "male", "accent": "American", "vibe": "Deep narrator"},
    {"voice_id": "yoZ06aMxZJJ28mfd3POQ", "name": "Sam", "gender": "male", "accent": "American", "vibe": "Raspy, casual"},
]

@api_router.get("/voices")
async def list_voices(user: dict = Depends(get_current_user)):
    return {"voices": CURATED_VOICES}

TEMPLATES = [
    {"id": "real-estate-luxury", "title": "Luxury Real Estate Tour", "category": "Real Estate",
     "description": "Sweeping cinematic property reveals with golden-hour drone shots.",
     "thumbnail": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800",
     "style": "Cinematic", "platform": "instagram"},
    {"id": "saas-explainer", "title": "SaaS Product Explainer", "category": "SaaS",
     "description": "Clear, modern product walk-through with confident narration.",
     "thumbnail": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800",
     "style": "Corporate", "platform": "linkedin"},
    {"id": "fashion-luxe", "title": "Fashion Drop Teaser", "category": "Fashion",
     "description": "Slow-motion, high-fashion editorial cuts.",
     "thumbnail": "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800",
     "style": "Luxury", "platform": "tiktok"},
    {"id": "auto-commercial", "title": "Automotive Commercial", "category": "Automotive",
     "description": "Cinematic road shots, engine close-ups, hero reveal.",
     "thumbnail": "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800",
     "style": "Cinematic", "platform": "youtube"},
    {"id": "ecom-product", "title": "E-commerce Product Hero", "category": "E-commerce",
     "description": "Studio-grade product reveal with crisp on-screen claims.",
     "thumbnail": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800",
     "style": "Corporate", "platform": "instagram"},
    {"id": "ugc-viral", "title": "UGC Viral Hook", "category": "Social",
     "description": "Authentic, fast-cut UGC built for scroll-stopping hooks.",
     "thumbnail": "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800",
     "style": "Viral", "platform": "tiktok"},
    {"id": "healthcare-trust", "title": "Healthcare Trust Story", "category": "Healthcare",
     "description": "Emotional patient transformation with calm narration.",
     "thumbnail": "https://images.unsplash.com/photo-1581595220892-b0739db3ba8c?w=800",
     "style": "Emotional", "platform": "facebook"},
    {"id": "edu-course", "title": "Online Course Promo", "category": "Education",
     "description": "Confident teacher-led promo with bold typography.",
     "thumbnail": "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800",
     "style": "Educational", "platform": "youtube"},
]

@api_router.get("/templates")
async def list_templates():
    return {"templates": TEMPLATES}

# ------------------------------------------------------------------
# Admin Routes
# ------------------------------------------------------------------
def _mask_key(k: Optional[str]) -> str:
    if not k:
        return ""
    if len(k) <= 12:
        return "***"
    return f"{k[:7]}…{k[-4:]}"

@api_router.get("/admin/stats")
async def admin_stats(admin: dict = Depends(require_admin)):
    users_count = await db.users.count_documents({})
    projects_count = await db.projects.count_documents({})
    scripts_count = await db.projects.count_documents({"script": {"$ne": None}})
    voice_count = await db.projects.count_documents({"voiceover_b64": {"$ne": None}})
    exports_count = await db.projects.count_documents({"export_status": "ready"})
    return {
        "users": users_count,
        "projects": projects_count,
        "scripts_generated": scripts_count,
        "voiceovers_generated": voice_count,
        "exports_ready": exports_count,
    }

@api_router.get("/admin/users")
async def admin_users(admin: dict = Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(500)
    return {"users": users}

@api_router.get("/admin/projects")
async def admin_projects(admin: dict = Depends(require_admin)):
    docs = await db.projects.find({}, {"_id": 0, "voiceover_b64": 0, "scene_images": 0}).sort("created_at", -1).to_list(500)
    return {"projects": docs}

@api_router.get("/admin/settings")
async def admin_get_settings(admin: dict = Depends(require_admin)):
    s = await db.settings.find_one({"_id": "global"}) or {}
    env_key = os.environ.get("OPENAI_API_KEY", "")
    db_key = s.get("openai_api_key", "")
    active_key = db_key or env_key
    return {
        "openai_api_key_masked": _mask_key(active_key),
        "openai_api_key_source": "database" if db_key else ("environment" if env_key else "none"),
        "openai_api_key_set": bool(active_key),
    }

@api_router.post("/admin/settings")
async def admin_update_settings(body: AdminSettingsIn, admin: dict = Depends(require_admin)):
    update = {}
    if body.openai_api_key is not None:
        # empty string means clear DB override → fall back to env
        update["openai_api_key"] = body.openai_api_key.strip()
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
    update["updated_by"] = admin["email"]
    await db.settings.update_one({"_id": "global"}, {"$set": update}, upsert=True)
    return await admin_get_settings(admin)  # type: ignore

# ------------------------------------------------------------------
# Health & Admin Seeding
# ------------------------------------------------------------------
@api_router.get("/")
async def root():
    return {"app": "CreatorHub AI", "status": "ok"}


async def seed_admin():
    existing = await db.users.find_one({"email": ADMIN_EMAIL.lower()})
    if existing:
        # Ensure admin role
        if existing.get("role") != "admin":
            await db.users.update_one({"id": existing["id"]}, {"$set": {"role": "admin"}})
            logger.info("Promoted %s to admin", ADMIN_EMAIL)
        return
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id, "email": ADMIN_EMAIL.lower(),
        "name": "CreatorHub Admin",
        "password_hash": hash_pw(ADMIN_PASSWORD),
        "credits": 100000, "role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    logger.info("Seeded admin user: %s", ADMIN_EMAIL)

# ------------------------------------------------------------------
# Wire up
# ------------------------------------------------------------------
app.include_router(api_router)

# Static media (served via ingress at /api/media/...)
app.mount("/api/media", StaticFiles(directory=str(MEDIA_DIR)), name="media")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"], allow_headers=["*"],
)

@app.on_event("startup")
async def on_startup():
    await seed_admin()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
