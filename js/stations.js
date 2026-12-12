const user = requireDriver();

const byId = id => document.getElementById(id);

const searchInput = byId("searchInput");
const distanceSelect = byId("distanceSelect");
const priceRange = byId("priceRange");
const priceValue = byId("priceValue");
const typeGroup = byId("typeGroup");
const sortSelect = byId("sortSelect");
const availableOnly = byId("availableOnly");
const vehicleOnly = byId("vehicleOnly");
const stationList = byId("stationList");
const emptyResults = byId("emptyResults");
const resultsCount = byId("resultsCount");
const resultsLayout = byId("resultsLayout");

const vehicle = getMainVehicle(user);

const filters = {
    q: "",
    type: "",
    maxDistance: "",
    maxPrice: null,     // null = any price
    available: false,
    vehicleOnly: false,
    sort: "distance"
};

let priceMax = 1.5;     // highest price in the data (set in setupPriceRange)
let stationMap = null;
function setupPriceRange() {
    const prices = getChargers().map(c => Number(c.pricePerKwh)).filter(p => !isNaN(p));
    if (!prices.length) return;

    const min = Math.floor(Math.min(...prices) * 20) / 20;
    priceMax = Math.ceil(Math.max(...prices) * 20) / 20;

    priceRange.min = min.toFixed(2);
    priceRange.max = priceMax.toFixed(2);
    if (filters.maxPrice == null) priceRange.value = priceMax.toFixed(2);
}

function updatePriceLabel() {
    priceValue.textContent = filters.maxPrice == null
        ? t("f.any")
        : t("f.priceValue", { p: formatPrice(filters.maxPrice) });
}
function readFiltersFromUrl() {
    const params = new URLSearchParams(window.location.search);

    filters.q = params.get("q") || "";
    filters.type = ["AC", "DC"].includes(params.get("type")) ? params.get("type") : "";
    filters.maxDistance = params.get("maxDistance") || "";
    filters.available = params.get("available") === "1";
    filters.vehicleOnly = params.get("vehicle") === "1" && !!vehicle;
    filters.sort = params.get("sort") || "distance";

    const price = parseFloat(params.get("maxPrice"));
    filters.maxPrice = isNaN(price) ? null : price;
}

function writeFiltersToUrl() {
    const params = new URLSearchParams();

    if (filters.q) params.set("q", filters.q);
    if (filters.type) params.set("type", filters.type);
    if (filters.maxDistance) params.set("maxDistance", filters.maxDistance);
    if (filters.maxPrice != null) params.set("maxPrice", filters.maxPrice.toFixed(2));
    if (filters.available) params.set("available", "1");
    if (filters.vehicleOnly) params.set("vehicle", "1");
    if (filters.sort !== "distance") params.set("sort", filters.sort);

    const query = params.toString();
    history.replaceState(null, "", "Stations.html" + (query ? "?" + query : ""));
}
function fillInputs() {
    searchInput.value = filters.q;
    distanceSelect.value = filters.maxDistance;
    sortSelect.value = filters.sort;
    availableOnly.checked = filters.available;
    vehicleOnly.checked = filters.vehicleOnly;
    priceRange.value = (filters.maxPrice == null ? priceMax : filters.maxPrice).toFixed(2);

    typeGroup.querySelectorAll("button").forEach(function (button) {
        button.classList.toggle("active", button.dataset.type === filters.type);
    });

    updatePriceLabel();
}
function matchingChargers(summary) {
    const type = filters.vehicleOnly && vehicle ? vehicle.connectorType : filters.type;

    return summary.chargers.filter(function (c) {
        if (c.status === "Out of Service" && (filters.available || filters.maxPrice != null)) return false;
        if (type && c.connectorType !== type) return false;
        if (filters.maxPrice != null && Number(c.pricePerKwh) > filters.maxPrice + 0.0001) return false;
        if (filters.available && c.status !== "Available") return false;
        return true;
    });
}

function chargerFiltersActive() {
    return !!(filters.type || filters.available || filters.maxPrice != null || filters.vehicleOnly);
}

