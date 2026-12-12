// =====================================================
// My Reservations Page (S15, S16)
// Upcoming and past reservations, modify, cancel,
// and automatic cancellation of no-shows.
// =====================================================

const user = requireDriver();
setupLogout();

const byId = id => document.getElementById(id);

const reservationList = byId("reservationList");
const emptyReservations = byId("emptyReservations");
const pageMessage = byId("pageMessage");
const pageMessageText = byId("pageMessageText");
const cancelModal = byId("cancelModal");

const UPCOMING_STATUSES = ["Confirmed", "In Progress", "Awaiting Payment"];

let activeTab = "upcoming";


// ===== Messages =====

function showMessage(text) {
    pageMessageText.textContent = text;
    pageMessage.hidden = false;
}


// ===== Auto-cancel No-shows =====

function runAutoCancel() {
    const cancelled = autoCancelNoShows().filter(r => r.userEmail === user.email);

    if (cancelled.length > 0) {
        showMessage(
            cancelled.map(r => r.reservationId).join(", ") +
            " cancelled automatically because there was no check-in within 10 minutes."
        );
    }

    return cancelled.length;
}


// ===== Sorting =====

function startOf(reservation) {
    return toDateTime(reservation.reservationDate, reservation.startTime);
}

function getLists() {
    const all = getUserReservations(user.email);

    const upcoming = all
        .filter(r => UPCOMING_STATUSES.includes(r.reservationStatus))
        .sort((a, b) => startOf(a) - startOf(b));

    const past = all
        .filter(r => !UPCOMING_STATUSES.includes(r.reservationStatus))
        .sort((a, b) => startOf(b) - startOf(a));

    return { upcoming, past };
}


// ===== Card Helpers =====

function createRow(label, value) {
    const row = document.createElement("p");
    row.append(label + ": ");

    const span = document.createElement("span");
    span.textContent = value;
    row.appendChild(span);

    return row;
}

function createButton(text, className, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    button.addEventListener("click", onClick);
    return button;
}

function openReservationPage(reservation, page) {
    setCurrentReservation(reservation);
    window.location.href = page;
}


// ===== Cancel Reservation =====

function confirmCancel(reservation) {
    if (cancelModal.open) return Promise.resolve(false);

    byId("cancelDescription").textContent =
        "Reservation " + reservation.reservationId + " at " + reservation.stationName +
        " on " + formatDate(reservation.reservationDate) + ", " + formatTimeRange(reservation) +
        ". The charger will be released for other drivers.";

    cancelModal.returnValue = "keep";

    return new Promise(function (resolve) {
        cancelModal.addEventListener("close", function () {
            resolve(cancelModal.returnValue === "cancel");
        }, { once: true });

        cancelModal.showModal();
    });
}

async function cancelReservation(reservation) {
    const confirmed = await confirmCancel(reservation);
    if (!confirmed) return;

    // Read again in case it changed while the dialog was open
    const latest = findReservation(reservation.reservationId);

    if (!latest || latest.reservationStatus !== "Confirmed") {
        showMessage("This reservation can no longer be cancelled.");
        render();
        return;
    }

    latest.reservationStatus = "Cancelled";
    latest.chargerStatus = "Available";
    latest.cancelReason = "Cancelled by the driver";
    latest.cancelledAt = new Date().toISOString();

    upsertReservation(latest);

    const current = getReservation();
    if (current && current.reservationId === latest.reservationId) {
        setCurrentReservation(latest);
    }

    showMessage("Reservation " + latest.reservationId + " has been cancelled.");
    render();
}

// Demo button: shows the 10-minute rule without waiting
function simulateNoShow(reservation) {
    const latest = findReservation(reservation.reservationId);
    if (!latest || latest.reservationStatus !== "Confirmed") return;

    cancelAsNoShow(latest);

    showMessage(
        latest.reservationId +
        " cancelled automatically because there was no check-in within 10 minutes (simulated)."
    );
    render();
}


// ===== Reservation Card =====

