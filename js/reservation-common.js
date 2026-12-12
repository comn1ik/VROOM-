// =====================================================
// Reservation Module - shared helpers
// Used by booking.html, confirmation.html, reservations.html
// =====================================================


// ===== Check Logged-in Driver =====

function requireDriver() {
    const email = localStorage.getItem("currentUser");
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const user = users.find(u => u.email === email);

    if (!email || !user || user.status !== "Active" || user.role !== "Driver") {
        alert("Please log in to continue.");
        localStorage.removeItem("currentUser");
        window.location.replace("Login.html");
        throw new Error("Invalid user.");
    }

    if (!Array.isArray(user.vehicles)) user.vehicles = [];
    if (!Array.isArray(user.paymentMethods)) user.paymentMethods = [];

    return user;
}


// ===== Logout =====

function setupLogout() {
    const logoutbtn = document.getElementById("logoutbtn");

    if (!logoutbtn) return;

    logoutbtn.addEventListener("click", function () {
        localStorage.removeItem("currentUser");
        window.location.href = "Login.html";
    });
}


// ===== URL Parameters =====

function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
}


// ===== Formatting =====

function pad(number) {
    return String(number).padStart(2, "0");
}

function formatMoney(amount) {
    return Number(amount || 0).toFixed(2) + " SAR";
}

function formatDate(date) {
    if (!date) return "-";

    return toDateTime(date, "00:00").toLocaleDateString("en-GB", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatTimeRange(reservation) {
    const nextDay = reservation.endDate && reservation.endDate !== reservation.reservationDate;

    return reservation.startTime + " - " + reservation.endTime + (nextDay ? " (next day)" : "");
}

function dateToString(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

// Start date + "HH:MM" + minutes -> { endDate, endTime }
// The end can be on the next day (e.g. 23:30 + 60 -> 00:30 next day).
function calculateEnd(date, time, minutes) {
    const end = toDateTime(date, time);
    end.setMinutes(end.getMinutes() + Number(minutes));

    return {
        endDate: dateToString(end),
        endTime: pad(end.getHours()) + ":" + pad(end.getMinutes())
    };
}

function todayString() {
    return dateToString(new Date());
}

function nowTimeString() {
    const now = new Date();
    return pad(now.getHours()) + ":" + pad(now.getMinutes());
}


// ===== Estimated Energy & Cost =====
// Same rule as the charging session: the energy is limited by
// what the battery needs and by what the charger can deliver
// in the reserved time.

function estimateEnergy(batteryCapacity, batteryLevel, chargingPower, durationMinutes) {
    const needed = batteryCapacity * (100 - batteryLevel) / 100;
    const possible = chargingPower * (durationMinutes / 60);

    return Math.max(0, Math.min(needed, possible));
}


// ===== Status Display =====

function getStatusLabel(reservation) {
    if (reservation.reservationStatus === "Cancelled" &&
        reservation.cancelReason &&
        reservation.cancelReason.startsWith("No-show")) {
        return "No-show";
    }

    return reservation.reservationStatus;
}

function getStatusClass(reservation) {
    const label = getStatusLabel(reservation);

    const classes = {
        "Confirmed": "status-confirmed",
        "In Progress": "status-progress",
        "Awaiting Payment": "status-progress",
        "Completed": "status-completed",
        "Cancelled": "status-cancelled",
        "No-show": "status-cancelled"
    };

    return classes[label] || "status-completed";
}
