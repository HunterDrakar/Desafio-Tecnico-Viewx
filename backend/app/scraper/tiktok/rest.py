"""
Scraper do TikTok via API web interna.
Usa curl_cffi para impersonar Chrome e o signer local pra assinar as queries.

Fluxo:
  1. Visita https://www.tiktok.com/@{username} para pegar cookies (inclui msToken)
     e o JSON __UNIVERSAL_DATA_FOR_REHYDRATION__ embutido (tem secUid + userInfo).
  2. Chama /api/post/item_list/ com X-Bogus assinado -- pagina ate 20 videos.
  3. Converte para ReelData.
"""

import json
import re
from datetime import datetime, timezone

from curl_cffi import requests as curl_requests

from app.models import ReelData
from app.scraper.base import RateLimitError, clean_caption
from app.scraper.tiktok.signer import build_signed_query


USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)

BASE_HEADERS = {
    "User-Agent": USER_AGENT,
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": "https://www.tiktok.com/",
}

# Padrao para localizar o blob de dados embutido no HTML do perfil.
_UNIVERSAL_DATA_RE = re.compile(
    r'<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">'
    r"(.*?)</script>",
    re.DOTALL,
)


def _check_rate_limit(resp: curl_requests.Response, body: dict | None = None) -> None:
    """Detecta rate limit via HTTP status ou codigo interno do TikTok."""
    if resp.status_code in (401, 429):
        raise RateLimitError(
            "TikTok limitou as requisicoes. Tente novamente em alguns minutos."
        )
    if body:
        status_code = body.get("statusCode")
        if status_code in (10101, 10201, 3000):
            raise RateLimitError(
                "TikTok limitou as requisicoes. Tente novamente em alguns minutos."
            )


def _create_session() -> curl_requests.Session:
    session = curl_requests.Session(impersonate="chrome")
    # Hit na home para seed de cookies (incluindo msToken).
    session.get("https://www.tiktok.com/", headers=BASE_HEADERS)
    return session


def _extract_user_info(html: str, username: str) -> tuple[str, bool]:
    """
    Extrai (secUid, private_account) do JSON embutido na pagina do perfil.
    Levanta ValueError se o perfil nao existir.
    """
    match = _UNIVERSAL_DATA_RE.search(html)
    if not match:
        raise ValueError(f"Usuario '{username}' nao encontrado")

    try:
        data = json.loads(match.group(1))
    except json.JSONDecodeError:
        raise ValueError(f"Usuario '{username}' nao encontrado")

    default_scope = data.get("__DEFAULT_SCOPE__", {})
    user_detail = default_scope.get("webapp.user-detail", {})

    if user_detail.get("statusCode") not in (None, 0):
        raise ValueError(f"Usuario '{username}' nao encontrado")

    user_info = user_detail.get("userInfo", {})
    user = user_info.get("user", {})
    sec_uid = user.get("secUid")
    if not sec_uid:
        raise ValueError(f"Usuario '{username}' nao encontrado")

    private = bool(user.get("privateAccount"))
    return sec_uid, private


def _get_user_page(session: curl_requests.Session, username: str) -> str:
    resp = session.get(
        f"https://www.tiktok.com/@{username}",
        headers={**BASE_HEADERS, "Accept": "text/html,application/xhtml+xml"},
    )
    _check_rate_limit(resp)
    if resp.status_code == 404:
        raise ValueError(f"Usuario '{username}' nao encontrado")
    resp.raise_for_status()
    return resp.text


def _fetch_items(
    session: curl_requests.Session,
    sec_uid: str,
    count: int = 20,
) -> list[dict]:
    all_items: list[dict] = []
    cursor = "0"
    ms_token = session.cookies.get("msToken", "")

    while len(all_items) < count:
        params = {
            "aid": "1988",
            "app_language": "en",
            "app_name": "tiktok_web",
            "browser_language": "en-US",
            "browser_name": "Mozilla",
            "browser_platform": "Win32",
            "browser_version": "5.0",
            "channel": "tiktok_web",
            "cookie_enabled": "true",
            "count": str(min(count - len(all_items), 20)),
            "coverFormat": "2",
            "cursor": cursor,
            "device_platform": "web_pc",
            "focus_state": "true",
            "from_page": "user",
            "history_len": "3",
            "is_fullscreen": "false",
            "is_page_visible": "true",
            "language": "en",
            "os": "windows",
            "priority_region": "",
            "referer": "",
            "region": "US",
            "screen_height": "1080",
            "screen_width": "1920",
            "secUid": sec_uid,
            "tz_name": "America/Sao_Paulo",
            "webcast_language": "en",
            "msToken": ms_token,
        }

        query = build_signed_query(params, USER_AGENT)
        url = f"https://www.tiktok.com/api/post/item_list/?{query}"

        resp = session.get(url, headers=BASE_HEADERS)
        _check_rate_limit(resp)
        resp.raise_for_status()

        try:
            data = resp.json()
        except Exception:
            # Resposta vazia/HTML = assinatura rejeitada. Propaga pra fallback.
            raise RuntimeError("TikTok rejeitou a assinatura da request")

        _check_rate_limit(resp, data)

        items = data.get("itemList") or []
        if not items:
            break

        all_items.extend(items)

        if not data.get("hasMore"):
            break
        cursor = str(data.get("cursor", cursor))

    return all_items[:count]


def parse_item(item: dict) -> ReelData:
    video_id = str(item.get("id", ""))
    author = item.get("author", {})
    author_name = author.get("uniqueId", "")

    create_time = item.get("createTime")
    published_at = None
    if create_time:
        published_at = datetime.fromtimestamp(int(create_time), tz=timezone.utc)

    stats = item.get("stats", {}) or item.get("statsV2", {})
    views = _as_int(stats.get("playCount"))
    likes = _as_int(stats.get("diggCount"))
    comments = _as_int(stats.get("commentCount"))

    caption = clean_caption(item.get("desc"))

    video = item.get("video", {})
    thumbnail_url = (
        video.get("cover")
        or video.get("originCover")
        or video.get("dynamicCover")
    )

    url = (
        f"https://www.tiktok.com/@{author_name}/video/{video_id}"
        if author_name else f"https://www.tiktok.com/video/{video_id}"
    )

    return ReelData(
        platform="tiktok",
        shortcode=video_id,
        url=url,
        published_at=published_at,
        views=views,
        likes=likes,
        comments=comments,
        caption=caption,
        crosspost=None,
        thumbnail_url=thumbnail_url,
    )


def _as_int(value) -> int | None:
    if value is None:
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


async def scrape_rest(username: str) -> list[ReelData]:
    session = _create_session()
    html = _get_user_page(session, username)
    sec_uid, is_private = _extract_user_info(html, username)
    if is_private:
        raise ValueError(f"O perfil '@{username}' e privado")

    raw_items = _fetch_items(session, sec_uid, count=20)
    return [parse_item(item) for item in raw_items]
