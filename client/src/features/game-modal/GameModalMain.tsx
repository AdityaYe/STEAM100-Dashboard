import {
  useEffect,
  useRef,
} from "react";

import { Heart, RotateCcw } from "lucide-react";

import {
  FaSteam,
  FaTwitch,
  FaWindows,
  FaLinux,
  FaApple,
} from "react-icons/fa";

import { formatDate } from "../../lib/format";
import GameModalStats from "./GameModalStats";
import GameModalReview from "./GameModalReview";
import GameModalSkeleton from "./GameModalSkeleton";
import GameModalVerdict from "./GameModalVerdict";
import { getBestOffer } from "./bestOffer";

import type { PriceComparison } from "../../api/prices";
import type {
  Game,
  GameDetails,
  GameHistoryItem,
  GameResponse,
  RatingsData,
} from "../../types/api";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Props {
  onClose: () => void;
  onRetry: () => void;
  live?: Game;
  game?: GameDetails;
  isLoading: boolean;
  error: Error | null;
  prices?: PriceComparison;
  pricesLoading: boolean;
  pricesError: boolean;
  allGamesData?: GameResponse;
  activeGameId: number;
  setActiveGameId: (appId: number) => void;
  developers: string;
  publishers: string;
  genres: string;
  history: GameHistoryItem[];
  twitchUrl: string;
  stats?: RatingsData;
  rating: number;
  recommended: boolean | null;
  isFavorited: boolean;
  handleFavorite: () => void;
  handleRating: (star: number) => void;
  handleRecommend: (value: boolean) => void;
}

