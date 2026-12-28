// ---------- Room inventory (fixed, not persisted) ----------
const ROOMS = [
  { id: "std-101", type: "standard", name: "Standard Room 101", short: "Standard 101", capacity: 2, price: 1800, desc: "Cozy and comfortable, perfect for solo travelers or couples." },
  { id: "std-102", type: "standard", name: "Standard Room 102", short: "Standard 102", capacity: 2, price: 1800, desc: "Bright and simple, with a queen bed and city view." },
  { id: "dlx-201", type: "deluxe", name: "Deluxe Garden Room", short: "Deluxe Garden", capacity: 3, price: 2800, desc: "Spacious room overlooking the garden courtyard." },
  { id: "dlx-202", type: "deluxe", name: "Deluxe Balcony Room", short: "Deluxe Balcony", capacity: 3, price: 2800, desc: "Private balcony with a king bed and sitting area." },
  { id: "ste-301", type: "suite", name: "Executive Suite", short: "Executive Suite", capacity: 4, price: 4600, desc: "Separate living area, ideal for extended stays." },
  { id: "ste-302", type: "suite", name: "Family Suite", short: "Family Suite", capacity: 5, price: 5200, desc: "Two connected rooms, perfect for families." },
];
const TYPE_LABEL = { standard: "Standard", deluxe: "Deluxe", suite: "Suite" };
const ROOM_NO = { "std-101": "101", "std-102": "102", "dlx-201": "201", "dlx-202": "202", "ste-301": "301", "ste-302": "302" };

const BOOKINGS_KEY = "stayloop_bookings";
let currentSearch = null; // {checkIn, checkOut, guests}
let bookingFilter = "all";
let bookingQuery = "";

// Guest-entered text goes into HTML templates, so escape it first.
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Date helpers ----------
// Builds YYYY-MM-DD from local date fields (not toISOString, which converts
// to UTC and shifts the date back a day in any timezone ahead of UTC).
function isoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
function todayISO() {
  return isoDate(new Date());
}
function calcNights(checkIn, checkOut) {
  const ms = new Date(checkOut) - new Date(checkIn);
  return Math.max(1, Math.round(ms / 86400000));
}
// Room income for one month ("2026-12"), counting only the nights slept in that month.
function monthRevenue(bookings, monthKey) {
  return bookings.filter((b) => b.status !== "cancelled").reduce((sum, b) => {
    let nights = 0;
    for (let d = new Date(b.checkIn + "T00:00:00"); isoDate(d) < b.checkOut; d = addDays(d, 1)) if (isoDate(d).startsWith(monthKey)) nights++;
    return sum + (b.totalPrice / b.nights) * nights;
  }, 0);
}
const isFinished = (b) => b.checkOut <= todayISO();
function validPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  return /^\+?[\d\s().-]+$/.test(phone) && digits.length >= 10 && digits.length <= 15;
}
const validEmail = (email) => /^\S+@\S+\.\S+$/.test(email);
function expiryProblem(expiry) {
  const m = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!m || +m[1] < 1 || +m[1] > 12) return "Enter the expiry as MM/YY";
  return `20${m[2]}-${m[1]}` < todayISO().slice(0, 7) ? "That card has expired" : "";
}
// The demo takes only this well-known test number, so nobody's real card is ever used.
const TEST_CARD = "4111111111111111";
function formatDate(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
function formatCurrency(n) {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

// ---------- localStorage ----------
function loadBookings() {
  try { return JSON.parse(localStorage.getItem(BOOKINGS_KEY) || "[]"); } catch { return []; }
}
function saveBookings(list) {
  try { localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list)); } catch {}
}
function seedBookingsIfEmpty() {
  try { if (localStorage.getItem(BOOKINGS_KEY) !== null) return; } catch { return; }
  const T = new Date();
  const seed = [
    { roomId: "std-101", guestName: "Priya Nair", guestEmail: "priya.nair@example.com", guestPhone: "+91 98200 11223", checkIn: isoDate(addDays(T, -1)), checkOut: isoDate(addDays(T, 2)), guests: 2, status: "confirmed" },
    { roomId: "dlx-201", guestName: "Rahul Verma", guestEmail: "rahul.verma@example.com", guestPhone: "+91 90210 44556", checkIn: isoDate(T), checkOut: isoDate(addDays(T, 3)), guests: 2, status: "confirmed" },
    { roomId: "ste-301", guestName: "Amit Shah", guestEmail: "amit.shah@example.com", guestPhone: "+91 99870 33221", checkIn: isoDate(addDays(T, -4)), checkOut: isoDate(addDays(T, -2)), guests: 3, status: "confirmed" },
    { roomId: "std-102", guestName: "Neha Gupta", guestEmail: "neha.gupta@example.com", guestPhone: "+91 88990 77665", checkIn: isoDate(addDays(T, 4)), checkOut: isoDate(addDays(T, 6)), guests: 1, status: "confirmed" },
    { roomId: "dlx-202", guestName: "Karan Mehta", guestEmail: "karan.mehta@example.com", guestPhone: "+91 97654 12309", checkIn: isoDate(addDays(T, 1)), checkOut: isoDate(addDays(T, 2)), guests: 2, status: "cancelled" },
    { roomId: "ste-302", guestName: "Ananya Iyer", guestEmail: "ananya.iyer@example.com", guestPhone: "+91 96543 88990", checkIn: isoDate(addDays(T, 9)), checkOut: isoDate(addDays(T, 12)), guests: 4, status: "confirmed" },
  ].map((b, i) => {
    const room = ROOMS.find((r) => r.id === b.roomId);
    const nights = calcNights(b.checkIn, b.checkOut);
    return { id: "RM-" + (2400 + i * 7), nights, totalPrice: nights * room.price, createdAt: isoDate(addDays(T, -10 + i)), ...b };
  });
  saveBookings(seed);
}

