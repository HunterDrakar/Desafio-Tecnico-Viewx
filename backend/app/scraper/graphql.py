"""
Scraper do Instagram via API REST interna (v1).
Usa curl_cffi para evitar deteccao de TLS fingerprint.
Nao usa API oficial -- faz scraping dos endpoints internos do Instagram.
"""

from datetime import datetime, timezone

from curl_cffi import requests as curl_requests
from curl_cffi.requests.errors import RequestsError

from app.models import ReelData


class RateLimitError(Exception):
    """Instagram retornou rate limit (401/429)."""
    pass


def _check_rate_limit(resp: curl_requests.Response) -> None:
    """Verifica se a resposta indica rate limiting."""
    if resp.status_code in (401, 429):
        raise RateLimitError(
            "Instagram limitou as requisicoes. Tente novamente em alguns minutos."
        )


def _clean_caption(text: str | None) -> str | None:
    """Limpa surrogates quebrados e caracteres invalidos de captions."""
    if not text:
        return text
    return text.encode("utf-8", errors="surrogateescape").decode(
        "utf-8", errors="replace"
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

    # Timestamp
    taken_at = media.get("taken_at")
    published_at = None
    if taken_at:
        published_at = datetime.fromtimestamp(taken_at, tz=timezone.utc)

    # Metricas
    views = media.get("play_count") or media.get("video_view_count")
    likes = media.get("like_count")
    comments = media.get("comment_count")

    # Caption
    caption = None
    cap = media.get("caption")
    if isinstance(cap, dict):
        caption = cap.get("text")
    elif isinstance(cap, str):
        caption = cap
    caption = _clean_caption(caption)

    # Thumbnail
    thumbnail_url = None
    img = media.get("image_versions2")
    if img and "candidates" in img and img["candidates"]:
        thumbnail_url = img["candidates"][0].get("url")

    # Cross-post Facebook (heuristica)
    is_crossposted = _detect_crosspost(media)

    return ReelData(
        shortcode=shortcode,
        url=f"https://www.instagram.com/reel/{shortcode}/",
        published_at=published_at,
        views=views,
        likes=likes,
        comments=comments,
        caption=caption,
        is_crossposted_to_fb=is_crossposted,
        thumbnail_url=thumbnail_url,
    )


def _detect_crosspost(media: dict) -> bool | None:
    """Tenta detectar se o reel foi cross-posted para o Facebook."""
    # Campos explícitos de cross-post
    if media.get("crosspost_metadata"):
        return True
    if media.get("is_fb_post_from_ig_story"):
        return True
    if media.get("share_to_facebook"):
        return True

    # Métricas de Facebook (indicam que o post existe no FB)
    if media.get("fb_like_count") is not None and media["fb_like_count"] > 0:
        return True
    if media.get("fb_play_count") is not None and media["fb_play_count"] > 0:
        return True
    if media.get("fb_aggregated_like_count") is not None:
        return True
    if media.get("fb_aggregated_comment_count") is not None:
        return True

    # Se o compartilhamento para FB está habilitado, pode indicar cross-post
    sharing_disabled = media.get("ig_media_sharing_disabled")
    if sharing_disabled is False:
        # Compartilhamento ativo, mas não é conclusivo sozinho
        pass

    # Verificamos todos os campos conhecidos -- nenhum indica cross-post
    has_fb_fields = any(
        media.get(k) is not None
        for k in ("fb_like_count", "fb_play_count", "crosspost_metadata")
    )
    if has_fb_fields:
        return False  # Campos existem mas não indicam cross-post

    return None  # Dados insuficientes para determinar


async def scrape_graphql(username: str) -> list[ReelData]:
    """Scraping completo via REST API interna. Retorna lista de ReelData."""
    session = _create_session(username)
    user_id, is_private = get_user_id(session, username)
    if is_private:
        raise ValueError(f"O perfil '@{username}' e privado")

    raw_items = fetch_reels(session, user_id, count=20)
    return [parse_reel(item) for item in raw_items]
