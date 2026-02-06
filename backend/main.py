from fastapi import FastAPI, File, Form, UploadFile, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from typing import Optional, Dict, Any, Generator
import sqlite3
import hashlib
import os
import threading
import time
import io
import csv
from datetime import datetime, timedelta
from cryptography.fernet import Fernet

app = FastAPI(title="Project Maya Scan API", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def clamp(value: float, min_v: float, max_v: float) -> float:
    return max(min_v, min(max_v, value))


BASE_DIR = os.path.dirname(__file__)
DB_PATH = os.path.join(BASE_DIR, "maya.db")
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
MAX_UPLOAD_MB = float(os.environ.get("MAYA_MAX_UPLOAD_MB", "25"))
MAX_UPLOAD_BYTES = int(MAX_UPLOAD_MB * 1024 * 1024)


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            privacy_accepted INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS scans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            height REAL,
            weight REAL,
            gender TEXT,
            chest INTEGER,
            waist INTEGER,
            hips INTEGER,
            confidence INTEGER,
            file_name TEXT,
            file_type TEXT,
            file_size INTEGER,
            created_at TEXT NOT NULL
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS size_confirmations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            size TEXT NOT NULL,
            product_id TEXT,
            brand TEXT,
            category TEXT,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()


def cleanup_old_records(conn: sqlite3.Connection) -> None:
    cutoff = datetime.utcnow() - timedelta(days=183)
    cutoff_str = cutoff.isoformat()
    conn.execute("DELETE FROM scans WHERE created_at < ?", (cutoff_str,))
    conn.execute("DELETE FROM size_confirmations WHERE created_at < ?", (cutoff_str,))
    conn.commit()


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    hashed = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120000)
    return salt.hex() + ":" + hashed.hex()


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, hash_hex = stored.split(":")
        salt = bytes.fromhex(salt_hex)
        hashed = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120000)
        return hashed.hex() == hash_hex
    except Exception:
        return False


def get_fernet() -> Fernet:
    key = os.environ.get("MAYA_FILE_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="Server encryption key not configured.")
    return Fernet(key.encode("utf-8"))


def validate_upload(filename: str, content_type: Optional[str]) -> None:
    name = (filename or "").lower()
    if not (name.endswith(".glb") or name.endswith(".gltf")):
        raise HTTPException(status_code=400, detail="Unsupported file type. Use .glb or .gltf.")
    if content_type:
        allowed = {
            "model/gltf-binary",
            "model/gltf+json",
            "application/octet-stream",
            "application/json",
        }
        if content_type not in allowed:
            raise HTTPException(status_code=400, detail="Unsupported content type for 3D scan.")


def require_admin(request: Request) -> None:
    admin_key = os.environ.get("MAYA_ADMIN_KEY")
    if not admin_key:
        raise HTTPException(status_code=500, detail="Admin key not configured.")
    header_key = request.headers.get("X-Admin-Key")
    if not header_key or header_key != admin_key:
        raise HTTPException(status_code=401, detail="Unauthorized.")


def estimate_measurements(height: float, weight: float, gender: str) -> Dict[str, Any]:
    base = {
        "male": {"height": 175, "chest": 98, "waist": 88, "hips": 102},
        "female": {"height": 172, "chest": 91, "waist": 72, "hips": 96},
        "other": {"height": 174, "chest": 94, "waist": 80, "hips": 99},
    }[gender]

    weight_baseline = 75 if gender == "male" else 60 if gender == "female" else 65
    weight_factor = (weight - weight_baseline) / 10.0

    chest = round(base["chest"] + weight_factor * 1.6)
    waist = round(base["waist"] + weight_factor * 1.3)
    hips = round(base["hips"] + weight_factor * 1.5)

    warnings = []
    if height < 150 or height > 195:
        warnings.append("Height outside typical range; accuracy may drop.")
    if weight < 45 or weight > 110:
        warnings.append("Weight outside typical range; accuracy may drop.")
    if gender == "other":
        warnings.append("Using a unisex model; size confidence may vary.")

    variance = (abs(chest - base["chest"]) + abs(waist - base["waist"]) + abs(hips - base["hips"])) / 3
    confidence = 96 - variance * 2 - len(warnings) * 3
    confidence = int(clamp(confidence, 75, 96))

    return {
        "measurements": {
            "height": int(round(height)),
            "chest": int(chest),
            "waist": int(waist),
            "hips": int(hips),
            "gender": gender,
        },
        "confidence": confidence,
        "warnings": warnings,
    }


@app.get("/health")
def health() -> Dict[str, str]:
    return {"status": "ok"}


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    # background cleanup thread
    def cleanup_loop() -> None:
        while True:
            try:
                conn = get_conn()
                cleanup_old_records(conn)
                conn.close()
            except Exception:
                pass
            time.sleep(6 * 60 * 60)  # every 6 hours

    t = threading.Thread(target=cleanup_loop, daemon=True)
    t.start()


@app.post("/users/register")
def register_user(payload: Dict[str, Any]) -> Dict[str, Any]:
    email = (payload.get("email") or "").strip().lower()
    name = (payload.get("name") or "").strip()
    password = payload.get("password") or ""

    if not email or not name or not password:
        raise HTTPException(status_code=400, detail="Missing required fields.")

    conn = get_conn()
    cleanup_old_records(conn)
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO users (email, name, password_hash, privacy_accepted, created_at) VALUES (?, ?, ?, ?, ?)",
            (email, name, hash_password(password), 0, datetime.utcnow().isoformat()),
        )
        conn.commit()
        user_id = cur.lastrowid
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=409, detail="User already exists.")

    conn.close()
    return {"user_id": user_id, "name": name}


