const STORAGE_KEY = "smartTap.preferences";
const AVATAR_STORAGE_KEY = "smartTap.profile.avatar";

const listeners = new Set();

function emit() {
  listeners.forEach((listener) => {
    try {
      listener(AppState);
    } catch (error) {
      console.error("State listener failed", error);
    }
  });
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const defaultPreferences = {
  theme: "theme-vibrant",
  language: "en",
  prefersReducedMotion: false,
};

function loadAvatar() {
  try {
    const stored = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (stored) return stored;
  } catch (error) {
    console.warn("Unable to read stored avatar", error);
  }
  return "../assets/avatar-default.svg";
}

function persistAvatar(dataUrl) {
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, dataUrl);
  } catch (error) {
    console.warn("Unable to persist avatar", error);
  }
}

function loadPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return { ...defaultPreferences };
    return { ...defaultPreferences, ...saved };
  } catch (error) {
    console.warn("Failed to parse saved preferences", error);
    return { ...defaultPreferences };
  }
}

function persistPreferences(preferences) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch (error) {
    console.warn("Unable to save preferences", error);
  }
}

const preferences = loadPreferences();

export const AppState = {
  preferences,
  user: {
    name: "Sajina Lama",
    email: "sajina.lama@example.com",
    avatar: loadAvatar(),
    badge: "Verified Rider",
    student: {
      status: "pending",
      institution: "Tribhuwan University",
      submittedOn: "2025-01-12",
    },
  },
  cards: [
    {
      id: "card-primary",
      nickname: "Everyday Ride",
      lastFour: "8342",
      issuer: "Nepal Metro",
      balance: 2450,
      default: true,
      locked: false,
      status: "active",
      network: "TAP",
      expiry: "06/28",
    },
    {
      id: "card-student",
      nickname: "Student Pass",
      lastFour: "2298",
      issuer: "Lalitpur Express",
      balance: 520,
      default: false,
      locked: true,
      status: "paused",
      network: "TAP",
      expiry: "11/26",
    },
  ],
  routes: [
    {
      id: "rt-1",
      label: "Kathmandu → Lalitpur",
      badge: "badge-green",
      status: "On Time",
    },
    {
      id: "rt-2",
      label: "Bhaktapur City Loop",
      badge: "badge-blue",
      status: "Limited",
    },
  ],
  passes: [
    {
      id: "ps-1",
      name: "Monthly Commuter",
      expires: "Jun 30, 2025",
      remainingTrips: 12,
    },
    {
      id: "ps-2",
      name: "Student Shuttle",
      expires: "May 15, 2025",
      remainingTrips: 6,
    },
  ],
  notifications: [
    {
      id: "nt-ride-1",
      title: "Ride Completed",
      message: "Fare NPR 35 deducted for Ring Road Express.",
      timestamp: "2m ago",
      unread: true,
      category: "ride",
    },
    {
      id: "nt-topup-1",
      title: "Top-up Successful",
      message: "NPR 1,000 added via eSewa.",
      timestamp: "1h ago",
      unread: false,
      category: "topup",
    },
    {
      id: "nt-news-1",
      title: "Route Update",
      message: "New weekend service added to Nagarkot loop.",
      timestamp: "Yesterday",
      unread: false,
      category: "info",
    },
  ],
  transactions: [
    {
      id: "txn-2319",
      type: "ride",
      title: "Ring Road Express",
      amount: -35,
      date: "Today • 07:45",
      status: "Completed",
      badge: "badge-green",
      method: "Tap Card",
    },
    {
      id: "txn-2318",
      type: "topup",
      title: "eSewa Top-up",
      amount: 1000,
      date: "Yesterday • 21:18",
      status: "Settled",
      badge: "badge-blue",
      method: "eSewa",
    },
    {
      id: "txn-2317",
      type: "ride",
      title: "Airport Shuttle",
      amount: -120,
      date: "Yesterday • 09:05",
      status: "Completed",
      badge: "badge-green",
      method: "Tap Card",
    },
  ],
  credit: {
    limit: 2000,
    available: 2000,
    requests: [],
  },
  trips: [
    {
      id: "trip-301",
      route: "Ring Road Express",
      start: "Gongabu",
      end: "Jawalakhel",
      date: "2025-02-12",
      time: "07:45",
      fare: 35,
      badge: "badge-green",
      status: "Completed",
      category: "weekday",
    },
    {
      id: "trip-299",
      route: "Airport Shuttle",
      start: "Ratna Park",
      end: "TIA",
      date: "2025-02-11",
      time: "18:10",
      fare: 120,
      badge: "badge-blue",
      status: "Completed",
      category: "airport",
    },
    {
      id: "trip-295",
      route: "Lalitpur Metro",
      start: "Satdobato",
      end: "Mahalaxmi",
      date: "2025-02-09",
      time: "09:25",
      fare: 28,
      badge: "badge-green",
      status: "Completed",
      category: "weekend",
    },
    {
      id: "trip-280",
      route: "Bhaktapur City Loop",
      start: "Suryabinayak",
      end: "Bhaktapur Durbar",
      date: "2025-02-03",
      time: "12:15",
      fare: 45,
      badge: "badge-blue",
      status: "Completed",
      category: "weekend",
    },
  ],
  paymentMethods: [
    {
      id: "pm-esewa",
      name: "eSewa",
      connected: true,
      lastUsed: "Yesterday",
      icon: "../assets/payment-esewa.svg",
    },
    {
      id: "pm-khalti",
      name: "Khalti",
      connected: false,
      lastUsed: "—",
      icon: "../assets/payment-khalti.svg",
    },
  ],
  inspections: {
    qrCode: "https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=NepalTapCard%7C8342",
    countdown: 30,
  },
  lastTap: {
    status: "idle",
    fare: 0,
    route: "",
    timestamp: null,
  },
  lostCardReport: {
    lastSubmitted: null,
  },
};

