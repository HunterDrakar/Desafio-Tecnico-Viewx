"""
Scraper do Instagram via API REST interna (v1).
Usa curl_cffi para evitar deteccao de TLS fingerprint.
Nao usa API oficial -- faz scraping dos endpoints internos do Instagram.
"""

from datetime import datetime, timezone

from curl_cffi import requests as curl_requests

from app.models import ReelData
from app.scraper.base import RateLimitError, clean_caption


def _check_rate_limit(resp: curl_requests.Response) -> None:
    """Verifica se a resposta indica rate limiting."""
    if resp.status_code in (401, 429):
        raise RateLimitError(
            "Instagram limitou as requisicoes. Tente novamente em alguns minutos."
        )


IG_APP_ID = "936619743392459"

BASE_HEADERS = {
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "X-IG-App-ID": IG_APP_ID,
    "X-Requested-With": "XMLHttpRequest",
}


def _create_session(username: str) -> curl_requests.Session:
    """Cria sessao com cookies do Instagram visitando a pagina do perfil."""
    session = curl_requests.Session(impersonate="chrome")
    session.get(
        f"https://www.instagram.com/{username}/",
        headers={
            "Accept": "text/html,application/xhtml+xml",
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    return session


def get_user_id(session: curl_requests.Session, username: str) -> tuple[str, bool]:
    """Retorna (user_id, is_private) a partir do username."""
    csrf = session.cookies.get("csrftoken", "")
    url = f"https://www.instagram.com/api/v1/users/web_profile_info/?username={username}"
    resp = session.get(
        url,
        headers={
            **BASE_HEADERS,
            "X-CSRFToken": csrf,
            "Referer": f"https://www.instagram.com/{username}/",
        },
    )
    _check_rate_limit(resp)
    resp.raise_for_status()
    data = resp.json()
    user = data["data"]["user"]
    if user is None:
        raise ValueError(f"Usuario '{username}' nao encontrado")
    return user["id"], user["is_private"]


def fetch_reels(session: curl_requests.Session, user_id: str, count: int = 20) -> list[dict]:
    """Busca reels via endpoint REST /api/v1/clips/user/."""
    csrf = session.cookies.get("csrftoken", "")
    all_items = []
    max_id = None

    while len(all_items) < count:
        payload = {
            "target_user_id": user_id,
            "page_size": str(min(count - len(all_items), 12)),
            "include_feed_video": "true",
        }
        if max_id:
            payload["max_id"] = max_id

        resp = session.post(
            "https://www.instagram.com/api/v1/clips/user/",
            headers={
                **BASE_HEADERS,
                "X-CSRFToken": csrf,
                "Referer": "https://www.instagram.com/",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data=payload,
        )
        _check_rate_limit(resp)
        resp.raise_for_status()
        data = resp.json()

        items = data.get("items", [])
        if not items:
            break

        all_items.extend(items)

        paging = data.get("paging_info", {})
        if paging.get("more_available"):
            max_id = paging.get("max_id")
        else:
            break

    return all_items[:count]


def parse_reel(item: dict) -> ReelData:
    """Converte um item da resposta em ReelData."""
    media = item.get("media", item)

    shortcode = media.get("code", "")

    taken_at = media.get("taken_at")
    published_at = None
    if taken_at:
        published_at = datetime.fromtimestamp(taken_at, tz=timezone.utc)

    views = media.get("play_count") or media.get("video_view_count")
    likes = media.get("like_count")
    comments = media.get("comment_count")

    caption = None
    cap = media.get("caption")
    if isinstance(cap, dict):
        caption = cap.get("text")
    elif isinstance(cap, str):
        caption = cap
    caption = clean_caption(caption)

    thumbnail_url = None
    img = media.get("image_versions2")
    if img and "candidates" in img and img["candidates"]:
        thumbnail_url = img["candidates"][0].get("url")

    crosspost = _detect_crosspost(media)

    return ReelData(
        platform="instagram",
        shortcode=shortcode,
        url=f"https://www.instagram.com/reel/{shortcode}/",
        published_at=published_at,
        views=views,
        likes=likes,
        comments=comments,
        caption=caption,
        crosspost=crosspost,
        thumbnail_url=thumbnail_url,
    )


def _detect_crosspost(media: dict) -> str | None:
    """
    Tenta detectar se o reel foi cross-posted para o Facebook.
    Retorna "facebook" se detectado, None caso contrario ou indefinido.
    """
    if media.get("crosspost_metadata"):
        return "facebook"
    if media.get("is_fb_post_from_ig_story"):
        return "facebook"
    if media.get("share_to_facebook"):
        return "facebook"

    if media.get("fb_like_count") is not None and media["fb_like_count"] > 0:
        return "facebook"
    if media.get("fb_play_count") is not None and media["fb_play_count"] > 0:
        return "facebook"
    if media.get("fb_aggregated_like_count") is not None:
        return "facebook"
    if media.get("fb_aggregated_comment_count") is not None:
        return "facebook"

    return None


async def scrape_rest(username: str) -> list[ReelData]:
    """Scraping completo via REST API interna. Retorna lista de ReelData."""
    session = _create_session(username)
    user_id, is_private = get_user_id(session, username)
    if is_private:
        raise ValueError(f"O perfil '@{username}' e privado")

    raw_items = fetch_reels(session, user_id, count=20)
    return [parse_reel(item) for item in raw_items]
