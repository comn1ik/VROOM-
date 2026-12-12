const reservation = getMyReservation();

if (
    !reservation ||
    reservation.reservationStatus !== "Awaiting Payment" ||
    reservation.paymentStatus !== "Unpaid"
) {
    alert("No pending payment.");

    window.location.replace("checkin.html");

    throw new Error("No pending payment.");
}
// ===== Display Payment Summary =====

document.getElementById("reservationId").textContent =
    reservation.reservationId;

document.getElementById("stationName").textContent =
    reservation.stationName;

document.getElementById("energyDelivered").textContent =
    reservation.energyDelivered.toFixed(2) + " kWh";

document.getElementById("price").textContent =
    reservation.pricePerKwh.toFixed(2) + " SAR";

document.getElementById("totalAmount").textContent =
    reservation.totalCost.toFixed(2) + " SAR";

const payBtn = document.getElementById("payBtn");

payBtn.textContent =
    "Pay " + reservation.totalCost.toFixed(2) + " SAR";


    // ===== Get Current User =====

const currentUser = localStorage.getItem("currentUser");

const users = JSON.parse(
    localStorage.getItem("users")
) || [];

const user = users.find(
    u => u.email === currentUser
);
// ===== Validate Current User =====

if (
    !currentUser ||
    !user ||
    user.status !== "Active" ||
    user.role !== "Driver"
) {
    alert("Please log in to continue.");

    window.location.replace("Login.html");

    throw new Error("Invalid user.");
}
// ===== Get Saved Payment Methods =====

const paymentMethods = Array.isArray(user.paymentMethods)
    ? user.paymentMethods
    : [];

const paymentMethodsContainer =
    document.getElementById("paymentMethods");

let selectedPayment = null;
const managePaymentMethods =
    document.getElementById("managePaymentMethods");

managePaymentMethods.href = "Vehicle_payment.html";

managePaymentMethods.hidden = false;
// ===== Display Payment Methods =====

function displayPaymentMethods() {

    paymentMethodsContainer.replaceChildren();

    if (paymentMethods.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.className = "no-payment-methods";

        emptyMessage.textContent =
            "No saved payment methods.";

        paymentMethodsContainer.appendChild(emptyMessage);

        payBtn.disabled = true;

        return;
    }

    paymentMethods.forEach(function (payment, index) {

        const option = document.createElement("label");

        option.className = "payment-option";

        const radio = document.createElement("input");

        radio.type = "radio";
        radio.name = "paymentMethod";
        radio.value = index;

        const details = document.createElement("div");

        details.className = "payment-option-details";

        const method = document.createElement("strong");

        method.textContent = payment.paymentMethod;

        const cardNumber = document.createElement("small");

        cardNumber.textContent =
            "•••• •••• •••• " + payment.demoCardNumber;

        details.append(method, cardNumber);

        option.append(radio, details);

        paymentMethodsContainer.appendChild(option);

        radio.addEventListener("change", function () {

            selectedPayment = payment;

            document.querySelectorAll(".payment-option")
                .forEach(function (item) {

                    item.classList.remove("selected");

                });

            option.classList.add("selected");

            payBtn.disabled = false;

        });

    });

}

displayPaymentMethods();



function simulatePayment(payment) {

    const today = new Date();

    const currentMonth =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0");

    if (payment.expiryDate < currentMonth) {
        return false;
    }

    return payment.demoCardNumber !== "0000";
}
// ===== Process Payment =====



const message = document.getElementById("message");

payBtn.addEventListener("click", function () {

    if (!selectedPayment) {
        message.textContent =
            "Please select a payment method.";

        message.style.color = "var(--status-error)";
        return;
    }

    payBtn.disabled = true;

    payBtn.textContent = "Processing Payment...";

    message.textContent = "";

    document.querySelectorAll(
        'input[name="paymentMethod"]'
    ).forEach(function (radio) {
        radio.disabled = true;
    });

    setTimeout(function () {

        const success = simulatePayment(selectedPayment);

        if (success) {
            handlePaymentSuccess();
        } else {
            handlePaymentFailure();
        }

    }, 1500);

});

// ===== Handle Payment Success =====

function handlePaymentSuccess() {

    reservation.paymentStatus = "Paid";

    reservation.reservationStatus = "Completed";

    reservation.chargerStatus = "Available";

    reservation.paymentMethod =
        selectedPayment.paymentMethod;

    reservation.paymentCardLastFour =
        selectedPayment.demoCardNumber;

    reservation.paymentDate =
        new Date().toISOString();

    saveReservation(reservation);
    // ===== Save Charging History =====

const chargingHistory = JSON.parse(
    localStorage.getItem("chargingHistory")
) || [];

const session = {
    ...reservation,
    userEmail: currentUser
};

const existingIndex = chargingHistory.findIndex(
    item =>
        item.userEmail === currentUser &&
        item.reservationId === reservation.reservationId &&
        item.sessionStart === reservation.sessionStart
);

if (existingIndex === -1) {
    chargingHistory.push(session);
} else {
    chargingHistory[existingIndex] = session;
}

localStorage.setItem(
    "chargingHistory",
    JSON.stringify(chargingHistory)
);

    message.textContent =
        "Payment successful!";

    message.style.color =
        "var(--color-primary-dark)";

    payBtn.textContent = "Payment Completed";

    document.querySelectorAll(
        'input[name="paymentMethod"]'
    ).forEach(function (radio) {

        radio.disabled = true;

    });

    setTimeout(function () {

        window.location.href = "receipt.html";

    }, 3000);

}// ===== Handle Payment Failure =====

function handlePaymentFailure() {

    reservation.paymentStatus = "Unpaid";

    saveReservation(reservation);

    message.textContent =
        "Payment failed. Please try another payment method.";

    message.style.color =
        "var(--status-error)";

    payBtn.textContent =
        "Pay " +
        reservation.totalCost.toFixed(2) +
        " SAR";

    payBtn.disabled = false;

    document.querySelectorAll(
        'input[name="paymentMethod"]'
    ).forEach(function (radio) {
        radio.disabled = false;
    });

}
