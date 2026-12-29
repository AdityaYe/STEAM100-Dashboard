import { Request } from "express";

export const DEFAULT_COUNTRY = "US";

// Keep in step with client/src/lib/region.ts. The fixed list also stops
// made-up codes from filling the cache.
const COUNTRIES = new Set(
  (
    "US IN GB DE CA AU NZ BR JP KR PL MX ID PH TH MY SG TR UA " +
    "ZA CH NO TW HK CN AR PK BD VN AE"
  ).split(" ")
);

/** the visitor's country, for local prices */
export const getCountry = (req: Request): string => {
  const { cc } = req.query;

  return typeof cc === "string" && COUNTRIES.has(cc)
    ? cc
    : DEFAULT_COUNTRY;
};
