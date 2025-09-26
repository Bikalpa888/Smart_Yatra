import { connect } from "./mockBusSocket.js";
import { haversineDistance, estimateEta, smoothPolyline } from "./geoUtils.js";

const state = {
  serviceId: "ring-road-express",
  busPosition: null,
  userPosition: null,
  route: null,
  stops: [],
  socket: null,
  lastUpdate: null,
  offline: !navigator.onLine,
  warningTimeout: null,
  nextStopEta: null
};

const ui = {
  map: null,
  layers: {},
  etaChip: document.querySelector("[data-live-eta]") || null,
  distance: document.querySelector("[data-live-distance]") || null,
  speed: document.querySelector("[data-live-speed]") || null,
  nextStopTitle: document.querySelector("[data-next-stop-title]") || null,
  nextStopMeta: document.querySelector("[data-next-stop-meta]") || null,
  stagePills: Array.from(document.querySelectorAll("[data-stage]")),
  stopList: document.querySelector("[data-stop-list]") || null,
  toast: document.querySelector("[data-live-toast]") || null,
  lastUpdated: document.querySelector("[data-last-updated]") || null,
  offlineBanner: document.querySelector("[data-offline-banner]") || null,
  feedSkeleton: document.querySelector("[data-feed-skeleton]") || null,
  resumeButton: document.querySelector("[data-live-resume]") || null,
  reportModal: document.querySelector('.modal-overlay[data-modal="live-report"]') || null,
  statusWarning: document.querySelector("[data-live-status]") || null,
  nextStopBadge: document.querySelector("[data-next-stop-badge]") || null,
  offlineCopy: document.querySelector("[data-offline-copy]") || null,
  warningCopy: document.querySelector("[data-warning-copy]") || null
};

async function loadData() {
  const [routeRes, stopsRes] = await Promise.all([
    fetch("../js/data/sampleRoute.json"),
    fetch("../js/data/sampleStops.json")
  ]);
  state.route = await routeRes.json();
  state.stops = (await stopsRes.json()).stops;
  window.__SMART_TAP_ROUTE__ = state.route;
  state.stops = state.stops.map((stop, index, arr) => {
    const prev = arr[index - 1] ?? stop;
    const next = arr[index + 1] ?? stop;
    return {
      ...stop,
      dwell: Math.floor(Math.random() * 60) + 30,
      status: "ON_TIME",
      prev,
      next
    };
  });
}

function initMap() {
  if (!window.L) return;
  const firstPoint = state.route?.polyline?.[0] || { lat: 27.706, lng: 85.3147 };
  ui.map = L.map("liveMap", {
    zoomControl: false
  }).setView([firstPoint.lat, firstPoint.lng], 14);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap"
  }).addTo(ui.map);

  ui.layers.route = L.polyline(state.route.polyline, {
    color: "#2563eb",
    weight: 5,
    opacity: 0.4
  }).addTo(ui.map);

  ui.layers.covered = L.polyline([], {
    color: "#fb7185",
    weight: 6,
    opacity: 0.7
  }).addTo(ui.map);

  ui.layers.bus = L.marker([firstPoint.lat, firstPoint.lng], {
    icon: L.divIcon({
      className: "live-map__bus",
      html: "<span>🚌</span>",
      iconSize: [36, 36]
    })
  }).addTo(ui.map);

  ui.layers.user = L.marker([firstPoint.lat, firstPoint.lng], {
    icon: L.divIcon({
      className: "live-map__user",
      html: "<span>📍</span>",
      iconSize: [28, 28]
    })
  });

  state.stopMarkers = state.stops.map((stop) =>
    L.circleMarker([stop.lat, stop.lng], {
      radius: 5,
      color: "#6366f1",
      fillColor: "#6366f1",
      fillOpacity: 0.9
    }).bindPopup(`<strong>${stop.name}</strong><br/>${stop.fareZone}`)
  );
  state.stopMarkers.forEach((marker) => marker.addTo(ui.map));

  ui.layers.stageLine = L.polyline([], {
    color: "#22c55e",
    weight: 5,
    opacity: 0.8
  }).addTo(ui.map);

  const busIcon = L.icon({
    iconUrl: "https://maps.gstatic.com/intl/en_us/mapfiles/markers2/measle_blue.png",
    iconSize: [12, 12]
  });
  ui.layers.aura = L.circle([firstPoint.lat, firstPoint.lng], {
    radius: 120,
    color: "#2563eb",
    fillColor: "#2563eb",
    fillOpacity: 0.1,
    weight: 0
  }).addTo(ui.map);
}

