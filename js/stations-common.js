const DEFAULT_LOCATION = {
    latitude: 24.7000,
    longitude: 46.6900,
    source: "default"
};

function getDriverLocation() {
    try {
        const saved = JSON.parse(localStorage.getItem("driverLocation"));
        if (saved && typeof saved.latitude === "number" && typeof saved.longitude === "number") {
            return saved;
        }
    } catch (error) { /* ignore */ }

    return DEFAULT_LOCATION;
}

function saveDriverLocation(location) {
    localStorage.setItem("driverLocation", JSON.stringify(location));
}

function resetDriverLocation() {
    localStorage.removeItem("driverLocation");
}
function locationLabel(location) {
    return t(location.source === "browser" ? "loc.yours" : "loc.default");
}
function requestBrowserLocation(onDone) {
    if (!navigator.geolocation) {
        onDone(false, t("loc.noSupport"));
        return;
    }

    navigator.geolocation.getCurrentPosition(
        function (position) {
            saveDriverLocation({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                source: "browser"
            });
            onDone(true);
        },
        function () {
            onDone(false, t("loc.denied"));
        },
        { timeout: 10000 }
    );
}
function distanceKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = deg => deg * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);

    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatKm(km) {
    if (km == null || isNaN(km)) return "-";
    return km < 1
        ? Math.round(km * 1000) + " " + t("unit.m")
        : km.toFixed(1) + " " + t("unit.km");
}
function hoursText(value) {
    if (!value) return "-";
    return value === "24 hours" ? t("hours.24") : value;
}

function formatPrice(price) {
    return Number(price || 0).toFixed(2);
}
function summarizeStation(station, location) {
    const chargers = getStationChargers(station.stationId);
    const usable = chargers.filter(c => c.status !== "Out of Service");
    const available = chargers.filter(c => c.status === "Available");
    const working = usable.length ? usable : chargers;
    const prices = working.map(c => Number(c.pricePerKwh)).filter(p => !isNaN(p));
    const powers = working.map(c => Number(c.chargingPower)).filter(p => !isNaN(p));
    const types = [...new Set(working.map(c => c.connectorType))].sort();

    const loc = location || getDriverLocation();
    const hasCoords = typeof station.latitude === "number" && typeof station.longitude === "number";

    let state = "available";
    if (chargers.length === 0 || usable.length === 0) state = "offline";
    else if (available.length === 0) state = "busy";

    return {
        station: station,
        chargers: chargers,
        total: chargers.length,
        usable: usable.length,
        available: available.length,
        minPrice: prices.length ? Math.min(...prices) : null,
        maxPrice: prices.length ? Math.max(...prices) : null,
        maxPower: powers.length ? Math.max(...powers) : null,
        types: types,
        distance: hasCoords
            ? distanceKm(loc.latitude, loc.longitude, station.latitude, station.longitude)
            : null,
        state: state
    };
}

function getStationSummaries() {
    const location = getDriverLocation();
    return getStations().map(s => summarizeStation(s, location));
}
function getLoggedInUser() {
    const email = localStorage.getItem("currentUser");
    if (!email) return null;

    try {
        const users = JSON.parse(localStorage.getItem("users")) || [];
        return users.find(u => u.email === email && u.status === "Active") || null;
    } catch (error) {
        return null;
    }
}

