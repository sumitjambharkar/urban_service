// Pure helpers (safe for server AND client) that turn the "appearance" settings
// into CSS variables. Tailwind reads these variables, so changing a value in the
// admin restyles the whole site without touching code.

const HEX = /^#[0-9a-f]{6}$/i;
const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mix = (hex, target, t) => {
  const a = toRgb(hex);
  return toHex(a.map((v, i) => v + (target[i] - v) * t));
};

export const deriveAccent = (accent) => ({
  accent,
  accentDark: mix(accent, [0, 0, 0], 0.2),
  accentLight: mix(accent, [255, 255, 255], 0.4),
});
export const deriveDark = (dark) => ({
  dark,
  dark2: mix(dark, [255, 255, 255], 0.08),
  darkDeep: mix(dark, [0, 0, 0], 0.35),
});

export const PRESETS = [
  { name: "Gold & Navy", colors: { soft: "#faf8f3", accent: "#c9a24d", accentDark: "#a9812f", accentLight: "#e6cd8d", dark: "#0f1e35", dark2: "#16294a", darkDeep: "#0a1526" } },
  { name: "Emerald", colors: { soft: "#f3faf6", ...deriveAccent("#1f9d6b"), ...deriveDark("#0d2b22") } },
  { name: "Royal Blue", colors: { soft: "#f4f7fd", ...deriveAccent("#3b6fe0"), ...deriveDark("#101a3a") } },
  { name: "Rose", colors: { soft: "#fdf5f7", ...deriveAccent("#d6456b"), ...deriveDark("#2a1020") } },
  { name: "Slate & Amber", colors: { soft: "#f6f7f8", ...deriveAccent("#e08a1e"), ...deriveDark("#1f2933") } },
];

export const FONT_OPTIONS = {
  heading: [["playfair", "Playfair Display (elegant serif)"], ["montserrat", "Montserrat (modern sans)"], ["inter", "Inter (clean sans)"]],
  body: [["inter", "Inter"], ["montserrat", "Montserrat"]],
};
const FONT_VAR = { inter: "--f-inter", montserrat: "--f-montserrat", playfair: "--f-playfair" };

const RADIUS = { sharp: 0.2, normal: 1, round: 1.6 };
const SPACING = { compact: "40px", normal: "64px", spacious: "96px" };
const WIDTH = { narrow: "1080px", normal: "1180px", wide: "1360px" };
const SHADOWS = {
  soft: ["0 2px 10px rgba(15, 30, 53, 0.08)", "0 14px 34px rgba(15, 30, 53, 0.12)", "0 26px 60px rgba(15, 30, 53, 0.2)"],
  flat: ["none", "none", "0 10px 30px rgba(15, 30, 53, 0.12)"],
  lifted: ["0 6px 18px rgba(15, 30, 53, 0.14)", "0 22px 48px rgba(15, 30, 53, 0.2)", "0 34px 70px rgba(15, 30, 53, 0.28)"],
};

const channels = (hex, fallback) => toRgb(HEX.test(hex || "") ? hex : fallback).join(" ");

export function themeVars(a) {
  const c = a.colors || {};
  const d = {};
  const [s, m, l] = SHADOWS[a.shape?.cardStyle] || SHADOWS.soft;
  const r = RADIUS[a.shape?.radius] ?? 1;
  const f = (k, def) => FONT_VAR[a.fonts?.[k]] || def;
  Object.assign(d, {
    "--gold": channels(c.accent, "#c9a24d"),
    "--gold-dark": channels(c.accentDark, "#a9812f"),
    "--gold-light": channels(c.accentLight, "#e6cd8d"),
    "--navy": channels(c.dark, "#0f1e35"),
    "--navy-2": channels(c.dark2, "#16294a"),
    "--navy-deep": channels(c.darkDeep, "#0a1526"),
    "--cream": channels(c.soft, "#faf8f3"),
    "--shadow-s": s,
    "--shadow-m": m,
    "--shadow-l": l,
    "--r": String(r),
    "--section-y": SPACING[a.layout?.spacing] || SPACING.normal,
    "--container": WIDTH[a.layout?.width] || WIDTH.normal,
    "--svc-cols": String([2, 3, 4].includes(Number(a.layout?.servicesColumns)) ? Number(a.layout.servicesColumns) : 4),
    "--ff-heading": `var(${f("heading", "--f-playfair")})`,
    "--ff-body": `var(${f("body", "--f-inter")})`,
  });
  return d;
}

// <style> text for the whole site. Applied on body so next/font variables resolve.
export const themeCss = (a) =>
  `body{${Object.entries(themeVars(a)).map(([k, v]) => `${k}:${v}`).join(";")}}`;
