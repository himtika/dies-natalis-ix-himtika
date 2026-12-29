/* DIES NATALIS IX — interactive beach entry. Network loading starts immediately. */
(() => {
    "use strict";
    const gate = document.getElementById("entry-gate");
    const root = document.documentElement;
    if (!gate) { root.classList.remove("entry-locked"); return; }
    const title = document.getElementById("entry-title");
    const description = document.getElementById("entry-description");
    const button = document.getElementById("entry-action");
    const label = document.getElementById("entry-button-label");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    const audio = () => window.OceanAudio;
    const locked = [...document.body.children].filter(el => el !== gate && el.id !== "ocean-sound-toggle" && !["SCRIPT","NOSCRIPT"].includes(el.tagName));
    const previousInert = locked.map(el => [el, el.inert]);
    locked.forEach(el => { el.inert = true; });
    root.classList.add("entry-locked");
    function resetScroll() {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    resetScroll();
    let stage = "intro";
    function setStage(next) { stage = next; gate.dataset.stage = next; }
    function setTitle(value) { title.textContent = value; }
    // Only relevant images and ChunkFive are required; a failed request or slow network cannot trap the visitor.
    function imageReady(img) {
        if (!img) return Promise.resolve();
        return img.decode ? img.decode().catch(() => {}) : new Promise(resolve => {
            if (img.complete) resolve();
            else { img.addEventListener("load", resolve, { once:true }); img.addEventListener("error", resolve, { once:true }); }
        });
    }
    const hero = new Image();
    hero.src = "assets/images/bg/bg-hero.webp";
    const critical = Promise.race([
        Promise.allSettled([
            ...Array.from(gate.querySelectorAll("img"), imageReady),
            imageReady(hero),
            document.fonts
                ? Promise.allSettled([
                    document.fonts.load('1em "ChunkFive"'),
                    document.fonts.load('1em "Slackey"'),
                    document.fonts.load('1em "Chewy"')
                ])
                : Promise.resolve()
        ]),
        delay(6500)
    ]);
    const initial = Promise.race([imageReady(gate.querySelector(".entry-sky-image")), delay(1500)]);
    Promise.all([initial, delay(reduced ? 0 : 1650)]).then(() => {
        if (stage !== "intro") return;
        setStage("waiting");
        button.disabled = false;
        button.focus({ preventScroll: true });
    });
    function buildBubbles() {
        const layer = gate.querySelector(".entry-bubbles");
        layer.replaceChildren();
        // Jumlah bubble desktop dan mobile
        const bubbleCount = window.innerWidth < 640 ? 85 : 130;
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < bubbleCount; i++) {
            const el = document.createElement("span");
            el.className = "entry-bubble";
            const x = Math.random() * 100;
            const size = 8 + Math.random() * 65;
            const duration = 0.8 + Math.random() * 0.5;
            const delay = 0.25 + Math.random() * 0.85;
            const drift = (Math.random() - 0.5) * 180;

            el.style.setProperty("--x", `${x}%`);
            el.style.setProperty("--size", `${size}px`);
            el.style.setProperty("--duration", `${duration}s`);
            el.style.setProperty("--delay", `${delay}s`);
            el.style.setProperty("--drift", `${drift}px`);
            fragment.appendChild(el);
        }
        layer.appendChild(fragment);
    }
    function finish() {
        setStage("done");
        root.classList.add("entry-hero-ready");
        gate.hidden = true;
        previousInert.forEach(([el, was]) => { el.inert = was; });
        resetScroll();
        root.classList.remove("entry-locked");
        audio()?.finishEntry();
        document.querySelector("#home .button-hero")?.focus({ preventScroll:true });
    }
    button.addEventListener("click", async () => {
        if (stage === "waiting") {
            // Prepare audio through the user's first interaction.
            // The ambience remains silent.
            audio()?.startPreloader();
            setStage("loading");
            button.disabled = true;
            title.innerHTML = 'Loading<span class="entry-loading-dots" aria-hidden="true"></span>';
            title.setAttribute("aria-label", "Loading");
            description.textContent = "Getting ready for the deep.";
            // Wait until the required assets are ready.
            await Promise.all([ critical, delay(reduced ? 0 : 850) ]);
            if (stage !== "loading") return;
            // Phase 3 — Reveal the beach
            title.removeAttribute("aria-label");
            setTitle("The Ocean Awaits");
            description.hidden = true;
            label.textContent = "Enter the Sea";
            // Start the beach reveal animation
            setStage("revealing");
            // Start audible surface ambience
            audio()?.revealPreloader?.();
            // Wait until the beach reveal animation finishes
            await delay(reduced ? 0 : 1800);
            if (stage !== "revealing") return;

            // Enable Enter the Sea
            setStage("ready");
            button.disabled = false;
            button.focus({ preventScroll: true });

        } else if (stage === "ready") {
            // Start the underwater transition
            audio()?.startDive();
            button.disabled = true;
            setStage("diving");
            if (reduced) {
                audio()?.playDiveSplash();
                finish();
                return;
            }
            buildBubbles();
            setTimeout(() => audio()?.playDiveSplash(), 850);
            setTimeout(() => root.classList.add("entry-hero-ready"), 1450);
            setTimeout(finish, 2450);
        }
    });
    // Keep keyboard navigation inside the gate and available speaker.
    gate.addEventListener("keydown", event => {
        if (event.key !== "Tab") return;
        const speaker = document.getElementById("ocean-sound-toggle");
        if (!button.disabled && speaker) {
            event.preventDefault();
            speaker.focus({ preventScroll:true });
        }
    });
    document.getElementById("ocean-sound-toggle")?.addEventListener("keydown", event => {
        if (stage !== "done" && event.key === "Tab") {
            event.preventDefault();
            if (!button.disabled) button.focus({ preventScroll:true });
        }
    });
})();
