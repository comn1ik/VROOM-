const currentUser = localStorage.getItem("currentUser");

const users = JSON.parse(
    localStorage.getItem("users")
) || [];

const user = users.find(
    u => u.email === currentUser
);

if (
    !currentUser ||
    !user ||
    user.status !== "Active" ||
    user.role !== "Driver"
) {
    alert("Please log in to continue.");

    window.location.replace("Login.html");

    throw new Error("Invalid user.");
}// ===== Get Charging History =====

const chargingHistory = JSON.parse(
    localStorage.getItem("chargingHistory")
) || [];

const userHistory = chargingHistory.filter(
    session =>
        session.userEmail === currentUser &&
        session.paymentStatus === "Paid" &&
        session.reservationStatus === "Completed"
);

userHistory.sort(
    (a, b) =>
        new Date(b.paymentDate) - new Date(a.paymentDate)
);

// ===== Format Charging Duration =====

function formatDuration(duration) {

    const hours = Math.floor(duration / 3600);

    const minutes = Math.floor((duration % 3600) / 60);

    const seconds = duration % 60;

    return String(hours).padStart(2, "0") + ":" +
           String(minutes).padStart(2, "0") + ":" +
           String(seconds).padStart(2, "0");
}

// ===== Display Charging History =====

const historyList = document.getElementById("historyList");

const emptyHistory = document.getElementById("emptyHistory");

function displayHistory() {

    historyList.replaceChildren();

    if (userHistory.length === 0) {

        emptyHistory.hidden = false;

        return;
    }

    emptyHistory.hidden = true;

    userHistory.forEach(function (session) {

        const card = document.createElement("div");

        card.className = "reservation-card history-card";

        const date = new Date(session.paymentDate)
            .toLocaleDateString("en-GB");

        card.innerHTML = `
            <div class="history-heading">

                <div>
                    <h3 class="station-name"></h3>
                    <small class="history-date"></small>
                </div>

                <span class="history-status">
                    Completed
                </span>

            </div>

            <p>Reservation ID:
                <span class="reservation-id"></span>
            </p>

            <p>Charger ID:
                <span class="charger-id"></span>
            </p>

            <p>Vehicle:
                <span class="vehicle-name"></span>
            </p>

            <p>Charging Duration:
                <span class="duration"></span>
            </p>

            <p>Energy Delivered:
                <span class="energy"></span>
            </p>

            <div class="payment-total">

                <strong>Total Paid</strong>

                <span class="history-cost"></span>

            </div>
        `;

        card.querySelector(".station-name").textContent =
            session.stationName;

        card.querySelector(".history-date").textContent =
            date;

        card.querySelector(".reservation-id").textContent =
            session.reservationId;

        card.querySelector(".charger-id").textContent =
            session.chargerId;

        card.querySelector(".vehicle-name").textContent =
            session.vehicleName;

        card.querySelector(".duration").textContent =
            formatDuration(session.chargingDuration);

        card.querySelector(".energy").textContent =
            session.energyDelivered.toFixed(2) + " kWh";

        card.querySelector(".history-cost").textContent =
            session.totalCost.toFixed(2) + " SAR";

        historyList.appendChild(card);

    });

}

displayHistory();

// ===== Navigation =====

document.getElementById("homeBtn")
    .addEventListener("click", function () {

               window.location.href = "HOME.html"; 

    });
