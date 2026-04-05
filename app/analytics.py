from sqlalchemy.orm import Session
from sqlalchemy import update
from app import models
from user_agents import parse
from datetime import datetime

def track_click(
    db: Session,
    url: models.URL,
    ip_address: str,
    user_agent_string: str,
    referrer: str
):
    ua = parse(user_agent_string)

    if ua.is_mobile:
        device_type = "mobile"
    elif ua.is_tablet:
        device_type = "tablet"
    else:
        device_type = "desktop"

    click = models.Click(
        url_id=url.id,
        clicked_at=datetime.utcnow(),
        ip_address=ip_address,
        country=None,
        device_type=device_type,
        browser=ua.browser.family,
        referrer=referrer if referrer else None
    )
    db.add(click)
    db.execute(
        update(models.URL)
        .where(models.URL.id == url.id)
        .values(click_count=models.URL.click_count + 1)
    )
    db.commit()