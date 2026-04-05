import redis as redis_lib
from fastapi import HTTPException, Request
from app.config import settings

r = redis_lib.from_url(settings.REDIS_URL)

def rate_limit(max_requests: int = 10, window_seconds: int = 60):
    def dependency(request: Request):
        ip_address=request.client.host if request.client else "unknown",
        key = f"rate_limit:{ip_address}"
        count = int(r.incr(key))    # type: ignore
        if count == 1:
            r.expire(key, window_seconds)
        if count > max_requests:
            ttl = r.ttl(key)
            raise HTTPException(status_code=429, detail=f"Rate limit exceeded. Try again in {ttl} seconds.")
    return dependency