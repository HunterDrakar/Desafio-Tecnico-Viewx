import logging
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.models import ScrapeRequest, ScrapeResponse
from app.scraper.instagram import scrape_reels
from app.scraper.graphql import RateLimitError

logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Instagram Reels Scraper")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/api/reels", response_model=ScrapeResponse)
async def get_reels(request: ScrapeRequest):
    username = request.username.strip().lower().lstrip("@")

    if not username:
        raise HTTPException(status_code=400, detail="Username nao pode ser vazio")

    try:
        reels, method = await scrape_reels(username)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except RateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))

    return ScrapeResponse(
        username=username,
        reels=reels,
        scraped_at=datetime.now(timezone.utc),
        method=method,
    )
