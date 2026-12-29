import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";

import {
  getAllGames,
  getDeals,
  getNewReleases,
  LIVE_QUERY_OPTIONS,
} from "../../api/games";
import { formatPrice } from "../../lib/format";
import type { Game, GameList, GameResponse } from "../../types/api";

interface Props {
  onSelect: (appId: number) => void;
}

interface StripItem {
  game: Game;
  fact: string;
}

interface StripSection {
  id: string;
  title: string;
  to?: string;
  items: StripItem[];
}

const CATALOG_STALE_TIME = 10 * 60_000;

const HomeStrip = ({ onSelect }: Props) => {
  const allGamesQuery = useQuery<GameResponse>({
    queryKey: ["allGames"],
    queryFn: getAllGames,
    ...LIVE_QUERY_OPTIONS,
  });

  const dealsQuery = useQuery<GameList>({
    queryKey: ["discover", "deals"],
    queryFn: getDeals,
    staleTime: CATALOG_STALE_TIME,
  });

  const newReleasesQuery = useQuery<GameList>({
    queryKey: ["discover", "new"],
    queryFn: getNewReleases,
    staleTime: CATALOG_STALE_TIME,
  });

  const climbingItems = useMemo<StripItem[]>(() => {
    const games = allGamesQuery.data?.data ?? [];
    return games
      .filter(
        (game) =>
          game.weekly !== null &&
          game.weekly.lastRank !== null &&
          game.weekly.lastRank > game.weekly.rank
      )
      .sort((a, b) => {
        const climbA = a.weekly!.lastRank! - a.weekly!.rank;
        const climbB = b.weekly!.lastRank! - b.weekly!.rank;
        return climbB - climbA;
      })
      .slice(0, 3)
      .map((game) => {
        const climbed = game.weekly!.lastRank! - game.weekly!.rank;
        return {
          game,
          fact: `Up ${climbed} · #${game.weekly!.rank}`,
        };
      });
  }, [allGamesQuery.data]);

  const bestDealItems = useMemo<StripItem[]>(() => {
    const games = dealsQuery.data?.data ?? [];
    return games
      .filter((game) => game.rating >= 85 && game.discount > 0)
      .sort(
        (a, b) =>
          b.discount - a.discount || b.rating - a.rating
      )
      .slice(0, 3)
      .map((game) => ({
        game,
        fact: `-${game.discount}% · ${formatPrice(game)}`,
      }));
  }, [dealsQuery.data]);

  const newAndLikedItems = useMemo<StripItem[]>(() => {
    const games = newReleasesQuery.data?.data ?? [];
    return games
      .filter((game) => game.rating >= 80)
      .slice(0, 3)
      .map((game) => ({
        game,
        fact: `${game.reviewScore}% · ${formatPrice(game)}`,
      }));
  }, [newReleasesQuery.data]);

  const sections = useMemo<StripSection[]>(() => {
    const list: StripSection[] = [];

    if (!allGamesQuery.error && climbingItems.length > 0) {
      list.push({
        id: "climbing",
        title: "Climbing this week",
        items: climbingItems,
      });
    }

    if (!dealsQuery.error && bestDealItems.length > 0) {
      list.push({
        id: "deals",
        title: "Best deals",
        to: "/deals",
        items: bestDealItems,
      });
    }

    if (!newReleasesQuery.error && newAndLikedItems.length > 0) {
      list.push({
        id: "new",
        title: "New and liked",
        to: "/new",
        items: newAndLikedItems,
      });
    }

    return list;
  }, [
    allGamesQuery.error,
    climbingItems,
    dealsQuery.error,
    bestDealItems,
    newReleasesQuery.error,
    newAndLikedItems,
  ]);

  if (sections.length === 0) {
    return null;
  }

  return (
    <section
      className="home-strip"
      aria-label="Highlights"
    >
      <div className="home-strip-grid">
        {sections.map((section) => (
          <div
            key={section.id}
            className="panel home-strip-card"
          >
            <div className="home-strip-card-head">
              {section.to ? (
                <Link
                  to={section.to}
                  className="home-strip-heading home-strip-heading--link"
                >
                  <span>{section.title}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              ) : (
                <h2 className="home-strip-heading">
                  {section.title}
                </h2>
              )}
            </div>

            <ul className="home-strip-list">
              {section.items.map(({ game, fact }) => (
                <li
                  key={game.appId}
                  className="home-strip-list-item"
                >
                  <button
                    type="button"
                    className="home-strip-item"
                    onClick={() => onSelect(game.appId)}
                  >
                    <img
                      src={game.image || undefined}
                      alt=""
                      loading="lazy"
                      className="home-strip-thumb"
                    />
                    <span className="home-strip-item-copy">
                      <span className="home-strip-name">
                        {game.name}
                      </span>
                      <span className="home-strip-fact">
                        {fact}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};

export default HomeStrip;
