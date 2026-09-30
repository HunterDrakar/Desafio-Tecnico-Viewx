import { useState, type FormEvent } from "react";
import type { Platform } from "../../api/types";

interface Props {
  platform: Platform;
  onPlatformChange: (p: Platform) => void;
  onSearch: (username: string) => void;
  isLoading: boolean;
}

const PLATFORMS: { value: Platform; label: string }[] = [
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
];

export default function SearchBar({
  platform,
  onPlatformChange,
  onSearch,
  isLoading,
}: Props) {
  const [value, setValue] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const username = value.trim().replace(/^@/, "");
    if (username && !isLoading) {
      onSearch(username);
    }
  }

  return (
    <form
      className="flex flex-col items-center gap-3 px-6 mb-12 animate-fade-in-up [animation-delay:0.1s]"
      onSubmit={handleSubmit}
    >
      {/* Platform toggle */}
      <div className="flex gap-1 bg-bg-surface border border-border-glass rounded-full p-1">
        {PLATFORMS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => onPlatformChange(p.value)}
            disabled={isLoading}
            className={`text-xs font-medium px-4 py-1.5 rounded-full transition-all duration-150
              ${platform === p.value
                ? "bg-gradient-to-br from-accent to-accent-ring text-white shadow-[0_2px_8px_rgba(255,107,74,0.3)]"
                : "text-text-secondary hover:text-text-primary"
              }
              disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div
        className={`flex items-center w-full max-w-[480px] bg-bg-glass backdrop-blur-[20px]
          border border-border-glass rounded-3xl pl-6 pr-1 py-1
          transition-all duration-300 ease-out
          focus-within:border-accent/30 focus-within:shadow-[0_0_0_4px_var(--color-glow),0_8px_32px_rgba(0,0,0,0.3)]
          ${isLoading ? "animate-glow-pulse" : ""}`}
      >
        <span className="font-mono text-base font-medium text-text-tertiary mr-0.5 select-none">
          @
        </span>
        <input
          className="flex-1 font-sans text-base font-medium text-text-primary
            py-4 px-2 min-w-0 bg-transparent outline-none
            placeholder:text-text-tertiary placeholder:font-normal
            disabled:opacity-50"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="username"
          disabled={isLoading}
          autoFocus
        />
        <button
          aria-label="Buscar"
          className="flex items-center justify-center w-11 h-11 rounded-full shrink-0
            bg-gradient-to-br from-accent to-accent-ring text-white
            transition-all duration-150 ease-out
            hover:not-disabled:scale-105 hover:not-disabled:shadow-[0_4px_16px_rgba(255,107,74,0.4)]
            active:not-disabled:scale-95
            disabled:opacity-40 disabled:cursor-not-allowed"
          type="submit"
          disabled={isLoading || !value.trim()}
        >
          {isLoading ? (
            <span className="w-[18px] h-[18px] border-[2.5px] border-white/30 border-t-white rounded-full animate-spin-fast" />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          )}
        </button>
      </div>
    </form>
  );
}
