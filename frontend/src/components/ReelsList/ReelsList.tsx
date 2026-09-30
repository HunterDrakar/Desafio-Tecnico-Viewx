import { useState } from "react";
import type { Platform, ReelData } from "../../api/types";
import type { ProfileMetrics } from "../../utils/analytics";
import { exportCsv } from "../../utils/exportCsv";
import ReelCard from "../ReelCard/ReelCard";

interface Props {
  reels: ReelData[];
  allReels: ReelData[];
  username: string;
  platform: Platform;
  metrics: ProfileMetrics;
  selectedIds: Set<string>;
  onToggleSelect: (shortcode: string) => void;
}

export default function ReelsList({
  reels,
  allReels,
  username,
  platform,
  metrics,
  selectedIds,
  onToggleSelect,
}: Props) {
  const [pdfLoading, setPdfLoading] = useState(false);

  async function handlePdfExport() {
    setPdfLoading(true);
    try {
      const { exportPdf } = await import("../../utils/exportPdf");
      await exportPdf(allReels, username, platform);
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <section className="px-6 max-w-[1200px] mx-auto pb-16">
      <div className="flex items-center justify-between mb-6 animate-fade-in-up flex-wrap gap-3">
        <h2 className="flex items-baseline gap-4">
          <span className="font-sans font-semibold text-2xl text-text-primary">
            @{username}
          </span>
          <span className="font-mono text-[13px] text-text-tertiary">
            {reels.length} {platform === "tiktok" ? "videos" : "reels"}
          </span>
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportCsv(allReels, username, platform)}
            className="text-xs font-medium text-text-secondary
              bg-bg-surface border border-border-glass rounded-lg px-4 py-2
              hover:border-accent/30 hover:text-accent transition-all duration-150
              flex items-center gap-1.5"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Exportar CSV
          </button>
          <button
            onClick={handlePdfExport}
            disabled={pdfLoading}
            className="text-xs font-medium text-white
              bg-gradient-to-br from-accent to-accent-ring rounded-lg px-4 py-2
              hover:shadow-[0_2px_8px_rgba(255,107,74,0.3)] transition-all duration-150
              disabled:opacity-50
              flex items-center gap-1.5"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            {pdfLoading ? "Gerando..." : "Exportar PDF"}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6 max-sm:grid-cols-1">
        {reels.map((reel, i) => (
          <ReelCard
            key={reel.shortcode}
            reel={reel}
            index={i}
            avgViews={metrics.avgViews}
            selected={selectedIds.has(reel.shortcode)}
            onToggleSelect={onToggleSelect}
          />
        ))}
      </div>
    </section>
  );
}
