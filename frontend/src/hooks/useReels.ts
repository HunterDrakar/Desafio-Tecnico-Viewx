import { useState, useCallback, useMemo } from "react";
import type { ReelData } from "../api/types";
import { fetchReels, ScrapeError } from "../api/client";
import {
  sortReels,
  filterReels,
  calculateMetrics,
  type SortField,
  type SortDirection,
} from "../utils/analytics";

interface UseReelsState {
  reels: ReelData[];
  isLoading: boolean;
  error: string | null;
  errorStatus: number | null;
  username: string | null;
  method: string | null;
}

export function useReels() {
  const [state, setState] = useState<UseReelsState>({
    reels: [],
    isLoading: false,
    error: null,
    errorStatus: null,
    username: null,
    method: null,
  });

  // Sort & Filter state
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [captionQuery, setCaptionQuery] = useState("");
  const [fbOnly, setFbOnly] = useState(false);

  // Selected reels for comparison
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const search = useCallback(async (username: string) => {
    setState({
      reels: [],
      isLoading: true,
      error: null,
      errorStatus: null,
      username: username.replace(/^@/, ""),
      method: null,
    });
    setSelectedIds(new Set());

    try {
      const data = await fetchReels(username);
      setState({
        reels: data.reels,
        isLoading: false,
        error: null,
        errorStatus: null,
        username: data.username,
        method: data.method,
      });
    } catch (err) {
      const message =
        err instanceof ScrapeError
          ? err.message
          : "Erro inesperado ao buscar reels";
      const status = err instanceof ScrapeError ? err.status : 500;
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: message,
        errorStatus: status,
      }));
    }
  }, []);

  // Derived: filtered + sorted reels
  const processedReels = useMemo(() => {
    let result = filterReels(state.reels, captionQuery, fbOnly);
    result = sortReels(result, sortField, sortDirection);
    return result;
  }, [state.reels, captionQuery, fbOnly, sortField, sortDirection]);

  // Derived: metrics from all reels (not filtered)
  const metrics = useMemo(
    () => calculateMetrics(state.reels),
    [state.reels]
  );

  // Toggle selection for comparison
  const toggleSelected = useCallback((shortcode: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(shortcode)) {
        next.delete(shortcode);
      } else if (next.size < 4) {
        next.add(shortcode);
      }
      return next;
    });
  }, []);

  const clearSelected = useCallback(() => setSelectedIds(new Set()), []);

  const selectedReels = useMemo(
    () => state.reels.filter((r) => selectedIds.has(r.shortcode)),
    [state.reels, selectedIds]
  );

  return {
    ...state,
    processedReels,
    metrics,
    // Sort & Filter
    sortField, setSortField,
    sortDirection, setSortDirection,
    captionQuery, setCaptionQuery,
    fbOnly, setFbOnly,
    // Compare
    selectedIds, selectedReels,
    toggleSelected, clearSelected,
    // Actions
    search,
  };
}
