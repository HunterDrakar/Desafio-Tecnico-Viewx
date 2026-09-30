import { memo, useState } from "react";
import type { ReelData } from "../../api/types";
import { formatDate, formatFullDate, formatEngagement } from "../../utils/formatters";
import { getEngagementRate, getPerformanceBadge, type PerformanceBadge } from "../../utils/analytics";
import MetricBadge from "../MetricBadge/MetricBadge";

interface Props {
  reel: ReelData;
  index: number;
  avgViews: number;
  selected: boolean;
  onToggleSelect: (shortcode: string) => void;
}

const BADGE_STYLES: Record<NonNullable<PerformanceBadge>, { className: string; label: string; title: string }> = {
  top: { className: "bg-accent/15 text-accent border-accent/30", label: "Top", title: "Mais de 2x a media de views do perfil" },
  above: { className: "bg-accent-teal/15 text-accent-teal border-accent-teal/30", label: "Acima", title: "Acima da media de views do perfil" },
};

export default memo(function ReelCard({ reel, index, avgViews, selected, onToggleSelect }: Props) {
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const hasCaption = reel.caption && reel.caption.length > 0;
  const isLongCaption = hasCaption && reel.caption!.length > 120;
  const badge = getPerformanceBadge(reel, avgViews);
  const engagement = getEngagementRate(reel);

  return (
    <article
      className={`group bg-bg-surface border rounded-2xl overflow-hidden
        transition-all duration-300 ease-out animate-fade-in-up
        hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(0,0,0,0.3),0_0_0_1px_rgba(255,107,74,0.08)]
        ${selected
          ? "border-accent/40 shadow-[0_0_0_2px_var(--color-glow)]"
          : "border-border-glass hover:border-accent/15"
        }`}
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      {/* Thumbnail */}
      <a href={reel.url} target="_blank" rel="noopener noreferrer" className="block">
        <div className="relative w-full aspect-[9/12] overflow-hidden bg-bg-elevated">
          {reel.thumbnail_url && !imgError ? (
            <img
              src={reel.thumbnail_url}
              alt={`Reel ${reel.shortcode}`}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              loading="lazy"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-bg-elevated to-bg-surface">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-text-tertiary/50">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
              <span className="font-mono text-[10px] text-text-tertiary/40">{reel.shortcode}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[rgba(10,10,15,0.8)] pointer-events-none" />

          {/* Top-right badges */}
          <div className="absolute top-2 right-2 flex gap-1.5 z-10">
            {reel.crosspost && (
              <span
                title={`Cross-posted para ${reel.crosspost}`}
                className="font-mono text-[11px] font-semibold text-white bg-accent-fb px-2 py-0.5 rounded-md tracking-wide uppercase"
              >
                {reel.crosspost === "facebook" ? "FB" : reel.crosspost.slice(0, 2)}
              </span>
            )}
            {badge && (
              <span
                title={BADGE_STYLES[badge].title}
                className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${BADGE_STYLES[badge].className}`}
              >
                {BADGE_STYLES[badge].label}
              </span>
            )}
          </div>

          {/* Checkbox */}
          <button
            aria-label={selected ? "Desmarcar reel" : "Selecionar reel para comparar"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSelect(reel.shortcode);
            }}
            className={`absolute top-2 left-2 w-6 h-6 rounded-md border-2 flex items-center justify-center z-10
              transition-all duration-150
              ${selected
                ? "bg-accent border-accent text-white"
                : "bg-black/30 border-white/40 text-transparent hover:border-white/70"
              }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </button>
        </div>
      </a>

      {/* Body */}
      <div className="p-4 flex flex-col gap-2">
        {/* Metrics + Engagement */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex gap-4 flex-wrap">
            <MetricBadge icon="views" value={reel.views} />
            <MetricBadge icon="likes" value={reel.likes} />
            <MetricBadge icon="comments" value={reel.comments} />
          </div>
          <span className="font-mono text-[11px] font-medium text-accent/80">
            {formatEngagement(engagement)}
          </span>
        </div>

        {/* Date */}
        <time
          className="text-xs text-text-tertiary font-medium"
          dateTime={reel.published_at || undefined}
          title={formatFullDate(reel.published_at)}
        >
          {formatDate(reel.published_at)}
        </time>

        {/* Caption */}
        {hasCaption && (
          <div className="mt-0.5">
            <p className={`text-[13px] text-text-secondary leading-relaxed transition-all duration-300 ${captionExpanded ? "" : "line-clamp-2"}`}>
              {reel.caption}
            </p>
            {isLongCaption && (
              <button
                aria-expanded={captionExpanded}
                aria-label="Expandir legenda"
                className="text-xs font-semibold text-accent mt-1 hover:opacity-70 transition-opacity duration-150"
                onClick={() => setCaptionExpanded(!captionExpanded)}
              >
                {captionExpanded ? "menos" : "mais"}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
});
