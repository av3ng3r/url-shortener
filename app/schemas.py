from pydantic import BaseModel, HttpUrl, field_validator
from datetime import datetime
from typing import Optional, List
import re

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime
    is_active: bool

    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class URLCreate(BaseModel):
    original_url: HttpUrl
    custom_alias: Optional[str] = None
    expires_in_days: Optional[int] = None

    @field_validator('custom_alias')
    @classmethod
    def validate_alias(cls, v):
        if v and not re.match(r'^[a-zA-Z0-9_-]{3,20}$', v):
            raise ValueError('Alias must be 3-20 chars, alphanumeric, dash or underscore only')
        return v
    
class URLResponse(BaseModel):
    id: int
    original_url: HttpUrl
    short_code: str
    custom_alias: Optional[str] = None
    short_url: str
    click_count: int
    is_active: bool
    created_at: datetime
    expires_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class ClickResponse(BaseModel):
    clicked_at: datetime
    country: Optional[str] = None
    device_type: Optional[str] = None
    browser: Optional[str] = None
    referrer: Optional[str] = None

    class Config:
        from_attributes = True

class StatsResponse(BaseModel):
    short_code: str
    original_url: HttpUrl
    total_clicks: int
    unique_visitors: int
    clicks_by_device: dict
    clicks_by_browser: dict
    clicks_by_day: List[dict]
    top_referrers: List[dict]