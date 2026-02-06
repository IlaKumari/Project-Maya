## Project Maya Backend (FastAPI)

Local backend service for scan-based measurement estimation.

### Setup
```bash
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

### Run
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Endpoint
`POST /scan` (multipart/form-data)
- `height` (cm)
- `weight` (kg)
- `gender` (`male` | `female` | `other`)
- `scan_file` (optional `.glb` / `.gltf`)

Returns:
```json
{
  "measurements": { "height": 175, "chest": 98, "waist": 88, "hips": 102, "gender": "male" },
  "confidence": 90,
  "warnings": []
}
```

### User Endpoints
- `POST /users/register` `{ "email": "...", "password": "...", "name": "..." }`
- `POST /users/login` `{ "email": "...", "password": "..." }`
- `GET /users/me/{user_id}` returns latest measurements + last confirmed size
- `GET /admin/export/scans.csv?limit=1000` exports scan data as CSV

### Storage
SQLite database: `backend/maya.db`  
Uploaded scan files: `backend/uploads/`  
Retention: ~6 months (background cleanup every 6 hours)

### Upload Limits & Encryption
- Max upload size: `MAYA_MAX_UPLOAD_MB` (default `25`)
- Encrypted at rest using `MAYA_FILE_KEY` (Fernet key)
  - Generate: `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`

### Admin Auth
- Admin CSV export requires `X-Admin-Key` header.
- Set `MAYA_ADMIN_KEY` in the environment.
