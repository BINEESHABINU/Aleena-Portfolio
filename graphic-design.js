(function () {
  /* EDIT HERE: one line per design. name = not shown on the page, only for Google and screen readers. bg = dark background colour for that design. */
  var DESIGNS = [
    { img: "assets/img/design/pearl-gray.webp", name: "Primzee - Pearl Gray", bg: "#14161a" },
    { img: "assets/img/design/all-eyes.webp", name: "Primzee - All eyes on Primzee", bg: "#242a18" },
    { img: "assets/img/design/your-shade.webp", name: "Primzee - Your shade, your rules", bg: "#1d1220" },
    { img: "assets/img/design/colour-family.webp", name: "Primzee - Find your colour family", bg: "#0c0b0a" },
    { img: "assets/img/design/see-clearly.webp", name: "Primzee - See it clearly", bg: "#13160c" },
    { img: "assets/img/design/vivid-focus.webp", name: "Primzee - Vivid focus", bg: "#101010" },
    { img: "assets/img/design/golden-honey.webp", name: "Primzee - Golden Honey", bg: "#1b2408" },
    { img: "assets/img/design/graph1.webp", name: "Campaign design 1", bg: "#101010" },
    { img: "assets/img/design/graph2.webp", name: "Campaign design 2", bg: "#101010" },
    { img: "assets/img/design/graph4.webp", name: "Campaign design 4", bg: "#101010" },
    { img: "assets/img/design/graph5.webp", name: "Campaign design 5", bg: "#101010" }
  ];

  var root = document.getElementById("graphic-design"), stage = root.querySelector(".gd-stage"),
      view = root.querySelector(".gd-view"), n = DESIGNS.length,
      calm = matchMedia("(prefers-reduced-motion: reduce)"),
      pos = 0, target = 0, active = -1, raf = 0, drag = null, moved = false, blanks = ["#2d3a14", "#262020", "#445a19"];

  var cards = DESIGNS.map(function (d, i) {
    var c = document.createElement("button");
    c.type = "button"; c.className = "gd-card"; c.tabIndex = -1;
    c.setAttribute("aria-label", d.name);
    if (d.img) {
      var m = new Image(); m.src = d.img; m.alt = d.name; m.draggable = false; c.appendChild(m);
    } else {
      var e = document.createElement("div"); e.className = "gd-empty"; e.textContent = d.name;
      e.style.background = blanks[i % 3]; c.appendChild(e);
    }
    c.addEventListener("click", function () {
      if (moved) return;
      var o = offset(i, target);
      if (Math.abs(o) > 0.4) go(o); else if (d.img) { view.querySelector("img").src = d.img; view.querySelector("img").alt = d.name; view.showModal(); if (window.lenis) window.lenis.stop(); }
    });
    stage.appendChild(c); return c;
  });

  function offset(i, p) { var o = (i - p) % n; if (o > n / 2) o -= n; if (o < -n / 2) o += n; return o; }

  function draw() {
    cards.forEach(function (c, i) {
      var o = offset(i, pos), a = Math.abs(o), s = o < 0 ? -1 : 1, k = Math.min(a, 1);
      var x = s * (k * 92 + Math.max(0, a - 1) * 66);
      c.style.transform = "translate(-50%,-50%) translateX(" + x + "%) scale(" + (1 - 0.24 * k) + ") rotateY(" + (-s * 36 * k) + "deg)";
      c.style.filter = "brightness(" + Math.max(0.35, 1 - 0.2 * a) + ")";
      c.style.zIndex = 100 - Math.round(a * 10);
      c.style.opacity = a > 3.6 ? 0 : a > 2.8 ? (3.6 - a) / 0.8 : 1;
      c.style.pointerEvents = a > 3 ? "none" : "auto";
      c.classList.toggle("is-on", a < 0.5);
    });
    var now = ((Math.round(pos) % n) + n) % n;
    if (now !== active) {
      active = now;
      root.style.setProperty("--bg", DESIGNS[now].bg);
    }
  }
  function tick() {
    pos += (target - pos) * (drag ? 0.35 : 0.13);
    if (Math.abs(target - pos) < 0.001) { pos = target; raf = 0; draw(); return; }
    draw(); raf = requestAnimationFrame(tick);
  }
  function run() { if (calm.matches) { pos = target; draw(); } else if (!raf) raf = requestAnimationFrame(tick); }
  function go(step) { target = Math.round(target + step); run(); }

  root.querySelectorAll(".gd-btn").forEach(function (b) { b.addEventListener("click", function () { go(+b.dataset.step); }); });
  stage.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
  });
  stage.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    moved = false; drag = { x: e.clientX, from: target, id: e.pointerId, t: e.timeStamp };
  });
  addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) { moved = true; stage.classList.add("is-drag"); }
    if (moved) { target = drag.from - dx / (cards[0].offsetWidth * 0.85); run(); }
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, quick = e.timeStamp - drag.t < 300 && Math.abs(dx) > 30, from = drag.from;
    drag = null; stage.classList.remove("is-drag");
    if (moved) { target = Math.round(target); if (quick && target === from) target = from - Math.sign(dx); run(); }
  }
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  root.querySelector(".gd-close").addEventListener("click", function () { view.close(); });
  view.addEventListener("click", function (e) { if (e.target === view) view.close(); });
  view.addEventListener("close", function () { if (window.lenis) window.lenis.start(); });
  draw();
})();
