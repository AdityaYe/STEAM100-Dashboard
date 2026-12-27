import { useState } from "react";

import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { getErrorMessage } from "../../api/axios";

import {
  getAllGames,
  getGameDetails,
  getGameHistory,
  LIVE_QUERY_OPTIONS,
} from "../../api/games";

import {
  getRatings,
  submitRating,
} from "../../api/ratings";

import { useEscape } from "../../hooks/useEscape";
import { useFavorites } from "../../hooks/useFavorites";
import { useProtectedAction } from "../../hooks/useProtectedAction";

import GameModalMain from "./GameModalMain";

import type {
  Game,
  GameDetails,
  GameHistoryItem,
  GameResponse,
  RatingsData,
} from "../../types/api";

const NO_HISTORY: GameHistoryItem[] = [];

const isTruncated = (
  text: string,
  limit: number
) => text.length > limit;

const truncate = (
  text: string,
  max: number
) =>
  text.length > max
    ? `${text.slice(0, max)}...`
    : text;

const TWITCH_SPECIAL_CASES: Record<
  string,
  string
> = {
  "counter-strike 2":
    "counter-strike",

  cs2:
    "counter-strike",
};

const getTwitchCategory = (
  gameName: string
) => {
  const lower =
    gameName.toLowerCase();

  return (
    TWITCH_SPECIAL_CASES[lower] ??
    lower
      .replace(/['’™®©]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "")
  );
};

const handleTooltipMove = (
  e: React.MouseEvent<HTMLElement>
) => {
  const rect =
    e.currentTarget.getBoundingClientRect();

  e.currentTarget.style.setProperty(
    "--tooltip-x",
    `${rect.left + rect.width / 2}px`
  );

  e.currentTarget.style.setProperty(
    "--tooltip-y",
    `${rect.top - 14}px`
  );
};

const joinOrNA = (
  values?: string[]
) => values?.join(", ") || "N/A";

type Vote = {
  rating: number;
  recommended: boolean | null;
};

interface Props {
  /** games on the page, which may be outside the top 100 */
  games?: Game[];
  selectedGameId: number;
  onClose: () => void;
}

const GameModal = ({
  games,
  selectedGameId,
  onClose,
}: Props) => {
  const [
    activeGameId,
    setActiveGameId,
  ] = useState(
    selectedGameId
  );

  // the vote being saved, shown until the server replies
  const [
    pendingVote,
    setPendingVote,
  ] = useState<Vote | null>(null);

  const {
    favorites,
    toggleFavorite,
  } = useFavorites();

  const {
    user,
    runProtected,
  } =
    useProtectedAction();

  useEscape(onClose);

  /* ---------------------------------- */
  /* queries                            */
  /* ---------------------------------- */

  const {
    data: allGamesData,
  } = useQuery<GameResponse>({
    queryKey: [
      "allGames",
    ],
    queryFn:
      getAllGames,
    ...LIVE_QUERY_OPTIONS,
  });

  const {
    data: game,
    isLoading,
    error,
  } =
    useQuery<GameDetails>({
      queryKey: [
        "game",
        activeGameId,
      ],
      queryFn: () =>
        getGameDetails(
          activeGameId
        ),
    });

  const {
    data: history = NO_HISTORY,
  } = useQuery<
    GameHistoryItem[]
  >({
    queryKey: [
      "history",
      activeGameId,
    ],
    queryFn: () =>
      getGameHistory(
        activeGameId
      ),
  });

  const {
    data: stats,
    refetch: refetchRatings,
  } =
    useQuery<RatingsData>({
      queryKey: [
        "ratings",
        activeGameId,
        user?._id,
      ],
      queryFn: () =>
        getRatings(
          activeGameId
        ),
      staleTime: 0,
    });

  /* ---------------------------------- */
  /* derived values                     */
  /* ---------------------------------- */

  const vote: Vote =
    pendingVote ?? {
      rating:
        stats?.userRating ?? 0,
      recommended:
        stats?.userRecommended ??
        null,
    };

  const isActive = (item: Game) =>
    item.appId === activeGameId;

  const live =
    allGamesData?.data.find(isActive) ??
    games?.find(isActive);

  const isFavorited =
    favorites.includes(
      activeGameId
    );

  const developers =
    joinOrNA(game?.developers);

  const publishers =
    joinOrNA(game?.publishers);

  const genres =
    joinOrNA(game?.genres);

const twitchUrl =
  game?.name
    ? `https://www.twitch.tv/directory/category/${getTwitchCategory(game.name)}`
    : "#";


  /* ---------------------------------- */
  /* actions                            */
  /* ---------------------------------- */

  const saveVote = (
    change: Partial<Vote>
  ) =>
    runProtected(async () => {
      if (pendingVote) {
        return;
      }

      setPendingVote({
        ...vote,
        ...change,
      });

      try {
        await submitRating({
          appId: activeGameId,
          ...change,
        });

        await refetchRatings();
      } catch (err) {
        toast.error(
          getErrorMessage(
            err,
            "Failed to save your review"
          )
        );
      } finally {
        setPendingVote(null);
      }
    });

  const selectGame = (
    appId: number
  ) => {
    setPendingVote(null);
    setActiveGameId(appId);
  };

  return (
    <GameModalMain
      onClose={onClose}
      live={live}
      game={game}
      error={error}
      isLoading={
        isLoading
      }
      allGamesData={
        allGamesData
      }
      activeGameId={
        activeGameId
      }
      setActiveGameId={
        selectGame
      }
      developers={
        developers
      }
      publishers={
        publishers
      }
      genres={
        genres
      }
      history={
        history
      }
      twitchUrl={
        twitchUrl
      }
      isTruncated={
        isTruncated
      }
      truncate={
        truncate
      }
      handleTooltipMove={
        handleTooltipMove
      }
      stats={stats}
      rating={vote.rating}
      recommended={
        vote.recommended
      }
      isFavorited={
        isFavorited
      }
      handleFavorite={() =>
        toggleFavorite(
          activeGameId
        )
      }
      
      handleRating={(
        star: number
      ) =>
        saveVote({
          rating:
            vote.rating === star
              ? 0
              : star,
        })
      }
      
      handleRecommend={(
        value: boolean
      ) =>
        saveVote({
          recommended:
            vote.recommended === value
              ? null
              : value,
        })
      }
    />
  );
};

export default GameModal;