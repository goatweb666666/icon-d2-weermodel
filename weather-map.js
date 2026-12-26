
const WeatherMap = {
  map: null,
  layer: null,
  hour: 0,
  timer: null,

  init() {
    const container = document.getElementById("weatherMap");
    if (!container || this.map) return;

    this.map = L.map("weatherMap").setView([52.2, 5.3], 7);

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18
      }
    ).addTo(this.map);

    this.update();
  },

  update() {
    document.getElementById("mapHour").textContent =
      "Verwachting +" + this.hour + " uur";

    const slider = document.getElementById("mapTimeline");
    if (slider) slider.value = this.hour;
  },

  play() {
    if (this.timer) {
      this.pause();
      return;
    }

    this.timer = setInterval(() => {
      this.hour++;
      if (this.hour > 48) this.hour = 0;
      this.update();
    }, 1000);

    document.getElementById("playButton").textContent = "⏸ Pauze";
  },

  pause() {
    clearInterval(this.timer);
    this.timer = null;
    document.getElementById("playButton").textContent = "▶ Afspelen";
  },

  setHour(value) {
    this.hour = Number(value);
    this.update();
  }
};

window.WeatherMap = WeatherMap;
WeatherMap.showRainInfo = function() {
  const info = document.getElementById("rainInfo");
  if (info) {
    info.textContent = "Neerslaglaag: databron wordt voorbereid";
  }
};