// ---------- Availability logic ----------
function datesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}
function isRoomAvailable(roomId, checkIn, checkOut, exceptId) {
  const bookings = loadBookings();
  return !bookings.some(
    (b) => b.id !== exceptId && b.roomId === roomId && b.status !== "cancelled" && datesOverlap(checkIn, checkOut, b.checkIn, b.checkOut)
  );
}
function generateBookingId() {
  const bookings = loadBookings();
  let id;
  do {
    id = "RM-" + (2000 + Math.floor(Math.random() * 8000));
  } while (bookings.some((b) => b.id === id));
  return id;
}

// ---------- Little animation helpers ----------
function countUp(el, to, { prefix = "", suffix = "", dur = 1100 } = {}) {
  if (!el) return;
  const from = parseFloat(el.dataset.v || "0");
  el.dataset.v = to;
  if (reduceMotion || from === to) { el.textContent = prefix + Math.round(to).toLocaleString("en-IN") + suffix; return; }
  const t0 = performance.now();
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur);
    const v = from + (to - from) * (1 - Math.pow(1 - p, 3));
    el.textContent = prefix + Math.round(v).toLocaleString("en-IN") + suffix;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function confetti() {
  if (reduceMotion) return;
  const box = document.createElement("div");
  box.className = "confetti";
  const colors = ["#ffbf5e", "#c8643a", "#5d8a6e", "#6b4a7a", "#f3ece1"];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement("i");
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = colors[i % colors.length];
    p.style.setProperty("--dx", (Math.random() - 0.5) * 200 + "px");
    p.style.setProperty("--r", Math.random() * 720 + "deg");
    p.style.animationDelay = Math.random() * 0.4 + "s";
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2600);
}

// Illustrated room "photo" — a different little scene per room type.
function roomScene(type, seed) {
  const palettes = {
    standard: ["#f2d2b3", "#e8b48b", "#c8643a", "#fbf2e6"],
    deluxe: ["#cfe0d2", "#9fc0a8", "#4f7a5f", "#f4f8f2"],
    suite: ["#d8d2ea", "#a99bc9", "#3d3470", "#f6f3fb"],
  };
  const [wall, mid, accent, light] = palettes[type];
  const night = seed % 2 === 0;
  return `<svg class="scene" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="320" height="160" fill="${wall}"/>
    <rect x="${type === "suite" ? 30 : 200}" y="22" width="78" height="70" rx="4" fill="${night ? "#27305c" : "#bfe0f0"}"/>
    ${night ? `<circle cx="${type === "suite" ? 88 : 258}" cy="40" r="8" fill="#ffeecb"/>` : `<circle cx="${type === "suite" ? 52 : 222}" cy="44" r="10" fill="#fff6d8"/>`}
    <rect x="${type === "suite" ? 30 : 200}" y="22" width="78" height="70" rx="4" fill="none" stroke="${light}" stroke-width="5"/>
    <line x1="${type === "suite" ? 69 : 239}" y1="22" x2="${type === "suite" ? 69 : 239}" y2="92" stroke="${light}" stroke-width="4"/>
    <rect x="0" y="124" width="320" height="36" fill="${mid}"/>
    <rect x="${type === "suite" ? 150 : 40}" y="78" width="${type === "standard" ? 130 : 150}" height="16" rx="6" fill="${accent}"/>
    <rect x="${type === "suite" ? 146 : 36}" y="92" width="${type === "standard" ? 138 : 158}" height="34" rx="8" fill="${light}"/>
    <rect x="${type === "suite" ? 160 : 50}" y="86" width="40" height="14" rx="6" fill="#fff"/>
    <rect x="${type === "suite" ? 206 : 96}" y="86" width="40" height="14" rx="6" fill="#fff"/>
    <rect x="${type === "suite" ? 146 : 36}" y="108" width="${type === "standard" ? 138 : 158}" height="18" rx="6" fill="${accent}" opacity=".85"/>
    <rect x="${type === "suite" ? 110 : 180}" y="96" width="18" height="30" rx="3" fill="${mid}"/>
    <rect x="${type === "suite" ? 114 : 184}" y="78" width="10" height="18" rx="5" fill="#ffd48a"/>
    ${type === "deluxe" ? `<circle cx="292" cy="108" r="16" fill="#4f7a5f"/><rect x="286" y="110" width="12" height="16" fill="#7a5a3a"/>` : ""}
    ${type === "suite" ? `<rect x="250" y="100" width="56" height="26" rx="8" fill="${accent}" opacity=".6"/>` : ""}
  </svg>`;
}