function getFilteredStations() {
    const text = filters.q.trim().toLowerCase();
    const maxDistance = parseFloat(filters.maxDistance);

    let results = getStationSummaries().filter(function (summary) {
        const s = summary.station;
        if (text) {
            const haystack = (s.stationName + " " + (s.address || "")).toLowerCase();
            if (!haystack.includes(text)) return false;
        }
         if (!isNaN(maxDistance) && (summary.distance == null || summary.distance > maxDistance)) {
            return false;
        }
        if (chargerFiltersActive() && matchingChargers(summary).length === 0) {
            return false;
        }

        return true;
    });
    const sorters = {
        distance: (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity),
        price: (a, b) => (a.minPrice ?? Infinity) - (b.minPrice ?? Infinity),
        available: (a, b) => b.available - a.available,
        name: (a, b) => a.station.stationName.localeCompare(b.station.stationName)
    };

    results.sort(sorters[filters.sort] || sorters.distance);
    return results;
}
function render(fitMap) {
    const results = getFilteredStations();
    const total = getStations().length;

    stationList.innerHTML = results.map(s => stationCardHTML(s)).join("");
    emptyResults.hidden = results.length > 0;

    resultsCount.innerHTML = t("results.count", { n: results.length, t: total });

    if (stationMap) stationMap.setStations(results, fitMap);

    writeFiltersToUrl();
}
function renderLocationLabel() {
    byId("locationLabel").textContent = locationLabel(getDriverLocation());
}

byId("locateBtn").addEventListener("click", function () {
    const message = byId("locationMessage");
    message.textContent = t("loc.getting");

    requestBrowserLocation(function (ok, error) {
        message.textContent = ok ? t("loc.updated") : error;
        renderLocationLabel();
         if (ok && stationMap) {
            stationMap.map.remove();
            setupMap();
        }
        render(true);
    });
});
function setupMap() {
    stationMap = createStationMap("stationsMap", {
        onMarkerClick: highlightCard
    });
}
function highlightCard(stationId) {
    const card = stationList.querySelector('[data-station-id="' + CSS.escape(stationId) + '"]');
    if (!card) return;

    stationList.querySelectorAll(".station-card").forEach(c => c.classList.remove("highlight"));
    card.classList.add("highlight");

    if (window.innerWidth > 1100) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
    }
}
stationList.addEventListener("mouseover", function (event) {
    const card = event.target.closest(".station-card");
    if (card && stationMap && window.innerWidth > 1100) {
        stationMap.focusStation(card.dataset.stationId);
    }
});
let searchTimer;
searchInput.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
        filters.q = searchInput.value;
        render(true);
    }, 200);
});

distanceSelect.addEventListener("change", function () {
    filters.maxDistance = distanceSelect.value;
    render(true);
});

priceRange.addEventListener("input", function () {
    const value = parseFloat(priceRange.value);
    filters.maxPrice = value >= priceMax ? null : value;
    updatePriceLabel();
    render(false);
});

typeGroup.addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button) return;

    filters.type = button.dataset.type;
     if (filters.vehicleOnly) {
        filters.vehicleOnly = false;
        vehicleOnly.checked = false;
    }

    typeGroup.querySelectorAll("button").forEach(b => b.classList.toggle("active", b === button));
    render(true);
});

sortSelect.addEventListener("change", function () {
    filters.sort = sortSelect.value;
    render(false);
});

availableOnly.addEventListener("change", function () {
    filters.available = availableOnly.checked;
    render(true);
});

vehicleOnly.addEventListener("change", function () {
    filters.vehicleOnly = vehicleOnly.checked;
    if (filters.vehicleOnly) filters.type = "";
    fillInputs();
    render(true);
});

function resetFilters() {
    filters.q = "";
    filters.type = "";
    filters.maxDistance = "";
    filters.maxPrice = null;
    filters.available = false;
    filters.vehicleOnly = false;
    filters.sort = "distance";
    fillInputs();
    render(true);
}

byId("resetBtn").addEventListener("click", resetFilters);
byId("emptyResetBtn").addEventListener("click", resetFilters);
byId("viewToggle").addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button) return;

    const view = button.dataset.view;
    resultsLayout.classList.toggle("show-list", view === "list");
    resultsLayout.classList.toggle("show-map", view === "map");

    byId("viewToggle").querySelectorAll("button").forEach(b => b.classList.toggle("active", b === button));

    if (view === "map" && stationMap) stationMap.refreshSize();
});
if (vehicle) {
    byId("vehicleSwitch").hidden = false;
    byId("vehicleSwitchText").textContent =
        t("f.vehicle", { name: vehicle.vehicleName, type: vehicle.connectorType });
}

autoCancelNoShows();
readFiltersFromUrl();
setupPriceRange();
fillInputs();
renderLocationLabel();
setupMap();
render(true);
onSharedDataChange(function () {
    renderLocationLabel();
    render(false);
});