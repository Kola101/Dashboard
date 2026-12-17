/*
 * Views: one function per screen. Each takes the current states and returns HTML.
 * Views never change states themselves — buttons carry data-action attributes,
 * and app.js turns those into service calls.
 */
import { doorStatus, batteryColor, wifiColor, hvac, timelineKind, weatherIcon, timeAgo, duration, today, esc } from "./format.js";
import { houseSVG } from "./house.js";

const icon = (name, extra = "") => `<i class="mdi mdi-${name} ${extra}" aria-hidden="true"></i>`;
const DOORS = ["lock.front_door", "cover.garage_1", "cover.garage_2"];
const people = (s) => Object.keys(s).filter((id) => id.startsWith("person."));
const lights = (s) => Object.keys(s).filter((id) => id.startsWith("light."));

/* ---------------- Left column: header + menu ---------------- */

export function header(s) {
  const w = s["weather.home"].attributes;
  return `
    <div class="brand">
      <span class="brand-name">MY HOME</span>
      <button class="mode" data-action="cycle-mode">${icon("weather-night")} ${esc(s["input_select.house_mode"].state)} mode</button>
    </div>
    <div class="weather">
      ${icon(weatherIcon(s["weather.home"].state), "weather-icon")}
      <span class="weather-temp">${w.temperature}°</span>
      <span class="weather-sub">${esc(w.condition_text)} · ${w.humidity}% humidity<br>${today()}</span>
    </div>`;
}

export function menuItems(s) {
  const t = s["climate.thermostat"];
  const secure = s["binary_sensor.all_secure"].state === "on";
  return [
    { id: "home", icon: "home-variant", title: "Home", sub: `${s["input_select.house_mode"].state} mode · ${secure ? "all secure" : "needs attention"}` },
    { id: "timeline", icon: "bell-outline", title: "Timeline", sub: "The last 7 days" },
    { id: "doors", icon: "lock-outline", title: "Doors", sub: secure ? "Locked · garages closed" : s["sensor.house_summary"].state },
    { id: "climate", icon: "thermometer", title: "Climate", sub: `${t.attributes.current_temperature}° inside · ${hvac(t.state, t.attributes.temperature).text}` },
    { id: "lights", icon: "lightbulb-outline", title: "Lights", sub: `${s["sensor.lights_on"].state} lights on` },
    { id: "energy", icon: "lightning-bolt-outline", title: "Energy", sub: `${s["sensor.energy_today"].state} kWh today` },
    { id: "family", icon: "map-marker-outline", title: "Family", sub: s["sensor.people_summary"].state },
  ];
}

export function menu(s, current) {
  return menuItems(s)
    .map(
      (m) => `
      <a href="#${m.id}" class="menu-row ${m.id === current ? "is-current" : ""}" ${m.id === current ? 'aria-current="page"' : ""}>
        ${icon(m.icon, "menu-icon")}
        <span><span class="row-title">${m.title}</span><span class="row-sub">${esc(m.sub)}</span></span>
      </a>`
    )
    .join("");
}