// ---------- Rooms view ----------
function renderRooms() {
  const grid = document.getElementById("roomGrid");
  const hint = document.getElementById("searchHint");
  let rooms = ROOMS;

  if (currentSearch) {
    rooms = ROOMS.filter((r) => r.capacity >= currentSearch.guests);
    const free = rooms.filter((r) => isRoomAvailable(r.id, currentSearch.checkIn, currentSearch.checkOut)).length;
    hint.textContent = rooms.length
      ? `${free} of ${rooms.length} rooms free for ${formatDate(currentSearch.checkIn)} – ${formatDate(currentSearch.checkOut)}, ${currentSearch.guests} guest(s).`
      : "No rooms match that many guests. Try a smaller group.";
  } else {
    hint.textContent = "Search dates to check availability — all rooms are shown below.";
  }
  hint.classList.remove("flash"); void hint.offsetWidth; hint.classList.add("flash");

  if (!rooms.length) {
    grid.innerHTML = `<div class="empty-state">No rooms to show.</div>`;
    return;
  }

  grid.innerHTML = rooms
    .map((r, i) => {
      let statusHtml = "";
      let disabled = "";
      if (currentSearch) {
        const available = isRoomAvailable(r.id, currentSearch.checkIn, currentSearch.checkOut);
        statusHtml = available
          ? `<div class="room-status available"><span class="dot"></span> Available</div>`
          : `<div class="room-status unavailable"><span class="dot"></span> Taken</div>`;
        disabled = available ? "" : "disabled";
      }
      return `
      <div class="room-card rise ${disabled ? "taken" : ""}" style="animation-delay:${i * 70}ms">
        <div class="room-visual">
          <span class="room-type-badge">${TYPE_LABEL[r.type]} · ${ROOM_NO[r.id]}</span>
          ${statusHtml}
          ${roomScene(r.type, i)}
        </div>
        <div class="room-body">
          <h3>${r.name}</h3>
          <div class="room-meta"><svg class="icon"><use href="#icon-users"/></svg> Up to ${r.capacity} guests</div>
          <p class="room-desc">${r.desc}</p>
          <div class="room-foot">
            <div class="room-price">${formatCurrency(r.price)}<small> / night</small></div>
            <button class="btn ${disabled ? "btn-ghost" : "btn-glow"}" data-room="${r.id}" ${disabled}>${disabled ? "Taken" : "Book"}</button>
          </div>
        </div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll("button[data-room]:not([disabled])").forEach((btn) =>
    btn.addEventListener("click", () => openBookingModal(btn.dataset.room))
  );
}

function runSearch(checkIn, checkOut, guests) {
  if (checkOut <= checkIn) {
    showToast("Check-out must be after check-in");
    return;
  }
  if (checkIn < todayISO()) {
    showToast("Check-in cannot be in the past");
    return;
  }
  currentSearch = { checkIn, checkOut, guests };
  renderRooms();
}

// ---------- Booking modal ----------
function stepper(n) {
  const names = ["Guest details", "Payment", "Confirmed"];
  return `<div class="stepper">${names.map((s, i) => `<span class="${i < n ? "done" : i === n ? "on" : ""}">${s}</span>`).join("")}</div>`;
}

function openBookingModal(roomId) {
  if (!currentSearch) {
    showToast("Please search dates first");
    return;
  }
  clearTimeout(payTimer);
  const room = ROOMS.find((r) => r.id === roomId);
  const stay = { ...currentSearch };
  const nights = calcNights(stay.checkIn, stay.checkOut);
  const total = nights * room.price;

  document.getElementById("modalBody").innerHTML = `
    <div class="modal-step">
    ${stepper(0)}
    <div class="modal-head">
      <h3>${room.name}</h3>
      <button class="modal-close" id="modalCloseBtn" aria-label="Close"><svg class="icon"><use href="#icon-close"/></svg></button>
    </div>
    <div class="modal-summary">
      <div class="row"><span>Check-in</span><span>${formatDate(currentSearch.checkIn)}</span></div>
      <div class="row"><span>Check-out</span><span>${formatDate(currentSearch.checkOut)}</span></div>
      <div class="row"><span>${nights} night${nights > 1 ? "s" : ""} × ${formatCurrency(room.price)}</span><span>${currentSearch.guests} guest(s)</span></div>
      <div class="row total"><span>Total</span><span>${formatCurrency(total)}</span></div>
    </div>
    <form id="guestForm">
      <div class="form-stack">
        <div class="field"><label for="guestName">Full name</label><input type="text" id="guestName" autocomplete="name" required></div>
        <div class="field"><label for="guestEmail">Email</label><input type="email" id="guestEmail" autocomplete="email" required></div>
        <div class="field"><label for="guestPhone">Phone</label><input type="tel" id="guestPhone" autocomplete="tel" required></div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost btn-block" id="modalCancelBtn">Cancel</button>
        <button type="submit" class="btn btn-ink btn-block">Continue to payment</button>
      </div>
    </form>
    </div>`;

  document.getElementById("modalCloseBtn").addEventListener("click", closeBookingModal);
  document.getElementById("modalCancelBtn").addEventListener("click", closeBookingModal);
  document.getElementById("guestForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("guestName").value.trim();
    const email = document.getElementById("guestEmail").value.trim();
    const phone = document.getElementById("guestPhone").value.trim();
    if (!name || !validEmail(email)) {
      showToast("Please fill in all fields with a valid email");
      return;
    }
    if (!validPhone(phone)) {
      showToast("Enter a phone number with at least 10 digits");
      return;
    }
    openPaymentStep(room, name, email, phone, nights, total, stay);
  });

  document.getElementById("modalOverlay").classList.add("open");
  setTimeout(() => document.getElementById("guestName")?.focus(), 300);
}

// Closing the window while a payment is running stops it, so no booking is made.
let payTimer;
function closeBookingModal() {
  if (document.querySelector("#payBtn.loading")) showToast("Payment stopped. No booking was made.");
  clearTimeout(payTimer);
  document.getElementById("payBtn")?.classList.remove("loading");
  document.getElementById("modalOverlay").classList.remove("open");
}

// ---------- Payment step ----------
function openPaymentStep(room, name, email, phone, nights, total, stay) {
  document.getElementById("modalBody").innerHTML = `
    <div class="modal-step">
    ${stepper(1)}
    <div class="modal-head">
      <h3>Demo payment</h3>
      <button class="modal-close" id="modalCloseBtn" aria-label="Close"><svg class="icon"><use href="#icon-close"/></svg></button>
    </div>
    <div class="modal-summary">
      <div class="row"><span>${room.name}</span><span>${nights} night${nights > 1 ? "s" : ""}</span></div>
      <div class="row total"><span>Amount payable</span><span>${formatCurrency(total)}</span></div>
    </div>
    <p class="demo-note"><strong>Never enter a real card here.</strong> This demo takes only the test card already filled in. Nothing is charged.</p>
    <div class="pay-methods" id="payMethods">
      <button type="button" class="pay-method-tab active" data-method="card"><svg class="icon"><use href="#icon-cash"/></svg> Card</button>
      <button type="button" class="pay-method-tab" data-method="upi"><svg class="icon"><use href="#icon-cash"/></svg> UPI</button>
      <button type="button" class="pay-method-tab" data-method="netbanking"><svg class="icon"><use href="#icon-bank"/></svg> Net banking</button>
    </div>
    <form id="paymentForm">
      <div class="pay-panel active" data-panel="card">
        <div class="form-stack">
          <div class="field pay-input-wrap">
            <label for="cardNumber">Card number</label>
            <input type="text" id="cardNumber" inputmode="numeric" value="4111 1111 1111 1111" maxlength="19" autocomplete="off">
            <span class="card-brand-badge" id="cardBrandBadge"></span>
          </div>
          <div class="field"><label for="cardName">Name on card</label><input type="text" id="cardName" value="Test Card" autocomplete="off"></div>
          <div class="pay-row-2">
            <div class="field"><label for="cardExpiry">Expiry</label><input type="text" id="cardExpiry" inputmode="numeric" placeholder="MM/YY" value="12/${String((new Date().getFullYear() + 2) % 100).padStart(2, "0")}" maxlength="5" autocomplete="off"></div>
            <div class="field"><label for="cardCvv">CVV</label><input type="text" id="cardCvv" inputmode="numeric" value="123" maxlength="3" autocomplete="off"></div>
          </div>
        </div>
      </div>
      <div class="pay-panel" data-panel="upi">
        <div class="form-stack">
          <div class="field"><label for="upiId">UPI ID</label><input type="text" id="upiId" value="guest@demo" autocomplete="off"></div>
          <p class="pay-hint">Demo only. No request is sent to any UPI app.</p>
        </div>
      </div>
      <div class="pay-panel" data-panel="netbanking">
        <div class="form-stack">
          <div class="field">
            <label for="bankSelect">Select your bank</label>
            <select id="bankSelect">
              <option value="">Choose a bank</option>
              <option>State Bank of India</option>
              <option>HDFC Bank</option>
              <option>ICICI Bank</option>
              <option>Axis Bank</option>
              <option>Kotak Mahindra Bank</option>
            </select>
          </div>
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost btn-block" id="paymentBackBtn">Back</button>
        <button type="submit" class="btn btn-glow btn-block pay-btn-pay" id="payBtn">
          <span class="pay-btn-label">Pay ${formatCurrency(total)}</span>
          <span class="spinner"><span class="spinner-ring"></span></span>
        </button>
      </div>
      <div class="pay-trust"><svg class="icon"><use href="#icon-lock"/></svg> Demo: no payment company is connected</div>
    </form>
    </div>`;

  document.getElementById("modalCloseBtn").addEventListener("click", closeBookingModal);
  document.getElementById("paymentBackBtn").addEventListener("click", () => openBookingModal(room.id));

  let activeMethod = "card";
  document.querySelectorAll(".pay-method-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      activeMethod = tab.dataset.method;
      document.querySelectorAll(".pay-method-tab").forEach((t) => t.classList.toggle("active", t === tab));
      document.querySelectorAll(".pay-panel").forEach((p) => p.classList.toggle("active", p.dataset.panel === activeMethod));
    });
  });

  const cardNumberInput = document.getElementById("cardNumber");
  const cardBrandBadge = document.getElementById("cardBrandBadge");
  cardNumberInput.addEventListener("input", () => {
    const digits = cardNumberInput.value.replace(/\D/g, "").slice(0, 16);
    cardNumberInput.value = digits.replace(/(.{4})/g, "$1 ").trim();
    const brand = digits.startsWith("4") ? "Visa" : digits.startsWith("5") ? "Mastercard" : digits.startsWith("6") ? "RuPay" : digits.startsWith("3") ? "Amex" : "";
    cardBrandBadge.textContent = brand;
    cardBrandBadge.classList.toggle("show", !!brand);
  });
  const cardExpiryInput = document.getElementById("cardExpiry");
  cardExpiryInput.addEventListener("input", () => {
    const digits = cardExpiryInput.value.replace(/\D/g, "").slice(0, 4);
    cardExpiryInput.value = digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits;
  });
  document.getElementById("cardCvv").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 3);
  });

  document.getElementById("paymentForm").addEventListener("submit", (e) => {
    e.preventDefault();
    let paymentDetail;
    if (activeMethod === "card") {
      const num = cardNumberInput.value.replace(/\s/g, "");
      const expiry = cardExpiryInput.value;
      const cvv = document.getElementById("cardCvv").value;
      const cardName = document.getElementById("cardName").value.trim();
      if (num !== TEST_CARD) {
        cardNumberInput.value = "4111 1111 1111 1111";
        showToast("This demo takes only the test card, so it has been put back");
        return;
      }
      const problem = expiryProblem(expiry) || (cvv.length !== 3 || !cardName ? "Please fill in the card details" : "");
      if (problem) {
        showToast(problem);
        return;
      }
      paymentDetail = { method: "Card", display: "test card" };
    } else if (activeMethod === "upi") {
      const upi = document.getElementById("upiId").value.trim();
      if (!/^[\w.\-]+@[\w.\-]+$/.test(upi)) {
        showToast("Please enter a valid UPI ID");
        return;
      }
      paymentDetail = { method: "UPI", display: upi };
    } else {
      const bank = document.getElementById("bankSelect").value;
      if (!bank) {
        showToast("Please select your bank");
        return;
      }
      paymentDetail = { method: "Net Banking", display: bank };
    }

    const payBtn = document.getElementById("payBtn");
    payBtn.classList.add("loading");
    payBtn.disabled = true;
    clearTimeout(payTimer);
    payTimer = setTimeout(() => {
      payBtn.classList.remove("loading");
      confirmBooking(room, name, email, phone, nights, total, paymentDetail, stay);
    }, 1400);
  });
}

function generateTransactionId() {
  return "DEMO-" + Date.now().toString().slice(-8) + Math.floor(10 + Math.random() * 90);
}

function confirmBooking(room, name, email, phone, nights, total, paymentDetail, stay) {
  // Someone else may have taken the room while this guest was filling in the form.
  if (!isRoomAvailable(room.id, stay.checkIn, stay.checkOut)) {
    document.getElementById("modalBody").innerHTML = `
      <div class="modal-step confirm-view">
        <h3>That room has just been taken</h3>
        <p>${room.name} was booked by someone else for ${formatDate(stay.checkIn)} – ${formatDate(stay.checkOut)}. No booking was made and nothing was charged.</p>
        <div class="modal-actions"><button class="btn btn-ink btn-block" id="modalDoneBtn">See free rooms</button></div>
      </div>`;
    document.getElementById("modalDoneBtn").addEventListener("click", closeBookingModal);
    renderRooms();
    renderBookingsView();
    renderDashboard();
    return;
  }
  const bookings = loadBookings();
  const txnId = generateTransactionId();
  const booking = {
    id: generateBookingId(),
    roomId: room.id,
    guestName: name,
    guestEmail: email,
    guestPhone: phone,
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
    guests: stay.guests,
    nights,
    totalPrice: total,
    status: "confirmed",
    createdAt: todayISO(),
    paymentMethod: paymentDetail.method,
    paymentDisplay: paymentDetail.display,
    transactionId: txnId,
  };
  bookings.push(booking);
  saveBookings(bookings);

  const inD = new Date(booking.checkIn + "T00:00:00"), outD = new Date(booking.checkOut + "T00:00:00");
  const span = `${inD.getDate()} ${inD.toLocaleDateString("en-IN", { month: "short" }).toUpperCase()} – ${outD.getDate()} ${outD.toLocaleDateString("en-IN", { month: "short" }).toUpperCase()}`;
  document.getElementById("modalBody").innerHTML = `
    <div class="modal-step confirm-view">
      ${stepper(2)}
      <div class="keycard"><span class="chip-gold"></span>STAYLOOP · ROOM<b>${ROOM_NO[room.id]}</b>${span}</div>
      <h3>Booking confirmed.</h3>
      <p>${room.name} is booked for ${esc(name)}, ${formatDate(booking.checkIn)} – ${formatDate(booking.checkOut)}. Booking ID ${booking.id}.</p>
      <div class="pay-receipt">
        <div class="row"><span>Paid via</span><span>${esc(booking.paymentMethod)} (${esc(booking.paymentDisplay)})</span></div>
        <div class="row"><span>Transaction ID</span><span>${txnId}</span></div>
        <div class="row"><span>Amount</span><span>${formatCurrency(total)}</span></div>
        <div class="row muted"><span>Status</span><span style="color:var(--sage)">Paid (demo, nothing charged)</span></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost btn-block" id="modalSeeBtn">See on dashboard</button>
        <button class="btn btn-ink btn-block" id="modalDoneBtn">Make another booking</button>
      </div>
    </div>`;
  document.getElementById("modalDoneBtn").addEventListener("click", closeBookingModal);
  document.getElementById("modalSeeBtn").addEventListener("click", () => { closeBookingModal(); switchView("dashboard"); });

  confetti();
  showToast(`Booking confirmed for ${room.name}`);
  renderRooms();
  renderBookingsView();
  renderDashboard();
}

function refreshAll() {
  renderRooms();
  renderBookingsView();
  renderDashboard();
}
function cancelBooking(id) {
  const bookings = loadBookings();
  const booking = bookings.find((b) => b.id === id);
  if (!booking || booking.status === "cancelled" || isFinished(booking)) return;
  booking.status = "cancelled";
  saveBookings(bookings);
  showToast(`Booking ${id} cancelled. Press Restore to undo.`);
  refreshAll();
}
function restoreBooking(id) {
  const bookings = loadBookings();
  const booking = bookings.find((b) => b.id === id);
  if (!booking || booking.status !== "cancelled" || isFinished(booking)) return;
  if (!isRoomAvailable(booking.roomId, booking.checkIn, booking.checkOut, id)) {
    showToast("That room has since been booked by someone else for those nights");
    return;
  }
  booking.status = "confirmed";
  saveBookings(bookings);
  showToast(`Booking ${id} restored`);
  refreshAll();
}

// ---------- Booking details: contact, changes ----------
function openBookingDetails(id) {
  const b = loadBookings().find((x) => x.id === id);
  if (!b) return;
  clearTimeout(payTimer);
  const locked = b.status === "cancelled" || isFinished(b);
  const off = locked ? "disabled" : "";
  document.getElementById("modalBody").innerHTML = `
    <div class="modal-step">
    <div class="modal-head">
      <h3>Booking ${esc(b.id)}</h3>
      <button class="modal-close" id="modalCloseBtn" aria-label="Close"><svg class="icon"><use href="#icon-close"/></svg></button>
    </div>
    <p class="contact-links"><a href="tel:${esc(b.guestPhone.replace(/[^\d+]/g, ""))}">${esc(b.guestPhone)}</a><a href="mailto:${esc(b.guestEmail)}">${esc(b.guestEmail)}</a></p>
    <form id="editForm">
      <div class="form-stack">
        <div class="field"><label for="edName">Guest name</label><input type="text" id="edName" value="${esc(b.guestName)}" required ${off}></div>
        <div class="field"><label for="edPhone">Phone</label><input type="tel" id="edPhone" value="${esc(b.guestPhone)}" required ${off}></div>
        <div class="field"><label for="edEmail">Email</label><input type="email" id="edEmail" value="${esc(b.guestEmail)}" required ${off}></div>
        <div class="field"><label for="edRoom">Room</label><select id="edRoom" ${off}>${ROOMS.map((r) => `<option value="${r.id}" ${r.id === b.roomId ? "selected" : ""}>${r.name} · up to ${r.capacity} · ${formatCurrency(r.price)}</option>`).join("")}</select></div>
        <div class="pay-row-2">
          <div class="field"><label for="edIn">Check-in</label><input type="date" id="edIn" value="${esc(b.checkIn)}" required ${off}></div>
          <div class="field"><label for="edOut">Check-out</label><input type="date" id="edOut" value="${esc(b.checkOut)}" required ${off}></div>
        </div>
        <div class="field"><label for="edGuests">Guests</label><input type="number" id="edGuests" min="1" max="8" value="${Number(b.guests) || 1}" required ${off}></div>
      </div>
      <p class="edit-total" id="edTotal"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost btn-block" id="modalCancelBtn">Close</button>
        ${locked ? "" : `<button type="submit" class="btn btn-ink btn-block">Save changes</button>`}
      </div>
    </form>
    </div>`;
  const val = (x) => document.getElementById(x).value.trim();
  const newTotal = () => {
    const same = val("edRoom") === b.roomId && val("edIn") === b.checkIn && val("edOut") === b.checkOut;
    if (same) return b.totalPrice;
    return val("edIn") && val("edOut") > val("edIn") ? calcNights(val("edIn"), val("edOut")) * ROOMS.find((r) => r.id === val("edRoom")).price : null;
  };
  const showTotal = () => {
    const t = newTotal();
    const diff = t === null ? 0 : t - b.totalPrice;
    document.getElementById("edTotal").textContent =
      t === null ? "Check-out must be after check-in" :
      `Total ${formatCurrency(t)}${diff > 0 ? `. ${formatCurrency(diff)} more to collect` : diff < 0 ? `. ${formatCurrency(-diff)} to refund` : ""}${b.status === "cancelled" ? " · Cancelled" : isFinished(b) ? " · Stay finished" : ""}`;
  };
  showTotal();
  document.getElementById("editForm").addEventListener("input", showTotal);
  document.getElementById("modalCloseBtn").addEventListener("click", closeBookingModal);
  document.getElementById("modalCancelBtn").addEventListener("click", closeBookingModal);
  document.getElementById("editForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (locked) return;
    const next = { guestName: val("edName"), guestPhone: val("edPhone"), guestEmail: val("edEmail"), roomId: val("edRoom"), checkIn: val("edIn"), checkOut: val("edOut"), guests: parseInt(val("edGuests"), 10) || 1 };
    const room = ROOMS.find((r) => r.id === next.roomId);
    const problem =
      !next.guestName || !validEmail(next.guestEmail) ? "Enter a name and a valid email" :
      !validPhone(next.guestPhone) ? "Enter a phone number with at least 10 digits" :
      !(next.checkOut > next.checkIn) ? "Check-out must be after check-in" :
      next.checkIn !== b.checkIn && next.checkIn < todayISO() ? "Check-in cannot move into the past" :
      next.checkOut < todayISO() ? "Check-out cannot be in the past" :
      next.guests > room.capacity ? `${room.name} takes up to ${room.capacity} guests` :
      !isRoomAvailable(next.roomId, next.checkIn, next.checkOut, b.id) ? `${room.name} is taken for some of those nights` : "";
    if (problem) {
      showToast(problem);
      return;
    }
    const total = newTotal();
    const list = loadBookings();
    const saved = list.find((x) => x.id === b.id);
    if (!saved || saved.status === "cancelled") {
      showToast("This booking was cancelled in another window");
      closeBookingModal();
      refreshAll();
      return;
    }
    Object.assign(saved, next, { nights: calcNights(next.checkIn, next.checkOut), totalPrice: total });
    saveBookings(list);
    closeBookingModal();
    refreshAll();
    showToast(`Booking ${b.id} updated`);
  });
  document.getElementById("modalOverlay").classList.add("open");
}

// ---------- Tables ----------
const AV_COLORS = ["#27305c", "#c8643a", "#5d8a6e", "#6b4a7a", "#3d6d7a", "#a47c3a"];
function avatar(name) {
  const initials = String(name).trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `<span class="av" style="background:${AV_COLORS[h % AV_COLORS.length]}">${esc(initials)}</span>`;
}

function bookingRowHtml(b, readonly, i = 0) {
  const room = ROOMS.find((r) => r.id === b.roomId);
  return `<tr class="${b.status === "cancelled" ? "cancelled" : ""}" data-row="${esc(b.id)}" style="animation-delay:${i * 45}ms">
    <td class="bid">${esc(b.id)}</td>
    <td><span class="guest">${avatar(b.guestName)}${esc(b.guestName)}</span></td>
    <td>${room ? room.name : esc(b.roomId)}</td>
    <td>${formatDate(b.checkIn)}</td>
    <td>${formatDate(b.checkOut)}</td>
    <td>${formatCurrency(b.totalPrice)}</td>
    <td><span class="status-pill ${esc(b.status)}">${esc(b.status)}</span></td>
    ${readonly ? "" : `<td><div class="row-actions"><button class="btn btn-ghost btn-sm" data-open="${esc(b.id)}">${isFinished(b) || b.status === "cancelled" ? "View" : "View or change"}</button>${isFinished(b) ? "" : b.status === "confirmed" ? `<button class="btn btn-ghost btn-sm" data-cancel="${esc(b.id)}">Cancel</button>` : `<button class="btn btn-ghost btn-sm" data-restore="${esc(b.id)}">Restore</button>`}</div></td>`}
  </tr>`;
}

function renderBookingsView() {
  const table = document.getElementById("bookingsTable");
  const q = bookingQuery.trim().toLowerCase();
  const bookings = [...loadBookings()]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .filter((b) => bookingFilter === "all" || b.status === bookingFilter)
    .filter((b) => !q || b.guestName.toLowerCase().includes(q) || b.id.toLowerCase().includes(q));
  if (!bookings.length) {
    table.innerHTML = `<tbody><tr><td class="empty-state">${q || bookingFilter !== "all" ? "No bookings match that." : "No bookings yet. Press New booking to add the first one."}</td></tr></tbody>`;
    return;
  }
  table.innerHTML = `
    <thead><tr><th>ID</th><th>Guest</th><th>Room</th><th>Check-in</th><th>Check-out</th><th>Total</th><th>Status</th><th></th></tr></thead>
    <tbody>${bookings.map((b, i) => bookingRowHtml(b, false, i)).join("")}</tbody>`;
  table.querySelectorAll("button[data-open]").forEach((btn) => btn.addEventListener("click", () => openBookingDetails(btn.dataset.open)));
  table.querySelectorAll("button[data-restore]").forEach((btn) => btn.addEventListener("click", () => restoreBooking(btn.dataset.restore)));
  table.querySelectorAll("button[data-cancel]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const b = loadBookings().find((x) => x.id === btn.dataset.cancel);
      if (!b || !confirm(`Cancel ${b.guestName}'s booking, ${formatDate(b.checkIn)} – ${formatDate(b.checkOut)}? The room becomes free for others.`)) return;
      const row = btn.closest("tr");
      row.classList.add("leaving");
      setTimeout(() => cancelBooking(btn.dataset.cancel), reduceMotion ? 0 : 380);
    })
  );
}

