var $ = function (sel) { return root.querySelector(sel); };

function trackEvent(name, props) {
  try {
    if (window.pvuv) window.pvuv("event", name, props || {});
  } catch (e) {}
}

var STORE_KEY = "por-receipt-v1";
var SYMBOL = { USD: "$", GBP: "\u00a3", EUR: "\u20ac", CAD: "CA$", AUD: "A$" };
var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

var form = $("#receipt-form");
if (!form) return;

var el = {
  landlord: $("#f-landlord"),
  tenant: $("#f-tenant"),
  property: $("#f-property"),
  amount: $("#f-amount"),
  currency: $("#f-currency"),
  date: $("#f-date"),
  period: $("#f-period"),
  method: $("#f-method"),
  no: $("#f-no"),
  balance: $("#f-balance"),
  note: $("#f-note")
};

var out = {
  kicker: $("#p-kicker"),
  no: $("#p-no"),
  date: $("#p-date"),
  tenant: $("#p-tenant"),
  landlord: $("#p-landlord"),
  property: $("#p-property"),
  period: $("#p-period"),
  method: $("#p-method"),
  balance: $("#p-balance"),
  amount: $("#p-amount"),
  note: $("#p-note"),
  foot: $("#p-foot")
};
var rowBalance = $("#row-balance");

// per-page wording, handed in from the page template
var d = root.dataset || {};
function setLabel(id, text) {
  var node = $("#" + id);
  if (node && text) node.textContent = text;
}
if (d.kicker) { out.kicker.textContent = d.kicker; }
if (d.foot) { out.foot.textContent = d.foot; }
setLabel("lb-paid", d.fPaid);
setLabel("lb-from", d.fFrom);
setLabel("lb-for", d.fFor);
setLabel("lb-period", d.fPeriod);
setLabel("lb-balance", d.fBalance);
setLabel("p-l-paid", d.pPaid);
setLabel("p-l-from", d.pFrom);
setLabel("p-l-for", d.pFor);
setLabel("p-l-period", d.pPeriod);
setLabel("p-l-balance", d.pBalance);

var STYLE_CLASSES = { classic: "rc-style-classic", printable: "rc-style-printable", landlord: "rc-style-landlord", thermal: "rc-style-thermal", ledger: "rc-style-ledger" };
var styleBtns = root.querySelectorAll("[data-receipt-style]");
function applyStyle(name) {
  if (!STYLE_CLASSES[name]) name = "classic";
  Object.keys(STYLE_CLASSES).forEach(function (k) { root.classList.remove(STYLE_CLASSES[k]); });
  root.classList.add(STYLE_CLASSES[name]);
  Array.prototype.forEach.call(styleBtns, function (btn) {
    btn.setAttribute("aria-pressed", btn.getAttribute("data-receipt-style") === name ? "true" : "false");
  });
}
applyStyle(d.styleDefault || "classic");
Array.prototype.forEach.call(styleBtns, function (btn) {
  btn.addEventListener("click", function () { applyStyle(btn.getAttribute("data-receipt-style")); });
});

