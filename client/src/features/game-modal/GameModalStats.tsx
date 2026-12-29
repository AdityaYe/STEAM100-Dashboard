import SingleMetricChart from "../games/SingleMetricChart";

import type {
  Game,
  GameDetails,
  GameHistoryItem,
} from "../../types/api";

interface Props {
  game: GameDetails;
  live?: Game;
  history: GameHistoryItem[];
}

const getPlayerTrendText = (
  history: GameHistoryItem[]
): string | null => {
  if (history.length < 3) {
    return null;
  }

  const first = history[0];
  const last =
    history[history.length - 1];

  if (first.ccu <= 0) {
    return null;
  }

  const diffMs =
    Date.parse(last.date) -
    Date.parse(first.date);

  if (Number.isNaN(diffMs)) {
    return null;
  }

  const days = Math.max(
    1,
    Math.round(diffMs / 86_400_000)
  );
  const pct = Math.round(
    ((last.ccu - first.ccu) /
      first.ccu) *
      100
  );

  if (pct > 0) {
    return `Players up ${pct}% in ${days} days`;
  }

  if (pct < 0) {
    return `Players down ${Math.abs(pct)}% in ${days} days`;
  }

  return `Players steady in ${days} days`;
};

const GameModalStats = ({
  game,
  live,
  history,
}: Props) => {
  const weekly = live?.weekly;
  const climbed = weekly?.lastRank
    ? weekly.lastRank - weekly.rank
    : 0;

  const hasCcu =
    (live?.ccu ?? 0) > 0;
  const hasPeak =
    (live?.peak ?? 0) > 0;

  const reviewCount =
    game.reviewCount > 0
      ? game.reviewCount
      : live?.reviewCount ?? 0;
  const reviewScore =
    game.reviewCount > 0
      ? game.reviewScore
      : live?.reviewScore ?? 0;
  const hasReviews =
    reviewCount > 0;
  const hasWeekly = Boolean(weekly);

  const hasLiveTiles =
    hasCcu ||
    hasPeak ||
    hasReviews ||
    hasWeekly;

  const showChart = history.length >= 2;
  const trendText =
    getPlayerTrendText(history);

  if (!hasLiveTiles && !showChart) {
    return null;
  }

  return (
    <section
      className="section bordered game-stats-section"
      aria-label="Live stats"
    >
      <div className="section-header">
        Live stats
      </div>

      <div className="game-stats-body">
        {hasLiveTiles && (
          <div className="game-live-tiles">
            {hasCcu && live && (
              <div className="chart-container live-stat">
                <strong>
                  {live.ccu.toLocaleString()}
                </strong>
                <span>
                  <span
                    className="live-dot"
                    aria-hidden="true"
                  />
                  PLAYERS NOW
                </span>
              </div>
            )}

            {hasPeak && live && (
              <div className="chart-container live-stat">
                <strong>
                  {live.peak.toLocaleString()}
                </strong>
                <span>PEAK TODAY</span>
              </div>
            )}

            {hasReviews && (
              <div className="chart-container live-stat">
                <strong>
                  {reviewScore}%
                </strong>
                <span>
                  OF{" "}
                  {reviewCount.toLocaleString()}{" "}
                  REVIEWS POSITIVE
                </span>
              </div>
            )}

            {hasWeekly && weekly && (
              <div className="chart-container live-stat">
                <strong>
                  #{weekly.rank}
                </strong>
                <span>
                  MOST PLAYED
                  {!weekly.lastRank
                    ? " · NEW"
                    : climbed > 0
                    ? ` · UP ${climbed} THIS WEEK`
                    : climbed < 0
                    ? ` · DOWN ${-climbed} THIS WEEK`
                    : " · SAME AS LAST WEEK"}
                </span>
              </div>
            )}
          </div>
        )}

        {showChart && (
          <div className="game-chart-block">
            <div className="game-chart-frame">
              <SingleMetricChart
                data={history}
                color="var(--color-chart)"
                title="Daily Peak Players"
              />
            </div>

            {trendText && (
              <p className="chart-trend-line">
                {trendText}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default GameModalStats;
