import {
  AppState,
  setTheme,
  setLanguage,
  setReducedMotion,
  addCard,
  removeCard,
  setDefaultCard,
  toggleCardLock,
  updateCardNickname,
  recordTransaction,
  markNotificationRead,
  markAllNotificationsRead,
  togglePaymentMethod,
  updateStudentStatus,
  recordLostCardReport,
  updateTapStatus,
  resetTapStatus,
  submitCreditRequest,
  updateAvatar,
  subscribe,
} from "./state.js";

const themeClasses = ["theme-vibrant", "theme-dark", "theme-high-contrast"];

function applyTheme(theme) {
  themeClasses.forEach((cls) => document.body.classList.remove(cls));
  document.body.classList.add(theme);
}

function initThemeSelector() {
  const select = document.querySelector("[data-theme-select]");
  if (!select) return;
  select.value = AppState.preferences.theme;
  select.addEventListener("change", (event) => {
    const theme = event.target.value;
    applyTheme(theme);
    setTheme(theme);
  });
}

function initLanguageToggle() {
  const toggle = document.querySelector("[data-language-toggle]");
  if (!toggle) return;
  toggle.value = AppState.preferences.language;
  toggle.addEventListener("change", (event) => {
    const value = event.target.value;
    setLanguage(value);
  });
}

function initMotionToggle() {
  const checkbox = document.querySelector("[data-motion-toggle]");
  if (!checkbox) return;
  checkbox.checked = AppState.preferences.prefersReducedMotion;
  checkbox.addEventListener("change", (event) => {
    const enabled = event.target.checked;
    document.body.classList.toggle("prefers-reduced-motion", enabled);
    setReducedMotion(enabled);
  });
}

function initReducedMotionMeta() {
  document.body.classList.toggle("prefers-reduced-motion", AppState.preferences.prefersReducedMotion);
}

function highlightNav() {
  const navItems = document.querySelectorAll(".bottom-nav__item");
  if (!navItems.length) return;
  const page = document.body.dataset.page;
  navItems.forEach((item) => {
    const target = item.getAttribute("data-page");
    item.setAttribute("data-active", String(target === page));
  });
}

function initModals() {
  const overlays = Array.from(document.querySelectorAll(".modal-overlay"));
  if (!overlays.length) {
    window.SmartTapModal = {
      open() {},
      close() {},
    };
    return;
  }

  const openOverlay = (overlay) => {
    if (!overlay) return;
    overlay.removeAttribute("hidden");
    overlay.dataset.open = "true";
    document.body.classList.add("is-modal-open");
  };

  const closeOverlay = (overlay) => {
    if (!overlay) return;
    overlay.setAttribute("hidden", "");
    overlay.dataset.open = "false";
    const hasOpen = document.querySelector(".modal-overlay[data-open='true']:not([hidden])") || document.querySelector(".modal-overlay:not([hidden])");
    if (!hasOpen) {
      document.body.classList.remove("is-modal-open");
    }
  };

  overlays.forEach((overlay) => {
    if (!overlay.hasAttribute("hidden")) {
      overlay.dataset.open = "true";
      document.body.classList.add("is-modal-open");
    } else {
      overlay.dataset.open = "false";
    }
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        closeOverlay(overlay);
      }
    });

    const interactive = overlay.querySelectorAll("button, a");
    const closeKeywords = ["cancel", "close", "decline", "dismiss", "not now", "no"]; // inclusive list for common dismiss actions
    interactive.forEach((element) => {
      const aria = (element.getAttribute("aria-label") || "").toLowerCase();
      const text = (element.textContent || "").trim().toLowerCase();
      const i18n = (element.dataset.i18n || "").toLowerCase();
      const shouldClose =
        element.hasAttribute("data-close-modal") ||
        element.hasAttribute("data-modal-dismiss") ||
        aria.includes("close") ||
        closeKeywords.includes(text) ||
        closeKeywords.some((keyword) => i18n.includes(keyword));
      if (shouldClose) {
        element.addEventListener("click", () => closeOverlay(overlay));
      }
    });
  });

  document.querySelectorAll("[data-modal-trigger]").forEach((trigger) => {
    const target = trigger.getAttribute("data-modal-trigger");
    const overlay = document.querySelector(`.modal-overlay[data-modal="${target}"]`);
    if (!overlay) return;
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      openOverlay(overlay);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      overlays.forEach((overlay) => {
        if (overlay.dataset.open === "true" || !overlay.hasAttribute("hidden")) {
          closeOverlay(overlay);
        }
      });
    }
  });

  window.SmartTapModal = {
    open(id) {
      const overlay = document.querySelector(`.modal-overlay[data-modal="${id}"]`);
      openOverlay(overlay);
    },
    close(id) {
      const overlay = document.querySelector(`.modal-overlay[data-modal="${id}"]`);
      closeOverlay(overlay);
    }
  };
}

function formatCurrency(amount) {
  const abs = Math.abs(amount);
  const formatted = `NPR ${abs.toLocaleString("en-IN", { minimumFractionDigits: 0 })}`;
  return amount < 0 ? `- ${formatted}` : formatted;
}