export function updatePreferences(partial) {
  AppState.preferences = { ...AppState.preferences, ...partial };
  persistPreferences(AppState.preferences);
}

export function setTheme(theme) {
  updatePreferences({ theme });
  emit();
}

export function setLanguage(language) {
  updatePreferences({ language });
  emit();
}

export function setReducedMotion(enabled) {
  updatePreferences({ prefersReducedMotion: enabled });
  emit();
}

export function addCard(card) {
  AppState.cards.push({
    network: "TAP",
    expiry: "—/—",
    ...card,
  });
  emit();
}

export function removeCard(cardId) {
  const idx = AppState.cards.findIndex((card) => card.id === cardId);
  if (idx >= 0) {
    AppState.cards.splice(idx, 1);
    emit();
  }
}

export function setDefaultCard(cardId) {
  AppState.cards.forEach((card) => {
    card.default = card.id === cardId;
  });
  emit();
}

export function toggleCardLock(cardId) {
  const card = AppState.cards.find((c) => c.id === cardId);
  if (card) {
    card.locked = !card.locked;
    card.status = card.locked ? "locked" : "active";
    emit();
  }
}

export function updateCardNickname(cardId, nickname) {
  const card = AppState.cards.find((c) => c.id === cardId);
  if (card) {
    card.nickname = nickname;
    emit();
  }
}

export function recordTransaction(entry) {
  const tripMeta = entry.trip ?? {};
  AppState.transactions.unshift(entry);

  if (entry.type === "ride") {
    const timestamp = tripMeta.timestamp
      ? new Date(tripMeta.timestamp)
      : entry.timestamp
      ? new Date(entry.timestamp)
      : new Date();
    const route = tripMeta.route ?? entry.title ?? "Tap ride";
    const status = tripMeta.status ?? entry.status ?? "Completed";
    const fareValue = typeof tripMeta.fare === "number" ? Math.abs(tripMeta.fare) : Math.abs(entry.amount);
    const charged = tripMeta.charged ?? entry.amount < 0;

    let category = tripMeta.category;
    if (!category) {
      if (/airport/i.test(route)) {
        category = "airport";
      } else {
        const day = timestamp.getDay();
        category = day === 0 || day === 6 ? "weekend" : "weekday";
      }
    }

    AppState.trips.unshift({
      id: tripMeta.id ?? `trip-${entry.id}`,
      route,
      start: tripMeta.start ?? "Tap reader",
      end: tripMeta.end ?? (status === "Completed" ? "Gate exit" : "—"),
      date: tripMeta.date ?? timestamp.toISOString().slice(0, 10),
      time: tripMeta.time ?? timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      fare: fareValue,
      charged,
      badge: tripMeta.badge ?? entry.badge ?? (status === "Completed" ? "badge-green" : "badge-red"),
      status,
      category,
      label: tripMeta.label ?? (status === "Completed" ? "Tap out confirmed" : status),
      note: tripMeta.note ?? null,
    });
  }

  emit();
}

export function submitCreditRequest(request) {
  const amount = Number(request.amount);
  if (Number.isNaN(amount) || amount <= 0) {
    throw new Error("Invalid credit amount");
  }
  if (amount > AppState.credit.available) {
    throw new Error(`You can request up to NPR ${AppState.credit.available.toLocaleString("en-IN")}`);
  }
  const requestedOn = new Date();
  const dueDate = new Date(requestedOn);
  dueDate.setDate(dueDate.getDate() + 7);
  const entry = {
    id: `credit-${Date.now()}`,
    amount,
    purpose: request.purpose,
    requestedOn: requestedOn.toISOString(),
    dueDate: dueDate.toISOString(),
    status: "approved",
  };
  AppState.credit.requests.unshift(entry);
  AppState.credit.available -= amount;
  emit();
  return entry;
}

export function updateAvatar(dataUrl) {
  AppState.user.avatar = dataUrl;
  persistAvatar(dataUrl);
  emit();
}

export function markNotificationRead(notificationId) {
  const target = AppState.notifications.find((n) => n.id === notificationId);
  if (target) {
    target.unread = false;
    emit();
  }
}

export function markAllNotificationsRead() {
  AppState.notifications.forEach((n) => {
    n.unread = false;
  });
  emit();
}

export function togglePaymentMethod(methodId) {
  const method = AppState.paymentMethods.find((m) => m.id === methodId);
  if (method) {
    method.connected = !method.connected;
    method.lastUsed = method.connected ? "Just now" : "—";
    emit();
  }
}

export function updateStudentStatus(status) {
  AppState.user.student.status = status;
  emit();
}

export function recordLostCardReport() {
  const timestamp = new Date().toISOString();
  AppState.lostCardReport.lastSubmitted = timestamp;
  AppState.cards.forEach((card) => {
    card.locked = true;
    card.status = "locked";
  });
  emit();
  return timestamp;
}

export function updateTapStatus(status) {
  AppState.lastTap = { ...AppState.lastTap, ...status };
  emit();
}

export function resetTapStatus() {
  AppState.lastTap = {
    status: "idle",
    fare: 0,
    route: "",
    timestamp: null,
  };
  emit();
}

document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.add(AppState.preferences.theme);
});
