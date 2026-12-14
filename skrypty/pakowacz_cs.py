# -*- coding: utf-8 -*-
"""Pakowacz scen ChoiceScript z JSON (gra/pl lub gra/en) z powrotem do .txt, .txt.json i app.asar."""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import asar_narzedzie

RE_LABEL_LINE = re.compile(r"^\s*\*label\s+([^\s]+)", re.IGNORECASE)


def wczytaj_crc_table(util_js: Path) -> str:
    txt = util_js.read_text(encoding="utf-8", errors="replace")
    m = re.search(r'crcTable\s*=\s*"([^"]+)"', txt)
    if not m:
        raise ValueError(f"Nie znaleziono crcTable w {util_js}")
    return m.group(1)


def crc32_js(tekst: str, crc_table: str) -> int:
    """Dokładny odpowiednik funkcji crc32(str) z deploy/util.js (signed int32)."""
    crc = 0 ^ 0xFFFFFFFF
    for ch in tekst:
        code = ord(ch) & 0xFF
        n = (crc ^ code) & 0xFF
        x = int(crc_table[n * 9 : n * 9 + 8], 16)
        crc = ((crc & 0xFFFFFFFF) >> 8) ^ x
    crc = (crc ^ 0xFFFFFFFF) & 0xFFFFFFFF
    if crc >= 0x80000000:
        crc -= 0x100000000
    return crc


def parsuj_etykiety(lines: list[str]) -> dict[str, int]:
    """Odtwarza mapę `labels` w formacie ChoiceScript (lowercase nazwa -> 0-based indeks)."""
    labels: dict[str, int] = {}
    for idx, line in enumerate(lines):
        if idx == 0 and line.startswith("\ufeff"):
            line = line[1:]
        m = RE_LABEL_LINE.match(line)
        if m:
            lbl = m.group(1).lower()
            if lbl not in labels:
                labels[lbl] = idx
    return labels


def wczytaj_kod_pl(manifest: dict, katalog: Path = Path("kod_pl")) -> tuple[dict, dict]:
    """Nakładka Etapu 2 p. 3: dodatkowe rekordy i sceny (manifest_kod_pl.json) oraz wstawki kodu (wstawki.tsv).

    Zwraca (scalony manifest, wstawki {scena: {po_linii: [linie]}}). Oryginalny manifest nie jest zmieniany.
    """
    import copy
    import csv

    scalony = copy.deepcopy(manifest)
    wstawki: dict[str, dict[int, list[str]]] = {}
    nakl_p = katalog / "manifest_kod_pl.json"
    if nakl_p.is_file():
        for scena, wpis in json.loads(nakl_p.read_text(encoding="utf-8")).items():
            if scena in scalony:
                znane = {r["linia"] for r in scalony[scena]["rekordy"]}
                for r in wpis["rekordy"]:
                    if r["linia"] in znane:
                        raise ValueError(f"Nakładka powtarza linię {r['linia']} w {scena}")
                scalony[scena]["rekordy"].extend(wpis["rekordy"])
            else:
                scalony[scena] = wpis
    wst_p = katalog / "wstawki.tsv"
    if wst_p.is_file():
        with open(wst_p, encoding="utf-8", newline="") as f:
            for w in csv.DictReader(f, delimiter="	"):
                wstawki.setdefault(w["scena"], {}).setdefault(int(w["po_linii"]), []).append(w["tekst"])
    return scalony, wstawki