function createCard(reservation) {
    const card = document.createElement("div");
    card.className = "reservation-card history-card booking-card";

    // Heading
    const heading = document.createElement("div");
    heading.className = "history-heading";

    const titleBox = document.createElement("div");

    const title = document.createElement("h3");
    title.textContent = reservation.stationName;

    const date = document.createElement("small");
    date.className = "history-date";
    date.textContent = formatDate(reservation.reservationDate) + " · " + formatTimeRange(reservation);

    titleBox.append(title, date);

    const status = document.createElement("span");
    status.className = "history-status " + getStatusClass(reservation);
    status.textContent = getStatusLabel(reservation);

    heading.append(titleBox, status);
    card.appendChild(heading);

    // Details
    card.append(
        createRow("Reservation ID", reservation.reservationId),
        createRow("Charger", reservation.chargerId + " (" + reservation.connectorType + ")"),
        createRow("Vehicle", reservation.vehicleName)
    );

    if (reservation.reservationStatus === "Cancelled" && reservation.cancelReason) {
        const reason = createRow("Reason", reservation.cancelReason);
        reason.classList.add("cancel-reason");
        card.appendChild(reason);
    }

    // Total
    const total = document.createElement("div");
    total.className = "payment-total";

    const totalLabel = document.createElement("strong");
    const totalValue = document.createElement("span");
    totalValue.className = "history-cost";

    if (reservation.paymentStatus === "Paid") {
        totalLabel.textContent = "Total Paid";
        totalValue.textContent = formatMoney(reservation.totalCost);
    } else {
        totalLabel.textContent = "Estimated Cost";
        totalValue.textContent = formatMoney(reservation.estimatedCost);
    }

    total.append(totalLabel, totalValue);
    card.appendChild(total);

    // Actions
    const actions = document.createElement("div");
    actions.className = "card-actions";

    switch (reservation.reservationStatus) {
        case "Confirmed":
            actions.append(
                createButton("Check in", "primary-btn small-btn", function () {
                    openReservationPage(reservation, "checkin.html");
                }),
                createButton("Modify", "secondary-btn small-btn", function () {
                    window.location.href = "booking.html?edit=" + encodeURIComponent(reservation.reservationId);
                }),
                createButton("Cancel", "danger-btn small-btn", function () {
                    cancelReservation(reservation);
                }),
                createButton("View confirmation", "text-btn", function () {
                    window.location.href = "confirmation.html?id=" + encodeURIComponent(reservation.reservationId);
                }),
                createButton("Simulate no-show (demo)", "text-btn muted", function () {
                    simulateNoShow(reservation);
                })
            );
            break;

        case "In Progress":
            actions.append(
                createButton("Continue Charging", "primary-btn small-btn", function () {
                    openReservationPage(reservation, "charging.html");
                })
            );
            break;

        case "Awaiting Payment":
            actions.append(
                createButton("Pay Now", "primary-btn small-btn", function () {
                    openReservationPage(reservation, "payment.html");
                })
            );
            break;

        case "Completed":
            actions.append(
                createButton("View Receipt", "secondary-btn small-btn", function () {
                    openReservationPage(reservation, "receipt.html");
                })
            );
            break;

        default:
            actions.append(
                createButton("Book Again", "secondary-btn small-btn", function () {
                    window.location.href = "booking.html?chargerId=" + encodeURIComponent(reservation.chargerId);
                })
            );
    }

    card.appendChild(actions);

    return card;
}


// ===== Render =====

function render() {
    const lists = getLists();
    const items = lists[activeTab];

    byId("upcomingCount").textContent = lists.upcoming.length;
    byId("pastCount").textContent = lists.past.length;

    reservationList.replaceChildren();

    if (items.length === 0) {
        emptyReservations.hidden = false;

        if (activeTab === "upcoming") {
            byId("emptyTitle").textContent = "No upcoming reservations";
            byId("emptyText").textContent = "Reserve a charger and it will appear here.";
        } else {
            byId("emptyTitle").textContent = "No past reservations";
            byId("emptyText").textContent = "Completed and cancelled reservations will appear here.";
        }
        return;
    }

    emptyReservations.hidden = true;

    items.forEach(function (reservation) {
        reservationList.appendChild(createCard(reservation));
    });
}


// ===== Tabs =====

document.querySelectorAll(".tab-btn").forEach(function (tab) {
    tab.addEventListener("click", function () {
        activeTab = tab.dataset.tab;

        document.querySelectorAll(".tab-btn").forEach(function (item) {
            const selected = item === tab;
            item.classList.toggle("active", selected);
            item.setAttribute("aria-selected", String(selected));
        });

        render();
    });
});


// ===== Start =====

runAutoCancel();
render();

// Check again every 30 seconds while the page is open
setInterval(function () {
    if (runAutoCancel() > 0) render();
}, 30000);