@app.post("/users/login")
def login_user(payload: Dict[str, Any]) -> Dict[str, Any]:
    email = (payload.get("email") or "").strip().lower()
    password = payload.get("password") or ""

    if not email or not password:
        raise HTTPException(status_code=400, detail="Missing credentials.")

    conn = get_conn()
    cleanup_old_records(conn)
    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE email = ?", (email,))
    row = cur.fetchone()
    if not row or not verify_password(password, row["password_hash"]):
        conn.close()
        raise HTTPException(status_code=401, detail="Invalid credentials.")

    cur.execute(
        "SELECT size FROM size_confirmations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
        (row["id"],),
    )
    last_size_row = cur.fetchone()
    conn.close()

    return {
        "user_id": row["id"],
        "name": row["name"],
        "last_confirmed_size": last_size_row["size"] if last_size_row else None,
    }


@app.get("/users/me/{user_id}")
def get_user(user_id: int) -> Dict[str, Any]:
    conn = get_conn()
    cleanup_old_records(conn)
    cur = conn.cursor()
    cur.execute("SELECT id, email, name, privacy_accepted, created_at FROM users WHERE id = ?", (user_id,))
    user = cur.fetchone()
    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="User not found.")

    cur.execute(
        "SELECT chest, waist, hips, height, gender, confidence, created_at FROM scans WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
        (user_id,),
    )
    scan = cur.fetchone()

    cur.execute(
        "SELECT size, product_id, brand, category, created_at FROM size_confirmations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
        (user_id,),
    )
    size = cur.fetchone()
    conn.close()

    return {
        "user": dict(user),
        "latest_measurements": dict(scan) if scan else None,
        "last_confirmed_size": dict(size) if size else None,
    }


