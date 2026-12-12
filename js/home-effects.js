(function () {
     const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(hover: hover)").matches;
    const arabic = typeof isArabic === "function" && isArabic();
     function setupBanner() {
        const hero = document.querySelector(".home-page .page-heading");
        if (!hero) return;

        const chargers = typeof getChargers === "function" ? getChargers() : [];
        const free = chargers.filter(c => c.status === "Available").length;
        const total = chargers.length || 1;

        hero.insertAdjacentHTML("beforeend",
            '<div class="hero-car">' +
                '<img src="assests/Electric car-rafiki.png" alt="">' +
                '<span class="charge-glow"></span>' +
                '<span class="charge-bar"></span>' +
                '<span class="bolt-glow"></span>' +
                '<span class="spark s1"></span><span class="spark s2"></span><span class="spark s3"></span>' +
            '</div>' +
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
            setTimeout(function () {
            hero.querySelector(".hero-ring .bar").style.strokeDashoffset = 314 * (1 - free / total);
        }, 300);
         if (!reduceMotion && hasMouse) {
            hero.addEventListener("mousemove", function (event) {
                const box = hero.getBoundingClientRect();
                const x = (event.clientX - box.left) / box.width - 0.5;
                const y = (event.clientY - box.top) / box.height - 0.5;
                hero.style.setProperty("--px", (x * 12).toFixed(1) + "px");
                hero.style.setProperty("--py", (y * 8).toFixed(1) + "px");
            });
            hero.addEventListener("mouseleave", function () {
                hero.style.setProperty("--px", "0px");
                hero.style.setProperty("--py", "0px");
            });
        }
    }
     function setupBackground() {
        const main = document.querySelector(".home-page .profile-content");
        if (!main) return;

        const blobs = document.createElement("div");
        blobs.className = "bg-blobs";
        blobs.setAttribute("aria-hidden", "true");
        blobs.innerHTML = "<span></span><span></span><span></span>";
        main.prepend(blobs);
         if (!reduceMotion) {
            const spans = blobs.querySelectorAll("span");
            const speeds = [0.25, -0.15, 0.1];
            window.addEventListener("scroll", function () {
                spans.forEach(function (span, i) {
                    span.style.setProperty("--sy", (window.scrollY * speeds[i]).toFixed(1) + "px");
                });
            }, { passive: true });
        }
    }
      function addWave() {
        const title = document.getElementById("welcomeTitle");
        if (!title || title.querySelector(".wave")) return;

        const text = title.textContent;
        const hand = "👋";
        const index = text.indexOf(hand);
        if (index === -1) return;

        title.textContent = text.slice(0, index);
        const span = document.createElement("span");
        span.className = "wave";
        span.textContent = hand;
        title.appendChild(span);
        title.appendChild(document.createTextNode(text.slice(index + hand.length)));
    }
    function countUp(element) {
        const finalText = element.textContent.trim();
        const finalValue = parseFloat(finalText);
        if (isNaN(finalValue) || finalValue === 0) return;

        const decimals = (finalText.split(".")[1] || "").length;
        const duration = 1100;
        const start = performance.now();

        function step(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);          // ease-out
            element.textContent = (finalValue * eased).toFixed(decimals);

            if (progress < 1) requestAnimationFrame(step);
            else element.textContent = finalText;
        }

        requestAnimationFrame(step);
    }

    function animateStats() {
        ["statStations", "statAvailable", "statPrice", "statReservations"].forEach(function (id) {
            const element = document.getElementById(id);
            if (element) countUp(element);
        });
    }
     const observer = "IntersectionObserver" in window
        ? new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 })
        : null;
        function reveal(elements) {
        elements.forEach(function (element, index) {
            if (element.classList.contains("reveal")) return;

            element.classList.add("reveal");
            element.style.setProperty("--i", index);

            if (observer && !reduceMotion) observer.observe(element);
            else element.classList.add("visible");
        });
    }

    function setupReveal() {
        reveal([document.querySelector(".home-page .home-search"), document.querySelector(".home-page .quick-filters")].filter(Boolean));
        reveal(Array.from(document.querySelectorAll(".home-page .stat-card")));
        reveal(Array.from(document.querySelectorAll(".home-page .panel-card")));
        reveal(Array.from(document.querySelectorAll(".home-page .section-title")));
        reveal(Array.from(document.querySelectorAll(".home-page .station-card")));
    }
     const TILT_SELECTOR = ".stat-card, .panel-card, .station-card";
    const MAX_TILT = 6;   // degrees

    function markTiltCards() {
        document.querySelectorAll(".home-page .stat-card, .home-page .panel-card, .home-page .station-card").forEach(function (card) {
            card.classList.add("tilt");
        });
    }

    function onMouseMove(event) {
        const card = event.target.closest(TILT_SELECTOR);
        if (!card || !card.classList.contains("tilt")) return;

        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        card.classList.add("is-hover");
        card.style.setProperty("--ry", ((x - 0.5) * MAX_TILT * 2).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - y) * MAX_TILT * 2).toFixed(2) + "deg");
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    }

    function onMouseOut(event) {
        const card = event.target.closest(TILT_SELECTOR);
        if (!card || card.contains(event.relatedTarget)) return;

        card.classList.remove("is-hover");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
    }
     setupBanner();
    setupBackground();
    addWave();
    markTiltCards();
    setupReveal();

    if (!reduceMotion) {
        animateStats();

        if (hasMouse) {
            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseout", onMouseOut);
        }
    }
     const list = document.getElementById("nearbyStations");
    if (list && "MutationObserver" in window) {
        new MutationObserver(function () {
            markTiltCards();
            reveal(Array.from(list.querySelectorAll(".station-card")));
            addWave();
        }).observe(list, { childList: true });
    }

})();


