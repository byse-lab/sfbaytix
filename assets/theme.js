/* SF Bay Tix: light mode only (Dec 1, 2026: Bill removed the light/dark toggle; no user-visible theme control).
   Team palettes are automatic (this page's team, or the next-up team on other pages).
   The inline boot script in <head> defines window.SFBT and sets data-theme="light" / data-team before CSS paints. */
(function () {
  var S = window.SFBT || {};
  // Keep "next up" right if the tab stays open past a game's end.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && S.apply) S.apply();
  });
})();