function maskCardNumber(lastFour = "0000") {
  const clean = String(lastFour).slice(-4).padStart(4, "0");
  return `**** **** **** ${clean}`;
}

function virtualCardTemplate(card, { variant = "default", showBalance = false, showCredit = false } = {}) {
  if (!card) return "";
  const classes = ["virtual-card"];
  if (variant === "compact") classes.push("virtual-card--compact");
  if (variant === "profile") classes.push("virtual-card--profile");
  const network = card.network || card.issuer || "Tap";
  const balanceHtml = showBalance
    ? `<div class="virtual-card__balance"><span>Balance</span><strong>${formatCurrency(card.balance ?? 0)}</strong></div>`
    : "";
  const creditHtml = showCredit
    ? `<div class="virtual-card__credit">Tap credit <strong>${formatCurrency(AppState.credit.available)}</strong></div>`
    : "";

  return `
    <div class="${classes.join(" ")}">
      <div class="virtual-card__top">
        <span class="virtual-card__chip"></span>
        <span class="virtual-card__network">${network}</span>
      </div>
      <div class="virtual-card__name">${card.nickname || "Travel Card"}</div>
      ${balanceHtml}
      <div class="virtual-card__number">${maskCardNumber(card.lastFour)}</div>
      <div class="virtual-card__meta">
        <div>
          <span class="virtual-card__label">Card holder</span>
          <span class="virtual-card__value">${AppState.user.name}</span>
        </div>
        <div>
          <span class="virtual-card__label">Expires</span>
          <span class="virtual-card__value">${card.expiry || "—/—"}</span>
        </div>
      </div>
      ${creditHtml}
    </div>`;
}

function renderBadge(badge) {
  if (!badge) return "";
  return `<span class="badge ${badge}"></span>`;
}

function renderCards(listEl) {
  if (!listEl) return;
  listEl.innerHTML = AppState.cards
    .map(
      (card) => `
      <li class="list__item" data-card-id="${card.id}">
        <div class="row">
          <div>
            <strong>${card.nickname}</strong>
            <div class="text-muted">•••• ${card.lastFour} · ${card.issuer}</div>
          </div>
          <div class="stack" style="gap:0.35rem;align-items:flex-end;">
            <span class="tag">Balance ${formatCurrency(card.balance)}</span>
            <span class="status ${card.locked ? "status--error" : "status--success"}">
              ${card.locked ? "Locked" : "Active"}
            </span>
          </div>
        </div>
        <div class="chip-set">
          <button class="button button--ghost" data-action="toggle-lock">${card.locked ? "Unlock" : "Lock"}</button>
          <button class="button button--ghost" data-action="set-default" ${card.default ? "disabled" : ""}>${card.default ? "Default" : "Set Default"}</button>
          <button class="button button--ghost" data-action="rename">Rename</button>
          <button class="button button--ghost" data-action="remove">Remove</button>
        </div>
      </li>
    `
    )
    .join("");
}

function promptNickname(current) {
  const value = prompt("Card nickname", current || "");
  if (value === null) return null;
  return value.trim().slice(0, 24);
}

function initCardManagement() {
  const listEl = document.querySelector("[data-card-list]");
  const addForm = document.querySelector("[data-card-form]");
  const render = () => {
    renderCards(listEl);
  };
  render();

  listEl?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const item = button.closest("[data-card-id]");
    const cardId = item?.getAttribute("data-card-id");
    if (!cardId) return;

    switch (button.dataset.action) {
      case "toggle-lock":
        toggleCardLock(cardId);
        break;
      case "set-default":
        setDefaultCard(cardId);
        break;
      case "rename": {
        const card = AppState.cards.find((c) => c.id === cardId);
        const name = promptNickname(card?.nickname);
        if (name) updateCardNickname(cardId, name);
        break;
      }
      case "remove":
        if (confirm("Remove this card?")) removeCard(cardId);
        break;
      default:
        break;
    }
    render();
  });

  addForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    const nickname = form.querySelector("[name=nickname]").value.trim();
    const lastFour = form.querySelector("[name=lastFour]").value.trim();
    if (!nickname || !lastFour) return;
    addCard({
      id: `card-${Date.now()}`,
      nickname,
      lastFour,
      issuer: form.querySelector("[name=issuer]").value.trim() || "Nepal Transit",
      balance: 0,
      default: false,
      locked: true,
      status: "pending",
    });
    form.reset();
    render();
  });

  return render;
}

