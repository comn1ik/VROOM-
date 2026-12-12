// =====================================================
// Booking Page - Reserve / Modify a Charger (S14, S16)
// booking.html                    -> new reservation
// booking.html?stationId=ST001    -> station pre-selected
// booking.html?chargerId=CH002    -> charger pre-selected
// booking.html?edit=RES0001       -> modify an existing reservation
// =====================================================

const user = requireDriver();
setupLogout();

const byId = id => document.getElementById(id);

const bookingForm = byId("bookingForm");
const stationSelect = byId("stationSelect");
const stationAddress = byId("stationAddress");
const chargerList = byId("chargerList");
const vehicleSelect = byId("vehicleSelect");
const vehicleHint = byId("vehicleHint");
const batteryLevelInput = byId("batteryLevel");
const dateInput = byId("reservationDate");
const startTimeInput = byId("startTime");
const durationSelect = byId("duration");
const endTimeInput = byId("endTime");
const confirmBtn = byId("confirmBtn");
const bookingError = byId("bookingError");
const bookingErrorText = byId("bookingErrorText");

let selectedChargerId = null;


// ===== Edit Mode =====

const editId = getParam("edit");
let editingReservation = null;

if (editId) {
    editingReservation = findReservation(editId);

    if (!editingReservation || editingReservation.userEmail !== user.email) {
        alert("Reservation not found.");
        window.location.replace("reservations.html");
        throw new Error("Reservation not found.");
    }

    if (editingReservation.reservationStatus !== "Confirmed") {
        alert("Only confirmed reservations can be modified.");
        window.location.replace("reservations.html");
        throw new Error("Reservation cannot be modified.");
    }

    byId("pageTitle").textContent = "Modify Reservation";
    byId("pageDescription").textContent =
        "Change the charger, vehicle or time of reservation " + editId + ".";
    confirmBtn.textContent = "Save Changes";
    byId("cancelEditLink").hidden = false;
}


// ===== Messages =====

function showError(message) {
    bookingErrorText.textContent = message;
    bookingError.hidden = false;
    bookingError.scrollIntoView({ behavior: "smooth", block: "center" });
}

function clearError() {
    bookingError.hidden = true;
    bookingErrorText.textContent = "";
}


// ===== Stations =====

const stations = getStations();

stations.forEach(function (station) {
    const option = document.createElement("option");
    option.value = station.stationId;
    option.textContent = station.stationName;
    stationSelect.appendChild(option);
});


// ===== Vehicles =====

function getSelectedVehicle() {
    const index = vehicleSelect.value;
    return index === "" ? null : user.vehicles[Number(index)];
}

if (user.vehicles.length === 0) {
    vehicleSelect.disabled = true;
    vehicleHint.innerHTML = 'No vehicles saved. <a href="Vehicle_payment.html">Add a vehicle</a> first.';
} else {
    user.vehicles.forEach(function (vehicle, index) {
        const option = document.createElement("option");
        option.value = index;
        option.textContent =
            vehicle.vehicleName + " (" + vehicle.connectorType + ", " + vehicle.batteryCapacity + " kWh)";
        vehicleSelect.appendChild(option);
    });

    if (user.vehicles.length === 1) {
        vehicleSelect.value = "0";
    }
}


// ===== Chargers =====

function getSelectedCharger() {
    return selectedChargerId ? getCharger(selectedChargerId) : null;
}

function renderChargers() {
    chargerList.replaceChildren();

    const stationId = stationSelect.value;
    const station = getStation(stationId);

    stationAddress.textContent = station
        ? station.address + " · Open " + station.openingHours
        : "";

    if (!station) {
        const empty = document.createElement("p");
        empty.className = "no-payment-methods";
        empty.textContent = "Select a station to see its chargers.";
        chargerList.appendChild(empty);
        return;
    }

    const chargers = getStationChargers(stationId);
    const vehicle = getSelectedVehicle();

    if (chargers.length === 0) {
        const empty = document.createElement("p");
        empty.className = "no-payment-methods";
        empty.textContent = "This station has no chargers yet.";
        chargerList.appendChild(empty);
        return;
    }

    // Drop the selection if the charger is not in this station
    if (!chargers.some(c => c.chargerId === selectedChargerId)) {
        selectedChargerId = null;
    }

    chargers.forEach(function (charger) {
        const outOfService = charger.status === "Out of Service";
        const incompatible = vehicle && vehicle.connectorType !== charger.connectorType;
        const disabled = outOfService || incompatible;

        const option = document.createElement("label");
        option.className = "payment-option charger-option";
        if (disabled) option.classList.add("disabled");

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "charger";
        radio.value = charger.chargerId;
        radio.disabled = disabled;

        const details = document.createElement("div");
        details.className = "payment-option-details";

        const title = document.createElement("strong");
        title.textContent = charger.chargerId + " · " + charger.connectorType + " · " + charger.chargingPower + " kW";

        const info = document.createElement("small");
        info.textContent = charger.pricePerKwh.toFixed(2) + " SAR / kWh";

        details.append(title, info);

        const badge = document.createElement("span");
        badge.className = "charger-badge";

        if (outOfService) {
            badge.textContent = "Out of Service";
            badge.classList.add("badge-error");
        } else if (incompatible) {
            badge.textContent = "Not compatible";
            badge.classList.add("badge-muted");
        } else {
            badge.textContent = charger.status;
            badge.classList.add(charger.status === "Available" ? "badge-available" : "badge-busy");
        }

        option.append(radio, details, badge);
        chargerList.appendChild(option);

        if (charger.chargerId === selectedChargerId && !disabled) {
            radio.checked = true;
            option.classList.add("selected");
        } else if (charger.chargerId === selectedChargerId && disabled) {
            selectedChargerId = null;
        }

        radio.addEventListener("change", function () {
            selectedChargerId = charger.chargerId;

            chargerList.querySelectorAll(".payment-option").forEach(function (item) {
                item.classList.remove("selected");
            });

            option.classList.add("selected");
            updateSummary();
        });
    });
}


