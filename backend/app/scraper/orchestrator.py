"""
Orquestrador multi-plataforma: despacha para o scraper da plataforma solicitada,
tenta REST primeiro e cai para Playwright como fallback. Cache in-memory por
(platform, username) com TTL configuravel por plataforma.
"""

import logging
import time
from typing import Awaitable, Callable

from app.models import Platform, ReelData
from app.scraper.base import RateLimitError
from app.scraper.instagram.rest import scrape_rest as scrape_instagram_rest
from app.scraper.instagram.browser import scrape_browser as scrape_instagram_browser
from app.scraper.tiktok.rest import scrape_rest as scrape_tiktok_rest
from app.scraper.tiktok.browser import scrape_browser as scrape_tiktok_browser

logger = logging.getLogger(__name__)

ScraperFn = Callable[[str], Awaitable[list[ReelData]]]

# (rest_scraper, browser_scraper, cache_ttl_seconds)
SCRAPERS: dict[Platform, tuple[ScraperFn, ScraperFn, int]] = {
    "instagram": (scrape_instagram_rest, scrape_instagram_browser, 300),
    # TikTok tem rate limit mais agressivo -- TTL maior.
    "tiktok": (scrape_tiktok_rest, scrape_tiktok_browser, 600),
}

_cache: dict[tuple[Platform, str], tuple[list[ReelData], str, float]] = {}


def _get_cached(key: tuple[Platform, str], ttl: int) -> tuple[list[ReelData], str] | None:
    entry = _cache.get(key)
    if entry:
        reels, method, timestamp = entry
        if time.time() - timestamp < ttl:
            return reels, method
        del _cache[key]
    expired = [
        k for k, (_, _, ts) in _cache.items()
        if time.time() - ts >= SCRAPERS[k[0]][2]
    ]
    for k in expired:
        _cache.pop(k, None)
    return None


def _set_cache(key: tuple[Platform, str], reels: list[ReelData], method: str) -> None:
    _cache[key] = (reels, method, time.time())


async def scrape_reels(platform: Platform, username: str) -> tuple[list[ReelData], str]:
    """
    Scraping dos reels de um usuario numa plataforma. Retorna (reels, metodo).
    """
    if platform not in SCRAPERS:
        raise ValueError(f"Plataforma '{platform}' nao suportada")

    rest_scraper, browser_scraper, ttl = SCRAPERS[platform]
    key = (platform, username)

    cached = _get_cached(key, ttl)
    if cached:
        logger.info(f"Cache hit para {platform}:@{username}")
        return cached

    try:
        logger.info(f"Tentando REST direto para {platform}:@{username}")
        reels = await rest_scraper(username)
        if reels:
            logger.info(f"REST retornou {len(reels)} reels")
            _set_cache(key, reels, "rest")
            return reels, "rest"
    except ValueError:
        # Perfil privado/inexistente -- deterministico, nao tenta fallback.
        raise
    except RateLimitError:
        # Rate limit afeta os dois caminhos -- propagar sem tentar Playwright.
        raise
    except Exception as e:
        logger.warning(f"REST falhou: {e}")

    logger.info(f"Fallback para Playwright para {platform}:@{username}")
    reels = await browser_scraper(username)
    if reels:
        logger.info(f"Playwright retornou {len(reels)} reels")
        _set_cache(key, reels, "playwright")
        return reels, "playwright"

    raise RuntimeError(f"Nao foi possivel extrair reels de {platform}:@{username}")
