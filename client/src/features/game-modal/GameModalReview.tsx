import {
  FaThumbsUp,
  FaThumbsDown,
} from "react-icons/fa";

import type { GameDetails } from "../../types/api";

interface Props {
  game: GameDetails;
  rating: number;
  recommended: boolean | null;
  isFavorited: boolean;
  handleFavorite: () => void;
  handleRating: (star: number) => void;
  handleRecommend: (value: boolean) => void;
}

const stars = [1, 2, 3, 4, 5];

const GameModalReview = ({
  game,
  rating,
  recommended,
  isFavorited,
  handleFavorite,
  handleRating,
  handleRecommend,
}: Props) => {
  return (
    <div className="game-right">
      <div className="section bordered description-section">
        <div className="section-header">
          Description
        </div>

        <div className="description-content">
          {game.description}
        </div>
      </div>

      <div className="section bordered">
        <div className="section-header">
          Add To Favorite
        </div>

        <button
          className={`favorite-btn ${
            isFavorited
              ? "active"
              : ""
          }`}
          onClick={handleFavorite}
        >
          {isFavorited
            ? "♥ Favorited"
            : "♡ Favorite"}
        </button>
      </div>

      <div className="section bordered">
        <div className="section-header">
          Review This Game
        </div>

        <div className="review-section-body">
          Rate:

          <div className="review-stars">
            {stars.map((star) => (
              <button
                key={star}
                aria-label={`Rate ${star} out of 5`}
                onClick={() =>
                  handleRating(
                    star
                  )
                }
              >
                {star <= rating
                  ? "★"
                  : "☆"}
              </button>
            ))}
          </div>

          <div className="review-thumbs">
            Recommend:

            <button
              aria-label="Recommend"
              aria-pressed={recommended === true}
              className={`thumb-btn up ${
                recommended === true
                  ? "active"
                  : ""
              }`}
              onClick={() =>
                handleRecommend(
                  true
                )
              }
            >
              <FaThumbsUp />
            </button>

            <button
              aria-label="Do not recommend"
              aria-pressed={recommended === false}
              className={`thumb-btn down ${
                recommended === false
                  ? "active"
                  : ""
              }`}
              onClick={() =>
                handleRecommend(
                  false
                )
              }
            >
              <FaThumbsDown />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameModalReview;