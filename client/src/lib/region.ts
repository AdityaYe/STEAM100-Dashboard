export interface Region {
  code: string;
  name: string;
  currency: string;
  /** size of "about one dollar" for the price filter */
  unit: number;
  zones: string[];
}

const region = (
  code: string,
  name: string,
  currency: string,
  unit: number,
  zones: string
): Region => ({
  code,
  name,
  currency,
  unit,
  zones: zones.split(" "),
});

// Keep the codes in step with server/src/utils/country.ts. Steam charges
// regional dollars in some countries, which are not US prices.
export const REGIONS: Region[] = [
  region("US", "United States", "USD", 1, "America/"),
  region("AR", "Argentina", "USD", 1, "America/Argentina America/Buenos_Aires"),
  region("AU", "Australia", "AUD", 1, "Australia/"),
  region("BD", "Bangladesh", "USD", 1, "Asia/Dhaka"),
  region("BR", "Brazil", "BRL", 5, "America/Sao_Paulo America/Bahia America/Fortaleza America/Recife America/Manaus America/Belem America/Cuiaba"),
  region("CA", "Canada", "CAD", 1, "America/Toronto America/Vancouver America/Edmonton America/Winnipeg America/Halifax America/Regina America/St_Johns"),
  region("CN", "China", "CNY", 5, "Asia/Shanghai Asia/Urumqi"),
  region("DE", "Eurozone", "EUR", 1, "Europe/"),
  region("HK", "Hong Kong", "HKD", 5, "Asia/Hong_Kong"),
  region("IN", "India", "INR", 50, "Asia/Kolkata Asia/Calcutta"),
  region("ID", "Indonesia", "IDR", 10_000, "Asia/Jakarta Asia/Makassar Asia/Jayapura Asia/Pontianak"),
  region("JP", "Japan", "JPY", 100, "Asia/Tokyo"),
  region("MY", "Malaysia", "MYR", 5, "Asia/Kuala_Lumpur Asia/Kuching"),
  region("MX", "Mexico", "MXN", 20, "America/Mexico_City America/Monterrey America/Tijuana America/Cancun America/Merida"),
  region("NZ", "New Zealand", "NZD", 1, "Pacific/Auckland"),
  region("NO", "Norway", "NOK", 10, "Europe/Oslo"),
  region("PK", "Pakistan", "USD", 1, "Asia/Karachi"),
  region("PH", "Philippines", "PHP", 50, "Asia/Manila"),
  region("PL", "Poland", "PLN", 5, "Europe/Warsaw"),
  region("SG", "Singapore", "SGD", 1, "Asia/Singapore"),
  region("ZA", "South Africa", "ZAR", 10, "Africa/Johannesburg"),
  region("KR", "South Korea", "KRW", 1_000, "Asia/Seoul"),
  region("CH", "Switzerland", "CHF", 1, "Europe/Zurich"),
  region("TW", "Taiwan", "TWD", 20, "Asia/Taipei"),
  region("TH", "Thailand", "THB", 20, "Asia/Bangkok"),
  region("TR", "Turkey", "USD", 1, "Europe/Istanbul Asia/Istanbul"),
  region("UA", "Ukraine", "UAH", 20, "Europe/Kyiv Europe/Kiev"),
  region("AE", "United Arab Emirates", "AED", 5, "Asia/Dubai"),
  region("GB", "United Kingdom", "GBP", 1, "Europe/London"),
  region("VN", "Vietnam", "VND", 20_000, "Asia/Ho_Chi_Minh Asia/Saigon"),
];

const DEFAULT = REGIONS[0];
const STORAGE_KEY = "country";

/**
 * The time zone tells more than the language: many people outside the US
 * use an English (US) browser. The longest match wins, so Europe/Oslo
 * beats Europe/.
 */
export const regionForTimeZone = (timeZone: string): Region =>
  REGIONS.flatMap((item) =>
    item.zones.map((zone) => ({ item, zone }))
  )
    .filter(({ zone }) => timeZone.startsWith(zone))
    .sort((a, b) => b.zone.length - a.zone.length)[0]?.item ??
  DEFAULT;

const readSaved = () =>
  typeof localStorage === "undefined"
    ? null
    : localStorage.getItem(STORAGE_KEY);

const saved = readSaved();

/** where the visitor buys; fixed until the page reloads */
export const currentRegion: Region =
  REGIONS.find((item) => item.code === saved) ??
  regionForTimeZone(
    Intl.DateTimeFormat().resolvedOptions().timeZone
  );

/** reloads, because every price on the page changes */
export const changeRegion = (code: string) => {
  localStorage.setItem(STORAGE_KEY, code);
  window.location.reload();
};