def zloz_scene(orig_bytes: bytes, wpis_manifestu: dict, teksty: dict[str, str],
               wstawki: dict[int, list[str]] | None = None) -> tuple[bytes, list[str]]:
    has_bom = wpis_manifestu["bom"]
    if orig_bytes.startswith(b"\xef\xbb\xbf"):
        orig_text = orig_bytes[3:].decode("utf-8")
    else:
        orig_text = orig_bytes.decode("utf-8")

    # Rozbij zachowując oryginalne linie bez EOL
    eols: list[str] = wpis_manifestu["linie_eol"]
    orig_lines: list[str] = []
    pos = 0
    n = len(orig_text)
    while pos < n:
        nl = orig_text.find("\n", pos)
        if nl == -1:
            orig_lines.append(orig_text[pos:])
            break
        if nl > pos and orig_text[nl - 1] == "\r":
            orig_lines.append(orig_text[pos : nl - 1])
        else:
            orig_lines.append(orig_text[pos:nl])
        pos = nl + 1

    if len(orig_lines) != len(eols):
        raise ValueError(
            f"Niezgodna liczba linii w {wpis_manifestu['plik']}: {len(orig_lines)} != {len(eols)}"
        )

    po_linii = {r["linia"]: r for r in wpis_manifestu["rekordy"]}
    wstawki = wstawki or {}
    eol_wst = next((e for e in eols if e), "\n")
    nowe_linie: list[str] = []
    nowe_eol: list[str] = []
    for nr, (linia, eol) in enumerate(zip(orig_lines, eols), start=1):
        rec = po_linii.get(nr)
        if rec is None:
            nowe_linie.append(linia)
        else:
            tresc = teksty.get(rec["klucz"])
            if tresc is None:
                raise KeyError(f"Brak klucza {rec['klucz']} w {wpis_manifestu['plik']}")
            nowe_linie.append(f"{rec['prefiks']}{tresc}{rec['sufiks']}")
        dodatki = wstawki.get(nr, [])
        if dodatki:
            # wstawka dziedziczy końcówkę linii; ostatnia linia pliku zachowuje swój brak EOL
            nowe_eol.append(eol or eol_wst)
            for i, d in enumerate(dodatki):
                nowe_linie.append(d)
                nowe_eol.append(eol if i == len(dodatki) - 1 else eol_wst)
        else:
            nowe_eol.append(eol)
    nieznane = set(wstawki) - set(range(1, len(orig_lines) + 1))
    if nieznane:
        raise ValueError(f"Wstawki poza zakresem linii w {wpis_manifestu['plik']}: {sorted(nieznane)}")

    zlozony_str = "".join(ln + eol for ln, eol in zip(nowe_linie, nowe_eol))
    out_bytes = (b"\xef\xbb\xbf" if has_bom else b"") + zlozony_str.encode("utf-8")

    # Tablica lines w .txt.json odpowiada text.split(/\r?\n/) w scene.js
    js_lines = zlozony_str.replace("\r\n", "\n").split("\n")
    return out_bytes, js_lines


def sprawdz_roundtrip(oryg_deploy: Path, zrodlo_json: Path, manifest_path: Path) -> int:
    # Nakładka kod_pl bez wstawek: dodatkowe rekordy (EN) muszą odtworzyć oryginalne linie bajt w bajt.
    manifest, _ = wczytaj_kod_pl(json.loads(manifest_path.read_text(encoding="utf-8")))
    manifest = {k: v for k, v in manifest.items() if not v.get("katalog")}
    crc_table = wczytaj_crc_table(oryg_deploy / "util.js")
    scenes_dir = oryg_deploy / "scenes"

    roznice = 0
    roznice_json = 0
    for scena, wpis in sorted(manifest.items()):
        orig_txt_path = scenes_dir / wpis["plik"]
        orig_bytes = orig_txt_path.read_bytes()
        teksty = json.loads((zrodlo_json / f"{scena}.json").read_text(encoding="utf-8"))

        out_bytes, js_lines = zloz_scene(orig_bytes, wpis, teksty)
        if out_bytes != orig_bytes:
            print(f"! RÓŻNICA BAJTOWA w {wpis['plik']} (oryg={len(orig_bytes)} B, nowe={len(out_bytes)} B)")
            roznice += 1

        orig_json_path = scenes_dir / f"{wpis['plik']}.json"
        if orig_json_path.is_file():
            orig_j = json.loads(orig_json_path.read_text(encoding="utf-8"))
            wyliczony_crc = crc32_js("\n".join(js_lines), crc_table)
            wyliczone_labels = parsuj_etykiety(js_lines)
            if wyliczony_crc != orig_j["crc"] or wyliczone_labels != orig_j["labels"]:
                print(
                    f"! RÓŻNICA .txt.json w {orig_json_path.name}: "
                    f"crc {wyliczony_crc} vs {orig_j['crc']}, "
                    f"labels_eq={wyliczone_labels == orig_j['labels']}"
                )
                roznice_json += 1

    print(
        f"Round-trip: scen={len(manifest)}, różnice .txt={roznice}, różnice crc/labels .txt.json={roznice_json}"
    )
    return 0 if (roznice == 0 and roznice_json == 0) else 1