/* custom currency dropdown (the original select stays in the form as the value store) */
var currencyPicker = $("#currency-picker");
var currencyToggle = $("#currency-toggle");
var currencyToggleText = $("#currency-toggle-text");
var currencyMenu = $("#currency-menu");
var currencyOptions = currencyMenu ? currencyMenu.querySelectorAll("[data-value]") : [];
var currencyLabels = {};
var activeCurrencyIndex = 0;
if (el.currency) {
  Array.prototype.forEach.call(el.currency.options, function (opt) {
    currencyLabels[opt.value] = opt.textContent.trim();
  });
}
function isCurrencyOpen() { return !!(currencyMenu && !currencyMenu.hasAttribute("hidden")); }
function setActiveCurrencyIndex(idx, focus) {
  if (!currencyOptions.length) return;
  activeCurrencyIndex = (idx + currencyOptions.length) % currencyOptions.length;
  Array.prototype.forEach.call(currencyOptions, function (opt, i) {
    opt.classList.toggle("is-active", i === activeCurrencyIndex);
  });
  if (focus) currencyOptions[activeCurrencyIndex].focus();
}
function updateCurrencyUI(value) {
  if (currencyToggleText) currencyToggleText.textContent = currencyLabels[value] || value;
  Array.prototype.forEach.call(currencyOptions, function (opt) {
    opt.setAttribute("aria-selected", opt.getAttribute("data-value") === value ? "true" : "false");
  });
}
function closeCurrencyMenu(focusToggle) {
  if (!currencyMenu) return;
  currencyMenu.hidden = true;
  if (currencyPicker) currencyPicker.classList.remove("is-open");
  if (currencyToggle) currencyToggle.setAttribute("aria-expanded", "false");
  if (focusToggle && currencyToggle) currencyToggle.focus();
}
function openCurrencyMenu() {
  if (!currencyMenu) return;
  if (typeof isMethodOpen === "function" && isMethodOpen()) closeMethodMenu(false);
  currencyMenu.hidden = false;
  if (currencyPicker) currencyPicker.classList.add("is-open");
  if (currencyToggle) currencyToggle.setAttribute("aria-expanded", "true");
  var current = el.currency ? el.currency.value : "USD";
  var currentIndex = 0;
  Array.prototype.forEach.call(currencyOptions, function (opt, i) {
    if (opt.getAttribute("data-value") === current) currentIndex = i;
  });
  setActiveCurrencyIndex(currentIndex, true);
}
function chooseCurrency(opt) {
  if (!opt) return;
  var value = opt.getAttribute("data-value");
  if (el.currency) el.currency.value = value;
  updateCurrencyUI(value);
  closeCurrencyMenu(true);
  render();
}
if (currencyToggle && currencyMenu) {
  currencyToggle.addEventListener("click", function (e) {
    e.stopPropagation();
    if (isCurrencyOpen()) closeCurrencyMenu(true); else openCurrencyMenu();
  });
  currencyToggle.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!isCurrencyOpen()) openCurrencyMenu();
    }
  });
  Array.prototype.forEach.call(currencyOptions, function (opt, idx) {
    opt.addEventListener("click", function (e) { e.stopPropagation(); chooseCurrency(opt); });
    opt.addEventListener("mouseenter", function () { setActiveCurrencyIndex(idx, false); });
  });
  currencyMenu.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveCurrencyIndex(activeCurrencyIndex + 1, true); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveCurrencyIndex(activeCurrencyIndex - 1, true); }
    else if (e.key === "Home") { e.preventDefault(); setActiveCurrencyIndex(0, true); }
    else if (e.key === "End") { e.preventDefault(); setActiveCurrencyIndex(currencyOptions.length - 1, true); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); chooseCurrency(currencyOptions[activeCurrencyIndex]); }
    else if (e.key === "Escape") { e.preventDefault(); closeCurrencyMenu(true); }
    else if (e.key === "Tab") { closeCurrencyMenu(false); }
  });
  document.addEventListener("click", function (e) {
    if (!isCurrencyOpen()) return;
    if (currencyPicker && currencyPicker.contains(e.target)) return;
    closeCurrencyMenu(false);
  });
}

