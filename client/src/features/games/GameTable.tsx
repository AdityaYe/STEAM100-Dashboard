import { useState } from "react";
import { Filter } from "lucide-react";

import GameRow from "./GameRow";
import { GENRES } from "../../constants/genres";
import type { Game } from "../../types/api";

export type SortKey = "ccu" | "rating";

type SortOrder = "asc" | "desc";

interface Props {
  title: string;
  subtitle?: string;
  games: Game[];
  onSelect: (appId: number) => void;
  favorites: number[];
  onToggleFavorite: (appId: number) => void;
  page: number;
  handleSort: (key: SortKey) => void;
  sortBy: SortKey | null;
  order: SortOrder;
  selectedGenres: string[];
  setSelectedGenres: React.Dispatch<React.SetStateAction<string[]>>;
}

const GameTable = ({
  title,
  subtitle,
  games,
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
  const [genreOpen, setGenreOpen] = useState(false);

  const getArrow = (key: SortKey) => {
    if (sortBy !== key) {
      return "";
    }

    return order === "desc" ? "▼" : "▲";
  };

  const getAriaSort = (
    key: SortKey
  ): "ascending" | "descending" | "none" => {
    if (sortBy !== key) return "none";
    return order === "desc" ? "descending" : "ascending";
  };

  const toggleGenre = (genre: string) => {
    setSelectedGenres((current) =>
      current.includes(genre)
        ? current.filter((item) => item !== genre)
        : [...current, genre]
    );
  };

  return (
    <div className="panel game-table-shell">
      <div className="game-table-inner">
        <div className="table-head">
          <div className="table-head-copy">
            <h2 className="table-title">{title}</h2>
            {subtitle && (
              <p className="table-subtitle">{subtitle}</p>
            )}
          </div>

          <div className="mobile-table-tools">
            <button
              type="button"
              className="mobile-genre-trigger"
              onClick={() => setGenreOpen((open) => !open)}
              aria-expanded={genreOpen}
            >
              <Filter size={16} aria-hidden="true" />
              Genre
            </button>

            {genreOpen && (
              <div className="mobile-genre-menu">
                {GENRES.map((genre) => {
                  const checked = selectedGenres.includes(genre);

                  return (
                    <label
                      key={genre}
                      className="mobile-genre-option"
                    >
                      <span>{genre}</span>

                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleGenre(genre)}
                      />

                      <span
                        className={`switch ${
                          checked ? "switch-on" : ""
                        }`}
                      >
                        <span className="switch-thumb" />
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="table-grid table-header-row">
          <div className="col-save">SAVE</div>

          <div className="col-rank">#</div>

          <div className="col-game">GAME</div>

          <div className="col-trend">TREND</div>

          <div
            className="col-ccu"
            aria-sort={getAriaSort("ccu")}
          >
            <button
              type="button"
              className="sortable"
              onClick={() => handleSort("ccu")}
            >
              PLAYERS NOW {getArrow("ccu")}
            </button>
          </div>

          <div
            className="col-reviews"
            aria-sort={getAriaSort("rating")}
          >
            <button
              type="button"
              className="sortable"
              onClick={() => handleSort("rating")}
            >
              REVIEWS {getArrow("rating")}
            </button>
          </div>

          <div className="col-verdict">VERDICT</div>

          <div className="col-price">PRICE</div>
        </div>

        {games.map((game, index) => (
          <GameRow
            key={game.appId}
            game={game}
            index={index}
            page={page}
            isFavorite={favorites.includes(game.appId)}
            onToggleFavorite={onToggleFavorite}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
};

export default GameTable;
