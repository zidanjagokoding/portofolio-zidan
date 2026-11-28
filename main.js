(() => {
const { animate, stagger, inView, hover, scroll } = Motion;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const page = document.body.dataset.page;
document.documentElement.classList.add("js");

// shared nav + footer
const pages = [["index", "Home"], ["work", "Work"], ["about", "About"], ["contact", "Contact"]];
document.body.insertAdjacentHTML("afterbegin", `<header class="nav"><a class="logo" href="index.html">zidan<span style="color:var(--coral)">.</span></a><nav aria-label="Main"><ul>${pages.map(([p, t]) => `<li><a href="${p}.html" ${p === page ? 'aria-current="page"' : ""}>${t}</a></li>`).join("")}</ul></nav></header>`);
document.body.insertAdjacentHTML("beforeend", `<footer class="foot"><span>© 2026 Zidan</span><span>Malang, East Java</span></footer>`);

// split headlines into letters
$$("[data-split]").forEach(el => {
  const t = el.textContent.trim(); el.setAttribute("aria-label", t);
  el.innerHTML = t.split(" ").map(w => `<span class="ln" aria-hidden="true">${[...w].map(c => `<span class="ch">${c}</span>`).join("")}</span>`).join(" ");
});

if (calm) { $$(".rv").forEach(e => (e.style.opacity = 1)); }
else {
  Promise.resolve(animate($$(".ch"), { y: ["110%", "0%"], rotate: [10, 0] }, { delay: stagger(0.04, { startDelay: 0.15 }), duration: 1, ease: [0.16, 1, 0.3, 1] })).then(() => $$(".ln").forEach(l => (l.style.overflow = "visible")));
  hover($$(".ch"), el => { const sp = { type: "spring", stiffness: 300, damping: 20 }; el.parentElement.style.overflow = "visible"; animate(el, { y: -14 }, sp); return () => animate(el, { y: 0 }, sp); });
  inView(".rv", el => { animate(el, { opacity: [0, 1], y: [40, 0] }, { duration: 0.9, ease: [0.16, 1, 0.3, 1] }); }, { amount: 0.2 });

  // buttons: just grow on hover, shrink back on leave
  hover($$(".mag"), el => { const sp = { type: "spring", stiffness: 400, damping: 20 }; animate(el, { scale: 1.1 }, sp); return () => animate(el, { scale: 1 }, sp); });
  $$(".tilt").forEach(el => {
    el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5; animate(el, { rotateY: px * 10, rotateX: -py * 10, scale: 1.02 }, { duration: 0.25 }); });
    el.addEventListener("pointerleave", () => animate(el, { rotateX: 0, rotateY: 0, scale: 1 }, { type: "spring", stiffness: 200, damping: 14 }));
  });
  $$(".sticker").forEach((el, i) => animate(el, { y: [-10, 10] }, { duration: 2.6 + i * 0.7, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }));
  if ($(".marq div")) animate(".marq div", { x: ["0%", "-50%"] }, { duration: 30, repeat: Infinity, ease: "linear" });
  const hero = $(".hero");
  if (hero) {
    scroll(animate(".hero-par", { y: [0, 50] }), { target: hero, offset: ["start start", "end start"] });
    hero.addEventListener("pointermove", e => animate(".hero-bg img", { x: (e.clientX / innerWidth - 0.5) * -24, y: (e.clientY / innerHeight - 0.5) * -14 }, { type: "spring", stiffness: 70, damping: 20 }));
  }
}