RE_CREATE_LINE = re.compile(r"^\s*\*create\s+([A-Za-z_][A-Za-z0-9_]*)\s+(.+?)\s*$", re.IGNORECASE)
FORMY_ZMIENNYCH = ("mian", "dop", "cel", "bier", "narz", "msc", "wol", "lm", "rodz")


def _slug(tekst: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "_", tekst.lower()).strip("_")
    return s or "x"


def podmien_domyslne_startup(
    wstawki: dict,
    zmienne_pl: dict[str, str],
) -> tuple[dict, dict[str, dict]]:
    """Podmienia angielskie wartości startowe `*create` zmiennych `formy` na polskie z `zmienne_pl.json`.

    Zwraca (zaktualizowane wstawki, mapa migracji dla istniejących zapisów gry).
    """
    import copy

    nowe = copy.deepcopy(wstawki)
    startup_wstawki = nowe.get("startup", {})

    en_start: dict[str, str] = {}
    for linie in startup_wstawki.values():
        for ln in linie:
            m = RE_CREATE_LINE.match(ln)
            if not m or "_" not in m.group(1):
                continue
            zm, fm = m.group(1).rsplit("_", 1)
            if fm not in FORMY_ZMIENNYCH or fm == "rodz":
                continue
            raw_val = m.group(2).strip()
            if len(raw_val) >= 2 and raw_val[0] == '"' and raw_val[-1] == '"':
                val = raw_val[1:-1]
                if val and val != "undetermined":
                    en_start[zm] = val

    migracje_all: dict[str, dict] = {}
    for linie in startup_wstawki.values():
        for idx, ln in enumerate(linie):
            m = RE_CREATE_LINE.match(ln)
            if not m or "_" not in m.group(1):
                continue
            zm, fm = m.group(1).rsplit("_", 1)
            if fm not in FORMY_ZMIENNYCH or zm not in en_start:
                continue
            klucz = f"{zm}.{_slug(en_start[zm])}.{fm}"
            if klucz not in zmienne_pl:
                continue
            if fm == "rodz":
                pl_val: str | int = int(zmienne_pl[klucz].strip())
                linie[idx] = f"*create {zm}_rodz {pl_val}"
            else:
                pl_val = zmienne_pl[klucz]
                linie[idx] = f'*create {zm}_{fm} "{pl_val}"'
            entry = migracje_all.setdefault(zm, {"en": en_start[zm], "pl": {}})
            entry["pl"][f"{zm}_{fm}"] = pl_val

    migracje = {
        zm: entry
        for zm, entry in migracje_all.items()
        if any(
            (not k.endswith("_rodz") and v != entry["en"])
            or (k.endswith("_rodz") and v != 1)
            for k, v in entry["pl"].items()
        )
    }
    return nowe, migracje


