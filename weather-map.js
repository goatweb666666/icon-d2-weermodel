
const WeatherMap = {
  map: null,
  layer: null,
  data: [],
  hour: 0,
  timer: null,
  variable: "precipitation",

  variables: {
    precipitation: {
      label: "Neerslag",
      unit: "mm",
      colors: [
        [0.01, "#b8e6ff"],
        [0.5, "#318be8"],
        [2, "#20bd70"],
        [5, "#e5dc28"],
        [10, "#f18b24"],
        [20, "#e52b36"]
      ]
    },
    cape: {
      label: "CAPE",
      unit: "J/kg",
      colors: [
        [1, "#b8e8ff"],
        [100, "#36c875"],
        [500, "#e5dc28"],
        [1000, "#f18b24"],
        [2000, "#df3030"],
        [3000, "#b52bd8"]
      ]
    },
    temperature_2m: {
      label: "Temperatuur",
      unit: "°C",
      colors: [
        [-20, "#5425a8"],
        [-5, "#278ce0"],
        [0, "#35c6cf"],
        [10, "#45b85c"],
        [20, "#f1d52b"],
        [25, "#ed8526"],
        [30, "#df3030"]
      ]
    },
    wind_speed_10m: {
      label: "Windsnelheid",
      unit: "km/u",
      colors: [
        [1, "#c8edff"],
        [10, "#3d9ee5"],
        [20, "#38b875"],
        [35, "#e4d32a"],
        [50, "#ef8126"],
        [70, "#d92e38"]
      ]
    },
    wind_gusts_10m: {
      label: "Windstoten",
      unit: "km/u",
      colors: [
        [1, "#c8edff"],
        [20, "#3d9ee5"],
        [40, "#38b875"],
        [60, "#e4d32a"],
        [80, "#ef8126"],
        [100, "#d92e38"]
      ]
    },
    snowfall: {
      label: "Sneeuwval",
      unit: "cm",
      colors: [
        [0.01, "#d9f4ff"],
        [0.5, "#83d7f5"],
        [1, "#398ee8"],
        [3, "#7652d6"],
        [5, "#bd4ed2"]
      ]
    },
    cloud_cover: {
      label: "Bewolking",
      unit: "%",
      colors: [
        [1, "#fff5b0"],
        [20, "#c7d7e5"],
        [40, "#91a9c2"],
        [60, "#617b9d"],
        [80, "#394d70"],
        [95, "#202b45"]
      ]
    }
  },

  async init() {
    const container = document.getElementById("weatherMap");

    if (!container || this.map) return;

    this.map = L.map("weatherMap").setView([52.3, 6.0], 6);

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18
      }
    ).addTo(this.map);

    this.layer = L.layerGroup().addTo(this.map);

    this.createControls();
    await this.loadData();
  },

  createControls() {
    const map = document.getElementById("weatherMap");
    const parent = map.parentElement;

    const controls = document.createElement("div");
    controls.style.cssText =
      "display:flex;gap:10px;flex-wrap:wrap;margin:12px 0;align-items:center;";

    const select = document.createElement("select");
    select.id = "weatherVariable";
    select.style.cssText =
      "padding:10px;border-radius:8px;font-size:15px;";

    Object.entries(this.variables).forEach(([key, item]) => {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = item.label;
      select.appendChild(option);
    });

    select.addEventListener("change", () => {
      this.variable = select.value;
      this.update();
    });

    const status = document.createElement("span");
    status.id = "weatherStatus";
    status.style.cssText = "font-size:13px;color:#777;";

    controls.appendChild(select);
    controls.appendChild(status);

    parent.insertBefore(controls, map);

    const legend = document.createElement("div");
    legend.id = "weatherLegend";
    legend.style.cssText =
      "display:flex;gap:9px;flex-wrap:wrap;margin:12px 0;font-size:12px;";

    map.insertAdjacentElement("afterend", legend);
  },

  async loadData() {
    const status = document.getElementById("weatherStatus");

    if (status) status.textContent = "Weermodelgegevens ophalen...";

    try {
      const locations = [];

      // 8 x 10 = 80 geografische voorspellingspunten
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 10; col++) {
          const lat = 49.0 + row * 0.85;
          const lon = 2.5 + col * 0.85;

          locations.push({
            lat: Number(lat.toFixed(2)),
            lon: Number(lon.toFixed(2))
          });
        }
      }

      const latitudes = locations.map(p => p.lat).join(",");
      const longitudes = locations.map(p => p.lon).join(",");

      const variables = [
        "precipitation",
        "cape",
        "temperature_2m",
        "wind_speed_10m",
        "wind_gusts_10m",
        "snowfall",
        "cloud_cover"
      ].join(",");

      const url = new URL("https://api.open-meteo.com/v1/dwd-icon");

      url.search = new URLSearchParams({
        latitude: latitudes,
        longitude: longitudes,
        hourly: variables,
        forecast_hours: "48",
        timezone: "Europe/Amsterdam"
      });

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Weerdata ophalen mislukt: " + response.status);
      }

      const result = await response.json();

      this.data = Array.isArray(result) ? result : [result];

      if (!this.data.length || !this.data[0].hourly) {
        throw new Error("Geen bruikbare modelgegevens ontvangen.");
      }

      if (status) {
        status.textContent =
          "DWD ICON-data geladen · " +
          this.data.length + " locaties";
      }

      this.hour = 0;
      this.update();

    } catch (error) {
      console.error(error);

      if (status) {
        status.textContent = "Fout bij ophalen: " + error.message;
      }
    }
  },

  getColor(value) {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return null;
    }

    const settings = this.variables[this.variable];
    let color = null;

    for (const [threshold, shade] of settings.colors) {
      if (value >= threshold) color = shade;
    }

    return color;
  },

  update() {
    if (!this.map || !this.layer || !this.data.length) return;

    this.layer.clearLayers();

    const settings = this.variables[this.variable];

    this.data.forEach(point => {
      const hourly = point.hourly;
      if (!hourly) return;

      const values = hourly[this.variable];
      if (!values) return;

      const value = values[this.hour];

      if (value === null || value === undefined) return;

      if (this.variable === "precipitation" && value < 0.05) return;
      if (this.variable === "snowfall" && value < 0.05) return;
      if (this.variable === "cape" && value < 1) return;

      const color = this.getColor(value);
      if (!color) return;

      L.circle(
        [point.latitude, point.longitude],
        {
          radius: 26000,
          color: color,
          weight: 0,
          fillColor: color,
          fillOpacity: 0.62
        }
      ).bindPopup(
        settings.label + ": " +
        value.toFixed(1) + " " + settings.unit
      ).addTo(this.layer);
    });

    const time = this.data[0].hourly.time[this.hour];

    const hourLabel = document.getElementById("mapHour");
    if (hourLabel) {
      hourLabel.textContent =
        "Verwachting: " + time.replace("T", " ") +
        " · +" + this.hour + " uur";
    }

    const slider = document.getElementById("mapTimeline");
    if (slider) slider.value = this.hour;

    this.updateLegend();
  },

  updateLegend() {
    const legend = document.getElementById("weatherLegend");
    if (!legend) return;

    const settings = this.variables[this.variable];

    legend.innerHTML = "";

    settings.colors.forEach(([threshold, color]) => {
      const item = document.createElement("span");

      item.style.cssText =
        "display:flex;align-items:center;gap:4px;";

      const swatch = document.createElement("span");
      swatch.style.cssText =
        "width:15px;height:15px;border-radius:3px;background:" +
        color + ";display:inline-block;";

      const label = document.createElement("span");
      label.textContent = threshold + " " + settings.unit;

      item.appendChild(swatch);
      item.appendChild(label);
      legend.appendChild(item);
    });
  },

  setHour(value) {
    this.hour = Math.max(0, Math.min(48, Number(value)));
    this.update();
  },

  play() {
    if (this.timer) {
      this.pause();
      return;
    }

    const button = document.getElementById("playButton");

    if (button) button.textContent = "⏸ Pauze";

    this.timer = setInterval(() => {
      this.hour++;

      if (this.hour > 48) this.hour = 0;

      this.update();
    }, 900);

  },

  pause() {
    if (this.timer) clearInterval(this.timer);

    this.timer = null;

    const button = document.getElementById("playButton");
    if (button) button.textContent = "▶ Afspelen";
  }
};

window.WeatherMap = WeatherMap;