function populateStops() {
  if (!ui.stopList) return;
  ui.stopList.innerHTML = state.stops
    .map((stop) => {
      return `<li class="stop-list__item" data-stop-id="${stop.id}">
        <div>
          <strong>${stop.name}</strong>
          <p class="text-muted">ETA --:-- • +0 min</p>
        </div>
        <span class="stage-pill stage-pill--ghost" aria-hidden="true">${stop.sequence}</span>
      </li>`;
    })
    .join("");
}

function updateStage(currentStopIndex) {
  ui.stagePills.forEach((pill, index) => {
    const active = index === currentStopIndex;
    pill.setAttribute("data-active", active ? "true" : "false");
    pill.classList.toggle("stage-pill--active", active);
  });
}

function updateStopList(nextStopId, etaSeconds) {
  if (!ui.stopList) return;
  const items = ui.stopList.querySelectorAll("[data-stop-id]");
  items.forEach((item) => {
    const stopId = item.getAttribute("data-stop-id");
    const stop = state.stops.find((s) => s.id === stopId);
    const statusDot = item.querySelector(".stage-pill");
    const etaLine = item.querySelector("p");
    const distanceKm = state.busPosition
      ? haversineDistance({ lat: state.busPosition.lat, lng: state.busPosition.lng }, { lat: stop.lat, lng: stop.lng })
      : null;
    const delta = distanceKm !== null ? Math.round(distanceKm * 1000) : "--";
    if (etaLine) {
      const jitter = Math.random() > 0.6 ? Math.round((Math.random() - 0.5) * 120) : 0;
      const etaText = formatEta(Math.max(0, etaSeconds + jitter));
      const statusDelta = jitter > 30 ? "+1 min" : jitter < -30 ? "-1 min" : "on time";
      etaLine.textContent = `ETA ${etaText} • ${delta} m • ${statusDelta}`;
    }
    const isNext = stopId === nextStopId;
    item.classList.toggle("stop-list__item--active", isNext);
    statusDot?.classList.toggle("stage-pill--active", isNext);
  });
}

