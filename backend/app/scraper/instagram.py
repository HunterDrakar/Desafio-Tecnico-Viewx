"""
Orquestrador de scraping: tenta GraphQL direto, fallback para Playwright.
Inclui cache in-memory com TTL de 5 minutos.
"""

import logging
import time

from app.models import ReelData
from app.scraper.graphql import scrape_graphql, RateLimitError
from app.scraper.browser import scrape_browser

logger = logging.getLogger(__name__)

CACHE_TTL = 300  # 5 minutos
_cache: dict[str, tuple[list[ReelData], str, float]] = {}


def _get_cached(username: str) -> tuple[list[ReelData], str] | None:
    """Retorna resultado do cache se ainda valido."""
    if username in _cache:
        reels, method, timestamp = _cache[username]
        if time.time() - timestamp < CACHE_TTL:
            return reels, method
        del _cache[username]
    # Limpar entradas expiradas
    expired = [k for k, (_, _, ts) in _cache.items() if time.time() - ts >= CACHE_TTL]
    for k in expired:
        del _cache[k]
    return None


def _set_cache(username: str, reels: list[ReelData], method: str) -> None:
    """Salva resultado no cache."""
    _cache[username] = (reels, method, time.time())


async def scrape_reels(username: str) -> tuple[list[ReelData], str]:
    """
    Scraping dos reels de um usuario.
    Retorna (lista_de_reels, metodo_usado).
    """
    # Verificar cache
    cached = _get_cached(username)
    if cached:
        logger.info(f"Cache hit para @{username}")
        return cached

    # Tentar GraphQL direto primeiro (rapido)
    try:
        logger.info(f"Tentando GraphQL direto para @{username}")
        reels = await scrape_graphql(username)
        if reels:
            logger.info(f"GraphQL retornou {len(reels)} reels")
            _set_cache(username, reels, "graphql")
            return reels, "graphql"
    except ValueError:
        # Perfil privado ou nao encontrado -- nao tenta fallback
        raise
    except RateLimitError:
        # Rate limit afeta tanto GraphQL quanto Playwright -- propagar direto
        raise
    except Exception as e:
        logger.warning(f"GraphQL falhou: {e}")

    # Fallback para Playwright
    logger.info(f"Fallback para Playwright para @{username}")
    reels = await scrape_browser(username)
    if reels:
        logger.info(f"Playwright retornou {len(reels)} reels")
        _set_cache(username, reels, "playwright")
        return reels, "playwright"

    raise RuntimeError(f"Nao foi possivel extrair reels de @{username}")
