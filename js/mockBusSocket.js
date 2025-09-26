const listeners = new Map();

function connect(serviceId) {
  let intervalId = null;
  let pointer = 0;
  const route = window.__SMART_TAP_ROUTE__?.polyline || [];

  function emit(event, payload) {
    const subs = listeners.get(event) || [];
    subs.forEach((cb) => cb(payload));
  }

  function tick() {
    if (!route.length) return;
    pointer = (pointer + 1) % route.length;
    const current = route[pointer];
    const next = route[(pointer + 1) % route.length];
    const heading = Math.atan2(next.lng - current.lng, next.lat - current.lat) * (180 / Math.PI);

    emit("position", {
      serviceId,
      lat: current.lat + Math.random() * 0.0004,
      lng: current.lng + Math.random() * 0.0004,
      speedKph: 28 + Math.random() * 8,
      bearing: heading,
      ts: Date.now()
    });
  }

  return {
    on(event, callback) {
      const subs = listeners.get(event) || [];
      listeners.set(event, subs.concat(callback));
    },
    start() {
      if (!intervalId) {
        emit("status", { status: "running", serviceId });
        tick();
        intervalId = setInterval(tick, 2000);
      }
    },
    stop() {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
        emit("status", { status: "paused", serviceId });
      }
    }
  };
}

export { connect };
