// =====================================================
// Vroom Vroom - Shared Data (LocalStorage)
// =====================================================
// Keys used by all pages:
//   users            -> array of user accounts (Accounts module)
//   currentUser      -> email of the logged-in user
//   stations         -> array of charging stations
//   chargers         -> array of chargers (linked to stations)
//   reservations     -> array of ALL reservations
//   reservation      -> the CURRENT reservation used by
//                       check-in / charging / payment / receipt
//   chargingHistory  -> paid charging sessions
// =====================================================


// ===== Sample Stations =====

const sampleStations = [
    {
        stationId: "ST001",
        stationName: "Riyadh EV Station",
        address: "King Fahd Road, Al Olaya, Riyadh",
        latitude: 24.7136,
        longitude: 46.6753,
        openingHours: "24 hours"
    },
    {
        stationId: "ST002",
        stationName: "Al Malqa Charging Hub",
        address: "Anas Ibn Malik Road, Al Malqa, Riyadh",
        latitude: 24.8125,
        longitude: 46.6201,
        openingHours: "24 hours"
    },
    {
        stationId: "ST003",
        stationName: "Granada Mall Station",
        address: "Eastern Ring Road, Granada, Riyadh",
        latitude: 24.7745,
        longitude: 46.7310,
        openingHours: "24 hours"
    },
    {
        stationId: "ST004",
        stationName: "Diriyah Green Charge",
        address: "Diriyah Gate, Diriyah",
        latitude: 24.7342,
        longitude: 46.5751,
        openingHours: "24 hours"
    }
];


// ===== Sample Chargers =====
// status: "Available" | "Reserved" | "Occupied" | "Out of Service"

const sampleChargers = [
    { chargerId: "CH001", stationId: "ST001", connectorType: "DC", chargingPower: 30, pricePerKwh: 0.80, status: "Available" },
    { chargerId: "CH002", stationId: "ST001", connectorType: "DC", chargingPower: 50, pricePerKwh: 0.95, status: "Available" },
    { chargerId: "CH003", stationId: "ST001", connectorType: "AC", chargingPower: 22, pricePerKwh: 0.55, status: "Available" },
    { chargerId: "CH004", stationId: "ST002", connectorType: "AC", chargingPower: 11, pricePerKwh: 0.45, status: "Available" },
    { chargerId: "CH005", stationId: "ST002", connectorType: "DC", chargingPower: 60, pricePerKwh: 1.00, status: "Available" },
    { chargerId: "CH006", stationId: "ST003", connectorType: "AC", chargingPower: 22, pricePerKwh: 0.60, status: "Out of Service" },
    { chargerId: "CH007", stationId: "ST003", connectorType: "DC", chargingPower: 40, pricePerKwh: 0.85, status: "Available" },
    { chargerId: "CH008", stationId: "ST004", connectorType: "AC", chargingPower: 7,  pricePerKwh: 0.40, status: "Available" }
];


// ===== Sample Reservation (for testing check-in directly) =====

const sampleReservation = {
    reservationId: "RES001",
    stationName: "Riyadh EV Station",
    chargerId: "CH001",
    connectorType: "DC",
    vehicleName: " vehicle ",

    reservationDate: "2026-12-07",
    startTime: "05:00",
    endTime: "05:30",

    pricePerKwh: 0.80,

    reservationStatus: "Confirmed",
    chargerStatus: "Reserved",

    batteryCapacity: 60,
    batteryLevel: 15,
    chargingPower: 30
};


// ===== Initialize Data =====

if (!localStorage.getItem("stations")) {
    localStorage.setItem("stations", JSON.stringify(sampleStations));
}

if (!localStorage.getItem("chargers")) {
    localStorage.setItem("chargers", JSON.stringify(sampleChargers));
}

if (!localStorage.getItem("reservations")) {
    localStorage.setItem("reservations", JSON.stringify([]));
}

// The old shared demo reservation (RES001) is no longer seeded: every driver
// only sees reservations they made themselves.
(function () {
    const current = JSON.parse(localStorage.getItem("reservation") || "null");
    if (current && !current.userEmail) localStorage.removeItem("reservation");
})();


// ===== Generic Helpers =====

function readList(key) {
    try {
        const list = JSON.parse(localStorage.getItem(key));
        return Array.isArray(list) ? list : [];
    } catch (error) {
        return [];
    }
}

function writeList(key, list) {
    localStorage.setItem(key, JSON.stringify(list));
}


// ===== Stations & Chargers =====

function getStations() {
    return readList("stations");
}

