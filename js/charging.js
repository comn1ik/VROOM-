const reservation = getMyReservation();
// ===== Validate Charging Session =====

if (
    !reservation ||
    reservation.reservationStatus !== "In Progress" ||
    reservation.chargerStatus !== "Occupied"
) {
    alert("No active charging session.");

    window.location.replace("checkin.html");

    throw new Error("No active charging session.");
}


// ===== Display Session Details =====

document.getElementById("reservationId").textContent =
    reservation.reservationId;

document.getElementById("stationName").textContent =
    reservation.stationName;

document.getElementById("chargerId").textContent =
    reservation.chargerId;

document.getElementById("vehicleName").textContent =
    reservation.vehicleName;

document.getElementById("chargerStatus").textContent =
    reservation.chargerStatus;

document.getElementById("price").textContent =
    reservation.pricePerKwh.toFixed(2) + " SAR";
// ===== Charging Variables =====

let batteryLevel = reservation.batteryLevel;
let energyDelivered = 0;
let chargingDuration = 0;
let currentCost = 0;

const batteryCapacity = reservation.batteryCapacity;
const chargingPower = reservation.chargingPower;
const pricePerKwh = reservation.pricePerKwh;

const batteryFill = document.getElementById("batteryFill");
const batteryPercentage = document.getElementById("batteryPercentage");

// ===== Update Battery =====

function updateBattery() {

    batteryFill.style.width = batteryLevel + "%";

    batteryPercentage.textContent =
        batteryLevel.toFixed(0) + "%";

    if (batteryLevel < 20) {

        batteryFill.style.backgroundColor =
            "var(--status-error)";

    } else if (batteryLevel < 80) {

        batteryFill.style.backgroundColor =
            "var(--color-yellow)";

    } else {

        batteryFill.style.backgroundColor =
            "var(--color-primary)";

    }
}

updateBattery();


// ===== Update Charging Details =====

function updateChargingDetails() {

    const hours = Math.floor(chargingDuration / 3600);

    const minutes = Math.floor(
        (chargingDuration % 3600) / 60
    );

    const seconds = chargingDuration % 60;

    document.getElementById("chargingDuration").textContent =
        String(hours).padStart(2, "0") + ":" +
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");

    document.getElementById("energyDelivered").textContent =
        energyDelivered.toFixed(2) + " kWh";

    document.getElementById("currentCost").textContent =
        currentCost.toFixed(2) + " SAR";

}


// ===== Charging Simulation =====
// ===== Reservation Time Limit =====

const sessionStart = new Date(reservation.sessionStart);

const reservationEnd = new Date(
    (reservation.endDate || reservation.reservationDate) + "T" + reservation.endTime
);

const maxChargingDuration = Math.max(
    0,
    Math.floor((reservationEnd - sessionStart) / 1000)
);

const chargingInterval = setInterval(function () {

    // Simulate one minute of charging
   const remainingTime =
    maxChargingDuration - chargingDuration;

if (remainingTime <= 0) {
    endCharging("Reservation time has ended!");
    return;
}

const timeStep = Math.min(60, remainingTime);

chargingDuration += timeStep;

    // Calculate delivered energy
    const addedEnergy = Math.min(
        chargingPower * (timeStep / 3600),
        batteryCapacity * (100 - batteryLevel) / 100
    );

    energyDelivered += addedEnergy;

    // Calculate battery level
    batteryLevel += (addedEnergy / batteryCapacity) * 100;

    batteryLevel = Math.min(batteryLevel, 100);

    // Calculate charging cost
    currentCost = energyDelivered * pricePerKwh;

    // Update the interface
    updateBattery();
    updateChargingDetails();

    // Stop when the battery is full
  if (batteryLevel >= 100) {

    endCharging("Battery fully charged!");

} else if (chargingDuration >= maxChargingDuration) {

    endCharging("Reservation time has ended!");

}

}, 1000);

// ===== End Charging Session =====

function endCharging(reason) {

    clearInterval(chargingInterval);

    reservation.finalBatteryLevel = batteryLevel;
    reservation.energyDelivered = energyDelivered;
    reservation.chargingDuration = chargingDuration;
    reservation.totalCost = currentCost;

    reservation.sessionEnd = new Date().toISOString();
    reservation.endReason = reason;

    reservation.reservationStatus = "Awaiting Payment";
    reservation.paymentStatus = "Unpaid";

    saveReservation(reservation);

    document.getElementById("chargingMessage").textContent =
        reason;

    document.getElementById("endChargingBtn").disabled = true;
   

    setTimeout(function () {

        window.location.href = "payment.html";

    }, 2000);
}
// ===== Manual Stop =====

document.getElementById("endChargingBtn")
    .addEventListener("click", function () {

        endCharging("Charging session ended successfully!");

    });
