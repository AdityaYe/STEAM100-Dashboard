import {
  FaThumbsUp,
  FaThumbsDown,
} from "react-icons/fa";

import type { RatingsData } from "../../types/api";

interface Props {
  stats?: RatingsData;
  rating: number;
  recommended: boolean | null;
  handleRating: (star: number) => void;
  handleRecommend: (value: boolean) => void;
}

const stars = [1, 2, 3, 4, 5];

const GameModalReview = ({
  stats,
  rating,
  recommended,
  handleRating,
  handleRecommend,
}: Props) => {
  const {
    avgRating = 0,
    total = 0,
    positive = 0,
    negative = 0,
  } = stats ?? {};

  const totalRecs = positive + negative;
  const hasVotes = total > 0 || totalRecs > 0;
  const recPercent =
    totalRecs > 0
      ? Math.round((positive / totalRecs) * 100)
      : 0;

  return (
    <section
      className="section bordered game-ratings-section"
      aria-label="Steam100 ratings"
    >
      <div className="section-header">
        Steam100 ratings
      </div>

      <div className="game-ratings-body">
        {!hasVotes ? (
          <p className="game-ratings-empty">
            Be the first to rate this
          </p>
        ) : (
          <div className="game-ratings-summary">
            {total > 0 && (
              <div className="game-ratings-score">
                <span className="game-ratings-avg">
                  {avgRating.toFixed(1)}
                  <small>/5</small>
                </span>
                <span
                  className="game-ratings-stars-display"
                  aria-hidden="true"
                >
                  {stars.map((star) => {
                    const full = avgRating >= star;
                    const half =
                      avgRating >= star - 0.5 &&
                      avgRating < star;
                    return (
                      <span key={star}>
                        {full ? "★" : half ? "⯪" : "☆"}
                      </span>
                    );
                  })}
                </span>
                <span className="game-ratings-count">
                  ({total})
                </span>
              </div>
            )}

            {totalRecs > 0 && (
              <div className="game-ratings-recs">
                <div className="game-ratings-rec-labels">
                  <span className="game-ratings-rec-yes">
                    <FaThumbsUp aria-hidden="true" />
                    <span>
                      {positive} recommend
                    </span>
                  </span>
                  <span className="game-ratings-rec-no">
                    <FaThumbsDown aria-hidden="true" />
                    <span>
                      {negative} don&apos;t
                    </span>
                  </span>
                </div>

                <div
                  className="game-ratings-rec-bar"
                  role="img"
                  aria-label={`${recPercent}% recommended (${positive} recommend, ${negative} do not recommend)`}
                >
                  <div
                    className="game-ratings-rec-fill-yes"
                    style={{ width: `${recPercent}%` }}
                  />
                  <div
                    className="game-ratings-rec-fill-no"
                    style={{ width: `${100 - recPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <div className="game-ratings-controls">
          <div className="game-ratings-control-group">
            <span className="game-ratings-control-label">
              Your rating
            </span>

            <div className="review-stars">
              {stars.map((star) => (
                <button
                  key={star}
                  type="button"
                  className="game-star-btn"
                  aria-label={`Rate ${star} out of 5`}
                  aria-pressed={star <= rating}
                  onClick={() => handleRating(star)}
                >
                  {star <= rating ? "★" : "☆"}
                </button>
              ))}
            </div>
          </div>

          <div className="game-ratings-control-group">
            <span className="game-ratings-control-label">
              Recommend
            </span>

            <div className="game-ratings-thumbs">
              <button
                type="button"
                aria-label="Recommend"
                aria-pressed={recommended === true}
                className={`thumb-btn up ${
                  recommended === true ? "active" : ""
                }`}
                onClick={() => handleRecommend(true)}
              >
                <FaThumbsUp aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Do not recommend"
                aria-pressed={recommended === false}
                className={`thumb-btn down ${
                  recommended === false ? "active" : ""
                }`}
                onClick={() => handleRecommend(false)}
              >
                <FaThumbsDown aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default GameModalReview;