function initTapSimulation() {
  const tapButton = document.querySelector("[data-action=tap]");
  const failButton = document.querySelector("[data-action=fail]");
  const statusEl = document.querySelector("[data-tap-status]");
  const fareEl = document.querySelector("[data-tap-fare]");
  const routeEl = document.querySelector("[data-tap-route]");
  const toastStack = document.querySelector("[data-tap-toast-stack]");

  const defaultCard = AppState.cards.find((c) => c.default) ?? AppState.cards[0];
  const routes = ["Ring Road Express", "Airport Shuttle", "Lalitpur Metro"];

  const sendTapToast = (variant, { title, message, icon = "📲" }) => {
    if (!toastStack) return;

    const toast = document.createElement("div");
    toast.className = `toast toast--${variant} toast--animated`;
    toast.setAttribute("role", "status");

    const iconEl = document.createElement("span");
    iconEl.className = "toast__icon";
    iconEl.setAttribute("aria-hidden", "true");
    iconEl.textContent = icon;

    const contentEl = document.createElement("div");
    contentEl.className = "toast__content";

    const titleEl = document.createElement("span");
    titleEl.className = "toast__title";
    titleEl.textContent = title;

    const bodyEl = document.createElement("span");
    bodyEl.textContent = message;

    contentEl.append(titleEl, bodyEl);
    toast.append(iconEl, contentEl);

    toastStack.prepend(toast);

    requestAnimationFrame(() => {
      toast.dataset.state = "entered";
    });

    const MAX_TOASTS = 3;
    while (toastStack.children.length > MAX_TOASTS) {
      toastStack.lastElementChild?.remove();
    }

    const dismiss = () => {
      toast.dataset.state = "leaving";
      const removeToast = () => toast.remove();
      toast.addEventListener("transitionend", removeToast, { once: true });
      setTimeout(removeToast, 280);
    };

    setTimeout(dismiss, 5200);
  };

  const renderTapState = () => {
    const { status, fare, route } = AppState.lastTap;
    const currentState = status === "success" ? "success" : status === "error" ? "error" : "idle";
    const placeholder = routeEl?.dataset.placeholder || "Choose your route to begin";

    statusEl.textContent =
      currentState === "success" ? "Tap Successful" : currentState === "error" ? "Tap Failed" : "Awaiting Tap";
    const badgeClass =
      currentState === "success" ? "status--success" : currentState === "error" ? "status--error" : "status--idle";
    statusEl.className = `status tap-panel__status-badge ${badgeClass}`;

    fareEl.textContent = currentState === "success" ? formatCurrency(-fare) : "—";
    fareEl.dataset.state = currentState;

    routeEl.textContent = currentState === "idle" ? placeholder : route || placeholder;
    routeEl.dataset.state = currentState;
  };

  renderTapState();

  tapButton?.addEventListener("click", () => {
    if (!defaultCard) {
      sendTapToast("error", {
        icon: "💳",
        title: "No card available",
        message: "Add a travel card before simulating a tap.",
      });
      return;
    }
    const fare = Math.floor(Math.random() * 60) + 20;
    const route = routes[Math.floor(Math.random() * routes.length)];
    const cardLabel = defaultCard?.nickname || defaultCard?.issuer || "default card";
    const timestamp = new Date();

    if (defaultCard.balance >= fare) {
      defaultCard.balance -= fare;
      updateTapStatus({ status: "success", fare, route, timestamp: timestamp.toISOString() });
      recordTransaction({
        id: `txn-${Date.now()}`,
        type: "ride",
        title: route,
        amount: -fare,
        date: timestamp.toLocaleString(),
        timestamp: timestamp.toISOString(),
        status: "Completed",
        badge: "badge-green",
        method: "Tap Card",
        trip: {
          note: `Fare charged to ${cardLabel}`,
        },
      });
      renderTapState();
      sendTapToast("success", {
        icon: "✅",
        title: "Tap approved",
        message: `${formatCurrency(fare)} deducted from ${cardLabel}.`,
      });
    } else {
      updateTapStatus({ status: "error", fare, route, timestamp: timestamp.toISOString() });
      recordTransaction({
        id: `txn-${Date.now()}`,
        type: "ride",
        title: route,
        amount: 0,
        date: timestamp.toLocaleString(),
        timestamp: timestamp.toISOString(),
        status: "Declined",
        badge: "badge-red",
        method: "Tap Card",
        trip: {
          fare,
          charged: false,
          label: "Payment declined",
          note: "Fare not deducted",
          badge: "badge-red",
          end: "Pending exit",
        },
      });
      renderTapState();
      const declineLabel = cardLabel || "your card";
      sendTapToast("error", {
        icon: "⚠️",
        title: "Tap declined",
        message: `Insufficient balance on ${declineLabel}.`,
      });
    }
  });

  failButton?.addEventListener("click", () => {
    const route = routes[Math.floor(Math.random() * routes.length)];
    const timestamp = new Date();
    updateTapStatus({ status: "error", fare: 0, route, timestamp: timestamp.toISOString() });
    recordTransaction({
      id: `txn-${Date.now()}`,
      type: "ride",
      title: route,
      amount: 0,
      date: timestamp.toLocaleString(),
      timestamp: timestamp.toISOString(),
      status: "Failed",
      badge: "badge-red",
      method: "Tap Card",
      trip: {
        fare: 0,
        charged: false,
        label: "Reader error",
        note: "Retry or use QR",
        badge: "badge-red",
        end: "Reader timeout",
      },
    });
    renderTapState();
    sendTapToast("warning", {
      icon: "📡",
      title: "Tap failed",
      message: "The reader could not validate. Try again or use your backup QR.",
    });
  });

  const resetBtn = document.querySelector("[data-action=reset-tap]");
  resetBtn?.addEventListener("click", () => {
    resetTapStatus();
    renderTapState();
  });

  return renderTapState;
}

