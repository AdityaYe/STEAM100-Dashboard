import { useCallback, useMemo, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
  getDeals,
  getNewReleases,
} from "../api/games";
import { useFavorites } from "../hooks/useFavorites";
import type { GameList } from "../types/api";

import DiscoverControls from "../features/discover/DiscoverControls";
import DiscoverRow from "../features/discover/DiscoverRow";
import DiscoverSkeleton from "../features/discover/DiscoverSkeleton";
import {
  PAGE_SIZE,
  countActiveFilters,
  filterAndSortGames,
  getDefaultSort,
  getSubtitle,
  parseFilters,
  type DiscoverMode,
  type DiscoverSort,
} from "../features/discover/discoverUtils";

interface Props {
  mode: DiscoverMode;
}

interface LayoutContext {
  openGame: (appId: number) => void;
}

const Discover = ({ mode }: Props) => {
  const { openGame } = useOutletContext<LayoutContext>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { favorites, toggleFavorite } = useFavorites();

  const [mountTime] = useState(() => Date.now());
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filters = useMemo(
    () => parseFilters(searchParams, mode),
    [searchParams, mode]
  );

  const resetKey = [
    mode,
    filters.genre,
    filters.maxPrice ?? "",
    filters.likedOnly ? "1" : "0",
    filters.sort,
  ].join("|");

  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setVisibleCount(PAGE_SIZE);
  }

  const {
    data,
    isLoading,
    error,
    refetch,
    dataUpdatedAt,
  } = useQuery<GameList>({
    queryKey: ["discover", mode],
    queryFn: mode === "deals" ? getDeals : getNewReleases,
    staleTime: 10 * 60_000,
  });

  const now = dataUpdatedAt || mountTime;

  const filteredGames = useMemo(
    () =>
      filterAndSortGames(
        data?.data ?? [],
        filters,
        mode,
        now
      ),
    [data, filters, mode, now]
  );

  const visibleGames = useMemo(
    () => filteredGames.slice(0, visibleCount),
    [filteredGames, visibleCount]
  );

  const favoriteSet = useMemo(
    () => new Set(favorites),
    [favorites]
  );

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) {
            next.set(key, value);
          } else {
            next.delete(key);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const handleChangeGenre = useCallback(
    (genre: string) => updateParam("genre", genre || null),
    [updateParam]
  );

  const handleChangeMaxPrice = useCallback(
    (maxPrice: string) => updateParam("maxPrice", maxPrice || null),
    [updateParam]
  );

  const handleToggleLikedOnly = useCallback(
    (likedOnly: boolean) =>
      updateParam("liked", likedOnly ? "1" : null),
    [updateParam]
  );

  const handleChangeSort = useCallback(
    (sort: DiscoverSort) => {
      const defaultSort = getDefaultSort(mode);
      updateParam("sort", sort === defaultSort ? null : sort);
    },
    [mode, updateParam]
  );

  const handleClearFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("genre");
        next.delete("maxPrice");
        next.delete("liked");
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  const title = mode === "deals" ? "Deals" : "New Releases";
  const subtitle = getSubtitle(mode, filters.sort);
  const activeFilterCount = countActiveFilters(filters);

  if (isLoading) {
    return (
      <section className="discover-page" aria-label={title}>
        <DiscoverSkeleton />
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className="discover-page" aria-label={title}>
        <div className="panel discover-state-card" role="alert">
          <h2 className="discover-state-title">
            Could not load {title.toLowerCase()}
          </h2>
          <p className="discover-state-copy">
            Check your connection and try again.
          </p>
          <button
            type="button"
            className="discover-action-btn"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="discover-page" aria-label={title}>
      <div className="panel discover-panel">
        <header className="discover-header">
          <div className="discover-header-copy">
            <h2 className="discover-title">{title}</h2>
            <p className="discover-subtitle">{subtitle}</p>
          </div>
          <div className="discover-count-badge">
            {filteredGames.length.toLocaleString("en-US")}{" "}
            {filteredGames.length === 1 ? "game" : "games"}
          </div>
        </header>

        <DiscoverControls
          mode={mode}
          filters={filters}
          totalMatching={filteredGames.length}
          onChangeGenre={handleChangeGenre}
          onChangeMaxPrice={handleChangeMaxPrice}
          onToggleLikedOnly={handleToggleLikedOnly}
          onChangeSort={handleChangeSort}
          onClearFilters={handleClearFilters}
        />

        {filteredGames.length === 0 ? (
          <div className="discover-state-card discover-state-card--inline">
            <h3 className="discover-state-title">
              No games match these filters
            </h3>
            <p className="discover-state-copy">
              {activeFilterCount > 0
                ? "Try broadening the genre, price cap, or review filter."
                : "No titles are available in this list right now."}
            </p>
            {activeFilterCount > 0 && (
              <button
                type="button"
                className="discover-action-btn"
                onClick={handleClearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="discover-table-head" aria-hidden="true">
              <span>Game</span>
              <span>Reviews</span>
              <span>Verdict</span>
              <span>Price</span>
              <span className="discover-head-fav">Save</span>
            </div>

            <ul className="discover-list">
              {visibleGames.map((game) => (
                <DiscoverRow
                  key={game.appId}
                  game={game}
                  isFavorited={favoriteSet.has(game.appId)}
                  now={now}
                  onSelect={openGame}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </ul>

            <footer className="discover-footer">
              <p className="discover-footer-status">
                Showing {visibleGames.length.toLocaleString("en-US")}{" "}
                of {filteredGames.length.toLocaleString("en-US")}
              </p>

              {visibleGames.length < filteredGames.length && (
                <button
                  type="button"
                  className="discover-action-btn"
                  onClick={() =>
                    setVisibleCount((prev) => prev + PAGE_SIZE)
                  }
                >
                  Show more
                </button>
              )}
            </footer>
          </>
        )}
      </div>
    </section>
  );
};

export default Discover;
