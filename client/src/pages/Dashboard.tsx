import {
  useEffect,
  useMemo,
  useState,
  useCallback,
  lazy,
  Suspense,
} from "react";

import {
  useOutletContext,
  useSearchParams,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useQuery } from "@tanstack/react-query";

import {
  getGames,
  LIVE_QUERY_OPTIONS,
} from "../api/games";
import { getFavoriteGames } from "../api/favorites";


import GameTable from "../features/games/GameTable";
import GameTableSkeleton from "../features/games/GameTableSkeleton";

import type {
  GameResponse,
} from "../types/api";

import { useDebounce } from "../hooks/useDebounce";
import { useFavorites } from "../hooks/useFavorites";

import type {
  SortKey,
} from "../features/games/GameTable";

const GameModal = lazy(
  () =>
    import(
      "../features/game-modal/GameModal"
    )
);

type SortOrder =
  | "asc"
  | "desc";

type LayoutContext = {
  selectedGenres: string[];
  setSelectedGenres: React.Dispatch<
    React.SetStateAction<string[]>
  >;
  search: string;
  setSearch: React.Dispatch<
    React.SetStateAction<string>
  >;
};

const VALID_SORT_KEYS: SortKey[] =
  [
    "ccu",
    "peak",
    "reviewScore",
  ];

const isValidSortKey = (
  value: string | null
): value is SortKey =>
  value !== null &&
  VALID_SORT_KEYS.includes(
    value as SortKey
  );