function saveStations(stations) {
    writeList("stations", stations);
}

function getStation(stationId) {
    return getStations().find(s => s.stationId === stationId) || null;
}

function getChargers() {
    return readList("chargers");
}

function saveChargers(chargers) {
    writeList("chargers", chargers);
}

function getCharger(chargerId) {
    return getChargers().find(c => c.chargerId === chargerId) || null;
}

function getStationChargers(stationId) {
    return getChargers().filter(c => c.stationId === stationId);
}


// ===== Reservations (all) =====

// Reservations that still hold the charger
const ACTIVE_RESERVATION_STATUSES = ["Confirmed", "In Progress", "Awaiting Payment"];

function getAllReservations() {
    return readList("reservations");
}

function saveAllReservations(reservations) {
    writeList("reservations", reservations);
}

function findReservation(reservationId) {
    return getAllReservations().find(r => r.reservationId === reservationId) || null;
}

function getUserReservations(email) {
    return getAllReservations().filter(r => r.userEmail === email);
}

function generateReservationId() {
    const reservations = getAllReservations();
    const current = getReservation();
    let number = reservations.length + 1;
    let id;

    do {
        id = "RES" + String(number).padStart(4, "0");
        number++;
    } while (
        reservations.some(r => r.reservationId === id) ||
        (current && current.reservationId === id)
    );

    return id;
}

// Adds a new reservation or replaces the one with the same ID
function upsertReservation(reservation) {
    const reservations = getAllReservations();
    const index = reservations.findIndex(r => r.reservationId === reservation.reservationId);

    if (index === -1) reservations.push(reservation);
    else reservations[index] = reservation;

    saveAllReservations(reservations);
    refreshChargerStatus(reservation.chargerId);
}

// Makes a reservation the one used by check-in / charging / payment
function setCurrentReservation(reservation) {
    localStorage.setItem("reservation", JSON.stringify(reservation));
}


// ===== Charger Status =====
// The charger status follows its reservations:
//   In Progress / Awaiting Payment -> Occupied
//   Confirmed                       -> Reserved
//   none                            -> Available
// "Out of Service" is set by the admin and is never overwritten here.

function refreshChargerStatus(chargerId) {
    if (!chargerId) return;

    const chargers = getChargers();
    const charger = chargers.find(c => c.chargerId === chargerId);

    if (!charger || charger.status === "Out of Service") return;

    const active = getAllReservations().filter(
        r => r.chargerId === chargerId &&
             ACTIVE_RESERVATION_STATUSES.includes(r.reservationStatus)
    );

    if (active.some(r => r.reservationStatus !== "Confirmed")) {
        charger.status = "Occupied";
    } else if (active.length > 0) {
        charger.status = "Reserved";
    } else {
        charger.status = "Available";
    }

    saveChargers(chargers);
}


// ===== Time Helpers =====

function toDateTime(date, time) {
    return new Date(date + "T" + time);
}

// A reservation may end on the next day (e.g. 23:30 - 00:30),
// so the end uses endDate when it exists.
function getReservationStart(reservation) {
    return toDateTime(reservation.reservationDate, reservation.startTime);
}

function getReservationEnd(reservation) {
    return toDateTime(reservation.endDate || reservation.reservationDate, reservation.endTime);
}

function timesOverlap(startA, endA, startB, endB) {
    return startA < endB && startB < endA;
}


// ===== Auto-cancel No-shows (S15) =====
// A confirmed reservation is cancelled if the driver does not
// check in within 10 minutes of the start time.

const CHECK_IN_LIMIT_MINUTES = 10;

function cancelAsNoShow(reservation) {
    reservation.reservationStatus = "Cancelled";
    reservation.chargerStatus = "Available";
    reservation.cancelReason = "No-show: no check-in within " + CHECK_IN_LIMIT_MINUTES + " minutes";
    reservation.cancelledAt = new Date().toISOString();

    upsertReservation(reservation);

    const current = getReservation();
    if (current && current.reservationId === reservation.reservationId) {
        setCurrentReservation(reservation);
    }
}

function autoCancelNoShows() {
    const now = new Date();
    const cancelled = [];

    getAllReservations().forEach(function (reservation) {
        if (reservation.reservationStatus !== "Confirmed") return;

        const deadline = toDateTime(reservation.reservationDate, reservation.startTime);
        deadline.setMinutes(deadline.getMinutes() + CHECK_IN_LIMIT_MINUTES);

        if (now > deadline) {
            cancelAsNoShow(reservation);
            cancelled.push(reservation);
        }
    });

    return cancelled;
}