def wyciagnij_domyslne_kod_pl(wstawki: dict) -> dict[str, str | int | float | bool]:
    """Parsuje wstawki `*create` dla sceny `startup` na mapę domyślnych zmiennych JS."""
    domyslne: dict[str, str | int | float | bool] = {}
    for linie in wstawki.get("startup", {}).values():
        for ln in linie:
            m = RE_CREATE_LINE.match(ln)
            if not m:
                continue
            nazwa, raw_val = m.group(1), m.group(2).strip()
            if len(raw_val) >= 2 and raw_val[0] == '"' and raw_val[-1] == '"':
                val: str | int | float | bool = raw_val[1:-1]
            elif raw_val.lower() == "true":
                val = True
            elif raw_val.lower() == "false":
                val = False
            else:
                try:
                    val = int(raw_val)
                except ValueError:
                    try:
                        val = float(raw_val)
                    except ValueError:
                        val = raw_val
            domyslne[nazwa] = val
    return domyslne


RE_ACHIEVEMENT_LINE = re.compile(
    r"^\s*\*achievement\s+([A-Za-z0-9_]+)\s+(?:visible|hidden)\s+\d+\s+(.+?)\s*$",
    re.IGNORECASE,
)


def wyciagnij_osiagniecia_pl(
    oryg_startup_txt: Path,
    startup_pl: dict[str, str],
) -> dict[str, dict[str, str]]:
    """Buduje mapę polskich tytułów i opisów osiągnięć z `startup.txt` + `gra/pl/startup.json`."""
    linie = oryg_startup_txt.read_text(encoding="utf-8", errors="replace").splitlines()
    osiagniecia: dict[str, dict[str, str]] = {}
    i = 0
    while i < len(linie):
        m = RE_ACHIEVEMENT_LINE.match(linie[i])
        if not m:
            i += 1
            continue
        ach_id = m.group(1)
        klucz_tyt = f"L{i + 1:05d}"
        tytul_pl = startup_pl.get(klucz_tyt)
        if tytul_pl is None:
            raise KeyError(f"Brak tłumaczenia tytułu osiągnięcia {ach_id} ({klucz_tyt}) w startup.json")

        opisy: list[str] = []
        j = i + 1
        while j < len(linie) and len(opisy) < 2:
            raw_ln = linie[j]
            if not raw_ln.strip():
                j += 1
                continue
            if not raw_ln[0].isspace():
                break
            klucz_op = f"L{j + 1:05d}"
            if klucz_op in startup_pl:
                opisy.append(startup_pl[klucz_op])
            j += 1

        if not opisy:
            raise KeyError(f"Brak tłumaczenia opisu osiągnięcia {ach_id} po linii {i + 1} w startup.json")
        pre_pl = opisy[0]
        earned_pl = opisy[1] if len(opisy) > 1 else pre_pl
        osiagniecia[ach_id] = {"title": tytul_pl, "pre": pre_pl, "earned": earned_pl}
        i = j
    return osiagniecia