// ===== End Time & Summary =====

// Returns { endDate, endTime } or null
function getEnd() {
    if (!dateInput.value || !startTimeInput.value) return null;
    return calculateEnd(dateInput.value, startTimeInput.value, durationSelect.value);
}

function formatEnd(end) {
    if (!end) return "";
    return end.endTime + (end.endDate !== dateInput.value ? " (next day)" : "");
}

function updateSummary() {
    const station = getStation(stationSelect.value);
    const charger = getSelectedCharger();
    const vehicle = getSelectedVehicle();
    const end = getEnd();

    endTimeInput.value = formatEnd(end);

    byId("sumStation").textContent = station ? station.stationName : "-";
    byId("sumCharger").textContent = charger
        ? charger.chargerId + " (" + charger.connectorType + ", " + charger.chargingPower + " kW)"
        : "-";
    byId("sumVehicle").textContent = vehicle ? vehicle.vehicleName : "-";
    byId("sumDate").textContent = dateInput.value ? formatDate(dateInput.value) : "-";
    byId("sumTime").textContent = end
        ? startTimeInput.value + " - " + formatEnd(end)
        : "-";
    byId("sumPrice").textContent = charger ? formatMoney(charger.pricePerKwh) : "-";

    const batteryLevel = Number(batteryLevelInput.value);

    if (charger && vehicle && batteryLevelInput.value !== "" && batteryLevel >= 0 && batteryLevel < 100) {
        const energy = estimateEnergy(
            vehicle.batteryCapacity,
            batteryLevel,
            charger.chargingPower,
            Number(durationSelect.value)
        );

        byId("sumEnergy").textContent = energy.toFixed(2) + " kWh";
        byId("sumCost").textContent = formatMoney(energy * charger.pricePerKwh);
    } else {
        byId("sumEnergy").textContent = "-";
        byId("sumCost").textContent = formatMoney(0);
    }
}


// ===== Events =====

stationSelect.addEventListener("change", function () {
    clearError();
    renderChargers();
    updateSummary();
});

vehicleSelect.addEventListener("change", function () {
    clearError();
    renderChargers();
    updateSummary();
});

[batteryLevelInput, dateInput, startTimeInput, durationSelect].forEach(function (input) {
    input.addEventListener("input", updateSummary);
    input.addEventListener("change", updateSummary);
});

byId("startNowBtn").addEventListener("click", function () {
    dateInput.value = todayString();
    startTimeInput.value = nowTimeString();
    updateSummary();
});


// ===== Initial Values =====

dateInput.min = todayString();

if (editingReservation) {
    stationSelect.value = editingReservation.stationId;
    selectedChargerId = editingReservation.chargerId;

    const vehicleIndex = user.vehicles.findIndex(
        v => v.plateNumber === editingReservation.plateNumber
    );
    if (vehicleIndex !== -1) vehicleSelect.value = String(vehicleIndex);

    batteryLevelInput.value = editingReservation.batteryLevel;
    dateInput.value = editingReservation.reservationDate;
    startTimeInput.value = editingReservation.startTime;
    durationSelect.value = String(editingReservation.durationMinutes || 60);
} else {
    const chargerParam = getParam("chargerId");
    const stationParam = getParam("stationId");
    const chargerFromUrl = chargerParam ? getCharger(chargerParam) : null;

    if (chargerFromUrl) {
        stationSelect.value = chargerFromUrl.stationId;
        selectedChargerId = chargerFromUrl.chargerId;
    } else if (stationParam && getStation(stationParam)) {
        stationSelect.value = stationParam;
    }

    dateInput.value = todayString();
}

