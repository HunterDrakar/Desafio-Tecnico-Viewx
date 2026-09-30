import type { Platform } from "../../api/types";
import type { SortField, SortDirection } from "../../utils/analytics";

interface Props {
  platform: Platform;
  sortField: SortField;
  sortDirection: SortDirection;
  captionQuery: string;
  crosspostOnly: boolean;
  onSortField: (f: SortField) => void;
  onSortDirection: (d: SortDirection) => void;
  onCaptionQuery: (q: string) => void;
  onCrosspostOnly: (v: boolean) => void;
}

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: "date", label: "Data" },
  { value: "views", label: "Views" },
  { value: "likes", label: "Likes" },
  { value: "comments", label: "Comentarios" },
  { value: "engagement", label: "Engagement" },
];

// Plataformas com suporte a deteccao de cross-post.
const SUPPORTS_CROSSPOST: Record<Platform, boolean> = {
  instagram: true,
  tiktok: false,
};

export default function SortFilterBar({
  platform,
  sortField,
  sortDirection,
  captionQuery,
  crosspostOnly,
  onSortField,
  onSortDirection,
  onCaptionQuery,
  onCrosspostOnly,
}: Props) {
  const showCrosspost = SUPPORTS_CROSSPOST[platform];

  return (
    <div className="px-6 max-w-[1200px] mx-auto mb-6 animate-fade-in-up [animation-delay:0.15s]">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        {/* Sort */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-text-tertiary uppercase tracking-wider shrink-0">
            Ordenar
          </span>
          <div className="flex gap-1 overflow-x-auto pb-1 md:pb-0 -mb-1 md:mb-0">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  if (sortField === opt.value) {
                    onSortDirection(sortDirection === "desc" ? "asc" : "desc");
                  } else {
                    onSortField(opt.value);
                    onSortDirection("desc");
                  }
                }}
                className={`text-xs font-medium px-2.5 py-1 rounded-md transition-all duration-150 whitespace-nowrap
                  ${sortField === opt.value
                    ? "bg-accent/15 text-accent border border-accent/30"
                    : "bg-bg-surface text-text-secondary border border-border-glass hover:border-border-subtle"
                  }`}
              >
                {opt.label}
                {sortField === opt.value && (
                  <span className="ml-1">{sortDirection === "desc" ? "↓" : "↑"}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Caption/hashtag filter + crosspost toggle */}
        <div className="flex items-center gap-2 flex-1">
          <input
            type="text"
            value={captionQuery}
            onChange={(e) => onCaptionQuery(e.target.value)}
            placeholder="Filtrar por legenda ou #hashtag..."
            className="text-xs font-sans text-text-primary bg-bg-surface border border-border-glass
              rounded-lg px-3 py-1.5 w-full md:max-w-[260px]
              placeholder:text-text-tertiary outline-none
              focus:border-accent/30 focus:shadow-[0_0_0_2px_var(--color-glow)]
              transition-all duration-150"
          />
          {showCrosspost && (
            <button
              onClick={() => onCrosspostOnly(!crosspostOnly)}
              className={`text-xs font-medium px-2.5 py-1 rounded-md transition-all duration-150 shrink-0
                ${crosspostOnly
                  ? "bg-accent-fb/15 text-accent-fb border border-accent-fb/30"
                  : "bg-bg-surface text-text-secondary border border-border-glass hover:border-border-subtle"
                }`}
            >
              Apenas Facebook
            </button>
          )}
        </div>
      </div>

      {/* Legenda dos badges de performance */}
      <div className="flex items-center gap-4 mt-3 text-[11px] text-text-tertiary">
        <span className="flex items-center gap-1.5">
          <span className="inline-block px-1.5 py-0.5 rounded bg-accent/15 text-accent border border-accent/30 font-mono font-semibold text-[10px]">Top</span>
          Mais de 2x a media de views
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block px-1.5 py-0.5 rounded bg-accent-teal/15 text-accent-teal border border-accent-teal/30 font-mono font-semibold text-[10px]">Acima</span>
          Acima da media de views
        </span>
        <span className="flex items-center gap-1.5">
          <span className="font-mono text-accent/70 text-[10px]">%</span>
          Taxa de engagement (likes + comentarios / views)
        </span>
      </div>
    </div>
  );
}