function formatEta(seconds) {
  if (seconds <= 0) return "00:00";
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function handleBusPosition(payload) {
  state.busPosition = payload;
  state.lastUpdate = new Date(payload.ts);
  if (ui.feedSkeleton) ui.feedSkeleton.hidden = true;
  if (ui.resumeButton) ui.resumeButton.hidden = true;

  const latLng = [payload.lat, payload.lng];
  ui.layers.bus.setLatLng(latLng);
  ui.layers.aura?.setLatLng(latLng);

  const coveredPoints = state.route.polyline.filter((point) => point.lat <= payload.lat + 0.0002);
  ui.layers.covered.setLatLngs(coveredPoints);

  const routeRemaining = state.route.polyline.slice(coveredPoints.length - 1);
  const distanceKm = routeRemaining.length
    ? routeRemaining.reduce((total, point, idx, arr) => {
        if (idx === 0) return total;
        return total + haversineDistance(arr[idx - 1], point);
      }, 0)
    : 0;
  const etaSeconds = estimateEta(distanceKm, payload.speedKph);
  state.nextStopEta = etaSeconds;

  if (ui.etaChip) ui.etaChip.textContent = formatEta(etaSeconds);
  if (ui.distance) ui.distance.textContent = `${distanceKm.toFixed(2)} km`;
  if (ui.speed) ui.speed.textContent = `${Math.round(payload.speedKph)} km/h`;
  if (ui.lastUpdated) ui.lastUpdated.textContent = state.lastUpdate.toLocaleTimeString();

  const nextStop = state.stops.find((stop) => stop.sequence > coveredPoints.length) || state.stops[state.stops.length - 1];
  if (nextStop) {
    if (ui.nextStopTitle) ui.nextStopTitle.textContent = nextStop.name;
    if (ui.nextStopMeta) ui.nextStopMeta.textContent = `${Math.max(1, Math.round(etaSeconds / 60))} min • ${(distanceKm * 1000).toFixed(0)} m`;
    updateStopList(nextStop.id, etaSeconds);
  }

  updateStage(Math.min(coveredPoints.length, ui.stagePills.length - 1));

  if (state.offline) {
    showToast("danger", "gps", "GPS lost", "We will resume updates once connection is back.");
  }

  if (ui.statusWarning) {
    ui.statusWarning.textContent = payload.speedKph < 10 ? "Slow traffic" : payload.speedKph > 40 ? "Running fast" : "Cruising smoothly";
  }

  clearTimeout(state.warningTimeout);
  ui.warningCopy?.setAttribute("hidden", "");
  state.warningTimeout = setTimeout(() => {
    ui.warningCopy?.removeAttribute("hidden");
  }, 12000);
}

function showToast(type, id, title, message) {
  if (!ui.toast) return;
  ui.toast.hidden = false;
  ui.toast.dataset.variant = type;
  ui.toast.querySelector("strong").textContent = title;
  ui.toast.querySelector("p").textContent = message;
  setTimeout(() => {
    if (ui.toast) ui.toast.hidden = true;
  }, 5000);
}

function openReportModal() {
  if (window.SmartTapModal?.open) {
    window.SmartTapModal.open("live-report");
  } else {
    if (ui.reportModal) {
      ui.reportModal.removeAttribute("hidden");
      ui.reportModal.dataset.open = "true";
      document.body.classList.add("is-modal-open");
    }
  }
}

function closeReportModal() {
  if (window.SmartTapModal?.close) {
    window.SmartTapModal.close("live-report");
  } else {
    if (ui.reportModal) {
      ui.reportModal.setAttribute("hidden", "");
      ui.reportModal.dataset.open = "false";
      const remaining = document.querySelector(".modal-overlay[data-open='true']:not([hidden])");
      if (!remaining) {
        document.body.classList.remove("is-modal-open");
      }
    }
  }
}

function initSocket() {
  state.socket = connect(state.serviceId);
  state.socket.on("position", handleBusPosition);
  state.socket.on("status", (payload) => {
    if (payload.status === "paused" && ui.resumeButton) {
      ui.resumeButton.hidden = false;
    }
  });
  state.socket.start();

  setInterval(() => {
    if (!state.busPosition || !state.stops.length) return;
    const upcoming = state.stops.find((stop) => stop.sequence > (state.busPosition.sequence || 0)) || state.stops[state.stops.length - 1];
    const distanceKm = haversineDistance({ lat: state.busPosition.lat, lng: state.busPosition.lng }, { lat: upcoming.lat, lng: upcoming.lng });
    const etaSeconds = estimateEta(distanceKm, state.busPosition.speedKph || 28);
    handleBusPosition({
      ...state.busPosition,
      lat: state.busPosition.lat + (Math.random() - 0.5) * 0.0006,
      lng: state.busPosition.lng + (Math.random() - 0.5) * 0.0006,
      speedKph: Math.max(18, Math.min(42, state.busPosition.speedKph + (Math.random() - 0.5) * 6)),
      ts: Date.now(),
    });
    if (etaSeconds < 90 && ui.nextStopBadge) {
      ui.nextStopBadge.textContent = "Arriving";
    } else if (etaSeconds < 240 && ui.nextStopBadge) {
      ui.nextStopBadge.textContent = "Approaching";
    } else if (ui.nextStopBadge) {
      ui.nextStopBadge.textContent = "En-route";
    }
  }, 4000);
}

function initActions() {
  document.querySelector("[data-action='fit-route']")?.addEventListener("click", () => {
    ui.map?.fitBounds(ui.layers.route.getBounds(), { padding: [20, 20] });
  });
  document.querySelector("[data-action='focus-bus']")?.addEventListener("click", () => {
    if (!state.busPosition) return;
    ui.map?.setView([state.busPosition.lat, state.busPosition.lng], 16);
  });
  document.querySelector("[data-action='focus-me']")?.addEventListener("click", () => {
    if (!state.userPosition) return;
    ui.map?.setView([state.userPosition.lat, state.userPosition.lng], 16);
  });
  ui.resumeButton?.addEventListener("click", () => {
    state.socket?.start();
  });
  document.querySelector("[data-action='end-trip']")?.addEventListener("click", () => {
    state.socket?.stop();
    window.location.href = "dashboard_home.html";
  });
  document.querySelector("[data-action='share-trip']")?.addEventListener("click", async () => {
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast("info", "share", "Link copied", "Share with your travel buddy.");
      } else {
        window.prompt("Copy live trip link", shareUrl);
      }
    } catch (error) {
      console.error(error);
    }
  });
  document.querySelector("[data-action='report-issue']")?.addEventListener("click", openReportModal);
  document.querySelectorAll("[data-action='close-report']").forEach((btn) => btn.addEventListener("click", closeReportModal));
  document.querySelector("[data-action='submit-report']")?.addEventListener("click", () => {
    closeReportModal();
    showToast("info", "report", "Issue submitted", "Thank you for helping us improve.");
  });

  setInterval(() => {
    if (!ui.nextStopBadge) return;
    const badges = ["On time", "Approaching", "Delayed 1 min", "Low crowd", "Crowded"];
    ui.nextStopBadge.textContent = badges[Math.floor(Math.random() * badges.length)];
  }, 10000);
}