// floating, draggable, colliding letters (Matter.js)
const fl = $$(".fl");
if (fl.length) {
  const hero = $(".hero");
  const start = [[.07,.40],[.17,.58],[.28,.34],[.74,.50],[.86,.36]]; // keeps the middle (face) clear at start
  document.fonts.ready.then(() => {
    let W = hero.clientWidth, H = hero.clientHeight;
    const sz = fl.map(el => [el.offsetWidth, el.offsetHeight]);
    const put = (el, i, x, y, a = 0) => { el.style.transform = `translate(${x - sz[i][0] / 2}px,${y - sz[i][1] / 2}px) rotate(${a}rad)`; };
    if (calm || !window.Matter) { fl.forEach((el, i) => { put(el, i, start[i][0] * W, start[i][1] * H); el.style.opacity = 1; el.style.cursor = "default"; }); return; }
    const { Engine, Bodies, Body, World, Constraint } = Matter;
    const engine = Engine.create({ gravity: { x: 0, y: 0 } });
    const bodies = fl.map((el, i) => {
      const b = Bodies.rectangle(start[i][0] * W, start[i][1] * H, sz[i][0] * .9, sz[i][1] * .75, { restitution: .85, frictionAir: .015, friction: .05, density: .002, chamfer: { radius: 10 } });
      Body.setAngle(b, (Math.random() - .5) * .5); Body.setVelocity(b, { x: (Math.random() - .5) * 2, y: (Math.random() - .5) * 2 }); return b;
    });
    World.add(engine.world, bodies);
    let walls = [];
    const build = () => { World.remove(engine.world, walls); const t = 300, o = { isStatic: true };
      walls = [Bodies.rectangle(W / 2, -t / 2, W * 3, t, o), Bodies.rectangle(W / 2, H + t / 2, W * 3, t, o), Bodies.rectangle(-t / 2, H / 2, t, H * 3, o), Bodies.rectangle(W + t / 2, H / 2, t, H * 3, o)];
      World.add(engine.world, walls); };
    build();
    addEventListener("resize", () => { W = hero.clientWidth; H = hero.clientHeight; build(); bodies.forEach(b => Body.setPosition(b, { x: Math.min(Math.max(b.position.x, 40), W - 40), y: Math.min(Math.max(b.position.y, 40), H - 40) })); });
    animate(fl, { opacity: [0, 1] }, { delay: stagger(0.08, { startDelay: 0.3 }), duration: 0.6 });

    // dragging (pointer events on the letters only, so the page still scrolls on touch)
    let drag = null;
    fl.forEach((el, i) => {
      el.addEventListener("pointerdown", e => {
        el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing";
        const r = hero.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, b = bodies[i];
        const dx = px - b.position.x, dy = py - b.position.y, cs = Math.cos(b.angle), sn = Math.sin(b.angle);
        const c = Constraint.create({ pointA: { x: px, y: py }, bodyB: b, pointB: { x: dx * cs + dy * sn, y: -dx * sn + dy * cs }, stiffness: .12, damping: .12, length: 0 });
        World.add(engine.world, c); drag = { c, id: e.pointerId };
      });
      el.addEventListener("pointermove", e => { if (!drag || drag.id !== e.pointerId) return; const r = hero.getBoundingClientRect(); drag.c.pointA.x = e.clientX - r.left; drag.c.pointA.y = e.clientY - r.top; });
      const end = e => { if (!drag || drag.id !== e.pointerId) return; World.remove(engine.world, drag.c); drag = null; el.style.cursor = "grab"; };
      el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    });

    // loop: gentle drifting + physics step (paused when the hero is off-screen)
    let visible = true, last = performance.now();
    new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(hero);
    const tick = t => {
      requestAnimationFrame(tick);
      if (!visible) { last = t; return; }
      const dt = Math.min(t - last, 32) || 16; last = t;
      bodies.forEach((b, i) => {
        Body.applyForce(b, b.position, { x: Math.sin(t / 1300 + i * 1.9) * b.mass * 3e-5, y: Math.cos(t / 1700 + i * 2.6) * b.mass * 3e-5 });
        const s = Math.hypot(b.velocity.x, b.velocity.y); if (s > 18) Body.setVelocity(b, { x: b.velocity.x * 18 / s, y: b.velocity.y * 18 / s });
      });
      Engine.update(engine, dt);
      bodies.forEach((b, i) => put(fl[i], i, b.position.x, b.position.y, b.angle));
    };
    requestAnimationFrame(tick);
  });
}

// copy email
$("#copy")?.addEventListener("click", async e => {
  try { await navigator.clipboard.writeText($(".mail").textContent); e.target.textContent = "Copied!"; } catch { e.target.textContent = "Select it manually"; }
  setTimeout(() => (e.target.textContent = "Copy email"), 2000);
});

})();