@app.get("/admin/export/scans.csv")
def export_scans(request: Request, limit: int = 1000) -> StreamingResponse:
    require_admin(request)
    conn = get_conn()
    cleanup_old_records(conn)
    cur = conn.cursor()
    cur.execute(
        """
        SELECT id, user_id, height, weight, gender, chest, waist, hips, confidence,
               file_name, file_type, file_size, created_at
        FROM scans
        ORDER BY created_at DESC
        LIMIT ?
        """,
        (max(1, min(limit, 5000)),),
    )
    rows = cur.fetchall()
    conn.close()

    def generate() -> Generator[str, None, None]:
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            "id", "user_id", "height", "weight", "gender", "chest", "waist", "hips",
            "confidence", "file_name", "file_type", "file_size", "created_at"
        ])
        yield output.getvalue()
        output.seek(0)
        output.truncate(0)

        for row in rows:
            writer.writerow([
                row["id"], row["user_id"], row["height"], row["weight"], row["gender"],
                row["chest"], row["waist"], row["hips"], row["confidence"],
                row["file_name"], row["file_type"], row["file_size"], row["created_at"],
            ])
            yield output.getvalue()
            output.seek(0)
            output.truncate(0)

    return StreamingResponse(generate(), media_type="text/csv")


@app.post("/scan")
async def scan(
    height: float = Form(...),
    weight: float = Form(...),
    gender: str = Form(...),
    user_id: Optional[int] = Form(None),
    privacy_accepted: Optional[bool] = Form(None),
    scan_file: Optional[UploadFile] = File(None),
) -> Dict[str, Any]:
    # Validate minimal inputs
    gender = gender if gender in ("male", "female", "other") else "other"
    height = float(clamp(height, 120, 220))
    weight = float(clamp(weight, 35, 140))

    result = estimate_measurements(height, weight, gender)

    # Store file if provided (encrypted at rest)
    saved_file_name = None
    saved_file_type = None
    saved_file_size = None
    if scan_file:
        validate_upload(scan_file.filename or "", scan_file.content_type)
        try:
            content = await scan_file.read()
            if len(content) > MAX_UPLOAD_BYTES:
                raise HTTPException(status_code=413, detail="Scan file too large.")

            safe_name = f"{int(time.time())}_{scan_file.filename}"
            file_path = os.path.join(UPLOAD_DIR, safe_name + ".enc")
            fernet = get_fernet()
            encrypted = fernet.encrypt(content)
            with open(file_path, "wb") as f:
                f.write(encrypted)

            saved_file_name = safe_name + ".enc"
            saved_file_type = scan_file.content_type
            saved_file_size = len(content)
        finally:
            try:
                await scan_file.close()
            except Exception:
                pass

    conn = get_conn()
    cleanup_old_records(conn)
    if user_id:
        if privacy_accepted:
            conn.execute("UPDATE users SET privacy_accepted = 1 WHERE id = ?", (user_id,))
        conn.execute(
            """
            INSERT INTO scans (user_id, height, weight, gender, chest, waist, hips, confidence, file_name, file_type, file_size, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                height,
                weight,
                gender,
                result["measurements"]["chest"],
                result["measurements"]["waist"],
                result["measurements"]["hips"],
                result["confidence"],
                saved_file_name,
                saved_file_type,
                saved_file_size,
                datetime.utcnow().isoformat(),
            ),
        )
        conn.commit()

        cur = conn.cursor()
        cur.execute(
            "SELECT size FROM size_confirmations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
            (user_id,),
        )
        last_size_row = cur.fetchone()
        if last_size_row:
            result["last_confirmed_size"] = last_size_row["size"]
    conn.close()

    return result


@app.post("/size/confirm")
def confirm_size(payload: Dict[str, Any]) -> Dict[str, Any]:
    user_id = payload.get("user_id")
    size = payload.get("size")
    product_id = payload.get("product_id")
    brand = payload.get("brand")
    category = payload.get("category")

    if not user_id or not size:
        raise HTTPException(status_code=400, detail="Missing user_id or size.")

    conn = get_conn()
    cleanup_old_records(conn)
    conn.execute(
        """
        INSERT INTO size_confirmations (user_id, size, product_id, brand, category, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (user_id, size, product_id, brand, category, datetime.utcnow().isoformat()),
    )
    conn.commit()
    conn.close()

    return {"status": "ok"}
