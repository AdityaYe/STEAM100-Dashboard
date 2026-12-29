import { Heart, Users } from "lucide-react";

import type { Game } from "../../types/api";
import PriceDisplay from "./PriceDisplay";
import VerdictBadge from "./VerdictBadge";

interface Props {
  game: Game;
  isFavorited: boolean;
  now: number;
  onSelect: (appId: number) => void;
  onToggleFavorite: (appId: number) => void;
}

const DiscoverRow = ({
  game,
  isFavorited,
  now,
  onSelect,
  onToggleFavorite,
}: Props) => {
  const visibleGenres = game.genres.slice(0, 3);

  return (
    <li className="discover-list-item">
      <div
        className={`discover-row hover-retro ${
          isFavorited ? "is-favorite" : ""
        }`}
        onClick={() => onSelect(game.appId)}
      >
        <div className="discover-row-main">
          <img
            src={game.image}
            alt=""
            loading="lazy"
            className="discover-row-thumb"
          />

          <div className="discover-row-copy">
            <button
              type="button"
              className="discover-row-title-btn"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(game.appId);
              }}
            >
              {game.name}
            </button>

            <div className="discover-row-meta">
              {visibleGenres.length > 0 && (
                <div className="discover-genre-list">
                  {visibleGenres.map((genre) => (
                    <span key={genre} className="discover-genre-tag">
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              {game.ccu > 0 && (
                <span className="discover-ccu">
                  <Users size={12} aria-hidden="true" />
                  <span>
                    {game.ccu.toLocaleString("en-US")} playing
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="discover-row-reviews">
          <span className="discover-cell-label">Reviews</span>
          {game.reviewCount > 0 ? (
            <span className="discover-review-text">
              <strong>{game.reviewScore}%</strong>{" "}
              <span className="discover-review-count">
                ({game.reviewCount.toLocaleString("en-US")})
              </span>
            </span>
          ) : (
            <span
              className="discover-review-empty"
              aria-label="No reviews"
            >
              -
            </span>
          )}
        </div>

        <div className="discover-row-verdict">
          <span className="discover-cell-label">Verdict</span>
          <VerdictBadge game={game} />
        </div>

        <div className="discover-row-pricing">
          <span className="discover-cell-label">Price</span>
          <PriceDisplay game={game} showSaleEnd now={now} />
        </div>

        <div className="discover-row-fav-cell">
          <button
            type="button"
            className={`discover-fav-btn ${
              isFavorited ? "is-favorited" : ""
            }`}
            aria-pressed={isFavorited}
            aria-label={
              isFavorited
                ? `Remove ${game.name} from favorites`
                : `Add ${game.name} to favorites`
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(game.appId);
            }}
          >
            <Heart
              size={18}
              aria-hidden="true"
              fill={isFavorited ? "currentColor" : "none"}
            />
          </button>
        </div>
      </div>
    </li>
  );
};

export default DiscoverRow;
