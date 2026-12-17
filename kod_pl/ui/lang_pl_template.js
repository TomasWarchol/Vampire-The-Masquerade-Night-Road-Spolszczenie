/* Dwujęzyczna nakładka ChoiceScript (PL / EN) dla Vampire: The Masquerade — Night Road */
(function () {
  "use strict";

  var STORAGE_KEY = "nr_lang";
  var NR_PL_VERSION = "1.3";
  window.nrPlVersion = NR_PL_VERSION;
  var NR_PL_IMAGES = /*__NR_PL_IMAGES__*/[];
  var NR_PL_IMAGE_MAP = {};
  for (var idx = 0; idx < NR_PL_IMAGES.length; idx++) {
    NR_PL_IMAGE_MAP[NR_PL_IMAGES[idx]] = true;
  }
  var NR_PL_DEFAULTS = /*__NR_PL_DEFAULTS__*/{};
  var NR_PL_EN_MIGRATIONS = /*__NR_PL_EN_MIGRATIONS__*/{};
  var NR_PL_ACHIEVEMENTS = /*__NR_PL_ACHIEVEMENTS__*/{};

  function getSavedLang() {
    try {
      var saved = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "pl") return saved;
    } catch (e) {}
    return "pl";
  }

  function saveLang(lang) {
    try {
      if (window.localStorage) window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {}
  }

  window.nrLang = getSavedLang();

  if (typeof Scene !== "undefined") {
    Scene.baseUrl = (window.nrLang === "en") ? "scenes_en" : "scenes";
  }

  if (window.nrLang === "pl" && window.nav && window.nav.achievements) {
    for (var achId in NR_PL_ACHIEVEMENTS) {
      if (!Object.prototype.hasOwnProperty.call(NR_PL_ACHIEVEMENTS, achId)) continue;
      var achPl = NR_PL_ACHIEVEMENTS[achId];
      var achTarget = window.nav.achievements[achId];
      if (!achTarget) continue;
      achTarget.title = achPl.title;
      achTarget.preEarnedDescription = achPl.pre;
      achTarget.earnedDescription = achPl.earned;
    }
  }

  function ensurePlDefaults(target) {
    if (!target) return;
    for (var key in NR_PL_DEFAULTS) {
      if (!Object.prototype.hasOwnProperty.call(NR_PL_DEFAULTS, key)) continue;
      if (typeof target[key] === "undefined" || target[key] === null) {
        target[key] = NR_PL_DEFAULTS[key];
      }
    }
    for (var zm in NR_PL_EN_MIGRATIONS) {
      if (!Object.prototype.hasOwnProperty.call(NR_PL_EN_MIGRATIONS, zm)) continue;
      var entry = NR_PL_EN_MIGRATIONS[zm];
      if (target[zm] !== entry.en) continue;
      var repairedAny = false;
      var hasPlForm = false;
      var rodzKey = zm + "_rodz";
      for (var varName in entry.pl) {
        if (!Object.prototype.hasOwnProperty.call(entry.pl, varName) || varName === rodzKey) continue;
        if (target[varName] === entry.en) {
          target[varName] = entry.pl[varName];
          repairedAny = true;
        }
        if (target[varName] === entry.pl[varName]) {
          hasPlForm = true;
        }
      }
      if (Object.prototype.hasOwnProperty.call(entry.pl, rodzKey) &&
          target[rodzKey] === 1 && entry.pl[rodzKey] !== 1 &&
          (repairedAny || hasPlForm)) {
        target[rodzKey] = entry.pl[rodzKey];
      }
    }
  }

  ensurePlDefaults(window.stats);
  if (window.nav && window.nav.startingStats) {
    ensurePlDefaults(window.nav.startingStats);
  }
  if (typeof SceneNavigator !== "undefined" && SceneNavigator.prototype &&
      typeof SceneNavigator.prototype.repairStats === "function") {
    var origRepairStats = SceneNavigator.prototype.repairStats;
    SceneNavigator.prototype.repairStats = function (stats) {
      var res = origRepairStats.apply(this, arguments);
      ensurePlDefaults(stats);
      return res;
    };
  }

  var PL_BUTTONS = {
    "Next": "Dalej",
    "Next Chapter": "Następny rozdział",
    "Play Again": "Zagraj ponownie",
    "Restart": "Zacznij od nowa",
    "Return to the Game": "Wróć do gry",
    "Try Again": "Spróbuj ponownie",
    "Restore Purchases": "Przywróć zakupy",
    "Buy It Now": "Kup pełną wersję"
  };

  var PL_OPTIONS = {
    "Return to the game.": "Wróć do gry.",
    "Quit the game.": "Wyjdź z gry.",
    "View achievements.": "Zobacz osiągnięcia.",
    "Restart the game.": "Zacznij grę od nowa.",
    "Change settings.": "Ustawienia.",
    "Play more games like this.": "Zagraj w więcej podobnych gier.",
    "Show keyboard shortcuts.": "Pokaż skróty klawiszowe.",
    "View the credits.": "Zobacz autorów i podziękowania.",
    "Cancel.": "Anuluj.",
    "Make the text bigger.": "Powiększ tekst.",
    "Make the text smaller.": "Pomniejsz tekst.",
    "Reset the text to its original size.": "Przywróć domyślny rozmiar tekstu.",
    "Use a serif font.": "Użyj czcionki szeryfowej.",
    "Use a sans-serif font.": "Użyj czcionki bezszeryfowej.",
    "Use a dyslexia-friendly font.": "Użyj czcionki dla dyslektyków.",
    "Use a black background.": "Klasyczne: czarne tło.",
    "Use a sepia background.": "Klasyczne: tło w odcieniu sepii.",
    "Use a white background.": "Klasyczne: białe tło.",
    "Don't animate between pages.": "Wyłącz animację przejść.",
    "Animate between pages.": "Włącz animację przejść.",
    "Disable touch slide controls.": "Wyłącz gesty przesuwania.",
    "Enable touch slide controls.": "Włącz gesty przesuwania.",
    "Report a bug.": "Zgłoś błąd.",
    "Share this game with friends.": "Udostępnij grę znajomym.",
    "Email me when new games are available.": "Powiadamiaj o nowych grach.",
    "Sign out.": "Wyloguj się."
  };

  function translateStaticHtml() {
    if (window.nrLang !== "pl") return;
    var author = document.getElementById("author");
    if (author && /^\s*by\s+/i.test(author.textContent || "")) {
      author.textContent = author.textContent.replace(/^\s*by\s+/i, "autor: ");
    }
    var aboutLink = document.getElementById("aboutLink");
    if (aboutLink) aboutLink.textContent = "O grze";
    var subscribeLink = document.getElementById("subscribeLink");
    if (subscribeLink) subscribeLink.textContent = "Subskrybuj";
    var emailUs = document.getElementById("emailUs");
    if (emailUs) {
      var support = document.getElementById("supportEmail");
      var href = support ? support.getAttribute("href") : "mailto:support-nightroad@choiceofgames.com";
      var addr = support ? support.textContent : "support-nightroad@choiceofgames.com";
      emailUs.innerHTML = 'Pytania lub uwagi? Napisz do nas: <a id="supportEmail" href="' + href + '">' + addr + "</a>";
    }
    var dlg = document.getElementById("keyboardShortcuts");
    if (dlg) {
      var hdr = dlg.querySelector("header span");
      if (hdr) hdr.textContent = "Skróty klawiszowe";
      var labelMap = {
        "Scroll Down": "Przewiń w dół",
        "Scroll Up": "Przewiń w górę",
        "Next Option": "Następna opcja",
        "Previous Option": "Poprzednia opcja",
        "Next (Press and Hold)": "Dalej (przytrzymaj)",
        "Jump to Option": "Przejdź do opcji",
        "Show Stats": "Statystyki",
        "Menu": "Menu",
        "Show Shortcuts": "Pokaż skróty"
      };
      var cells = dlg.querySelectorAll(".table > div");
      for (var i = 0; i < cells.length; i++) {
        var txt = (cells[i].textContent || "").trim();
        if (labelMap[txt]) cells[i].textContent = labelMap[txt];
      }
    }
  }

  function translateButtonTitlesDom() {
    if (window.nrLang !== "pl") return;
    var statsBtn = document.getElementById("statsButton");
    if (statsBtn) {
      if (statsBtn.getAttribute("data-return") || statsBtn.innerHTML === "Return to the Game") {
        statsBtn.innerHTML = "Wróć do gry";
      } else if (statsBtn.innerHTML === "Show Stats") {
        statsBtn.innerHTML = "Statystyki";
      }
    }
    var menuBtn = document.getElementById("menuButton");
    if (menuBtn) {
      if (menuBtn.getAttribute("data-return") || menuBtn.innerHTML === "Return to the Game") {
        menuBtn.innerHTML = "Wróć do gry";
      }
    }
    var achBtn = document.getElementById("achievementsButton");
    if (achBtn) {
      if (achBtn.getAttribute("data-return") || achBtn.innerHTML === "Return to the Game") {
        achBtn.innerHTML = "Wróć do gry";
      } else if (achBtn.innerHTML === "Achievements") {
        achBtn.innerHTML = "Osiągnięcia";
      }
    }
    var bugBtn = document.getElementById("bugButton");
    if (bugBtn && bugBtn.innerHTML === "Report Bug") {
      bugBtn.innerHTML = "Zgłoś błąd";
    }
    var btns = document.querySelectorAll("button");
    for (var b = 0; b < btns.length; b++) {
      var bt = (btns[b].textContent || "").trim();
      if (PL_BUTTONS[bt]) btns[b].textContent = PL_BUTTONS[bt];
    }
    var ps = document.querySelectorAll("#text p, #main p");
    for (var pi = 0; pi < ps.length; pi++) {
      var pHtml = ps[pi].innerHTML || "";
      if (pHtml.indexOf("already purchased") !== -1 && pHtml.indexOf("restore purchases") !== -1) {
        ps[pi].innerHTML = pHtml
          .replace(/If you've already purchased,\s*click here to\s*/i, "Jeśli już kupiłeś grę, kliknij tutaj, aby ")
          .replace(/>restore purchases</i, ">przywrócić zakupy<");
      }
    }
  }

  function odmienPl(n, poj, mianMn, dopMn) {
    var absN = Math.abs(Math.round(n));
    if (absN === 1) return poj;
    var mod100 = absN % 100;
    var mod10 = absN % 10;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return mianMn;
    return dopMn;
  }

  function escapeAchievementHtml(txt) {
    return String(txt)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatAchievementDesc(txt) {
    return escapeAchievementHtml(txt)
      .replace(/\[b\]/g, "<b>")
      .replace(/\[\/b\]/g, "</b>")
      .replace(/\[i\]/g, "<i>")
      .replace(/\[\/i\]/g, "</i>");
  }

  function switchLanguageAndReload() {
    var nextLang = (window.nrLang === "en") ? "pl" : "en";
    saveLang(nextLang);
    window.cachedResults = {};
    window.location.reload();
  }

  var origPrintImage = window.printImage;
  if (typeof origPrintImage === "function") {
    window.printImage = function (source, alignment, alt, invert) {
      var mapped = source;
      var clean = "";
      var isPlHiDpi = false;
      if (window.nrLang === "pl" && typeof source === "string") {
        clean = source.split("?")[0];
        if (NR_PL_IMAGE_MAP[clean]) {
          mapped = "img_pl/" + clean;
          isPlHiDpi = true;
        }
      }
      var res = origPrintImage.call(this, mapped, alignment, alt, invert);
      if (isPlHiDpi) {
        var textEl = document.getElementById("text");
        var lastImg = textEl ? textEl.lastElementChild : null;
        if (lastImg && lastImg.tagName === "IMG") {
          var z = (typeof window.getZoomFactor === "function") ? window.getZoomFactor() : 1;
          var baseW = /(?:^|\/)chap_[^/]+\.png$/i.test(clean) ? 440 : 400;
          lastImg.style.width = Math.round(baseW * z) + "px";
          lastImg.style.maxWidth = "100%";
          lastImg.style.height = "auto";
        }
      }
      return res;
    };
  }

  var origSetButtonTitles = window.setButtonTitles;
  if (typeof origSetButtonTitles === "function") {
    window.setButtonTitles = function () {
      var res = origSetButtonTitles.apply(this, arguments);
      translateButtonTitlesDom();
      return res;
    };
  }

  var origPrintFooter = window.printFooter;
  if (typeof origPrintFooter === "function") {
    window.printFooter = function () {
      var res = origPrintFooter.apply(this, arguments);
      translateButtonTitlesDom();
      return res;
    };
  }

  var origShowMenu = window.showMenu;
  if (typeof origShowMenu === "function") {
    window.showMenu = function () {
      var res = origShowMenu.apply(this, arguments);
      translateButtonTitlesDom();
      return res;
    };
  }

  var origShowAchievements = window.showAchievements;
  if (typeof origShowAchievements === "function") {
    window.showAchievements = function () {
      var res = origShowAchievements.apply(this, arguments);
      translateButtonTitlesDom();
      return res;
    };
  }

  var origPrintAchievements = window.printAchievements;
  if (typeof origPrintAchievements === "function") {
    window.printAchievements = function (target) {
      if (window.nrLang !== "pl") {
        return origPrintAchievements.call(this, target);
      }
      translateButtonTitlesDom();
      var unlockedBuffer = [];
      var lockedBuffer = [];
      var achievedCount = 0;
      var hiddenCount = 0;
      var score = 0;
      var totalScore = 0;
      var achList = (window.nav && window.nav.achievementList) ? window.nav.achievementList : [];
      var achMap = (window.nav && window.nav.achievements) ? window.nav.achievements : {};
      var achievedMap = (window.nav && window.nav.achieved) ? window.nav.achieved : {};
      var totalAchievements = achList.length;

      for (var i = 0; i < totalAchievements; i++) {
        var name = achList[i];
        var achievement = achMap[name];
        if (!achievement) continue;
        var points = achievement.points || 0;
        totalScore += points;
        var buffer;
        var description;
        if (achievedMap[name]) {
          achievedCount++;
          score += points;
          buffer = unlockedBuffer;
          description = achievement.earnedDescription;
        } else if (achievement.visible) {
          buffer = lockedBuffer;
          description = achievement.preEarnedDescription;
        } else {
          hiddenCount++;
          continue;
        }
        if (buffer.length) buffer.push("<br>");
        buffer.push("<b>" + escapeAchievementHtml(achievement.title) + ":</b> ");
        buffer.push(formatAchievementDesc(description));
        buffer.push(" (" + points + " " + odmienPl(points, "punkt", "punkty", "punktów") + ")");
      }

      var buffer;
      var totalAchWord = odmienPl(totalAchievements, "osiągnięcie", "osiągnięcia", "osiągnięć");
      var totalPtsWord = odmienPl(totalScore, "punktu", "punktów", "punktów");
      var hiddenWord = odmienPl(hiddenCount, "ukryte osiągnięcie", "ukryte osiągnięcia", "ukrytych osiągnięć");

      if (achievedCount === 0) {
        var leadZero = "Nie udało ci się jeszcze odblokować żadnego osiągnięcia. ";
        if (hiddenCount === 0) {
          buffer = ["<p>" + leadZero + "Do zdobycia jest " + totalAchievements + " " + totalAchWord + " o łącznej wartości " + totalScore + " " + totalPtsWord + ".</p>"];
        } else if (hiddenCount === totalAchievements) {
          buffer = ["<p>" + leadZero + "Do zdobycia jest " + totalAchievements + " " + hiddenWord + " o łącznej wartości " + totalScore + " " + totalPtsWord + ".</p>"];
        } else {
          buffer = ["<p>" + leadZero + "Do zdobycia jest " + totalAchievements + " " + totalAchWord + " (w tym " + hiddenCount + " " + odmienPl(hiddenCount, "ukryte", "ukryte", "ukrytych") + ") o łącznej wartości " + totalScore + " " + totalPtsWord + ".</p>"];
        }
        if (lockedBuffer.length) {
          buffer.push("<p>" + lockedBuffer.join("") + "</p>");
        }
      } else if (score === totalScore) {
        var perfPtsWord = odmienPl(score, "punktu", "punktów", "punktów");
        buffer = ["<p>Gratulacje! Masz już wszystkie " + totalAchievements + " " + totalAchWord + " i komplet " + score + " " + perfPtsWord + ".</p>"];
        if (unlockedBuffer.length) {
          buffer.push("<p>" + unlockedBuffer.join("") + "</p>");
        }
      } else {
        buffer = ["<p>Odblokowane osiągnięcia: " + achievedCount + " z " + totalAchievements + " (" + score + " z " + totalScore + " " + totalPtsWord + ").</p>"];
        if (unlockedBuffer.length) {
          buffer.push("<p>" + unlockedBuffer.join("") + "</p>");
        }
        var remaining = totalAchievements - achievedCount;
        var remAchWord = odmienPl(remaining, "osiągnięcie", "osiągnięcia", "osiągnięć");
        if (remaining === hiddenCount) {
          buffer.push("<p>Pozostało do odblokowania: " + remaining + " " + odmienPl(remaining, "ukryte osiągnięcie", "ukryte osiągnięcia", "ukrytych osiągnięć") + ".</p>");
        } else if (hiddenCount > 0) {
          buffer.push("<p>Pozostało do odblokowania: " + remaining + " " + remAchWord + " (w tym " + hiddenCount + " " + odmienPl(hiddenCount, "ukryte", "ukryte", "ukrytych") + ").</p>");
        } else {
          buffer.push("<p>Pozostało do odblokowania: " + remaining + " " + remAchWord + ".</p>");
        }
        if (lockedBuffer.length) {
          buffer.push("<p>" + lockedBuffer.join("") + "</p>");
        }
      }
      if (target) target.innerHTML = buffer.join("");
    };
  }

  if (window.alertify && typeof window.alertify.log === "function") {
    var origAlertifyLog = window.alertify.log;
    window.alertify.log = function (html) {
      if (window.nrLang === "pl" && typeof html === "string" && html.indexOf("<b>Achievement: ") === 0) {
        html = "<b>Osiągnięcie: " + html.slice("<b>Achievement: ".length);
      }
      return origAlertifyLog.call(this, html);
    };
  }

  var origChangeAuthor = window.changeAuthor;
  if (typeof origChangeAuthor === "function") {
    window.changeAuthor = function (author) {
      if (window.nrLang === "pl" && typeof author === "string" && author.indexOf("or: ") === 0) {
        author = author.slice(4);
      }
      return origChangeAuthor.call(this, author);
    };
  }

  var origPrintButton = window.printButton;
  if (typeof origPrintButton === "function") {
    window.printButton = function (name, parent, isSubmit, code) {
      if (window.nrLang === "pl" && typeof name === "string" && Object.prototype.hasOwnProperty.call(PL_BUTTONS, name)) {
        name = PL_BUTTONS[name];
      }
      return origPrintButton.call(this, name, parent, isSubmit, code);
    };
  }

  window.nrSettingsInjectors = window.nrSettingsInjectors || [];
  window.nrRegisterSettingsOption = function (fn, priority) {
    if (typeof fn !== "function") return;
    window.nrSettingsInjectors.push({ fn: fn, priority: typeof priority === "number" ? priority : 50 });
    window.nrSettingsInjectors.sort(function (a, b) { return a.priority - b.priority; });
  };

  var inSettingsMenu = false;
  var origTextOptionsMenu = window.textOptionsMenu;
  if (typeof origTextOptionsMenu === "function") {
    window.textOptionsMenu = function (categories) {
      inSettingsMenu = true;
      return origTextOptionsMenu.apply(this, arguments);
    };
  }

  var origPrintOptions = window.printOptions;
  if (typeof origPrintOptions === "function") {
    window.printOptions = function (groups, options, callback) {
      translateButtonTitlesDom();
      var list = Array.isArray(options) ? options.slice() : options;
      var looksLikeSettings = inSettingsMenu || (
        Array.isArray(list) && list.some(function (o) {
          return o && (o.bigger || o.color || o.family);
        })
      );

      if (looksLikeSettings && Array.isArray(list)) {
        inSettingsMenu = false;
        var toggleLabel = (window.nrLang === "pl")
          ? "Język gry: Polski — przełącz na angielski (English)"
          : "Language: English — switch to Polish (Polski)";
        var toggleOption = { name: toggleLabel, group: "choice", nrToggleLang: true };
        var insertAt = (list.length > 0 && list[0] && list[0].resume) ? 1 : 0;
        list.splice(insertAt, 0, toggleOption);
        insertAt += 1;

        if (Array.isArray(window.nrSettingsInjectors) && window.nrSettingsInjectors.length) {
          for (var injIdx = 0; injIdx < window.nrSettingsInjectors.length; injIdx++) {
            var entry = window.nrSettingsInjectors[injIdx];
            if (!entry || typeof entry.fn !== "function") continue;
            var added = entry.fn(list, insertAt, window.nrLang);
            if (typeof added === "number" && added > 0) {
              insertAt += added;
            }
          }
        }
      }

      if (window.nrLang === "pl" && Array.isArray(list)) {
        for (var i = 0; i < list.length; i++) {
          var item = list[i];
          if (item && typeof item.name === "string" && Object.prototype.hasOwnProperty.call(PL_OPTIONS, item.name)) {
            list[i] = Object.assign({}, item, { name: PL_OPTIONS[item.name] });
          }
        }
      }

      var textEl = document.getElementById("text");
      if (textEl) {
        if (looksLikeSettings) {
          textEl.innerHTML = (window.nrLang === "pl")
            ? "<p>Zmień ustawienia gry (język, wygląd, panele boczne, czcionkę, tło).</p><p style=\"font-size:0.85em;opacity:0.75;margin-top:-0.4em;\">Wersja spolszczenia: <strong>v" + NR_PL_VERSION + "</strong></p>"
            : "<p>Change the game's appearance.</p><p style=\"font-size:0.85em;opacity:0.75;margin-top:-0.4em;\">Polish localization: <strong>v" + NR_PL_VERSION + "</strong></p>";
        } else if (window.nrLang === "pl" && textEl.innerHTML === "Start over from the beginning?") {
          textEl.innerHTML = "Zacząć grę od początku?";
        }
      }

      var wrappedCallback = callback;
      if (typeof callback === "function") {
        wrappedCallback = function (selected) {
          if (selected && selected.nrToggleLang) {
            switchLanguageAndReload();
            return;
          }
          if (selected && typeof selected.nrCustomAction === "function") {
            var actionResult = selected.nrCustomAction();
            if (actionResult !== false && typeof window.textOptionsMenu === "function") {
              window.textOptionsMenu();
            }
            return;
          }
          return callback.apply(this, arguments);
        };
      }

      return origPrintOptions.call(this, groups, list, wrappedCallback);
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      translateStaticHtml();
      translateButtonTitlesDom();
    });
  } else {
    translateStaticHtml();
    translateButtonTitlesDom();
  }
})();
