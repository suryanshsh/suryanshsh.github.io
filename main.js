/* =========================================================================
   main.js — interactions for the personal site
   Dependency-free and defensive. Every effect respects reduced-motion and
   degrades to static, fully readable content.
   ========================================================================= */
(function () {
  "use strict";

  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var hasIO = "IntersectionObserver" in window;
  document.documentElement.className = "js";

  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function onVisible(el, cb, opts) {
    if (!hasIO) { cb(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { io.disconnect(); cb(); }
      });
    }, opts || { threshold: 0.2 });
    io.observe(el);
  }

  /* ------------------------------ Year + clock --------------------------- */
  (function time() {
    var year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());

    var clock = document.getElementById("clock");
    if (!clock || !window.Intl) return;
    var fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
    var tick = function () { clock.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 15000);
  })();

  /* ------------------------------ Text scramble -------------------------- */
  var GLYPHS = "!<>-_\\/[]{}=+*^?#01ABCDEFXZ";

  // Draw the changing glyphs over the original so proportional type never reflows.
  function scramble(el, duration) {
    if (motion.matches) return;
    var target = el.textContent;
    var len = target.length;
    var dur = duration || 900;
    var start = 0;
    var frame = 0;
    if (el.__scr) cancelAnimationFrame(el.__scr);

    function step(ts) {
      if (!start) start = ts;
      var p = motion.matches ? 1 : Math.min((ts - start) / dur, 1);
      if (frame++ % 2 === 0 || p === 1) {
        var revealed = Math.floor(p * len);
        var out = "";
        for (var i = 0; i < len; i++) {
          var ch = target.charAt(i);
          out += (i < revealed || ch === " ") ? ch : GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
        }
        el.setAttribute("data-decode", out);
      }
      if (p < 1) el.__scr = requestAnimationFrame(step);
      else { el.removeAttribute("data-decode"); el.__scr = null; }
    }
    el.__scr = requestAnimationFrame(step);
  }

  (function scrambleOnView() {
    $$("[data-scramble]").forEach(function (el) {
      onVisible(el, function () { scramble(el, 560 + el.textContent.length * 18); }, { threshold: 0.4 });
    });
  })();

  (function probes() {
    var markers = $$(".probe");
    markers.forEach(function (marker) {
      marker.addEventListener("toggle", function () {
        if (!marker.open) return;
        markers.forEach(function (other) { if (other !== marker) other.open = false; });
        scramble(marker.querySelector("b"), 350);
      });
    });
    document.addEventListener("click", function (event) {
      if (!event.target.closest(".probe")) markers.forEach(function (marker) { marker.open = false; });
    });
    document.addEventListener("keydown", function (event) {
      var open = document.querySelector(".probe[open]");
      if (open && event.key === "Escape") {
        open.open = false;
        open.querySelector("summary").focus({ preventScroll: true });
      }
    });
  })();

  /* ------------------------- Reveal on scroll (IO) ----------------------- */
  (function reveal() {
    var items = $$(".reveal");
    if (motion.matches || !hasIO) {
      items.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    // stagger siblings that enter together
    items.forEach(function (el) {
      var sibs = el.parentElement ? $$(":scope > .reveal", el.parentElement) : [el];
      var i = Math.max(0, sibs.indexOf(el));
      el.style.transitionDelay = Math.min(i * 70, 350) + "ms";
      io.observe(el);
    });
  })();

  /* ---------------- Section tracker, active nav + progress -------------- */
  (function sections() {
    var header = document.querySelector(".masthead");
    var navLinks = $$("a[href^='#']", header);
    var targets = navLinks.map(function (a) { return document.querySelector(a.hash); });
    var progress = header.querySelector(".reading-progress");
    var trace = document.querySelector(".trace");
    var screen = trace.querySelector(".trace__screen");
    var steps = $$(".trace__step", trace);
    var controls = $$(".trace__rail button", screen);
    var journey = document.querySelector(".journey");
    var pinned = window.matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 600px)");
    var bulletin = document.querySelector(".bulletin");
    var panel = document.getElementById("console");
    var chapter = -1;
    var current = null;
    var ticking = false;

    controls.forEach(function (button, i) {
      button.addEventListener("click", function () {
        var start = window.scrollY + trace.getBoundingClientRect().top - header.offsetHeight;
        var travel = trace.offsetHeight - screen.offsetHeight;
        window.scrollTo({ top: start + travel * (i + .37) / steps.length });
      });
    });

    bulletin.querySelector("button").addEventListener("click", function () {
      bulletin.hidden = true;
      update();
    });

    var notes = {
      top: ['role = "Applied Scientist"', 'team = "Microsoft Copilot"', 'location = "Hyderabad, India"', "", "focus = [", '  "language models",', '  "evaluation",', '  "reinforcement learning"', "]"],
      work: ["# Copilot prompt completion", "data = synthesize(n=50_000)", 'slm = finetune("Qwen3-0.6B", data)', "judge.refine(rubric, human_labels)", "", "# Cohen's κ = 0.68", "# 3M+ users · CCR +150%"],
      musings: ["$ ls musings/", "  robotsevolved-failures/", "  index.html   # OCE-Bench", "  rock-o-net/"],
      projects: ["# Smol Test Harness", "for agent in agents:", "    task = arrange(container)", "    result = agent.act(task)", "    score(result, hidden_tests)"],
      resume: ["# Experience", "2024 → Microsoft · Applied Scientist", "2023 → Adobe · Research", "2022 → IIIT Delhi · Research", "", "# Education", "2024 → IIT Guwahati · B.Tech"],
      contact: ["$ whoami", "Suryansh Shrivastava", "", "email  me.suryansh22@gmail.com", "github @suryanshsh · @dunnus"]
    };
    var timer;
    function typeNotes() {
      clearTimeout(timer);
      if (!panel.matches(":popover-open")) return;
      var text = notes[current].join("\n");
      var code = document.getElementById("typed");
      document.getElementById("console-file").textContent = "Notes / " + header.querySelector("[aria-current]").textContent.trim();
      var length = 0;
      function type() {
        length = motion.matches ? text.length : length + 2;
        code.textContent = text.slice(0, length);
        if (length < text.length) timer = setTimeout(type, 17);
      }
      type();
    }
    if ("showPopover" in panel) panel.addEventListener("toggle", typeNotes);
    else header.querySelector("[popovertarget='console']").hidden = true;

    function setActive(id) {
      navLinks.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + id;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
      if ("showPopover" in panel) typeNotes();
    }

    function updateTrace() {
      var rect = trace.getBoundingClientRect();
      var travel = rect.height - screen.offsetHeight;
      var fraction = pinned.matches && travel > 0 ? Math.min(1, Math.max(0, (header.offsetHeight - rect.top) / travel)) : 0;
      var index = Math.min(steps.length - 1, Math.floor(fraction * steps.length));
      trace.style.setProperty("--trace", fraction.toFixed(4));
      if (index === chapter) return;
      chapter = index;
      journey.classList.toggle("is-rollout", index === steps.length - 1);
      controls.forEach(function (control, i) { control.setAttribute("aria-pressed", String(i === index)); });
      steps.forEach(function (step, i) { step.classList.toggle("is-current", i === index); });
      if (pinned.matches && rect.bottom > 0 && rect.top < window.innerHeight) {
        $$(".statement__text span", steps[index]).forEach(function (line) { scramble(line, 670); });
      }
    }

    onVisible(steps[0], function () {
      $$(".statement__text span", steps[0]).forEach(function (line) { scramble(line, 760); });
    });

    function update() {
      ticking = false;
      var vh = window.innerHeight;
      var docH = document.documentElement.scrollHeight;
      var y = window.scrollY;
      var id = "top";
      targets.forEach(function (s) { if (s.getBoundingClientRect().top <= vh * 0.4) id = s.id; });
      if (y + vh >= docH - 4) id = "contact";
      updateTrace();
      if (id !== current) { current = id; setActive(id); }
      if (progress) {
        var max = docH - vh;
        progress.style.setProperty("--p", max > 0 ? Math.min(1, Math.max(0, y / max)).toFixed(4) : "0");
      }
    }

    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    motion.addEventListener("change", update);
    update();
  })();

  /* ---------------------- Keyboard and interface cues -------------------- */
  (function commands() {
    const palette = document.getElementById("palette");
    const search = palette.querySelector("input");
    const list = palette.querySelector(".palette__list");
    const sound = document.getElementById("sound");
    const trigger = document.getElementById("commands");
    const items = [];
    let audio;

    function add(label, action) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => {
        palette.close();
        action();
      });
      list.appendChild(button);
      items.push(button);
    }
    add("Back to top", () => document.querySelector(".identity").click());
    $$("#sections a").forEach(link => add(link.textContent, () => link.click()));
    add("Download CV", () => document.querySelector(".download").click());
    $$(".proj").forEach(project => add("Try / " + project.querySelector("h3").textContent, () => {
      const cover = project.querySelector(".proj__media");
      cover.focus();
      cover.click();
    }));
    $$(".log__link").forEach(link => add("Read / " + link.querySelector("h3").firstChild.textContent, () => link.click()));
    if (window.AudioContext) add("Toggle sound", () => sound.click());

    function searchable(text) {
      return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    function filter() {
      const query = searchable(search.value.trim());
      items.forEach(item => { item.hidden = !searchable(item.textContent).includes(query); });
      palette.querySelector("p").hidden = items.some(item => !item.hidden);
    }
    function open() {
      if (document.querySelector("dialog[open]")) return;
      search.value = "";
      filter();
      palette.showModal();
      search.focus();
    }
    trigger.addEventListener("click", open);
    palette.querySelector("button").addEventListener("click", () => palette.close());
    search.addEventListener("input", filter);
    palette.addEventListener("keydown", event => {
      const results = items.filter(item => !item.hidden);
      if (!results.length) return;
      if (event.key === "Enter" && event.target === search) {
        event.preventDefault();
        results[0].click();
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const cycle = [search, ...results];
        const next = cycle.indexOf(event.target) + (event.key === "ArrowDown" ? 1 : -1);
        cycle[(next + cycle.length) % cycle.length].focus();
      }
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        const dialog = document.querySelector("dialog[open]");
        if (dialog) {
          event.preventDefault();
          dialog.close();
        }
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (palette.open) palette.close();
        else open();
      }
    });
    if (!window.AudioContext) {
      sound.hidden = true;
      return;
    }
    sound.addEventListener("click", () => {
      if (!audio) audio = new AudioContext();
      const enabled = sound.getAttribute("aria-pressed") !== "true";
      sound.setAttribute("aria-pressed", String(enabled));
      if (enabled && audio.state === "suspended") audio.resume();
    });
    document.addEventListener("click", event => {
      if (!audio || sound.getAttribute("aria-pressed") !== "true" || !event.target.closest("button, a, summary")) return;
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      const t = audio.currentTime;
      oscillator.frequency.setValueAtTime(event.target.closest("a") ? 670 : 450, t);
      oscillator.frequency.exponentialRampToValueAtTime(890, t + .06);
      volume.gain.setValueAtTime(.023, t);
      volume.gain.exponentialRampToValueAtTime(.0001, t + .11);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start(t);
      oscillator.stop(t + .12);
    });
  })();

  (function archive() {
    if (!finePointer) return;
    const preview = document.createElement("aside");
    preview.className = "preview";
    preview.setAttribute("aria-hidden", "true");
    document.body.append(preview);
    $$(".log__link").forEach(link => {
      const drawing = link.querySelector("svg").cloneNode(true);
      const signal = drawing.querySelector(".signal");
      signal.setAttribute("pathLength", "1");
      link.addEventListener("pointermove", event => {
        if (motion.matches || innerWidth < 1000 || event.pointerType === "touch") return;
        const rect = link.getBoundingClientRect();
        if (!preview.contains(drawing)) preview.replaceChildren(link.dataset.preview, drawing, link.dataset.detail);
        signal.style.strokeDashoffset = 1 - (event.clientX - rect.left) / rect.width;
        const left = event.clientX > innerWidth - 310 ? event.clientX - 295 : event.clientX + 24;
        preview.style.left = left + "px";
        preview.style.top = Math.max(40, event.clientY - preview.offsetHeight - 18) + "px";
        preview.classList.add("in");
      });
      link.addEventListener("pointerleave", () => preview.classList.remove("in"));
    });
    document.addEventListener("click", () => preview.classList.remove("in"));
    document.addEventListener("scroll", () => preview.classList.remove("in"), { passive: true });
    $$(".btn, .download, .contact__links a").forEach(el => {
      el.addEventListener("pointermove", event => {
        if (motion.matches || event.pointerType === "touch") return;
        const rect = el.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        el.style.translate = `${x * 11}px ${y * 8}px`;
      });
      el.addEventListener("pointerleave", () => el.style.removeProperty("translate"));
    });
  })();

  (function career() {
    const entries = $$(".entry");
    entries.forEach((entry, i) => {
      const points = entry.querySelector(".entry__points");
      if (!points) return;
      const heading = entry.querySelector("h4");
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.append(...heading.childNodes);
      heading.append(toggle);
      points.id = entry.id + "-details";
      toggle.setAttribute("aria-controls", points.id);
      function expand(open) {
        toggle.setAttribute("aria-expanded", String(open));
        points.hidden = !open;
      }
      expand(i === 0 || location.hash === "#" + entry.id);
      toggle.addEventListener("click", () => expand(points.hidden));
      $$(`.tags a[href="#${entry.id}"]`).forEach(link => link.addEventListener("click", () => expand(true)));
    });
    const filters = $$(".filters button");
    filters.forEach((button, i) => button.addEventListener("click", () => {
      filters.forEach(filter => filter.setAttribute("aria-pressed", String(filter === button)));
      $$(".achievements li").forEach(row => { row.hidden = i > 0 && row.dataset.type !== button.textContent; });
    }));
    function progress() {
      entries.forEach(entry => {
        const rect = entry.getBoundingClientRect();
        const fill = (innerHeight * .58 - rect.top) / rect.height;
        entry.style.setProperty("--fill", motion.matches ? 1 : Math.min(1, Math.max(0, fill)));
      });
    }
    if (hasIO) {
      new IntersectionObserver(changes => {
        if (changes[changes.length - 1].isIntersecting) {
          progress();
          window.addEventListener("scroll", progress, { passive: true });
        } else window.removeEventListener("scroll", progress);
      }).observe(document.querySelector(".resume__main"));
    }
    if ("ResizeObserver" in window) new ResizeObserver(progress).observe(document.querySelector(".resume__main"));
    motion.addEventListener("change", progress);
  })();

  /* ------------------------------ Mobile menu ---------------------------- */
  (function menu() {
    var btn = document.getElementById("menu-toggle");
    var links = document.getElementById("sections");
    var label = btn.querySelector("span");

    function set(open) {
      btn.setAttribute("aria-expanded", String(open));
      label.textContent = open ? "Close" : "Menu";
    }
    function isOpen() { return btn.getAttribute("aria-expanded") === "true"; }

    btn.addEventListener("click", function () {
      set(!isOpen());
      if (isOpen()) {
        links.querySelector("a").focus({ preventScroll: true });
      }
    });
    document.addEventListener("focusin", function (e) {
      if (isOpen() && !links.contains(e.target) && !btn.contains(e.target)) set(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen()) { set(false); btn.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (isOpen() && !btn.contains(e.target)) set(false);
    });
    var desktop = window.matchMedia("(min-width: 901px)");
    var close = function () { if (desktop.matches) set(false); };
    if (desktop.addEventListener) desktop.addEventListener("change", close);
  })();

  /* ------------------------------ Count-up ------------------------------- */
  (function countUp() {
    $$("[data-count]").forEach(function (el) {
      var target = parseFloat(el.getAttribute("data-count"));
      var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
      if (motion.matches || isNaN(target)) return;
      onVisible(el, function () {
        var start = 0;
        var dur = 1400;
        function step(ts) {
          if (!start) start = ts;
          var p = motion.matches ? 1 : Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = (target * eased).toFixed(decimals);
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }, { threshold: 0.6 });
    });
  })();

  /* ---------------------- Dithered pixel visuals ------------------------- */
  // Each <canvas class="pixels" data-pattern="…"> renders a 1-bit ordered-
  // dither field: a pattern function returns an intensity per cell, and a
  // 4×4 Bayer matrix decides which cells light up.
  (function pixels() {
    var canvases = $$("canvas.pixels");
    if (!canvases.length) return;

    var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + 0.5) / 16; });
    var MINT = "rgba(142,240,163,0.82)";
    var HOT = "#e6ffec";
    var FAINT = "rgba(142,240,163,0.10)";

    function hash(x, y) {
      var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return h - Math.floor(h);
    }

    /* --- seeded RNG for deterministic scenes --- */
    function rng(seed) {
      return function () {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
    }

    var PATTERNS = {
      // Smol Test Harness: five agent lanes running containerised tasks.
      harness: {
        fn: function (u, v, t) {
          var lanes = 5;
          var li = Math.min(lanes - 1, Math.floor(u * lanes));
          var lu = u * lanes - li;
          if (lu < 0.14 || lu > 0.86 || v < 0.1 || v > 0.92) return 0;
          var speed = [0.16, 0.11, 0.2, 0.13, 0.09][li];
          var level = Math.min(1, ((t * speed + li * 0.27) % 1.3));
          var top = 0.92 - level * 0.72;
          var lv = (v - 0.1) / 0.82;
          var block = (lv * 9) % 1;
          if (block < 0.16) return 0.04;
          if (v > top) return level >= 1 ? 0.97 : 0.72 - (v - top) * 0.5;
          return v < 0.2 ? 0.3 : 0.1;
        }
      },

      // Mo(ve)ments: a stack of slides plus a speaker-script waveform.
      moments: {
        fn: function (u, v, t, s) {
          var val = 0;
          for (var k = 0; k < 3; k++) {
            var ox = 0.08 + k * 0.07 + Math.sin(t * 0.7 + k * 1.7) * 0.008;
            var oy = 0.14 + k * 0.1;
            var w = 0.5, h = 0.52;
            if (u > ox && u < ox + w && v > oy && v < oy + h) {
              var edge = (u - ox < 0.012 || ox + w - u < 0.012 || v - oy < 0.022 || oy + h - v < 0.022);
              val = edge ? 0.96 : 0.08 + k * 0.07;
              if (k === 2 && !edge) {
                var lx = (u - ox) / w, ly = (v - oy) / h;
                if (ly > 0.12 && ly < 0.24 && lx > 0.08 && lx < 0.72) val = 0.85;
                var row = Math.floor(ly * 10);
                if (ly > 0.38 && ly < 0.9 && (ly * 10) % 1 < 0.42 && lx > 0.08 && lx < 0.35 + 0.55 * hash(row, 3)) val = 0.5;
              }
            }
          }
          if (u > 0.74 && u < 0.94) {
            var amp = 0.35 + 0.65 * Math.abs(Math.sin(v * 23 + t * 3.2) * Math.sin(v * 7.3 - t * 1.4));
            if (Math.abs(u - 0.84) < amp * 0.085 && (v * 60) % 1 < 0.6) val = Math.max(val, 0.78);
          }
          var tl = ((t * 0.12) % 1);
          if (v > 0.88 && v < 0.91 && u > 0.08 && u < 0.94) val = Math.max(val, u - 0.08 < tl * 0.86 ? 0.9 : 0.2);
          return val;
        }
      },

      // Airy8: a discovery radar sweeping over ranked results.
      radar: {
        prepare: function (s) {
          if (s.blips) return;
          var r = rng(88);
          s.blips = [];
          for (var i = 0; i < 9; i++) {
            var a = r() * Math.PI * 2, d = 0.08 + r() * 0.36;
            s.blips.push({ a: a, x: Math.cos(a) * d, y: Math.sin(a) * d });
          }
        },
        fn: function (u, v, t, s) {
          var x = (u - 0.5) * s.ar, y = v - 0.5;
          var r = Math.sqrt(x * x + y * y);
          if (r > 0.47) return 0;
          var ang = Math.atan2(y, x);
          var sweepAt = (t * 1.1) % (Math.PI * 2);
          var behind = ((sweepAt - ang) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          var val = Math.max(0, 1 - behind / 1.7) * 0.8 * (1 - r * 0.9);
          if (Math.abs((r * 9) % 1 - 0.5) > 0.44) val = Math.max(val, 0.32);
          if (Math.abs(x) < 0.006 || Math.abs(y) < 0.008) val = Math.max(val, 0.28);
          for (var i = 0; i < s.blips.length; i++) {
            var b = s.blips[i];
            var dx = x - b.x, dy = y - b.y;
            if (dx * dx + dy * dy < 0.0007) {
              var since = ((sweepAt - b.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
              val = Math.max(val, since < 2.6 ? 1 : 0.45);
            }
          }
          return val;
        }
      },

      // Vasuki: a grid world with two serpent agents and a reward cell.
      grid: {
        prepare: function (s, t) {
          var GW = 24, GH = 12;
          if (!s.paths) {
            s.GW = GW; s.GH = GH;
            s.paths = [walk(rng(7), 6, 4, GW, GH), walk(rng(23), 17, 8, GW, GH)];
            s.occ = new Uint8Array(GW * GH);
          }
          s.occ.fill(0);
          var step = Math.floor(t * 7);
          for (var p = 0; p < 2; p++) {
            var path = s.paths[p];
            for (var k = 0; k < 9; k++) {
              var pt = path[((step - k) % path.length + path.length) % path.length];
              var val = p === 0 ? (k === 0 ? 4 : 3) : (k === 0 ? 2 : 1);
              if (s.occ[pt[1] * GW + pt[0]] < val) s.occ[pt[1] * GW + pt[0]] = val;
            }
          }
          var r = rng(1 + Math.floor(t / 2.5));
          s.food = [Math.floor(r() * GW), Math.floor(r() * GH)];
        },
        fn: function (u, v, t, s) {
          var gx = u * s.GW, gy = v * s.GH;
          var cx = Math.floor(gx), cy = Math.floor(gy);
          var fx = gx - cx, fy = gy - cy;
          if (fx < 0.12 || fy < 0.12) return 0.06;
          var o = s.occ[cy * s.GW + cx];
          if (o === 4) return 1;
          if (o === 3) return 0.8;
          if (o === 2) return 0.55;
          if (o === 1) return 0.34;
          if (cx === s.food[0] && cy === s.food[1]) return (Math.floor(t * 4) % 2) ? 0.97 : 0.4;
          return 0;
        }
      }
    };

    function walk(r, x, y, GW, GH) {
      var dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      var d = 0, out = [];
      for (var i = 0; i < 480; i++) {
        out.push([x, y]);
        if (r() < 0.22) d = (d + (r() < 0.5 ? 1 : 3)) % 4;
        x = (x + dirs[d][0] + GW) % GW;
        y = (y + dirs[d][1] + GH) % GH;
      }
      return out;
    }

    function Field(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.pattern = PATTERNS[canvas.getAttribute("data-pattern")];
      this.baseCell = parseInt(canvas.getAttribute("data-cell") || "6", 10);
      this.state = { ar: 1 };
      this.t = 9;
      this.speed = 1;
      this.speedTarget = 1;
      this.visible = false;
      this.buf = null;
      this.resize();
    }
    Field.prototype.resize = function () {
      var c = this.canvas;
      var w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cell = w < 520 ? 3 : this.baseCell;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = w; this.h = h;
      this.cols = Math.ceil(w / this.cell);
      this.rows = Math.ceil(h / this.cell);
      this.buf = new Float32Array(this.cols * this.rows);
      this.state.ar = w / h;
      this.draw();
    };
    Field.prototype.draw = function () {
      if (!this.buf) return;
      var ctx = this.ctx, s = this.state, t = this.t;
      var cols = this.cols, rows = this.rows, cell = this.cell, size = cell - 1;
      var fn = this.pattern.fn, buf = this.buf;
      if (this.pattern.prepare) this.pattern.prepare(s, t);

      for (var y = 0; y < rows; y++) {
        var v = (y + 0.5) / rows;
        for (var x = 0; x < cols; x++) buf[y * cols + x] = fn((x + 0.5) / cols, v, t, s);
      }

      ctx.clearRect(0, 0, this.w, this.h);
      ctx.fillStyle = FAINT;
      for (y = 0; y < rows; y += 4) for (x = 0; x < cols; x += 4) ctx.fillRect(x * cell, y * cell, size, size);

      ctx.fillStyle = MINT;
      for (y = 0; y < rows; y++) {
        for (x = 0; x < cols; x++) {
          var val = buf[y * cols + x];
          if (val > BAYER[((y & 3) << 2) | (x & 3)] && val <= 0.94) ctx.fillRect(x * cell, y * cell, size, size);
        }
      }
      ctx.fillStyle = HOT;
      for (y = 0; y < rows; y++) {
        for (x = 0; x < cols; x++) {
          if (buf[y * cols + x] > 0.94) ctx.fillRect(x * cell, y * cell, size, size);
        }
      }
    };

    var fields = canvases.map(function (c) { return new Field(c); });
    fields.forEach(function (f) {
      var host = f.canvas.closest(".proj");
      host.addEventListener("pointerenter", function () { f.speedTarget = 2.6; });
      host.addEventListener("pointerleave", function () { f.speedTarget = 1; });
      if (!finePointer) return;
      var media = f.canvas.parentElement;
      media.addEventListener("pointermove", function (event) {
        if (motion.matches) return;
        var rect = media.getBoundingClientRect();
        media.style.setProperty("--x", event.clientX - rect.left + "px");
        media.style.setProperty("--y", event.clientY - rect.top + "px");
        host.style.setProperty("--light", (event.clientX - rect.left) / rect.width * 100 + "%");
      });
    });

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { fields.forEach(function (f) { f.resize(); }); }, 150);
    });

    var frame;
    var last = 0;
    var FRAME = 1000 / 30;
    function sync() {
      cancelAnimationFrame(frame);
      if (!motion.matches && !document.querySelector("#exhibit[open]") && fields.some(function (f) { return f.visible; })) frame = requestAnimationFrame(loop);
    }
    document.getElementById("exhibit").addEventListener("close", sync);
    $$(".proj__media").forEach(function (cover) {
      cover.addEventListener("click", function () { requestAnimationFrame(sync); });
    });
    motion.addEventListener("change", sync);
    if (hasIO) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          fields.forEach(function (f) { if (f.canvas === entry.target) f.visible = entry.isIntersecting; });
        });
        sync();
      }, { rootMargin: "80px 0px" });
      fields.forEach(function (f) { io.observe(f.canvas); });
    } else {
      fields.forEach(function (f) { f.visible = true; });
      sync();
    }

    function loop(now) {
      frame = requestAnimationFrame(loop);
      if (document.hidden || now - last < FRAME) return;
      var dt = Math.min((now - (last || now)) / 1000, 0.1);
      last = now;
      for (var i = 0; i < fields.length; i++) {
        var f = fields[i];
        if (!f.visible) continue;
        f.speed += (f.speedTarget - f.speed) * 0.08;
        f.t += dt * f.speed;
        f.draw();
      }
    }
  })();
})();
