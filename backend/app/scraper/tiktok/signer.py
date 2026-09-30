"""
Gerador de X-Bogus para o web client do TikTok.

O TikTok assina requests a /api/post/item_list/ com um header X-Bogus derivado
de (query_string, user_agent). O algoritmo oficial vive num bundle JS ofuscado
que muda de tempos em tempos; isolar aqui significa que quando quebrar, so um
arquivo precisa trocar (ou o orquestrador cai no Playwright automaticamente se
levantarmos excecao).

A implementacao abaixo e uma reproducao publica do algoritmo X-Bogus portada
para Python. Se o formato mudar no servidor, esperar falha silenciosa -- o
orquestrador faz fallback pro browser.
"""

import hashlib
import time
from urllib.parse import urlencode


_GARBLE_TABLE = (
    "Dkdpgh4ZKsQB80/Mfvw36XI1R25+WUAlEi7NLboqYTOPuzmFjJnryx9HVGcaStCe="
)


def _md5_digest(data: bytes) -> bytes:
    return hashlib.md5(data).digest()


def _rc4(key: bytes, data: bytes) -> bytes:
    s = list(range(256))
    j = 0
    for i in range(256):
        j = (j + s[i] + key[i % len(key)]) & 0xFF
        s[i], s[j] = s[j], s[i]
    i = j = 0
    out = bytearray()
    for ch in data:
        i = (i + 1) & 0xFF
        j = (j + s[i]) & 0xFF
        s[i], s[j] = s[j], s[i]
        out.append(ch ^ s[(s[i] + s[j]) & 0xFF])
    return bytes(out)


def _garble(data: bytes) -> str:
    # TikTok's custom base64-like encoding using _GARBLE_TABLE.
    result = []
    for i in range(0, len(data), 3):
        chunk = data[i : i + 3]
        while len(chunk) < 3:
            chunk = chunk + b"\x00"
        n = (chunk[0] << 16) | (chunk[1] << 8) | chunk[2]
        result.append(_GARBLE_TABLE[(n >> 18) & 0x3F])
        result.append(_GARBLE_TABLE[(n >> 12) & 0x3F])
        result.append(_GARBLE_TABLE[(n >> 6) & 0x3F])
        result.append(_GARBLE_TABLE[n & 0x3F])
    return "".join(result)


def sign(params: dict, user_agent: str) -> str:
    """
    Retorna X-Bogus para ser anexado como query param.
    params deve ser um dict com a query ja pronta (sem X-Bogus).
    """
    query = urlencode(params)
    query_md5 = _md5_digest(_md5_digest(query.encode("utf-8")))
    ua_md5 = _md5_digest(user_agent.encode("utf-8"))

    t = int(time.time())
    payload = bytes(
        [
            0x40,
            0x00,
            0x1C,
            0x80,
            0x04,
            0x00,
            (t >> 24) & 0xFF,
            (t >> 16) & 0xFF,
            (t >> 8) & 0xFF,
            t & 0xFF,
            query_md5[14],
            query_md5[15],
            ua_md5[14],
            ua_md5[15],
            0x00,
            0x00,
            0x00,
            0x00,
        ]
    )

    encrypted = _rc4(b"\x00\x01\x0e", payload)
    return _garble(encrypted)


def build_signed_query(params: dict, user_agent: str) -> str:
    """
    Anexa X-Bogus a uma query string e retorna o resultado completo.
    """
    x_bogus = sign(params, user_agent)
    return urlencode({**params, "X-Bogus": x_bogus})
