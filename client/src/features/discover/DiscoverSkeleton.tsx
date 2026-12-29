const SKELETON_ROWS = Array.from({ length: 8 }, (_, index) => index);

const DiscoverSkeleton = () => (
  <div
    className="discover-skeleton panel"
    aria-busy="true"
    aria-label="Loading games"
  >
    <div className="discover-skeleton-head">
      <div className="discover-skeleton-block discover-skeleton-title" />
      <div className="discover-skeleton-block discover-skeleton-subtitle" />
    </div>

    <div className="discover-skeleton-controls">
      <div className="discover-skeleton-block discover-skeleton-control" />
      <div className="discover-skeleton-block discover-skeleton-control" />
      <div className="discover-skeleton-block discover-skeleton-control" />
      <div className="discover-skeleton-block discover-skeleton-control" />
    </div>

    <div className="discover-skeleton-list">
      {SKELETON_ROWS.map((row) => (
        <div key={row} className="discover-skeleton-row">
          <div className="discover-skeleton-block discover-skeleton-thumb" />
          <div className="discover-skeleton-meta">
            <div className="discover-skeleton-block discover-skeleton-name" />
            <div className="discover-skeleton-block discover-skeleton-tags" />
          </div>
          <div className="discover-skeleton-block discover-skeleton-stat" />
          <div className="discover-skeleton-block discover-skeleton-pill" />
          <div className="discover-skeleton-block discover-skeleton-price" />
        </div>
      ))}
    </div>
  </div>
);

export default DiscoverSkeleton;
