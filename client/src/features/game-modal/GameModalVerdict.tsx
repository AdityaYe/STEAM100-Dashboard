import { FaExternalLinkAlt } from "react-icons/fa";

import {
  formatCents,
  formatDate,
  formatPrice,
  formatSaleEnd,
  formatUsd,
} from "../../lib/format";
import { currentRegion } from "../../lib/region";
import { getVerdict } from "../../lib/verdict";
import { VerdictToneIcon } from "../discover/VerdictBadge";
import { getBestOffer } from "./bestOffer";

import type { PriceComparison } from "../../api/prices";
import type { GameDetails } from "../../types/api";

interface StoreRow {
  store: string;
  url: string;
  discount: number;
  price: string;
}

const inUS = currentRegion.code === "US";

const getStoreRows = (
  game: GameDetails,
  prices?: PriceComparison
): StoreRow[] => {
  const offers = prices?.offers ?? [];

  const rows = offers
    .filter((offer) => inUS || offer.store !== "Steam")
    .map((offer) => ({
      store: offer.store,
      url: offer.url,
      discount: offer.discount,
      price: formatUsd(offer.price),
    }));

  // Steam's local price first, unless its dollar price is listed already
  if (
    (game.isFree || game.price !== null) &&
    !(inUS && offers.length > 0)
  ) {
    rows.unshift({
      store: "Steam",
      url: game.steamLink,
      discount: game.discount,
      price: formatPrice(game),
    });
  }

  return rows.slice(0, 5);
};

interface Props {
  game: GameDetails;
  prices?: PriceComparison;
  pricesLoading: boolean;
  pricesError: boolean;
}

const GameModalVerdict = ({
  game,
  prices,
  pricesLoading,
  pricesError,
}: Props) => {
  const bestOffer = getBestOffer(game, prices);
  // elsewhere, Steam's US price stands in to judge the all-time low
  const usPrice = inUS
    ? bestOffer?.price
    : prices?.offers.find((offer) => offer.store === "Steam")?.price;

  const verdict = getVerdict(
    game,
    usPrice === undefined
      ? {}
      : {
          bestPrice: usPrice,
          lowest: prices?.lowest?.price,
          onSale: (bestOffer?.discount ?? 0) > 0,
        }
  );

  const saleEndText =
    bestOffer &&
    !bestOffer.isFree &&
    bestOffer.store === "Steam"
      ? formatSaleEnd(game.saleEnds)
      : "";

  const rows = getStoreRows(game, prices);

  return (
    <section
      className="game-buying-answer"
      aria-label="Buying verdict and store prices"
    >
      <div
        className={`verdict-card verdict-card--${verdict.tone}`}
      >
        <div className="verdict-top">
          <div className="verdict-summary">
            <span
              className={`verdict-badge verdict-badge--${verdict.tone}`}
            >
              <VerdictToneIcon tone={verdict.tone} size={14} />
              <span>{verdict.label}</span>
            </span>

            <ul className="verdict-reasons">
              {verdict.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>

          <div className="verdict-action">
            <div className="verdict-price-block">
              <div className="verdict-price-row">
                <span className="verdict-price">
                  {bestOffer
                    ? bestOffer.isFree
                      ? "Free"
                      : formatCents(bestOffer.price)
                    : "-"}
                </span>

                {bestOffer && bestOffer.discount > 0 && (
                  <span className="verdict-discount">
                    -{bestOffer.discount}%
                  </span>
                )}
              </div>

              {bestOffer && (
                <div className="verdict-store">
                  {bestOffer.isFree
                    ? `on ${bestOffer.store}`
                    : `at ${bestOffer.store}`}
                  {saleEndText ? ` · ${saleEndText}` : ""}
                </div>
              )}
            </div>

            {bestOffer && bestOffer.url && (
              <a
                href={bestOffer.url}
                target="_blank"
                rel="noreferrer"
                className="verdict-cta"
              >
                <span>
                  {bestOffer.isFree
                    ? "Play free on Steam"
                    : `Buy at ${bestOffer.store}`}
                </span>
                <FaExternalLinkAlt
                  className="verdict-cta-icon"
                  aria-hidden="true"
                />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="where-to-buy">
        <div className="where-to-buy-header">
          <h3 className="where-to-buy-title">
            Where to buy
          </h3>

          {prices?.lowest && (
            <div className="where-to-buy-lowest">
              All-time low:{" "}
              <strong>
                {formatUsd(prices.lowest.price)}
              </strong>{" "}
              ({formatDate(prices.lowest.date)})
            </div>
          )}
        </div>

        {pricesLoading && (
          <p
            className="where-to-buy-status"
            aria-live="polite"
          >
            Checking store prices...
          </p>
        )}

        {!pricesLoading && rows.length > 0 && (
          <ul className="offer-list">
            {rows.map((row) => (
              <li
                key={row.url}
                className="offer-item"
              >
                <a
                  href={row.url}
                  target="_blank"
                  rel="noreferrer"
                  className="offer-link"
                >
                  <span className="offer-store">
                    {row.store}
                  </span>

                  <span className="offer-meta">
                    {row.discount > 0 && (
                      <span className="offer-discount">
                        -{row.discount}%
                      </span>
                    )}
                    <span className="offer-price">
                      {row.price}
                    </span>
                    <FaExternalLinkAlt
                      className="offer-link-icon"
                      aria-hidden="true"
                    />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}

        {!pricesLoading && rows.length === 0 && (
          <p className="where-to-buy-status">
            Not sold in any store we track.
          </p>
        )}

        {pricesError && (
          <p className="where-to-buy-status">
            Other store prices are temporarily unavailable.
          </p>
        )}

        {!inUS && (prices?.offers.length ?? 0) > 0 && (
          <p className="where-to-buy-status">
            Other stores and the all-time low are US prices.
          </p>
        )}

        <div className="where-to-buy-footer">
          <span className="where-to-buy-credit">
            Prices by{" "}
            <a
              href="https://www.cheapshark.com"
              target="_blank"
              rel="noreferrer"
              className="where-to-buy-credit-link"
            >
              CheapShark
            </a>
          </span>
        </div>
      </div>
    </section>
  );
};

export default GameModalVerdict;
