/*
 * A pretend Home Assistant that runs in the browser.
 *
 * In the real kit, Home Assistant is "the brain": it holds every fact (entity states),
 * computes derived values (template sensors) and runs actions (services).
 * The apps only DISPLAY states and CALL services.
 *
 * GitHub Pages can't reach a Home Assistant in your house, so this file plays that role
 * with demo data. It has the same three jobs and the same shape of data:
 *   1. states       -> { entity_id: { state, attributes } }
 *   2. templates()  -> recomputes derived sensors, like HA template sensors
 *   3. callService  -> changes states after a short delay, like a real device
 *
 * To connect to a real Home Assistant later, replace this file with one that uses
 * home-assistant-js-websocket (createConnection + subscribeEntities + callService).
 * Nothing in views.js would need to change — that's the point of the split.
 */

const now = Date.now();
const minutesAgo = (m) => new Date(now - m * 60000).toISOString();

const states = {
  // --- House & weather ---
  "input_select.house_mode": { state: "Sleep", attributes: { options: ["Home", "Away", "Night", "Sleep"] } },
  "weather.home": {
    state: "clear-night",
    attributes: { temperature: 44, humidity: 66, condition_text: "Clear", friendly_name: "Home" },
  },
  "sun.sun": { state: "below_horizon", attributes: {} },

  // --- Doors ---
  "lock.front_door": { state: "locked", attributes: { friendly_name: "Front Door", battery: 78 } },
  "cover.garage_1": { state: "closed", attributes: { friendly_name: "Garage 1" } },
  "cover.garage_2": { state: "closed", attributes: { friendly_name: "Garage 2" } },

  // --- Climate ---
  "climate.thermostat": {
    state: "heat",
    attributes: { friendly_name: "Thermostat", current_temperature: 73, temperature: 67, current_humidity: 60, min_temp: 55, max_temp: 85 },
  },

  // --- Lights (area attribute = which room) ---
  "light.living_room": { state: "on", attributes: { friendly_name: "Living Room", area: "Living Room", brightness: 70 } },
  "light.kitchen": { state: "on", attributes: { friendly_name: "Kitchen", area: "Kitchen", brightness: 100 } },
  "light.porch": { state: "on", attributes: { friendly_name: "Porch", area: "Outside", brightness: 60 } },
  "light.garage": { state: "on", attributes: { friendly_name: "Garage", area: "Garage", brightness: 100 } },
  "light.bedroom": { state: "off", attributes: { friendly_name: "Bedroom", area: "Bedroom", brightness: 0 } },
  "light.office": { state: "on", attributes: { friendly_name: "Office", area: "Office", brightness: 40 } },
  "light.upstairs_hall": { state: "on", attributes: { friendly_name: "Upstairs Hall", area: "Upstairs", brightness: 30 } },

  // --- Network, car, generator ---
  "sensor.wifi_experience": { state: "96", attributes: { unit: "%", isp: "Fiber One" } },
  "sensor.car_battery": { state: "90", attributes: { unit: "%", charge_limit: 80, friendly_name: "Car" } },
  "binary_sensor.car_charging": { state: "off", attributes: {} },
  "device_tracker.car": { state: "home", attributes: {} },
  "sensor.generator_status": { state: "ready", attributes: { friendly_name: "Generator" } },

  // --- People ---
  "person.alex": { state: "home", attributes: { friendly_name: "Alex", since: minutesAgo(540), battery: 64, charging: false } },
  "person.sam": { state: "home", attributes: { friendly_name: "Sam", since: minutesAgo(300), battery: 18, charging: true } },
  "person.jordan": { state: "home", attributes: { friendly_name: "Jordan", since: minutesAgo(120), battery: 45, charging: false } },
  "person.riley": { state: "home", attributes: { friendly_name: "Riley", since: minutesAgo(800), battery: 88, charging: false } },
  "person.casey": { state: "Work", attributes: { friendly_name: "Casey", since: minutesAgo(95), battery: 71, charging: false } },

  // --- Energy (HA's recorder would hold this history) ---
  "sensor.power_now": { state: "1840", attributes: { unit: "W" } },
  "sensor.energy_today": {
    state: "23.4",
    attributes: {
      unit: "kWh",
      hourly: [0.6, 0.5, 0.5, 0.4, 0.4, 0.5, 0.9, 1.4, 1.2, 0.9, 0.8, 0.9, 1.0, 0.9, 0.8, 1.0, 1.3, 1.8, 2.1, 2.0, 1.7, 1.3, 1.0, 0.7],
    },
  },

  // --- Calendar & alerts ---
  "calendar.family": { state: "off", attributes: { message: "Team lunch", start_time: "In 3 days · All day" } },
  "sensor.house_alerts": {
    state: "1",
    attributes: { alerts: [{ kind: "warning", text: "Freeze tomorrow · low of 30°" }] },
  },

  // --- Timeline: HA keeps the last 7 days as a trigger-based template sensor attribute ---
  "sensor.timeline": {
    state: "6",
    attributes: {
      events: [
        { kind: "mode", text: "House mode changed to Sleep", at: minutesAgo(25) },
        { kind: "door", text: "Front Door locked", at: minutesAgo(41) },
        { kind: "garage", text: "Garage 2 closed", at: minutesAgo(70) },
        { kind: "people", text: "Jordan arrived home", at: minutesAgo(120) },
        { kind: "package", text: "Package delivered at front door", at: minutesAgo(380) },
        { kind: "climate", text: "Thermostat set to heat 67°", at: minutesAgo(600) },
      ],
    },
  },
};