const Dashboard = () => {
  const [
    searchParams,
    setSearchParams,
  ] = useSearchParams();

  const location =
    useLocation();

  const navigate =
    useNavigate();

  const {
    selectedGenres,
    setSelectedGenres,
    search,
    setSearch,
  } =
    useOutletContext<LayoutContext>();

  const {
    favorites,
    isLoading: favoritesLoading,
    toggleFavorite,
    userId,
  } = useFavorites();

  const isFavoritesMode =
    location.pathname ===
    "/favorites";

  const initialSort =
    searchParams.get(
      "sortBy"
    );

  const [page, setPage] =
    useState<number>(
      Math.max(
        1,
        Math.floor(
          Number(
            searchParams.get(
              "page"
            )
          )
        ) || 1
      )
    );

  const [sortBy, setSortBy] =
    useState<SortKey>(
      isValidSortKey(
        initialSort
      )
        ? initialSort
        : "ccu"
    );

  const [order, setOrder] =
    useState<SortOrder>(
      searchParams.get(
        "order"
      ) === "asc"
        ? "asc"
        : "desc"
    );

  const [
    selectedGame,
    setSelectedGame,
  ] = useState<
    number | null
  >(null);

  const debouncedSearch =
    useDebounce(
      search,
      300
    );

  /* ---------------------------------- */
  /* reset page when the list changes   */
  /* ---------------------------------- */

  const listKey = [
    location.pathname,
    debouncedSearch,
    ...selectedGenres,
  ].join("|");

  const [prevListKey, setPrevListKey] =
    useState(listKey);

  if (listKey !== prevListKey) {
    setPrevListKey(listKey);
    setPage(1);
  }

  /* ---------------------------------- */
  /* games query                        */
  /* ---------------------------------- */

  const gamesQuery =
    useQuery<GameResponse>({
      queryKey: [
        "games",
        page,
        debouncedSearch,
        sortBy,
        order,
        selectedGenres,
      ],
      queryFn: () =>
        getGames(
          page,
          debouncedSearch,
          sortBy,
          order,
          selectedGenres
        ),
      ...LIVE_QUERY_OPTIONS,
      enabled:
        !isFavoritesMode,
      placeholderData:
        (
          previous
        ) =>
          previous,
    });

  const favoriteGamesQuery =
    useQuery<GameResponse>({
      queryKey: [
        "favoriteGames",
        userId,
        favorites,
      ],
      queryFn:
        getFavoriteGames,
      ...LIVE_QUERY_OPTIONS,
      enabled:
        isFavoritesMode &&
        favorites.length > 0,
      placeholderData:
        (
          previous
        ) =>
          previous,
    });

  const {
    data,
    isLoading,
    isPlaceholderData,
    error,
  } = isFavoritesMode
    ? favoriteGamesQuery
    : gamesQuery;

  /* ---------------------------------- */
  /* url sync                           */
  /* ---------------------------------- */

  useEffect(() => {
    const params =
      new URLSearchParams();

    params.set(
      "page",
      String(page)
    );

    params.set(
      "sortBy",
      sortBy
    );

    params.set(
      "order",
      order
    );

    if (
      debouncedSearch
    ) {
      params.set(
        "search",
        debouncedSearch
      );
    }

    if (
      selectedGenres.length >
      0
    ) {
      params.set(
        "genres",
        selectedGenres.join(
          ","
        )
      );
    }

    // replace, so Back leaves the page instead of undoing each filter
    setSearchParams(
      params,
      { replace: true }
    );
  }, [
    page,
    sortBy,
    order,
    debouncedSearch,
    selectedGenres,
    setSearchParams,
  ]);


  /* ---------------------------------- */
  /* derived values                     */
  /* ---------------------------------- */


  const displayedGames =
    useMemo(() => {
      const games =
        data?.data ?? [];

      if (
        !isFavoritesMode
      ) {
        return games;
      }

      const term =
        debouncedSearch.toLowerCase();

      const list =
        games.filter(
          (
            game
          ) =>
            favorites.includes(
              game.appId
            ) &&
            game.name
              .toLowerCase()
              .includes(term) &&
            (selectedGenres.length === 0 ||
              game.genres.some(
                (genre) =>
                  selectedGenres.includes(
                    genre
                  )
              ))
        );

      return list.sort(
        (a, b) =>
          order === "desc"
            ? b[sortBy] - a[sortBy]
            : a[sortBy] - b[sortBy]
      );
    }, [
      isFavoritesMode,
      data,
      debouncedSearch,
      selectedGenres,
      favorites,
      sortBy,
      order,
    ]);

  const totalPages =
    isFavoritesMode
      ? 1
      : Math.max(
          1,
          Math.ceil(
            (data?.total ||
              0) / 10
          )
        );

  // a shared or old link can point past the last page
  if (
    !isFavoritesMode &&
    data &&
    !isPlaceholderData &&
    page > totalPages
  ) {
    setPage(totalPages);
  }

  /* ---------------------------------- */
  /* handlers                           */
  /* ---------------------------------- */

  const handleSelectGame =
    useCallback(
      (
        id: number
      ) => {
        setSelectedGame(
          id
        );
      },
      []
    );

  const handleCloseModal =
    useCallback(() => {
      setSelectedGame(
        null
      );
    }, []);

  const handlePrevPage =
    useCallback(() => {
      setPage(
        (
          prev
        ) =>
          Math.max(
            prev - 1,
            1
          )
      );
    }, [setPage]);

  const handleNextPage =
    useCallback(() => {
      setPage(
        (
          prev
        ) =>
          prev + 1
      );
    }, [setPage]);

  const handleSort =
    useCallback(
      (
        field: SortKey
      ) => {
        setPage(1);

        if (
          sortBy ===
          field
        ) {
          setOrder(
            (
              prev
            ) =>
              prev ===
              "desc"
                ? "asc"
                : "desc"
          );
          return;
        }

        setSortBy(
          field
        );

        setOrder(
          "desc"
        );
      },
      [sortBy, setPage]
    );

  /* ---------------------------------- */
  /* states                             */
  /* ---------------------------------- */

  if (
    isLoading ||
    (isFavoritesMode &&
      favoritesLoading)
  ) {
    return (
      <div className="dashboard-shell">
        <GameTableSkeleton />
      </div>
    );
  }

  // a failed live refresh keeps showing the last data
  if (error && !data) {
    return (
      <div className="dashboard-shell">
        <div className="empty-state">
          Failed to load games
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-shell">
      {isPlaceholderData && (
          <div className="status-text">
            <span className="status-dot" />
            Updating...
          </div>
        )}

      {displayedGames.length ===
      0 ? (
        isFavoritesMode &&
        favorites.length === 0 ? (
          <div className="favorites-empty-wrap">
            <div className="favorites-empty panel">
              <div className="favorites-empty-icon">
                ♥
              </div>

              <h2 className="favorites-empty-title">
                NO FAVORITES YET
              </h2>

              <p className="favorites-empty-subtitle">
                Save games from the dashboard to build your watchlist.
              </p>

              <button
                className="favorites-empty-btn"
                onClick={() =>
                  navigate("/")
                }
              >
                BROWSE GAMES
              </button>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <p className="empty-title">
              No games found
            </p>

            <p className="empty-subtitle">
              Try a different search or clear filters
            </p>

            <button
              type="button"
              className="favorites-empty-btn"
              onClick={() => {
                setSearch("");
                setSelectedGenres([]);
              }}
            >
              CLEAR FILTERS
            </button>
          </div>
        )
      ) : (
        <div className="panel dashboard-panel">
          <GameTable
            title={
              isFavoritesMode
                ? "YOUR FAVORITES"
                : "TOP 100 STEAM GAMES"
            }
            games={
              displayedGames
            }
            onSelect={
              handleSelectGame
            }
            favorites={
              favorites
            }
            onToggleFavorite={
              toggleFavorite
            }
            handleSort={
              handleSort
            }
            sortBy={
              sortBy
            }
            order={
              order
            }
            selectedGenres={
              selectedGenres
            }
            setSelectedGenres={
              setSelectedGenres
            }
            page={page}
          />
        </div>
      )}

      {isFavoritesMode && (
        <div>
          <button
            className="btn-outline"
            onClick={() =>
              navigate("/")
            }
          >
            ← DASHBOARD
          </button>
        </div>
      )}

      {!isFavoritesMode && (
        <div className="pagination-row">
          <button
            className="pager-btn"
            disabled={
              page === 1
            }
            onClick={
              handlePrevPage
            }
          >
            ◀ PREV
          </button>

          <div className="pager-status">
            {page} / {totalPages}
          </div>

          <button
            className="pager-btn"
            disabled={
              page >=
                totalPages
            }
            onClick={
              handleNextPage
            }
          >
            NEXT ▶
          </button>
        </div>
      )}

      {selectedGame && (
        <Suspense fallback={null}>
          <GameModal
            games={
              data?.data
            }
            selectedGameId={
              selectedGame
            }
            onClose={
              handleCloseModal
            }
          />
        </Suspense>
      )}
    </div>
  );
};

export default Dashboard;
