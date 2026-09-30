"""
Fallback: scraping do TikTok via Playwright com intercept de rede.
Usado quando a assinatura X-Bogus do caminho REST falha.
"""

import json

from playwright.async_api import async_playwright, Response

from app.models import ReelData
from app.scraper.tiktok.rest import parse_item


async def scrape_browser(username: str) -> list[ReelData]:
    items_raw: list[dict] = []

    async def handle_response(response: Response):
        try:
            url = response.url
            if response.status != 200:
                return
            if "/api/post/item_list/" not in url and "/api/recommend/item_list/" not in url:
                return
            body = await response.json()
            items = body.get("itemList") or body.get("items") or []
            if items:
                items_raw.extend(items)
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

        await page.goto(
            f"https://www.tiktok.com/@{username}",
            wait_until="domcontentloaded",
        )
        await page.wait_for_timeout(3500)

        # Tenta detectar perfil privado / inexistente via JSON embutido.
        try:
            embedded = await page.evaluate(
                "() => { const el = document.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__');"
                " return el ? el.textContent : null; }"
            )
            if embedded:
                data = json.loads(embedded)
                user_detail = (
                    data.get("__DEFAULT_SCOPE__", {}).get("webapp.user-detail", {})
                )
                if user_detail.get("statusCode") not in (None, 0):
                    await browser.close()
                    raise ValueError(f"Usuario '{username}' nao encontrado")
                user = user_detail.get("userInfo", {}).get("user", {})
                if user.get("privateAccount"):
                    await browser.close()
                    raise ValueError(f"O perfil '@{username}' e privado")
        except ValueError:
            raise
        except Exception:
            pass

        # Scroll pra carregar mais videos via rede.
        max_scrolls = 15
        for _ in range(max_scrolls):
            if len(items_raw) >= 20:
                break
            await page.evaluate("window.scrollBy(0, 1200)")
            await page.wait_for_timeout(1500)

        await browser.close()

    # Deduplica por id.
    seen = set()
    unique_items = []
    for item in items_raw:
        video_id = str(item.get("id", ""))
        if video_id and video_id not in seen:
            seen.add(video_id)
            unique_items.append(item)

    return [parse_item(item) for item in unique_items[:20]]
