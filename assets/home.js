/* SF Bay Tix home page extras (redesign draft, Dec 9, 2026): hero countdown + day label, "Tonight/Tomorrow" pills on the Coming up cards,
   and the collapsed schedule ("Show all N games"). Uses the same clock as upcoming.js (window.SFBT_NOW, honours ?now= for tests).
   Without JS: the countdown stays hidden and every schedule row is listed. */
(function () {
  "use strict";
  var hero = document.querySelector("[data-hero]");
  if (!hero) return;
  var nowFn = window.SFBT_NOW || Date.now;
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (reduce) hero.classList.add("no-seconds");

  var fmt;
  try {
    fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23", weekday: "long" });
  } catch (e) { fmt = null; }
  function pt(ms) {
    if (!fmt) { var d = new Date(ms); return { day: Math.floor(ms / 864e5), hour: d.getHours(), wd: "" }; }
    var o = {}, parts = fmt.formatToParts(new Date(ms));
    for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
    return { day: Date.UTC(+o.year, +o.month - 1, +o.day) / 864e5, hour: +o.hour % 24, wd: o.weekday };
  }
  // "Tonight", "Today", "Tomorrow", a weekday within the next week, else "".
  function dayWord(startMs, nowMs, tbd) {
    var a = pt(startMs), b = pt(nowMs), diff = Math.round(a.day - b.day);
    if (diff === 0) return a.hour >= 17 && !tbd ? "Tonight" : "Today";
    if (diff === 1) return "Tomorrow";
    if (diff > 1 && diff < 7) return a.wd;
    return "";
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  var els = {
    label: hero.querySelector("[data-hero-label]"),
    dot: hero.querySelector(".live-dot"),
    cd: hero.querySelector("[data-hero-countdown]"),
    note: hero.querySelector("[data-hero-note]"),
    d: hero.querySelector('[data-cd="d"]'), h: hero.querySelector('[data-cd="h"]'),
    m: hero.querySelector('[data-cd="m"]'), s: hero.querySelector('[data-cd="s"]')
  };

  function renderHero() {
    if (hero.hasAttribute("data-hero-empty")) return;
    var t = nowFn(), start = Date.parse(hero.getAttribute("data-hero-start") || "");
    var tbd = hero.hasAttribute("data-hero-tbd");
    var over = Date.parse(hero.getAttribute("data-hero-over") || "");
    var fallback = hero.getAttribute("data-hero-default") || "Next up around the Bay";
    if (!isNaN(over) && t >= over) {
      hero.setAttribute("data-hero-state", "over");
      els.label.textContent = "Played";
      els.note.textContent = "This game has been played. See the team page for what\u2019s next.";
      els.cd.hidden = true; els.note.hidden = false;
      return;
    }
    if (isNaN(start)) { els.cd.hidden = true; els.note.hidden = true; return; }
    var word = dayWord(start, t, tbd), state;
    if (tbd) state = "tbd"; else if (t >= start) state = "live"; else state = "soon";
    hero.setAttribute("data-hero-state", state);
    if (state === "soon") {
      els.label.textContent = word ? word : fallback;
      var left = Math.max(0, Math.floor((start - t) / 1000));
      els.d.textContent = pad(Math.floor(left / 86400));
      els.h.textContent = pad(Math.floor(left % 86400 / 3600));
      els.m.textContent = pad(Math.floor(left % 3600 / 60));
      els.s.textContent = pad(left % 60);
      els.cd.hidden = false; els.note.hidden = true;
    } else if (state === "live") {
      var mins = Math.floor((t - start) / 60000);
      els.label.textContent = "Underway";
      els.note.textContent = mins < 1 ? "Just started." : "Started " + mins + " min ago.";
      els.cd.hidden = true; els.note.hidden = false;
    } else {
      els.label.textContent = word ? word : fallback;
      els.note.textContent = "Start time to be announced. Check the team\u2019s site before you go.";
      els.cd.hidden = true; els.note.hidden = false;
    }
  }

  function dayPills() {
    var cards = document.querySelectorAll(".game-card[data-start]"), t = nowFn();
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], slot = c.querySelector("[data-day-label]");
      if (!slot) continue;
      var w = dayWord(Date.parse(c.getAttribute("data-start")), t, c.hasAttribute("data-tbd"));
      if (w) { slot.textContent = w; c.setAttribute("data-soon", ""); } else { c.removeAttribute("data-soon"); }
    }
  }

  // Schedule: the first OPEN rows are listed, the rest sit behind "Show all". Picking a team shows all of that team's games.
  var OPEN = 24;
  var sched = document.querySelector("[data-sched]");
  var more = sched && sched.querySelector("[data-sched-more]");
  var toggle = sched && sched.querySelector("[data-sched-toggle]");
  var filterRoot = document.querySelector("[data-team-filter]");
  var expanded = false;
  function filtered() {
    var c = filterRoot && filterRoot.querySelector('[aria-checked="true"]');
    return !!c && c.getAttribute("data-filter") !== "all";
  }
  function schedule() {
    if (!sched) return;
    var items = sched.querySelectorAll("[data-schedule-item]"), n = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].hasAttribute("data-auto-hidden")) continue;
      n++;
      if (n > OPEN) items[i].setAttribute("data-late", ""); else items[i].removeAttribute("data-late");
    }
    var f = filtered();
    if (f) sched.setAttribute("data-filtered", ""); else sched.removeAttribute("data-filtered");
    if (expanded) sched.removeAttribute("data-collapsed"); else sched.setAttribute("data-collapsed", "");
    var needs = n > OPEN && !f;
    more.hidden = !needs;
    toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
    toggle.textContent = expanded ? "Show fewer games" : "Show all " + n + " games";
  }
  if (sched && more && toggle) {
    toggle.addEventListener("click", function () {
      expanded = !expanded;
      schedule();
      if (!expanded) { var h = document.getElementById("schedule"); if (h) h.scrollIntoView({ block: "start" }); }
    });
    if (filterRoot) {
      var later = function () { setTimeout(schedule, 0); };
      filterRoot.addEventListener("click", later);
      filterRoot.addEventListener("keydown", later);
    }
  }

  function all() { renderHero(); dayPills(); schedule(); }
  document.addEventListener("sfbt:tick", all);
  all();
  var timer = null;
  function loop() {
    clearInterval(timer);
    timer = setInterval(function () { if (!document.hidden) renderHero(); }, reduce ? 30000 : 1000);
  }
  loop();
  document.addEventListener("visibilitychange", function () { if (!document.hidden) renderHero(); });
})();
