// =====================================================
// Booking Confirmation Page (S19)
// confirmation.html?id=RES0001
// =====================================================

const user = requireDriver();
setupLogout();

const byId = id => document.getElementById(id);

// Cancel any reservation whose check-in time has passed
autoCancelNoShows();

const reservationId = getParam("id") || (getReservation() || {}).reservationId;
const reservation = reservationId ? findReservation(reservationId) : null;

if (!reservation || reservation.userEmail !== user.email) {
    alert("Reservation not found.");
    window.location.replace("reservations.html");
    throw new Error("Reservation not found.");
}


// ===== Display Details =====

byId("reservationId").textContent = reservation.reservationId;
byId("stationName").textContent = reservation.stationName;
byId("chargerInfo").textContent =
    reservation.chargerId + " (" + reservation.connectorType + ", " + reservation.chargingPower + " kW)";
byId("vehicleName").textContent = reservation.vehicleName + " · " + reservation.plateNumber;
byId("reservationDate").textContent = formatDate(reservation.reservationDate);
byId("reservationTime").textContent = formatTimeRange(reservation);
byId("price").textContent = formatMoney(reservation.pricePerKwh);
byId("estimatedEnergy").textContent = Number(reservation.estimatedEnergy || 0).toFixed(2) + " kWh";
byId("estimatedCost").textContent = formatMoney(reservation.estimatedCost);

const created = new Date(reservation.updatedAt || reservation.createdAt);
byId("createdAt").textContent =
    created.toLocaleDateString("en-GB") + " - " +
    created.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

if (getParam("updated")) {
    byId("pageTitle").textContent = "Reservation Updated!";
    byId("pageDescription").textContent = "Your reservation has been changed successfully.";
}


// ===== Status =====

const statusBadge = byId("statusBadge");
const checkinBtn = byId("checkinBtn");
const label = getStatusLabel(reservation);

statusBadge.textContent = label === "Confirmed" ? "✓ Confirmed" : label;
statusBadge.classList.add(getStatusClass(reservation));

if (reservation.reservationStatus !== "Confirmed") {
    checkinBtn.hidden = true;

    byId("pageTitle").textContent = "Reservation " + reservation.reservationId;
    byId("pageDescription").textContent = "This reservation is " + label.toLowerCase() + ".";

    if (reservation.reservationStatus === "Cancelled") {
        byId("completionIcon").textContent = "✕";
        byId("completionIcon").classList.add("cancelled-icon");
        byId("completionTitle").textContent = "Reservation cancelled";
        byId("completionText").textContent =
            (reservation.cancelReason || "This reservation was cancelled.") +
            " The charger has been released for other drivers.";
    } else {
        byId("completionTitle").textContent = "Session " + label.toLowerCase();
        byId("completionText").textContent =
            "You can follow this session from My Reservations.";
    }
}


// ===== Buttons =====

checkinBtn.addEventListener("click", function () {
    setCurrentReservation(reservation);
    window.location.href = "checkin.html";
});

byId("reservationsBtn").addEventListener("click", function () {
    window.location.href = "reservations.html";
});

byId("printBtn").addEventListener("click", function () {
    window.print();
});
