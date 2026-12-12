const reservation = getMyReservation();

// ===== Validate Receipt =====

if (
    !reservation ||
    reservation.paymentStatus !== "Paid" ||
    reservation.reservationStatus !== "Completed"
) {
    alert("No completed payment found.");

    window.location.replace("payment.html");

    throw new Error("No completed payment.");
}
// ===== Display Receipt Details =====

document.getElementById("reservationId").textContent =
    reservation.reservationId;

document.getElementById("stationName").textContent =
    reservation.stationName;


document.getElementById("energyDelivered").textContent =
    reservation.energyDelivered.toFixed(2) + " kWh";

document.getElementById("price").textContent =
    reservation.pricePerKwh.toFixed(2) + " SAR";

document.getElementById("totalPaid").textContent =
    reservation.totalCost.toFixed(2) + " SAR";

document.getElementById("paymentMethod").textContent =
    reservation.paymentMethod + " •••• " +
    reservation.paymentCardLastFour;
    // ===== Format Charging Duration =====

const duration = reservation.chargingDuration;

const hours = Math.floor(duration / 3600);

const minutes = Math.floor((duration % 3600) / 60);

const seconds = duration % 60;

document.getElementById("chargingDuration").textContent =
    String(hours).padStart(2, "0") + ":" +
    String(minutes).padStart(2, "0") + ":" +
    String(seconds).padStart(2, "0");

    // ===== Format Payment Date =====

const paymentDate = new Date(reservation.paymentDate);

document.getElementById("paymentDate").textContent =
    paymentDate.toLocaleDateString("en-GB") + " - " +
    paymentDate.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit"
    });
    // ===== Navigation =====

document.getElementById("historyBtn")
    .addEventListener("click", function () {

        window.location.href = "history.html";

    });
    document.getElementById("homeBtn")
    .addEventListener("click", function () {

                window.location.href = "HOME.html";

    });
