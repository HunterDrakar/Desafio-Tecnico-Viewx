from datetime import datetime
from pydantic import BaseModel


class ReelData(BaseModel):
    shortcode: str
    url: str
    published_at: datetime | None = None
    views: int | None = None
    likes: int | None = None
    comments: int | None = None
    caption: str | None = None
    is_crossposted_to_fb: bool | None = None
    thumbnail_url: str | None = None


class ScrapeRequest(BaseModel):
    username: str


class ScrapeResponse(BaseModel):
    username: str
    reels: list[ReelData]
    scraped_at: datetime
    method: str
    error: str | None = None
