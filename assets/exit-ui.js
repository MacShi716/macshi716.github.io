(function () {
  "use strict";

  var cfg = window.SITE_EXIT || {};
  var kind = cfg.kind || document.body.getAttribute("data-exit-kind") || "top";
  var parentUrl = cfg.parentUrl || document.body.getAttribute("data-exit-parent") || "/";
  var toastTimer = 0;

  function lang() {
    if (typeof cfg.lang === "function") return cfg.lang();
    return document.documentElement.lang === "en" ? "en" : "zh";
  }

  function t(zh, en) {
    return lang() === "en" ? en : zh;
  }

  function toast(msg) {
    if (typeof cfg.toast === "function") {
      cfg.toast(msg);
      return;
    }
    var el = document.getElementById("siteExitToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 1800);
  }

  function ensureChrome() {
    if (!document.getElementById("siteExitBar")) {
      var bar = document.createElement("div");
      bar.className = "site-exit-bar";
      bar.id = "siteExitBar";
      bar.innerHTML = '<button type="button" class="site-exit-btn" id="siteExitBtn" aria-label="' + t("退出当前页面", "Exit this page") + '">' + t("退出", "Exit") + "</button>";
      document.body.insertBefore(bar, document.body.firstChild);
    }
    var exitBar = document.getElementById("siteExitBar");
    function syncBarHeight() {
      if (exitBar) document.documentElement.style.setProperty("--site-exit-bar-h", exitBar.offsetHeight + "px");
    }
    syncBarHeight();
    window.addEventListener("resize", syncBarHeight);
    if (!document.getElementById("siteExited")) {
      var overlay = document.createElement("div");
      overlay.className = "site-exited";
      overlay.id = "siteExited";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-labelledby", "siteExitedTitle");
      overlay.innerHTML =
        '<div class="site-exited-card">' +
          '<h1 id="siteExitedTitle">' + t("已退出", "Exited") + "</h1>" +
          "<p>" + t("浏览器未能关闭此标签页。本地数据仍保留，可随时重新进入。", "This tab could not be closed. Local data is kept, and you can re-enter at any time.") + "</p>" +
          '<button type="button" class="site-reenter-btn" id="siteReenterBtn">' + t("重新进入", "Re-enter") + "</button>" +
        "</div>";
      document.body.appendChild(overlay);
    }
    if (!document.getElementById("siteExitToast") && typeof cfg.toast !== "function") {
      var toastEl = document.createElement("div");
      toastEl.className = "site-exit-toast";
      toastEl.id = "siteExitToast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
  }

  function refreshLabels() {
    var btn = document.getElementById("siteExitBtn");
    if (btn) {
      btn.textContent = t("退出", "Exit");
      btn.setAttribute("aria-label", t("退出当前页面", "Exit this page"));
    }
    var title = document.getElementById("siteExitedTitle");
    if (title) title.textContent = t("已退出", "Exited");
    var copy = document.querySelector("#siteExited p");
    if (copy) copy.textContent = t("浏览器未能关闭此标签页。本地数据仍保留，可随时重新进入。", "This tab could not be closed. Local data is kept, and you can re-enter at any time.");
    var re = document.getElementById("siteReenterBtn");
    if (re) re.textContent = t("重新进入", "Re-enter");
  }

  function showExited() {
    document.documentElement.classList.add("site-is-exited");
    var overlay = document.getElementById("siteExited");
    if (overlay) overlay.style.display = "flex";
    var re = document.getElementById("siteReenterBtn");
    if (re) re.focus();
    toast(t("已退出当前页面", "Exited this page"));
  }

  function reenter() {
    document.documentElement.classList.remove("site-is-exited");
    var overlay = document.getElementById("siteExited");
    if (overlay) overlay.style.display = "none";
    toast(t("已重新进入", "Re-entered"));
    var btn = document.getElementById("siteExitBtn");
    if (btn) btn.focus();
  }

  function tryCloseTab() {
    toast(t("正在退出…", "Exiting…"));
    try { window.close(); } catch (e) {}
    setTimeout(function () {
      if (!window.closed) showExited();
    }, 160);
  }

  function leaveSubpage() {
    toast(t("已退出，正在返回上一页", "Exited, returning to the previous page"));
    var dest = parentUrl;
    setTimeout(function () { location.href = dest; }, 180);
  }

  function exitCurrent() {
    if (document.documentElement.classList.contains("site-is-exited")) return;
    if (typeof cfg.beforeExit === "function") {
      var handled = cfg.beforeExit();
      if (handled) return;
    }
    if (kind === "sub") {
      leaveSubpage();
      return;
    }
    tryCloseTab();
  }

  function onKey(e) {
    if (e.key !== "Escape") return;
    if (e.defaultPrevented) return;
    if (document.documentElement.classList.contains("site-is-exited")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (typeof cfg.onEscape === "function" && cfg.onEscape(e)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    exitCurrent();
  }

  function bind() {
    ensureChrome();
    refreshLabels();
    var btn = document.getElementById("siteExitBtn");
    if (btn) btn.addEventListener("click", exitCurrent);
    var re = document.getElementById("siteReenterBtn");
    if (re) re.addEventListener("click", reenter);
    document.addEventListener("keydown", onKey, true);
    window.SiteExit = {
      exit: exitCurrent,
      toast: toast,
      refreshLabels: refreshLabels,
      reenter: reenter,
      isExited: function () { return document.documentElement.classList.contains("site-is-exited"); }
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
