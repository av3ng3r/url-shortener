from fastapi import FastAPI, Depends, HTTPException, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from contextlib import asynccontextmanager
from typing import List, Optional
from collections import Counter
from app.database import get_db, engine
from app import models, schemas
from app.auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, require_user, bearer_scheme, OAuth2PasswordRequestForm
)
from app.encoder import encode_id, decode_code
from app.rate_limiter import rate_limit
from app.analytics import track_click
import redis as redis_lib
from app.config import settings

models.Base.metadata.create_all(bind=engine)
r = redis_lib.from_url(
    settings.REDIS_URL,
    socket_connect_timeout=5,
    socket_timeout=5,
    retry_on_timeout=True,
    health_check_interval=30
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("URL Shortener started")
    yield
    print("URL Shortener stopped")

app = FastAPI(title="URL Shortener", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    return {"status": "ok", "timestamp": datetime.utcnow()}

@app.post("/auth/login", include_in_schema=False)
def swagger_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, str(user.hashed_password)):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token({"sub": user.username})
    return {"access_token": token, "token_type": "bearer"}

@app.post("/auth/register", response_model=schemas.UserResponse)
def register(body: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == body.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(models.User).filter(models.User.username == body.username).first():
        raise HTTPException(status_code=400, detail="Username already taken")
    user = models.User(
        email=body.email,
        username=body.username,
        hashed_password=hash_password(body.password)
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@app.post("/auth/token", response_model=schemas.TokenResponse)
def login(body: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == body.username).first()
    if not user or not verify_password(body.password, str(user.hashed_password)):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token({"sub": user.username})
    return {"access_token": token, "token_type": "bearer"}

@app.post("/urls", response_model=schemas.URLResponse)
def create_url(
    body: schemas.URLCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
    _rate_limit = Depends(rate_limit(max_requests=10, window_seconds=60))
):
    # handle custom alias
    if body.custom_alias:
        existing = db.query(models.URL).filter(
            models.URL.custom_alias == body.custom_alias
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Custom alias already taken")

    expires_at = None
    if body.expires_in_days:
        expires_at = datetime.utcnow() + timedelta(days=body.expires_in_days)

    # create DB record first to get the auto ID
    url = models.URL(
        original_url=str(body.original_url),
        short_code="temp",
        custom_alias=body.custom_alias,
        expires_at=expires_at,
        owner_id=current_user.id if current_user else None
    )
    db.add(url)
    db.flush()  # get the ID without committing

    # now encode the real ID
    short_code = encode_id(int(url.id))
    url.short_code = short_code
    db.commit()
    db.refresh(url)

    url.short_url = f"{settings.BASE_DOMAIN}/{body.custom_alias or short_code}"
    return url

@app.get("/urls/my", response_model=List[schemas.URLResponse])
def my_urls(
    db: Session = Depends(get_db),
    current_user = Depends(require_user),
    page: int = 1,
    limit: int = 20
):
    offset = (page - 1) * limit
    urls = db.query(models.URL).filter(
        models.URL.owner_id == current_user.id,
        models.URL.is_active == True
    ).order_by(models.URL.created_at.desc()).offset(offset).limit(limit).all()
    for url in urls:
        url.short_url = f"{settings.BASE_DOMAIN}/{url.custom_alias or url.short_code}"
    return urls

@app.get("/urls/{code}/stats", response_model=schemas.StatsResponse)
def get_stats(code: str, db: Session = Depends(get_db), current_user = Depends(require_user)):
    url = db.query(models.URL).filter(
        (models.URL.short_code == code) | (models.URL.custom_alias == code)
    ).first()
    if not url:
        raise HTTPException(status_code=404, detail="URL not found")
    if url.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your URL")

    clicks = db.query(models.Click).filter(models.Click.url_id == url.id).all()
    unique_ips = len(set(c.ip_address for c in clicks if c.ip_address))
    device_counts = Counter(c.device_type for c in clicks if c.device_type)
    browser_counts = Counter(c.browser for c in clicks if c.browser)
    referrer_counts = Counter(c.referrer for c in clicks if c.referrer)

    clicks_by_day = {}
    for click in clicks:
        day = click.clicked_at.strftime("%Y-%m-%d")
        clicks_by_day[day] = clicks_by_day.get(day, 0) + 1

    return schemas.StatsResponse(
        short_code=url.short_code,
        original_url=url.original_url,
        total_clicks=url.click_count,
        unique_visitors=unique_ips,
        clicks_by_device=dict(device_counts),
        clicks_by_browser=dict(browser_counts),
        clicks_by_day=[{"date": k, "clicks": v} for k, v in sorted(clicks_by_day.items())],
        top_referrers=[{"referrer": k, "clicks": v} for k, v in referrer_counts.most_common(10)]
    )

@app.delete("/urls/{code}")
def delete_url(code: str, db: Session = Depends(get_db), current_user = Depends(require_user)):
    url = db.query(models.URL).filter(
        (models.URL.short_code == code) | (models.URL.custom_alias == code)
    ).first()
    if not url:
        raise HTTPException(status_code=404, detail="URL not found")
    if url.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your URL")
    url.is_active = False
    db.commit()
    return {"message": "URL deleted"}

@app.get("/{code}")
def redirect(
    code: str,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    # check Redis cache first
    cache_key = f"url:{code}"
    cached = r.get(cache_key)

    if cached:
        original_url = cached.decode()
    else:
        url = db.query(models.URL).filter(
            (models.URL.short_code == code) | (models.URL.custom_alias == code),
            models.URL.is_active == True
        ).first()
        if not url:
            raise HTTPException(status_code=404, detail="URL not found")
        if url.expires_at and url.expires_at < datetime.utcnow():
            raise HTTPException(status_code=410, detail="URL has expired")

        original_url = url.original_url
        r.setex(cache_key, 3600, original_url)

        # track click in background — redirect is never blocked
        background_tasks.add_task(
            track_click,
            db=db,
            url=url,
            ip_address=request.client.host,
            user_agent_string=request.headers.get("user-agent", ""),
            referrer=request.headers.get("referer", "")
        )

    return RedirectResponse(url=original_url, status_code=302)