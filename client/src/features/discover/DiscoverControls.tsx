import { useState } from "react";
import { ChevronDown, SlidersHorizontal, RotateCcw } from "lucide-react";

import { GENRES } from "../../constants/genres";
import {
  MAX_PRICE_OPTIONS,
  countActiveFilters,
  getSortOptions,
  type DiscoverFilters,
  type DiscoverMode,
  type DiscoverSort,
} from "./discoverUtils";

interface Props {
  mode: DiscoverMode;
  filters: DiscoverFilters;
  totalMatching: number;
  onChangeGenre: (genre: string) => void;
  onChangeMaxPrice: (maxPrice: string) => void;
  onToggleLikedOnly: (likedOnly: boolean) => void;
  onChangeSort: (sort: DiscoverSort) => void;
  onClearFilters: () => void;
}

const DiscoverControls = ({
  mode,
  filters,
  totalMatching,
  onChangeGenre,
  onChangeMaxPrice,
  onToggleLikedOnly,
  onChangeSort,
  onClearFilters,
}: Props) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sortOptions = getSortOptions(mode);
  const activeCount = countActiveFilters(filters);

  return (
    <div className="discover-controls-wrap">
      <div className="discover-controls-mobile-bar">
        <button
          type="button"
          className={`discover-controls-toggle ${
            mobileOpen ? "is-open" : ""
          }`}
          aria-expanded={mobileOpen}
          aria-controls="discover-controls-panel"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span className="discover-controls-toggle-left">
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span>Filters &amp; Sort</span>
            {activeCount > 0 && (
              <span
                className="discover-filter-count"
                aria-label={`${activeCount} active filters`}
              >
                {activeCount}
              </span>
            )}
          </span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`discover-controls-chevron ${
              mobileOpen ? "is-rotated" : ""
            }`}
          />
        </button>

        <span className="discover-mobile-total">
          {totalMatching.toLocaleString("en-US")}{" "}
          {totalMatching === 1 ? "game" : "games"}
        </span>
      </div>

      <div
        id="discover-controls-panel"
        className={`discover-controls-panel ${
          mobileOpen ? "is-open" : ""
        }`}
      >
        <div className="discover-control-field">
          <label
            htmlFor="discover-genre"
            className="discover-control-label"
          >
            Genre
          </label>
          <select
            id="discover-genre"
            className="discover-select"
            value={filters.genre}
            onChange={(e) => onChangeGenre(e.target.value)}
          >
            <option value="">All genres</option>
            {GENRES.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </div>

        <div className="discover-control-field">
          <label
            htmlFor="discover-max-price"
            className="discover-control-label"
          >
            Max price
          </label>
          <select
            id="discover-max-price"
            className="discover-select"
            value={
              filters.maxPrice !== null
                ? String(filters.maxPrice)
                : ""
            }
            onChange={(e) => onChangeMaxPrice(e.target.value)}
          >
            {MAX_PRICE_OPTIONS.map((opt) => (
              <option key={opt.value || "any"} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="discover-control-field">
          <label
            htmlFor="discover-sort"
            className="discover-control-label"
          >
            Sort by
          </label>
          <select
            id="discover-sort"
            className="discover-select"
            value={filters.sort}
            onChange={(e) =>
              onChangeSort(e.target.value as DiscoverSort)
            }
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="discover-control-check-wrap">
          <label
            htmlFor="discover-liked-only"
            className={`discover-checkbox-label ${
              filters.likedOnly ? "is-checked" : ""
            }`}
          >
            <input
              id="discover-liked-only"
              type="checkbox"
              className="discover-checkbox-input"
              checked={filters.likedOnly}
              onChange={(e) => onToggleLikedOnly(e.target.checked)}
            />
            <span>Well liked only</span>
          </label>
        </div>

        {activeCount > 0 && (
          <div className="discover-control-reset-wrap">
            <button
              type="button"
              className="discover-reset-btn"
              onClick={onClearFilters}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DiscoverControls;