export function faces(s) {
  const ids = people(s);
  return `
    <div class="faces">
      ${ids
        .map((id) => {
          const p = s[id];
          const home = p.state === "home";
          return `<span class="face ${home ? "" : "is-away"}" style="--ring:${home ? "var(--ok)" : "#fff"}" title="${esc(p.attributes.friendly_name)}">${esc(p.attributes.friendly_name[0])}</span>`;
        })
        .join("")}
      <span class="faces-sub">${esc(s["sensor.people_summary"].state)}</span>
    </div>`;
}

/* ---------------- Home ---------------- */

function houseLabel(x, y, line, value, name, color) {
  // x, y in % of the house box; line = hairline length in px pointing down at the thing
  return `
    <div class="house-label" style="left:${x}%; top:${y}%">
      <span class="hl-value" style="color:${color}">${value}</span>
      <span class="hl-name">${name}</span>
      <span class="hl-line" style="height:${line}px"></span>
    </div>`;
}

function quickButton(action, iconName, label, color = "var(--text)", extra = "") {
  return `<button class="quick" data-action="${action}" ${extra} style="--c:${color}">${icon(iconName)}<span>${label}</span></button>`;
}

export function home(s) {
  const t = s["climate.thermostat"];
  const h = hvac(t.state, t.attributes.temperature);
  const wifi = Number(s["sensor.wifi_experience"].state);
  const carPct = Number(s["sensor.car_battery"].state);
  const charging = s["binary_sensor.car_charging"].state === "on";
  const lightsOn = Number(s["sensor.lights_on"].state);
  const alerts = s["sensor.house_alerts"].attributes.alerts;
  const cal = s["calendar.family"].attributes;
  const d = (id) => doorStatus(s[id].state);

  return `
    <header class="page-head">
      <h1>Home</h1>
      <p class="muted">${esc(s["sensor.house_summary"].state)}</p>
    </header>

    <div class="house">
      ${houseSVG(s)}
      ${houseLabel(14, 14, 95, `${icon("wifi")} ${wifi}%`, "Wi-Fi experience", wifiColor(wifi))}
      ${houseLabel(54, 4, 70, `${t.attributes.current_temperature}° · <span style="color:${h.color}">${h.text.toUpperCase()}</span>`, `Inside · ${t.attributes.current_humidity}% humidity`, "var(--text)")}
      ${houseLabel(31, 44, 70, d("lock.front_door").label.toUpperCase(), "Front door", d("lock.front_door").color)}
      ${houseLabel(61, 40, 50, d("cover.garage_1").label.toUpperCase(), "Garage 1", d("cover.garage_1").color)}
      ${houseLabel(76, 40, 50, d("cover.garage_2").label.toUpperCase(), "Garage 2", d("cover.garage_2").color)}
      ${s["device_tracker.car"].state === "home" ? houseLabel(64, 72, 30, `<span class="batt" style="--b:${batteryColor(carPct, charging)}; --lvl:${carPct}%"></span> ${carPct}% · AT HOME`, "Car", "var(--text)") : ""}
      ${houseLabel(88, 58, 40, s["sensor.generator_status"].state.toUpperCase(), "Generator", "var(--ok)")}
    </div>

    <div class="quick-row">
      ${quickButton("toggle:lock.front_door", s["lock.front_door"].state === "locked" ? "lock" : "lock-open-variant", "Front Door", d("lock.front_door").color)}
      ${quickButton("toggle:cover.garage_1", s["cover.garage_1"].state === "closed" ? "garage" : "garage-open", "Garage 1", d("cover.garage_1").color)}
      ${quickButton("toggle:cover.garage_2", s["cover.garage_2"].state === "closed" ? "garage" : "garage-open", "Garage 2", d("cover.garage_2").color)}
      ${quickButton("go:lights", "lightbulb-on-outline", `${lightsOn} Lights`, lightsOn ? "var(--light-on)" : "var(--text)")}
      ${quickButton("goodnight", "weather-night", "Goodnight")}
    </div>

    <div class="pill-row">
      <a class="pill" href="#timeline">${icon("calendar-blank-outline")} <span>${esc(cal.message)} <span class="muted">· ${esc(cal.start_time)}</span></span> ${icon("chevron-right", "muted")}</a>
      ${alerts.length ? `<a class="pill pill-alert" href="#timeline">${icon("snowflake-alert")} <span>${esc(alerts[0].text)}</span> ${icon("chevron-right")}</a>` : ""}
    </div>`;
}

/* ---------------- Doors ---------------- */

export function doors(s) {
  const rows = DOORS.map((id) => {
    const e = s[id];
    const st = doorStatus(e.state);
    const isLock = id.startsWith("lock.");
    const secure = ["locked", "closed"].includes(e.state);
    const verb = isLock ? (secure ? "Unlock" : "Lock") : secure ? "Open" : "Close";
    return `
      <div class="row">
        ${icon(isLock ? (secure ? "lock" : "lock-open-variant") : secure ? "garage" : "garage-open", "row-icon")}
        <span class="row-main"><span class="row-title">${esc(e.attributes.friendly_name)}</span>
          <span class="row-sub" style="color:${st.color}">${st.label}${isLock ? ` <span class="muted">· battery ${e.attributes.battery}%</span>` : ""}</span></span>
        <button class="btn" data-action="toggle:${id}" ${st.moving ? "disabled" : ""}>${verb}</button>
      </div>`;
  }).join("");
  return `
    <header class="page-head"><h1>Doors</h1><p class="muted">${esc(s["sensor.house_summary"].state)}</p></header>
    <section><h2>Locks and garage doors</h2>${rows}</section>
    <p class="note">${icon("information-outline")} Every lock and garage action asks you to confirm first — a rule from the original kit.</p>`;
}

/* ---------------- Climate ---------------- */

export function climate(s) {
  const t = s["climate.thermostat"];
  const a = t.attributes;
  const h = hvac(t.state, a.temperature);
  const modes = ["heat", "cool", "off"].map(
    (m) => `<button class="seg ${t.state === m ? "is-on" : ""}" data-action="hvac:${m}">${m[0].toUpperCase() + m.slice(1)}</button>`
  ).join("");
  return `
    <header class="page-head"><h1>Climate</h1><p class="muted">${a.current_temperature}° inside · ${a.current_humidity}% humidity</p></header>
    <div class="setpoint">
      <button class="round" data-action="temp:-1" aria-label="Lower set point">${icon("minus")}</button>
      <div class="setpoint-mid">
        <span class="hero" style="color:${t.state === "off" ? "var(--muted)" : "var(--text)"}">${a.temperature}°</span>
        <span class="caps-label" style="color:${h.color}">${h.text}</span>
      </div>
      <button class="round" data-action="temp:1" aria-label="Raise set point">${icon("plus")}</button>
    </div>
    <div class="segmented">${modes}</div>`;
}

/* ---------------- Lights ---------------- */

export function lightsView(s) {
  const rows = lights(s).map((id) => {
    const l = s[id];
    const on = l.state === "on";
    return `
      <div class="row ${on ? "is-lit" : ""}" style="--lvl:${l.attributes.brightness}%">
        ${icon(on ? "lightbulb-on" : "lightbulb-outline", "row-icon")}
        <span class="row-main"><span class="row-title">${esc(l.attributes.friendly_name)}</span>
          <span class="row-sub">${on ? `On · ${l.attributes.brightness}%` : "Off"}</span></span>
        <button class="switch ${on ? "is-on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(l.attributes.friendly_name)}" data-action="light:${id}"><span></span></button>
      </div>`;
  }).join("");
  return `
    <header class="page-head"><h1>Lights</h1><p class="muted">${s["sensor.lights_on"].state} of ${lights(s).length} on</p></header>
    <section>${rows}</section>`;
}

/* ---------------- Energy ---------------- */

export function energy(s) {
  const hourly = s["sensor.energy_today"].attributes.hourly;
  const max = Math.max(...hourly);
  const W = 720, H = 220, bw = W / hourly.length;
  const bars = hourly.map((v, i) => {
    const bh = (v / max) * (H - 30);
    return `<rect x="${i * bw + 3}" y="${H - 20 - bh}" width="${bw - 6}" height="${bh}" rx="3" fill="var(--series-1)"><title>${i}:00 · ${v} kWh</title></rect>`;
  }).join("");
  const ticks = [0, 6, 12, 18, 23].map((i) => `<text x="${i * bw + bw / 2}" y="${H - 2}" text-anchor="middle" class="axis">${i}:00</text>`).join("");
  return `
    <header class="page-head"><h1>Energy</h1><p class="muted">Power and use today</p></header>
    <div class="stats">
      <div><span class="stat-label">Using now</span><span class="stat-value">${(Number(s["sensor.power_now"].state) / 1000).toFixed(2)}<small> kW</small></span></div>
      <div><span class="stat-label">Today</span><span class="stat-value">${s["sensor.energy_today"].state}<small> kWh</small></span></div>
    </div>
    <section><h2>By hour</h2>
      <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Energy used each hour today">
        <line x1="0" y1="${H - 20}" x2="${W}" y2="${H - 20}" stroke="var(--hair)"/>
        ${bars}${ticks}
      </svg>
    </section>`;
}

/* ---------------- Family ---------------- */

export function family(s) {
  const rows = people(s).map((id) => {
    const p = s[id];
    const a = p.attributes;
    const home = p.state === "home";
    return `
      <div class="row">
        <span class="face face-lg ${home ? "" : "is-away"}" style="--ring:${home ? "var(--ok)" : "#fff"}">${esc(a.friendly_name[0])}</span>
        <span class="row-main"><span class="row-title">${esc(a.friendly_name)}</span>
          <span class="row-sub"><span style="color:${home ? "var(--ok)" : "var(--text)"}">${home ? "Home" : esc(p.state)}</span> · ${duration(a.since)}</span></span>
        <span class="batt-text"><span class="batt" style="--b:${batteryColor(a.battery, a.charging)}; --lvl:${a.battery}%"></span> ${a.battery}%${a.charging ? " " + icon("lightning-bolt") : ""}</span>
      </div>`;
  }).join("");
  return `
    <header class="page-head"><h1>Family</h1><p class="muted">${esc(s["sensor.people_summary"].state)}</p></header>
    <section>${rows}</section>`;
}

/* ---------------- Timeline ---------------- */

export function timeline(s) {
  const alerts = s["sensor.house_alerts"].attributes.alerts.map((a) => ({ kind: a.kind, text: a.text, at: null }));
  const items = [...alerts, ...s["sensor.timeline"].attributes.events].map((e) => {
    const k = timelineKind(e.kind);
    return `
      <li class="tl-item">
        <span class="tl-dot" style="background:${k.color}">${icon(k.icon)}</span>
        <span class="row-main"><span class="row-title">${esc(e.text)}</span><span class="row-sub">${e.at ? timeAgo(e.at) : "Active alert"}</span></span>
      </li>`;
  }).join("");
  return `
    <header class="page-head"><h1>Timeline</h1><p class="muted">The last 7 days</p></header>
    <ul class="timeline">${items}</ul>`;
}

export const views = { home, doors, climate, lights: lightsView, energy, family, timeline };
