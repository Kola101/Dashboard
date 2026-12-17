/*
 * The house picture, drawn in SVG from the current states.
 * The original kit uses a rendered photo of the real house; here an original
 * illustration stands in, but the idea is the same: windows glow when that room's
 * light is on, garage doors open, the car appears when it's home.
 */

const lit = (on) => (on ? "url(#windowLit)" : "#25262b");

function windowRect(x, y, w, h, on) {
  return `
    ${on ? `<rect x="${x - 18}" y="${y - 18}" width="${w + 36}" height="${h + 36}" fill="url(#glow)" />` : ""}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${lit(on)}" stroke="#0d0e10" stroke-width="3"/>
    <line x1="${x + w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y + h}" stroke="#0d0e10" stroke-width="2"/>
    <line x1="${x}" y1="${y + h / 2}" x2="${x + w}" y2="${y + h / 2}" stroke="#0d0e10" stroke-width="2"/>`;
}

function garageDoor(x, y, w, h, state, interiorLit) {
  // How far the door is raised: open = 85%, moving = 45%, closed = 0
  const raised = state === "open" ? 0.85 : ["opening", "closing"].includes(state) ? 0.45 : 0;
  const doorH = h * (1 - raised);
  const panels = [];
  for (let i = 1; i < 4; i++) {
    const py = y + (doorH / 4) * i;
    if (doorH > 8) panels.push(`<line x1="${x + 6}" y1="${py}" x2="${x + w - 6}" y2="${py}" stroke="#2a2b2f" stroke-width="2"/>`);
  }
  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${interiorLit ? "url(#garageLit)" : "#0f1012"}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${doorH}" fill="#3a3c42" style="transition: height .6s"/>
    ${panels.join("")}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#0d0e10" stroke-width="4"/>`;
}

function car(x, y) {
  return `
    <g transform="translate(${x} ${y})">
      <ellipse cx="80" cy="62" rx="88" ry="10" fill="#000" opacity=".45"/>
      <path d="M4 44 Q6 28 30 24 L52 8 Q60 2 80 2 L112 2 Q126 2 136 12 L150 26 Q164 30 164 44 L164 52 Q164 58 156 58 L10 58 Q4 58 4 52 Z" fill="#9a9ca3"/>
      <path d="M58 12 L76 8 L108 8 Q120 8 128 16 L138 26 L50 26 Z" fill="#1d1f24"/>
      <circle cx="40" cy="58" r="13" fill="#141518"/><circle cx="40" cy="58" r="6" fill="#55575d"/>
      <circle cx="128" cy="58" r="13" fill="#141518"/><circle cx="128" cy="58" r="6" fill="#55575d"/>
      <rect x="150" y="34" width="12" height="6" rx="2" fill="#ffe9c2"/>
    </g>`;
}

export function houseSVG(s) {
  const on = (id) => s[id]?.state === "on";
  const g1 = s["cover.garage_1"].state;
  const g2 = s["cover.garage_2"].state;
  const carHome = s["device_tracker.car"]?.state === "home";

  return `
  <svg viewBox="0 0 900 560" class="house-svg" role="img" aria-label="Illustration of the house showing which lights are on and whether the garage doors are open">
    <defs>
      <linearGradient id="windowLit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#FFE7B8"/><stop offset="1" stop-color="#F2B866"/>
      </linearGradient>
      <radialGradient id="glow">
        <stop offset="0" stop-color="#FFD59A" stop-opacity=".45"/><stop offset="1" stop-color="#FFD59A" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="garageLit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7a6a50"/><stop offset="1" stop-color="#2a2418"/>
      </linearGradient>
      <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3b3d44"/><stop offset="1" stop-color="#2b2d33"/>
      </linearGradient>
      <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4a4c54"/><stop offset="1" stop-color="#2f3137"/>
      </linearGradient>
      <radialGradient id="porch" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#FFD59A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD59A" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <!-- ground -->
    <ellipse cx="470" cy="470" rx="420" ry="62" fill="#0e0f11" opacity=".9"/>
    <!-- driveway -->
    <path d="M548 440 L812 440 L880 548 L470 548 Z" fill="#26272b"/>
    <!-- path to door -->
    <path d="M300 440 L350 440 L380 548 L250 548 Z" fill="#232428"/>

    <!-- garage wing -->
    <rect x="520" y="270" width="300" height="170" fill="url(#wall)"/>
    <path d="M505 278 L560 200 L835 200 L835 278 Z" fill="url(#roof)"/>
    ${garageDoor(548, 318, 116, 122, g1, on("light.garage"))}
    ${garageDoor(684, 318, 116, 122, g2, on("light.garage"))}

    <!-- main house -->
    <rect x="130" y="210" width="390" height="230" fill="url(#wall)"/>
    <path d="M110 222 L325 70 L540 222 Z" fill="url(#roof)"/>
    <rect x="420" y="96" width="22" height="58" fill="#2a2c31"/>

    <!-- upstairs windows -->
    ${windowRect(195, 236, 64, 58, on("light.upstairs_hall"))}
    ${windowRect(392, 236, 64, 58, on("light.bedroom"))}
    <!-- attic window -->
    <circle cx="325" cy="160" r="20" fill="${lit(on("light.office"))}" stroke="#0d0e10" stroke-width="3"/>

    <!-- downstairs windows -->
    ${windowRect(165, 330, 86, 72, on("light.living_room"))}
    ${windowRect(400, 330, 86, 72, on("light.kitchen"))}

    <!-- porch light + front door -->
    ${on("light.porch") ? `<circle cx="325" cy="350" r="90" fill="url(#porch)"/>` : ""}
    <path d="M296 440 L296 360 Q325 330 354 360 L354 440 Z" fill="#1a1b1f" stroke="#0d0e10" stroke-width="3"/>
    <circle cx="344" cy="402" r="3" fill="#c9a86a"/>
    <rect x="364" y="352" width="8" height="12" rx="2" fill="${on("light.porch") ? "#FFE7B8" : "#3a3b40"}"/>

    <!-- shrubs -->
    <ellipse cx="160" cy="440" rx="44" ry="16" fill="#1c2a1f"/>
    <ellipse cx="470" cy="440" rx="40" ry="14" fill="#1c2a1f"/>

    <!-- generator -->
    <rect x="836" y="392" width="40" height="48" rx="4" fill="#4b4d54"/>
    <line x1="842" y1="404" x2="870" y2="404" stroke="#2f3137" stroke-width="3"/>
    <line x1="842" y1="414" x2="870" y2="414" stroke="#2f3137" stroke-width="3"/>

    ${carHome ? car(560, 448) : ""}
  </svg>`;
}
