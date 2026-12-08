/* SF Bay Tix home schedule team filter. */
(function () {
  var root = document.querySelector("[data-team-filter]");
  if (!root) return;
  var buttons = Array.prototype.slice.call(root.querySelectorAll("[data-filter]"));
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-schedule-item]"));
  var empty = document.querySelector("[data-filter-empty]");
  var more = document.querySelector("[data-filter-more]");
  var live = document.querySelector("[data-filter-live]");

  function selectedButton() {
    return buttons.find(function (b) { return b.getAttribute("aria-checked") === "true"; }) || buttons[0];
  }

  function apply(id, opts) {
    var chosen = null;
    buttons.forEach(function (b) {
      var on = b.getAttribute("data-filter") === id;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.classList.toggle("is-selected", on);
      b.tabIndex = on ? 0 : -1;
      if (on) chosen = b;
    });
    var shown = 0;
    items.forEach(function (li) {
      var show = id === "all" || li.getAttribute("data-team") === id;
      li.hidden = !show;
      if (show && !li.hasAttribute("data-auto-hidden")) shown += 1;
    });
    var name = chosen ? (chosen.getAttribute("data-name") || "").trim() : "";
    if (empty) {
      empty.hidden = shown > 0;
      var slot = empty.querySelector("[data-empty-name]");
      if (slot) slot.textContent = name || "this team";
    }
    if (more) {
      if (id === "all" || !chosen) {
        more.hidden = true;
      } else {
        more.hidden = false;
        var a = more.querySelector("a");
        var href = chosen.getAttribute("data-href");
        if (a && href) {
          a.setAttribute("href", href);
          a.textContent = "Full " + name + " schedule";
        }
      }
    }
    if (live) {
      live.textContent = id === "all"
        ? (shown + " upcoming home games")
        : (shown === 0 ? ("No upcoming home games for " + name) : (shown + " upcoming home games for " + name));
    }
    if (opts && opts.focus && chosen) chosen.focus();
    if (opts && opts.scroll && chosen) {
      try { chosen.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); } catch (err) {}
    }
  }

  root.addEventListener("click", function (e) {
    var b = e.target.closest("[data-filter]");
    if (!b || !root.contains(b)) return;
    apply(b.getAttribute("data-filter"), { scroll: true });
  });

  root.addEventListener("keydown", function (e) {
    var dir = 0;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") dir = 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") dir = -1;
    else if (e.key === "Home") dir = "home";
    else if (e.key === "End") dir = "end";
    else return;
    e.preventDefault();
    var i = buttons.indexOf(document.activeElement);
    if (i < 0) i = buttons.indexOf(selectedButton());
    var next;
    if (dir === "home") next = 0;
    else if (dir === "end") next = buttons.length - 1;
    else next = (i + dir + buttons.length) % buttons.length;
    apply(buttons[next].getAttribute("data-filter"), { focus: true, scroll: true });
  });

  window.SFBT_FILTER_REFRESH = function () { var b = selectedButton(); apply(b.getAttribute("data-filter")); };
  apply("all");
})();
