import type { ReelData } from "../api/types";
import { getEngagementRate } from "./analytics";

export function exportCsv(reels: ReelData[], username: string): void {
  const headers = [
    "shortcode", "url", "published_at", "views", "likes",
    "comments", "engagement_rate_%", "caption", "is_crossposted_to_fb",
  ];

  const rows = reels.map((r) => [
    r.shortcode,
    r.url,
    r.published_at ?? "",
    String(r.views ?? 0),
    String(r.likes ?? 0),
    String(r.comments ?? 0),
    getEngagementRate(r).toFixed(2),
    `"${(r.caption ?? "").replace(/"/g, '""')}"`,
    String(r.is_crossposted_to_fb ?? "unknown"),
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `viewx_${username}_reels.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
