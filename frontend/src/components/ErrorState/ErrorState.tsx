interface Props {
  message: string;
  status: number | null;
  onRetry?: () => void;
}

export default function ErrorState({ message, status, onRetry }: Props) {
  const icon = status === 404 ? (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ) : (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );

  return (
    <div className="flex justify-center px-6 py-12">
      <div className="text-center bg-bg-surface border border-border-subtle rounded-2xl px-8 py-12 max-w-[400px] animate-shake">
        <div className="text-accent-warning mb-4">{icon}</div>
        <p className="text-[15px] text-text-secondary leading-relaxed mb-6">
          {message}
        </p>
        {onRetry && (
          <button
            className="font-sans text-sm font-semibold text-white
              bg-gradient-to-br from-accent to-accent-ring
              px-6 py-2 rounded-3xl
              transition-all duration-150 ease-out
              hover:scale-[1.03] hover:shadow-[0_4px_16px_rgba(255,107,74,0.3)]"
            onClick={onRetry}
          >
            Tentar novamente
          </button>
        )}
      </div>
    </div>
  );
}
