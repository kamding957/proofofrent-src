// print buttons on pages that have no generator (blank templates, forms)
Array.prototype.forEach.call(document.querySelectorAll("[data-print]"), function (btn) {
  btn.addEventListener("click", function () { window.print(); });
});
