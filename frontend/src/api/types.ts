export type Platform = "instagram" | "tiktok";

export interface ReelData {
  platform: Platform;
  shortcode: string;
  url: string;
  published_at: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  caption: string | null;
  crosspost: string | null;
  thumbnail_url: string | null;
}

export interface ScrapeResponse {
  platform: Platform;
  username: string;
  reels: ReelData[];
  scraped_at: string;
  method: string;
  error: string | null;
}
