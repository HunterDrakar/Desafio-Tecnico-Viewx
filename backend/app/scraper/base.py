"""
Utilidades compartilhadas entre scrapers de plataformas.
"""


class RateLimitError(Exception):
    """Plataforma retornou rate limit (401/429/codigo interno)."""
    pass


def clean_caption(text: str | None) -> str | None:
    """Limpa surrogates quebrados e caracteres invalidos de captions."""
    if not text:
        return text
    return text.encode("utf-8", errors="surrogateescape").decode(
        "utf-8", errors="replace"
    )
