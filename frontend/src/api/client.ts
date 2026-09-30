import type { Platform, ScrapeResponse } from "./types";

export class ScrapeError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ScrapeError";
  }
}

export async function fetchReels(
  username: string,
  platform: Platform
): Promise<ScrapeResponse> {
  const res = await fetch("/api/reels", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, platform }),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({ detail: "Erro desconhecido" }));
    throw new ScrapeError(data.detail || "Erro ao buscar reels", res.status);
  }

  return res.json();
}
