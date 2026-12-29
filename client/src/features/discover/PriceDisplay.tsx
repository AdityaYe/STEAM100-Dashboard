import {
  formatCents,
  formatPrice,
  formatSaleEnd,
} from "../../lib/format";
import type { StoreFacts } from "../../types/api";

interface Props {
  game: Pick<
    StoreFacts,
    "isFree" | "price" | "originalPrice" | "discount" | "saleEnds"
  >;
  now?: number;
  showSaleEnd?: boolean;
  compact?: boolean;
  className?: string;
}

const PriceDisplay = ({
  game,
  now,
  showSaleEnd = false,
  compact = false,
  className = "",
}: Props) => {
  const hasDiscount = game.discount > 0;
  const showOldPrice =
    hasDiscount && game.originalPrice !== null;
  const saleEndText = showSaleEnd
    ? formatSaleEnd(game.saleEnds, now)
    : "";

  return (
    <div
      className={`discover-price-block${
        compact ? " discover-price-block--compact" : ""
      }${className ? ` ${className}` : ""}`}
    >
      <div className="discover-price-group">
        {hasDiscount && (
          <span className="discover-discount">
            -{game.discount}%
          </span>
        )}
        <div className="discover-price-values">
          {showOldPrice && (
            <s className="discover-old-price">
              {formatCents(game.originalPrice!)}
            </s>
          )}
          <span className="discover-current-price">
            {formatPrice(game)}
          </span>
        </div>
      </div>
      {saleEndText && (
        <span className="discover-sale-end">
          {saleEndText}
        </span>
      )}
    </div>
  );
};

export default PriceDisplay;