/*
 * "Template sensors": values HA works out from other states.
 * The app never computes these itself — it just reads the result.
 * (The kit's rule: if two screens would need the same computed value, HA publishes it.)
 */
function templates() {
  const lightsOn = Object.keys(states).filter((id) => id.startsWith("light.") && states[id].state === "on");
  states["sensor.lights_on"] = { state: String(lightsOn.length), attributes: { entities: lightsOn } };

  const doors = ["lock.front_door", "cover.garage_1", "cover.garage_2"];
  const insecure = doors.filter((id) => !["locked", "closed"].includes(states[id].state));
  states["binary_sensor.all_secure"] = { state: insecure.length ? "off" : "on", attributes: { insecure } };
  states["sensor.house_summary"] = {
    state: insecure.length
      ? `${insecure.map((id) => states[id].attributes.friendly_name).join(" and ")} ${insecure.length > 1 ? "need" : "needs"} attention`
      : "Everything is locked and closed",
    attributes: {},
  };

  const people = Object.keys(states).filter((id) => id.startsWith("person."));
  const home = people.filter((id) => states[id].state === "home").length;
  states["sensor.people_summary"] = { state: `${home} home · ${people.length - home} away`, attributes: { home, away: people.length - home } };
}

// ---------------- The tiny "connection" API the app uses ----------------

const listeners = new Set();

function emit() {
  templates();
  listeners.forEach((fn) => fn(states));
}

function addTimeline(kind, text) {
  const ev = states["sensor.timeline"].attributes.events;
  ev.unshift({ kind, text, at: new Date().toISOString() });
  if (ev.length > 30) ev.pop();
}

/** Like subscribeEntities(): call fn now and on every change. Returns an unsubscribe function. */
export function subscribeEntities(fn) {
  listeners.add(fn);
  templates();
  fn(states);
  return () => listeners.delete(fn);
}

/** Like callService(domain, service, data). Devices take a moment, so we show a "moving" state first. */
export function callService(domain, service, data = {}) {
  const id = data.entity_id;
  const s = states[id];
  const name = s?.attributes.friendly_name ?? id;

  return new Promise((resolve) => {
    if (domain === "lock") {
      s.state = service === "lock" ? "locking" : "unlocking";
      emit();
      setTimeout(() => {
        s.state = service === "lock" ? "locked" : "unlocked";
        addTimeline("door", `${name} ${s.state}`);
        emit();
        resolve();
      }, 1400);
    } else if (domain === "cover") {
      s.state = service === "open_cover" ? "opening" : "closing";
      emit();
      setTimeout(() => {
        s.state = service === "open_cover" ? "open" : "closed";
        addTimeline("garage", `${name} ${s.state}`);
        emit();
        resolve();
      }, 2200);
    } else if (domain === "light") {
      const on = service === "turn_on" || (service === "toggle" && s.state === "off");
      s.state = on ? "on" : "off";
      s.attributes.brightness = on ? s.attributes.brightness || 80 : 0;
      emit();
      resolve();
    } else if (domain === "climate" && service === "set_temperature") {
      s.attributes.temperature = data.temperature;
      emit();
      resolve();
    } else if (domain === "climate" && service === "set_hvac_mode") {
      s.state = data.hvac_mode;
      addTimeline("climate", `Thermostat set to ${data.hvac_mode}`);
      emit();
      resolve();
    } else if (domain === "input_select") {
      s.state = data.option;
      addTimeline("mode", `House mode changed to ${data.option}`);
      emit();
      resolve();
    } else if (domain === "script" && service === "goodnight") {
      // A script in HA: lights off except bedroom, lock up, close garages, Sleep mode.
      Object.keys(states).filter((k) => k.startsWith("light.") && k !== "light.bedroom").forEach((k) => (states[k].state = "off"));
      states["lock.front_door"].state = "locked";
      states["cover.garage_1"].state = "closed";
      states["cover.garage_2"].state = "closed";
      states["input_select.house_mode"].state = "Sleep";
      addTimeline("mode", "Goodnight: lights off, doors secured, Sleep mode");
      emit();
      resolve();
    } else {
      resolve();
    }
  });
}
