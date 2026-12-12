(function () {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(hover: hover)").matches;
    const arabic = typeof isArabic === "function" && isArabic();
    function setupHeroCar() {
        const image = document.querySelector(".landing-page .hero-image");
        if (!image) return;

        const chargers = typeof getChargers === "function" ? getChargers() : [];
        const free = chargers.filter(c => c.status === "Available").length;
        const total = chargers.length || 1;
         const box = document.createElement("div");
        box.className = "hero-visual";
        image.parentNode.insertBefore(box, image);
        box.appendChild(image);

        box.insertAdjacentHTML("beforeend",
            '<span class="charge-glow"></span>' +
            '<span class="charge-bar"></span>' +
            '<span class="bolt-glow"></span>' +
            '<span class="spark s1"></span><span class="spark s2"></span><span class="spark s3"></span>' +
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
            box.querySelector(".hero-ring .bar").style.strokeDashoffset = 314 * (1 - free / total);
        }, 400);
    }
     function setupParallax() {
        const hero = document.querySelector(".landing-page .hero");
        if (!hero || reduceMotion || !hasMouse) return;

        hero.addEventListener("mousemove", function (event) {
            const box = hero.getBoundingClientRect();
            const x = (event.clientX - box.left) / box.width - 0.5;
            const y = (event.clientY - box.top) / box.height - 0.5;
            hero.style.setProperty("--px", (x * 14).toFixed(1) + "px");
            hero.style.setProperty("--py", (y * 10).toFixed(1) + "px");
        });
        hero.addEventListener("mouseleave", function () {
            hero.style.setProperty("--px", "0px");
            hero.style.setProperty("--py", "0px");
        });
    }
 function countUp(element) {
        const finalText = element.textContent.trim();
        const finalValue = parseFloat(finalText);
        if (isNaN(finalValue) || finalValue === 0) return;

        const decimals = (finalText.split(".")[1] || "").length;
        const duration = 1200;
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
        ["heroStations", "heroChargers", "heroAvailable"].forEach(function (id) {
            const element = document.getElementById(id);
            if (element) countUp(element);
        });
    }
    function setupNavbar() {
        const nav = document.getElementById("landingNav");
        if (!nav) return;

        function update() {
            nav.classList.toggle("scrolled", window.scrollY > 10);
        }
        update();
        window.addEventListener("scroll", update, { passive: true });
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
        const all = selector => Array.from(document.querySelectorAll(".landing-page " + selector));

        reveal(all(".section-head"));
        reveal(all(".feature-card"));
        reveal(all(".step"));
        reveal(all(".map-card"));              // map pins drop in when it shows
        reveal(all(".preview-list .station-card"));
        reveal(all(".cta-band"));
    }
     const TILT_SELECTOR = ".feature-card, .step, .preview-list .station-card";
    const MAX_TILT = 6;   // degrees

    function markTiltCards() {
        document.querySelectorAll(".landing-page .feature-card, .landing-page .step, .landing-page .preview-list .station-card")
            .forEach(function (card) {
                card.classList.add("tilt");
            });
    }

    function onMouseMove(event) {
        const card = event.target.closest(TILT_SELECTOR);
        if (!card || !card.classList.contains("tilt")) return;

        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;    // 0 → 1
        const y = (event.clientY - box.top) / box.height;    // 0 → 1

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
    setupHeroCar();
    setupParallax();
    setupNavbar();
    markTiltCards();
    setupReveal();

    if (!reduceMotion) {
        animateStats();

        if (hasMouse) {
            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseout", onMouseOut);
        }
    }

})();





