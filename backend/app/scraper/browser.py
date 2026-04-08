"""
Fallback: scraping do Instagram via Playwright com intercept de rede.
Mais lento (~15-30s) mas mais robusto que requests direto.
"""

import asyncio
import json
from datetime import datetime, timezone

from playwright.async_api import async_playwright, Response

from app.models import ReelData
from app.scraper.graphql import parse_reel


async def scrape_browser(username: str) -> list[ReelData]:
    """Scraping via Playwright. Intercepta responses GraphQL do browser."""
    reels_data: list[dict] = []

    async def handle_response(response: Response):
        try:
            url = response.url
            if response.status != 200:
                return
            if "graphql" not in url and "api/v1/clips" not in url:
                return

            body = await response.json()
            edges = _try_extract_reels(body)
            if edges:
                reels_data.extend(edges)
        except Exception:
            pass

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1280, "height": 720},
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/131.0.0.0 Safari/537.36"
            ),
            locale="en-US",
        )
        page = await context.new_page()
        page.on("response", handle_response)

        # Navegar para a aba de Reels do perfil
        await page.goto(
            f"https://www.instagram.com/{username}/reels/",
            wait_until="domcontentloaded",
        )
        await page.wait_for_timeout(3000)

        # Tentar fechar popup de login se aparecer
        try:
            close_btn = page.locator('button:has-text("Not now"), [aria-label="Close"]')
            if await close_btn.count() > 0:
                await close_btn.first.click()
                await page.wait_for_timeout(500)
        except Exception:
            pass

        # Verificar se perfil existe / eh privado
        content = await page.content()
        if "Sorry, this page" in content or "Page Not Found" in content:
            await browser.close()
            raise ValueError(f"Usuario '{username}' nao encontrado")
        if "This account is private" in content or "This Account is Private" in content:
            await browser.close()
            raise ValueError(f"O perfil '@{username}' e privado")

        # Scroll para carregar mais reels
        max_scrolls = 15
        for _ in range(max_scrolls):
            if len(reels_data) >= 20:
                break
            await page.evaluate("window.scrollBy(0, 1000)")
            await page.wait_for_timeout(1500)

        await browser.close()

    # Deduplica por shortcode
    seen = set()
    unique_reels = []
    for edge in reels_data:
        media = edge.get("media", edge.get("node", edge))
        code = media.get("code") or media.get("shortcode") or ""
        if code and code not in seen:
            seen.add(code)
            unique_reels.append(edge)

    return [parse_reel(edge) for edge in unique_reels[:20]]


def _try_extract_reels(data: dict) -> list[dict]:
    """Tenta extrair reels de qualquer formato de resposta GraphQL."""
    paths = [
        lambda d: d["data"]["xdt_api__v1__clips__user__connection_v2"]["edges"],
        lambda d: d["data"]["user"]["edge_felix_video_timeline"]["edges"],
        lambda d: d["data"]["xdt_api__v1__feed__user_timeline_graphql"]["edges"],
        # Formato de clips feed
        lambda d: d["items"],
        lambda d: d["data"]["items"],
    ]
    for path in paths:
        try:
            result = path(data)
            if result and len(result) > 0:
                return result
        except (KeyError, TypeError):
            continue
    return []
