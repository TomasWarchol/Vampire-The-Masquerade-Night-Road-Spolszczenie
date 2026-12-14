/* Minimalistyczne, zwijane panele boczne V5 (Stan / Cechy) — wyłącznie do odczytu z window.stats */
(function () {
  "use strict";

  var KEY_LEFT = "nr_hud_left_open";
  var KEY_RIGHT = "nr_hud_right_open";
  var KEY_ALL_SKILLS = "nr_hud_all_skills";
  var KEY_ENABLED = "nr_hud_enabled";

  var TEXTS = {
    pl: {
      leftTab: "Stan",
      rightTab: "Cechy",
      leftTitle: "Stan postaci",
      rightTitle: "Karta postaci",
      creationHint: "Kreacja postaci w toku",
      secStatus: "Stan",
      secResources: "Zasoby i trasa",
      secRelations: "Relacje",
      secConvictions: "Przekonania",
      convLabelOne: "Przekonanie",
      convLabelMany: "Przekonania",
      secAttrs: "Atrybuty",
      secSkills: "Umiejętności",
      secDiscs: "Dyscypliny",
      grpPhysical: "Fizyczne",
      grpSocial: "Społeczne",
      grpMental: "Umysłowe",
      btnAll: "Wszystkie",
      btnTrained: "Rozwinięte",
      noDiscs: "Brak rozwiniętych",
      genFmt: "{g}. pokolenie",
      hunger: "Głód",
      wounds: "Rany",
      willpower: "Siła woli",
      humanity: "Człowieczeństwo",
      masquerade: "Maskarada",
      wealth: "Majątek",
      xp: "PD",
      car: "Pojazd",
      carDmg: "Uszkodzenia auta",
      haven: "Schronienie",
      ghoul: "Ghul",
      wolf: "Lobo",
      warnDistract: "Głód rozprasza uwagę",
      warnNoBlood: "Brak Krwi na Dyscypliny",
      warnCritical: "Stan krytyczny",
      warnAgg: "Poważne obrażenia",
      relCamarilla: "Camarilla",
      relJulian: "Julian",
      relSI: "Druga Inkwizycja",
      relTerrible: "Fatalna",
      relPoor: "Słaba",
      relGood: "Dobra",
      relGreat: "Bardzo dobra",
      relExcellent: "Znakomita",
      siNegligible: "Znikoma",
      siLow: "Niska",
      siModerate: "Umiarkowana",
      siHigh: "Wysoka",
      siExtreme: "Ekstremalna",
      mastered: "opanowana",
      miniClickHint: "Kliknij, aby otworzyć panel Stanu",
      optHudOn: "Panele boczne V5: Włączone — wyłącz",
      optHudOff: "Panele boczne V5: Wyłączone — włącz"
    },
    en: {
      leftTab: "Status",
      rightTab: "Traits",
      leftTitle: "Character Status",
      rightTitle: "Character Sheet",
      creationHint: "Character creation in progress",
      secStatus: "Status",
      secResources: "Gear & Status",
      secRelations: "Relationships",
      secConvictions: "Convictions",
      convLabelOne: "Conviction",
      convLabelMany: "Convictions",
      secAttrs: "Attributes",
      secSkills: "Skills",
      secDiscs: "Disciplines",
      grpPhysical: "Physical",
      grpSocial: "Social",
      grpMental: "Mental",
      btnAll: "All",
      btnTrained: "Trained",
      noDiscs: "None learned",
      genFmt: "{g}th gen.",
      hunger: "Hunger",
      wounds: "Wounds",
      willpower: "Willpower",
      humanity: "Humanity",
      masquerade: "Masquerade",
      wealth: "Wealth",
      xp: "XP",
      car: "Vehicle",
      carDmg: "Vehicle Damage",
      haven: "Haven",
      ghoul: "Ghoul",
      wolf: "Lobo",
      warnDistract: "Hunger distracts you",
      warnNoBlood: "No Blood for Disciplines",
      warnCritical: "Critically wounded",
      warnAgg: "Aggravated damage",
      relCamarilla: "Camarilla",
      relJulian: "Julian",
      relSI: "Second Inquisition",
      relTerrible: "Terrible",
      relPoor: "Poor",
      relGood: "Good",
      relGreat: "Great",
      relExcellent: "Excellent",
      siNegligible: "Negligible",
      siLow: "Low",
      siModerate: "Moderate",
      siHigh: "High",
      siExtreme: "Extreme",
      mastered: "Mastered",
      miniClickHint: "Click to open Status sidebar",
      optHudOn: "V5 Sidebars: On — turn off",
      optHudOff: "V5 Sidebars: Off — turn on"
    }
  };

  var ATTR_GROUPS = [
    {
      groupKey: "grpPhysical",
      groupClass: "nr-grp-phys",
      items: [
        ["strength", "Siła", "Strength"],
        ["dexterity", "Zręczność", "Dexterity"],
        ["stamina", "Kondycja", "Stamina"]
      ]
    },
    {
      groupKey: "grpSocial",
      groupClass: "nr-grp-soc",
      items: [
        ["charisma", "Charyzma", "Charisma"],
        ["manipulation", "Manipulacja", "Manipulation"],
        ["composure", "Opanowanie", "Composure"]
      ]
    },
    {
      groupKey: "grpMental",
      groupClass: "nr-grp-ment",
      items: [
        ["intelligence", "Inteligencja", "Intelligence"],
        ["wits", "Spryt", "Wits"],
        ["resolve", "Determinacja", "Resolve"]
      ]
    }
  ];

  var SKILL_ITEMS = [
    ["athletics", "Wysportowanie", "Athletics"],
    ["clandestine", "Skrytość", "Clandestine"],
    ["combat", "Walka", "Combat"],
    ["drive", "Prowadzenie pojazdów", "Drive"],
    ["firearms", "Strzelanie", "Firearms"],
    ["intimidation", "Zastraszanie", "Intimidation"],
    ["leadership", "Zdolności przywódcze", "Leadership"],
    ["persuasion", "Perswazja", "Persuasion"],
    ["streetwise", "Cwaniactwo", "Streetwise"],
    ["subterfuge", "Przebiegłość", "Subterfuge"],
    ["academics", "Wykształcenie", "Academics"],
    ["awareness", "Spostrzegawczość", "Awareness"],
    ["investigation", "Śledztwo", "Investigation"],
    ["technology", "Technika", "Technology"],
    ["survival", "Sztuka przetrwania", "Survival"]
  ];

  var DISC_ITEMS = [
    ["animalism", "Animalizm", "Animalism"],
    ["auspex", "Nadwrażliwość", "Auspex"],
    ["blood_sorcery", "Magia krwi", "Blood Sorcery"],
    ["celerity", "Przyspieszenie", "Celerity"],
    ["chimerstry", "Chimeria", "Chimerstry", true],
    ["dominate", "Dominacja", "Dominate"],
    ["fortitude", "Odporność", "Fortitude"],
    ["oblivion", "Niepamięć", "Oblivion"],
    ["obfuscate", "Niewidoczność", "Obfuscate"],
    ["potence", "Potencja", "Potence"],
    ["presence", "Prezencja", "Presence"],
    ["protean", "Transformacja", "Protean"]
  ];

  var CONV_AXES = [
    ["bravo", "Chroń słabych", "Rządź słabymi", "Protect the Weak", "Rule the Weak"],
    ["penitent", "Dbaj o przetrwanie", "Żałuj za grzechy", "Perpetuate Existence", "Regret Your Sins"],
    ["traditionalist", "Sprzeciwiaj się Tradycjom", "Szanuj Tradycje", "Defy Traditions", "Respect Traditions"],
    ["materialist", "Wyższy cel", "Luksus i wygoda", "Higher Purpose", "Luxury & Comfort"]
  ];

  var CONV_QUOTES = [
    ["bravo_conviction", "„Silni muszą rządzić słabymi”", "\"The strong must rule the weak\""],
    ["caregiver_conviction", "„Silni muszą chronić słabych”", "\"The strong must protect the weak\""],
    ["penitent_conviction", "„Spokrewnieni powinni ograniczać swoje zbrodnie do minimum”", "\"Kindred should minimize their crimes\""],
    ["survivor_conviction", "„Spokrewnieni powinni robić wszystko, co konieczne, by przetrwać”", "\"Kindred should do what they must to survive\""],
    ["traditionalist_conviction", "„Tradycje zapewniają nam bezpieczeństwo”", "\"The Traditions keep us safe\""],
    ["rebel_conviction", "„Tradycje to narzędzia zniewolenia i kontroli”", "\"The Traditions are tools of slavery and control\""],
    ["materialist_conviction", "„Warto dążyć do bogactwa i wygody”", "\"Wealth and comfort are worthy pursuits\""],
    ["visionary_conviction", "„Lepszy świat dla Spokrewnionych jest możliwy”", "\"A better world for Kindred is possible\""]
  ];

  function readBool(key, fallback) {
    try {
      var val = window.localStorage && window.localStorage.getItem(key);
      if (val === "1" || val === "true") return true;
      if (val === "0" || val === "false") return false;
    } catch (e) {}
    return fallback;
  }

  function writeBool(key, val) {
    try {
      if (window.localStorage) window.localStorage.setItem(key, val ? "1" : "0");
    } catch (e) {}
  }

  function defaultOpen() {
    return typeof window.innerWidth === "number" ? window.innerWidth >= 1320 : false;
  }

  var state = {
    enabled: readBool(KEY_ENABLED, true),
    leftOpen: readBool(KEY_LEFT, defaultOpen()),
    rightOpen: readBool(KEY_RIGHT, defaultOpen()),
    allSkills: readBool(KEY_ALL_SKILLS, false),
    rafPending: false,
    leftEl: null,
    rightEl: null,
    leftBody: null,
    rightBody: null,
    miniEl: null
  };

  function applyEnabledRootClass() {
    if (document.documentElement) {
      document.documentElement.classList.toggle("nr-hud-disabled", !state.enabled);
    }
  }
  applyEnabledRootClass();

  function getLang() {
    return window.nrLang === "en" ? "en" : "pl";
  }

  function num(stats, key, fallback) {
    var v = stats[key];
    if (typeof v === "number" && !isNaN(v)) return v;
    var n = Number(v);
    return (v !== "" && v !== null && typeof v !== "undefined" && !isNaN(n)) ? n : fallback;
  }

  function clamp(val, min, max) {
    if (val < min) return min;
    if (val > max) return max;
    return val;
  }

  function validStr(val) {
    return typeof val === "string" && val.trim() !== "" && val !== "undetermined";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderMarks(filled, total, clsName, filledCls) {
    var f = clamp(Math.round(filled), 0, Math.max(0, Math.round(total)));
    var t = Math.max(0, Math.round(total));
    var out = "";
    for (var i = 0; i < t; i++) {
      out += '<span class="' + clsName + (i < f ? " " + filledCls : "") + '"></span>';
    }
    return out;
  }

  function renderRow(label, valHtml, dim) {
    return (
      '<div class="nr-hud-row' + (dim ? " is-dim" : "") + '">' +
      '<span class="nr-hud-label">' + escapeHtml(label) + "</span>" +
      valHtml +
      "</div>"
    );
  }

  function renderTextRow(label, text, extraClass) {
    var cls = "nr-hud-textval" + (extraClass ? " " + extraClass : "");
    return renderRow(
      label,
      '<span class="' + cls + '" title="' + escapeHtml(text) + '">' + escapeHtml(text) + "</span>",
      false
    );
  }

  function evalFactionRel(score, relStr, t) {
    if (relStr === "hostile") return { dots: 0, label: t.relTerrible, tone: "bad" };
    if (score > 80 && relStr === "friendly") return { dots: 5, label: t.relExcellent, tone: "good" };
    if (score > 60 && relStr === "friendly") return { dots: 4, label: t.relGreat, tone: "good" };
    if (score > 60) return { dots: 3, label: t.relGood, tone: "good" };
    if (score > 40) return { dots: 2, label: t.relPoor, tone: "mid" };
    return { dots: 1, label: t.relTerrible, tone: "bad" };
  }

  function evalSiHostility(si, t) {
    if (si < 20) return { boxes: 5, label: t.siExtreme, tone: "bad" };
    if (si < 40) return { boxes: 4, label: t.siHigh, tone: "bad" };
    if (si < 60) return { boxes: 3, label: t.siModerate, tone: "mid" };
    if (si < 80) return { boxes: 2, label: t.siLow, tone: "mid" };
    return { boxes: 0, label: t.siNegligible, tone: "good" };
  }

  function evalAxisDots(val) {
    if (val < 20) return { left: 3, right: 0 };
    if (val < 30) return { left: 2, right: 0 };
    if (val < 40) return { left: 1, right: 0 };
    if (val > 80) return { left: 0, right: 3 };
    if (val > 70) return { left: 0, right: 2 };
    if (val > 60) return { left: 0, right: 1 };
    return { left: 0, right: 0 };
  }

  function renderAxisScale(dots) {
    var out = "";
    for (var i = 0; i < 3; i++) {
      var lFilled = i >= (3 - dots.left);
      out += '<span class="nr-dot' + (lFilled ? " filled-conv" : "") + '"></span>';
    }
    out += '<span class="nr-conv-mid" aria-hidden="true">|</span>';
    for (var j = 0; j < 3; j++) {
      var rFilled = j < dots.right;
      out += '<span class="nr-dot' + (rFilled ? " filled-conv" : "") + '"></span>';
    }
    return out;
  }

  function renderLeft(stats, t, lang) {
    var nameKnown = validStr(stats.name);
    var clanKnown = validStr(stats.clan);
    var title = nameKnown ? stats.name : t.leftTitle;
    var subParts = [];
    if (clanKnown) {
      subParts.push(stats.clan);
      var gen = num(stats, "generation", 0);
      if (gen > 0) subParts.push(t.genFmt.replace("{g}", String(gen)));
    }

    var html = '<div class="nr-hud-header">';
    html += '<div class="nr-hud-title">' + escapeHtml(title) + "</div>";
    if (subParts.length) {
      html += '<div class="nr-hud-sub">' + escapeHtml(subParts.join(" · ")) + "</div>";
    } else if (!stats.creation_done) {
      html += '<div class="nr-hud-sub">' + escapeHtml(t.creationHint) + "</div>";
    }
    html += "</div>";

    if (stats.creation_done) {
      var hunger = clamp(num(stats, "hunger", 1), 0, 5);
      var maxWp = clamp(num(stats, "max_willpower", 0), 0, 10);
      var wp = clamp(num(stats, "willpower", 0), 0, maxWp);
      var maxHp = clamp(num(stats, "max_health", 4), 3, 9);
      var hp = clamp(num(stats, "health", maxHp), 0, maxHp);
      var wounds = maxHp - hp;
      var humanity = clamp(num(stats, "humanity", 4), 0, 5);
      var masqLeft = clamp(num(stats, "masquerade", 3), 0, 3);
      var masqViol = 3 - masqLeft;

      html += '<div class="nr-hud-section nr-sec-status">';
      html += '<div class="nr-hud-sec-head"><span>' + escapeHtml(t.secStatus) + "</span></div>";
      html += renderRow(
        t.hunger,
        '<span class="nr-hud-val">' + renderMarks(hunger, 5, "nr-box", "filled") + "</span>"
      );
      if (hunger >= wp && hunger > 0) {
        html += '<div class="nr-hud-note">' + escapeHtml(hunger > 4 ? t.warnNoBlood : t.warnDistract) + "</div>";
      }
      html += renderRow(
        t.wounds,
        '<span class="nr-hud-val">' + renderMarks(wounds, maxHp, "nr-box", "filled") + "</span>"
      );
      if (hp <= 0) {
        html += '<div class="nr-hud-note">' + escapeHtml(t.warnCritical) + "</div>";
      } else if (stats.agg && hp < maxHp) {
        html += '<div class="nr-hud-note">' + escapeHtml(t.warnAgg) + "</div>";
      }
      html += renderRow(
        t.willpower,
        '<span class="nr-hud-val">' + renderMarks(wp, maxWp, "nr-dot", "filled") + "</span>"
      );
      html += renderRow(
        t.humanity,
        '<span class="nr-hud-val">' + renderMarks(humanity, 5, "nr-dot", "filled") + "</span>"
      );
      html += renderRow(
        t.masquerade,
        '<span class="nr-hud-val">' + renderMarks(masqViol, 3, "nr-box", "filled") + "</span>"
      );
      html += "</div>";
    }

    var resRows = [];
    if (stats.creation_done || num(stats, "xp", 0) > 0) {
      var wealth = Math.max(0, Math.round(num(stats, "wealth", 0)));
      var xp = Math.max(0, Math.round(num(stats, "xp", 0)));
      resRows.push(renderTextRow(t.wealth, "$" + wealth, "nr-hud-amber"));
      resRows.push(renderTextRow(t.xp, String(xp), "nr-hud-amber"));
    }
    if (validStr(stats.car)) {
      resRows.push(renderTextRow(t.car, stats.car));
      var maxCs = clamp(num(stats, "max_car_structure", 0), 0, 7);
      if (maxCs > 0) {
        var cs = clamp(num(stats, "car_structure", maxCs), 0, maxCs);
        resRows.push(
          renderRow(
            t.carDmg,
            '<span class="nr-hud-val">' + renderMarks(maxCs - cs, maxCs, "nr-box", "filled-dark") + "</span>"
          )
        );
      }
    }
    var havenVal = (lang === "pl" && validStr(stats.haven_mian)) ? stats.haven_mian : stats.haven;
    if (validStr(havenVal)) resRows.push(renderTextRow(t.haven, havenVal));
    var ghoulVal = (lang === "pl" && validStr(stats.ghoul_mian)) ? stats.ghoul_mian : stats.ghoul;
    if (validStr(ghoulVal)) resRows.push(renderTextRow(t.ghoul, ghoulVal));
    if (stats.has_wolf && validStr(stats.wolf)) resRows.push(renderTextRow(t.wolf, stats.wolf));

    if (resRows.length) {
      html += '<div class="nr-hud-section nr-sec-resources">';
      html += '<div class="nr-hud-sec-head"><span>' + escapeHtml(t.secResources) + "</span></div>";
      html += resRows.join("");
      html += "</div>";
    }

    var relRows = [];
    if (stats.met_lettow) {
      var cam = evalFactionRel(num(stats, "camarilla", 50), stats.camarilla_rel, t);
      relRows.push(
        renderRow(
          t.relCamarilla,
          '<span class="nr-hud-val">' + renderMarks(cam.dots, 5, "nr-dot", "filled") + "</span>"
        ) +
        '<div class="nr-hud-rel-sub nr-rel-' + cam.tone + '">' + escapeHtml(cam.label) + "</div>"
      );
    }
    if (stats.met_julian) {
      var jul = evalFactionRel(num(stats, "julian", 50), stats.julian_rel, t);
      relRows.push(
        renderRow(
          t.relJulian,
          '<span class="nr-hud-val">' + renderMarks(jul.dots, 5, "nr-dot", "filled") + "</span>"
        ) +
        '<div class="nr-hud-rel-sub nr-rel-' + jul.tone + '">' + escapeHtml(jul.label) + "</div>"
      );
    }
    if (stats.si_mentioned) {
      var siInfo = evalSiHostility(num(stats, "si", 100), t);
      relRows.push(
        renderRow(
          t.relSI,
          '<span class="nr-hud-val">' + renderMarks(siInfo.boxes, 5, "nr-box", "filled") + "</span>"
        ) +
        '<div class="nr-hud-rel-sub nr-rel-' + siInfo.tone + '">' + escapeHtml(siInfo.label) + "</div>"
      );
    }
    if (relRows.length) {
      html += '<div class="nr-hud-section nr-sec-relations">';
      html += '<div class="nr-hud-sec-head"><span>' + escapeHtml(t.secRelations) + "</span></div>";
      html += relRows.join("");
      html += "</div>";
    }

    if (stats.creation_done) {
      var convHtml = '<div class="nr-hud-section nr-sec-convictions">';
      convHtml += '<div class="nr-hud-sec-head"><span>' + escapeHtml(t.secConvictions) + "</span></div>";
      for (var a = 0; a < CONV_AXES.length; a++) {
        var ax = CONV_AXES[a];
        var aval = num(stats, ax[0], 50);
        var adots = evalAxisDots(aval);
        var lLbl = lang === "en" ? ax[3] : ax[1];
        var rLbl = lang === "en" ? ax[4] : ax[2];
        convHtml += '<div class="nr-conv-axis">';
        convHtml += '<div class="nr-conv-poles">';
        convHtml += '<span class="nr-conv-pole nr-conv-pole-l' + (adots.left > 0 ? " is-active" : "") + '">' + escapeHtml(lLbl) + "</span>";
        convHtml += '<span class="nr-conv-pole nr-conv-pole-r' + (adots.right > 0 ? " is-active" : "") + '">' + escapeHtml(rLbl) + "</span>";
        convHtml += "</div>";
        convHtml += '<div class="nr-conv-scale">' + renderAxisScale(adots) + "</div>";
        convHtml += "</div>";
      }
      var activeQuotes = [];
      for (var q = 0; q < CONV_QUOTES.length; q++) {
        var cq = CONV_QUOTES[q];
        if (stats[cq[0]]) {
          activeQuotes.push('<div class="nr-conv-quote">' + escapeHtml(lang === "en" ? cq[2] : cq[1]) + "</div>");
        }
      }
      if (activeQuotes.length) {
        var qTitle = activeQuotes.length === 1 ? t.convLabelOne : t.convLabelMany;
        convHtml += '<div class="nr-conv-quotes">';
        convHtml += '<div class="nr-conv-quotes-label">' + escapeHtml(qTitle) + ":</div>";
        convHtml += activeQuotes.join("");
        convHtml += "</div>";
      }
      convHtml += "</div>";
      html += convHtml;
    }

    return html;
  }

  function renderRight(stats, t, lang) {
    var html = '<div class="nr-hud-header">';
    html += '<div class="nr-hud-title">' + escapeHtml(t.rightTitle) + "</div>";
    html += "</div>";

    html += '<div class="nr-hud-section nr-sec-attrs">';
    html += '<div class="nr-hud-sec-head"><span>' + escapeHtml(t.secAttrs) + "</span></div>";
    for (var g = 0; g < ATTR_GROUPS.length; g++) {
      var grp = ATTR_GROUPS[g];
      html += '<div class="nr-hud-group ' + grp.groupClass + '">';
      html += '<div class="nr-hud-group-label">' + escapeHtml(t[grp.groupKey]) + "</div>";
      for (var i = 0; i < grp.items.length; i++) {
        var it = grp.items[i];
        var val = num(stats, it[0], 0);
        var maxDots = Math.max(5, val);
        var label = lang === "en" ? it[2] : it[1];
        html += renderRow(
          label,
          '<span class="nr-hud-val">' + renderMarks(val, maxDots, "nr-dot", "filled") + "</span>"
        );
      }
      html += "</div>";
    }
    html += "</div>";

    var trainedCount = 0;
    for (var s = 0; s < SKILL_ITEMS.length; s++) {
      if (num(stats, SKILL_ITEMS[s][0], 0) > 0) trainedCount++;
    }
    var showAllSkills = state.allSkills || trainedCount === 0;
    var toggleTxt = showAllSkills ? t.btnTrained : t.btnAll;

    html += '<div class="nr-hud-section nr-sec-skills">';
    html += '<div class="nr-hud-sec-head"><span>' + escapeHtml(t.secSkills) + "</span>";
    html += '<button type="button" class="nr-hud-toggle-btn" data-nr-skill-toggle="1">' + escapeHtml(toggleTxt) + "</button>";
    html += "</div>";
    for (var k = 0; k < SKILL_ITEMS.length; k++) {
      var sk = SKILL_ITEMS[k];
      var sval = num(stats, sk[0], 0);
      if (!showAllSkills && sval <= 0) continue;
      var slabel = lang === "en" ? sk[2] : sk[1];
      html += renderRow(
        slabel,
        '<span class="nr-hud-val">' + renderMarks(sval, Math.max(3, sval), "nr-dot", "filled-skill") + "</span>",
        sval <= 0
      );
    }
    html += "</div>";

    var discRows = [];
    for (var d = 0; d < DISC_ITEMS.length; d++) {
      var di = DISC_ITEMS[d];
      var dlabel = lang === "en" ? di[2] : di[1];
      if (di[3]) {
        if (stats[di[0]]) discRows.push(renderTextRow(dlabel, t.mastered));
      } else {
        var dval = num(stats, di[0], 0);
        if (dval > 0) {
          discRows.push(
            renderRow(
              dlabel,
              '<span class="nr-hud-val">' + renderMarks(dval, Math.max(3, dval), "nr-dot", "crimson") + "</span>"
            )
          );
        }
      }
    }
    html += '<div class="nr-hud-section nr-sec-discs">';
    html += '<div class="nr-hud-sec-head"><span>' + escapeHtml(t.secDiscs) + "</span></div>";
    html += discRows.length ? discRows.join("") : '<div class="nr-hud-empty">' + escapeHtml(t.noDiscs) + "</div>";
    html += "</div>";

    return html;
  }

  function updateMiniHud(stats, t) {
    if (!state.miniEl) return;
    var showMini = Boolean(
      state.enabled &&
      !state.leftOpen &&
      !state.rightOpen &&
      stats &&
      stats.creation_done
    );
    state.miniEl.classList.toggle("is-visible", showMini);
    if (!showMini) return;

    var hunger = clamp(num(stats, "hunger", 1), 0, 5);
    var maxWp = clamp(num(stats, "max_willpower", 0), 0, 10);
    var wp = clamp(num(stats, "willpower", 0), 0, maxWp);
    var maxHp = clamp(num(stats, "max_health", 4), 3, 9);
    var hp = clamp(num(stats, "health", maxHp), 0, maxHp);
    var wounds = maxHp - hp;
    var wealth = Math.max(0, Math.round(num(stats, "wealth", 0)));

    state.miniEl.title = t.miniClickHint;
    state.miniEl.innerHTML =
      '<span class="nr-mini-item"><strong class="nr-mini-hunger">' + escapeHtml(t.hunger) + "</strong> " + hunger + "/5</span>" +
      '<span class="nr-mini-sep" aria-hidden="true">\u00b7</span>' +
      '<span class="nr-mini-item">' + escapeHtml(t.willpower) + " " + wp + "/" + maxWp + "</span>" +
      '<span class="nr-mini-sep" aria-hidden="true">\u00b7</span>' +
      '<span class="nr-mini-item">' + escapeHtml(t.wounds) + " " + wounds + "/" + maxHp + "</span>" +
      '<span class="nr-mini-sep" aria-hidden="true">\u00b7</span>' +
      '<span class="nr-mini-item nr-hud-amber">$' + wealth + "</span>";
  }

  function applyPanelState() {
    var lang = getLang();
    var t = TEXTS[lang];
    applyEnabledRootClass();
    if (state.leftEl) {
      state.leftEl.classList.toggle("is-collapsed", !state.leftOpen);
      var lTab = state.leftEl.querySelector(".nr-hud-tab");
      if (lTab) {
        lTab.setAttribute("aria-expanded", state.leftOpen ? "true" : "false");
        lTab.title = t.leftTab + " ([)";
        var lLbl = lTab.querySelector(".nr-hud-tab-label");
        var lArr = lTab.querySelector(".nr-hud-tab-arrow");
        if (lLbl) lLbl.textContent = t.leftTab;
        if (lArr) lArr.textContent = state.leftOpen ? "\u2039" : "\u203a";
      }
    }
    if (state.rightEl) {
      state.rightEl.classList.toggle("is-collapsed", !state.rightOpen);
      var rTab = state.rightEl.querySelector(".nr-hud-tab");
      if (rTab) {
        rTab.setAttribute("aria-expanded", state.rightOpen ? "true" : "false");
        rTab.title = t.rightTab + " (])";
        var rLbl = rTab.querySelector(".nr-hud-tab-label");
        var rArr = rTab.querySelector(".nr-hud-tab-arrow");
        if (rLbl) rLbl.textContent = t.rightTab;
        if (rArr) rArr.textContent = state.rightOpen ? "\u203a" : "\u2039";
      }
    }
    updateMiniHud(window.stats, t);
  }

  function renderAll() {
    state.rafPending = false;
    applyEnabledRootClass();
    if (document.documentElement) {
      document.documentElement.classList.toggle("nr-no-anim", window.animateEnabled === false);
      if (window.stats && window.stats.creation_done) {
        var hungerAttr = clamp(num(window.stats, "hunger", 1), 0, 5);
        document.documentElement.setAttribute("data-nr-hunger", String(hungerAttr));
      } else {
        document.documentElement.removeAttribute("data-nr-hunger");
      }
    }
    if (!document.body || !window.stats) return;
    ensureDom();
    var lang = getLang();
    var t = TEXTS[lang];
    applyPanelState();
    if (state.leftBody) state.leftBody.innerHTML = renderLeft(window.stats, t, lang);
    if (state.rightBody) state.rightBody.innerHTML = renderRight(window.stats, t, lang);
  }

  function scheduleRender() {
    if (state.rafPending) return;
    state.rafPending = true;
    var raf = typeof window.requestAnimationFrame === "function"
      ? window.requestAnimationFrame
      : function (fn) { return setTimeout(fn, 16); };
    raf(renderAll);
  }

  function makeAside(id, sideClass, onToggle) {
    var aside = document.createElement("aside");
    aside.id = id;
    aside.className = "nr-hud " + sideClass;

    var tab = document.createElement("button");
    tab.type = "button";
    tab.className = "nr-hud-tab";
    tab.innerHTML =
      '<span class="nr-hud-tab-ankh" aria-hidden="true">\u2625</span>' +
      '<span class="nr-hud-tab-label"></span>' +
      '<span class="nr-hud-tab-arrow" aria-hidden="true"></span>';
    tab.addEventListener("click", onToggle);

    var body = document.createElement("div");
    body.className = "nr-hud-body";

    aside.appendChild(tab);
    aside.appendChild(body);
    return { aside: aside, body: body };
  }

  function ensureDom() {
    if (!document.body || state.leftEl) return;
    var left = makeAside("nr-hud-left", "nr-hud-left", function () {
      state.leftOpen = !state.leftOpen;
      writeBool(KEY_LEFT, state.leftOpen);
      applyPanelState();
    });
    var right = makeAside("nr-hud-right", "nr-hud-right", function () {
      state.rightOpen = !state.rightOpen;
      writeBool(KEY_RIGHT, state.rightOpen);
      applyPanelState();
    });

    right.body.addEventListener("click", function (ev) {
      var target = ev.target;
      while (target && target !== right.body) {
        if (target.getAttribute && target.getAttribute("data-nr-skill-toggle")) {
          state.allSkills = !state.allSkills;
          writeBool(KEY_ALL_SKILLS, state.allSkills);
          renderAll();
          return;
        }
        target = target.parentNode;
      }
    });

    var mini = document.createElement("button");
    mini.id = "nr-mini-hud";
    mini.type = "button";
    mini.className = "nr-mini-hud";
    mini.addEventListener("click", function () {
      if (!state.enabled) return;
      state.leftOpen = true;
      writeBool(KEY_LEFT, true);
      applyPanelState();
    });

    state.leftEl = left.aside;
    state.leftBody = left.body;
    state.rightEl = right.aside;
    state.rightBody = right.body;
    state.miniEl = mini;
    document.body.appendChild(left.aside);
    document.body.appendChild(right.aside);
    document.body.appendChild(mini);
  }

  if (typeof window.nrRegisterSettingsOption === "function") {
    window.nrRegisterSettingsOption(function (list, insertAt, lang) {
      var t = TEXTS[lang === "en" ? "en" : "pl"];
      list.splice(insertAt, 0, {
        name: state.enabled ? t.optHudOn : t.optHudOff,
        group: "choice",
        nrCustomAction: function () {
          state.enabled = !state.enabled;
          writeBool(KEY_ENABLED, state.enabled);
          applyEnabledRootClass();
          renderAll();
        }
      });
      return 1;
    }, 20);
  }

  function wrapGlobal(name) {
    var orig = window[name];
    if (typeof orig !== "function") return;
    window[name] = function () {
      var res = orig.apply(this, arguments);
      scheduleRender();
      return res;
    };
  }

  wrapGlobal("printFooter");
  wrapGlobal("printOptions");
  wrapGlobal("printButton");
  wrapGlobal("showMenu");
  wrapGlobal("clearScreen");

  if (typeof SceneNavigator !== "undefined" && SceneNavigator.prototype &&
      typeof SceneNavigator.prototype.repairStats === "function") {
    var origRepairStats = SceneNavigator.prototype.repairStats;
    SceneNavigator.prototype.repairStats = function () {
      var res = origRepairStats.apply(this, arguments);
      scheduleRender();
      return res;
    };
  }

  if (typeof document.addEventListener === "function") {
    document.addEventListener("keydown", function (ev) {
      if (!state.enabled) return;
      if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var tag = ev.target && ev.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (ev.key === "[") {
        state.leftOpen = !state.leftOpen;
        writeBool(KEY_LEFT, state.leftOpen);
        applyPanelState();
      } else if (ev.key === "]") {
        state.rightOpen = !state.rightOpen;
        writeBool(KEY_RIGHT, state.rightOpen);
        applyPanelState();
      }
    });
  }

  function initObserver() {
    renderAll();
    var textEl = document.getElementById("text");
    if (textEl && typeof MutationObserver !== "undefined") {
      new MutationObserver(scheduleRender).observe(textEl, { childList: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initObserver);
  } else {
    initObserver();
  }

  window.nrHudRefresh = renderAll;
})();
