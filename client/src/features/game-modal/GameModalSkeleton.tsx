const GameModalSkeleton = () => {
  return (
    <div
      className="game-modal-skeleton"
      role="status"
      aria-busy="true"
      aria-label="Loading game details"
    >
      <span className="sr-only">
        Loading game details...
      </span>

      <div className="game-skeleton-hero">
        <div className="game-skeleton-block game-skeleton-cover" />
        <div className="game-skeleton-hero-meta">
          <div className="game-skeleton-block game-skeleton-title" />
          <div className="game-skeleton-block game-skeleton-pill" />
        </div>
      </div>

      <div className="game-skeleton-buying">
        <div className="game-skeleton-card">
          <div className="game-skeleton-block game-skeleton-badge" />
          <div className="game-skeleton-block game-skeleton-line" />
          <div className="game-skeleton-block game-skeleton-line short" />
          <div className="game-skeleton-block game-skeleton-cta" />
        </div>

        <div className="game-skeleton-card">
          <div className="game-skeleton-block game-skeleton-line short" />
          <div className="game-skeleton-block game-skeleton-row" />
          <div className="game-skeleton-block game-skeleton-row" />
          <div className="game-skeleton-block game-skeleton-row" />
        </div>
      </div>

      <div className="game-skeleton-card">
        <div className="game-skeleton-block game-skeleton-line short" />
        <div className="game-skeleton-stats-grid">
          <div className="game-skeleton-block game-skeleton-tile" />
          <div className="game-skeleton-block game-skeleton-tile" />
          <div className="game-skeleton-block game-skeleton-tile" />
          <div className="game-skeleton-block game-skeleton-tile" />
        </div>
      </div>
    </div>
  );
};

export default GameModalSkeleton;
