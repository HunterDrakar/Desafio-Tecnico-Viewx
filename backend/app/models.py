from datetime import datetime
from typing import Literal

from pydantic import BaseModel

Platform = Literal["instagram", "tiktok"]


class ReelData(BaseModel):
    # Identificador opaco: no Instagram e o shortcode; no TikTok e o video id numerico.
    platform: Platform
    shortcode: str
    url: str
    published_at: datetime | None = None
    views: int | None = None
    likes: int | None = None
    comments: int | None = None
    caption: str | None = None
    # Nome da plataforma destino do cross-post (ex: "facebook") ou None se nao detectado / nao aplicavel.
    crosspost: str | None = None
    thumbnail_url: str | None = None


class ScrapeRequest(BaseModel):
    username: str
    platform: Platform = "instagram"


class ScrapeResponse(BaseModel):
    platform: Platform
    username: str
    reels: list[ReelData]
    scraped_at: datetime
    method: str
    error: str | None = None