function initQrCountdown() {
  const countdownEl = document.querySelector("[data-qr-countdown]");
  const qrCanvas = document.querySelector("[data-qr-canvas]");
  const codeEl = document.querySelector("[data-qr-code]");
  const refreshBtn = document.querySelector("[data-qr-refresh]");
  if (!countdownEl || !qrCanvas) return;

  const ctx = qrCanvas.getContext("2d");
  if (!ctx) return;

  let timer = AppState.inspections.countdown;
  let interval = null;

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawFinder(x, y, scale, offset) {
    ctx.fillStyle = "#000";
    ctx.fillRect(offset + x * scale, offset + y * scale, 5 * scale, 5 * scale);
    ctx.fillStyle = "#fff";
    ctx.fillRect(offset + (x + 1) * scale, offset + (y + 1) * scale, 3 * scale, 3 * scale);
    ctx.fillStyle = "#000";
    ctx.fillRect(offset + (x + 2) * scale, offset + (y + 2) * scale, scale, scale);
  }

  function regenerateQr() {
    const seed = Date.now();
    const modules = 25;
    const scale = Math.floor(qrCanvas.width / modules);
    const offset = Math.floor((qrCanvas.width - modules * scale) / 2);
    const rand = mulberry32(seed);

    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, qrCanvas.width, qrCanvas.height);

    drawFinder(1, 1, scale, offset);
    drawFinder(modules - 6, 1, scale, offset);
    drawFinder(1, modules - 6, scale, offset);

    ctx.fillStyle = "#000";
    for (let y = 0; y < modules; y += 1) {
      for (let x = 0; x < modules; x += 1) {
        const inTopLeft = x >= 1 && x < 6 && y >= 1 && y < 6;
        const inTopRight = x >= modules - 6 && x < modules - 1 && y >= 1 && y < 6;
        const inBottomLeft = x >= 1 && x < 6 && y >= modules - 6 && y < modules - 1;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        if (rand() > 0.6) {
          ctx.fillRect(offset + x * scale, offset + y * scale, scale, scale);
        }
      }
    }

    if (codeEl) {
      codeEl.textContent = `NTC-${String(seed).slice(-6)}`;
    }
  }

  function startCountdown() {
    clearInterval(interval);
    timer = 30;
    countdownEl.textContent = `${timer}s`;
    interval = setInterval(() => {
      timer -= 1;
      if (timer <= 0) {
        clearInterval(interval);
        regenerateQr();
        startCountdown();
        return;
      }
      countdownEl.textContent = `${timer}s`;
    }, 1000);
  }

  refreshBtn?.addEventListener("click", () => {
    regenerateQr();
    startCountdown();
  });

  startCountdown();
  regenerateQr();
}

