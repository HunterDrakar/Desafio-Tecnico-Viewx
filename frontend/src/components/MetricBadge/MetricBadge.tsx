import { memo } from "react";
import { useCountUp } from "../../hooks/useCountUp";
import { formatNumber } from "../../utils/formatters";

interface Props {
  icon: "views" | "likes" | "comments";
  value: number | null;
}

const ICONS = {
  views: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  likes: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  ),
  comments: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
};

const COLOR_MAP = {
  views: "text-text-primary",
  likes: "text-text-secondary hover:text-accent",
  comments: "text-text-secondary hover:text-accent-teal",
};

export default memo(function MetricBadge({ icon, value }: Props) {
  const displayed = useCountUp(value ?? 0, 500);

  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] transition-colors duration-150 ${COLOR_MAP[icon]}`}>
      {ICONS[icon]}
      <span className="font-mono font-medium text-[13px] tracking-tight">
        {formatNumber(displayed)}
      </span>
    </span>
  );
});
