import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { memo } from "react";

import {
  getGameDetails,
  getGameHistory,
} from "../../api/games";

import Sparkline from "./Sparkline";

import type {
  Game,
  GameHistoryItem,
  GameDetails,
} from "../../types/api";


const formatNumber = (
  num: number
) =>
  num
    ? num.toLocaleString()
    : "-";

interface Props {
  game: Game;
  index: number;
  page: number;
  isFavorite: boolean;
  onToggleFavorite: (
    appId: number
  ) => void;
  onSelect: (
    appId: number
  ) => void;
}

const GameRow = ({
  game,
  index,
  page,
  isFavorite,
  onToggleFavorite,
  onSelect,
}: Props) => {
  const queryClient =
    useQueryClient();

  const {
    data: history,
  } = useQuery<
    GameHistoryItem[]
  >({
    queryKey: [
      "history",
      game.appId,
    ],
    queryFn: () =>
      getGameHistory(
        game.appId
      ),
    staleTime:
      1000 *
      60 *
      10,
  });


  const rank =
    (page - 1) * 10 +
    index +
    1;


  const prefetchGameData =
    () => {

      queryClient.prefetchQuery<
        GameDetails
      >({
        queryKey: [
          "game",
          game.appId,
        ],
        queryFn: () =>
          getGameDetails(
            game.appId
          ),
        staleTime:
          1000 *
          60 *
          10,
      });
    };

  return (
      <div
        onClick={() =>
          onSelect(
            game.appId
          )
        }
        onMouseEnter={
          prefetchGameData
        }
        className={`game-row hover-retro ${
          isFavorite
            ? "is-favorite"
            : ""
        }`}
      >
        <button
          type="button"
          className="game-fav"
          aria-label={`Favorite ${game.name}`}
          aria-pressed={isFavorite}
          onClick={(e) => {
            e.stopPropagation();

            onToggleFavorite(
              game.appId
            );
          }}
        >
          {isFavorite
            ? "♥" 
            : "♡"}
        </button>

        <div className="game-mobile-title">
          <div className="game-rank">
            {rank}
          </div>

          <div className="game-info">
            <img
              src={game.image || undefined}
              alt={game.name}
              className="game-thumb"
              loading="lazy"
            />

            <div className="game-meta">
              {/* the click bubbles to the row; the button adds keyboard access */}
              <button
                type="button"
                className="game-name"
              >
                {game.name}
              </button>

              <div className="game-publisher">
                {game.publisher ||
                  "Unknown"}
              </div>
            </div>
          </div>
        </div>

        <div className="game-trend">
          {Array.isArray(
            history
          ) ? (
            <Sparkline
              data={history}
            />
          ) : (
            "..."
          )}
        </div>

        <div className="game-mobile-stats">
          <div className="game-ccu">
            {formatNumber(
              game.ccu
            )}
          </div>

          <div className="game-eng">
            {formatNumber(
              game.peak
            )}
          </div>

          <div
            className="game-eng game-reviews"
            title={`${game.reviewCount.toLocaleString()} Steam reviews`}
          >
            {game.reviewCount
              ? `${game.reviewScore}%`
              : "-"}
          </div>
        </div>
      </div>
  );
};

export default memo(GameRow);