function initGeolocation() {
  if (!navigator.geolocation) {
    useFallbackLocation();
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      state.userPosition = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
      ui.layers.user.setLatLng([state.userPosition.lat, state.userPosition.lng]).addTo(ui.map);
    },
    () => {
      useFallbackLocation(true);
    }
  );
}

function useFallbackLocation(denied = false) {
  state.userPosition = { lat: 27.7109, lng: 85.3267 };
  ui.layers.user.setLatLng([state.userPosition.lat, state.userPosition.lng]).addTo(ui.map);
  if (denied) {
    document.querySelector("[data-location-warning]")?.removeAttribute("hidden");
  }
}

function handleConnectivity() {
  window.addEventListener("online", () => {
    state.offline = false;
    if (ui.offlineBanner) ui.offlineBanner.hidden = true;
    if (ui.offlineCopy) ui.offlineCopy.textContent = "Live updates connected";
  });
  window.addEventListener("offline", () => {
    state.offline = true;
    if (ui.offlineBanner) ui.offlineBanner.hidden = false;
    if (ui.offlineCopy) ui.offlineCopy.textContent = "Waiting for connection";
    showToast("danger", "offline", "You are offline", "Last updated " + (state.lastUpdate?.toLocaleTimeString() || "recently"));
  });
}

(async function init() {
  try {
    await loadData();
    state.route.polyline = smoothPolyline(state.route.polyline);
    populateStops();
    initMap();
    initActions();
    initSocket();
    initGeolocation();
    handleConnectivity();
    closeReportModal();
  } catch (error) {
    console.error("Live tracking init failed", error);
  }
})();
