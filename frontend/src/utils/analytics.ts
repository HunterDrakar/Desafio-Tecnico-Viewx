import type { ReelData } from "../api/types";

export interface ProfileMetrics {
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  avgViews: number;
  avgLikes: number;
  avgComments: number;
  avgEngagementRate: number;
  postFrequencyDays: number;
  bestReel: ReelData | null;
  worstReel: ReelData | null;
  topHashtags: [string, number][];
}

export type PerformanceBadge = "top" | "above" | null;

export function calculateMetrics(reels: ReelData[]): ProfileMetrics {
  if (reels.length === 0) {
    return {
      totalViews: 0, totalLikes: 0, totalComments: 0,
      avgViews: 0, avgLikes: 0, avgComments: 0,
      avgEngagementRate: 0, postFrequencyDays: 0,
      bestReel: null, worstReel: null, topHashtags: [],
    };
  }

  const totalViews = reels.reduce((sum, r) => sum + (r.views ?? 0), 0);
  const totalLikes = reels.reduce((sum, r) => sum + (r.likes ?? 0), 0);
  const totalComments = reels.reduce((sum, r) => sum + (r.comments ?? 0), 0);
  const count = reels.length;

  const avgViews = totalViews / count;
  const avgLikes = totalLikes / count;
  const avgComments = totalComments / count;

  // Engagement rate médio
  const engagementRates = reels.map((r) => getEngagementRate(r));
  const avgEngagementRate = engagementRates.reduce((a, b) => a + b, 0) / count;

  // Frequência de posts
  const dates = reels
    .map((r) => r.published_at ? new Date(r.published_at).getTime() : null)
    .filter((d): d is number => d !== null)
    .sort((a, b) => b - a);

  let postFrequencyDays = 0;
  if (dates.length >= 2) {
    const totalDays = (dates[0] - dates[dates.length - 1]) / 86_400_000;
    postFrequencyDays = totalDays / (dates.length - 1);
  }

  // Melhor e pior reel
  const sorted = [...reels].sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
  const bestReel = sorted[0];
  const worstReel = sorted[sorted.length - 1];

  // Hashtags
  const topHashtags = extractTopHashtags(reels, 10);

  return {
    totalViews, totalLikes, totalComments,
    avgViews, avgLikes, avgComments,
    avgEngagementRate, postFrequencyDays,
    bestReel, worstReel, topHashtags,
  };
}

export function getEngagementRate(reel: ReelData): number {
  const views = reel.views ?? 0;
  if (views === 0) return 0;
  return ((reel.likes ?? 0) + (reel.comments ?? 0)) / views * 100;
}

export function getPerformanceBadge(reel: ReelData, avgViews: number): PerformanceBadge {
  const views = reel.views ?? 0;
  if (avgViews === 0) return null;
  if (views >= avgViews * 2) return "top";
  if (views >= avgViews) return "above";
  return null;
}

export function extractTopHashtags(reels: ReelData[], limit: number): [string, number][] {
  const counts = new Map<string, number>();
  for (const reel of reels) {
    if (!reel.caption) continue;
    const tags = reel.caption.match(/#[\w\u00C0-\u024F]+/g);
    if (!tags) continue;
    for (const tag of tags) {
      const lower = tag.toLowerCase();
      counts.set(lower, (counts.get(lower) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

export type SortField = "date" | "views" | "likes" | "comments" | "engagement";
export type SortDirection = "asc" | "desc";

export function sortReels(
  reels: ReelData[],
  field: SortField,
  direction: SortDirection
): ReelData[] {
  const sorted = [...reels].sort((a, b) => {
    let valA: number, valB: number;
    switch (field) {
      case "date":
        valA = a.published_at ? new Date(a.published_at).getTime() : 0;
        valB = b.published_at ? new Date(b.published_at).getTime() : 0;
        break;
      case "views":
        valA = a.views ?? 0;
        valB = b.views ?? 0;
        break;
      case "likes":
        valA = a.likes ?? 0;
        valB = b.likes ?? 0;
        break;
      case "comments":
        valA = a.comments ?? 0;
        valB = b.comments ?? 0;
        break;
      case "engagement":
        valA = getEngagementRate(a);
        valB = getEngagementRate(b);
        break;
    }
    return direction === "desc" ? valB - valA : valA - valB;
  });
  return sorted;
}

export function filterReels(
  reels: ReelData[],
  captionQuery: string,
  fbOnly: boolean
): ReelData[] {
  let result = reels;
  if (captionQuery.trim()) {
    const q = captionQuery.toLowerCase();
    result = result.filter((r) => r.caption?.toLowerCase().includes(q));
  }
  if (fbOnly) {
    result = result.filter((r) => r.is_crossposted_to_fb === true);
  }
  return result;
}
