# Udyam Registration — FastAPI Backend

REST API backend for the Udyam Registration form, implementing Aadhaar + OTP and PAN validation steps.

## Tech Stack

- **Python 3.11+**, FastAPI
- **SQLAlchemy** (async) — ORM with asyncpg (PostgreSQL) or aiosqlite (dev/test)
- **Pydantic v2** — request/response validation
- **Alembic** — database migrations
- **pytest + httpx** — async test suite
- **SlowAPI** — rate limiting

## Quick Start

### 1. Install dependencies

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
```

### 2. Configure environment

```bash
# .env is pre-configured for SQLite (no PostgreSQL needed for dev)
# For PostgreSQL, update DATABASE_URL in .env:
# DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/udyam_db
```

### 3. Start the dev server

```bash
uvicorn app.main:app --reload --port 8000
```

The API will be available at http://localhost:8000

📄 **Swagger UI**: http://localhost:8000/docs
📄 **ReDoc**: http://localhost:8000/redoc

### 4. Run tests

```bash
pytest app/tests/ -v --asyncio-mode=auto
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | SQLite (local) | Async database connection string |
| `TEST_DATABASE_URL` | SQLite in-memory | Test database URL |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed origins |
| `OTP_EXPIRY_SECONDS` | `300` | OTP validity window (seconds) |
| `OTP_RATE_LIMIT` | `5/minute` | Rate limit for OTP endpoints |
| `DEV_MODE` | `true` | When true, returns plaintext OTP in responses |

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/aadhaar/validate` | Validate Aadhaar + generate OTP |
| POST | `/api/v1/aadhaar/verify-otp` | Verify OTP code |
| POST | `/api/v1/pan/validate` | Validate PAN (requires Aadhaar verified) |
| POST | `/api/v1/submit` | Finalize registration |
| GET | `/api/v1/submissions/{id}` | Retrieve submission |
| GET | `/api/v1/pincode/{pincode}` | Proxy India Post PIN code API |
| GET | `/health` | Health check |

## Security

- **Aadhaar**: Stored as SHA-256 hash + masked display string (`XXXXXXXX1234`). Never stored or returned in plaintext.
- **OTP**: Hashed before storage. Max 3 verification attempts. 5-minute expiry.
- **Rate limiting**: OTP endpoints limited to 5 requests/minute per IP.
- **CORS**: Configured for Next.js frontend origin only.

## Project Structure

```
backend/
├── app/
│   ├── api/v1/          # API route handlers
│   │   ├── aadhaar.py   # Aadhaar + OTP endpoints
│   │   ├── pan.py       # PAN validation endpoint
│   │   └── submissions.py # Submit + retrieve + pincode
│   ├── core/
│   │   ├── config.py    # Pydantic-settings configuration
│   │   └── database.py  # Async SQLAlchemy setup
│   ├── models/
│   │   └── submission.py # SQLAlchemy models
│   ├── schemas/
│   │   ├── aadhaar.py   # Pydantic request/response models
│   │   ├── pan.py
│   │   └── submission.py
│   ├── services/
│   │   ├── validation.py # Regex + business rule validation
│   │   └── otp_service.py # Mock OTP generation/verification
│   ├── tests/
│   │   ├── conftest.py  # Test fixtures (SQLite, AsyncClient)
│   │   ├── test_aadhaar.py
│   │   ├── test_pan.py
│   │   └── test_submissions.py
│   └── main.py          # FastAPI app entry point
├── .env                 # Local environment config
├── .env.example         # Template for env vars
└── requirements.txt     # Python dependencies
```
