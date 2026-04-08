export interface ReelData {
  shortcode: string;
  url: string;
  published_at: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  caption: string | null;
  is_crossposted_to_fb: boolean | null;
  thumbnail_url: string | null;
}

export interface ScrapeResponse {
  username: string;
  reels: ReelData[];
  scraped_at: string;
  method: string;
  error: string | null;
}