// ===== Current Reservation (used by check-in, charging, payment, receipt) =====

function getReservation() {
    return JSON.parse(
        localStorage.getItem("reservation")
    );
}

// The current reservation, but only if it belongs to the logged-in user
function getMyReservation() {
    const reservation = getReservation();
    const email = localStorage.getItem("currentUser");
    if (!reservation || !email || reservation.userEmail !== email) return null;
    return reservation;
}

function saveReservation(reservation) {
    localStorage.setItem(
        "reservation",
        JSON.stringify(reservation)
    );

    // Keep the reservations list and the charger status in sync
    if (reservation && findReservation(reservation.reservationId)) {
        upsertReservation(reservation);
    }
}


// admin-data.js - reads the team's shared data (data.js) and adds simulated history for reports.
// data.js must be loaded BEFORE this file.
(function () {
  let seed = 2026;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  // ---- real stations and chargers (from data.js / localStorage) ----
  const chargers = getChargers().map(c => ({
    id: c.chargerId, stationId: c.stationId, connector: c.connectorType,
    price: c.pricePerKwh, status: c.status }));
  const stations = getStations().map(s => ({
    id: s.stationId, name: s.stationName,
    active: chargers.some(c => c.stationId === s.stationId && c.status !== 'Out of Service') }));

  // ---- simulated 30-day history over the real chargers ----
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const reservations = [];
  for (let d = 29; d >= 0; d--) {
    const date = new Date(today); date.setDate(today.getDate() - d);
    const weekend = [5, 6].includes(date.getDay());
    const count = Math.round((weekend ? 10 : 6) + rnd() * 5);
    for (let k = 0; k < count; k++) {
      const ch = chargers[Math.floor(Math.pow(rnd(), 1.4) * chargers.length)]; // some chargers busier
      const cancelled = rnd() < 0.14, noShow = !cancelled && rnd() < 0.05;
      const kwh = cancelled || noShow ? 0 : Math.round((8 + rnd() * 42) * 10) / 10;
      reservations.push({ date: date.toISOString().slice(0, 10), chargerId: ch.id, stationId: ch.stationId,
        status: cancelled ? 'Cancelled' : noShow ? 'No-show' : 'Completed',
        kwh: kwh, revenue: Math.round(kwh * ch.price * 100) / 100 });
    }
  }

  // ---- real reservations made in the app (added on top) ----
  getAllReservations().forEach(r => {
    const ch = chargers.find(c => c.id === r.chargerId);
    if (!ch) return;
    const status = r.reservationStatus === 'Cancelled' ? 'Cancelled'
                 : r.reservationStatus === 'Completed' ? 'Completed' : null;
    if (status) reservations.push({ date: r.reservationDate, chargerId: ch.id, stationId: ch.stationId, status: status,
      kwh: Number(r.energyDelivered) || 0, revenue: Number(r.totalCost) || 0 });
  });

  // ---- users: real accounts if they exist, otherwise demo users ----
  const real = readList('users').filter(u => u.role !== 'admin');
  const users = real.length
    ? real.map((u, i) => ({ id: i + 1, name: u.fullName || u.name || u.email, email: u.email, status: u.status || 'Active' }))
    : [{ id: 1, name: 'Noura Alharbi', email: 'noura@example.com', status: 'Active' },
       { id: 2, name: 'Faisal Alotaibi', email: 'faisal@example.com', status: 'Active' },
       { id: 3, name: 'Reem Alqahtani', email: 'reem@example.com', status: 'Suspended' }];

  window.VroomData = { stations, chargers, reservations, users, today,
    saveUsers() { // write the status back to the real accounts
      const all = readList('users');
      users.forEach(u => { const r = all.find(x => x.email === u.email); if (r) r.status = u.status; });
      writeList('users', all);
    } };
})();
document.addEventListener("DOMContentLoaded", function () {

    const page = document.body;
    if (!page.classList.contains("admin-page")) return;

    const main = document.querySelector(".admin-page .main");
    const sidebar = document.querySelector(".admin-page .sidebar");
    if (!main) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(hover: hover)").matches;

    function iconUrl(name) {
        return new URL("assests/Icons/" + name + ".svg", location.href).href;
    }

    page.classList.add("vv-theme", "vv-admin");

    const linkIcons = {
        "AdminDashboard.html": "house",
        "AdminAnalytics.html": "clock",
        "AdminFlagged.html": "circle-alert",
        "AdminReport.html": "hash",
        "AdminStations.html": "map-pin",
        "AdminChargers.html": "plug",
        "AdminUsers.html": "user",
        "Login.html": "log-out"
    };

    if (sidebar) {
        sidebar.querySelectorAll(":scope > a").forEach(function (link) {
            const href = link.getAttribute("href");
            if (linkIcons[href] && !link.querySelector("img")) {
                link.insertAdjacentHTML("afterbegin", '<img src="' + iconUrl(linkIcons[href]) + '" alt="">');
            }
            if (href === "Login.html") {
                link.classList.add("vv-logout");
                link.addEventListener("click", function () { localStorage.removeItem("currentUser"); });
            }
        });
    }

    const pageIcons = {
        "admindashboard": "house",
        "adminanalytics": "clock",
        "adminflagged": "circle-alert",
        "adminreport": "hash",
        "adminstations": "map-pin",
        "adminchargers": "plug",
        "adminusers": "user"
    };
    const pageName = location.pathname.split("/").pop().replace(".html", "").toLowerCase();

    let banner = main.querySelector(":scope > .page-head");
    if (!banner) {
        const title = main.querySelector(":scope > h1");
        if (title) {
            banner = document.createElement("div");
            title.before(banner);
            banner.appendChild(title);
            const sub = banner.nextElementSibling;
            if (sub && sub.classList.contains("sub")) banner.appendChild(sub);
        }
    }

    if (banner) {
        banner.classList.add("vv-banner");
        banner.style.setProperty("--vv-icon", 'url("' + iconUrl(pageIcons[pageName] || "zap") + '")');

        let next = banner.nextElementSibling;
        while (next && (next.hidden || next.offsetHeight === 0)) next = next.nextElementSibling;
        if (next) {
            banner.classList.add("has-overlap");
            next.classList.add("vv-overlap");
        }
    }

    const blobs = document.createElement("div");
    blobs.className = "vv-admin-blobs";
    blobs.setAttribute("aria-hidden", "true");
    blobs.innerHTML = "<span></span><span></span><span></span>";
    main.prepend(blobs);

    const statIcons = [
        ["out of service", "circle-alert", "red"],
        ["flagged", "circle-alert", "red"],
        ["in use", "zap", "yellow"],
        ["occupied", "zap", "yellow"],
        ["share", "hash", "yellow"],
        ["avg", "clock", "navy"],
        ["cancel", "filter-x", "red"],
        ["completed", "circle-check", "green"],
        ["suspended", "lock", "red"],
        ["revenue", "wallet", "yellow"],
        ["available", "circle-check", "green"],
        ["reserved", "calendar", "blue"],
        ["reservation", "calendar", "blue"],
        ["session", "battery-charging", "green"],
        ["active", "user", "green"],
        ["user", "user", "navy"],
        ["station", "map-pin", "green"],
        ["charger", "plug", "blue"]
    ];

    function countUp(element) {
        const finalText = element.textContent.trim();
        const match = finalText.match(/^(\d+(?:\.\d+)?)(.*)$/);
        if (!match || parseFloat(match[1]) === 0) return;

        const finalValue = parseFloat(match[1]);
        const decimals = (match[1].split(".")[1] || "").length;
        const start = performance.now();

        (function step(now) {
            const progress = Math.min((now - start) / 1000, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            element.textContent = (finalValue * eased).toFixed(decimals) + match[2];
            if (progress < 1) requestAnimationFrame(step);
            else element.textContent = finalText;
        })(start);
    }

    const seen = new WeakSet();

    function refresh() {
        let boxIndex = 0;

        main.querySelectorAll(".card").forEach(function (card) {
            if (seen.has(card)) return;
            seen.add(card);

            if (!reduceMotion) {
                card.classList.add("vv-new");
                card.style.setProperty("--i", Math.min(boxIndex, 6));
                boxIndex++;
            }

            if (!card.classList.contains("stat")) return;

            card.classList.add("vv-tilt");

            const label = card.querySelector(".label");
            if (label && !card.querySelector(".vv-stat-icon")) {
                const text = (label.dataset.en || label.textContent).toLowerCase();
                const found = statIcons.find(item => text.includes(item[0])) || ["", "zap", "green"];
                card.insertAdjacentHTML("afterbegin",
                    '<span class="vv-stat-icon ' + found[2] + '"><img src="' + iconUrl(found[1]) + '" alt=""></span>');
            }

            const value = card.querySelector(".value");
            if (value && !reduceMotion) countUp(value);
        });

        main.querySelectorAll("tbody").forEach(function (body) {
            let rowIndex = 0;
            body.querySelectorAll(":scope > tr").forEach(function (row) {
                if (seen.has(row)) return;
                seen.add(row);
                row.classList.add("vv-row");
                row.style.setProperty("--r", Math.min(rowIndex, 10));
                rowIndex++;
            });
        });

        main.querySelectorAll(".trend, #utilization, #chart").forEach(function (chart) {
            chart.querySelectorAll(":scope > .day, :scope > .bar-row").forEach(function (item, index) {
                item.style.setProperty("--d", index);
            });
        });
    }

    refresh();

    let pending = false;
    new MutationObserver(function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () {
            pending = false;
            refresh();
        });
    }).observe(main, { childList: true, subtree: true });

    if (hasMouse && !reduceMotion) {
        main.addEventListener("mousemove", function (event) {
            const card = event.target.closest(".vv-tilt");
            if (!card) return;

            const box = card.getBoundingClientRect();
            const x = (event.clientX - box.left) / box.width;
            const y = (event.clientY - box.top) / box.height;

            card.classList.add("is-hover");
            card.style.setProperty("--ry", ((x - 0.5) * 10).toFixed(2) + "deg");
            card.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
            card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
            card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });

        main.addEventListener("mouseout", function (event) {
            const card = event.target.closest(".vv-tilt");
            if (!card || card.contains(event.relatedTarget)) return;

            card.classList.remove("is-hover");
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
        });
    }
});
const ADMIN_AR = {
    "Vroom-Admin Dashboard": "لوحة التحكم | Vroom Vroom",
    "Vroom-Admin Stations": "إدارة المحطات | Vroom Vroom",
    "Vroom-Admin Chargers": "إدارة الشواحن | Vroom Vroom",
    "Vroom-Admin Users": "إدارة المستخدمين | Vroom Vroom",
    "Vroom-Admin Analytics": "التحليلات | Vroom Vroom",
    "Vroom-Admin Reports": "التقارير | Vroom Vroom",
    "Vroom-Admin Flagged Chargers": "الشواحن المعطلة | Vroom Vroom",
    "logo": "الشعار",

    "Dashboard": "لوحة التحكم",
    "Analytics": "التحليلات",
    "Flagged Chargers": "الشواحن المعطلة",
    "Reports": "التقارير",
    "Stations": "المحطات",
    "Chargers": "الشواحن",
    "Users": "المستخدمون",
    "Log out": "تسجيل الخروج",

    "Platform status at a glance. Data is simulated.": "نظرة سريعة على حالة المنصة. البيانات تجريبية.",
    "Manage Stations": "إدارة المحطات",
    "Add, edit and delete charging stations. Changes are saved in this browser.": "أضف محطات الشحن وعدّلها واحذفها. تُحفظ التغييرات في هذا المتصفح.",
    "Manage Chargers": "إدارة الشواحن",
    "Add chargers, set connector type and price, and change charger status. Changes are saved in this browser.": "أضف الشواحن وحدد نوع الموصل والسعر وغيّر حالة الشاحن. تُحفظ التغييرات في هذا المتصفح.",
    "Manage Users": "إدارة المستخدمين",
    "View driver accounts and suspend or restore them. Changes are saved in this browser.": "اعرض حسابات السائقين وأوقفها أو أعد تفعيلها. تُحفظ التغييرات في هذا المتصفح.",
    "Charger utilization and reservation trends. Data is simulated.": "استخدام الشواحن واتجاهات الحجوزات. البيانات تجريبية.",
    "Generate usage, revenue and utilization reports. Data is simulated.": "أنشئ تقارير الاستخدام والإيرادات وتحليل الاستخدام. البيانات تجريبية.",
    "Out-of-service chargers that need maintenance. Data is simulated.": "الشواحن خارج الخدمة التي تحتاج إلى صيانة. البيانات تجريبية.",

    "Total stations": "إجمالي المحطات",
    "Total chargers": "إجمالي الشواحن",
    "Registered users": "المستخدمون المسجلون",
    "Today's sessions": "جلسات اليوم",
    "Today's revenue": "إيرادات اليوم",
    "Chargers in use": "شواحن قيد الاستخدام",
    "Out of service": "خارج الخدمة",
    "Out of Service": "خارج الخدمة",
    "Reservations and cancellations (last 7 days)": "الحجوزات والإلغاءات (آخر 7 أيام)",
    "Reservations and cancellations": "الحجوزات والإلغاءات",
    "Reservations": "الحجوزات",
    "Cancellations": "الإلغاءات",
    "User accounts": "حسابات المستخدمين",
    "Name": "الاسم",
    "Email": "البريد الإلكتروني",
    "Phone": "الجوال",
    "Status": "الحالة",
    "Action": "الإجراء",
    "Actions": "الإجراءات",
    "Restore": "إعادة تفعيل",
    "Suspend": "إيقاف",
    "Active": "نشط",
    "Suspended": "موقوف",
    "No user accounts yet.": "لا توجد حسابات مستخدمين بعد.",

    "Period": "الفترة",
    "Station": "المحطة",
    "Search": "بحث",
    "Daily (today)": "يومي (اليوم)",
    "Weekly (last 7 days)": "أسبوعي (آخر 7 أيام)",
    "Monthly (last 30 days)": "شهري (آخر 30 يوماً)",
    "All stations": "جميع المحطات",
    "All statuses": "جميع الحالات",
    "Completed sessions": "الجلسات المكتملة",
    "Cancellation rate": "نسبة الإلغاء",
    "Avg sessions per charger": "متوسط الجلسات لكل شاحن",
    "Charger utilization": "استخدام الشواحن",
    "Overused": "مرتفع",
    "Underused": "منخفض",
    "Normal": "طبيعي",
    "No data found for the selected period and station.": "لا توجد بيانات للفترة والمحطة المختارتين.",

    "Flagged chargers": "الشواحن المعطلة",
    "Share of chargers": "نسبة الشواحن",
    "Stations affected": "المحطات المتأثرة",
    "Chargers to send for maintenance": "شواحن تحتاج إلى صيانة",
    "Charger": "الشاحن",
    "Connector": "الموصل",
    "Power": "القدرة",
    "Active reservations": "الحجوزات النشطة",
    "No flagged chargers. All chargers are working.": "لا توجد شواحن معطلة. جميع الشواحن تعمل.",

    "Report type": "نوع التقرير",
    "Usage report": "تقرير الاستخدام",
    "Revenue report": "تقرير الإيرادات",
    "Utilization analysis": "تحليل الاستخدام",
    "Choose a period": "اختر فترة",
    "Generate report": "إنشاء التقرير",
    "Export CSV": "تصدير CSV",
    "Energy delivered": "الطاقة المستهلكة",
    "Usage by station": "الاستخدام حسب المحطة",
    "Completed": "مكتملة",
    "Cancelled": "ملغاة",
    "No-shows": "عدم الحضور",
    "Energy (kWh)": "الطاقة (ك.و.س)",
    "Total revenue": "إجمالي الإيرادات",
    "Paid sessions": "الجلسات المدفوعة",
    "Average per session": "المتوسط لكل جلسة",
    "Top station": "المحطة الأعلى",
    "Revenue by station": "الإيرادات حسب المحطة",
    "Revenue": "الإيرادات",
    "Busiest charger": "الشاحن الأكثر استخداماً",
    "Least used charger": "الشاحن الأقل استخداماً",
    "Average sessions per charger": "متوسط الجلسات لكل شاحن",
    "Overused / underused": "مرتفع / منخفض الاستخدام",
    "Sessions": "الجلسات",
    "Compared to average": "مقارنة بالمتوسط",
    "Level": "المستوى",
    "Choose a valid period: daily, weekly or monthly.": "اختر فترة صحيحة: يومي أو أسبوعي أو شهري.",
    "Report generation failed. Please try again.": "فشل إنشاء التقرير. حاول مرة أخرى.",

    "Add station": "إضافة محطة",
    "Edit station": "تعديل المحطة",
    "Name or address": "الاسم أو العنوان",
    "ID": "الرقم",
    "Address": "العنوان",
    "Opening hours": "ساعات العمل",
    "24 hours": "24 ساعة",
    "Edit": "تعديل",
    "Delete": "حذف",
    "Cancel": "إلغاء",
    "Station name": "اسم المحطة",
    "Latitude": "خط العرض",
    "Longitude": "خط الطول",
    "Save station": "حفظ المحطة",
    "Delete station": "حذف المحطة",
    "Station updated.": "تم تحديث المحطة.",
    "Station added.": "تمت إضافة المحطة.",
    "Station deleted.": "تم حذف المحطة.",
    "No stations found. Click \"Add station\" to create one.": "لا توجد محطات. اضغط \"إضافة محطة\" لإنشاء واحدة.",
    "Enter the station name.": "أدخل اسم المحطة.",
    "A station with this name already exists.": "توجد محطة بهذا الاسم مسبقاً.",
    "Enter the station address.": "أدخل عنوان المحطة.",
    "Enter a number between -90 and 90.": "أدخل رقماً بين -90 و90.",
    "Enter a number between -180 and 180.": "أدخل رقماً بين -180 و180.",
    "Enter the opening hours.": "أدخل ساعات العمل.",

    "Add charger": "إضافة شاحن",
    "Available": "متاح",
    "Reserved": "محجوز",
    "Occupied": "مشغول",
    "Price per kWh": "السعر لكل ك.و.س",
    "Connector type": "نوع الموصل",
    "Charging power (kW)": "قدرة الشحن (ك.و)",
    "Price per kWh (SAR)": "السعر لكل ك.و.س (ر.س)",
    "Save charger": "حفظ الشاحن",
    "Delete charger": "حذف الشاحن",
    "Charger updated.": "تم تحديث الشاحن.",
    "Charger added.": "تمت إضافة الشاحن.",
    "Charger deleted.": "تم حذف الشاحن.",
    "No chargers found. Click \"Add charger\" to register one.": "لا توجد شواحن. اضغط \"إضافة شاحن\" لتسجيل واحد.",
    "Add a station first, then register the charger.": "أضف محطة أولاً، ثم سجّل الشاحن.",
    "Enter a power between 1 and 350 kW.": "أدخل قدرة بين 1 و350 ك.و.",
    "Enter a price between 0.01 and 10 SAR.": "أدخل سعراً بين 0.01 و10 ر.س.",

    "Total users": "إجمالي المستخدمين",
    "Name or email": "الاسم أو البريد الإلكتروني",
    "No users match your search.": "لا يوجد مستخدمون مطابقون لبحثك.",
    "No user accounts yet. Accounts appear here after drivers register.": "لا توجد حسابات بعد. تظهر الحسابات هنا بعد تسجيل السائقين.",
    "Suspend account": "إيقاف الحساب",
    "Restore account": "إعادة تفعيل الحساب",

    "Sun": "الأحد", "Mon": "الاثنين", "Tue": "الثلاثاء", "Wed": "الأربعاء",
    "Thu": "الخميس", "Fri": "الجمعة", "Sat": "السبت"
};
const ADMIN_MONTHS = { Jan: "يناير", Feb: "فبراير", Mar: "مارس", Apr: "أبريل", May: "مايو", Jun: "يونيو",
                       Jul: "يوليو", Aug: "أغسطس", Sep: "سبتمبر", Oct: "أكتوبر", Nov: "نوفمبر", Dec: "ديسمبر" };
