/* =========================================================================
   Device Activity Tracker — black glass landing
   Vanilla JS. No dependencies, no network calls, no tracking.
   ========================================================================= */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ utils */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  let pageVisible = !document.hidden;
  document.addEventListener("visibilitychange", () => {
    pageVisible = !document.hidden;
  });

  function median(values) {
    const nums = values.filter((v) => typeof v === "number" && isFinite(v)).slice().sort((a, b) => a - b);
    if (!nums.length) return null;
    const mid = Math.floor(nums.length / 2);
    return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
  }

  /* ------------------------------------------------------------------ routes */
  const ROUTES = {
    overview: {
      label: "Overview",
      title: "Device Activity Tracker — RTT research console",
      desc: "The thesis, the states, the interface",
      icon: "01",
    },
    docs: {
      label: "Documentation",
      title: "Documentation — Device Activity Tracker",
      desc: "Setup, linking, tracking, troubleshooting",
      icon: "02",
    },
    demo: {
      label: "Live demo",
      title: "Live simulation — Device Activity Tracker",
      desc: "Watch the threshold classify device state",
      icon: "03",
    },
    findings: {
      label: "Findings",
      title: "Findings & research — Device Activity Tracker",
      desc: "The Careless Whisper paper behind the tool",
      icon: "04",
    },
    deploy: {
      label: "Deploy",
      title: "Deploy — Device Activity Tracker",
      desc: "Railway, Fly.io, Docker, Pages",
      icon: "05",
    },
    mechanism: {
      label: "Mechanism",
      title: "How it works — Device Activity Tracker",
      desc: "Probe → CLIENT ACK → RTT → threshold",
      icon: "06",
    },
    api: {
      label: "API reference",
      title: "Socket.IO reference — Device Activity Tracker",
      desc: "Every event, payload and field",
      icon: "07",
    },
    faq: {
      label: "FAQ",
      title: "FAQ — Device Activity Tracker",
      desc: "Short answers to common questions",
      icon: "08",
    },
    community: {
      label: "Community",
      title: "Community — Device Activity Tracker",
      desc: "Contribute, report, cite",
      icon: "09",
    },
    ethics: {
      label: "Ethics",
      title: "Ethics & consent — Device Activity Tracker",
      desc: "Rules, consent, and how to protect yourself",
      icon: "10",
    },
  };

  const views = $$(".view");
  const navLinks = $$("#navLinks a, #mobileMenu a[data-route], .footer [data-route]");

  function parseRoute() {
    const raw = (location.hash || "").replace(/^#\/?/, "").split("?")[0].toLowerCase();
    return Object.prototype.hasOwnProperty.call(ROUTES, raw) ? raw : "overview";
  }

  function setActiveNav(route) {
    navLinks.forEach((a) => {
      const on = a.dataset.route === route;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    const more = document.getElementById("navMore");
    if (more) {
      const inMenu = !!more.querySelector('a[data-route="' + route + '"]');
      more.classList.toggle("has-active", inMenu);
    }
  }

  let currentRoute = null;

  function showRoute(route) {
    if (route === currentRoute) return;
    currentRoute = route;

    views.forEach((v) => {
      v.hidden = v.dataset.view !== route;
    });

    setActiveNav(route);
    document.title = ROUTES[route].title;
    closeMenu();
    closeMore();

    if (history.scrollRestoration) history.scrollRestoration = "manual";
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });

    refreshReveals();
    runCounters(document.querySelector('.view[data-view="' + route + '"]'));
    syncAnimations();
  }

  window.addEventListener("hashchange", () => showRoute(parseRoute()));

  /* ------------------------------------------------------------------ reveal */
  let revealObserver = null;

  function initRevealObserver() {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );
  }

  function refreshReveals() {
    if (!revealObserver) return;
    revealObserver.disconnect();
    const active = document.querySelector('.view[data-view="' + currentRoute + '"]');
    if (!active) return;
    $$(".reveal", active).forEach((el) => {
      if (el.classList.contains("in")) return;
      const box = el.getBoundingClientRect();
      if (box.top < window.innerHeight * 0.92 && box.bottom > 0) {
        el.classList.add("in");
      } else {
        revealObserver.observe(el);
      }
    });
  }

  /* ------------------------------------------------------------------ counters */
  function runCounters(scope) {
    if (!scope) return;
    $$(".num[data-count]", scope).forEach((el) => {
      if (el.dataset.done === "1") return;
      el.dataset.done = "1";
      const target = parseFloat(el.dataset.count) || 0;
      const suffix = el.dataset.suffix || "";
      if (reduced) {
        el.textContent = target + suffix;
        return;
      }
      const start = performance.now();
      const dur = 1200;
      function frame(now) {
        const p = clamp((now - start) / dur, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ------------------------------------------------------------------ charts */
  function setupCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  const Y_MIN = 300;
  const Y_MAX = 1950;

  function drawChart(canvas, series, threshold, opts) {
    if (!canvas) return;
    const options = opts || {};
    const { ctx, w, h } = setupCanvas(canvas);
    const padL = options.padL == null ? 36 : options.padL;
    const padR = 8;
    const padT = options.padT == null ? 10 : options.padT;
    const padB = options.padB == null ? 14 : options.padB;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    if (plotW <= 0 || plotH <= 0) return;

    const scaleX = (i) => padL + (i / Math.max(1, series.length - 1)) * plotW;
    const scaleY = (v) => padT + (1 - (clamp(v, Y_MIN, Y_MAX) - Y_MIN) / (Y_MAX - Y_MIN)) * plotH;

    ctx.clearRect(0, 0, w, h);

    /* horizontal grid + labels */
    const gridValues = [450, 900, 1350, 1800];
    ctx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textBaseline = "middle";
    gridValues.forEach((v) => {
      const y = scaleY(v);
      ctx.beginPath();
      ctx.strokeStyle = "rgba(255,255,255,0.055)";
      ctx.lineWidth = 1;
      ctx.moveTo(padL, Math.round(y) + 0.5);
      ctx.lineTo(w - padR, Math.round(y) + 0.5);
      ctx.stroke();
      if (options.labels !== false) {
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.textAlign = "right";
        ctx.fillText(String(v), padL - 7, y);
      }
    });

    /* vertical grid */
    ctx.strokeStyle = "rgba(255,255,255,0.03)";
    const cols = Math.min(8, Math.max(3, Math.floor(series.length / 6)));
    for (let c = 1; c < cols; c++) {
      const x = padL + (c / cols) * plotW;
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, padT);
      ctx.lineTo(Math.round(x) + 0.5, h - padB);
      ctx.stroke();
    }

    /* online zone below threshold */
    if (threshold != null && options.zone !== false) {
      const ty = scaleY(threshold);
      const grad = ctx.createLinearGradient(0, ty, 0, h - padB);
      grad.addColorStop(0, "rgba(74,222,128,0.10)");
      grad.addColorStop(1, "rgba(74,222,128,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(padL, ty, plotW, h - padB - ty);
    }

    /* line + fill */
    if (options.fill !== false) {
      const fillGrad = ctx.createLinearGradient(0, padT, 0, h - padB);
      fillGrad.addColorStop(0, "rgba(53,224,200,0.22)");
      fillGrad.addColorStop(0.7, "rgba(53,224,200,0.03)");
      fillGrad.addColorStop(1, "rgba(53,224,200,0)");
      ctx.fillStyle = fillGrad;
      let segment = [];
      const flush = () => {
        if (segment.length > 1) {
          ctx.beginPath();
          ctx.moveTo(segment[0][0], h - padB);
          segment.forEach((p) => ctx.lineTo(p[0], p[1]));
          ctx.lineTo(segment[segment.length - 1][0], h - padB);
          ctx.closePath();
          ctx.fill();
        }
        segment = [];
      };
      series.forEach((v, i) => {
        if (typeof v === "number" && isFinite(v)) segment.push([scaleX(i), scaleY(v)]);
        else flush();
      });
      flush();
    }

    /* threshold dashed */
    if (threshold != null) {
      const ty = scaleY(threshold);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(255,196,107,0.75)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, ty);
      ctx.lineTo(w - padR, ty);
      ctx.stroke();
      ctx.restore();
    }

    /* rtt stroke */
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = options.color || "rgba(53,224,200,0.95)";
    ctx.lineWidth = options.lineWidth || 1.8;
    ctx.shadowColor = "rgba(53,224,200,0.45)";
    ctx.shadowBlur = 10;
    let drawing = false;
    ctx.beginPath();
    series.forEach((v, i) => {
      if (typeof v !== "number" || !isFinite(v)) {
        drawing = false;
        return;
      }
      const x = scaleX(i);
      const y = scaleY(v);
      if (!drawing) {
        ctx.moveTo(x, y);
        drawing = true;
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    /* last point */
    if (options.dot !== false) {
      for (let i = series.length - 1; i >= 0; i--) {
        const v = series[i];
        if (typeof v === "number" && isFinite(v)) {
          const x = scaleX(i);
          const y = scaleY(v);
          const online = threshold == null || v < threshold;
          ctx.beginPath();
          ctx.fillStyle = online ? "#7cf2a2" : "#ffc46b";
          ctx.shadowColor = online ? "rgba(124,242,162,0.9)" : "rgba(255,196,107,0.9)";
          ctx.shadowBlur = 12;
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.strokeStyle = online ? "rgba(124,242,162,0.35)" : "rgba(255,196,107,0.35)";
          ctx.lineWidth = 1;
          ctx.arc(x, y, 6.5, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
      }
    }
  }

  /* ------------------------------------------------------------------ hero */
  const hero = {
    series: [],
    render: [],
    threshold: null,
    renderThreshold: null,
  };

  function heroSeed() {
    const out = [];
    for (let i = 0; i < 40; i++) {
      const drift = i * 2.4;
      out.push(980 - drift + (Math.random() - 0.5) * 130);
    }
    return out;
  }

  function heroTick() {
    const last = hero.series[hero.series.length - 1] || 720;
    let next = last + (760 - last) * 0.16 + (Math.random() - 0.5) * 95;
    if (Math.random() < 0.08) next += 220; /* occasional wake/lock transition */
    next = clamp(next, 380, 1780);
    hero.series.push(next);
    if (hero.series.length > 40) hero.series.shift();

    const med = median(hero.series);
    hero.threshold = med == null ? null : Math.round(med * 0.9);

    const state = next < hero.threshold ? "online" : "standby";
    const stateEl = $("#heroState");
    if (stateEl) {
      stateEl.className = "state-pill " + state;
      const txt = $("span", stateEl);
      if (txt) txt.textContent = state === "online" ? "Online" : "Standby";
    }
    const set = (id, val) => {
      const el = $(id);
      if (el) el.textContent = String(val);
    };
    set("#heroRtt", Math.round(next));
    set("#heroMedian", Math.round(med));
    set("#heroThreshold", hero.threshold);
    set("#heroAck", Math.round(next) + " ms");
    set("#chipRtt", Math.round(next) + " ms");
  }

  function heroInit() {
    hero.series = heroSeed();
    hero.render = hero.series.slice();
    const med = median(hero.series);
    hero.threshold = Math.round(med * 0.9);
    hero.renderThreshold = hero.threshold;
    heroTickRender();
    heroTick();
  }

  function heroTickRender() {
    const canvas = $("#heroChart");
    if (!canvas) return;
    drawChart(canvas, hero.render, hero.renderThreshold, {
      labels: false,
      padL: 2,
      padB: 2,
      padT: 6,
      zone: false,
      lineWidth: 1.7,
    });
  }

  /* ------------------------------------------------------------------ simulation */
  const SIM = {
    length: 46,
    series: [],
    render: [],
    threshold: null,
    renderThreshold: null,
    scenario: "active",
    probe: "delete",
    paused: false,
    time: 0,
    ticks: 0,
    events: 0,
    timer: null,
    lastState: null,
  };

  const SCENARIOS = {
    active: (t) => 780 - Math.min(t, 26) * 12 + (Math.random() - 0.5) * 90, /* trending down: mostly online */
    idle: (t) => 1020 + Math.min(t, 20) * 19 + (Math.random() - 0.5) * 150, /* trending up: mostly standby */
    handover: (t) => {
      const flip = Math.floor(t / 12) % 2;
      const base = flip ? 1520 : 780;
      const spike = t % 12 < 1.4 ? 380 : 0;
      return base + spike + (Math.random() - 0.5) * 110;
    },
    mixed: (t) => 1010 + 420 * Math.sin(t / 5.6) + (Math.random() - 0.5) * 120,
    offline: () => null,
  };

  function simValue(t) {
    if (SIM.scenario === "offline") return null;
    return clamp(Math.round(SCENARIOS[SIM.scenario](t)), 330, 1900);
  }

  function simThreshold() {
    const med = median(SIM.series);
    return med == null ? null : Math.round(med * 0.9);
  }

  function simSeed() {
    SIM.series = [];
    /* seed a short history that already trends, so the first frame is meaningful */
    const t0 = -25;
    for (let i = 0; i < 34; i++) {
      const t = t0 + i * 0.75;
      if (SIM.scenario === "offline") {
        SIM.series.push(clamp(Math.round(SCENARIOS.mixed(t)), 330, 1900));
      } else {
        SIM.series.push(simValue(t));
      }
    }
    SIM.render = SIM.series.slice();
    SIM.threshold = simThreshold();
    SIM.renderThreshold = SIM.threshold;
    SIM.time = 0;
    SIM.ticks = 0;
    SIM.events = 0;
    SIM.lastState = null;
  }

  function stateOf(value, threshold) {
    if (value == null) return "offline";
    if (threshold == null) return "standby";
    return value < threshold ? "online" : "standby";
  }

  function labelFor(state) {
    return state === "online" ? "Online" : state === "standby" ? "Standby" : "Offline";
  }

  function setSimState(state) {
    const pill = $("#simState");
    if (pill) {
      const current = pill.querySelector("span");
      pill.className = "state-pill is-hero " + state;
      if (current) current.textContent = labelFor(state);
    }
    const devices = $("#simDevices");
    if (devices) {
      const second = state === "online" ? (Math.random() < 0.18 ? "standby" : "online") : state === "offline" ? "offline" : Math.random() < 0.22 ? "online" : "standby";
      devices.innerHTML =
        '<div class="device-row"><span>Device 1</span><b class="' + state + '">' + labelFor(state) + "</b></div>" +
        '<div class="device-row"><span>Device 2</span><b class="' + second + '">' + labelFor(second) + "</b></div>";
    }
    const dot = $("#simLiveDot");
    if (dot) dot.classList.toggle("paused", SIM.paused || state === "offline");
  }

  function setMetric(id, value) {
    const el = $(id);
    if (!el) return;
    const text = value == null ? "—" : String(value);
    if (el.dataset.value === text) return;
    el.dataset.value = text;
    el.innerHTML = value == null ? "—" : value + '<span class="u">ms</span>';
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  function pushLog(value, threshold, state) {
    const list = $("#simLog");
    if (!list) return;
    SIM.events += 1;
    const time = new Date().toLocaleTimeString("en-GB", { hour12: false });
    const li = document.createElement("li");
    const ack = value == null ? "no ACK" : "ACK " + value + "ms";
    li.innerHTML =
      '<span class="t">' + time + "</span>" +
      '<span class="msg">' + SIM.probe + " → " + ack + "</span>" +
      '<span class="st ' + state + '">' + labelFor(state) + "</span>";
    list.prepend(li);
    while (list.children.length > 6) list.removeChild(list.lastChild);
    const count = $("#simEventCount");
    if (count) count.textContent = SIM.events + (SIM.events === 1 ? " event" : " events");
  }

  function simTick() {
    if (SIM.paused) return;
    SIM.time += 0.9;
    SIM.ticks += 1;

    const value = simValue(SIM.time);
    SIM.series.push(value);
    if (SIM.series.length > SIM.length) SIM.series.shift();

    SIM.threshold = simThreshold();
    const state = stateOf(value, SIM.threshold);

    setMetric("#simRtt", value);
    const nums = SIM.series.filter((v) => typeof v === "number");
    const last3 = nums.slice(-3);
    const avg = last3.length ? Math.round(last3.reduce((a, b) => a + b, 0) / last3.length) : null;
    setMetric("#simAvg", avg);
    setMetric("#simMedian", median(SIM.series) == null ? null : Math.round(median(SIM.series)));
    setMetric("#simThreshold", SIM.threshold);
    setSimState(state);
    pushLog(value, SIM.threshold, state);
    SIM.lastState = state;

    const ticks = $("#simTicks");
    if (ticks) ticks.textContent = String(SIM.ticks);
    const devCount = $("#simDeviceCount");
    if (devCount) devCount.textContent = "2";
  }

  function simReset(clearLog) {
    simSeed();
    SIM.paused = false;
    const toggle = $("#simToggle");
    if (toggle) {
      toggle.setAttribute("aria-label", "Pause simulation");
      const pause = $(".pause-ico", toggle);
      const play = $(".play-ico", toggle);
      if (pause) pause.hidden = false;
      if (play) play.hidden = true;
    }
    const dot = $("#simLiveDot");
    if (dot) dot.classList.remove("paused");
    const ticks = $("#simTicks");
    if (ticks) ticks.textContent = "0";
    const rtt = $("#simRtt");
    if (rtt) rtt.dataset.value = "";
    ["#simRtt", "#simAvg", "#simMedian", "#simThreshold"].forEach((id) => setMetric(id, null));
    if (clearLog !== false) {
      const list = $("#simLog");
      if (list) list.innerHTML = "";
      const count = $("#simEventCount");
      if (count) count.textContent = "0 events";
    }
    /* paint an initial classification without consuming a tick */
    const seedValue = SIM.series[SIM.series.length - 1];
    setMetric("#simRtt", seedValue);
    setMetric("#simMedian", median(SIM.series) == null ? null : Math.round(median(SIM.series)));
    setMetric("#simThreshold", SIM.threshold);
    setSimState(stateOf(seedValue, SIM.threshold));
    const med = SIM.series.filter((v) => typeof v === "number").slice(-3);
    setMetric("#simAvg", med.length ? Math.round(med.reduce((a, b) => a + b, 0) / med.length) : null);
  }

  function simStepRender() {
    const canvas = $("#simChart");
    if (!canvas) return;
    if (SIM.render.length !== SIM.series.length) {
      SIM.render = SIM.series.slice();
      SIM.renderThreshold = SIM.threshold;
    }
    const k = reduced ? 1 : 0.22;
    for (let i = 0; i < SIM.series.length; i++) {
      const target = SIM.series[i];
      const current = SIM.render[i];
      if (typeof target === "number" && typeof current === "number") {
        SIM.render[i] = lerp(current, target, k);
      } else {
        SIM.render[i] = target;
      }
    }
    SIM.renderThreshold = SIM.renderThreshold == null ? SIM.threshold : lerp(SIM.renderThreshold, SIM.threshold == null ? SIM.renderThreshold : SIM.threshold, k);
    drawChart(canvas, SIM.render, SIM.renderThreshold, { padL: 38, padB: 14, padT: 12, labels: true, lineWidth: 1.9 });
  }

  function startSim() {
    if (SIM.timer) return;
    SIM.timer = setInterval(() => {
      if (!pageVisible) return;
      simTick();
    }, 900);
  }

  function stopSim() {
    if (SIM.timer) {
      clearInterval(SIM.timer);
      SIM.timer = null;
    }
  }

  /* ------------------------------------------------------------------ master loop */
  let lastHero = 0;
  let lastFrame = 0;
  let rafId = null;

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (!pageVisible) return;
    const demoActive = currentRoute === "demo";

    if (demoActive) simStepRender();
    else if (now - lastFrame > 400) {
      /* keep hero alive cheaply when demo is hidden */
      lastFrame = now;
    }

    /* hero chart smooth follow */
    if (hero.render.length !== hero.series.length) hero.render = hero.series.slice();
    if (now - lastHero > 120) {
      lastHero = now;
      const k = reduced ? 1 : 0.16;
      for (let i = 0; i < hero.series.length; i++) {
        const target = hero.series[i];
        const current = hero.render[i];
        hero.render[i] = typeof target === "number" && typeof current === "number" ? lerp(current, target, k) : target;
      }
      if (hero.threshold != null) {
        hero.renderThreshold = hero.renderThreshold == null ? hero.threshold : lerp(hero.renderThreshold, hero.threshold, k);
      }
      heroTickRender();
    }
  }

  function syncAnimations() {
    if (currentRoute === "demo") {
      startSim();
      simStepRender();
    } else {
      stopSim();
    }
    if (currentRoute === "mechanism") startStepper();
    else stopStepper();
  }

  /* ------------------------------------------------------------------ stepper */
  const stepper = $("#stepper");
  const steps = $$(".step", stepper || document);
  const details = $$("[data-step-detail]");
  let stepIndex = 0;
  let stepTimer = null;
  let stepPaused = false;

  function setStep(index, opts) {
    if (!steps.length) return;
    stepIndex = (index + steps.length) % steps.length;
    steps.forEach((btn, i) => {
      const on = i === stepIndex;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.setAttribute("tabindex", on ? "0" : "-1");
    });
    details.forEach((d) => {
      d.hidden = Number(d.dataset.stepDetail) !== stepIndex;
    });
    if (opts && opts.auto) restartStepTimer();
  }

  function restartStepTimer() {
    if (stepTimer) clearInterval(stepTimer);
    stepTimer = setInterval(() => {
      if (currentRoute !== "mechanism" || stepPaused || !pageVisible) return;
      setStep(stepIndex + 1, { auto: true });
    }, 6500);
  }

  function startStepper() {
    if (!stepper) return;
    if (!stepTimer) restartStepTimer();
  }

  function stopStepper() {
    if (stepTimer) {
      clearInterval(stepTimer);
      stepTimer = null;
    }
  }

  if (stepper) {
    steps.forEach((btn, i) => {
      btn.addEventListener("click", () => setStep(i, { auto: true }));
      btn.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          event.preventDefault();
          setStep(i + 1, { auto: true });
          steps[stepIndex].focus();
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
          event.preventDefault();
          setStep(i - 1, { auto: true });
          steps[stepIndex].focus();
        }
      });
    });
    stepper.addEventListener("pointerenter", () => {
      stepPaused = true;
      stepper.classList.add("is-paused");
    });
    stepper.addEventListener("pointerleave", () => {
      stepPaused = false;
      stepper.classList.remove("is-paused");
    });
    stepper.addEventListener("focusin", () => {
      stepPaused = true;
      stepper.classList.add("is-paused");
    });
    stepper.addEventListener("focusout", () => {
      stepPaused = false;
      stepper.classList.remove("is-paused");
    });
    const prev = $("#stepPrev");
    const next = $("#stepNext");
    if (prev) prev.addEventListener("click", () => setStep(stepIndex - 1, { auto: true }));
    if (next) next.addEventListener("click", () => setStep(stepIndex + 1, { auto: true }));
  }

  /* ------------------------------------------------------------------ demo controls */
  const scenarioSelect = $("#simScenario");
  const probeSelect = $("#simProbe");
  const simToggle = $("#simToggle");
  const simResetBtn = $("#simReset");

  if (scenarioSelect) {
    scenarioSelect.addEventListener("change", () => {
      SIM.scenario = scenarioSelect.value;
      simReset(true);
      simStepRender();
    });
  }
  if (probeSelect) {
    probeSelect.addEventListener("change", () => {
      SIM.probe = probeSelect.value;
      const chip = $("#simProbeChip");
      if (chip) chip.textContent = "probe: " + SIM.probe;
    });
  }
  if (simToggle) {
    simToggle.addEventListener("click", () => {
      SIM.paused = !SIM.paused;
      simToggle.setAttribute("aria-label", SIM.paused ? "Resume simulation" : "Pause simulation");
      const pause = $(".pause-ico", simToggle);
      const play = $(".play-ico", simToggle);
      if (pause) pause.hidden = SIM.paused;
      if (play) play.hidden = !SIM.paused;
      const dot = $("#simLiveDot");
      if (dot) dot.classList.toggle("paused", SIM.paused);
      const session = $("#simSession");
      if (session) session.textContent = SIM.paused ? "Simulation paused" : "Simulated session";
    });
  }
  if (simResetBtn) {
    simResetBtn.addEventListener("click", () => {
      simReset(true);
      simStepRender();
      toast("Simulation reset");
    });
  }

  /* ------------------------------------------------------------------ tabs */
  $$(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.dataset.tab;
      $$(".tab").forEach((t) => {
        const on = t === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      $$("[data-tabpanel]").forEach((p) => {
        p.hidden = p.dataset.tabpanel !== key;
      });
    });
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const tabs = $$(".tab");
      const i = tabs.indexOf(tab);
      const next = tabs[(i + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
      next.focus();
      next.click();
    });
  });

  /* ------------------------------------------------------------------ copy */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(area);
      }
    });
  }

  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("is-visible"), 2200);
  }

  document.addEventListener("click", (event) => {
    const copyBtn = event.target.closest(".copy-btn");
    if (copyBtn) {
      const host = copyBtn.closest("pre");
      const code = host ? host.querySelector("code") : null;
      const text = code ? code.textContent : "";
      copyText(text).then(
        () => {
          copyBtn.classList.add("done");
          copyBtn.textContent = "Copied";
          toast("Copied to clipboard");
          setTimeout(() => {
            copyBtn.classList.remove("done");
            copyBtn.textContent = "Copy";
          }, 1800);
        },
        () => toast("Copy failed — select the text manually")
      );
      return;
    }

    const dataCopy = event.target.closest("[data-copy]");
    if (dataCopy) {
      const target = document.getElementById(dataCopy.dataset.copy);
      if (target) {
        copyText(target.textContent).then(
          () => {
            dataCopy.textContent = "Copied ✓";
            toast("BibTeX copied");
            setTimeout(() => {
              dataCopy.textContent = "Copy BibTeX";
            }, 1800);
          },
          () => toast("Copy failed — select the text manually")
        );
      }
      return;
    }

    const tabClose = event.target.closest("[data-palette-close]");
    if (tabClose) closePalette();
  });

  /* ------------------------------------------------------------------ more menu */
  const navMore = $("#navMore");
  const moreBtn = $("#moreBtn");
  const moreMenu = $("#moreMenu");

  function closeMore() {
    if (!moreMenu || !moreBtn || !navMore) return;
    moreMenu.hidden = true;
    moreBtn.setAttribute("aria-expanded", "false");
    navMore.classList.remove("is-open");
  }

  if (navMore && moreBtn && moreMenu) {
    moreBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = moreMenu.hidden;
      if (open) {
        moreMenu.hidden = false;
        moreBtn.setAttribute("aria-expanded", "true");
        navMore.classList.add("is-open");
      } else {
        closeMore();
      }
    });
    document.addEventListener("click", (event) => {
      if (!navMore.contains(event.target)) closeMore();
    });
    $$("a", moreMenu).forEach((a) => a.addEventListener("click", closeMore));
  }

  /* ------------------------------------------------------------------ docs */
  const docLinks = $$(".docs-nav a[data-scroll]");

  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-scroll]");
    if (!link) return;
    const id = link.dataset.scroll;
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    docLinks.forEach((l) => l.classList.toggle("is-current", l === link));
  });

  function initDocSpy() {
    if (!docLinks.length || !("IntersectionObserver" in window)) return;
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          docLinks.forEach((l) => l.classList.toggle("is-current", l.dataset.scroll === id));
        });
      },
      { rootMargin: "-22% 0px -62% 0px", threshold: 0 }
    );
    $$(".doc-block").forEach((block) => spy.observe(block));
    if (docLinks[0]) docLinks[0].classList.add("is-current");
  }

  /* ------------------------------------------------------------------ faq */
  const faqItems = $$(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  /* ------------------------------------------------------------------ spotlight + tilt */
  if (finePointer && !reduced) {
    $$("[data-spotlight]").forEach((el) => {
      el.addEventListener("pointermove", (event) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--mx", event.clientX - rect.left + "px");
        el.style.setProperty("--my", event.clientY - rect.top + "px");
      });
    });

    const panel = $("#heroPanel");
    if (panel) {
      const parent = panel.parentElement;
      parent.addEventListener("pointermove", (event) => {
        const rect = parent.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        panel.style.transform =
          "rotateY(" + (px * 7 - 3).toFixed(2) + "deg) rotateX(" + (-py * 5 + 2).toFixed(2) + "deg) translateZ(0)";
      });
      parent.addEventListener("pointerleave", () => {
        panel.style.transform = "";
      });
    }
  }

  /* ------------------------------------------------------------------ nav / menu / misc */
  const nav = $("#nav");
  function onScroll() {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const menuBtn = $("#menuBtn");
  const mobileMenu = $("#mobileMenu");

  function closeMenu() {
    if (!mobileMenu || !menuBtn) return;
    mobileMenu.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
    document.body.classList.remove("is-locked");
  }

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
      const open = mobileMenu.hidden;
      mobileMenu.hidden = !open;
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.classList.toggle("is-locked", open && window.innerWidth < 1081);
    });
    $$("a", mobileMenu).forEach((a) => a.addEventListener("click", closeMenu));
    window.addEventListener("resize", () => {
      if (window.innerWidth > 1080) closeMenu();
    });
  }

  const toTop = $("#toTop");
  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
  }

  function tickClock() {
    const now = new Date();
    const time = now.toLocaleTimeString("en-GB", { hour12: false });
    const clock = $("#clock");
    if (clock) clock.textContent = time;
    const simClock = $("#simClock");
    if (simClock) simClock.textContent = time;
    const year = $("#year");
    if (year) year.textContent = String(now.getFullYear());
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ------------------------------------------------------------------ palette */
  const palette = $("#palette");
  const paletteInput = $("#paletteInput");
  const paletteList = $("#paletteList");
  const paletteBtn = $("#paletteBtn");

  const PALETTE_ITEMS = Object.keys(ROUTES).map((key) => ({
    key: key,
    label: ROUTES[key].label,
    desc: ROUTES[key].desc,
    icon: ROUTES[key].icon,
    route: key,
  })).concat([
    {
      key: "github",
      label: "GitHub repository",
      desc: "Source, issues, license",
      icon: "↗",
      href: "https://github.com/opendipius849-lab/device-activity-tracker",
    },
  ]);

  let paletteIndex = 0;
  let paletteFiltered = PALETTE_ITEMS.slice();

  function renderPalette(query) {
    const q = (query || "").trim().toLowerCase();
    paletteFiltered = PALETTE_ITEMS.filter(
      (item) => !q || item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)
    );
    paletteIndex = 0;
    paletteList.innerHTML = "";
    if (!paletteFiltered.length) {
      const empty = document.createElement("li");
      empty.className = "palette-empty";
      empty.textContent = 'No match for "' + query + '"';
      paletteList.appendChild(empty);
      return;
    }
    paletteFiltered.forEach((item, i) => {
      const li = document.createElement("li");
      li.className = "palette-item" + (i === 0 ? " is-active" : "");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", i === 0 ? "true" : "false");
      li.dataset.index = String(i);
      li.innerHTML =
        '<span class="pi-icon">' + item.icon + "</span>" +
        '<span class="pi-text"><strong>' + item.label + "</strong><span>" + item.desc + "</span></span>" +
        '<span class="pi-arrow">↵</span>';
      li.addEventListener("click", () => activatePaletteItem(item));
      li.addEventListener("pointermove", () => setPaletteIndex(i));
      paletteList.appendChild(li);
    });
  }

  function setPaletteIndex(i) {
    paletteIndex = i;
    $$(".palette-item", paletteList).forEach((el, idx) => {
      const on = idx === i;
      el.classList.toggle("is-active", on);
      el.setAttribute("aria-selected", on ? "true" : "false");
    });
    const active = $$(".palette-item", paletteList)[i];
    if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
  }

  function activatePaletteItem(item) {
    closePalette();
    if (item.href) {
      window.open(item.href, "_blank", "noopener,noreferrer");
      return;
    }
    if (location.hash === "#/" + item.route) {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      showRoute(item.route);
    } else {
      location.hash = "#/" + item.route;
    }
  }

  function openPalette() {
    if (!palette) return;
    palette.hidden = false;
    document.body.classList.add("is-locked");
    paletteInput.value = "";
    renderPalette("");
    paletteInput.focus();
  }

  function closePalette() {
    if (!palette) return;
    palette.hidden = true;
    if (!mobileMenu || mobileMenu.hidden) document.body.classList.remove("is-locked");
  }

  if (paletteBtn) paletteBtn.addEventListener("click", openPalette);

  if (paletteInput) {
    paletteInput.addEventListener("input", () => renderPalette(paletteInput.value));
    paletteInput.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (paletteFiltered.length) setPaletteIndex((paletteIndex + 1) % paletteFiltered.length);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (paletteFiltered.length) setPaletteIndex((paletteIndex - 1 + paletteFiltered.length) % paletteFiltered.length);
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (paletteFiltered[paletteIndex]) activatePaletteItem(paletteFiltered[paletteIndex]);
      } else if (event.key === "Escape") {
        closePalette();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    const tag = (event.target && event.target.tagName ? event.target.tagName : "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select" || event.target.isContentEditable;

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      palette && palette.hidden ? openPalette() : closePalette();
      return;
    }
    if (event.key === "/" && !typing && palette && palette.hidden) {
      event.preventDefault();
      openPalette();
      return;
    }
    if (event.key === "Escape") {
      if (palette && !palette.hidden) closePalette();
      else if (mobileMenu && !mobileMenu.hidden) closeMenu();
      closeMore();
    }
    if (event.key === "ArrowDown" && !typing && palette && !palette.hidden) {
      event.preventDefault();
    }
  });

  /* ------------------------------------------------------------------ background canvas */
  function initBackground() {
    const canvas = $("#bg");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes = [];
    let pulses = [];
    const pointer = { x: -999, y: -999, active: false };

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = clamp(Math.round((width * height) / 26000), 26, 78);
      nodes = [];
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: Math.random() * 1.4 + 0.6,
          tone: Math.random(),
        });
      }
    }

    const toneColor = (tone, alpha) => {
      if (tone > 0.78) return "rgba(139,123,255," + alpha + ")";
      if (tone > 0.5) return "rgba(53,224,200," + alpha + ")";
      return "rgba(255,255,255," + alpha + ")";
    };

    function spawnPulse() {
      if (nodes.length < 2) return;
      const a = Math.floor(Math.random() * nodes.length);
      let b = Math.floor(Math.random() * nodes.length);
      if (b === a) b = (a + 1) % nodes.length;
      pulses.push({ a: a, b: b, t: 0, speed: 0.0035 + Math.random() * 0.004 });
    }

    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (!pageVisible) return;
      const dt = Math.min(40, now - last);
      last = now;

      ctx.clearRect(0, 0, width, height);

      /* links */
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 23000) {
            const alpha = (1 - dist2 / 23000) * 0.16;
            ctx.strokeStyle = "rgba(160,152,220," + alpha.toFixed(3) + ")";
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }
      }

      /* pointer feel */
      nodes.forEach((n) => {
        if (!reduced) {
          n.x += n.vx * (dt / 16);
          n.y += n.vy * (dt / 16);
        }
        if (pointer.active) {
          const dx = pointer.x - n.x;
          const dy = pointer.y - n.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 190 && d > 0.001) {
            const force = (1 - d / 190) * 0.5;
            n.x -= (dx / d) * force;
            n.y -= (dy / d) * force;
            ctx.strokeStyle = "rgba(53,224,200," + ((1 - d / 190) * 0.18).toFixed(3) + ")";
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
        if (n.x < -20) n.x = width + 20;
        if (n.x > width + 20) n.x = -20;
        if (n.y < -20) n.y = height + 20;
        if (n.y > height + 20) n.y = -20;

        ctx.beginPath();
        ctx.fillStyle = toneColor(n.tone, n.tone > 0.78 ? 0.55 : 0.34);
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      });

      /* pulses */
      if (!reduced && pulses.length < 7 && Math.random() < 0.02) spawnPulse();
      pulses = pulses.filter((p) => {
        p.t += p.speed * (dt / 16) * 1.4;
        if (p.t >= 1) return false;
        const a = nodes[p.a];
        const b = nodes[p.b];
        if (!a || !b) return false;
        const x = lerp(a.x, b.x, p.t);
        const y = lerp(a.y, b.y, p.t);
        ctx.beginPath();
        ctx.fillStyle = "rgba(53,224,200,0.85)";
        ctx.shadowColor = "rgba(53,224,200,0.8)";
        ctx.shadowBlur = 9;
        ctx.arc(x, y, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        return true;
      });
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    });
    window.addEventListener("pointerleave", () => {
      pointer.active = false;
    });

    resize();
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ boot */
  function boot() {
    initRevealObserver();
    initDocSpy();
    initBackground();
    heroInit();
    simReset(true);
    if ($("#simChart")) simStepRender();

    const initial = parseRoute();
    views.forEach((v) => {
      v.hidden = v.dataset.view !== initial;
    });
    currentRoute = initial;
    setActiveNav(initial);
    document.title = ROUTES[initial].title;
    refreshReveals();
    runCounters(document.querySelector('.view[data-view="' + initial + '"]'));
    syncAnimations();
    onScroll();
    jitterChartsOnResize();

    requestAnimationFrame(loop);
    setInterval(() => {
      if (pageVisible) heroTick();
    }, 1800);
  }

  /* clicking the section you are already on should still feel like navigation */
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-route]");
    if (!link) return;
    if (link.dataset.route !== currentRoute) return;
    event.preventDefault();
    closeMenu();
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });

  function jitterChartsOnResize() {
    let timeout = null;
    window.addEventListener("resize", () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (currentRoute === "demo") simStepRender();
        heroTickRender();
        refreshReveals();
      }, 140);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