const GameModalMain = ({
  onClose,
  onRetry,
  live,
  game,
  isLoading,
  error,
  prices,
  pricesLoading,
  pricesError,
  allGamesData,
  activeGameId,
  setActiveGameId,
  developers,
  publishers,
  genres,
  history,
  twitchUrl,
  stats,
  rating,
  recommended,
  isFavorited,
  handleFavorite,
  handleRating,
  handleRecommend,
}: Props) => {
  const dialogRef =
    useRef<HTMLDivElement>(null);
  const closeBtnRef =
    useRef<HTMLButtonElement>(null);
  const previousFocusRef =
    useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof
      HTMLElement
        ? document.activeElement
        : null;

    if (closeBtnRef.current) {
      closeBtnRef.current.focus();
    } else {
      dialogRef.current?.focus();
    }

    const handleKeyDown = (
      e: KeyboardEvent
    ) => {
      // the login form opens on top of this popup and needs its own Tab
      if (
        e.key !== "Tab" ||
        document.querySelector(".auth-modal")
      ) {
        return;
      }

      const container =
        dialogRef.current;
      if (!container) {
        return;
      }

      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(
          FOCUSABLE_SELECTOR
        )
      ).filter(
        (el) =>
          el.getClientRects()
            .length > 0
      );

      if (focusables.length === 0) {
        e.preventDefault();
        container.focus();
        return;
      }

      const first = focusables[0];
      const last =
        focusables[
          focusables.length - 1
        ];
      const active =
        document.activeElement;

      if (e.shiftKey) {
        if (
          active === first ||
          !container.contains(active)
        ) {
          e.preventDefault();
          last.focus();
        }
      } else if (
        active === last ||
        !container.contains(active)
      ) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      const prev =
        previousFocusRef.current;
      if (
        prev &&
        document.contains(prev)
      ) {
        prev.focus();
      }
    };
  }, []);

  const bestOffer = game
    ? getBestOffer(game, prices)
    : null;

  const buyLeadsToSteam = Boolean(
    game &&
      bestOffer &&
      bestOffer.url &&
      (bestOffer.store === "Steam" || game.isFree)
  );

  const showSteamLink = Boolean(
    game?.steamLink && !buyLeadsToSteam
  );

  const showTwitchLink = twitchUrl !== "#";

  const platformNames: string[] = [];
  if (game?.platforms.windows) {
    platformNames.push("Windows");
  }
  if (game?.platforms.linux) {
    platformNames.push("Linux");
  }
  if (game?.platforms.mac) {
    platformNames.push("macOS");
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (
          e.target ===
          e.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="panel game-modal-shell"
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-modal-title"
        tabIndex={-1}
      >
        <div className="modal-topbar">
          <button
            ref={closeBtnRef}
            type="button"
            className="modal-close-btn"
            aria-label="Close"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="game-modal-layout">
          <aside className="game-sidebar">
            <div className="section-header">
              Games
            </div>

            {allGamesData?.data?.map(
              (item) => (
                <button
                  key={item.appId}
                  type="button"
                  onClick={() =>
                    setActiveGameId(
                      item.appId
                    )
                  }
                  title={item.name}
                  className={`game-list-item ${
                    activeGameId ===
                    item.appId
                      ? "active-item glow"
                      : "hover-retro"
                  }`}
                >
                  <div>
                    {item.name}
                  </div>

                  <div className="game-publisher">
                    Players:{" "}
                    {item.ccu?.toLocaleString()}
                  </div>
                </button>
              )
            )}
          </aside>

          <main className="game-main crt">
            {!game && (
              <h2
                id="game-modal-title"
                className="sr-only"
              >
                {live?.name ??
                  "Game details"}
              </h2>
            )}

            {isLoading && (
              <GameModalSkeleton />
            )}

            {error && !isLoading && (
              <div
                className="game-modal-error"
                role="alert"
              >
                <p className="game-modal-error-text">
                  Could not load game details.
                  Please check your connection
                  and try again.
                </p>

                <button
                  type="button"
                  className="game-modal-retry-btn"
                  onClick={onRetry}
                >
                  <RotateCcw
                    size={15}
                    aria-hidden="true"
                  />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {game && (
              <>
                {/* 1. Title and cover */}
                <section className="game-hero">
                  {game.image && (
                    <img
                      src={game.image}
                      alt={game.name}
                      className="game-hero-cover"
                    />
                  )}

                  <div className="game-hero-title-row">
                    <h2
                      id="game-modal-title"
                      className="game-name game-hero-title"
                    >
                      {game.name}
                    </h2>

                    <button
                      type="button"
                      aria-pressed={isFavorited}
                      className={`game-fav-btn${
                        isFavorited ? " is-active" : ""
                      }`}
                      onClick={handleFavorite}
                    >
                      <Heart
                        size={15}
                        fill={
                          isFavorited
                            ? "currentColor"
                            : "none"
                        }
                        aria-hidden="true"
                      />
                      <span>
                        {isFavorited
                          ? "Saved"
                          : "Save"}
                      </span>
                    </button>
                  </div>
                </section>

                {/* 2. Verdict with buy button + 3. Where to buy */}
                <GameModalVerdict
                  game={game}
                  prices={prices}
                  pricesLoading={
                    pricesLoading
                  }
                  pricesError={
                    pricesError
                  }
                />

                {/* 4. Live stats with chart */}
                <GameModalStats
                  game={game}
                  live={live}
                  history={history}
                />

                {/* 5. Description */}
                {game.description?.trim() && (
                  <section
                    className="section bordered game-description-section"
                    aria-label="Description"
                  >
                    <div className="section-header">
                      Description
                    </div>

                    <p className="game-description-text">
                      {game.description}
                    </p>
                  </section>
                )}

                {/* 6. Facts */}
                <section
                  className="section bordered game-facts-section"
                  aria-label="Facts"
                >
                  <div className="section-header">
                    Facts
                  </div>

                  <dl className="game-facts-grid">
                    <div className="game-fact-item">
                      <dt className="label">
                        Developer
                      </dt>
                      <dd className="game-fact-value">
                        {developers}
                      </dd>
                    </div>

                    <div className="game-fact-item">
                      <dt className="label">
                        Publisher
                      </dt>
                      <dd className="game-fact-value">
                        {publishers}
                      </dd>
                    </div>

                    <div className="game-fact-item">
                      <dt className="label">
                        Release date
                      </dt>
                      <dd className="game-fact-value">
                        {formatDate(game.releasedAt)}
                      </dd>
                    </div>

                    <div className="game-fact-item">
                      <dt className="label">
                        Genre
                      </dt>
                      <dd className="game-fact-value">
                        {genres}
                      </dd>
                    </div>

                    <div className="game-fact-item">
                      <dt className="label">
                        Supported platforms
                      </dt>
                      <dd className="game-fact-value">
                        {platformNames.length > 0 ? (
                          <span
                            className="game-platform-icons"
                            aria-label={platformNames.join(
                              ", "
                            )}
                          >
                            {game.platforms.windows && (
                              <span
                                className="game-platform-chip"
                                title="Windows"
                              >
                                <FaWindows aria-hidden="true" />
                                <span className="sr-only">
                                  Windows
                                </span>
                              </span>
                            )}
                            {game.platforms.linux && (
                              <span
                                className="game-platform-chip"
                                title="Linux"
                              >
                                <FaLinux aria-hidden="true" />
                                <span className="sr-only">
                                  Linux
                                </span>
                              </span>
                            )}
                            {game.platforms.mac && (
                              <span
                                className="game-platform-chip"
                                title="macOS"
                              >
                                <FaApple aria-hidden="true" />
                                <span className="sr-only">
                                  macOS
                                </span>
                              </span>
                            )}
                          </span>
                        ) : (
                          "N/A"
                        )}
                      </dd>
                    </div>
                  </dl>

                  {(showSteamLink || showTwitchLink) && (
                    <div className="game-facts-links">
                      {showSteamLink && (
                        <a
                          href={game.steamLink}
                          target="_blank"
                          rel="noreferrer"
                          className="action-link-btn game-fact-link"
                        >
                          <FaSteam aria-hidden="true" />
                          <span>Store</span>
                        </a>
                      )}

                      {showTwitchLink && (
                        <a
                          href={twitchUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="action-link-btn game-fact-link"
                        >
                          <FaTwitch aria-hidden="true" />
                          <span>
                            Watch gameplay
                          </span>
                        </a>
                      )}
                    </div>
                  )}
                </section>

                {/* 7. Steam100 ratings */}
                <GameModalReview
                  stats={stats}
                  rating={rating}
                  recommended={
                    recommended
                  }
                  handleRating={
                    handleRating
                  }
                  handleRecommend={
                    handleRecommend
                  }
                />
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default GameModalMain;