/* custom payment-method dropdown (the original select stays in the form as the value store) */
var methodPicker = $("#method-picker");
var methodToggle = $("#method-toggle");
var methodToggleText = $("#method-toggle-text");
var methodMenu = $("#method-menu");
var methodOptions = methodMenu ? methodMenu.querySelectorAll("[data-value]") : [];
var methodLabels = {};
var activeMethodIndex = 0;
if (el.method) {
  Array.prototype.forEach.call(el.method.options, function (opt) {
    methodLabels[opt.value] = opt.textContent.trim();
  });
}
function isMethodOpen() { return !!(methodMenu && !methodMenu.hasAttribute("hidden")); }
function setActiveMethodIndex(idx, focus) {
  if (!methodOptions.length) return;
  activeMethodIndex = (idx + methodOptions.length) % methodOptions.length;
  Array.prototype.forEach.call(methodOptions, function (opt, i) {
    opt.classList.toggle("is-active", i === activeMethodIndex);
  });
  if (focus) methodOptions[activeMethodIndex].focus();
}
function updateMethodUI(value) {
  if (!value && el.method && el.method.options.length) value = el.method.options[0].value;
  if (methodToggleText) methodToggleText.textContent = methodLabels[value] || value;
  Array.prototype.forEach.call(methodOptions, function (opt) {
    opt.setAttribute("aria-selected", opt.getAttribute("data-value") === value ? "true" : "false");
  });
}
function closeMethodMenu(focusToggle) {
  if (!methodMenu) return;
  methodMenu.hidden = true;
  if (methodPicker) methodPicker.classList.remove("is-open");
  if (methodToggle) methodToggle.setAttribute("aria-expanded", "false");
  if (focusToggle && methodToggle) methodToggle.focus();
}
function openMethodMenu() {
  if (!methodMenu) return;
  if (isCurrencyOpen()) closeCurrencyMenu(false);
  if (typeof isDatePopOpen === "function" && isDatePopOpen()) closeDatePop(false);
  methodMenu.hidden = false;
  if (methodPicker) methodPicker.classList.add("is-open");
  if (methodToggle) methodToggle.setAttribute("aria-expanded", "true");
  var current = el.method && el.method.value ? el.method.value : "Bank transfer";
  var currentIndex = 0;
  Array.prototype.forEach.call(methodOptions, function (opt, i) {
    if (opt.getAttribute("data-value") === current) currentIndex = i;
  });
  setActiveMethodIndex(currentIndex, true);
}
function chooseMethod(opt) {
  if (!opt) return;
  var value = opt.getAttribute("data-value");
  if (el.method) el.method.value = value;
  updateMethodUI(value);
  closeMethodMenu(true);
  render();
}
if (methodToggle && methodMenu) {
  methodToggle.addEventListener("click", function (e) {
    e.stopPropagation();
    if (isMethodOpen()) closeMethodMenu(true); else openMethodMenu();
  });
  methodToggle.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!isMethodOpen()) openMethodMenu();
    }
  });
  Array.prototype.forEach.call(methodOptions, function (opt, idx) {
    opt.addEventListener("click", function (e) { e.stopPropagation(); chooseMethod(opt); });
    opt.addEventListener("mouseenter", function () { setActiveMethodIndex(idx, false); });
  });
  methodMenu.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveMethodIndex(activeMethodIndex + 1, true); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveMethodIndex(activeMethodIndex - 1, true); }
    else if (e.key === "Home") { e.preventDefault(); setActiveMethodIndex(0, true); }
    else if (e.key === "End") { e.preventDefault(); setActiveMethodIndex(methodOptions.length - 1, true); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); chooseMethod(methodOptions[activeMethodIndex]); }
    else if (e.key === "Escape") { e.preventDefault(); closeMethodMenu(true); }
    else if (e.key === "Tab") { closeMethodMenu(false); }
  });
  document.addEventListener("click", function (e) {
    if (!isMethodOpen()) return;
    if (methodPicker && methodPicker.contains(e.target)) return;
    closeMethodMenu(false);
  });
}

/* custom date input + English calendar (the hidden input keeps the ISO date value) */
var dateText = $("#f-date-display");
var dateToggle = $("#date-calendar-toggle");
var datePop = $("#receipt-calendar");
var dateMonthLabel = $("#cal-month-label");
var calDays = $("#cal-days");
var dateError = $("#date-error");
var calTodayBtn = $("#cal-today-btn");
var calPrevBtn = datePop ? datePop.querySelector("[data-cal-prev]") : null;
var calNextBtn = datePop ? datePop.querySelector("[data-cal-next]") : null;
var calFocusISO = "";
var calViewYear = new Date().getFullYear();
var calViewMonth = new Date().getMonth();

function parseISODateValue(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ""))) return null;
  var p = String(v).split("-"), y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
  var dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}
