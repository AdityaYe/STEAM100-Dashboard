import { memo } from "react";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Heart } from "lucide-react";

import {
  getGameDetails,
  getGameHistory,
} from "../../api/games";
import type {
  Game,
  GameDetails,
  GameHistoryItem,
} from "../../types/api";
import PriceDisplay from "../discover/PriceDisplay";
import VerdictBadge from "../discover/VerdictBadge";
import RankChange from "./RankChange";
import Sparkline from "./Sparkline";

const formatNumber = (num: number) =>
  num ? num.toLocaleString("en-US") : "-";

interface Props {
  game: Game;
  index: number;
  page: number;
  isFavorite: boolean;
  onToggleFavorite: (appId: number) => void;
  onSelect: (appId: number) => void;
}

const GameRow = ({
  game,
  index,
  page,
  isFavorite,
  onToggleFavorite,
  onSelect,
}: Props) => {
  const queryClient = useQueryClient();

  const { data: history } = useQuery<GameHistoryItem[]>({
    queryKey: ["history", game.appId],
    queryFn: () => getGameHistory(game.appId),
    staleTime: 1000 * 60 * 10,
  });

  const rank = (page - 1) * 10 + index + 1;

  const prefetchGameData = () => {
    queryClient.prefetchQuery<GameDetails>({
      queryKey: ["game", game.appId],
      queryFn: () => getGameDetails(game.appId),
      staleTime: 1000 * 60 * 10,
    });
  };

  return (
    <div
      onClick={() => onSelect(game.appId)}
      onMouseEnter={prefetchGameData}
      className={`game-row hover-retro ${
        isFavorite ? "is-favorite" : ""
      }`}
    >
      <button
        type="button"
        className="game-fav"
        aria-label={
          isFavorite
            ? `Remove ${game.name} from favorites`
            : `Add ${game.name} to favorites`
        }
        aria-pressed={isFavorite}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(game.appId);
        }}
      >
        <Heart
          size={17}
          aria-hidden="true"
          fill={isFavorite ? "currentColor" : "none"}
        />
      </button>

      <div className="game-rank">{rank}</div>

      <div className="game-info">
        <img
          src={game.image || undefined}
          alt=""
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
            {game.publisher || "Unknown"}
          </div>
        </div>
      </div>

      <div className="game-trend">
        {/* a line needs at least two days of history */}
        {history && history.length > 1 ? (
          <Sparkline data={history} />
        ) : (
          <RankChange weekly={game.weekly} />
        )}
      </div>

      <div className="game-ccu">
        <span>{formatNumber(game.ccu)}</span>
        <span className="game-mobile-unit"> playing</span>
      </div>

      <div
        className="game-eng game-reviews"
        title={
          game.reviewCount
            ? `${game.reviewCount.toLocaleString("en-US")} Steam reviews`
            : "No reviews"
        }
      >
        {game.reviewCount ? (
          <>
            <span>{game.reviewScore}%</span>
            <span className="game-mobile-unit"> liked</span>
          </>
        ) : (
          "-"
        )}
      </div>

      <div className="game-verdict">
        <VerdictBadge game={game} compact />
      </div>

      <div className="game-price">
        <PriceDisplay game={game} compact />
      </div>
    </div>
  );
};

export default memo(GameRow);
