const byId = id => document.getElementById(id);
const landingNav = byId("landingNav");
const landingMenuBtn = byId("landingMenuBtn");

landingMenuBtn.addEventListener("click", function () {
    const isOpen = landingNav.classList.toggle("open");
    landingMenuBtn.textContent = isOpen ? "✕" : "☰";
    landingMenuBtn.setAttribute("aria-expanded", isOpen);
});
landingNav.querySelectorAll(".landing-links a").forEach(function (link) {
    link.addEventListener("click", function () {
        landingNav.classList.remove("open");
        landingMenuBtn.textContent = "☰";
        landingMenuBtn.setAttribute("aria-expanded", "false");
    });
});
const user = getLoggedInUser();
const ctaPrimary = byId("ctaPrimary");
const ctaSecondary = byId("ctaSecondary");

if (user) {
    const dashboard = user.role === "Admin" ? "Admin.html" : "HOME.html";

    byId("landingAuth").innerHTML =
        '<a class="primary-btn" href="' + dashboard + '">' + t("l.dashboard") + '</a>';

    byId("ctaText").textContent = t("cta.textLogged");
    ctaPrimary.textContent = t("btn.findCharger");
    ctaPrimary.href = "Stations.html";
    ctaSecondary.textContent = t("cta.dashboard");
    ctaSecondary.href = dashboard;
} else {
    byId("ctaText").textContent = t("cta.text");
    ctaPrimary.textContent = t("cta.create");
    ctaSecondary.textContent = t("l.login");
}
byId("heroSearchForm").addEventListener("submit", function (event) {
    const dashboard = user.role === "Admin" ? "AdminDashboard.html" : "HOME.html";
    const text = byId("heroSearchInput").value.trim();

    window.location.href = text
        ? "Stations.html?q=" + encodeURIComponent(text)
        : "Stations.html";
});
const chargers = getChargers();

byId("heroStations").textContent = getStations().length;
byId("heroChargers").textContent = chargers.length;
byId("heroAvailable").textContent = chargers.filter(c => c.status === "Available").length;
const summaries = getStationSummaries()
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));

byId("previewList").innerHTML = summaries
    .slice(0, 3)
    .map(s => stationCardHTML(s, { compact: true }))
    .join("");

const landingMap = createStationMap("landingMap", { showDriver: false });
if (landingMap) landingMap.setStations(summaries, true);