/*
 * The app: connect -> keep the latest states -> draw the current screen -> turn taps into service calls.
 * This is the same loop the kit's Expo app runs (createConnection + subscribeEntities feeding a store).
 */
import { subscribeEntities, callService } from "./fake-home-assistant.js";
import { views, header, menu, faces } from "./views.js";
import { doorStatus } from "./format.js";

let states = {};
const $ = (sel) => document.querySelector(sel);
const page = () => (location.hash.slice(1) in views ? location.hash.slice(1) : "home");

function render() {
  $("#header").innerHTML = header(states);
  $("#menu").innerHTML = menu(states, page());
  $("#faces").innerHTML = faces(states);
  $("#main").innerHTML = views[page()](states);
}

/* ---- Confirm sheet: locks and garage doors are never changed on one tap ---- */
function confirmAction(title, detail, verb, danger) {
  return new Promise((resolve) => {
    const sheet = $("#sheet");
    sheet.querySelector(".sheet-title").textContent = title;
    sheet.querySelector(".sheet-detail").textContent = detail;
    const go = sheet.querySelector("[data-sheet=go]");
    go.textContent = verb;
    go.classList.toggle("is-danger", danger);
    sheet.showModal();
    sheet.onclose = () => resolve(sheet.returnValue === "go");
  });
}

/* ---- Every button carries data-action="kind:target"; this is the only place actions happen ---- */
async function handle(action) {
  const [kind, target] = action.split(/:(.*)/s);

  if (kind === "go") return (location.hash = target);

  if (kind === "toggle") {
    const e = states[target];
    const isLock = target.startsWith("lock.");
    const secure = ["locked", "closed"].includes(e.state);
    if (doorStatus(e.state).moving) return;
    const verb = isLock ? (secure ? "Unlock" : "Lock") : secure ? "Open" : "Close";
    const ok = await confirmAction(`${verb} ${e.attributes.friendly_name}?`, `It is ${doorStatus(e.state).label.toLowerCase()} now.`, verb, secure);
    if (!ok) return;
    if (isLock) return callService("lock", secure ? "unlock" : "lock", { entity_id: target });
    return callService("cover", secure ? "open_cover" : "close_cover", { entity_id: target });
  }

  if (kind === "light") return callService("light", "toggle", { entity_id: target });

  if (kind === "temp") {
    const a = states["climate.thermostat"].attributes;
    const t = Math.min(a.max_temp, Math.max(a.min_temp, a.temperature + Number(target)));
    return callService("climate", "set_temperature", { entity_id: "climate.thermostat", temperature: t });
  }

  if (kind === "hvac") return callService("climate", "set_hvac_mode", { entity_id: "climate.thermostat", hvac_mode: target });

  if (kind === "cycle-mode") {
    const m = states["input_select.house_mode"];
    const opts = m.attributes.options;
    return callService("input_select", "select_option", { entity_id: "input_select.house_mode", option: opts[(opts.indexOf(m.state) + 1) % opts.length] });
  }

  if (kind === "goodnight") {
    const n = Number(states["sensor.lights_on"].state);
    const ok = await confirmAction("Goodnight?", `Turns off ${n} lights (bedroom stays as is), locks the front door, closes both garages and sets Sleep mode.`, "Goodnight", false);
    if (ok) callService("script", "goodnight", {});
  }
}

document.addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-action]");
  if (btn && !btn.disabled) handle(btn.dataset.action);
});
window.addEventListener("hashchange", render);

/* Stars: a fixed seeded scatter, so the sky looks the same on every load (only after sunset) */
function drawStars() {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sky = $(".sky");
  for (let i = 0; i < 90; i++) {
    const y = rand() * 60;
    const star = document.createElement("span");
    star.className = "star";
    const size = 1 + rand() * 0.8;
    Object.assign(star.style, {
      left: `${rand() * 100}%`, top: `${y}%`, width: `${size}px`, height: `${size}px`,
      opacity: (0.18 + rand() * 0.6) * (1 - y / 80),
    });
    sky.appendChild(star);
  }
}

let starsDrawn = false;
subscribeEntities((s) => {
  if (!starsDrawn && s["sun.sun"].state === "below_horizon") { drawStars(); starsDrawn = true; }
  states = s;
  render();
});
