import type { Platform, ReelData } from "../api/types";
import { getEngagementRate } from "./analytics";

export function exportCsv(
  reels: ReelData[],
  username: string,
  platform: Platform
): void {
  const headers = [
    "platform", "shortcode", "url", "published_at", "views", "likes",
    "comments", "engagement_rate_%", "caption", "crosspost",
  ];

  const rows = reels.map((r) => [
    r.platform,
    r.shortcode,
    r.url,
    r.published_at ?? "",
    String(r.views ?? 0),
    String(r.likes ?? 0),
    String(r.comments ?? 0),
    getEngagementRate(r).toFixed(2),
    `"${(r.caption ?? "").replace(/"/g, '""')}"`,
    r.crosspost ?? "",
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `viewx_${platform}_${username}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
