/*
 * Formatting: turning raw states into words, colors and icons.
 * This is the ONLY kind of logic the app is allowed to own (the kit's rule:
 * "Formatting may differ per platform. Facts and rules may not.").
 * One function per meaning, so every screen colors the same thing the same way.
 */

const css = (name) => `var(--${name})`;

/** Door / lock / garage status -> label + color */
export function doorStatus(state) {
  switch (state) {
    case "locked": return { label: "Locked", color: css("ok") };
    case "closed": return { label: "Closed", color: css("ok") };
    case "locking": return { label: "Locking…", color: css("warn"), moving: true };
    case "unlocking": return { label: "Unlocking…", color: css("warn"), moving: true };
    case "opening": return { label: "Opening…", color: css("warn"), moving: true };
    case "closing": return { label: "Closing…", color: css("warn"), moving: true };
    case "unlocked": return { label: "Unlocked", color: css("danger") };
    case "open": return { label: "Open", color: css("danger") };
    default: return { label: "Offline", color: css("muted") };
  }
}

/** Battery: red at 20% or less, yellow at 50% or less, green above; always green while charging. */
export const batteryColor = (level, charging = false) =>
  charging ? "#01D780" : level <= 20 ? "#FF3A3A" : level <= 50 ? "#F2B33D" : "#01D780";

/** Wi-Fi experience: >= 80 green, >= 50 yellow, else red */
export const wifiColor = (pct) => (pct >= 80 ? css("ok") : pct >= 50 ? css("warn") : css("danger"));

/** Thermostat mode -> color + words */
export function hvac(state, setPoint) {
  if (state === "heat") return { color: css("heat"), text: `Heat to ${setPoint}°` };
  if (state === "cool") return { color: css("cool"), text: `Cool to ${setPoint}°` };
  return { color: css("warn"), text: "Off" };
}

/** Timeline kind -> color + icon (one function, so the timeline and alerts never drift) */
export function timelineKind(kind) {
  const map = {
    package: ["#F2C94C", "package-variant-closed"],
    door: [css("accent"), "lock"],
    garage: [css("warn"), "garage"],
    people: [css("ok"), "account"],
    car: ["#B48CF2", "car"],
    climate: ["#4FC7C0", "thermostat"],
    mode: ["#B4B5B6", "weather-night"],
    warning: [css("danger"), "alert"],
  };
  const [color, icon] = map[kind] ?? [css("muted"), "information-outline"];
  return { color, icon };
}

/** Weather condition -> Material Design Icon name */
export function weatherIcon(state) {
  return {
    "clear-night": "weather-night",
    sunny: "weather-sunny",
    cloudy: "weather-cloudy",
    partlycloudy: "weather-partly-cloudy",
    rainy: "weather-rainy",
    fog: "weather-fog",
    snowy: "weather-snowy",
  }[state] ?? "weather-cloudy";
}

/** "5 min ago", "2 h ago", "3 d ago" */
export function timeAgo(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} d ago`;
}

/** "Home · 9h" */
export function duration(iso) {
  const mins = Math.round((Date.now() - new Date(iso)) / 60000);
  return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h`;
}

export const today = () =>
  new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

/** Escape text before putting it in HTML */
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
