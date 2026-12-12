(function () {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(hover: hover)").matches;

    const list = document.getElementById("stationList");
    const count = document.getElementById("resultsCount");
    const mapCard = document.querySelector(".search-page .map-card");

    if (!list || reduceMotion) return;
    document.querySelectorAll(".search-page .filter-card, .search-page .results-bar, .search-page .results-map")
        .forEach(function (element, index) {
            element.classList.add("intro");
            element.style.setProperty("--i", index);
        });
        let shownBefore = new Set();

    function animateNewCards() {
        const cards = Array.from(list.querySelectorAll(".station-card"));
        let newIndex = 0;

        cards.forEach(function (card) {
            card.classList.add("tilt");

            const id = card.dataset.stationId;
            if (!shownBefore.has(id)) {
                card.classList.add("card-new");
                card.style.setProperty("--i", Math.min(newIndex, 6));
                newIndex++;
            }
        });

        shownBefore = new Set(cards.map(card => card.dataset.stationId));
    }

    animateNewCards();
    new MutationObserver(animateNewCards).observe(list, { childList: true });

    if (count) {
        let lastText = count.textContent;

        new MutationObserver(function () {
            if (count.textContent === lastText) return;
            lastText = count.textContent;

            count.classList.remove("pop");
            void count.offsetWidth;    
            count.classList.add("pop");
        }).observe(count, { childList: true, subtree: true, characterData: true });
    }
    if (mapCard) {
        mapCard.classList.add("pins-drop");
        setTimeout(function () {
            mapCard.classList.remove("pins-drop");
        }, 2000);
    }
    const MAX_TILT = 5;   // degrees

    if (hasMouse) {
        list.addEventListener("mousemove", function (event) {
            const card = event.target.closest(".station-card");
            if (!card) return;

            const box = card.getBoundingClientRect();
            const x = (event.clientX - box.left) / box.width; 
            const y = (event.clientY - box.top) / box.height;
            card.classList.add("is-hover");
            card.style.setProperty("--ry", ((x - 0.5) * MAX_TILT * 2).toFixed(2) + "deg");
            card.style.setProperty("--rx", ((0.5 - y) * MAX_TILT * 2).toFixed(2) + "deg");
            card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
            card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });

        list.addEventListener("mouseout", function (event) {
            const card = event.target.closest(".station-card");
            if (!card || card.contains(event.relatedTarget)) return;

            card.classList.remove("is-hover");
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
        });
    }

})();