def generuj_lang_pl_js(
    pl_png_names: list[str],
    domyslne_kod_pl: dict[str, str | int | float | bool],
    migracje_en_pl: dict[str, dict] | None = None,
    osiagniecia_pl: dict[str, dict[str, str]] | None = None,
    template_path: Path | None = None,
) -> str:
    """Generuje skrypt `deploy/lang_pl.js` z przełącznikiem PL/EN i lokalizacją UI ChoiceScript."""
    png_json = json.dumps(sorted(pl_png_names), ensure_ascii=False, separators=(",", ":"))
    defaults_json = json.dumps(domyslne_kod_pl, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    migracje_json = json.dumps(migracje_en_pl or {}, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    ach_json = json.dumps(osiagniecia_pl or {}, ensure_ascii=False, sort_keys=True, separators=(",", ":"))

    szablon = template_path or (Path(__file__).resolve().parent.parent / "kod_pl" / "ui" / "lang_pl_template.js")
    txt = szablon.read_text(encoding="utf-8")
    return (
        txt.replace("/*__NR_PL_IMAGES__*/[]", png_json, 1)
        .replace("/*__NR_PL_DEFAULTS__*/{}", defaults_json, 1)
        .replace("/*__NR_PL_EN_MIGRATIONS__*/{}", migracje_json, 1)
        .replace("/*__NR_PL_ACHIEVEMENTS__*/{}", ach_json, 1)
    )


def _rozwiaz_katalog_sceny(katalog_raw: str | None, oryg_scenes: Path, kod_pl_dir: Path) -> Path:
    if not katalog_raw:
        return oryg_scenes
    p = Path(katalog_raw)
    if p.parts and p.parts[0] == "kod_pl":
        return kod_pl_dir.joinpath(*p.parts[1:])
    return p


def zbuduj_paczke(
    oryg_app: Path,
    zrodlo_json: Path,
    manifest_path: Path,
    cel_app: Path,
    asar_wyjscie: Path | None = None,
    kod_pl_dir: Path = Path("kod_pl"),
    grafiki_pl_dir: Path = Path("grafiki_pl"),
    unpacked_meta: Path | None = Path("zrodla/asar_unpacked.json"),
) -> None:
    manifest, wstawki = wczytaj_kod_pl(
        json.loads(manifest_path.read_text(encoding="utf-8")),
        katalog=kod_pl_dir,
    )
    zmienne_pl_path = zrodlo_json / "zmienne_pl.json"
    zmienne_pl_teksty = (
        json.loads(zmienne_pl_path.read_text(encoding="utf-8"))
        if zmienne_pl_path.is_file()
        else {}
    )
    wstawki, migracje_en_pl = podmien_domyslne_startup(wstawki, zmienne_pl_teksty)
    oryg_deploy = oryg_app / "deploy"
    crc_table = wczytaj_crc_table(oryg_deploy / "util.js")

    if cel_app.exists():
        shutil.rmtree(cel_app)
    shutil.copytree(oryg_app, cel_app)

    cel_deploy = cel_app / "deploy"
    cel_scenes = cel_deploy / "scenes"
    cel_scenes_en = cel_deploy / "scenes_en"
    oryg_scenes = oryg_deploy / "scenes"

    # Zachowaj oryginalne angielskie sceny do przełącznika EN/PL w opcjach gry.
    if cel_scenes_en.exists():
        shutil.rmtree(cel_scenes_en)
    shutil.copytree(oryg_scenes, cel_scenes_en)

    # Polskie grafiki trafiają do deploy/img_pl/, żeby oryginalne PNG EN pozostały nietknięte.
    pl_png_names: list[str] = []
    if grafiki_pl_dir.is_dir():
        cel_img_pl = cel_deploy / "img_pl"
        cel_img_pl.mkdir(parents=True, exist_ok=True)
        for png in sorted(grafiki_pl_dir.glob("*.png")):
            shutil.copy2(png, cel_img_pl / png.name)
            pl_png_names.append(png.name)

    for scena, wpis in sorted(manifest.items()):
        katalog_src = _rozwiaz_katalog_sceny(wpis.get("katalog"), oryg_scenes, kod_pl_dir)
        orig_bytes = (katalog_src / wpis["plik"]).read_bytes()
        teksty = json.loads((zrodlo_json / f"{scena}.json").read_text(encoding="utf-8"))
        out_bytes, js_lines = zloz_scene(orig_bytes, wpis, teksty, wstawki.get(scena))

        (cel_scenes / wpis["plik"]).write_bytes(out_bytes)
        compiled = {
            "crc": crc32_js("\n".join(js_lines), crc_table),
            "lines": js_lines,
            "labels": parsuj_etykiety(js_lines),
        }
        (cel_scenes / f"{wpis['plik']}.json").write_text(
            json.dumps(compiled, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

    startup_pl = json.loads((zrodlo_json / "startup.json").read_text(encoding="utf-8"))
    osiagniecia_pl = wyciagnij_osiagniecia_pl(oryg_scenes / "startup.txt", startup_pl)
    domyslne_kod_pl = wyciagnij_domyslne_kod_pl(wstawki)
    (cel_deploy / "lang_pl.js").write_text(
        generuj_lang_pl_js(
            pl_png_names,
            domyslne_kod_pl,
            migracje_en_pl,
            osiagniecia_pl,
            template_path=kod_pl_dir / "ui" / "lang_pl_template.js",
        ),
        encoding="utf-8",
        newline="\n",
    )

    hud_dir = kod_pl_dir / "ui"
    hud_dolaczono = False
    theme_dolaczono = False
    for ui_plik in ("hud_pl.css", "hud_pl.js", "theme_vamp_pl.css", "theme_vamp_pl.js"):
        src_ui = hud_dir / ui_plik
        if src_ui.is_file():
            shutil.copy2(src_ui, cel_deploy / ui_plik)
            if ui_plik.startswith("hud_pl"):
                hud_dolaczono = True
            else:
                theme_dolaczono = True

    index_path = cel_deploy / "index.html"
    index_html = index_path.read_text(encoding="utf-8")
    tag_mygame = '<script src="mygame.js"></script>'
    tag_lang = '<script src="lang_pl.js"></script>'
    tag_hud_css = '<link href="hud_pl.css" rel="stylesheet" type="text/css">'
    tag_theme_css = '<link href="theme_vamp_pl.css" rel="stylesheet" type="text/css">'
    tag_hud_js = '<script src="hud_pl.js"></script>'
    tag_theme_js = '<script src="theme_vamp_pl.js"></script>'
    if tag_mygame not in index_html:
        raise ValueError("Nie znaleziono <script src=\"mygame.js\"></script> w deploy/index.html")
    zmieniono_html = False
    if tag_lang not in index_html:
        index_html = index_html.replace(tag_mygame, f"{tag_mygame}\n{tag_lang}", 1)
        zmieniono_html = True
    wstawka_ui: list[str] = []
    if (cel_deploy / "hud_pl.css").is_file() and tag_hud_css not in index_html:
        wstawka_ui.append(tag_hud_css)
    if (cel_deploy / "theme_vamp_pl.css").is_file() and tag_theme_css not in index_html:
        wstawka_ui.append(tag_theme_css)
    if (cel_deploy / "hud_pl.js").is_file() and tag_hud_js not in index_html:
        wstawka_ui.append(tag_hud_js)
    if (cel_deploy / "theme_vamp_pl.js").is_file() and tag_theme_js not in index_html:
        wstawka_ui.append(tag_theme_js)
    if wstawka_ui:
        index_html = index_html.replace(tag_lang, f"{tag_lang}\n" + "\n".join(wstawka_ui), 1)
        zmieniono_html = True
    if zmieniono_html:
        index_path.write_text(index_html, encoding="utf-8", newline="\n")

    nieuzyte = set(wstawki) - set(manifest)
    if nieuzyte:
        raise ValueError(f"Wstawki dla nieznanych scen: {sorted(nieuzyte)}")
    hud_info = ", HUD V5 (hud_pl.css/js)" if hud_dolaczono else ""
    theme_info = ", motyw Nocna Trasa (theme_vamp_pl.css/js)" if theme_dolaczono else ""
    print(
        f"Zbudowano rozpakowaną aplikację PL+EN w: {cel_app} "
        f"({len(manifest)} scen PL + scenes_en, {len(pl_png_names)} grafik PNG w img_pl/, "
        f"{len(osiagniecia_pl)} osiągnięć PL, "
        f"{len(domyslne_kod_pl)} zmiennych kod_pl, "
        f"{sum(len(v) for w in wstawki.values() for v in w.values())} wstawek kodu{hud_info}{theme_info})."
    )
    if asar_wyjscie is not None:
        asar_narzedzie.spakuj(
            cel_app,
            asar_wyjscie,
            unpacked_meta=unpacked_meta if (unpacked_meta is not None and unpacked_meta.is_file()) else None,
        )


def patchuj_asar(
    asar_wejscie: Path,
    asar_wyjscie: Path,
    zrodlo_json: Path = Path("gra/pl"),
    manifest_path: Path = Path("zrodla/manifest_scen.json"),
    kod_pl_dir: Path = Path("kod_pl"),
    grafiki_pl_dir: Path = Path("grafiki_pl"),
) -> None:
    """Rozpakowuje oryginalny app.asar do katalogu tymczasowego, nakłada łatkę PL i zapisuje nowy app.asar."""
    if not asar_wejscie.is_file():
        raise FileNotFoundError(f"Brak wejściowego pliku ASAR: {asar_wejscie}")

    with tempfile.TemporaryDirectory(prefix="nr_pl_patch_") as tmp_str:
        tmp_dir = Path(tmp_str)
        orig_dir = tmp_dir / "orig"
        patched_dir = tmp_dir / "patched"
        unpacked_meta_out = tmp_dir / "unpacked_meta.json"

        asar_narzedzie.rozpakuj(asar_wejscie, orig_dir, unpacked_meta_out=unpacked_meta_out)

        orig_deploy = orig_dir / "deploy"
        if not (orig_deploy / "scenes" / "startup.txt").is_file() or not (orig_deploy / "util.js").is_file():
            raise ValueError(
                "Wybrany plik app.asar nie wygląda na instalację Vampire: The Masquerade — Night Road."
            )
        if (orig_deploy / "lang_pl.js").is_file():
            raise ValueError(
                "Plik app.asar jest już spatchowany. Użyj oryginalnego app.asar (lub kopii app.asar.oryginal)."
            )

        zbuduj_paczke(
            orig_dir,
            zrodlo_json,
            manifest_path,
            patched_dir,
            asar_wyjscie=asar_wyjscie,
            kod_pl_dir=kod_pl_dir,
            grafiki_pl_dir=grafiki_pl_dir,
            unpacked_meta=unpacked_meta_out if unpacked_meta_out.is_file() else None,
        )


def main() -> None:
    ap = argparse.ArgumentParser(description="Pakowacz scen ChoiceScript i kompilator .txt.json")
    ap.add_argument("--oryg-app", type=Path, default=Path("zrodla/app_oryginal"))
    ap.add_argument("--zrodlo", type=Path, default=Path("gra/pl"))
    ap.add_argument("--manifest", type=Path, default=Path("zrodla/manifest_scen.json"))
    ap.add_argument("--kod-pl", type=Path, default=Path("kod_pl"))
    ap.add_argument("--grafiki-pl", type=Path, default=Path("grafiki_pl"))
    ap.add_argument("--unpacked-meta", type=Path, default=Path("zrodla/asar_unpacked.json"))
    ap.add_argument("--sprawdz-roundtrip", action="store_true")
    ap.add_argument("--zbuduj-paczke", type=Path, help="katalog docelowy dla aplikacji PL")
    ap.add_argument("--patchuj-asar", type=Path, help="ścieżka do oryginalnego app.asar gracza")
    ap.add_argument("--asar", type=Path, help="opcjonalna ścieżka wyjściowa app.asar")
    args = ap.parse_args()

    if args.sprawdz_roundtrip:
        rc = sprawdz_roundtrip(args.oryg_app / "deploy", Path("gra/en"), args.manifest)
        sys.exit(rc)

    if args.patchuj_asar:
        if not args.asar:
            ap.error("Tryb --patchuj-asar wymaga podania --asar <ścieżka_wyjściowa>.")
        patchuj_asar(
            args.patchuj_asar,
            args.asar,
            zrodlo_json=args.zrodlo,
            manifest_path=args.manifest,
            kod_pl_dir=args.kod_pl,
            grafiki_pl_dir=args.grafiki_pl,
        )
        return

    if args.zbuduj_paczke:
        zbuduj_paczke(
            args.oryg_app,
            args.zrodlo,
            args.manifest,
            args.zbuduj_paczke,
            args.asar,
            kod_pl_dir=args.kod_pl,
            grafiki_pl_dir=args.grafiki_pl,
            unpacked_meta=args.unpacked_meta,
        )
        return

    ap.print_help()


if __name__ == "__main__":
    main()
