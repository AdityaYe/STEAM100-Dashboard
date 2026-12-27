import {
  FaThumbsUp,
  FaThumbsDown,
} from "react-icons/fa";

import SingleMetricChart from "../games/SingleMetricChart";

import type {
  Game,
  GameHistoryItem,
  RatingsData,
} from "../../types/api";

interface Props {
  live?: Game;
  history: GameHistoryItem[];
  stats?: RatingsData;
}

const GameModalStats = ({
  live,
  history,
  stats,
}: Props) => {
  const {
    avgRating = 0,
    total = 0,
    positive = 0,
    negative = 0,
  } = stats ?? {};

  const totalVotes =
    positive + negative;

  const percent =
    totalVotes > 0
      ? (positive /
          totalVotes) *
        100
      : 50;

  const weekly = live?.weekly;
  const climbed = weekly?.lastRank
    ? weekly.lastRank - weekly.rank
    : 0;

  return (
    <div className="game-left">
      <div className="stats-grid">
        <div className="section bordered">
          <div className="section-header">
            Ratings
          </div>

          <div className="ratings-inline">
            <span className="rating-number-inline">
              {avgRating.toFixed(1)}
              <small>/5</small>
            </span>
              
              <div className="stars-row">
              <div className="stars-inline">
                {[1, 2, 3, 4, 5].map((star) => {
                  const full =
                  avgRating >= star;
                  
                  const half =
                  avgRating >= star - 0.5 &&
                  avgRating < star;
                  
                  return (
                  <span key={star}>
                    {full
                    ? "★"
                    : half
                    ? "⯪"
                    : "☆"}
                    </span>
                    );
                })}
              </div>
              
              <span className="rating-count-inline">
                ({total})
              </span>
            </div>
        </div>
      </div>

        <div className="section bordered">
          <div className="section-header">
            Recommendations
          </div>

          <div className="recommend-bar">
            <div
              className="recommend-yes"
              style={{
                width: `${percent}%`,
              }}
            >
              <FaThumbsUp />
              {positive > 0 &&
                ` (${positive})`}
            </div>

            <div
              className="recommend-no"
              style={{
                width: `${
                  100 - percent
                }%`,
              }}
            >
              <FaThumbsDown />
              {negative > 0 &&
                ` (${negative})`}
            </div>
          </div>
        </div>
      </div>

      <div className="panel chart-panel">
        <div className="section-header">
          Chart
        </div>

        <SingleMetricChart
          data={history}
          color="#00FFC6"
          title="Daily Peak Players"
        />

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "1fr 1fr",
          }}
        >
          <div className="chart-container live-stat">
            <strong>
              {live?.ccu
                ? live.ccu.toLocaleString()
                : "-"}
            </strong>
            <span>
              <span className="live-dot" />
              PLAYERS NOW
            </span>
          </div>

          <div className="chart-container live-stat">
            <strong>
              {live?.peak
                ? live.peak.toLocaleString()
                : "-"}
            </strong>
            <span>PEAK TODAY</span>
          </div>

          <div className="chart-container live-stat">
            <strong>
              {live?.reviewCount
                ? `${live.reviewScore}%`
                : "-"}
            </strong>
            <span>
              {live?.reviewCount
                ? `OF ${live.reviewCount.toLocaleString()} REVIEWS POSITIVE`
                : "NO REVIEWS YET"}
            </span>
          </div>

          <div className="chart-container live-stat">
            <strong>
              {weekly
                ? `#${weekly.rank}`
                : "-"}
            </strong>
            <span>
              MOST PLAYED
              {weekly &&
                (!weekly.lastRank
                  ? " · NEW"
                  : climbed > 0
                  ? ` · UP ${climbed} THIS WEEK`
                  : climbed < 0
                  ? ` · DOWN ${-climbed} THIS WEEK`
                  : " · SAME AS LAST WEEK")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameModalStats;