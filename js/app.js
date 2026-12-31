/* ============================================================
   Faris Car Rentals Site — Search, Booking & Payment Engine
   Client-side state persisted in localStorage.
   ============================================================ */

(function () {
  "use strict";

  const STORAGE_KEY = "faris_car_rentals_state_v1";
  const CONFIG = window.FCR_CONFIG;
  const CARS = window.FCR_CARS;

  function toIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function addDays(isoStr, days) {
    const d = new Date(`${isoStr}T00:00:00`);
    d.setDate(d.getDate() + days);
    return toIsoDate(d);
  }

  function defaultDates() {
    const start = new Date();
    start.setDate(start.getDate() + 1);
    const end = new Date(start);
    end.setDate(end.getDate() + 2);
    return {
      pickupDate: toIsoDate(start),
      returnDate: toIsoDate(end)
    };
  }

  function calcDays(pickupIso, returnIso) {
    const a = new Date(`${pickupIso}T00:00:00`);
    const b = new Date(`${returnIso}T00:00:00`);
    const diff = Math.round((b - a) / 86400000);
    return Math.max(1, diff);
  }

  function formatDisplayDate(isoStr) {
    const d = new Date(`${isoStr}T00:00:00`);
    return d.toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function makeDefaultState() {
    const { pickupDate, returnDate } = defaultDates();
    return {
      currency: "MYR",
      category: "All",
      minSeats: 0,
      sort: "featured",
      search: "",
      pickupLocation: CONFIG.locations[0],
      pickupDate,
      returnDate,
      bookings: []
    };
  }

  let state = loadState();

  // Ephemeral booking modal state
  let booking = {
    carId: null,
    step: 1, // 1: Trip & Add-ons, 2: Driver, 3: Payment, "processing", 4: Voucher
    pickupLocation: state.pickupLocation,
    returnLocation: state.pickupLocation,
    pickupDate: state.pickupDate,
    returnDate: state.returnDate,
    addonIds: [],
    promoCode: null,
    promoError: "",
    paymentMethod: "card", // card | fpx | qr | counter
    qrRef: "",
    qrSecondsLeft: 300,
    qrTimerId: null,
    lastVoucher: null,
    driver: {
      fullName: "",
      email: "",
      phone: "",
      idNumber: "",
      licenseNo: "",
      flightNo: "",
      cardNumber: "",
      cardName: "",
      cardExpiry: "",
      cardCvv: "",
      fpxBank: CONFIG.fpxBanks[0]
    },
    errors: {}
  };

  let activeOverlay = null;
  const els = {};

  function cacheElements() {
    const ids = [
      "currencySelect",
      "openBookingsBtn",
      "bookingsCountBadge",
      "tripSearchForm",
      "searchPickupLoc",
      "searchPickupDate",
      "searchReturnDate",
      "heroDurationPill",
      "metricFleetCount",
      "tripContextLine",
      "fleetCountLabel",
      "categoryTabs",
      "carSearchInput",
      "seatsFilter",
      "sortSelect",
      "fleetGrid",
      "fleetEmptyState",
      "resetFiltersBtn",
      "footerBookingsBtn",
      "footerResetDemoBtn",
      "yearNow",
      "globalBackdrop",
      "carModal",
      "carModalContent",
      "bookingModal",
      "bookingModalTitle",
      "bookingStepper",
      "bookingBody",
      "bookingsDrawer",
      "bookingsDrawerBody",
      "toastRegion"
    ];
    ids.forEach((id) => {
      els[id] = document.getElementById(id);
    });
  }

  /* ---------- Persistence & Helpers ---------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return makeDefaultState();
      const parsed = JSON.parse(raw);
      const base = makeDefaultState();
      return {
        ...base,
        ...parsed,
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : []
      };
    } catch {
      return makeDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  function escapeHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMoney(amountMYR) {
    const cur = CONFIG.currencies[state.currency] || CONFIG.currencies.MYR;
    return `${cur.symbol}${(amountMYR * cur.rate).toFixed(2)}`;
  }

  function getCar(id) {
    return CARS.find((c) => c.id === id) || null;
  }

  function datesOverlap(startA, endA, startB, endB) {
    return startA < endB && endA > startB;
  }

  function isCarBooked(carId, pickupIso, returnIso) {
    return state.bookings.some(
      (b) =>
        b.status !== "Cancelled" &&
        b.carId === carId &&
        datesOverlap(pickupIso, returnIso, b.pickupDate, b.returnDate)
    );
  }

  function computeBookingTotals(car, days, addonIds, promoCode) {
    const baseMYR = car.pricePerDayMYR * days;
    const selectedAddons = CONFIG.addons.filter((a) => addonIds.includes(a.id));
    const addonsMYR = selectedAddons.reduce(
      (sum, a) => sum + (a.perDay ? a.priceMYR * days : a.priceMYR),
      0
    );

    let discountMYR = 0;
    let appliedPromo = null;
    if (promoCode && CONFIG.promoCodes[promoCode]) {
      const p = CONFIG.promoCodes[promoCode];
      if (baseMYR + addonsMYR >= p.minMYR) {
        appliedPromo = { code: promoCode, ...p };
        discountMYR =
          p.type === "percent" ? (baseMYR * p.value) / 100 : Math.min(p.value, baseMYR + addonsMYR);
      }
    }

    const totalMYR = Math.max(0, baseMYR + addonsMYR - discountMYR);
    return {
      days,
      baseMYR,
      selectedAddons,
      addonsMYR,
      discountMYR,
      appliedPromo,
      totalMYR,
      depositMYR: car.depositMYR
    };
  }

  function showToast(msg, type = "info") {
    const el = document.createElement("div");
    el.className = `toast ${type === "ok" ? "ok" : type === "err" ? "err" : ""}`;
    el.textContent = msg;
    els.toastRegion.appendChild(el);
    window.setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s ease";
      window.setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function genBookingId() {
    return `FCR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function genQrRef() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "FCR";
    for (let i = 0; i < 7; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function formatCardNumber(val) {
    return val.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  }

  function detectCardBrand(num) {
    const d = num.replace(/\D/g, "");
    if (/^4/.test(d)) return "VISA";
    if (/^(5[1-5]|2[2-7])/.test(d)) return "MASTERCARD";
    if (/^3[47]/.test(d)) return "AMEX";
    return "CARD";
  }

  function formatExpiry(val) {
    const d = val.replace(/\D/g, "").slice(0, 4);
    return d.length >= 3 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  }

  /* ---------- Overlay Control ---------- */
  function openOverlay(name) {
    closeAllOverlays(false);
    activeOverlay = name;
    els.globalBackdrop.hidden = false;
    els[name].hidden = false;
    document.body.classList.add("no-scroll");
  }

  function closeAllOverlays(stopTimer = true) {
    if (stopTimer) stopQrTimer();
    ["carModal", "bookingModal", "bookingsDrawer"].forEach((id) => {
      if (els[id]) els[id].hidden = true;
    });
    els.globalBackdrop.hidden = true;
    document.body.classList.remove("no-scroll");
    activeOverlay = null;
  }

  function stopQrTimer() {
    if (booking.qrTimerId) {
      clearInterval(booking.qrTimerId);
      booking.qrTimerId = null;
    }
  }

  function startQrTimer() {
    stopQrTimer();
    booking.qrSecondsLeft = 300;
    booking.qrTimerId = setInterval(() => {
      booking.qrSecondsLeft -= 1;
      if (booking.qrSecondsLeft <= 0) {
        booking.qrSecondsLeft = 300;
        booking.qrRef = genQrRef();
      }
      const el = document.getElementById("qrCountdown");
      if (el) {
        const m = String(Math.floor(booking.qrSecondsLeft / 60)).padStart(2, "0");
        const s = String(booking.qrSecondsLeft % 60).padStart(2, "0");
        el.textContent = `${m}:${s}`;
      }
    }, 1000);
  }

  /* ---------- Render Chrome & Search Bar ---------- */
  function renderChrome() {
    els.currencySelect.value = state.currency;
    const activeBookings = state.bookings.filter((b) => b.status !== "Cancelled").length;
    els.bookingsCountBadge.textContent = String(activeBookings);
    els.bookingsCountBadge.hidden = activeBookings === 0;

    els.searchPickupLoc.innerHTML = CONFIG.locations
      .map(
        (loc) => `<option value="${escapeHtml(loc)}" ${state.pickupLocation === loc ? "selected" : ""}>${escapeHtml(loc)}</option>`
      )
      .join("");

    els.searchPickupDate.min = toIsoDate(new Date());
    els.searchPickupDate.value = state.pickupDate;
    els.searchReturnDate.min = addDays(state.pickupDate, 1);
    if (state.returnDate <= state.pickupDate) {
      state.returnDate = addDays(state.pickupDate, 1);
    }
    els.searchReturnDate.value = state.returnDate;

    const days = calcDays(state.pickupDate, state.returnDate);
    els.heroDurationPill.textContent = `${days} day${days === 1 ? "" : "s"}`;
    els.metricFleetCount.textContent = `${CARS.length} Vehicles`;
    els.tripContextLine.textContent = `Showing rates for ${days} day${days === 1 ? "" : "s"} • ${state.pickupLocation}`;
  }

  /* ---------- Render Fleet Grid ---------- */
  function getFilteredCars() {
    const q = state.search.trim().toLowerCase();
    const list = CARS.filter((car) => {
      if (state.category !== "All" && car.category !== state.category) return false;
      if (state.minSeats > 0 && car.seats < state.minSeats) return false;
      if (q) {
        const hay = `${car.brand} ${car.model} ${car.category} ${car.fuel} ${car.transmission} ${car.colorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (state.sort) {
      case "price-asc":
        list.sort((a, b) => a.pricePerDayMYR - b.pricePerDayMYR);
        break;
      case "price-desc":
        list.sort((a, b) => b.pricePerDayMYR - a.pricePerDayMYR);
        break;
      case "seats-desc":
        list.sort((a, b) => b.seats - a.seats || a.pricePerDayMYR - b.pricePerDayMYR);
        break;
      default:
        list.sort((a, b) => a.featuredRank - b.featuredRank);
    }
    return list;
  }

  function renderFleet() {
    els.categoryTabs.querySelectorAll(".tab").forEach((tab) => {
      const active = tab.dataset.category === state.category;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    els.seatsFilter.value = String(state.minSeats);
    els.sortSelect.value = state.sort;
    if (els.carSearchInput.value !== state.search) els.carSearchInput.value = state.search;

    const cars = getFilteredCars();
    const days = calcDays(state.pickupDate, state.returnDate);
    els.fleetCountLabel.textContent = `${cars.length} car${cars.length === 1 ? "" : "s"} found`;

    if (cars.length === 0) {
      els.fleetGrid.innerHTML = "";
      els.fleetEmptyState.hidden = false;
      return;
    }

    els.fleetEmptyState.hidden = true;
    els.fleetGrid.innerHTML = cars
      .map((car) => {
        const booked = isCarBooked(car.id, state.pickupDate, state.returnDate);
        const tripTotal = car.pricePerDayMYR * days;
        return `
          <article class="car-card ${booked ? "is-unavailable" : ""}" data-car-id="${escapeHtml(car.id)}">
            <div class="car-stage" data-action="view" data-id="${escapeHtml(car.id)}" role="button" tabindex="0" aria-label="View ${escapeHtml(car.brand)} ${escapeHtml(car.model)}">
              <div class="car-badges">
                <span class="pill pill-category">${escapeHtml(car.category)} • ${car.year}</span>
                <span class="pill ${booked ? "pill-booked" : "pill-available"}">${booked ? "Booked for Dates" : "Available"}</span>
              </div>
              ${window.renderCarSvg(car)}
            </div>
            <div class="car-body">
              <div class="car-head">
                <div>
                  <span class="car-brand">${escapeHtml(car.brand)}</span>
                  <h3 class="car-title" data-action="view" data-id="${escapeHtml(car.id)}">${escapeHtml(car.model)}</h3>
                </div>
                <span class="car-rating" title="Customer rating">★ ${car.rating.toFixed(1)}</span>
              </div>

              <div class="car-specs">
                <span class="spec-item">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="7" r="3"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>
                  ${car.seats} Seats
                </span>
                <span class="spec-item">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>
                  ${escapeHtml(car.transmission)}
                </span>
                <span class="spec-item">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 22V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v18M13 10h2a2 2 0 0 1 2 2v5a2 2 0 0 0 4 0V9l-3-3"/></svg>
                  ${escapeHtml(car.fuel)}
                </span>
                <span class="spec-item">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  ${escapeHtml(car.luggage)}
                </span>
              </div>

              <div class="car-price-row">
                <div class="price-daily">
                  <strong>${formatMoney(car.pricePerDayMYR)}</strong>
                  <span>/ day</span>
                </div>
                <div class="price-trip">
                  ${days} day${days === 1 ? "" : "s"} est.
                  <strong>${formatMoney(tripTotal)}</strong>
                </div>
              </div>

              <div class="car-actions">
                <button type="button" class="btn ${booked ? "btn-secondary" : "btn-primary"} btn-sm" data-action="book" data-id="${escapeHtml(car.id)}">
                  ${booked ? "Pick Other Dates" : "Select & Book"}
                </button>
                <button type="button" class="btn btn-ghost btn-sm" data-action="view" data-id="${escapeHtml(car.id)}">
                  View
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* ---------- Car Detail Modal ---------- */
  function openCarDetail(carId) {
    const car = getCar(carId);
    if (!car) return;
    const days = calcDays(state.pickupDate, state.returnDate);
    const booked = isCarBooked(car.id, state.pickupDate, state.returnDate);

    const specsHtml = Object.entries(car.specs)
      .map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`)
      .join("");

    const featuresHtml = car.features
      .map((f) => `<span class="feature-chip">✓ ${escapeHtml(f)}</span>`)
      .join("");

    els.carModalContent.innerHTML = `
      <div class="detail-visual-pane">
        <div class="car-badges" style="position:static;">
          <span class="pill pill-category">${escapeHtml(car.category)} • ${car.year}</span>
          <span class="pill ${booked ? "pill-booked" : "pill-available"}">${booked ? "Booked for Dates" : "Available"}</span>
        </div>
        <div class="detail-car-stage">${window.renderCarSvg(car)}</div>
        <div>
          <div class="detail-color-bar" style="margin-bottom:12px;">
            <span><span class="swatch" style="background:${escapeHtml(car.colorPrimary)};"></span><strong>${escapeHtml(car.colorName)}</strong></span>
            <span style="color:var(--muted);">★ ${car.rating.toFixed(1)} rating</span>
          </div>
          <div class="detail-features">${featuresHtml}</div>
        </div>
      </div>

      <div class="detail-info-pane">
        <div>
          <p class="section-eyebrow" style="margin-bottom:4px;">${escapeHtml(car.brand)} • ${car.seats} Seats • ${escapeHtml(car.transmission)}</p>
          <h2 id="carModalTitle">${escapeHtml(car.model)}</h2>
        </div>

        <p class="detail-desc">${escapeHtml(car.description)}</p>

        <dl class="specs-table">
          ${specsHtml}
          <div><dt>Fuel Type</dt><dd>${escapeHtml(car.fuel)}</dd></div>
          <div><dt>Security Deposit</dt><dd>${formatMoney(car.depositMYR)} (refundable)</dd></div>
        </dl>

        <div class="rate-preview-box">
          <div>
            <strong>${formatMoney(car.pricePerDayMYR)}</strong>
            <span>per day • Free cancellation</span>
          </div>
          <div style="text-align:right;">
            <strong>${formatMoney(car.pricePerDayMYR * days)}</strong>
            <span>${days} day${days === 1 ? "" : "s"} selected total</span>
          </div>
        </div>

        <button type="button" class="btn btn-primary btn-lg btn-block" id="detailBookBtn">
          ${booked ? "Book with Different Dates" : "Select & Book This Car"}
        </button>
      </div>
    `;

    document.getElementById("detailBookBtn").addEventListener("click", () => {
      startBooking(car.id);
    });

    openOverlay("carModal");
  }

  /* ---------- Booking Flow ---------- */
  function startBooking(carId) {
    const car = getCar(carId);
    if (!car) return;
    booking.carId = carId;
    booking.step = 1;
    booking.pickupLocation = state.pickupLocation;
    booking.returnLocation = state.pickupLocation;
    booking.pickupDate = state.pickupDate;
    booking.returnDate = state.returnDate;
    booking.addonIds = [];
    booking.promoCode = null;
    booking.promoError = "";
    booking.errors = {};
    booking.lastVoucher = null;
    booking.qrRef = genQrRef();
    renderBooking();
    openOverlay("bookingModal");
  }

  function updateStepper() {
    const cur = booking.step === "processing" ? 3 : booking.step;
    els.bookingStepper.querySelectorAll(".step").forEach((li) => {
      const n = Number(li.dataset.step);
      li.classList.toggle("is-active", n === cur);
      li.classList.toggle("is-done", n < cur);
    });
  }

  function renderSidebar(car, totals) {
    const addonLines = totals.selectedAddons
      .map((a) => {
        const amt = a.perDay ? a.priceMYR * totals.days : a.priceMYR;
        return `<div><dt>${escapeHtml(a.name)}</dt><dd>${formatMoney(amt)}</dd></div>`;
      })
      .join("");

    return `
      <aside class="booking-sidebar">
        <div class="sidebar-car-preview">${window.renderCarSvg(car)}</div>
        <h4 class="sidebar-car-title">${escapeHtml(car.brand)} ${escapeHtml(car.model)}</h4>
        <p class="sidebar-car-meta">${totals.days} day${totals.days === 1 ? "" : "s"} • ${escapeHtml(booking.pickupLocation)}</p>

        ${
          booking.step === 3
            ? `
              <div class="promo-box">
                <input id="bkPromoInput" type="text" placeholder="Promo (DRIVE10)" autocomplete="off" />
                <button type="button" class="btn btn-secondary btn-sm" id="bkApplyPromoBtn">Apply</button>
              </div>
              ${booking.promoError ? `<p class="promo-msg err">${escapeHtml(booking.promoError)}</p>` : ""}
              ${totals.appliedPromo ? `<p class="promo-msg ok">Applied ${escapeHtml(totals.appliedPromo.code)} (${escapeHtml(totals.appliedPromo.description)}) <button type="button" class="text-link" id="bkRemovePromoBtn" style="margin-left:4px;">Remove</button></p>` : ""}
            `
            : ""
        }

        <dl class="summary-lines">
          <div>
            <dt>${formatMoney(car.pricePerDayMYR)} × ${totals.days} day${totals.days === 1 ? "" : "s"}</dt>
            <dd>${formatMoney(totals.baseMYR)}</dd>
          </div>
          ${addonLines}
          ${
            totals.discountMYR > 0
              ? `<div><dt>Promo (${escapeHtml(totals.appliedPromo.code)})</dt><dd class="discount-val">-${formatMoney(totals.discountMYR)}</dd></div>`
              : ""
          }
          <div class="summary-total">
            <dt>Total Due</dt>
            <dd>${formatMoney(totals.totalMYR)}</dd>
          </div>
        </dl>

        <p class="deposit-note">
          Refundable security deposit of <strong>${formatMoney(totals.depositMYR)}</strong> is collected at pickup and returned after inspection.
        </p>
      </aside>
    `;
  }

  function renderBooking() {
    updateStepper();
    if (booking.step === "processing") {
      stopQrTimer();
      els.bookingBody.innerHTML = `
        <div class="processing-view">
          <div class="spinner" aria-hidden="true"></div>
          <h3>Confirming your booking &amp; payment...</h3>
          <p>Reserving your vehicle with ${escapeHtml(getPayMethodLabel(booking.paymentMethod))}.</p>
        </div>
      `;
      return;
    }

    if (booking.step === 4 && booking.lastVoucher) {
      stopQrTimer();
      renderVoucher(booking.lastVoucher);
      return;
    }

    const car = getCar(booking.carId);
    if (!car) return;
    const days = calcDays(booking.pickupDate, booking.returnDate);
    const totals = computeBookingTotals(car, days, booking.addonIds, booking.promoCode);
    els.bookingModalTitle.textContent = `Book ${car.brand} ${car.model}`;

    if (booking.step === 1) {
      stopQrTimer();
      renderStepTrip(car, totals);
    } else if (booking.step === 2) {
      stopQrTimer();
      renderStepDriver(car, totals);
    } else {
      renderStepPayment(car, totals);
    }
  }

  function renderStepTrip(car, totals) {
    const booked = isCarBooked(car.id, booking.pickupDate, booking.returnDate);
    const locOptions = (selected) =>
      CONFIG.locations
        .map(
          (loc) => `<option value="${escapeHtml(loc)}" ${selected === loc ? "selected" : ""}>${escapeHtml(loc)}</option>`
        )
        .join("");

    const addonsHtml = CONFIG.addons
      .map((a) => {
        const checked = booking.addonIds.includes(a.id);
        const label = a.perDay ? `${formatMoney(a.priceMYR)}/day` : `${formatMoney(a.priceMYR)}/trip`;
        return `
          <label class="addon-row ${checked ? "is-selected" : ""}">
            <div class="addon-left">
              <input type="checkbox" data-addon-id="${escapeHtml(a.id)}" ${checked ? "checked" : ""} />
              <div>
                <strong>${escapeHtml(a.name)}</strong>
                <span>${escapeHtml(a.desc)}</span>
              </div>
            </div>
            <span class="addon-price">+${label}</span>
          </label>
        `;
      })
      .join("");

    els.bookingBody.innerHTML = `
      <div class="booking-grid">
        <form class="booking-main" id="bkTripForm" novalidate>
          <h3>Trip Dates &amp; Optional Add-ons</h3>
          <p class="booking-sub">Confirm your pickup schedule and customize your rental.</p>

          ${
            booked
              ? `<p class="promo-msg err" style="padding:10px 12px;background:var(--danger-soft);border-radius:8px;">This car is already booked for these dates. Please choose different dates to continue.</p>`
              : ""
          }

          <div class="form-grid">
            <div class="form-field">
              <label for="bkPickupLoc">Pickup Location</label>
              <select id="bkPickupLoc">${locOptions(booking.pickupLocation)}</select>
            </div>
            <div class="form-field">
              <label for="bkReturnLoc">Return Location</label>
              <select id="bkReturnLoc">${locOptions(booking.returnLocation)}</select>
            </div>
            <div class="form-field">
              <label for="bkPickupDate">Pickup Date</label>
              <input id="bkPickupDate" type="date" min="${toIsoDate(new Date())}" value="${booking.pickupDate}" />
            </div>
            <div class="form-field">
              <label for="bkReturnDate">Return Date</label>
              <input id="bkReturnDate" type="date" min="${addDays(booking.pickupDate, 1)}" value="${booking.returnDate}" />
            </div>
          </div>

          <h4 style="margin:22px 0 6px;font-size:0.84rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--muted);">Optional Add-ons</h4>
          <div class="addons-list">${addonsHtml}</div>

          <div class="booking-actions">
            <button type="button" class="btn btn-ghost" data-close-overlay>Cancel</button>
            <button type="submit" class="btn btn-primary btn-lg" ${booked ? "disabled" : ""}>Continue to Driver Details →</button>
          </div>
        </form>
        ${renderSidebar(car, totals)}
      </div>
    `;

    document.getElementById("bkPickupLoc").addEventListener("change", (e) => {
      booking.pickupLocation = e.target.value;
      renderBooking();
    });
    document.getElementById("bkReturnLoc").addEventListener("change", (e) => {
      booking.returnLocation = e.target.value;
    });
    document.getElementById("bkPickupDate").addEventListener("change", (e) => {
      booking.pickupDate = e.target.value;
      if (booking.returnDate <= booking.pickupDate) {
        booking.returnDate = addDays(booking.pickupDate, 1);
      }
      renderBooking();
    });
    document.getElementById("bkReturnDate").addEventListener("change", (e) => {
      if (e.target.value <= booking.pickupDate) {
        booking.returnDate = addDays(booking.pickupDate, 1);
      } else {
        booking.returnDate = e.target.value;
      }
      renderBooking();
    });

    els.bookingBody.querySelectorAll("[data-addon-id]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.dataset.addonId;
        if (cb.checked && !booking.addonIds.includes(id)) booking.addonIds.push(id);
        if (!cb.checked) booking.addonIds = booking.addonIds.filter((x) => x !== id);
        renderBooking();
      });
    });

    els.bookingBody.querySelector("[data-close-overlay]").addEventListener("click", () => closeAllOverlays());

    document.getElementById("bkTripForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (isCarBooked(car.id, booking.pickupDate, booking.returnDate)) return;
      booking.step = 2;
      booking.errors = {};
      renderBooking();
    });
  }

  function renderStepDriver(car, totals) {
    const d = booking.driver;
    const err = booking.errors;

    els.bookingBody.innerHTML = `
      <div class="booking-grid">
        <form class="booking-main" id="bkDriverForm" novalidate>
          <h3>Driver Details</h3>
          <p class="booking-sub">Enter the primary driver's information for the rental agreement.</p>

          <div class="form-grid">
            <div class="form-field full ${err.fullName ? "has-error" : ""}">
              <label for="drFullName">Full Name (as per IC / Passport) *</label>
              <input id="drFullName" type="text" placeholder="e.g. Faris Irfan" value="${escapeHtml(d.fullName)}" autocomplete="name" />
              ${err.fullName ? `<span class="field-error">${escapeHtml(err.fullName)}</span>` : ""}
            </div>

            <div class="form-field ${err.email ? "has-error" : ""}">
              <label for="drEmail">Email Address *</label>
              <input id="drEmail" type="email" placeholder="faris@example.com" value="${escapeHtml(d.email)}" autocomplete="email" />
              ${err.email ? `<span class="field-error">${escapeHtml(err.email)}</span>` : ""}
            </div>

            <div class="form-field ${err.phone ? "has-error" : ""}">
              <label for="drPhone">Phone Number *</label>
              <input id="drPhone" type="tel" placeholder="012-345 6789" value="${escapeHtml(d.phone)}" autocomplete="tel" />
              ${err.phone ? `<span class="field-error">${escapeHtml(err.phone)}</span>` : ""}
            </div>

            <div class="form-field ${err.idNumber ? "has-error" : ""}">
              <label for="drIdNumber">IC / Passport No. *</label>
              <input id="drIdNumber" type="text" placeholder="990101-10-5432" value="${escapeHtml(d.idNumber)}" />
              ${err.idNumber ? `<span class="field-error">${escapeHtml(err.idNumber)}</span>` : ""}
            </div>

            <div class="form-field ${err.licenseNo ? "has-error" : ""}">
              <label for="drLicense">Driver's License No. *</label>
              <input id="drLicense" type="text" placeholder="D-9823412" value="${escapeHtml(d.licenseNo)}" />
              ${err.licenseNo ? `<span class="field-error">${escapeHtml(err.licenseNo)}</span>` : ""}
            </div>

            <div class="form-field full">
              <label for="drFlight">Flight Number (optional, for airport pickups)</label>
              <input id="drFlight" type="text" placeholder="e.g. AK 5112" value="${escapeHtml(d.flightNo)}" />
            </div>
          </div>

          <div class="booking-actions">
            <button type="button" class="btn btn-ghost" id="bkBackTripBtn">← Back</button>
            <button type="submit" class="btn btn-primary btn-lg">Continue to Payment →</button>
          </div>
        </form>
        ${renderSidebar(car, totals)}
      </div>
    `;

    const bind = (id, key) => {
      document.getElementById(id).addEventListener("input", (e) => {
        booking.driver[key] = e.target.value;
      });
    };
    bind("drFullName", "fullName");
    bind("drEmail", "email");
    bind("drPhone", "phone");
    bind("drIdNumber", "idNumber");
    bind("drLicense", "licenseNo");
    bind("drFlight", "flightNo");

    document.getElementById("bkBackTripBtn").addEventListener("click", () => {
      booking.step = 1;
      booking.errors = {};
      renderBooking();
    });

    document.getElementById("bkDriverForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const errObj = {};
      if (!d.fullName.trim()) errObj.fullName = "Full name is required.";
      if (!d.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) errObj.email = "Enter a valid email.";
      if (d.phone.replace(/\D/g, "").length < 8) errObj.phone = "Enter a valid phone number.";
      if (!d.idNumber.trim()) errObj.idNumber = "IC or passport number is required.";
      if (!d.licenseNo.trim()) errObj.licenseNo = "Driver's license number is required.";
      booking.errors = errObj;
      if (Object.keys(errObj).length === 0) {
        booking.step = 3;
        if (!booking.driver.cardName) booking.driver.cardName = booking.driver.fullName;
      }
      renderBooking();
    });
  }

  function getPayMethodLabel(method) {
    if (method === "card") return "Credit / Debit Card";
    if (method === "fpx") return `FPX (${booking.driver.fpxBank})`;
    if (method === "qr") return "DuitNow QR / E-Wallet";
    return "Pay at Pickup Counter";
  }

  function generateQrSvg() {
    const size = 21;
    let rects = "";
    const isFinder = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
    const drawFinder = (sr, sc) => {
      rects += `<rect x="${sc}" y="${sr}" width="7" height="7" rx="0.8" fill="#0E141B"/>`;
      rects += `<rect x="${sc + 1}" y="${sr + 1}" width="5" height="5" rx="0.4" fill="#FFFFFF"/>`;
      rects += `<rect x="${sc + 2}" y="${sr + 2}" width="3" height="3" rx="0.3" fill="#0E141B"/>`;
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);
    let seed = 7331;
    for (let i = 0; i < booking.qrRef.length; i++) seed = (seed * 31 + booking.qrRef.charCodeAt(i)) % 99991;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isFinder(r, c)) continue;
        if ((r === 7 && (c < 8 || c >= size - 8)) || (c === 7 && (r < 8 || r >= size - 8))) continue;
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        if (seed % 10 < 5) rects += `<rect x="${c}" y="${r}" width="0.92" height="0.92" rx="0.15" fill="#0E141B"/>`;
      }
    }
    return `<svg viewBox="0 0 ${size} ${size}" width="132" height="132" role="img" aria-label="Demo DuitNow QR">${rects}</svg>`;
  }

  function renderStepPayment(car, totals) {
    const d = booking.driver;
    const err = booking.errors;
    const method = booking.paymentMethod;

    const tabs = [
      { id: "card", title: "Card", sub: "Visa / Mastercard", icon: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>` },
      { id: "fpx", title: "FPX Banking", sub: "Malaysian online bank", icon: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M2 18h20M12 3l9 5H3l9-5Z"/></svg>` },
      { id: "qr", title: "DuitNow QR", sub: "Scan & pay e-wallet", icon: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/></svg>` },
      { id: "counter", title: "Pay at Counter", sub: "Reserve now, pay pickup", icon: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>` }
    ];

    let panelHtml = "";
    if (method === "card") {
      stopQrTimer();
      panelHtml = `
        <div class="card-preview-wrap">
          <div class="card-visual" id="bkCardVisual">
            <div class="card-face">
              <div class="card-top">
                <div class="card-chip"></div>
                <strong id="bkCardBrand">${detectCardBrand(d.cardNumber)}</strong>
              </div>
              <div class="card-num-disp" id="bkCardNumDisp">${escapeHtml(d.cardNumber || "•••• •••• •••• ••••")}</div>
              <div class="card-bottom">
                <div><small>Card Holder</small><strong id="bkCardNameDisp">${escapeHtml(d.cardName || d.fullName || "YOUR NAME")}</strong></div>
                <div><small>Expires</small><strong id="bkCardExpDisp">${escapeHtml(d.cardExpiry || "MM/YY")}</strong></div>
              </div>
            </div>
            <div class="card-face card-back">
              <div class="card-stripe"></div>
              <div class="card-cvv-bar"><span>CVV</span><strong id="bkCardCvvDisp">${escapeHtml(d.cardCvv || "•••")}</strong></div>
            </div>
          </div>
        </div>
        <div class="form-grid">
          <div class="form-field full ${err.cardNumber ? "has-error" : ""}">
            <label for="bkCardNum">Card Number *</label>
            <input id="bkCardNum" type="text" inputmode="numeric" placeholder="4532 8910 2345 6789" value="${escapeHtml(d.cardNumber)}" maxlength="19" />
            ${err.cardNumber ? `<span class="field-error">${escapeHtml(err.cardNumber)}</span>` : ""}
          </div>
          <div class="form-field full ${err.cardName ? "has-error" : ""}">
            <label for="bkCardName">Name on Card *</label>
            <input id="bkCardName" type="text" value="${escapeHtml(d.cardName || d.fullName)}" />
            ${err.cardName ? `<span class="field-error">${escapeHtml(err.cardName)}</span>` : ""}
          </div>
          <div class="form-field ${err.cardExpiry ? "has-error" : ""}">
            <label for="bkCardExp">Expiry (MM/YY) *</label>
            <input id="bkCardExp" type="text" inputmode="numeric" placeholder="08/29" value="${escapeHtml(d.cardExpiry)}" maxlength="5" />
            ${err.cardExpiry ? `<span class="field-error">${escapeHtml(err.cardExpiry)}</span>` : ""}
          </div>
          <div class="form-field ${err.cardCvv ? "has-error" : ""}">
            <label for="bkCardCvv">CVV *</label>
            <input id="bkCardCvv" type="text" inputmode="numeric" placeholder="123" value="${escapeHtml(d.cardCvv)}" maxlength="4" />
            ${err.cardCvv ? `<span class="field-error">${escapeHtml(err.cardCvv)}</span>` : ""}
          </div>
        </div>
      `;
    } else if (method === "fpx") {
      stopQrTimer();
      panelHtml = `
        <div class="info-panel">
          <div class="form-field">
            <label for="bkFpxBank">Select Bank (FPX)</label>
            <select id="bkFpxBank">
              ${CONFIG.fpxBanks.map((b) => `<option value="${escapeHtml(b)}" ${d.fpxBank === b ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}
            </select>
          </div>
          <p style="margin:12px 0 0;font-size:0.83rem;">
            Simulates instant FPX payment of <strong>${formatMoney(totals.totalMYR)}</strong> to <strong>Faris Car Rentals Site</strong>. No banking credentials required in demo mode.
          </p>
        </div>
      `;
    } else if (method === "qr") {
      const m = String(Math.floor(booking.qrSecondsLeft / 60)).padStart(2, "0");
      const s = String(booking.qrSecondsLeft % 60).padStart(2, "0");
      panelHtml = `
        <div class="qr-panel">
          <div class="qr-frame">
            <span>DuitNow QR (Demo)</span>
            ${generateQrSvg()}
          </div>
          <div>
            <h4 style="margin:0 0 6px;font-family:var(--font-display);">Scan with any banking / e-wallet app</h4>
            <p style="margin:0;font-size:0.84rem;color:var(--ink-soft);">Pay exactly <strong>${formatMoney(totals.totalMYR)}</strong>, then press Confirm below to issue your booking voucher.</p>
            <div class="qr-meta">
              <span class="qr-ref">Ref: ${escapeHtml(booking.qrRef)}</span>
              <button type="button" class="text-link" id="bkCopyQrRef">Copy</button>
              <span class="qr-timer">Expires in <span id="qrCountdown">${m}:${s}</span></span>
            </div>
          </div>
        </div>
      `;
      startQrTimer();
    } else {
      stopQrTimer();
      panelHtml = `
        <div class="info-panel">
          <p style="margin:0 0 6px;"><strong>Reserve Now, Pay at Pickup Counter</strong></p>
          <p style="margin:0;font-size:0.84rem;">Your ${escapeHtml(car.brand)} ${escapeHtml(car.model)} will be held for <strong>${formatDisplayDate(booking.pickupDate)}</strong> at <strong>${escapeHtml(booking.pickupLocation)}</strong>. Pay <strong>${formatMoney(totals.totalMYR)}</strong> plus the refundable deposit upon key handover.</p>
        </div>
      `;
    }

    const ctaText =
      method === "counter"
        ? `Confirm Reservation (${formatMoney(totals.totalMYR)})`
        : method === "qr"
        ? `I've Paid — Issue Voucher (${formatMoney(totals.totalMYR)})`
        : `Pay ${formatMoney(totals.totalMYR)} & Book`;

    els.bookingBody.innerHTML = `
      <div class="booking-grid">
        <form class="booking-main" id="bkPayForm" novalidate>
          <h3>Complete Payment</h3>
          <p class="booking-sub">Simulated payment gateway — no real charges are made.</p>

          <div class="pay-methods" role="tablist">
            ${tabs
              .map(
                (t) => `
              <button type="button" class="pay-tab ${method === t.id ? "is-active" : ""}" data-pay-method="${t.id}" role="tab" aria-selected="${method === t.id}">
                <span class="pay-tab-icon">${t.icon}</span>
                <span><strong>${escapeHtml(t.title)}</strong><small>${escapeHtml(t.sub)}</small></span>
              </button>
            `
              )
              .join("")}
          </div>

          ${panelHtml}

          <div class="booking-actions">
            <button type="button" class="btn btn-ghost" id="bkBackDriverBtn">← Back to Driver</button>
            <button type="submit" class="btn btn-primary btn-lg">${ctaText}</button>
          </div>
        </form>
        ${renderSidebar(car, totals)}
      </div>
    `;

    // Bind promo controls inside sidebar
    const applyBtn = document.getElementById("bkApplyPromoBtn");
    if (applyBtn) {
      applyBtn.addEventListener("click", () => {
        const code = document.getElementById("bkPromoInput").value.trim().toUpperCase();
        const promo = CONFIG.promoCodes[code];
        if (!promo) {
          booking.promoError = "Invalid code. Try DRIVE10 or WEEKEND25.";
        } else if (totals.baseMYR + totals.addonsMYR < promo.minMYR) {
          booking.promoError = `${code} requires minimum ${formatMoney(promo.minMYR)}.`;
        } else {
          booking.promoCode = code;
          booking.promoError = "";
          showToast(`Promo ${code} applied!`, "ok");
        }
        renderBooking();
      });
    }
    const remPromo = document.getElementById("bkRemovePromoBtn");
    if (remPromo) {
      remPromo.addEventListener("click", () => {
        booking.promoCode = null;
        booking.promoError = "";
        renderBooking();
      });
    }

    // Payment tab switch
    els.bookingBody.querySelectorAll("[data-pay-method]").forEach((btn) => {
      btn.addEventListener("click", () => {
        booking.paymentMethod = btn.dataset.payMethod;
        booking.errors = {};
        renderBooking();
      });
    });

    if (method === "card") {
      const numEl = document.getElementById("bkCardNum");
      const nameEl = document.getElementById("bkCardName");
      const expEl = document.getElementById("bkCardExp");
      const cvvEl = document.getElementById("bkCardCvv");
      const vis = document.getElementById("bkCardVisual");

      numEl.addEventListener("input", () => {
        numEl.value = formatCardNumber(numEl.value);
        d.cardNumber = numEl.value;
        document.getElementById("bkCardNumDisp").textContent = numEl.value || "•••• •••• •••• ••••";
        document.getElementById("bkCardBrand").textContent = detectCardBrand(numEl.value);
      });
      nameEl.addEventListener("input", () => {
        d.cardName = nameEl.value;
        document.getElementById("bkCardNameDisp").textContent = nameEl.value || d.fullName || "YOUR NAME";
      });
      expEl.addEventListener("input", () => {
        expEl.value = formatExpiry(expEl.value);
        d.cardExpiry = expEl.value;
        document.getElementById("bkCardExpDisp").textContent = expEl.value || "MM/YY";
      });
      cvvEl.addEventListener("input", () => {
        cvvEl.value = cvvEl.value.replace(/\D/g, "").slice(0, 4);
        d.cardCvv = cvvEl.value;
        document.getElementById("bkCardCvvDisp").textContent = cvvEl.value || "•••";
      });
      cvvEl.addEventListener("focus", () => vis.classList.add("is-flipped"));
      cvvEl.addEventListener("blur", () => vis.classList.remove("is-flipped"));
    } else if (method === "fpx") {
      document.getElementById("bkFpxBank").addEventListener("change", (e) => {
        d.fpxBank = e.target.value;
      });
    } else if (method === "qr") {
      document.getElementById("bkCopyQrRef").addEventListener("click", () => {
        if (navigator.clipboard) navigator.clipboard.writeText(booking.qrRef).catch(() => {});
        showToast(`Copied ref ${booking.qrRef}`, "ok");
      });
    }

    document.getElementById("bkBackDriverBtn").addEventListener("click", () => {
      booking.step = 2;
      booking.errors = {};
      renderBooking();
    });

    document.getElementById("bkPayForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (method === "card") {
        const errObj = {};
        const digits = d.cardNumber.replace(/\D/g, "");
        if (digits.length < 13 || digits.length > 16) errObj.cardNumber = "Enter 13–16 card digits (demo digits accepted).";
        if (!d.cardName.trim()) errObj.cardName = "Cardholder name is required.";
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(d.cardExpiry)) errObj.cardExpiry = "Use MM/YY format.";
        if (d.cardCvv.replace(/\D/g, "").length < 3) errObj.cardCvv = "Enter 3–4 digits.";
        if (Object.keys(errObj).length > 0) {
          booking.errors = errObj;
          renderBooking();
          return;
        }
      }
      finalizeBooking(car, totals);
    });
  }

  function finalizeBooking(car, totals) {
    booking.step = "processing";
    renderBooking();

    window.setTimeout(() => {
      const paymentDetail =
        booking.paymentMethod === "card"
          ? `${detectCardBrand(booking.driver.cardNumber)} •••• ${booking.driver.cardNumber.replace(/\D/g, "").slice(-4)}`
          : booking.paymentMethod === "fpx"
          ? `FPX • ${booking.driver.fpxBank}`
          : booking.paymentMethod === "qr"
          ? `DuitNow QR • Ref ${booking.qrRef}`
          : "Pay at Pickup Counter";

      const record = {
        id: genBookingId(),
        createdAt: new Date().toISOString(),
        status: booking.paymentMethod === "counter" ? "Reserved" : "Paid & Confirmed",
        carId: car.id,
        carName: `${car.brand} ${car.model}`,
        carColor: car.colorName,
        pickupLocation: booking.pickupLocation,
        returnLocation: booking.returnLocation,
        pickupDate: booking.pickupDate,
        returnDate: booking.returnDate,
        days: totals.days,
        addons: totals.selectedAddons.map((a) => ({
          name: a.name,
          costMYR: a.perDay ? a.priceMYR * totals.days : a.priceMYR
        })),
        driverName: booking.driver.fullName.trim(),
        driverEmail: booking.driver.email.trim(),
        driverPhone: booking.driver.phone.trim(),
        licenseNo: booking.driver.licenseNo.trim(),
        flightNo: booking.driver.flightNo.trim(),
        paymentMethod: booking.paymentMethod,
        paymentDetail,
        baseMYR: totals.baseMYR,
        discountMYR: totals.discountMYR,
        promoCode: totals.appliedPromo ? totals.appliedPromo.code : null,
        totalMYR: totals.totalMYR,
        depositMYR: totals.depositMYR
      };

      state.bookings.unshift(record);
      booking.lastVoucher = record;
      booking.step = 4;
      booking.qrRef = genQrRef();
      saveState();
      renderAll();
      renderBooking();
      showToast(`Booking ${record.id} confirmed!`, "ok");
    }, 1200);
  }

  function renderVoucher(v) {
    els.bookingModalTitle.textContent = "Booking Voucher";
    const addonsHtml = v.addons
      .map((a) => `<div><dt>${escapeHtml(a.name)}</dt><dd>${formatMoney(a.costMYR)}</dd></div>`)
      .join("");

    els.bookingBody.innerHTML = `
      <div class="voucher-view">
        <div class="voucher-banner">
          <div class="success-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
          </div>
          <h3>You're all set, ${escapeHtml(v.driverName.split(" ")[0])}!</h3>
          <p>Show this voucher at pickup with your IC/Passport &amp; Driver's License.</p>
        </div>

        <div class="voucher-card">
          <dl class="voucher-grid">
            <div><dt>Booking Reference</dt><dd style="font-family:ui-monospace,monospace;">${escapeHtml(v.id)}</dd></div>
            <div><dt>Status</dt><dd style="color:var(--emerald);">${escapeHtml(v.status)}</dd></div>
            <div><dt>Vehicle</dt><dd>${escapeHtml(v.carName)} (${escapeHtml(v.carColor)})</dd></div>
            <div><dt>Payment</dt><dd>${escapeHtml(v.paymentDetail)}</dd></div>
            <div><dt>Pickup</dt><dd>${escapeHtml(formatDisplayDate(v.pickupDate))}<br><span style="font-weight:500;color:var(--muted);">${escapeHtml(v.pickupLocation)}</span></dd></div>
            <div><dt>Return</dt><dd>${escapeHtml(formatDisplayDate(v.returnDate))}<br><span style="font-weight:500;color:var(--muted);">${escapeHtml(v.returnLocation)}</span></dd></div>
            <div><dt>Driver</dt><dd>${escapeHtml(v.driverName)} • ${escapeHtml(v.driverPhone)}</dd></div>
            <div><dt>License No.</dt><dd>${escapeHtml(v.licenseNo)}${v.flightNo ? ` • Flight ${escapeHtml(v.flightNo)}` : ""}</dd></div>
          </dl>

          <dl class="summary-lines" style="border-top:0;padding-top:0;">
            <div><dt>Base Rental (${v.days} day${v.days === 1 ? "" : "s"})</dt><dd>${formatMoney(v.baseMYR)}</dd></div>
            ${addonsHtml}
            ${v.discountMYR > 0 ? `<div><dt>Promo (${escapeHtml(v.promoCode)})</dt><dd class="discount-val">-${formatMoney(v.discountMYR)}</dd></div>` : ""}
            <div class="summary-total">
              <dt>${v.paymentMethod === "counter" ? "Due at Pickup" : "Total Paid"}</dt>
              <dd>${formatMoney(v.totalMYR)}</dd>
            </div>
          </dl>
          <p class="deposit-note">Refundable deposit of <strong>${formatMoney(v.depositMYR)}</strong> collected at key handover.</p>
        </div>

        <div class="voucher-actions">
          <button type="button" class="btn btn-secondary" id="printVoucherBtn">Print / Save Voucher</button>
          <button type="button" class="btn btn-ghost" id="voucherMyBookingsBtn">View My Bookings</button>
          <button type="button" class="btn btn-primary" id="voucherDoneBtn">Back to Fleet</button>
        </div>
      </div>
    `;

    document.getElementById("printVoucherBtn").addEventListener("click", () => window.print());
    document.getElementById("voucherMyBookingsBtn").addEventListener("click", openBookingsDrawer);
    document.getElementById("voucherDoneBtn").addEventListener("click", () => closeAllOverlays());
  }

  /* ---------- My Bookings Drawer ---------- */
  function openBookingsDrawer() {
    renderBookingsDrawer();
    openOverlay("bookingsDrawer");
  }

  function renderBookingsDrawer() {
    if (state.bookings.length === 0) {
      els.bookingsDrawerBody.innerHTML = `
        <div class="empty-state" style="border:0;">
          <h3>No bookings yet</h3>
          <p>Choose a car from our fleet to book dates and receive your voucher here.</p>
          <button type="button" class="btn btn-primary" data-close-drawer>Browse Cars</button>
        </div>
      `;
      els.bookingsDrawerBody.querySelector("[data-close-drawer]").addEventListener("click", () => closeAllOverlays());
      return;
    }

    els.bookingsDrawerBody.innerHTML = state.bookings
      .map((b) => {
        const cancelled = b.status === "Cancelled";
        return `
          <div class="booking-history-card">
            <div class="bh-head">
              <div>
                <strong>${escapeHtml(b.id)}</strong>
                <span>${escapeHtml(b.paymentDetail)}</span>
              </div>
              <span class="pill ${cancelled ? "pill-booked" : "pill-available"}">${escapeHtml(b.status)}</span>
            </div>
            <p class="bh-car">${escapeHtml(b.carName)}</p>
            <p class="bh-dates">${escapeHtml(formatDisplayDate(b.pickupDate))} → ${escapeHtml(formatDisplayDate(b.returnDate))} (${b.days}d)<br>${escapeHtml(b.pickupLocation)}</p>
            <div class="bh-foot">
              <strong>${formatMoney(b.totalMYR)}</strong>
              <div style="display:flex;gap:8px;">
                <button type="button" class="text-link" data-view-booking="${escapeHtml(b.id)}">Voucher</button>
                ${!cancelled ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-cancel-booking="${escapeHtml(b.id)}" style="padding:4px 9px;font-size:0.74rem;">Cancel</button>` : ""}
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    els.bookingsDrawerBody.querySelectorAll("[data-view-booking]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.bookings.find((x) => x.id === btn.dataset.viewBooking);
        if (found) {
          booking.lastVoucher = found;
          booking.step = 4;
          renderBooking();
          openOverlay("bookingModal");
        }
      });
    });

    els.bookingsDrawerBody.querySelectorAll("[data-cancel-booking]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.bookings.find((x) => x.id === btn.dataset.cancelBooking);
        if (!found) return;
        if (!window.confirm(`Cancel booking ${found.id}?`)) return;
        found.status = "Cancelled";
        saveState();
        renderAll();
        renderBookingsDrawer();
        showToast(`Booking ${found.id} cancelled.`);
      });
    });
  }

  /* ---------- Full Render & Events ---------- */
  function renderAll() {
    renderChrome();
    renderFleet();
  }

  function bindEvents() {
    els.yearNow.textContent = String(new Date().getFullYear());

    els.currencySelect.addEventListener("change", () => {
      state.currency = els.currencySelect.value;
      saveState();
      renderAll();
      if (activeOverlay === "bookingModal") renderBooking();
      if (activeOverlay === "bookingsDrawer") renderBookingsDrawer();
    });

    els.searchPickupLoc.addEventListener("change", () => {
      state.pickupLocation = els.searchPickupLoc.value;
      saveState();
      renderAll();
    });

    els.searchPickupDate.addEventListener("change", () => {
      state.pickupDate = els.searchPickupDate.value;
      if (state.returnDate <= state.pickupDate) {
        state.returnDate = addDays(state.pickupDate, 1);
      }
      saveState();
      renderAll();
    });

    els.searchReturnDate.addEventListener("change", () => {
      if (els.searchReturnDate.value <= state.pickupDate) {
        state.returnDate = addDays(state.pickupDate, 1);
      } else {
        state.returnDate = els.searchReturnDate.value;
      }
      saveState();
      renderAll();
    });

    els.tripSearchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      document.getElementById("fleet").scrollIntoView({ behavior: "smooth" });
      showToast("Showing live availability for your dates.", "ok");
    });

    document.querySelectorAll("[data-nav-cat]").forEach((el) => {
      el.addEventListener("click", () => {
        state.category = el.dataset.navCat;
        saveState();
        renderFleet();
      });
    });

    els.categoryTabs.querySelectorAll(".tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.category = tab.dataset.category;
        saveState();
        renderFleet();
      });
    });

    els.carSearchInput.addEventListener("input", () => {
      state.search = els.carSearchInput.value;
      renderFleet();
    });

    els.seatsFilter.addEventListener("change", () => {
      state.minSeats = Number(els.seatsFilter.value);
      renderFleet();
    });

    els.sortSelect.addEventListener("change", () => {
      state.sort = els.sortSelect.value;
      renderFleet();
    });

    els.resetFiltersBtn.addEventListener("click", () => {
      state.category = "All";
      state.minSeats = 0;
      state.sort = "featured";
      state.search = "";
      saveState();
      renderFleet();
    });

    els.fleetGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      if (btn.dataset.action === "view") openCarDetail(btn.dataset.id);
      if (btn.dataset.action === "book") startBooking(btn.dataset.id);
    });

    els.fleetGrid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const stage = e.target.closest('.car-stage[data-action="view"]');
      if (!stage) return;
      e.preventDefault();
      openCarDetail(stage.dataset.id);
    });

    els.openBookingsBtn.addEventListener("click", openBookingsDrawer);
    els.footerBookingsBtn.addEventListener("click", openBookingsDrawer);

    els.footerResetDemoBtn.addEventListener("click", () => {
      if (!window.confirm("Reset demo bookings and search filters?")) return;
      state = makeDefaultState();
      saveState();
      renderAll();
      showToast("Demo data reset.", "ok");
    });

    document.querySelectorAll("[data-copy-promo]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const code = chip.dataset.copyPromo;
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
        showToast(`Copied "${code}" — apply on Step 3 (Payment)!`, "ok");
      });
    });

    els.globalBackdrop.addEventListener("click", () => closeAllOverlays());
    document.querySelectorAll("[data-close-overlay]").forEach((btn) => {
      btn.addEventListener("click", () => closeAllOverlays());
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && activeOverlay) closeAllOverlays();
    });
  }

  function init() {
    cacheElements();
    bindEvents();
    renderAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