function isoFromDateObj(dt) {
  return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate());
}
function displayFromISO(v) {
  var dt = parseISODateValue(v);
  if (!dt) return "";
  return pad(dt.getMonth() + 1) + "/" + pad(dt.getDate()) + "/" + dt.getFullYear();
}
function isoFromTyped(v) {
  var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v || "").trim());
  if (!m) return null;
  var mo = Number(m[1]), da = Number(m[2]), yr = Number(m[3]);
  if (mo < 1 || mo > 12 || da < 1 || da > 31 || String(yr).length !== 4) return null;
  var dt = new Date(yr, mo - 1, da);
  if (dt.getFullYear() !== yr || dt.getMonth() !== mo - 1 || dt.getDate() !== da) return null;
  return isoFromDateObj(dt);
}
function formatDateDigits(raw) {
  var digits = String(raw || "").replace(/\D/g, "").slice(0, 8);
  var out = digits.slice(0, 2);
  if (digits.length > 2) out += "/" + digits.slice(2, 4);
  if (digits.length > 4) out += "/" + digits.slice(4, 8);
  return out;
}
function showDateError(show) {
  if (dateError) dateError.hidden = !show;
  if (!dateText) return;
  if (show) {
    dateText.classList.add("is-invalid");
    dateText.setAttribute("aria-invalid", "true");
  } else {
    dateText.classList.remove("is-invalid");
    dateText.removeAttribute("aria-invalid");
  }
}
function syncDateDisplay(iso) {
  var display = displayFromISO(iso);
  if (dateText) {
    dateText.value = display;
    dateText.setAttribute("value", display);
  }
  showDateError(false);
  var dt = parseISODateValue(iso);
  if (dt) {
    calViewYear = dt.getFullYear();
    calViewMonth = dt.getMonth();
    calFocusISO = iso;
  }
}
function syncCalendarFromHidden() {
  var iso = el.date ? el.date.value : todayISO();
  var dt = parseISODateValue(iso);
  if (!dt) dt = parseISODateValue(todayISO());
  if (dt) {
    calViewYear = dt.getFullYear();
    calViewMonth = dt.getMonth();
    calFocusISO = isoFromDateObj(dt);
  }
}
function renderCalendar() {
  if (!calDays || !dateMonthLabel) return;
  dateMonthLabel.textContent = MONTHS[calViewMonth] + " " + calViewYear;
  while (calDays.firstChild) calDays.removeChild(calDays.firstChild);
  var firstDay = new Date(calViewYear, calViewMonth, 1).getDay();
  var daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
  var selectedISO = el.date ? el.date.value : "";
  var today = todayISO();
  var i;
  for (i = 0; i < firstDay; i++) {
    var blank = document.createElement("span");
    blank.className = "cal-blank";
    blank.setAttribute("aria-hidden", "true");
    calDays.appendChild(blank);
  }
  for (i = 1; i <= daysInMonth; i++) {
    var iso = isoFromDateObj(new Date(calViewYear, calViewMonth, i));
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day";
    btn.textContent = String(i);
    btn.setAttribute("data-iso", iso);
    btn.setAttribute("aria-label", MONTHS[calViewMonth] + " " + i + ", " + calViewYear);
    if (iso === today) btn.classList.add("is-today");
    if (iso === selectedISO) {
      btn.classList.add("is-selected");
      btn.setAttribute("aria-pressed", "true");
    }
    btn.addEventListener("click", function () { selectCalendarDate(this.getAttribute("data-iso")); });
    calDays.appendChild(btn);
  }
}
function focusCalendarDay(iso) {
  if (!calDays) return;
  var target = calDays.querySelector('[data-iso="' + iso + '"]');
  if (target) target.focus();
}
function shiftCalendarMonth(delta) {
  var d = new Date(calViewYear, calViewMonth + delta, 1);
  calViewYear = d.getFullYear();
  calViewMonth = d.getMonth();
  renderCalendar();
}
function moveCalendarFocus(daysDelta) {
  var base = parseISODateValue(calFocusISO) || parseISODateValue(el.date ? el.date.value : "") || new Date();
  var next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + daysDelta);
  calFocusISO = isoFromDateObj(next);
  calViewYear = next.getFullYear();
  calViewMonth = next.getMonth();
  renderCalendar();
  focusCalendarDay(calFocusISO);
}
function isDatePopOpen() { return !!(datePop && !datePop.hasAttribute("hidden")); }
function openDatePop() {
  if (!datePop) return;
  syncCalendarFromHidden();
  datePop.hidden = false;
  if (dateToggle) dateToggle.setAttribute("aria-expanded", "true");
  renderCalendar();
  focusCalendarDay(calFocusISO);
}
function closeDatePop(focusToggle) {
  if (!datePop) return;
  datePop.hidden = true;
  if (dateToggle) dateToggle.setAttribute("aria-expanded", "false");
  if (focusToggle && dateToggle) dateToggle.focus();
}
function selectCalendarDate(iso) {
  if (!iso) return;
  if (el.date) el.date.value = iso;
  closeDatePop(true);
  syncDateDisplay(iso);
  render();
}
function commitDateText() {
  if (!dateText) return;
  var raw = dateText.value.trim();
  if (!raw) {
    var fallback = (el.date && parseISODateValue(el.date.value)) ? el.date.value : todayISO();
    if (el.date) el.date.value = fallback;
    syncDateDisplay(fallback);
    render();
    return;
  }
  var iso = isoFromTyped(raw);
  if (iso) {
    if (el.date) el.date.value = iso;
    syncDateDisplay(iso);
    render();
  } else {
    showDateError(true);
  }
}
if (dateToggle && datePop) {
  dateToggle.addEventListener("click", function (e) {
    e.stopPropagation();
    if (isDatePopOpen()) closeDatePop(true); else openDatePop();
  });
  datePop.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); closeDatePop(true); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); moveCalendarFocus(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); moveCalendarFocus(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); moveCalendarFocus(-7); }
    else if (e.key === "ArrowDown") { e.preventDefault(); moveCalendarFocus(7); }
    else if (e.key === "PageUp") { e.preventDefault(); shiftCalendarMonth(-1); }
    else if (e.key === "PageDown") { e.preventDefault(); shiftCalendarMonth(1); }
    else if (e.key === "Home") {
      e.preventDefault();
      var hb = parseISODateValue(calFocusISO) || new Date();
      var hd = new Date(hb.getFullYear(), hb.getMonth(), 1);
      calFocusISO = isoFromDateObj(hd); calViewYear = hd.getFullYear(); calViewMonth = hd.getMonth();
      renderCalendar(); focusCalendarDay(calFocusISO);
    } else if (e.key === "End") {
      e.preventDefault();
      var eb = parseISODateValue(calFocusISO) || new Date();
      var ed = new Date(eb.getFullYear(), eb.getMonth() + 1, 0);
      calFocusISO = isoFromDateObj(ed); calViewYear = ed.getFullYear(); calViewMonth = ed.getMonth();
      renderCalendar(); focusCalendarDay(calFocusISO);
    }
  });
  if (calPrevBtn) calPrevBtn.addEventListener("click", function () { shiftCalendarMonth(-1); });
  if (calNextBtn) calNextBtn.addEventListener("click", function () { shiftCalendarMonth(1); });
  if (calTodayBtn) calTodayBtn.addEventListener("click", function () { selectCalendarDate(todayISO()); });
  document.addEventListener("click", function (e) {
    if (!isDatePopOpen()) return;
    if (datePop.contains(e.target) || (dateToggle && dateToggle.contains(e.target))) return;
    closeDatePop(false);
  });
}
if (dateText) {
  dateText.addEventListener("input", function () {
    var formatted = formatDateDigits(dateText.value);
    if (dateText.value !== formatted) dateText.value = formatted;
    showDateError(false);
    var iso = isoFromTyped(formatted);
    if (iso) {
      if (el.date) el.date.value = iso;
      syncDateDisplay(iso);
      render();
    } else if (formatted.length === 10) {
      showDateError(true);
    }
  });
  dateText.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); commitDateText(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); openDatePop(); }
    else if (e.key === "Escape" && isDatePopOpen()) { closeDatePop(true); }
  });
  dateText.addEventListener("blur", function () { commitDateText(); });
}

