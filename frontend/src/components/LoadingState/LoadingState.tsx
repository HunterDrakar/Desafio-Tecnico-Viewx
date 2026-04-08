import { useState, useEffect } from "react";

interface Props {
  username: string | null;
}

export default function LoadingState({ username }: Props) {
  const [showSlowMessage, setShowSlowMessage] = useState(false);

  useEffect(() => {
    setShowSlowMessage(false);
    const timer = setTimeout(() => setShowSlowMessage(true), 10_000);
    return () => clearTimeout(timer);
  }, [username]);

  return (
    <div className="px-6 max-w-[1200px] mx-auto">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-6 mb-8">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="bg-bg-surface border border-border-glass rounded-2xl overflow-hidden animate-fade-in-up"
            style={{ animationDelay: `${i * 0.1}s` }}
          >
            <div
              className="w-full aspect-[9/12] animate-shimmer
                bg-[linear-gradient(90deg,var(--color-bg-elevated)_25%,rgba(255,107,74,0.05)_50%,var(--color-bg-elevated)_75%)]
                [background-size:200%_100%]"
            />
            <div className="p-4 flex flex-col gap-2">
              <div className="h-3 rounded-md w-4/5 animate-shimmer bg-[linear-gradient(90deg,var(--color-bg-elevated)_25%,rgba(255,255,255,0.03)_50%,var(--color-bg-elevated)_75%)] [background-size:200%_100%]" />
              <div className="h-3 rounded-md w-3/5 animate-shimmer bg-[linear-gradient(90deg,var(--color-bg-elevated)_25%,rgba(255,255,255,0.03)_50%,var(--color-bg-elevated)_75%)] [background-size:200%_100%]" />
              <div className="h-3 rounded-md w-2/5 animate-shimmer bg-[linear-gradient(90deg,var(--color-bg-elevated)_25%,rgba(255,255,255,0.03)_50%,var(--color-bg-elevated)_75%)] [background-size:200%_100%]" />
            </div>
          </div>
        ))}
      </div>
      <div className="text-center p-6">
        <span className="font-sans text-[15px] text-text-secondary">
          Buscando reels de @{username}
          <span className="animate-dot-pulse">.</span>
          <span className="animate-dot-pulse [animation-delay:0.2s]">.</span>
          <span className="animate-dot-pulse [animation-delay:0.4s]">.</span>
        </span>
        {showSlowMessage && (
          <p className="mt-2 text-[13px] text-accent-warning animate-fade-in-up">
            Usando fallback do browser, pode levar até 30s...
          </p>
        )}
      </div>
    </div>
  );
}
