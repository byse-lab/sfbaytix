/* SF Bay Tix color mode.
   sfbaytix-theme: "light" | "dark"  (default light; set before first paint by the inline boot script)
   Team palettes are automatic (this page's team, or the next-up team on other pages). Users cannot pick a team theme.
   The inline boot script in <head> defines window.SFBT and sets data-theme / data-team before CSS paints. */
(function () {
  var S = window.SFBT || {};
  var KEY = "sfbaytix-theme";
  var D = document.documentElement;

  function mode() { return D.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  function labelFor(m) { return m === "dark" ? "Switch to light color theme" : "Switch to dark color theme"; }
  function setMode(m) {
    D.setAttribute("data-theme", m);
    try { localStorage.setItem(KEY, m); } catch (e) {}
    syncToggle();
  }
  function syncToggle() {
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-label", labelFor(mode()));
    });
  }

  function bind() {
    syncToggle();
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      if (btn.getAttribute("data-bound") === "1") return;
      btn.setAttribute("data-bound", "1");
      btn.addEventListener("click", function () { setMode(mode() === "dark" ? "light" : "dark"); });
    });
  }

  // Keep "next up" right if the tab stays open past a game's end, and sync light/dark across tabs.
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) { D.setAttribute("data-theme", e.newValue === "dark" ? "dark" : "light"); syncToggle(); }
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && S.apply) S.apply();
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