function pad(n) { return String(n).padStart(2, "0"); }

function todayISO() {
  var dt = new Date();
  return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate());
}

function currentPeriod() {
  var dt = new Date();
  return MONTHS[dt.getMonth()] + " " + dt.getFullYear();
}

function makeReceiptNo() {
  var dt = new Date();
  var ym = String(dt.getFullYear()) + pad(dt.getMonth() + 1);
  return "RR-" + ym + "-" + (Math.floor(Math.random() * 9000) + 1000);
}

function longDate(value) {
  if (!value) return "";
  var parts = String(value).split("-");
  if (parts.length !== 3) return value;
  var y = Number(parts[0]), m = Number(parts[1]), day = Number(parts[2]);
  if (!y || !m || !day || m < 1 || m > 12) return value;
  return MONTHS[m - 1] + " " + day + ", " + y;
}

function money(value, currency) {
  var sym = SYMBOL[currency] || "$";
  var cleaned = String(value || "").replace(/[^0-9.\-]/g, "");
  var n = cleaned ? Number(cleaned) : 0;
  if (!isFinite(n)) n = 0;
  return sym + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function setText(node, value) {
  if (!node) return;
  node.textContent = value || "\u2014";
}

function save() {
  try {
    var data = {};
    Object.keys(el).forEach(function (k) {
      if (el[k] && el[k].value !== undefined && el[k].value !== "") data[k] = el[k].value;
    });
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch (e) {}
}

function restore() {
  var raw = null;
  try { raw = localStorage.getItem(STORE_KEY); } catch (e) { return; }
  if (!raw) return;
  var data;
  try { data = JSON.parse(raw); } catch (e) { return; }
  if (!data || typeof data !== "object") return;
  Object.keys(el).forEach(function (k) {
    if (el[k] && typeof data[k] === "string" && data[k] !== "") el[k].value = data[k];
  });
}

function render() {
  var currency = el.currency ? el.currency.value : "USD";
  setText(out.no, el.no ? el.no.value : "");
  setText(out.date, longDate(el.date ? el.date.value : ""));
  setText(out.tenant, el.tenant.value);
  setText(out.landlord, el.landlord.value);
  setText(out.property, el.property.value);
  setText(out.period, el.period.value);
  setText(out.method, el.method.value);
  if (out.amount) out.amount.textContent = money(el.amount.value, currency);
  var bal = el.balance && el.balance.value.trim();
  if (rowBalance) rowBalance.style.display = bal ? "" : "none";
  if (bal) setText(out.balance, money(bal, currency));
  if (out.note) out.note.textContent = el.note && el.note.value.trim() ? el.note.value.trim() : "";
  save();
}

if (el.date && !el.date.value) el.date.value = todayISO();
if (el.period && !el.period.value) el.period.value = currentPeriod();
if (el.no && !el.no.value) el.no.value = makeReceiptNo();
restore();
if (el.date && !parseISODateValue(el.date.value)) el.date.value = todayISO();
updateCurrencyUI(el.currency ? el.currency.value : "USD");
updateMethodUI(el.method ? el.method.value : "Bank transfer");
syncDateDisplay(el.date ? el.date.value : todayISO());

form.addEventListener("input", render);
form.addEventListener("change", render);
form.addEventListener("submit", function (e) { e.preventDefault(); });

var reset = $("#reset-receipt");
if (reset) reset.addEventListener("click", function () {
  trackEvent("receipt_reset");
  Object.keys(el).forEach(function (k) {
    if (el[k] && el[k].tagName === "INPUT" && el[k].type === "text") el[k].value = "";
  });
  if (el.date) el.date.value = todayISO();
  if (el.period) el.period.value = currentPeriod();
  if (el.no) el.no.value = makeReceiptNo();
  syncDateDisplay(el.date ? el.date.value : todayISO());
  if (datePop) closeDatePop(false);
  render();
});

var printBtn = $("#print-receipt");
if (printBtn) printBtn.addEventListener("click", function () {
  trackEvent("receipt_print");
  window.print();
});
window.addEventListener("afterprint", function () { trackEvent("receipt_afterprint"); });

var copyBtn = $("#copy-receipt");
if (copyBtn) copyBtn.addEventListener("click", function () {
  var lines = [
    (out.kicker ? out.kicker.textContent : "RECEIPT").toUpperCase(),
    "Receipt no: " + (el.no.value || "-") + "   Date: " + (longDate(el.date.value) || "-"),
    ($("#p-l-from") ? $("#p-l-from").textContent : "Received from") + ": " + (el.tenant.value || "-"),
    ($("#p-l-paid") ? $("#p-l-paid").textContent : "Paid to") + ": " + (el.landlord.value || "-"),
    ($("#p-l-for") ? $("#p-l-for").textContent : "For") + ": " + (el.property.value || "-"),
    ($("#p-l-period") ? $("#p-l-period").textContent : "Period") + ": " + (el.period.value || "-"),
    "Payment method: " + (el.method.value || "-"),
    "Amount paid: " + money(el.amount.value, el.currency.value),
    el.balance && el.balance.value.trim() ? "Remaining balance: " + money(el.balance.value, el.currency.value) : "",
    el.note && el.note.value.trim() ? "Note: " + el.note.value.trim() : ""
  ].filter(Boolean).join("\n");
  var done = function () {
    trackEvent("receipt_copy");
    var old = copyBtn.textContent;
    copyBtn.textContent = "Copied";
    setTimeout(function () { copyBtn.textContent = old; }, 1600);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(lines).then(done, function () {
      if (window.prompt("Copy this receipt", lines) !== null) trackEvent("receipt_copy");
    });
  } else {
    if (window.prompt("Copy this receipt", lines) !== null) trackEvent("receipt_copy");
  }
});

render();