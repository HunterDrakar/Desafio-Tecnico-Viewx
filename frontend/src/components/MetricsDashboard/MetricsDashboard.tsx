import type { ProfileMetrics } from "../../utils/analytics";
import { useCountUp } from "../../hooks/useCountUp";
import { formatNumber } from "../../utils/formatters";

interface Props {
  metrics: ProfileMetrics;
}

export default function MetricsDashboard({ metrics }: Props) {
  return (
    <section className="px-6 max-w-[1200px] mx-auto mb-8 animate-fade-in-up">
      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <AnimatedMetricCard label="Total Views" target={metrics.totalViews} />
        <AnimatedMetricCard label="Total Likes" target={metrics.totalLikes} />
        <AnimatedMetricCard label="Total Comentarios" target={metrics.totalComments} />
        <MetricCard
          label="Engagement Rate"
          value={`${metrics.avgEngagementRate.toFixed(2)}%`}
          accent
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <AnimatedMetricCard label="Media Views" target={Math.round(metrics.avgViews)} />
        <AnimatedMetricCard label="Media Likes" target={Math.round(metrics.avgLikes)} />
        <AnimatedMetricCard label="Media Comentarios" target={Math.round(metrics.avgComments)} />
        <MetricCard
          label="Frequencia"
          value={metrics.postFrequencyDays > 0 ? `${metrics.postFrequencyDays.toFixed(1)}d` : "—"}
          sublabel="entre posts"
        />
      </div>

      {/* Best Reel + Hashtags */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Best Reel */}
        {metrics.bestReel && (
          <a
            href={metrics.bestReel.url}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-bg-surface border border-border-glass rounded-xl p-4 flex gap-3 hover:border-accent/20 transition-colors"
          >
            {/* Thumbnail */}
            {metrics.bestReel.thumbnail_url && (
              <div className="w-16 h-20 rounded-lg overflow-hidden shrink-0 bg-bg-elevated">
                <img
                  src={metrics.bestReel.thumbnail_url}
                  alt="Melhor reel"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="flex flex-col justify-center min-w-0">
              <p className="text-[11px] font-mono text-text-tertiary uppercase tracking-wider mb-1">
                Melhor Reel
              </p>
              {metrics.bestReel.caption ? (
                <p className="text-sm text-text-primary font-medium leading-snug line-clamp-2">
                  {metrics.bestReel.caption.slice(0, 80)}
                </p>
              ) : (
                <p className="text-sm text-accent font-medium">{metrics.bestReel.shortcode}</p>
              )}
              <p className="text-xs text-text-secondary mt-1">
                {formatNumber(metrics.bestReel.views)} views
                {" · "}
                {formatNumber(metrics.bestReel.likes)} likes
                {" · "}
                {formatNumber(metrics.bestReel.comments)} comentarios
              </p>
            </div>
          </a>
        )}

        {/* Top Hashtags */}
        {metrics.topHashtags.length > 0 && (
          <div className="bg-bg-surface border border-border-glass rounded-xl p-4">
            <p className="text-[11px] font-mono text-text-tertiary uppercase tracking-wider mb-2">
              Top Hashtags
            </p>
            <div className="flex flex-wrap gap-1.5">
              {metrics.topHashtags.map(([tag, count]) => (
                <span
                  key={tag}
                  className="text-xs font-mono text-text-secondary bg-bg-elevated px-2 py-0.5 rounded-md"
                >
                  {tag}
                  <span className="text-text-tertiary ml-1">{count}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function AnimatedMetricCard({ label, target }: { label: string; target: number }) {
  const animated = useCountUp(target);
  return (
    <div className="bg-bg-surface border border-border-glass rounded-xl p-4">
      <p className="text-[11px] font-mono text-text-tertiary uppercase tracking-wider mb-1">
        {label}
      </p>
      <p className="font-mono font-semibold text-lg text-text-primary">
        {formatNumber(animated)}
      </p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sublabel,
  accent,
}: {
  label: string;
  value: string;
  sublabel?: string;
  accent?: boolean;
}) {
  return (
    <div className="bg-bg-surface border border-border-glass rounded-xl p-4">
      <p className="text-[11px] font-mono text-text-tertiary uppercase tracking-wider mb-1">
        {label}
      </p>
      <p className={`font-mono font-semibold text-lg ${accent ? "text-accent" : "text-text-primary"}`}>
        {value}
      </p>
      {sublabel && (
        <p className="text-[11px] text-text-tertiary">{sublabel}</p>
      )}
    </div>
  );
}
