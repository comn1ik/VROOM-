const user = requireDriver();

const byId = id => document.getElementById(id);

const stationId = getParam("stationId");
const vehicle = getMainVehicle(user);

let detailsMap = null;
if (document.referrer.includes("Stations.html")) {
    byId("backLink").href = document.referrer;
}
function estimateHTML(charger) {
    if (!vehicle) {
        return '<span class="charger-estimate warn">' + t("est.noVehicle") + '</span>';
    }

    if (vehicle.connectorType !== charger.connectorType) {
        return '<span class="charger-estimate warn">' +
            t("est.incompatible", { name: esc(vehicle.vehicleName), type: esc(vehicle.connectorType) }) +
            '</span>';
    }

    const energy = Number(vehicle.batteryCapacity) * 0.6;
    const minutes = Math.round(energy / Number(charger.chargingPower) * 60);
    const cost = energy * Number(charger.pricePerKwh);

    const time = minutes >= 60
        ? t("time.hm", { h: Math.floor(minutes / 60), m: minutes % 60 })
        : t("time.m", { m: minutes });

    return '<span class="charger-estimate">' +
        t("est.line", { e: energy.toFixed(0), time: time, cost: cost.toFixed(2) }) +
        '</span>';
}
function chargerCardHTML(charger) {
    const off = charger.status === "Out of Service";
    const isDC = charger.connectorType === "DC";

    let button;
    let note = "";

     
            const incompatible = vehicle && vehicle.connectorType !== charger.connectorType;

    if (off) {
        button = '<button type="button" class="primary-btn" disabled>' + t("card.unavailable") + '</button>';
        note = "<small>" + t("details.maintenance") + "</small>";
    } else if (incompatible) {
        button = '<button type="button" class="primary-btn" disabled>' + t("card.unavailable") + '</button>';
    } else {
   
        button = '<a class="primary-btn" href="' + bookingUrlForCharger(charger.chargerId) + '">' + t("card.reserve") + '</a>';
        if (charger.status !== "Available") note = "<small>" + t("details.later") + "</small>";
    }

    return (
        '<article class="charger-card' + (off ? ' is-off' : '') + '">' +
            '<div class="charger-plug' + (isDC ? ' dc' : '') + '">' + icon("plug") + '</div>' +
            '<div class="charger-info">' +
                '<h3>' + esc(charger.chargerId) +
                    ' <span class="chip chip-' + esc(charger.connectorType).toLowerCase() + '">' +
                    esc(charger.connectorType) + (isDC ? ' ' + t("details.fast") : '') + '</span>' +
                    chargerStatusBadge(charger.status) +
                '</h3>' +
                '<div class="charger-specs">' +
                    '<span>' + t("details.power") + ' <strong>' + esc(charger.chargingPower) + ' ' + t("unit.kw") + '</strong></span>' +
                    '<span>' + t("details.price") + ' <strong>' + formatPrice(charger.pricePerKwh) + ' ' + t("unit.perKwh") + '</strong></span>' +
                '</div>' +
                (off ? '' : estimateHTML(charger)) +
            '</div>' +
            '<div class="charger-action">' + button + note + '</div>' +
        '</article>'
    );
}
function renderAvailability(summary) {
    const total = summary.total || 1;
    const count = status => summary.chargers.filter(c => c.status === status).length;

    const rows = [
        { status: "Available", cls: "dot-available", color: "#0E9F6E" },
        { status: "Reserved", cls: "dot-reserved", color: "#F59E0B" },
        { status: "Occupied", cls: "dot-occupied", color: "#FB923C" },
        { status: "Out of Service", cls: "dot-out", color: "#DC2626" }
    ];

    rows.forEach(r => r.value = count(r.status));

    byId("availabilityBar").innerHTML = rows
        .filter(r => r.value > 0)
        .map(r => '<i style="width:' + (r.value / total * 100) + '%;background:' + r.color + '"></i>')
        .join("");

    byId("availabilityLegend").innerHTML = rows.map(r =>
        '<div><span><i class="' + r.cls + '"></i>' + t("status." + r.status) + '</span><strong>' + r.value + '</strong></div>'
    ).join("");
}
function renderPricing(summary) {
    const rows = [];

    ["AC", "DC"].forEach(function (type) {
        const prices = summary.chargers
            .filter(c => c.connectorType === type)
            .map(c => Number(c.pricePerKwh));

        if (!prices.length) return;

        const min = Math.min(...prices);
        const max = Math.max(...prices);
        const text = (min === max
            ? formatPrice(min)
            : formatPrice(min) + " – " + formatPrice(max)) + " " + t("unit.perKwh");

        rows.push('<p>' + t("pricing.type", { type: type }) + ' <span><bdi>' + text + '</bdi></span></p>');
    });

    rows.push('<p>' + t("pricing.hours") + ' <span><bdi>' + esc(hoursText(summary.station.openingHours)) + '</bdi></span></p>');

    byId("pricingRows").innerHTML = rows.join("");
}
function renderDetails() {
    autoCancelNoShows();

    const station = stationId ? getStation(stationId) : null;

    if (!station) {
        byId("notFound").hidden = false;
        byId("stationContent").hidden = true;
        document.title = t("title.notFound");
        return;
    }

    const summary = summarizeStation(station);

    byId("notFound").hidden = true;
    byId("stationContent").hidden = false;
    document.title = station.stationName + " | Vroom Vroom";
byId("stationName").textContent = station.stationName;
    byId("stationAddress").textContent = station.address || "-";

    byId("stationMeta").innerHTML =
        stationBadge(summary) +
        '<span>' + icon("navigation") + t("details.away", { d: formatKm(summary.distance) }) + '</span>' +
        '<span>' + icon("clock") + esc(hoursText(station.openingHours)) + '</span>' +
        '<span>' + icon("plug") + t("details.chargersN", { n: summary.total }) + '</span>' +
        (summary.maxPower ? '<span>' + icon("zap") + t("card.upTo", { power: summary.maxPower }) + '</span>' : '');
        const reserveBtn = byId("reserveStationBtn");
    reserveBtn.href = bookingUrlForStation(station.stationId);
    reserveBtn.classList.toggle("disabled", summary.state === "offline");
    reserveBtn.setAttribute("aria-disabled", summary.state === "offline");

    byId("directionsBtn").href = directionsUrl(station);
    const order = { "Available": 0, "Reserved": 1, "Occupied": 2, "Out of Service": 3 };
    const chargers = summary.chargers.slice().sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));

    byId("chargerList").innerHTML = chargers.map(chargerCardHTML).join("");
    byId("noChargers").hidden = chargers.length > 0;
    byId("chargerCount").textContent = t("details.count", { a: summary.available, t: summary.total });

    renderAvailability(summary);
    renderPricing(summary);
     if (!detailsMap) {
        detailsMap = createStationMap("detailsMap", { zoom: 14 });
    }
    if (detailsMap) detailsMap.setStations([summary], true);
}

renderDetails();
onSharedDataChange(renderDetails);