renderChargers();
updateSummary();


// ===== Validation =====

function validateBooking() {
    const station = getStation(stationSelect.value);
    const charger = getSelectedCharger();
    const vehicle = getSelectedVehicle();
    const batteryText = batteryLevelInput.value.trim();
    const batteryLevel = Number(batteryText);
    const date = dateInput.value;
    const startTime = startTimeInput.value;
    const duration = Number(durationSelect.value);
    const endInfo = getEnd();

    if (user.paymentMethods.length === 0) {
        return "Please add a payment method in Vehicles & Payment before reserving.";
    }

    if (!station) return "Please select a charging station.";
    if (!charger) return "Please select a charger.";
    if (!vehicle) return "Please select a vehicle.";

    if (charger.status === "Out of Service") {
        return "This charger is out of service. Please choose another charger.";
    }

    if (vehicle.connectorType !== charger.connectorType) {
        return "This charger (" + charger.connectorType + ") is not compatible with your vehicle (" +
            vehicle.connectorType + ").";
    }

    if (batteryText === "" || !Number.isInteger(batteryLevel) || batteryLevel < 0 || batteryLevel > 99) {
        return "Battery level must be a whole number between 0 and 99.";
    }

    if (!date || !startTime) return "Please choose a date and a start time.";

    const start = toDateTime(date, startTime);
    const end = toDateTime(endInfo.endDate, endInfo.endTime);

    // Allow the current minute so "Start now" works
    const now = new Date();
    now.setSeconds(0, 0);

    if (start < now) return "The start time cannot be in the past.";

    const others = getAllReservations().filter(
        r => ACTIVE_RESERVATION_STATUSES.includes(r.reservationStatus) &&
             (!editingReservation || r.reservationId !== editingReservation.reservationId)
    );

    const chargerConflict = others.some(
        r => r.chargerId === charger.chargerId &&
             timesOverlap(start, end, getReservationStart(r), getReservationEnd(r))
    );

    if (chargerConflict) {
        return "This charger is already reserved at that time. Please choose another charger or time window.";
    }

    const driverConflict = others.some(
        r => r.userEmail === user.email &&
             timesOverlap(start, end, getReservationStart(r), getReservationEnd(r))
    );

    if (driverConflict) {
        return "You already have another reservation at this time.";
    }

    if (!Number.isFinite(duration) || duration <= 0) return "Please choose a valid duration.";

    return null;
}


// ===== Save Reservation =====

bookingForm.addEventListener("submit", function (event) {
    event.preventDefault();
    clearError();

    const error = validateBooking();

    if (error) {
        showError(error);
        return;
    }

    const station = getStation(stationSelect.value);
    const charger = getSelectedCharger();
    const vehicle = getSelectedVehicle();
    const batteryLevel = Number(batteryLevelInput.value);
    const duration = Number(durationSelect.value);
    const energy = estimateEnergy(vehicle.batteryCapacity, batteryLevel, charger.chargingPower, duration);

    const oldChargerId = editingReservation ? editingReservation.chargerId : null;

    const reservation = {
        ...(editingReservation || {}),

        reservationId: editingReservation ? editingReservation.reservationId : generateReservationId(),
        userEmail: user.email,

        stationId: station.stationId,
        stationName: station.stationName,

        chargerId: charger.chargerId,
        connectorType: charger.connectorType,
        chargingPower: charger.chargingPower,
        pricePerKwh: charger.pricePerKwh,

        vehicleName: vehicle.vehicleName,
        plateNumber: vehicle.plateNumber,
        batteryCapacity: vehicle.batteryCapacity,
        batteryLevel: batteryLevel,

        reservationDate: dateInput.value,
        startTime: startTimeInput.value,
        endDate: getEnd().endDate,
        endTime: getEnd().endTime,
        durationMinutes: duration,

        estimatedEnergy: Number(energy.toFixed(2)),
        estimatedCost: Number((energy * charger.pricePerKwh).toFixed(2)),

        reservationStatus: "Confirmed",
        chargerStatus: "Reserved",

        createdAt: editingReservation ? editingReservation.createdAt : new Date().toISOString()
    };

    if (editingReservation) {
        reservation.updatedAt = new Date().toISOString();
    }

    confirmBtn.disabled = true;
    confirmBtn.textContent = editingReservation ? "Saving..." : "Confirming...";

    upsertReservation(reservation);

    // The old charger is free again if the driver switched chargers
    if (oldChargerId && oldChargerId !== reservation.chargerId) {
        refreshChargerStatus(oldChargerId);
    }

    // This reservation becomes the one used by the check-in page
    setCurrentReservation(reservation);

    window.location.href = "confirmation.html?id=" + encodeURIComponent(reservation.reservationId) +
        (editingReservation ? "&updated=1" : "");
});
