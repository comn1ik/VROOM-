const reservation = getMyReservation();

if (!reservation) {
    alert("You have no reservation selected for check-in. Please choose one from My Reservations.");
    window.location.replace(localStorage.getItem("currentUser") ? "reservations.html" : "Login.html");
    throw new Error("No reservation for this user.");
}


// ===== Display Reservation Details =====

document.getElementById("reservationId").textContent =
    reservation.reservationId;

document.getElementById("stationName").textContent =
    reservation.stationName;

document.getElementById("chargerId").textContent =
    reservation.chargerId;

document.getElementById("connectorType").textContent =
    reservation.connectorType;

document.getElementById("vehicleName").textContent =
    reservation.vehicleName;

document.getElementById("reservationDate").textContent =
    reservation.reservationDate;

document.getElementById("reservationTime").textContent =
    reservation.startTime + " - " + reservation.endTime;

document.getElementById("price").textContent =
    reservation.pricePerKwh.toFixed(2) + " SAR";

document.getElementById("chargerStatus").textContent =
    reservation.chargerStatus;

// ===== Check-in Button =====

const checkinBtn = document.getElementById("checkinBtn");
const message = document.getElementById("message");

checkinBtn.addEventListener("click", function () {

    // Validate reservation
    if (reservation.reservationStatus !== "Confirmed") {
        message.textContent = "No confirmed reservation.";
        message.style.color = "#DC2626";
        return;
    }

    // Validate charger status
    if (reservation.chargerStatus !== "Reserved") {
        message.textContent = "Charger is not reserved.";
        message.style.color = "#DC2626";
        return;
    }

    // Get current time
    const now = new Date();

    // Get reservation start time
    const start = new Date(
        reservation.reservationDate + "T" +
        reservation.startTime
    );

    // Calculate check-in deadline
    const deadline = new Date(start);


deadline.setMinutes(start.getMinutes() + 10);
    

    // Check if the driver arrived early
    if (now < start) {
        message.textContent = "Your reservation has not started yet.";
        message.style.color = "#DC2626";
        return;
    }

    // Check if the driver arrived late
    if (now > deadline) {

        reservation.reservationStatus = "Cancelled";
        reservation.chargerStatus = "Available";

        saveReservation(reservation);

        document.getElementById("chargerStatus").textContent =
            reservation.chargerStatus;

        message.textContent = "Check-in failed. Your reservation has expired.";
        message.style.color = "#DC2626";

        checkinBtn.disabled = true;
        return;
    }

    // Successful check-in
    reservation.reservationStatus = "In Progress";
    reservation.chargerStatus = "Occupied";
    reservation.sessionStart = now.toISOString();

    saveReservation(reservation);

    document.getElementById("chargerStatus").textContent =
        reservation.chargerStatus;

    message.textContent = "Check-in successful!";
    message.style.color = "#0B7F58";

    checkinBtn.disabled = true;

    // Redirect to charging page
    setTimeout(function () {
        window.location.href = "charging.html";
    }, 1500);

});