const ADMIN_PERIODS = { daily: "يومي", weekly: "أسبوعي", monthly: "شهري" };

const ADMIN_AR_PATTERNS = [
    [/^(\d+) of (\d+) reservations were cancelled this week \((\d+)%\)\.$/, "أُلغي $1 من أصل $2 حجز هذا الأسبوع ($3%)."],
    [/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})$/, function (m, mon, day) { return day + " " + ADMIN_MONTHS[mon]; }],
    [/^(.+): (\d+) reservations$/, function (m, label, n) { return adminTranslate(label) + ": " + n + " حجز"; }],
    [/^(.+): (\d+) cancellations$/, function (m, label, n) { return adminTranslate(label) + ": " + n + " إلغاء"; }],
    [/^(\d+) reservations$/, "$1 حجز"],
    [/^(\d+) cancellations$/, "$1 إلغاء"],
    [/^Reservations \((daily|weekly|monthly)\)$/, function (m, p) { return "الحجوزات (" + ADMIN_PERIODS[p] + ")"; }],
    [/^Revenue \((daily|weekly|monthly)\)$/, function (m, p) { return "الإيرادات (" + ADMIN_PERIODS[p] + ")"; }],
    [/^Completed sessions per charger \((daily|weekly|monthly)\)$/, function (m, p) { return "الجلسات المكتملة لكل شاحن (" + ADMIN_PERIODS[p] + ")"; }],
    [/^Stations \((\d+)\)$/, "المحطات ($1)"],
    [/^Chargers \((\d+)\)$/, "الشواحن ($1)"],
    [/^Users \((\d+)\)$/, "المستخدمون ($1)"],
    [/^Edit charger (\S+)$/, "تعديل الشاحن $1"],
    [/^Change status of (\S+)$/, "تغيير حالة $1"],
    [/^Status of (\S+) changed to (.+?)\.(?: (\d+) active reservation\(s\) cancelled\.)?$/, function (m, id, status, n) {
        return "تم تغيير حالة " + id + " إلى " + adminTranslate(status) + "." + (n ? " تم إلغاء " + n + " حجز نشط." : "");
    }],
    [/^Delete charger (\S+)\?(?: Its (\d+) active reservation\(s\) will be cancelled\.)? This cannot be undone\.$/, function (m, id, n) {
        return "حذف الشاحن " + id + "؟" + (n ? " سيتم إلغاء " + n + " حجز نشط عليه." : "") + " لا يمكن التراجع عن ذلك.";
    }],
    [/^Delete "(.+)"\? Its (\d+) charger\(s\) will be deleted too(?: and (\d+) active reservation\(s\) will be cancelled)?\. This cannot be undone\.$/, function (m, name, c, n) {
        return "حذف \"" + name + "\"؟ سيتم حذف شواحنها (" + c + ") أيضاً" + (n ? " وإلغاء " + n + " حجز نشط" : "") + ". لا يمكن التراجع عن ذلك.";
    }],
    [/^Suspend (.+)\? They will not be able to log in until the account is restored\.$/, "إيقاف $1؟ لن يتمكن من تسجيل الدخول حتى تتم إعادة تفعيل الحساب."],
    [/^Restore (.+)\? They will be able to log in again\.$/, "إعادة تفعيل $1؟ سيتمكن من تسجيل الدخول مرة أخرى."],
    [/^(.+) is now active\.$/, "تمت إعادة تفعيل حساب $1."],
    [/^(.+) is now suspended\.$/, "تم إيقاف حساب $1."]
];

