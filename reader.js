/* 対訳リーダー（汎用） — 可変言語・表示切替・文字サイズ・多言語ダウンロード・しおり */
(function () {
  var UI = window.TBUI || { english: false, t: function (ja) { return ja; } };
  function tr(ja, en) { return UI.t(ja, en); }
  var B = window.BOOK;
  if (!B) { return; } // Retain the complete static text if data fails to load.

  var LANGNAME = { ja: "日本語", en: "英語", de: "ドイツ語", fr: "フランス語", ru: "ロシア語", zh: "中国語", ko: "韓国語", hi: "ヒンディー語" };
  if (UI.english) LANGNAME = {ja:'Japanese', en:'English', de:'German', fr:'French', ru:'Russian', zh:'Chinese', ko:'Korean', hi:'Hindi'};
  var langs = B.langs || Object.keys(B.parts[0].paras[0]);
  var orig = B.origLangCode;
  var bid = B.id || "x";
  function label(code) { return code === orig ? tr("原文", "Original (" + (LANGNAME[code] || code) + ")") : (LANGNAME[code] || code); }

  var progress = document.createElement("div");
  progress.className = "reading-progress";
  progress.setAttribute("aria-hidden", "true");
  progress.innerHTML = '<span id="reading-progress-bar"></span>';
  document.body.insertBefore(progress, document.body.firstChild);
  var progressBar = document.getElementById("reading-progress-bar");

  document.title = UI.english ? (B.englishTitle || B.originalTitle) + ' — Taiyaku Bunko' : B.title + " ／ " + (B.englishTitle || "") + " — 対訳文庫";

  // ---- header ----
  var creditLines = (B.sources || []).map(function (s) {
    return esc(UI.english ? 'Source' : s.label) + ": " + esc(s.who) +
      '（<a href="' + s.url + '" target="_blank" rel="noopener">' + esc(UI.english ? (s.viaEn || 'Source text') : s.via) + '</a>）';
  });
  creditLines.push(tr('日本語訳: 対訳文庫 · <a href="about.html#translation">翻訳方針</a>', 'Japanese translation: Taiyaku Bunko · <a href="en/about.html#translation">Translation policy</a>'));
  document.getElementById("work-head").innerHTML =
    '<div class="eyebrow">' + esc(B.originalTitle || "") +
      (B.englishTitle && B.englishTitle !== B.originalTitle ? " &nbsp;·&nbsp; " + esc(B.englishTitle) : "") + '</div>' +
    '<h1>' + esc(UI.english ? (B.englishTitle || B.originalTitle) : B.title) + '</h1>' +
    '<div class="author">' + esc(UI.english ? (B.authorEn || B.author) : B.author) + '</div>' +
    '<div class="credit">' + creditLines.join("<br>") + '</div>';

  // ---- view buttons ----
  var hasOrig = orig && langs.indexOf(orig) >= 0 && orig !== "ja";
  var vb = "";
  if (hasOrig) vb += '<button type="button" data-view="both" aria-pressed="false">' + tr('対訳', 'Parallel text') + '</button>';
  langs.forEach(function (c) { vb += '<button type="button" data-view="' + c + '" aria-pressed="false">' + esc(label(c)) + '</button>'; });
  document.getElementById("viewbtns").innerHTML = vb;

  // ---- download buttons (per language) ----
  var dw = document.getElementById("dl-wrap");
  if (dw) {
    dw.innerHTML = '<span class="dl-label">' + tr('テキスト保存', 'Download text') + '</span>' +
      langs.map(function (c) { return '<button type="button" class="dl-btn" data-dl="' + c + '">' + esc(label(c)) + '</button>'; }).join("");
    dw.querySelectorAll("[data-dl]").forEach(function (btn) {
      btn.addEventListener("click", function () { download(btn.getAttribute("data-dl")); });
    });
  }

  // ---- chapter nav (only if labelled parts) ----
  var labelled = B.parts.some(function (p) { return p.label; }) && B.parts.length > 1;
  document.getElementById("chapnav").innerHTML = labelled ? B.parts.map(function (p, i) {
    return '<a href="#ch' + i + '">' + esc(UI.english ? (p.labelEn || 'Part ' + (i+1)) : p.label) + '</a>';
  }).join("") : "";

  // ---- body ----
  var html = "", gi = 0;
  B.parts.forEach(function (p, i) {
    html += '<section class="chapter" id="ch' + i + '">';
    if (p.label) {
      html += '<h2 class="chapter-title"><span class="no">' + roman(i + 1) + '</span>' + esc(UI.english ? (p.labelEn || 'Part ' + (i+1)) : p.label) + '</h2>' +
        '<div class="chapter-rule"></div>';
    }
    p.paras.forEach(function (pr) {
      html += '<div class="para" data-idx="' + gi + '">';
      langs.forEach(function (c) {
        html += '<div class="col lang-' + c + (B.format === "poetry" ? ' poem-lines' : '') + '" lang="' + c + '">' +
          '<span class="column-label" aria-hidden="true">' + esc(label(c)) + '</span>' + esc(pr[c] || "") + '</div>';
      });
      html += '</div>';
      gi++;
    });
    html += '</section>';
  });
  document.getElementById("reader").innerHTML = html;
  var paraEls = document.querySelectorAll("#reader .para");

  // ---- view mode (dynamic stylesheet) ----
  var styleEl = document.createElement("style");
  document.head.appendChild(styleEl);
  var defaultView = hasOrig ? "both" : "ja";
  setView(safeGet("tb-view-" + bid) || defaultView);
  document.querySelectorAll("[data-view]").forEach(function (btn) {
    btn.addEventListener("click", function () { setView(btn.getAttribute("data-view")); });
  });
  function setView(v) {
    var visible, cols;
    if (v === "both" && hasOrig) { visible = ["ja", orig]; cols = "1fr 1fr"; }
    else { if (langs.indexOf(v) < 0) v = "ja"; visible = [v]; cols = "1fr"; }
    styleEl.textContent = "#reader .para{grid-template-columns:" + cols + "}\n#reader .col{display:none}\n" +
      visible.map(function (c) { return "#reader .para .lang-" + c + "{display:block}"; }).join("\n");
    document.body.classList.toggle("solo", visible.length === 1);
    document.querySelectorAll("[data-view]").forEach(function (btn) {
      var active = btn.getAttribute("data-view") === v;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    safeSet("tb-view-" + bid, v);
  }

  // ---- font size ----
  var SIZES = ["s", "m", "l", "xl"];
  var fs = safeGet("tb-fs") || "m";
  applyFs(fs);
  document.getElementById("fs-inc").addEventListener("click", function () { stepFs(1); });
  document.getElementById("fs-dec").addEventListener("click", function () { stepFs(-1); });
  function stepFs(d) { applyFs(SIZES[Math.max(0, Math.min(SIZES.length - 1, SIZES.indexOf(fs) + d))]); }
  function applyFs(v) { fs = v; document.body.setAttribute("data-fs", v); safeSet("tb-fs", v); }

  // ---- download a language as .txt ----
  function download(code) {
    var src = B.sources && B.sources[0] ? B.sources[0].via : "";
    var head = code === "ja"
      ? [B.title, B.author, "（日本語訳: 対訳文庫）", ""]
      : [B.title + " (" + label(code) + ")", B.authorEn || B.author, "（" + (code === orig ? "原文 / " + src : label(code)) + "）", ""];
    var lines = head.slice();
    B.parts.forEach(function (p) {
      if (p.label) { lines.push("", "── " + p.label + " ──", ""); }
      p.paras.forEach(function (pr) { lines.push(pr[code] || ""); });
    });
    var blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = bid + "-" + code + ".txt";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // ---- しおり（読書位置の保存・再開） ----
  var POS = "tb-pos-" + bid;
  var saveTimer = null;
  window.addEventListener("scroll", function () {
    if (saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      var topIdx = 0;
      for (var i = 0; i < paraEls.length; i++) {
        var r = paraEls[i].getBoundingClientRect();
        if (r.bottom > 110) { topIdx = +paraEls[i].getAttribute("data-idx"); break; }
      }
      if (window.scrollY > 150) safeSet(POS, String(topIdx));
      else safeSet(POS, "0");
    }, 500);
  }, { passive: true });

  // ---- 操作バーの表示制御（下スクロールで隠す・上スクロール/先頭で表示） ----
  var lastY = window.scrollY, ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progressBar) progressBar.style.width = Math.min(100, Math.max(0, y / max * 100)) + "%";
      if (y <= 80 || y < lastY - 4) document.body.classList.remove("bar-hidden");
      else if (y > lastY + 6) document.body.classList.add("bar-hidden");
      lastY = y;
      ticking = false;
    });
  }, { passive: true });

  (function initBookmark() {
    var saved = parseInt(safeGet(POS) || "0", 10);
    if (!saved || saved < 2) return;
    var pill = document.createElement("div");
    pill.className = "resume-pill";
    pill.innerHTML = '<button class="resume-go" type="button">' + tr('続きから読む', 'Resume reading') + '</button><button class="resume-x" type="button" aria-label="' + tr('閉じる', 'Dismiss') + '">×</button>';
    document.body.appendChild(pill);
    pill.querySelector(".resume-go").addEventListener("click", function () {
      var el = document.querySelector('#reader .para[data-idx="' + saved + '"]');
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 100);
      hide();
    });
    pill.querySelector(".resume-x").addEventListener("click", hide);
    var t = setTimeout(function () { document.addEventListener("scroll", onScrollHide, { passive: true }); }, 1200);
    function onScrollHide() { hide(); }
    function hide() { clearTimeout(t); document.removeEventListener("scroll", onScrollHide); if (pill.parentNode) pill.parentNode.removeChild(pill); }
  })();

  // ---- helpers ----
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }
  function roman(n) { return ["", "I", "II", "III", "IV", "V"][n] || String(n); }
  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
})();
