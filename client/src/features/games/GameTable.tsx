import { useState } from "react";
import { Filter } from "lucide-react";

import GameRow from "./GameRow";
import { GENRES } from "../../constants/genres";
import type { Game } from "../../types/api";

export type SortKey =
  | "ccu"
  | "peak"
  | "reviewScore";

type SortOrder =
  | "asc"
  | "desc";

interface Props {
  title: string;
  games: Game[];
  updatedAt?: string;
  onSelect: (
    appId: number
  ) => void;
  favorites: number[];
  onToggleFavorite: (
    appId: number
  ) => void;
  page: number;
  handleSort: (
    key: SortKey
  ) => void;
  sortBy: SortKey;
  order: SortOrder;
  selectedGenres: string[];
  setSelectedGenres: React.Dispatch<
    React.SetStateAction<string[]>
  >;
}


const GameTable = ({
  title,
  games,
  updatedAt,
  onSelect,
  favorites,
  onToggleFavorite,
  page,
  handleSort,
  sortBy,
  order,
  selectedGenres,
  setSelectedGenres,
}: Props) => {
  const [
    genreOpen,
    setGenreOpen,
  ] = useState(false);

  const getArrow = (
    key: SortKey
  ) => {
    if (sortBy !== key) {
      return "";
    }

    return order === "desc"
      ? "▼"
      : "▲";
  };

  const toggleGenre = (
    genre: string
  ) => {
    setSelectedGenres(
      (current) =>
        current.includes(
          genre
        )
          ? current.filter(
              (item) =>
                item !== genre
            )
          : [
              ...current,
              genre,
            ]
    );
  };

  return (
    <div className="panel game-table-shell">
      <div className="game-table-inner">
        <div className="table-head">
          <div className="table-head-copy">
            <h2 className="table-title">
              {title}
            </h2>

            <p className="table-subtitle">
              <span className="live-dot" />
              LIVE PLAYERS
              {updatedAt &&
                ` · UPDATED ${new Date(
                  updatedAt
                ).toLocaleTimeString()}`}
            </p>
          </div>

          <div className="mobile-table-tools">
            <button
              type="button"
              className="mobile-genre-trigger"
              onClick={() =>
                setGenreOpen(
                  (open) => !open
                )
              }
              aria-expanded={
                genreOpen
              }
            >
              <Filter size={16} />
              Genre
            </button>

            {genreOpen && (
              <div className="mobile-genre-menu">
                {GENRES.map(
                  (genre) => {
                    const checked =
                      selectedGenres.includes(
                        genre
                      );

                    return (
                      <label
                        key={genre}
                        className="mobile-genre-option"
                      >
                        <span>
                          {genre}
                        </span>

                        <input
                          type="checkbox"
                          checked={
                            checked
                          }
                          onChange={() =>
                            toggleGenre(
                              genre
                            )
                          }
                        />

                        <span
                          className={`switch ${
                            checked
                              ? "switch-on"
                              : ""
                          }`}
                        >
                          <span className="switch-thumb" />
                        </span>
                      </label>
                    );
                  }
                )}
              </div>
            )}
          </div>
        </div>

        <div className="table-grid table-header-row">
          <div>ADD</div>

          <div>#</div>

          <div>NAME</div>

          <div>TREND</div>

          <div>
            <button
              type="button"
              className="sortable"
              onClick={() =>
                handleSort("ccu")
              }
            >
              PLAYERS NOW{" "}
              {getArrow("ccu")}
            </button>
          </div>

          <div>
            <button
              type="button"
              className="sortable"
              onClick={() =>
                handleSort("peak")
              }
            >
              PEAK TODAY{" "}
              {getArrow("peak")}
            </button>
          </div>

          <div>
            <button
              type="button"
              className="sortable"
              onClick={() =>
                handleSort("reviewScore")
              }
            >
              REVIEWS{" "}
              {getArrow("reviewScore")}
            </button>
          </div>
        </div>

        {games.map(
          (
            game,
            index
          ) => (
            <GameRow
              key={
                game.appId
              }
              game={game}
              index={index}
              page={page}
              isFavorite={
                favorites.includes(
                  game.appId
                )
              }
              onToggleFavorite={
                onToggleFavorite
              }
              onSelect={
                onSelect
              }
            />
          )
        )}
      </div>
    </div>
  );
};

export default GameTable;