function adminTranslate(text) {
    const clean = text.trim().replace(/\s+/g, " ");
    if (!clean) return text;

    let result = ADMIN_AR[clean];

    if (result === undefined) {
        for (const [pattern, replacement] of ADMIN_AR_PATTERNS) {
            if (pattern.test(clean)) {
                result = clean.replace(pattern, replacement);
                break;
            }
        }
    }

    let value = result === undefined ? clean : result;
    value = value
        .replace(/(\d+(?:\.\d+)?) SAR\b/g, "$1 ر.س")
        .replace(/(\d+(?:\.\d+)?) kWh\b/g, "$1 ك.و.س")
        .replace(/(\d+(?:\.\d+)?) kW\b/g, "$1 ك.و");

    if (value === clean) return text;
    return text.match(/^\s*/)[0] + value + text.match(/\s*$/)[0];
}

const adminArabic = localStorage.getItem("lang") === "ar";
const adminPage = document.body.classList.contains("admin-page");

if (adminPage && adminArabic) {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
}

document.addEventListener("DOMContentLoaded", function () {

    if (!adminPage) return;

    const brand = document.querySelector(".admin-page .sidebar .brand");
    if (brand) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "vv-lang-toggle vv-admin-lang";
        button.textContent = adminArabic ? "English" : "العربية";
        button.addEventListener("click", function () {
            localStorage.setItem("lang", adminArabic ? "en" : "ar");
            window.location.reload();
        });
        brand.after(button);
    }

    if (!adminArabic) return;

    function keepOptionValue(option) {
        if (option && option.tagName === "OPTION" && !option.hasAttribute("value")) {
            option.setAttribute("value", option.textContent.trim());
        }
    }

    function translateNode(root) {
        if (root.nodeType === Node.TEXT_NODE) {
            const parent = root.parentElement;
            keepOptionValue(parent);
            if (parent && parent.classList.contains("label") && !parent.dataset.en) {
                parent.dataset.en = root.nodeValue.trim();
            }
            const translated = adminTranslate(root.nodeValue);
            if (translated !== root.nodeValue) root.nodeValue = translated;
            return;
        }
        if (root.nodeType !== Node.ELEMENT_NODE) return;
        if (["SCRIPT", "STYLE"].includes(root.tagName)) return;

        keepOptionValue(root);

        ["placeholder", "aria-label", "title", "alt"].forEach(function (attribute) {
            const value = root.getAttribute(attribute);
            if (value) {
                const translated = adminTranslate(value);
                if (translated !== value) root.setAttribute(attribute, translated);
            }
        });

        root.childNodes.forEach(translateNode);
    }

    document.title = adminTranslate(document.title);
    translateNode(document.body);

    new MutationObserver(function (changes) {
        changes.forEach(function (change) {
            if (change.type === "childList") change.addedNodes.forEach(translateNode);
            else translateNode(change.target);
        });
    }).observe(document.body, {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["placeholder", "aria-label", "title", "alt"]
    });
});