import type { MatchStatsData } from "@football-assistant/schemas";
import countries from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";

countries.registerLocale(enLocale);

// StatsBomb names that don't resolve cleanly to ISO via the dictionary.
const COUNTRY_CODE_OVERRIDES: Record<string, string> = {
  "south korea": "KR",
  "north korea": "KP",
  "ir iran": "IR",
  "iran": "IR",
  "usa": "US",
  "united states": "US",
};

/** Resolve a national-team name to an ISO 3166-1 alpha-2 code (uppercase), if known. */
export const getCountryCode = (teamName: string) => {
  const key = teamName.trim().toLowerCase();
  if (COUNTRY_CODE_OVERRIDES[key]) return COUNTRY_CODE_OVERRIDES[key];

  return countries.getAlpha2Code(teamName, "en");
};

export const getPositionAbbreviation = (position?: string) => {
  if (!position) return "";

  const lower = position.toLowerCase();

  if (lower.includes("goalkeeper")) return "GK";
  if (lower.includes("center back")) return "CB";
  if (lower.includes("left back")) return "LB";
  if (lower.includes("right back")) return "RB";
  if (lower.includes("defensive midfield")) return "DM";
  if (lower.includes("attacking midfield")) return "AM";
  if (lower.includes("center midfield")) return "CM";
  if (lower.includes("left midfield")) return "LM";
  if (lower.includes("right midfield")) return "RM";
  if (lower.includes("left wing")) return "LW";
  if (lower.includes("right wing")) return "RW";
  if (lower.includes("center forward")) return "CF";

  return position
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
};

/** Full readable position label (sentence case) for the secondary line. */
export const getPositionLabel = (position?: string) => {
  if (!position) return "";

  return position;
};

/** Two-letter monogram from a player's display name. */
export const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/** Single-letter crest mark from a team name. */
export const getCrestMark = (name: string) => name.trim().charAt(0).toUpperCase();

export const formatStatValue = (value: number, format: MatchStatsData["stats"][number]["format"]) => {
  if (format === "percent") return `${value}%`;
  if (format === "decimal") return value.toFixed(2);

  return String(value);
};
