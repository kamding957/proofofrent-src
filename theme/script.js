// print buttons on pages that have no generator (blank templates, forms)
Array.prototype.forEach.call(document.querySelectorAll("[data-print]"), function (btn) {
  btn.addEventListener("click", function () { window.print(); });
});

// visual style preview switcher
(function () {
  var bar = document.getElementById("theme-bar");
  var btns = document.querySelectorAll("[data-site-theme]");
  var hideBtn = document.getElementById("theme-bar-hide");
  var STORE = "por-preview-theme";
  var HIDE_KEY = "por-preview-bar-hidden";

  function applyTheme(name) {
    document.documentElement.setAttribute("data-site-theme", name);
    try { localStorage.setItem(STORE, name); } catch (e) {}
    Array.prototype.forEach.call(btns, function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-site-theme") === name ? "true" : "false");
    });
  }

  var initial = document.documentElement.getAttribute("data-site-theme") || "notary";
  applyTheme(initial);

  Array.prototype.forEach.call(btns, function (b) {
    b.addEventListener("click", function () {
      applyTheme(b.getAttribute("data-site-theme"));
    });
  });

  if (bar && hideBtn) {
    try {
      if (sessionStorage.getItem(HIDE_KEY) === "1") bar.hidden = true;
    } catch (e) {}
    hideBtn.addEventListener("click", function () {
      bar.hidden = true;
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
    });
  }
})();