// ---------- Dashboard ----------
function computeDashboardStats(bookings) {
  const today = todayISO();
  const active = bookings.filter((b) => b.status !== "cancelled");
  const occupiedRooms = new Set(
    active.filter((b) => b.checkIn <= today && today < b.checkOut).map((b) => b.roomId)
  );
  const occupiedToday = occupiedRooms.size;
  const occupancy = Math.round((occupiedToday / ROOMS.length) * 100);
  const weekEnd = isoDate(addDays(new Date(), 7));
  const bookingsThisWeek = active.filter((b) => b.checkIn >= today && b.checkIn < weekEnd).length;
  const roomsAvailableToday = ROOMS.length - occupiedToday;
  const revenue = monthRevenue(bookings, today.slice(0, 7));
  return { occupancy, bookingsThisWeek, roomsAvailableToday, revenue, occupiedRooms };
}

function renderDashboard() {
  const bookings = loadBookings();
  const stats = computeDashboardStats(bookings);
  const today = todayISO();

  // ring + floor map
  const ring = document.getElementById("ringFg");
  requestAnimationFrame(() => { ring.style.strokeDashoffset = 314.16 * (1 - stats.occupancy / 100); });
  countUp(document.getElementById("ringValue"), stats.occupancy, { suffix: "%" });
  const active = bookings.filter((b) => b.status !== "cancelled" && b.checkIn <= today && today < b.checkOut);
  const floor = document.getElementById("floorMap");
  floor.innerHTML = [...ROOMS].reverse().map((r) => {
    const g = active.find((b) => b.roomId === r.id);
    return `<div class="fw" data-room="${r.id}" title="${r.name}${g ? " — " + esc(g.guestName) : " — free tonight"}"><b>${ROOM_NO[r.id]}</b>${g ? esc(g.guestName.split(" ")[0]) : "Free"}</div>`;
  }).join("");
  // switch the lights on one by one
  floor.querySelectorAll(".fw").forEach((el, i) => {
    if (stats.occupiedRooms.has(el.dataset.room)) setTimeout(() => el.classList.add("on"), reduceMotion ? 0 : 250 + i * 160);
  });

  const statsEl = document.getElementById("dashStats");
  if (!statsEl.children.length) {
    statsEl.innerHTML = `
      <div class="stat-card rise"><div class="stat-label"><svg class="icon"><use href="#icon-calendar"/></svg> Arriving this week</div><div class="stat-value" id="sWeek">0</div></div>
      <div class="stat-card rise" style="animation-delay:80ms"><div class="stat-label"><svg class="icon"><use href="#icon-bed"/></svg> Free tonight</div><div class="stat-value" id="sFree">0</div></div>
      <div class="stat-card rise" style="animation-delay:160ms"><div class="stat-label"><svg class="icon"><use href="#icon-chart"/></svg> Occupancy</div><div class="stat-value" id="sOcc">0%</div></div>
      <div class="stat-card rise" style="animation-delay:240ms"><div class="stat-label"><svg class="icon"><use href="#icon-cash"/></svg> Room revenue, ${new Date().toLocaleDateString("en-IN", { month: "long" })}</div><div class="stat-value" id="sRev">₹0</div></div>`;
  }
  countUp(document.getElementById("sWeek"), stats.bookingsThisWeek);
  countUp(document.getElementById("sFree"), stats.roomsAvailableToday);
  countUp(document.getElementById("sOcc"), stats.occupancy, { suffix: "%" });
  countUp(document.getElementById("sRev"), stats.revenue, { prefix: "₹" });

  // sidebar card
  document.getElementById("sideCard").innerHTML = `Tonight<b>${stats.occupiedRooms.size} of ${ROOMS.length}</b>rooms occupied<div class="bar"><i style="width:0"></i></div>`;
  requestAnimationFrame(() => setTimeout(() => { const i = document.querySelector("#sideCard .bar i"); if (i) i.style.width = stats.occupancy + "%"; }, 50));

  // arrivals & departures
  const arr = bookings.filter((b) => b.status !== "cancelled" && b.checkIn === today);
  const dep = bookings.filter((b) => b.status !== "cancelled" && b.checkOut === today);
  const next = bookings.filter((b) => b.status !== "cancelled" && b.checkIn > today).sort((a, b) => (a.checkIn > b.checkIn ? 1 : -1)).slice(0, 3);
  const item = (b, kind, i) => {
    const room = ROOMS.find((r) => r.id === b.roomId);
    return `<div class="ad-item rise" style="animation-delay:${i * 70}ms"><span class="ad-ic ${kind === "out" ? "out" : "in"}"><svg class="icon"><use href="#icon-${kind === "out" ? "out" : "in"}"/></svg></span>
      <div><b>${esc(b.guestName)}</b><span>${room ? room.short : ""} · ${b.nights} night${b.nights > 1 ? "s" : ""}</span></div>
      <em>${kind === "in" ? "Arriving" : kind === "out" ? "Leaving" : formatDate(b.checkIn)}</em></div>`;
  };
  const list = [...arr.map((b) => ["in", b]), ...dep.map((b) => ["out", b])];
  document.getElementById("adDate").textContent = formatDate(today);
  document.getElementById("arrDep").innerHTML =
    (list.length ? list.map(([k, b], i) => item(b, k, i)).join("") : `<div class="ad-empty">No arrivals or departures today.</div>`) +
    (next.length ? `<div class="ad-empty" style="padding:12px 8px 4px;text-align:left">Coming up</div>` + next.map((b, i) => item(b, "next", i + list.length)).join("") : "");

  const recent = [...bookings].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 5);
  const recentTable = document.getElementById("dashRecentTable");
  if (!recent.length) {
    recentTable.innerHTML = `<tbody><tr><td class="empty-state">No bookings yet. Press New booking to add the first one.</td></tr></tbody>`;
  } else {
    recentTable.innerHTML = `
      <thead><tr><th>ID</th><th>Guest</th><th>Room</th><th>Check-in</th><th>Check-out</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>${recent.map((b, i) => bookingRowHtml(b, true, i)).join("")}</tbody>`;
  }
}

