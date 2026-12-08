/* SF Bay Tix: hide played games without waiting for the weekly rebuild (Dec 8, 2026).
   Every listing row carries data-hide-after (start + 30 min; TBD-time games: end of that Pacific day). The home hero carries the
   next few candidates as JSON (#hero-candidates); the first one not yet expired is shown, and the page theme (html[data-team])
   follows that same game. Counts on the teams/venues index pages use the same rule. Without JS nothing is hidden.
   Test only: ?now=2026-12-08T19:45:00-08:00 fakes the clock (needs an explicit offset). */
(function () {
  "use strict";
  var MIN = 60000;
  var override = null;
  var startedAt = Date.now();
  try {
    var q = new URLSearchParams(location.search).get("now");
    if (q && /(Z|[+-]\d\d:?\d\d)$/.test(q)) {
      var t = Date.parse(q);
      if (!isNaN(t)) override = t;
    }
  } catch (e) {}
  function now() { return override === null ? Date.now() : override + (Date.now() - startedAt); }
  function expired(el, t) {
    var s = el.getAttribute("data-hide-after");
    if (!s) return false;
    var h = Date.parse(s);
    return !isNaN(h) && t > h;
  }

  function hideRows(t) {
    var rows = document.querySelectorAll("[data-hide-after]");
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.hasAttribute("data-upcoming-count")) continue;
      if (expired(r, t)) r.setAttribute("data-auto-hidden", ""); else r.removeAttribute("data-auto-hidden");
    }
  }

  // Lists (ul.schedule) that end up empty show their empty message.
  function emptyStates() {
    var lists = document.querySelectorAll("ul.schedule");
    for (var i = 0; i < lists.length; i++) {
      var ul = lists[i];
      var any = false, items = ul.querySelectorAll("[data-schedule-item]");
      for (var j = 0; j < items.length; j++) if (!items[j].hasAttribute("data-auto-hidden")) { any = true; break; }
      var msg = ul.nextElementSibling;
      if (msg && msg.hasAttribute("data-list-empty")) msg.hidden = any;
      if (items.length) ul.hidden = !any;
    }
  }

  // The team filter's own "no home games" message: show it when every game of the selected team has been played.
  function fixFilterMessages() {
    var root = document.querySelector("[data-team-filter]");
    if (!root) return;
    var chosen = root.querySelector('[aria-checked="true"]');
    var id = chosen ? chosen.getAttribute("data-filter") : "all";
    var items = document.querySelectorAll("[data-schedule-item]"), visible = 0;
    for (var i = 0; i < items.length; i++) {
      var li = items[i];
      if (!li.hasAttribute("data-auto-hidden") && (id === "all" || li.getAttribute("data-team") === id)) visible++;
    }
    var empty = document.querySelector("[data-filter-empty]");
    if (empty && visible === 0) {
      empty.hidden = false;
      var slot = empty.querySelector("[data-empty-name]");
      var name = chosen ? (chosen.getAttribute("data-name") || "").trim() : "";
      if (slot) slot.textContent = id === "all" ? "any team" : (name || "this team");
    }
  }

  function counts(t) {
    var els = document.querySelectorAll("[data-upcoming-count]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i], list = (el.getAttribute("data-hide-after") || "").split(",").filter(Boolean), n = 0;
      for (var j = 0; j < list.length; j++) { var h = Date.parse(list[j]); if (isNaN(h) || t <= h) n++; }
      var one = el.getAttribute("data-count-one") || "upcoming event", many = el.getAttribute("data-count-many") || "upcoming events";
      var none = el.getAttribute("data-count-none");
      el.textContent = n ? n + " " + (n === 1 ? one : many) : (none || "0 " + many);
    }
  }

  // Home hero: show the first candidate that has not expired.
  function hero(t) {
    var sec = document.querySelector("[data-hero]"), tag = document.getElementById("hero-candidates");
    if (!sec || !tag) return null;
    var cands;
    try { cands = JSON.parse(tag.textContent); } catch (e) { return null; }
    var pick = null;
    for (var i = 0; i < cands.length; i++) {
      var h = Date.parse(cands[i].hide_after);
      if (isNaN(h) || t <= h) { pick = cands[i]; break; }
    }
    if (!pick) {   // nothing left in the window
      if (!sec.hasAttribute("data-hero-empty")) {
        sec.setAttribute("data-hero-empty", "");
        sec.className = "hero";
        sec.querySelector("[data-hero-title]").textContent = "No upcoming games right now";
        sec.querySelector("[data-hero-meta]").textContent = "Check back soon for the next home game around the Bay.";
        sec.querySelector(".hero-actions").hidden = true;
      }
      return "";
    }
    if (sec.getAttribute("data-hero-key") !== pick.key) {
      sec.setAttribute("data-hero-key", pick.key);
      sec.className = "hero team-" + pick.team;
      sec.querySelector("[data-hero-title]").textContent = pick.title;
      sec.querySelector("[data-hero-meta]").textContent = pick.meta;
      sec.querySelector("[data-hero-guide]").setAttribute("href", pick.guide);
      var tk = sec.querySelector("[data-hero-tickets]");
      tk.setAttribute("href", pick.tickets);
    }
    return pick.team;
  }

  function apply() {
    var t = now();
    var team = hero(t);
    hideRows(t);
    emptyStates();
    counts(t);
    var S = window.SFBT;
    if (team !== null && S && !S.page) document.documentElement.setAttribute("data-team", team || "base");
    if (window.SFBT_FILTER_REFRESH) window.SFBT_FILTER_REFRESH();
    fixFilterMessages();
  }

  apply();
  setInterval(apply, MIN);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) apply(); });
})();
