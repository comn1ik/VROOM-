(function () {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(hover: hover)").matches;
    const arabic = typeof isArabic === "function" && isArabic();

    const content = document.getElementById("stationContent");
    if (!content || content.hidden) return; 
     const list = document.getElementById("chargerList");
     function setupRing() {
        const actions = document.querySelector(".details-page .station-hero-actions");
        const id = typeof getParam === "function" ? getParam("stationId") : null;
        if (!actions || !id) return;

        const chargers = getStationChargers(id);
        const free = chargers.filter(c => c.status === "Available").length;
        const total = chargers.length || 1;
        const side = document.createElement("div");
        side.className = "hero-side";
        actions.parentNode.insertBefore(side, actions);
        side.insertAdjacentHTML("beforeend",
            '<div class="hero-ring">' +
                '<svg viewBox="0 0 120 120">' +
                    '<defs><linearGradient id="ringGradient" x1="0" x2="1">' +
                        '<stop offset="0" stop-color="#0E9F6E"/><stop offset="1" stop-color="#FFC933"/>' +
                    '</linearGradient></defs>' +
                    '<circle class="track" cx="60" cy="60" r="50"/>' +
                    '<circle class="bar" cx="60" cy="60" r="50"/>' +
                '</svg>' +
                '<div class="ring-text">' +
                    '<strong>' + free + '/' + chargers.length + '</strong>' +
                    '<small>' + (arabic ? "شواحن متاحة" : "chargers free") + '</small>' +
                '</div>' +
            '</div>');
        side.appendChild(actions);
         setTimeout(function () {
            side.querySelector(".hero-ring .bar").style.strokeDashoffset = 314 * (1 - free / total);
        }, reduceMotion ? 0 : 400);
    }
    let shownBefore = new Set();

    function prepareCards() {
        if (!list) return;
        const cards = Array.from(list.querySelectorAll(".charger-card"));
        let newIndex = 0;

        cards.forEach(function (card) {
            card.classList.add("tilt");

            const id = card.querySelector("h3") ? card.querySelector("h3").firstChild.textContent.trim() : "";
            if (!shownBefore.has(id) && !reduceMotion) {
                card.classList.add("card-new");
                card.style.setProperty("--i", Math.min(newIndex, 6));
                newIndex++;
            }
             if (card.querySelector(".badge-available")) card.classList.add("is-free");
        });

        shownBefore = new Set(cards.map(card => card.querySelector("h3") ? card.querySelector("h3").firstChild.textContent.trim() : ""));
    }
     const observer = "IntersectionObserver" in window
        ? new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 })
        : null;

    function setupReveal() {
        document.querySelectorAll(".details-page .side-stack > *, .details-page .info-note")
            .forEach(function (element, index) {
                element.classList.add("reveal");
                element.style.setProperty("--i", index);

                if (observer && !reduceMotion) observer.observe(element);
                else element.classList.add("visible");
            });
    }
    const MAX_TILT = 4;
    function setupTilt() {
        if (!list || reduceMotion || !hasMouse) return;

        list.addEventListener("mousemove", function (event) {
            const card = event.target.closest(".charger-card");
            if (!card) return;

            const box = card.getBoundingClientRect();
            const x = (event.clientX - box.left) / box.width;
            const y = (event.clientY - box.top) / box.height; 
            ard.classList.add("is-hover");
            card.style.setProperty("--ry", ((x - 0.5) * MAX_TILT * 2).toFixed(2) + "deg");
            card.style.setProperty("--rx", ((0.5 - y) * MAX_TILT * 2).toFixed(2) + "deg");
            card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
            card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });

        list.addEventListener("mouseout", function (event) {
            const card = event.target.closest(".charger-card");
            if (!card || card.contains(event.relatedTarget)) return;

            card.classList.remove("is-hover");
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
        });
    }
     setupRing();
    prepareCards();
    setupReveal();
    setupTilt();
     if (!reduceMotion) document.body.classList.add("details-intro");
      if (list && "MutationObserver" in window) {
        new MutationObserver(prepareCards).observe(list, { childList: true });
    }

})();