// ---------- View switching ----------
function moveGlider() {
  const active = document.querySelector(".app-tab.active");
  const glider = document.querySelector(".tab-glider");
  if (!active || !glider) return;
  const narrow = window.matchMedia("(max-width: 860px)").matches;
  glider.style.transform = narrow ? `translateX(${active.offsetLeft}px)` : `translateY(${active.offsetTop}px)`;
}

function switchView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
  document.querySelectorAll(".app-tab").forEach((t) => t.classList.toggle("active", t.dataset.view === name));
  moveGlider();
  const titles = { dashboard: greeting(), rooms: "Who's checking in?", bookings: "The guest book" };
  document.getElementById("topHi").textContent = titles[name];
  if (name === "dashboard") renderDashboard();
  if (name === "bookings") renderBookingsView();
  if (name === "rooms") renderRooms();
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

// ---------- Toast ----------
let toastTimer;
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  seedBookingsIfEmpty();

  document.getElementById("topDate").textContent = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  document.getElementById("topHi").textContent = greeting();

  document.getElementById("appTabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".app-tab");
    if (btn) switchView(btn.dataset.view);
  });
  document.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.goto)));
  document.getElementById("newBookingBtn").addEventListener("click", () => switchView("rooms"));
  document.getElementById("modalOverlay").addEventListener("click", (e) => {
    if (e.target.id === "modalOverlay") closeBookingModal();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBookingModal(); });
  window.addEventListener("resize", moveGlider);
  // Keep other open tabs up to date.
  window.addEventListener("storage", (e) => { if (e.key === BOOKINGS_KEY) refreshAll(); });

  document.getElementById("bookingFilters").addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (!c) return;
    bookingFilter = c.dataset.f;
    document.querySelectorAll("#bookingFilters .chip").forEach((x) => x.classList.toggle("on", x === c));
    renderBookingsView();
  });
  document.getElementById("bookingSearch").addEventListener("input", (e) => { bookingQuery = e.target.value; renderBookingsView(); });

  const checkInInput = document.getElementById("searchCheckIn");
  const checkOutInput = document.getElementById("searchCheckOut");
  const guestsInput = document.getElementById("searchGuests");
  const today = todayISO();
  checkInInput.min = today;
  checkOutInput.min = today;
  checkInInput.value = today;
  checkOutInput.value = isoDate(addDays(new Date(), 2));

  document.getElementById("searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    runSearch(checkInInput.value, checkOutInput.value, parseInt(guestsInput.value, 10) || 1);
  });
  document.getElementById("clearSearchBtn").addEventListener("click", () => {
    currentSearch = null;
    renderRooms();
  });

  runSearch(checkInInput.value, checkOutInput.value, parseInt(guestsInput.value, 10));
  renderBookingsView();
  renderDashboard();
  moveGlider();
});
