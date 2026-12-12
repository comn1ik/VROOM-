const user = requireDriver();   

const byId = id => document.getElementById(id);

const NEARBY_KM = 20;
const UPCOMING = ["Confirmed", "In Progress", "Awaiting Payment"];

function renderWelcome() {
    const firstName = (user.name || "").trim().split(" ")[0];
    byId("welcomeTitle").textContent = firstName
        ? t("home.welcomeName", { name: firstName })
        : t("home.welcome");
}
function goToSearch() {
    const text = byId("homeSearchInput").value.trim();
    window.location.href = text
        ? "Stations.html?q=" + encodeURIComponent(text)
        : "Stations.html";
}

byId("homeSearchBtn").addEventListener("click", goToSearch);

byId("homeSearchForm").addEventListener("submit", function (event) {
    event.preventDefault();
    goToSearch();
});
function getUpcomingReservations() {
    return getUserReservations(user.email)
        .filter(r => UPCOMING.includes(r.reservationStatus))
        .sort((a, b) => getReservationStart(a) - getReservationStart(b));
}
function renderStats(summaries, upcoming) {
    const nearby = summaries.filter(s => s.distance != null && s.distance <= NEARBY_KM);
    const available = summaries.reduce((sum, s) => sum + s.available, 0);

    const prices = getChargers()
        .filter(c => c.status !== "Out of Service")
        .map(c => Number(c.pricePerKwh));

    byId("statStations").textContent = nearby.length;
    byId("statAvailable").textContent = available;
    byId("statPrice").textContent = prices.length ? formatPrice(Math.min(...prices)) : "-";
    byId("statReservations").textContent = upcoming.length;
}
function row(labelKey, value) {
    return '<p>' + t(labelKey) + ' <span><bdi>' + value + '</bdi></span></p>';
}
function renderNextReservation(upcoming) {
    const box = byId("nextReservation");
    const statusBox = byId("nextStatus");
    const next = upcoming[0];

    if (!next) {
        statusBox.innerHTML = "";
        box.innerHTML =
            '<div class="panel-empty">' +
                '<div class="empty-icon">' + icon("calendar") + '</div>' +
                '<p>' + t("home.noRes") + '</p>' +
                '<a class="primary-btn" href="Stations.html">' + t("btn.findCharger") + '</a>' +
            '</div>';
        return;
    }

    const charger = getCharger(next.chargerId);
    const badgeClass = next.reservationStatus === "Confirmed" ? "badge-available" : "badge-busy";

    statusBox.innerHTML = '<span class="charger-badge ' + badgeClass + '">' +
        esc(tData("res", next.reservationStatus)) + '</span>';

    const chargerText = esc(next.chargerId) +
        (charger ? ' (' + esc(charger.connectorType) + ', ' + charger.chargingPower + ' ' + t("unit.kw") + ')' : '');

    box.innerHTML =
        '<div class="detail-rows">' +
            row("row.station", esc(next.stationName)) +
            row("row.charger", chargerText) +
            row("row.date", esc(formatDate(next.reservationDate))) +
            row("row.time", esc(formatTimeRange(next))) +
            (next.vehicleName ? row("row.vehicle", esc(next.vehicleName)) : '') +
        '</div>' +
        '<div class="panel-actions">' +
            '<a class="secondary-btn" href="reservations.html">' + t("home.myRes") + '</a>' +
            (next.stationId
                ? '<a class="primary-btn" href="' + detailsUrl(next.stationId) + '">' + t("home.stationDetails") + '</a>'
                : '') +
        '</div>';
}
function renderVehicle() {
    const box = byId("vehicleBox");
    const vehicle = getMainVehicle(user);

    if (!vehicle) {
        box.innerHTML =
            '<div class="panel-empty">' +
                '<div class="empty-icon">' + icon("car-front") + '</div>' +
                '<p>' + t("home.addVehicleText") + '</p>' +
                '<a class="secondary-btn" href="Vehicle_payment.html">' + t("home.addVehicle") + '</a>' +
            '</div>';
        return;
    }

    const compatible = getChargers().filter(
        c => c.connectorType === vehicle.connectorType && c.status === "Available"
    ).length;

    box.innerHTML =
        '<div class="vehicle-box">' +
            '<div class="stat-icon">' + icon("car-front") + '</div>' +
            '<div>' +
                '<strong>' + esc(vehicle.vehicleName) + '</strong>' +
                '<small>' + esc(vehicle.plateNumber) + '</small>' +
            '</div>' +
        '</div>' +
        '<div class="detail-rows">' +
            row("row.connector", esc(vehicle.connectorType)) +
            row("row.battery", esc(vehicle.batteryCapacity) + ' ' + t("unit.kwh")) +
            row("row.compatibleFree", compatible) +
        '</div>' +
        '<div class="panel-actions">' +
               '<a class="secondary-btn" href="Stations.html?type=' + encodeURIComponent(vehicle.connectorType) + '">' +
                t("home.findType", { type: esc(vehicle.connectorType) }) +
            '</a>' +
        '</div>';
}
function renderNearby(summaries) {
    const list = byId("nearbyStations");
    const nearest = summaries
        .slice()
        .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
        .slice(0, 3);

    list.innerHTML = nearest.map(s => stationCardHTML(s)).join("");
    byId("noStations").hidden = nearest.length > 0;
}
function renderHome() {
    autoCancelNoShows();
     const summaries = getStationSummaries();
    const upcoming = getUpcomingReservations();

    renderWelcome();
    renderStats(summaries, upcoming);
    renderNextReservation(upcoming);
    renderVehicle();
    renderNearby(summaries);
}

renderHome();
onSharedDataChange(renderHome);