function getMainVehicle(user) {
    return user && Array.isArray(user.vehicles) && user.vehicles.length ? user.vehicles[0] : null;
}
function esc(value) {
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function icon(name) {
    return '<img src="assests/Icons/' + name + '.svg" alt="" class="ic">';
}

function stationBadge(summary) {
    if (summary.state === "offline") {
        return '<span class="charger-badge badge-error">' + t("badge.offline") + '</span>';
    }
    if (summary.state === "busy") {
        return '<span class="charger-badge badge-busy">' + t("badge.busy", { t: summary.total }) + '</span>';
    }
    return '<span class="charger-badge badge-available">' +
        t("badge.available", { a: summary.available, t: summary.total }) + '</span>';
}

function chargerStatusBadge(status) {
    const map = {
        "Available": "badge-available",
        "Reserved": "badge-busy",
        "Occupied": "badge-busy",
        "Out of Service": "badge-error"
    };
    return '<span class="charger-badge ' + (map[status] || "badge-muted") + '">' + esc(tData("status", status)) + '</span>';
}

function detailsUrl(stationId) {
    return "Station-details.html?stationId=" + encodeURIComponent(stationId);
}

function bookingUrlForStation(stationId) {
    return "booking.html?stationId=" + encodeURIComponent(stationId);
}

function bookingUrlForCharger(chargerId) {
    return "booking.html?chargerId=" + encodeURIComponent(chargerId);
}

function directionsUrl(station) {
    return "https://www.google.com/maps/dir/?api=1&destination=" +
        station.latitude + "," + station.longitude;
}
function stationCardHTML(summary, options) {
    const s = summary.station;
    const opts = options || {};
    const canReserve = summary.state !== "offline";

    const chips = summary.types.length
        ? summary.types.map(type => '<span class="chip chip-' + esc(type).toLowerCase() + '">' + esc(type) + '</span>').join("")
        : '<span class="chip chip-muted">' + t("card.noChargers") + '</span>';

    const price = summary.minPrice != null
        ? '<small>' + t("card.from") + '</small> <strong>' + formatPrice(summary.minPrice) + '</strong> <small>' + t("unit.perKwh") + '</small>'
        : '<small>' + t("card.noPrice") + '</small>';

    return (
        '<article class="station-card' + (opts.compact ? ' compact' : '') + '" data-station-id="' + esc(s.stationId) + '">' +
            '<div class="station-card-top">' +
                '<div class="station-icon">' + icon("zap") + '</div>' +
                '<div class="station-title">' +
                    '<h3><a href="' + detailsUrl(s.stationId) + '">' + esc(s.stationName) + '</a></h3>' +
                    '<p>' + icon("map-pin") + esc(s.address) + '</p>' +
                '</div>' +
                stationBadge(summary) +
            '</div>' +
            '<div class="station-meta">' +
                '<span>' + icon("navigation") + formatKm(summary.distance) + '</span>' +
                '<span>' + icon("clock") + esc(hoursText(s.openingHours)) + '</span>' +
                (summary.maxPower ? '<span>' + icon("zap") + t("card.upTo", { power: summary.maxPower }) + '</span>' : '') +
            '</div>' +
            '<div class="station-card-bottom">' +
                '<div class="connector-chips">' + chips + '</div>' +
                '<div class="station-price">' + price + '</div>' +
            '</div>' +
            '<div class="station-actions">' +
                '<a class="secondary-btn" href="' + detailsUrl(s.stationId) + '">' + t("card.viewDetails") + '</a>' +
                (canReserve
                    ? '<a class="primary-btn" href="' + bookingUrlForStation(s.stationId) + '">' + t("card.reserve") + '</a>'
                    : '<button type="button" class="primary-btn" disabled>' + t("card.unavailable") + '</button>') +
            '</div>' +
        '</article>'
    );
}
function mapAvailable() {
    return typeof L !== "undefined";
}

function stationMarkerIcon(state) {
    return L.icon({
        iconUrl: "assests/logo-without-bg.png",
        iconSize: [30, 38],
        iconAnchor: [15, 38],
        popupAnchor: [0, -34],
        className: "station-marker marker-" + state
    });
}

function stationPopupHTML(summary) {
    const s = summary.station;
    return (
        '<div class="map-popup">' +
            '<strong>' + esc(s.stationName) + '</strong>' +
            '<span>' + t("popup.chargers", { a: summary.available, t: summary.total }) + '</span>' +
            (summary.minPrice != null
                ? '<span>' + t("popup.from", { price: formatPrice(summary.minPrice), dist: formatKm(summary.distance) }) + '</span>'
                : '') +
            '<a href="' + detailsUrl(s.stationId) + '">' + t("popup.details") + '</a>' +
        '</div>'
    );
}
function createStationMap(elementId, options) {
    const element = document.getElementById(elementId);
    if (!element) return null;

    if (!mapAvailable()) {
        element.innerHTML = '<div class="map-fallback">' + icon("map") + '<p>' + t("map.error") + '</p></div>';
        return null;
    }

    const opts = options || {};
    const location = getDriverLocation();

    const map = L.map(element, {
        scrollWheelZoom: opts.scrollWheelZoom === true,
        zoomControl: true
    }).setView([location.latitude, location.longitude], opts.zoom || 11);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const markers = {};

    if (opts.showDriver !== false) {
        L.circleMarker([location.latitude, location.longitude], {
            radius: 8, color: "#FFFFFF", weight: 3, fillColor: "#2563EB", fillOpacity: 1
        }).addTo(map).bindTooltip(locationLabel(location));
    }

    function setStations(summaries, fit) {
        markersLayer.clearLayers();
        Object.keys(markers).forEach(k => delete markers[k]);

        const points = [];

        summaries.forEach(function (summary) {
            const s = summary.station;
            if (typeof s.latitude !== "number" || typeof s.longitude !== "number") return;

            const marker = L.marker([s.latitude, s.longitude], { icon: stationMarkerIcon(summary.state) })
                .bindPopup(stationPopupHTML(summary));

            if (opts.onMarkerClick) {
                marker.on("click", () => opts.onMarkerClick(s.stationId));
            }

            marker.addTo(markersLayer);
            markers[s.stationId] = marker;
            points.push([s.latitude, s.longitude]);
        });

        if (fit !== false && points.length) {
            if (opts.showDriver !== false) points.push([location.latitude, location.longitude]);
            map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
        }
    }

    function focusStation(stationId) {
        const marker = markers[stationId];
        if (!marker) return;
        map.setView(marker.getLatLng(), Math.max(map.getZoom(), 13));
        marker.openPopup();
    }
     function refreshSize() {
        setTimeout(() => map.invalidateSize(), 50);
    }

    return { map: map, setStations: setStations, focusStation: focusStation, refreshSize: refreshSize };
}
function onSharedDataChange(callback) {
    window.addEventListener("storage", function (event) {
        if (["stations", "chargers", "reservations", "driverLocation"].includes(event.key)) {
            callback();
        }
    });
}