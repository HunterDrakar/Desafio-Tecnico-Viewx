import { useState } from "react";
import { useReels } from "./hooks/useReels";
import Background from "./components/Background/Background";
import Header from "./components/Header/Header";
import SearchBar from "./components/SearchBar/SearchBar";
import LoadingState from "./components/LoadingState/LoadingState";
import ErrorState from "./components/ErrorState/ErrorState";
import MetricsDashboard from "./components/MetricsDashboard/MetricsDashboard";
import SortFilterBar from "./components/SortFilterBar/SortFilterBar";
import ReelsList from "./components/ReelsList/ReelsList";
import CompareModal from "./components/CompareModal/CompareModal";
import type { Platform } from "./api/types";

export default function App() {
  const {
    reels,
    processedReels,
    isLoading,
    error,
    errorStatus,
    username,
    platform,
    metrics,
    sortField, setSortField,
    sortDirection, setSortDirection,
    captionQuery, setCaptionQuery,
    crosspostOnly, setCrosspostOnly,
    selectedIds, selectedReels,
    toggleSelected, clearSelected,
    search,
  } = useReels();

  const [compareOpen, setCompareOpen] = useState(false);
  const [activePlatform, setActivePlatform] = useState<Platform>("instagram");

  const hasResults = reels.length > 0 && !isLoading && username;
  const canCompare = selectedIds.size >= 2;

  return (
    <>
      <Background />
      <main className="relative z-10 min-h-screen">
        <Header />
        <SearchBar
          platform={activePlatform}
          onPlatformChange={setActivePlatform}
          onSearch={(u) => search(u, activePlatform)}
          isLoading={isLoading}
        />

        {isLoading && <LoadingState username={username} />}

        {error && !isLoading && (
          <ErrorState
            message={error}
            status={errorStatus}
            onRetry={username ? () => search(username, activePlatform) : undefined}
          />
        )}

        {!isLoading && !error && reels.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 px-6 animate-fade-in-up [animation-delay:0.2s]">
            <svg className="w-12 h-12 text-text-tertiary/50 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <p className="text-text-tertiary text-center text-[15px]">
              Digite um <span className="font-mono text-text-secondary">@username</span> para analisar
            </p>
            <p className="text-text-tertiary/60 text-center text-xs mt-2">
              {activePlatform === "instagram"
                ? "ex: coringa, adidas, nike"
                : "ex: tiktok, charlidamelio, khaby.lame"}
            </p>
          </div>
        )}

        {hasResults && (
          <>
            <MetricsDashboard metrics={metrics} />
            <SortFilterBar
              platform={platform}
              sortField={sortField}
              sortDirection={sortDirection}
              captionQuery={captionQuery}
              crosspostOnly={crosspostOnly}
              onSortField={setSortField}
              onSortDirection={setSortDirection}
              onCaptionQuery={setCaptionQuery}
              onCrosspostOnly={setCrosspostOnly}
            />
            <ReelsList
              reels={processedReels}
              allReels={reels}
              username={username}
              platform={platform}
              metrics={metrics}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelected}
            />
          </>
        )}

        {canCompare && (
          <button
            onClick={() => setCompareOpen(true)}
            className="fixed bottom-6 right-6 z-40
              font-sans text-sm font-semibold text-white
              bg-gradient-to-br from-accent to-accent-ring
              px-5 py-3 rounded-2xl shadow-[0_4px_24px_rgba(255,107,74,0.4)]
              hover:shadow-[0_8px_32px_rgba(255,107,74,0.5)] hover:scale-105
              active:scale-95 transition-all duration-200
              animate-fade-in-up"
          >
            Comparar ({selectedIds.size})
          </button>
        )}

        {compareOpen && canCompare && (
          <CompareModal
            reels={selectedReels}
            onClose={() => {
              setCompareOpen(false);
              clearSelected();
            }}
          />
        )}
      </main>
    </>
  );
}
