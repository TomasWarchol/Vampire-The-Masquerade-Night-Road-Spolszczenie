/* Opcjonalny widok „Nocna Trasa (V5)” w dwóch wariantach (Ciemny / Jasny)
 * oraz wyróżnianie dialogów z wyborem koloru w Ustawieniach.
 */
(function () {
  "use strict";

  var KEY_THEME = "nr_theme_vamp";
  var KEY_MOWA = "nr_mowa_style";
  var ROOT_CLASS = "nr-theme-vamp";
  var DARK_CLASS = "nr-theme-vamp-dark";
  var LIGHT_CLASS = "nr-theme-vamp-light";
  var BOOT_CLASS = "nr-theme-boot";

  var MOWA_STYLES = [
    { id: "crimson", plDark: "Karmin (V5 — czerwień)", plLight: "Karmin (V5 — czerwień)", enDark: "Crimson (V5 Red)", enLight: "Crimson (V5 Red)" },
    { id: "v5", plDark: "Blady róż (V5)", plLight: "Głęboki burgund (V5)", enDark: "Pale Rose (V5)", enLight: "Deep Burgundy (V5)" },
    { id: "silver", plDark: "Chłodne srebro", plLight: "Głęboka stal", enDark: "Cool Silver", enLight: "Deep Steel" },
    { id: "pearl", plDark: "Perłowa kość", plLight: "Ciemny atrament", enDark: "Pearl Bone", enLight: "Deep Ink" },
    { id: "sand", plDark: "Stonowany piasek", plLight: "Ciemny mosiądz", enDark: "Muted Sand", enLight: "Dark Brass" },
    { id: "none", plDark: "Bez koloru", plLight: "Bez koloru", enDark: "No color", enLight: "No color" }
  ];

  function readStorage(key) {
    try {
      return window.localStorage ? window.localStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function writeStorage(key, val) {
    try {
      if (window.localStorage) window.localStorage.setItem(key, val);
    } catch (e) {}
  }

  function readThemeMode() {
    var raw = readStorage(KEY_THEME);
    if (raw === "dark" || raw === "1" || raw === "true") return "dark";
    if (raw === "light") return "light";
    return "off";
  }

  function readMowaStyle() {
    var raw = readStorage(KEY_MOWA);
    for (var i = 0; i < MOWA_STYLES.length; i++) {
      if (MOWA_STYLES[i].id === raw) return raw;
    }
    return "silver";
  }

  var mode = readThemeMode();
  var mowaStyle = readMowaStyle();

  function applyRootClass(isBoot) {
    var root = document.documentElement;
    if (!root) return;
    var active = mode !== "off";
    root.classList.toggle(ROOT_CLASS, active);
    root.classList.toggle(DARK_CLASS, mode === "dark");
    root.classList.toggle(LIGHT_CLASS, mode === "light");
    if (isBoot && active) {
      root.classList.add(BOOT_CLASS);
    } else if (!active) {
      root.classList.remove(BOOT_CLASS);
    }
  }

  function applyMowaAttr() {
    if (document.documentElement) {
      document.documentElement.setAttribute("data-nr-mowa", mowaStyle);
    }
  }

  // Synchronicznie przed pierwszym paintem, by uniknąć mignięcia sepiowego tła
  applyRootClass(true);
  applyMowaAttr();

  function clearBootClass() {
    var root = document.documentElement;
    if (!root || !root.classList.contains(BOOT_CLASS)) return;
    var raf = typeof window.requestAnimationFrame === "function"
      ? window.requestAnimationFrame
      : function (fn) { return setTimeout(fn, 16); };
    raf(function () {
      raf(function () {
        if (document.documentElement) {
          document.documentElement.classList.remove(BOOT_CLASS);
        }
      });
    });
  }

  function syncAnimClass() {
    if (document.documentElement) {
      document.documentElement.classList.toggle("nr-no-anim", window.animateEnabled === false);
    }
  }

  function syncChoices() {
    var rows = document.querySelectorAll(".choice > div");
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var radio = row.querySelector('input[type="radio"]');
      if (!radio) {
        row.classList.remove("nr-has-radio", "nr-checked", "nr-disabled");
        continue;
      }
      row.classList.add("nr-has-radio");
      row.classList.toggle("nr-checked", Boolean(radio.checked));
      var lbl = row.querySelector("label");
      var isDisabled = Boolean(radio.disabled || (lbl && lbl.classList.contains("disabled")));
      row.classList.toggle("nr-disabled", isDisabled);
    }
  }

  function mowaLabel(id, activeMode, lang) {
    var isLight = activeMode === "light";
    var isEn = lang === "en";
    for (var i = 0; i < MOWA_STYLES.length; i++) {
      var st = MOWA_STYLES[i];
      if (st.id === id) {
        if (isEn) return isLight ? st.enLight : st.enDark;
        return isLight ? st.plLight : st.plDark;
      }
    }
    return id;
  }

  /* === WYRÓŻNIANIE MOWY POSTACI (WYŁĄCZNIE W NOCNEJ TRASIE, BEZ SKRÓTU \) === */
  var OTW = "\u201E", ZAM = "\u201D";
  var CZASOWNIKI = /^\s*,\s*(mówi|mówisz|pyta|pytasz|rzuca|rzucasz|odpowiada|odpowiadasz|dodaje|dodajesz|szepcze|szepczesz|mruczy|mruczysz|mamrocze|krzyczy|krzyczysz|woła|wołasz|warczy|warczysz|syczy|stwierdza|stwierdzasz|wtrąca|wtrącasz|przerywa|przerywasz|ciągnie|ciągniesz|kontynuuje|powtarza|powtarzasz|oznajmia|zauważa|zauważasz|tłumaczy|tłumaczysz|wyjaśnia|wyjaśniasz|przyznaje|przyznajesz|odpowiedział|odpowiedziała|powiedział|powiedziała|zapytał|zapytała|szepnął|szepnęła|rzucił|rzuciła|burczy|prycha|parska|jęczy|chichocze|śmieje|wzdycha|nalega|upiera|ostrzega|przypomina|proponuje|kończy|zaczyna|odzywa|odzywasz|pada|słyszysz|dopytuje|naciska|kpi|drwi|warknął|mruknął|mruknęła)\b/i;
  var BLOKI = { P: 1, DIV: 1, H1: 1, H2: 1, H3: 1, H4: 1, LI: 1, UL: 1, OL: 1, TABLE: 1, TR: 1, TD: 1, BLOCKQUOTE: 1 };
  var POMIN = { FORM: 1, BUTTON: 1, INPUT: 1, SELECT: 1, TEXTAREA: 1, SCRIPT: 1, STYLE: 1, LABEL: 1 };

  function akapity(root) {
    var wynik = [], biezacy = [];
    function zamknij() { if (biezacy.length) { wynik.push(biezacy); biezacy = []; } }
    function idz(el) {
      for (var n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) { biezacy.push(n); continue; }
        if (n.nodeType !== 1) continue;
        var tag = n.tagName;
        if (POMIN[tag] || (n.className && /\bnr-(hud|mowa-preview)\b/.test(n.className))) {
          zamknij();
          continue;
        }
        if (tag === "BR" || tag === "HR" || tag === "IMG") { zamknij(); continue; }
        if (BLOKI[tag]) { zamknij(); idz(n); zamknij(); } else { idz(n); }
      }
    }
    idz(root);
    zamknij();
    return wynik;
  }

  function zakresyMowy(t) {
    var cytaty = [], i = 0;
    while (true) {
      var a = t.indexOf(OTW, i);
      if (a < 0) break;
      var b = t.indexOf(ZAM, a + 1);
      var kolejnyOtw = t.indexOf(OTW, a + 1);
      if (b < 0 || (kolejnyOtw >= 0 && kolejnyOtw < b)) {
        b = kolejnyOtw >= 0 ? kolejnyOtw - 1 : t.length - 1;
        cytaty.push({ od: a, do: b + 1, niedomkniety: true });
        i = b + 1;
        continue;
      }
      cytaty.push({ od: a, do: b + 1 });
      i = b + 1;
    }
    var wynik = [], poprzedniMowa = false, poprzedniKoniec = 0;
    for (var k = 0; k < cytaty.length; k++) {
      var c = cytaty[k];
      var przed = t.slice(poprzedniKoniec, c.od);
      var po = t.slice(c.do, c.do + 60);
      var wnetrze = t.slice(c.od + 1, c.do - 1);
      var mowa =
        /^\s*$/.test(t.slice(0, c.od)) ||
        /[.!?…]\s+$/.test(t.slice(0, c.od)) ||
        c.niedomkniety ||
        (poprzedniMowa && przed.length <= 80 && /[—–,]\s*$/.test(przed)) ||
        /:\s*$/.test(przed) ||
        /^[\s,]*[—–]\s/.test(po) ||
        CZASOWNIKI.test(po) ||
        (poprzedniMowa && przed.length <= 160 && /[.!?…:]\s*$/.test(przed)) ||
        (wnetrze.length > 30 && /[.!?…]/.test(wnetrze));
      if (mowa) wynik.push(c);
      poprzedniMowa = mowa;
      poprzedniKoniec = c.do;
    }
    return wynik;
  }

  function owin(wezly, zakresy) {
    var pos = 0, plan = [];
    for (var i = 0; i < wezly.length; i++) {
      var len = wezly[i].nodeValue.length;
      plan.push({ n: wezly[i], od: pos, do: pos + len });
      pos += len;
    }
    for (var p = 0; p < plan.length; p++) {
      var w = plan[p], kawalki = [];
      for (var z = 0; z < zakresy.length; z++) {
        var od = Math.max(zakresy[z].od, w.od), dok = Math.min(zakresy[z].do, w.do);
        if (od >= dok) continue;
        kawalki.push({ od: od - w.od, do: dok - w.od });
      }
      if (!kawalki.length) continue;
      var tekst = w.n.nodeValue, frag = document.createDocumentFragment(), c = 0;
      for (var q = 0; q < kawalki.length; q++) {
        if (kawalki[q].od > c) frag.appendChild(document.createTextNode(tekst.slice(c, kawalki[q].od)));
        var span = document.createElement("span");
        span.className = "nr-mowa";
        span.textContent = tekst.slice(kawalki[q].od, kawalki[q].do);
        frag.appendChild(span);
        c = kawalki[q].do;
      }
      if (c < tekst.length) frag.appendChild(document.createTextNode(tekst.slice(c)));
      w.n.parentNode.replaceChild(frag, w.n);
    }
  }

  function przetworzMowe() {
    if (mode === "off" || mowaStyle === "none") return;
    var root = document.getElementById("text");
    if (!root) return;
    var lista = akapity(root);
    for (var i = 0; i < lista.length; i++) {
      var wezly = lista[i], gotowe = false, t = "";
      for (var j = 0; j < wezly.length; j++) {
        var rodzic = wezly[j].parentNode;
        if (rodzic && rodzic.classList && rodzic.classList.contains("nr-mowa")) { gotowe = true; break; }
        t += wezly[j].nodeValue;
      }
      if (gotowe || t.indexOf(OTW) < 0) continue;
      var zakresy = zakresyMowy(t);
      if (zakresy.length) owin(wezly, zakresy);
    }
  }

  var mowaTimerPending = false;
  function zaplanujMowe() {
    if (mode === "off" || mowaStyle === "none" || mowaTimerPending) return;
    mowaTimerPending = true;
    setTimeout(function () {
      mowaTimerPending = false;
      przetworzMowe();
    }, 0);
  }

  function setMode(next) {
    mode = (next === "dark" || next === "light") ? next : "off";
    writeStorage(KEY_THEME, mode);
    applyRootClass(false);
    syncAnimClass();
    syncChoices();
    if (mode !== "off") {
      przetworzMowe();
    }
    if (typeof window.nrHudRefresh === "function") {
      window.nrHudRefresh();
    }
  }

  function setMowaStyle(next) {
    mowaStyle = "silver";
    for (var i = 0; i < MOWA_STYLES.length; i++) {
      if (MOWA_STYLES[i].id === next) {
        mowaStyle = next;
        break;
      }
    }
    writeStorage(KEY_MOWA, mowaStyle);
    applyMowaAttr();
    if (mode !== "off" && mowaStyle !== "none") {
      przetworzMowe();
    }
  }

  function openDialogueColorMenu() {
    if (typeof window.clearScreen !== "function" || typeof window.printOptions !== "function") return;
    var lang = window.nrLang === "en" ? "en" : "pl";
    var isEn = lang === "en";
    window.clearScreen(function () {
      var button = document.getElementById("menuButton");
      if (button) {
        button.innerHTML = isEn ? "Return to the Game" : "Wróć do gry";
        button.setAttribute("data-return", "true");
      }
      var textEl = document.getElementById("text");
      if (textEl) {
        if (isEn) {
          textEl.innerHTML =
            "<p>Choose how character dialogue is highlighted in Night Road (V5):</p>" +
            '<div class="nr-mowa-preview"><p>Tucson is quiet tonight. <span class="nr-mowa">“Keep driving”</span> — says Julian. <span class="nr-mowa">“We have three hours until dawn, and patrols are still sweeping the highway.”</span></p></div>';
        } else {
          textEl.innerHTML =
            "<p>Wybierz sposób wyróżniania dialogów w trybie Nocna Trasa (V5):</p>" +
            '<div class="nr-mowa-preview"><p>Tego wieczoru w Tucson nie ma ruchu. <span class="nr-mowa">„Jedziemy dalej”</span> — mówi Julian. <span class="nr-mowa">„Zostały nam trzy godziny do świtu, a na wylotówce wciąż kręcą się patrole.”</span></p></div>';
        }
      }

      var opts = [
        { name: isEn ? "Return to settings." : "Wróć do ustawień.", group: "choice", nrBackSettings: true }
      ];
      for (var i = 0; i < MOWA_STYLES.length; i++) {
        var st = MOWA_STYLES[i];
        var lbl = mowaLabel(st.id, mode, lang);
        if (mowaStyle === st.id) {
          lbl += isEn ? " (active)" : " (aktywny)";
        }
        opts.push({ name: lbl, group: "choice", nrDialogueStyle: st.id });
      }

      window.printOptions([""], opts, function (selected) {
        if (!selected) return;
        if (selected.nrBackSettings) {
          if (typeof window.textOptionsMenu === "function") window.textOptionsMenu();
          return;
        }
        if (selected.nrDialogueStyle) {
          setMowaStyle(selected.nrDialogueStyle);
          openDialogueColorMenu();
        }
      });
      if (typeof window.curl === "function") window.curl();
    });
  }

  if (typeof window.nrRegisterSettingsOption === "function") {
    window.nrRegisterSettingsOption(function (list, insertAt, lang) {
      var isEn = lang === "en";
      var added = 0;

      if (mode === "dark") {
        list.splice(insertAt + added, 0, {
          name: isEn
            ? "View theme: Night Road (Dark) — switch to Light"
            : "Styl widoku: Nocna Trasa (ciemny) — przełącz na jasny",
          group: "choice",
          nrCustomAction: function () { setMode("light"); }
        });
        added++;
        list.splice(insertAt + added, 0, {
          name: isEn
            ? "View theme: disable Night Road (return to Classic)"
            : "Styl widoku: wyłącz Nocną Trasę (wróć do klasycznego)",
          group: "choice",
          nrCustomAction: function () { setMode("off"); }
        });
        added++;
      } else if (mode === "light") {
        list.splice(insertAt + added, 0, {
          name: isEn
            ? "View theme: Night Road (Light) — switch to Dark"
            : "Styl widoku: Nocna Trasa (jasny) — przełącz na ciemny",
          group: "choice",
          nrCustomAction: function () { setMode("dark"); }
        });
        added++;
        list.splice(insertAt + added, 0, {
          name: isEn
            ? "View theme: disable Night Road (return to Classic)"
            : "Styl widoku: wyłącz Nocną Trasę (wróć do klasycznego)",
          group: "choice",
          nrCustomAction: function () { setMode("off"); }
        });
        added++;
      } else {
        list.splice(insertAt + added, 0, {
          name: isEn
            ? "View theme: enable Night Road (V5 — Dark)"
            : "Styl widoku: włącz Nocną Trasę (V5 — ciemny)",
          group: "choice",
          nrCustomAction: function () { setMode("dark"); }
        });
        added++;
        list.splice(insertAt + added, 0, {
          name: isEn
            ? "View theme: enable Night Road (V5 — Light)"
            : "Styl widoku: włącz Nocną Trasę (V5 — jasny)",
          group: "choice",
          nrCustomAction: function () { setMode("light"); }
        });
        added++;
      }

      if (mode !== "off") {
        var curMowa = mowaLabel(mowaStyle, mode, lang);
        list.splice(insertAt + added, 0, {
          name: isEn
            ? "Dialogue color: " + curMowa + " — change"
            : "Kolor dialogów: " + curMowa + " — zmień",
          group: "choice",
          nrCustomAction: function () {
            openDialogueColorMenu();
            return false;
          }
        });
        added++;
      }

      return added;
    }, 10);
  }

  // Wybór klasycznego tła (czarne/sepia/białe) wyłącza widok wampirzy, by efekt był od razu widoczny
  var origChangeBg = window.changeBackgroundColor;
  if (typeof origChangeBg === "function") {
    window.changeBackgroundColor = function () {
      if (mode !== "off") {
        setMode("off");
      }
      return origChangeBg.apply(this, arguments);
    };
  }

  function makeChapterSeparator() {
    var sep = document.createElement("div");
    sep.className = "nr-chap-sep";
    sep.setAttribute("aria-hidden", "true");
    sep.innerHTML =
      '<span class="nr-chap-sep-line"></span>' +
      '<svg class="nr-chap-ankh" width="16" height="22" viewBox="0 0 16 22" fill="none">' +
        '<ellipse cx="8" cy="6" rx="3.4" ry="4.4" stroke="#8C2D3A" stroke-width="1.2"/>' +
        '<line x1="8" y1="10.4" x2="8" y2="20.5" stroke="#8C2D3A" stroke-width="1.2"/>' +
        '<line x1="3.2" y1="13.8" x2="12.8" y2="13.8" stroke="#8C2D3A" stroke-width="1.2"/>' +
      "</svg>" +
      '<span class="nr-chap-sep-line"></span>';
    return sep;
  }

  function wrapPortrait(img, alignment) {
    var parent = img.parentNode;
    if (!parent || (parent.classList && parent.classList.contains("nr-portrait"))) return;
    var figure = document.createElement("figure");
    var alignCls = alignment ? ("align" + alignment) : "";
    figure.className = "nr-portrait" + (alignCls ? (" " + alignCls) : "");
    if (img.style && img.style.width) {
      figure.style.width = img.style.width;
      img.style.width = "100%";
    }
    img.classList.remove("alignleft", "alignright", "aligncenter", "alignnone");
    parent.insertBefore(figure, img);
    figure.appendChild(img);
  }

  var origPrintImage = window.printImage;
  if (typeof origPrintImage === "function") {
    window.printImage = function (source, alignment, alt, invert) {
      var res = origPrintImage.apply(this, arguments);
      var textEl = document.getElementById("text");
      var last = textEl ? textEl.lastElementChild : null;
      if (last && last.tagName === "IMG") {
        var cleanSrc = typeof source === "string" ? source.split("?")[0] : "";
        if (invert) {
          if (/(?:^|\/)chap_[^/]+\.png$/i.test(cleanSrc)) {
            textEl.appendChild(makeChapterSeparator());
          }
        } else {
          wrapPortrait(last, alignment);
        }
      }
      return res;
    };
  }

  var origPrintOptions = window.printOptions;
  if (typeof origPrintOptions === "function") {
    window.printOptions = function () {
      var res = origPrintOptions.apply(this, arguments);
      syncAnimClass();
      syncChoices();
      return res;
    };
  }

  if (typeof document.addEventListener === "function") {
    document.addEventListener("change", function (ev) {
      if (ev && ev.target && ev.target.type === "radio") {
        syncChoices();
      }
    });
    document.addEventListener("click", function (ev) {
      if (ev && ev.target && ev.target.closest && ev.target.closest(".choice")) {
        setTimeout(syncChoices, 0);
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (!ev) return;
      var k = ev.key;
      if (k === "j" || k === "J" || k === "k" || k === "K" ||
          k === "ArrowUp" || k === "ArrowDown" || (k >= "1" && k <= "9")) {
        setTimeout(syncChoices, 0);
      }
    });
    document.addEventListener("keyup", function (ev) {
      if (!ev) return;
      var k = ev.key;
      if (k === "j" || k === "J" || k === "k" || k === "K" ||
          k === "ArrowUp" || k === "ArrowDown" || (k >= "1" && k <= "9")) {
        syncChoices();
      }
    });
  }

  function initThemeDom() {
    clearBootClass();
    syncAnimClass();
    syncChoices();
    przetworzMowe();
    if (document.body && typeof MutationObserver !== "undefined") {
      new MutationObserver(zaplanujMowe).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThemeDom);
  } else {
    initThemeDom();
  }

  window.nrMowaZakresy = zakresyMowy;
})();
