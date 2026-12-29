import { currentRegion } from "./region.ts";

export const formatPrice = (game: {
  isFree: boolean;
  price: number | null;
}) =>
  game.isFree
    ? "Free"
    : game.price === null
    ? "N/A"
    : formatCents(game.price);

const currencyFormat = (currency: string) => {
  const exact = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  });
  const whole = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });

  // ₹944, not ₹944.00; dollars keep their usual cents
  return (hundredths: number) =>
    (currency !== "USD" && hundredths % 100 === 0
      ? whole
      : exact
    ).format(hundredths / 100);
};

/** a Steam price, in the visitor's currency */
export const formatCents = currencyFormat(currentRegion.currency);

/** a price that only exists in US dollars, marked as such elsewhere */
export const formatUsd = (cents: number) =>
  `${currentRegion.code === "US" ? "" : "US"}$${(cents / 100).toFixed(2)}`;

export const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        dateStyle: "medium",
        timeZone: "UTC",
      })
    : "N/A";

/** "Ends in 5d", "Ends in 3h"; empty when there is no end or it passed */
export const formatSaleEnd = (
  iso: string | null,
  now = Date.now()
) => {
  const hours = iso
    ? Math.floor((Date.parse(iso) - now) / 3_600_000)
    : -1;

  if (hours < 0) return "";
  if (hours < 1) return "Ends within the hour";

  return hours < 48
    ? `Ends in ${hours}h`
    : `Ends in ${Math.floor(hours / 24)}d`;
};
