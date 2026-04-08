import type { ReelData } from "../../api/types";
import { formatNumber, formatDate, formatEngagement } from "../../utils/formatters";
import { getEngagementRate } from "../../utils/analytics";

interface Props {
  reels: ReelData[];
  onClose: () => void;
}

export default function CompareModal({ reels, onClose }: Props) {
  if (reels.length < 2) return null;

  const maxViews = Math.max(...reels.map((r) => r.views ?? 0));
  const maxLikes = Math.max(...reels.map((r) => r.likes ?? 0));
  const maxComments = Math.max(...reels.map((r) => r.comments ?? 0));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-title"
      onClick={onClose}
    >
      <div
        className="bg-bg-surface border border-border-glass rounded-2xl p-6 max-w-[900px] w-full max-h-[85vh] overflow-y-auto animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 id="compare-title" className="font-sans font-semibold text-lg text-text-primary">
            Comparar Reels
          </h3>
          <button
            aria-label="Fechar comparacao"
            onClick={onClose}
            className="text-text-tertiary hover:text-text-primary transition-colors p-1"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Reels side by side */}
        <div className={`grid gap-4 ${reels.length <= 2 ? "grid-cols-2" : reels.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
          {reels.map((reel) => (
            <div key={reel.shortcode} className="flex flex-col gap-3">
              {/* Thumbnail */}
              <a href={reel.url} target="_blank" rel="noopener noreferrer">
                <div className="aspect-[9/12] rounded-lg overflow-hidden bg-bg-elevated">
                  {reel.thumbnail_url ? (
                    <img
                      src={reel.thumbnail_url}
                      alt={reel.shortcode}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-text-tertiary">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                    </div>
                  )}
                </div>
              </a>

              {/* Date */}
              <p className="text-[11px] text-text-tertiary font-mono">
                {formatDate(reel.published_at)}
              </p>

              {/* Metrics with bars */}
              <MetricBar label="Views" value={reel.views} max={maxViews} color="bg-text-primary" />
              <MetricBar label="Likes" value={reel.likes} max={maxLikes} color="bg-accent" />
              <MetricBar label="Comentarios" value={reel.comments} max={maxComments} color="bg-accent-teal" />

              {/* Engagement */}
              <div className="pt-1 border-t border-border-glass">
                <p className="text-[11px] text-text-tertiary font-mono">Engagement</p>
                <p className="text-sm font-mono font-semibold text-accent">
                  {formatEngagement(getEngagementRate(reel))}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricBar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number | null;
  max: number;
  color: string;
}) {
  const v = value ?? 0;
  const pct = max > 0 ? (v / max) * 100 : 0;

  return (
    <div>
      <div className="flex justify-between items-baseline mb-0.5">
        <span className="text-[10px] text-text-tertiary">{label}</span>
        <span className="text-xs font-mono font-medium text-text-primary">
          {formatNumber(v)}
        </span>
      </div>
      <div className="h-1.5 bg-bg-elevated rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