function initFareCalculator() {
  const form = document.querySelector("[data-fare-form]");
  const resultEl = document.querySelector("[data-fare-result]");
  if (!form || !resultEl) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const origin = form.querySelector("[name=origin]").value;
    const destination = form.querySelector("[name=destination]").value;
    const mode = form.querySelector("[name=mode]").value;
    const distance = Math.abs(origin.charCodeAt(0) - destination.charCodeAt(0)) + 3;
    const base = mode === "metro" ? 20 : mode === "bus" ? 15 : 10;
    const fare = Math.max(15, Math.round(base * distance * 1.25));
    resultEl.innerHTML = `
      <div class="card">
        <strong>${origin} → ${destination}</strong>
        <span class="tag">${mode.toUpperCase()}</span>
        <p>Estimated Fare: <strong>${formatCurrency(fare)}</strong></p>
        <div class="stack">
          <div class="timeline">
            <div class="timeline__item">
              <span class="timeline__marker"></span>
              <div>
                <strong>Depart ${origin}</strong>
                <p class="text-muted">Board within 5 minutes of arrival.</p>
              </div>
            </div>
            <div class="timeline__item">
              <span class="timeline__marker"></span>
              <div>
                <strong>Arrive ${destination}</strong>
                <p class="text-muted">Tap out to finalise fare.</p>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  });
}

function initNotifications() {
  const list = document.querySelector("[data-notification-list]");
  const markAll = document.querySelector("[data-notification-read-all]");
  if (!list) return;

  function render() {
    list.innerHTML = AppState.notifications
      .map(
        (note) => `
        <li class="list__item ${note.unread ? "" : "text-muted"}" data-id="${note.id}">
          <div class="row">
            <div>
              <strong>${note.title}</strong>
              <p class="text-muted">${note.message}</p>
            </div>
            <span class="tag">${note.timestamp}</span>
          </div>
          <button class="button button--ghost" data-action="mark-read" ${note.unread ? "" : "disabled"}>${note.unread ? "Mark read" : "Read"}</button>
        </li>`
      )
      .join("");
  }

  list.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action=mark-read]");
    if (!button) return;
    const id = button.closest("[data-id]")?.dataset.id;
    if (id) markNotificationRead(id);
    render();
  });

  markAll?.addEventListener("click", () => {
    markAllNotificationsRead();
    render();
  });

  render();

  return render;
}

function initTransactions() {
  const list = document.querySelector("[data-transaction-list]");
  const filters = document.querySelectorAll("[data-transaction-filter]");
  if (!list) return;

  let activeFilter = "all";

  function render(type = activeFilter) {
    activeFilter = type;
    const items = AppState.transactions.filter((item) => type === "all" || item.type === type);
    if (!items.length) {
      list.innerHTML = `<li class="list__item"><div class="empty">No transactions yet.</div></li>`;
      return;
    }
    list.innerHTML = items
      .map(
        (txn) => `
        <li class="list__item" data-id="${txn.id}">
          <div class="row">
            <div>
              <strong>${txn.title}</strong>
              <p class="text-muted">${txn.date}</p>
            </div>
            <div class="stack" style="gap:0.4rem;align-items:flex-end;">
              <span class="tag">${txn.status}</span>
              <strong>${txn.amount === 0 ? "—" : formatCurrency(txn.amount)}</strong>
            </div>
          </div>
          <button class="button button--ghost" data-action="receipt">View receipt</button>
        </li>`
      )
      .join("");
  }

  filters.forEach((chip) => {
    chip.addEventListener("click", () => {
      filters.forEach((c) => c.setAttribute("data-active", "false"));
      chip.setAttribute("data-active", "true");
      render(chip.dataset.filter);
    });
  });

  list.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action=receipt]");
    if (!button) return;
    alert("Receipts are coming soon. For now, screenshot this screen.");
  });

  render();

  return () => render(activeFilter);
}

function initPaymentMethods() {
  const list = document.querySelector("[data-payment-list]");
  if (!list) return;

  function render() {
    list.innerHTML = AppState.paymentMethods
      .map(
        (method) => `
        <li class="list__item list__item--row" data-id="${method.id}">
          <div class="payment-option__info">
            ${method.icon ? `<img src="${method.icon}" alt="${method.name} logo" />` : ""}
            <div>
              <strong>${method.name}</strong>
              <p class="text-muted">Last used: ${method.lastUsed}</p>
            </div>
          </div>
          <button class="button button--primary" data-action="toggle">${method.connected ? "Disconnect" : "Connect"}</button>
        </li>`
      )
      .join("");
  }

  list.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action=toggle]");
    if (!button) return;
    const id = button.closest("[data-id]")?.dataset.id;
    togglePaymentMethod(id);
    render();
  });

  render();

  return render;
}

function initPasses() {
  const list = document.querySelector("[data-pass-list]");
  const upcoming = document.querySelector("[data-pass-upcoming]");
  if (!list) return;

  const render = () => {
    if (list) {
      list.innerHTML = AppState.passes
        .map(
          (pass) => `
          <li class="list__item" data-id="${pass.id}">
            <div class="row">
              <div>
                <strong>${pass.name}</strong>
                <p class="text-muted">Expires ${pass.expires}</p>
              </div>
              <div class="stack" style="gap:0.35rem; align-items:flex-end;">
                <span class="tag">${pass.remainingTrips} rides left</span>
                <button class="button button--primary" data-action="renew">Renew</button>
              </div>
            </div>
          </li>`
        )
        .join("");
    }

    if (upcoming) {
      upcoming.innerHTML = AppState.routes
        .map(
          (route) => `
          <div class="card card--action">
            <strong>${route.label}</strong>
            <span class="badge ${route.badge}">${route.status}</span>
            <p class="text-muted">Great for weekday travel. Save 18% with a monthly pass.</p>
          </div>`
        )
        .join("");
    }
  };

  render();

  list.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action=renew]");
    if (!button) return;
    alert("Pass renewal request submitted. We will notify you within 2 hours.");
  });

  return render;
}

function initStudentVerification() {
  const statusBadge = document.querySelector("[data-student-status]");
  const uploadInput = document.querySelector("[data-student-upload]");
  const submitBtn = document.querySelector("[data-student-submit]");
  if (!statusBadge) return;

  function render() {
    statusBadge.textContent = AppState.user.student.status.toUpperCase();
    statusBadge.className = `badge ${
      AppState.user.student.status === "approved"
        ? "badge-green"
        : AppState.user.student.status === "pending"
        ? "badge-blue"
        : "badge-red"
    }`;
  }

  uploadInput?.addEventListener("change", () => {
    if (uploadInput.files?.length) {
      updateStudentStatus("pending");
      render();
    }
  });

  submitBtn?.addEventListener("click", () => {
    const newStatus = AppState.user.student.status === "approved" ? "revoked" : "approved";
    updateStudentStatus(newStatus);
    render();
  });

  render();

  return render;
}

function initLostCardReport() {
  const button = document.querySelector("[data-action=report-lost]");
  const timestampEl = document.querySelector("[data-lost-timestamp]");
  if (!button) return;

  button.addEventListener("click", () => {
    const timestamp = recordLostCardReport();
    renderCards(document.querySelector("[data-card-list]"));
    if (timestampEl) {
      timestampEl.textContent = new Date(timestamp).toLocaleString();
    }
    alert("Card locked instantly. Visit the counter with ID to reactivate.");
  });
}

function initSettingsPage() {
  initThemeSelector();
  initLanguageToggle();
  initMotionToggle();
}

function initProfile() {
  const nameEl = document.querySelector("[data-profile-name]");
  const emailEl = document.querySelector("[data-profile-email]");
  const avatarEls = document.querySelectorAll("[data-profile-avatar]");
  const greetingEl = document.querySelector("[data-profile-greeting]");
  const trigger = document.querySelector("[data-avatar-trigger]");
  const input = document.querySelector("[data-avatar-input]");
  const cardVisual = document.querySelector("[data-profile-card-visual]");
  const cardsList = document.querySelector("[data-profile-card-list]");

  const render = () => {
    if (nameEl) nameEl.textContent = AppState.user.name;
    if (emailEl) emailEl.textContent = AppState.user.email;
    avatarEls.forEach((img) => {
      img.src = AppState.user.avatar;
    });
    if (greetingEl) greetingEl.textContent = `Hi, ${AppState.user.name.split(" ")[0]}`;
    const defaultCard = AppState.cards.find((c) => c.default) ?? AppState.cards[0];
    if (cardVisual && defaultCard) {
      cardVisual.innerHTML = virtualCardTemplate(defaultCard, { variant: "profile", showBalance: true, showCredit: true });
    }
    if (cardsList) {
      if (!AppState.cards.length) {
        cardsList.innerHTML = `<div class="empty">Add a Tap Card to view it here.</div>`;
      } else {
        cardsList.innerHTML = AppState.cards
          .map((card) => {
            const badgeClass = card.locked ? "badge badge-red" : card.default ? "badge badge-blue" : "badge badge-green";
            const badgeLabel = card.locked ? "Locked" : card.default ? "Default" : "Active";
            const metaLabel = card.locked ? `Locked · ${card.issuer}` : card.default ? `Default · ${card.issuer}` : `${card.issuer}`;
            return `
              <article class="card-mini" data-card-id="${card.id}">
                <div class="card-mini__visual">
                  ${virtualCardTemplate(card, { variant: "compact" })}
                </div>
                <div class="card-mini__info">
                  <div class="card-mini__badge">
                    <span class="${badgeClass}">${badgeLabel}</span>
                    <span class="card-mini__subtext">${metaLabel}</span>
                  </div>
                  <div class="card-mini__balance">
                    <span>Balance</span>
                    <strong>${formatCurrency(card.balance)}</strong>
                  </div>
                </div>
                <div class="card-mini__actions">
                  <button class="button button--ghost button--pill" data-card-action="toggle-lock">${card.locked ? "Unlock" : "Lock"}</button>
                  <button class="button button--ghost button--pill" data-card-action="set-default" ${card.default ? "disabled" : ""}>${card.default ? "Default card" : "Make default"}</button>
                  <button class="button button--ghost button--pill" data-card-action="rename">Rename</button>
                  <button class="button button--ghost button--pill" data-card-action="remove">Remove</button>
                </div>
              </article>`;
          })
          .join("");
      }
    }
  };

  render();

  trigger?.addEventListener("click", () => {
    input?.click();
  });

  input?.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please choose an image file.");
      input.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === "string") {
        updateAvatar(result);
        render();
      }
    };
    reader.readAsDataURL(file);
  });

  cardsList?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-card-action]");
    if (!button) return;
    const container = button.closest("[data-card-id]");
    const cardId = container?.getAttribute("data-card-id");
    if (!cardId) return;

    switch (button.dataset.cardAction) {
      case "toggle-lock":
        toggleCardLock(cardId);
        break;
      case "set-default":
        if (!button.disabled) setDefaultCard(cardId);
        break;
      case "rename": {
        const card = AppState.cards.find((c) => c.id === cardId);
        const name = promptNickname(card?.nickname);
        if (name) updateCardNickname(cardId, name);
        break;
      }
      case "remove":
        if (confirm("Remove this card?")) removeCard(cardId);
        break;
      default:
        break;
    }
  });

  return render;
}

function initTopUpPage() {
  const balanceEl = document.querySelector("[data-topup-balance]");
  const cardEl = document.querySelector("[data-topup-card]");
  const form = document.querySelector("[data-topup-form]");
  const quickButtons = document.querySelectorAll("[data-quick-amount]");
  const list = document.querySelector("[data-transaction-list]");
  const creditAvailableEls = document.querySelectorAll("[data-credit-available]");
  const creditList = document.querySelector("[data-credit-list]");
  const creditForm = document.querySelector("[data-credit-form]");

  const render = () => {
    const currentCard = AppState.cards.find((c) => c.default) ?? AppState.cards[0];
    if (balanceEl) balanceEl.textContent = formatCurrency(currentCard.balance);
    if (cardEl) cardEl.textContent = currentCard.nickname;
    creditAvailableEls.forEach((el) => {
      el.textContent = formatCurrency(AppState.credit.available);
    });

    if (list) {
      const topups = AppState.transactions.filter((txn) => txn.type === "topup");
      list.innerHTML = topups.length
        ? topups
            .map(
              (txn) => `
            <li class="list__item">
              <div class="row">
                <div>
                  <strong>${txn.title}</strong>
                  <p class="text-muted">${txn.date}</p>
                </div>
                <div class="stack" style="align-items:flex-end;gap:0.35rem;">
                  <span class="badge ${txn.badge}">${txn.status}</span>
                  <strong>${formatCurrency(txn.amount)}</strong>
                </div>
              </div>
            </li>`
            )
            .join("")
        : `<li class="list__item"><div class="empty">Top up to see your receipts here.</div></li>`;
    }

    if (creditList) {
      if (!AppState.credit.requests.length) {
        creditList.innerHTML = `<li class="list__item"><div class="empty">No credit in use. Request up to ${formatCurrency(AppState.credit.available)} instantly.</div></li>`;
      } else {
        creditList.innerHTML = AppState.credit.requests
          .map((entry) => {
            const due = new Date(entry.dueDate);
            return `
            <li class="list__item">
              <div class="row">
                <div>
                  <strong>${formatCurrency(entry.amount)} due</strong>
                  <p class="text-muted">Purpose: ${entry.purpose || "Not specified"}</p>
                  <p class="text-muted" style="margin:0;font-size:0.8rem;">Status: ${entry.status.charAt(0).toUpperCase() + entry.status.slice(1)}</p>
                </div>
                <div class="stack" style="align-items:flex-end;gap:0.35rem;">
                  <span class="badge badge-red">Due ${due.toLocaleDateString()}</span>
                  <span class="text-muted" style="font-size:0.8rem;">Requested ${new Date(entry.requestedOn).toLocaleDateString()}</span>
                </div>
              </div>
            </li>`;
          })
          .join("");
      }
    }
  };

  render();

  quickButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const amountInput = form?.querySelector("[name=amount]");
      if (amountInput) amountInput.value = button.dataset.quickAmount;
    });
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const amountInput = form.querySelector("[name=amount]");
    const methodRadio = form.querySelector("input[name=method]:checked");
    if (!amountInput || !methodRadio) {
      alert("Select an amount and payment method first.");
      return;
    }
    const amount = parseInt(amountInput.value, 10);
    if (Number.isNaN(amount) || amount < 100) {
      alert("Please enter at least NPR 100.");
      return;
    }
    const methodLabel = methodRadio.dataset.label ?? methodRadio.value;
    const currentCard = AppState.cards.find((c) => c.default) ?? AppState.cards[0];
    currentCard.balance += amount;
    recordTransaction({
      id: `txn-${Date.now()}`,
      type: "topup",
      title: `${methodLabel} Top-up`,
      amount,
      date: new Date().toLocaleString(),
      status: "Settled",
      badge: "badge-blue",
      method: methodLabel,
    });
    render();
    form.reset();
    window.location.href = "topup_success.html";
  });

  creditForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const amountInput = creditForm.querySelector("[name=credit-amount]");
    const purposeInput = creditForm.querySelector("[name=credit-purpose]");
    if (!amountInput) return;
    const amount = parseInt(amountInput.value, 10);
    if (Number.isNaN(amount) || amount < 200) {
      alert("Minimum credit request is NPR 200.");
      return;
    }
    try {
      submitCreditRequest({ amount, purpose: purposeInput?.value.trim() });
      creditForm.reset();
      render();
      alert("Credit approved instantly. Please repay within 7 days.");
    } catch (error) {
      alert(error.message);
    }
  });

  return render;
}

function initOnboarding() {
  const slides = Array.from(document.querySelectorAll("[data-onboarding-slide]"));
  const nextBtn = document.querySelector("[data-onboarding-next]");
  const prevBtn = document.querySelector("[data-onboarding-prev]");
  const indicator = document.querySelector("[data-onboarding-indicator]");
  if (!slides.length) return;

  let index = 0;

  function render() {
    slides.forEach((slide, idx) => {
      slide.hidden = idx !== index;
    });
    indicator.textContent = `${index + 1} / ${slides.length}`;
    prevBtn.disabled = index === 0;
    nextBtn.textContent = index === slides.length - 1 ? "Finish" : "Next";
  }

  nextBtn?.addEventListener("click", () => {
    if (index < slides.length - 1) {
      index += 1;
      render();
    } else {
      window.location.href = "dashboard_home.html";
    }
  });

  prevBtn?.addEventListener("click", () => {
    if (index > 0) {
      index -= 1;
      render();
    }
  });

  render();
}

function initTripHistory() {
  const list = document.querySelector("[data-trip-list]");
  const chips = document.querySelectorAll("[data-trip-filter]");
  if (!list) return;

  let activeFilter = "all";

  const render = (filter = activeFilter) => {
    activeFilter = filter;
    const items = AppState.trips.filter((trip) => filter === "all" || trip.category === filter);
    if (!items.length) {
      list.innerHTML = `<li class="list__item"><div class="empty">No trips match this filter.</div></li>`;
      return;
    }

    list.innerHTML = items
      .map((trip) => {
        const startLabel = trip.start ?? "Tap reader";
        const endLabel = trip.end ?? (trip.status === "Completed" ? "Gate exit" : "—");
        const label = trip.label ?? (trip.status === "Completed" ? "Tap out confirmed" : trip.status);
        const note = trip.note;
        const chips = [`<span class="chip">${startLabel} → ${endLabel}</span>`];
        if (label) chips.push(`<span class="chip">${label}</span>`);

        const fareValue = Math.abs(trip.fare ?? 0);
        const charged = trip.charged ?? true;
        const amountLabel = fareValue > 0 ? formatCurrency(charged ? -fareValue : fareValue) : "—";
        const chargeNote = !charged && fareValue > 0 ? `<span class="text-muted" style="font-size:0.78rem;">Not charged</span>` : "";
        const noteMarkup = note ? `<p class="text-muted">${note}</p>` : "";

        return `
        <li class="list__item" data-id="${trip.id}">
          <div class="row">
            <div>
              <strong>${trip.route}</strong>
              <p class="text-muted">${trip.date} • ${trip.time}</p>
              ${noteMarkup}
              <div class="chip-set">
                ${chips.join("")}
              </div>
            </div>
            <div class="stack" style="align-items:flex-end;gap:0.3rem;">
              <span class="badge ${trip.badge}">${trip.status}</span>
              <strong>${amountLabel}</strong>
              ${chargeNote}
            </div>
          </div>
          <button class="button button--ghost" data-action="report-issue">Report issue</button>
        </li>`;
      })
      .join("");
  };

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.setAttribute("data-active", "false"));
      chip.setAttribute("data-active", "true");
      render(chip.dataset.tripFilter);
    });
  });

  list.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action=report-issue]");
    if (!button) return;
    alert("We’ve logged your feedback. Support will contact you shortly.");
  });

  render();

  return () => render(activeFilter);
}

function initDashboard() {
  const cardVisual = document.querySelector("[data-dashboard-card-visual]");
  const routeList = document.querySelector("[data-dashboard-routes]");
  const notificationList = document.querySelector("[data-dashboard-notes]");

  const render = () => {
    const card = AppState.cards.find((c) => c.default) ?? AppState.cards[0];
    if (cardVisual) {
      cardVisual.innerHTML = virtualCardTemplate(card, { variant: "profile", showBalance: true, showCredit: true });
    }

    if (routeList) {
      routeList.innerHTML = AppState.routes
        .map(
          (route) => `
          <li class="list__item list__item--row">
            <span>${route.label}</span>
            <span class="badge ${route.badge}">${route.status}</span>
          </li>`
        )
        .join("");
    }

    if (notificationList) {
      const latest = AppState.notifications.slice(0, 3);
      notificationList.innerHTML = latest
        .map(
          (note) => `
          <li class="list__item">
            <strong>${note.title}</strong>
            <p class="text-muted">${note.message}</p>
            <span class="tag">${note.timestamp}</span>
          </li>`
        )
        .join("");
    }
  };

  render();
  return render;
}

function initTopUpReceiptPage() {
  const amountEl = document.querySelector("[data-receipt-amount]");
  const cardEl = document.querySelector("[data-receipt-card]");
  const whenEl = document.querySelector("[data-receipt-date]");
  const render = () => {
    const latestTopup = AppState.transactions.find((txn) => txn.type === "topup");
    if (!latestTopup) return;
    if (amountEl) amountEl.textContent = formatCurrency(latestTopup.amount);
    if (cardEl) cardEl.textContent = AppState.cards.find((c) => c.default)?.nickname ?? "Tap Card";
    if (whenEl) whenEl.textContent = latestTopup.date;
  };

  render();
  return render;
}

const handlers = {
  dashboard: initDashboard,
  "card-management": initCardManagement,
  tap: initTapSimulation,
  "qr-inspection": initQrCountdown,
  "fare-calculator": initFareCalculator,
  notifications: initNotifications,
  transactions: initTransactions,
  "payment-methods": initPaymentMethods,
  trips: initTripHistory,
  passes: initPasses,
  "student-verification": initStudentVerification,
  "report-lost": initLostCardReport,
  settings: initSettingsPage,
  onboarding: initOnboarding,
  "topup-receipt": initTopUpReceiptPage,
  profile: initProfile,
  topup: initTopUpPage,
};

let unsubscribeRender = null;

function initPage() {
  applyTheme(AppState.preferences.theme);
  initReducedMotionMeta();
  highlightNav();
  initModals();
  const page = document.body.dataset.page;
  const initializer = handlers[page];
  const render = initializer ? initializer() : null;
  unsubscribeRender?.();
  unsubscribeRender = null;
  if (typeof render === "function") {
    unsubscribeRender = subscribe(() => {
      render();
    });
  }
}

document.addEventListener("DOMContentLoaded", initPage);

window.addEventListener("beforeunload", () => {
  unsubscribeRender?.();
});
        const noteMarkup = note ? `<p class="text-muted">${note}</p>` : "";
