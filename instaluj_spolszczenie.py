# -*- coding: utf-8 -*-
"""Instalator spolszczenia do gry Vampire: The Masquerade — Night Road.

Działa wyłącznie jako łatka na legalną, oryginalną kopię gry posiadaną przez użytkownika:
rozpakowuje lokalny plik `resources/app.asar` do katalogu tymczasowego, nakłada polskie
tłumaczenie, nakładki UI oraz grafiki HiDPI i zapisuje wynikowy `app.asar` po uprzednim
utworzeniu kopii zapasowej `app.asar.oryginal`.
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SKRYPTY_DIR = ROOT / "skrypty"
sys.path.insert(0, str(SKRYPTY_DIR))

import asar_narzedzie  # noqa: E402
import pakowacz_cs  # noqa: E402

RE_VDF_PATH = re.compile(r'"path"\s+"([^"]+)"', re.IGNORECASE)
NAZWA_GRY_WSKAZOWKA = "Night Road"


def _naglowek_ma_plik(naglowek: dict, *sciezka: str) -> bool:
    wezel = naglowek
    for czesc in sciezka:
        files = wezel.get("files") if isinstance(wezel, dict) else None
        if not isinstance(files, dict) or czesc not in files:
            return False
        wezel = files[czesc]
    return True


def _kandydaci_katalogow_steam() -> list[Path]:
    kandydaci: list[Path] = []
    system = sys.platform

    if system.startswith("win"):
        try:
            import winreg  # type: ignore

            for klucz_glowny in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
                for podklucz in (r"Software\Valve\Steam", r"Software\Wow6432Node\Valve\Steam"):
                    try:
                        with winreg.OpenKey(klucz_glowny, podklucz) as k:
                            for wartosc in ("SteamPath", "InstallPath"):
                                try:
                                    sc, _ = winreg.QueryValueEx(k, wartosc)
                                    if sc:
                                        kandydaci.append(Path(sc))
                                except OSError:
                                    pass
                    except OSError:
                        pass
        except ImportError:
            pass

        for baza in (
            os.environ.get("PROGRAMFILES(X86)"),
            os.environ.get("PROGRAMFILES"),
            os.environ.get("LOCALAPPDATA"),
        ):
            if baza:
                kandydaci.append(Path(baza) / "Steam")

        for litera in ("C", "D", "E", "F", "G"):
            kandydaci.append(Path(f"{litera}:\\Steam"))
            kandydaci.append(Path(f"{litera}:\\SteamLibrary"))
            kandydaci.append(Path(f"{litera}:\\Games\\Steam"))
    elif system == "darwin":
        home = Path.home()
        kandydaci.append(home / "Library" / "Application Support" / "Steam")
    else:
        home = Path.home()
        kandydaci.extend(
            [
                home / ".local" / "share" / "Steam",
                home / ".steam" / "steam",
                home / ".steam" / "root",
                home / ".var" / "app" / "com.valvesoftware.Steam" / ".local" / "share" / "Steam",
            ]
        )

    biblioteki: list[Path] = []
    widziane: set[str] = set()

    def dodaj(p: Path) -> None:
        try:
            klucz = str(p.resolve()).lower()
        except OSError:
            klucz = str(p).lower()
        if klucz not in widziane and p.is_dir():
            widziane.add(klucz)
            biblioteki.append(p)

    for k in kandydaci:
        dodaj(k)
        vdf = k / "steamapps" / "libraryfolders.vdf"
        if not vdf.is_file():
            vdf = k / "config" / "libraryfolders.vdf"
        if vdf.is_file():
            txt = vdf.read_text(encoding="utf-8", errors="replace")
            for m in RE_VDF_PATH.finditer(txt):
                raw_path = m.group(1).replace("\\\\", "\\")
                dodaj(Path(raw_path))

    return biblioteki


def _znajdz_resources_w_katalogu(katalog: Path) -> Path | None:
    """Zwraca katalog `resources` zawierający `app.asar` lub `app.asar.oryginal`."""
    if katalog.is_file() and katalog.name.lower() == "app.asar":
        return katalog.parent

    sprawdzane = [
        katalog / "resources",
        katalog / "Contents" / "Resources",
        katalog,
    ]
    if katalog.is_dir():
        for app_bundle in sorted(katalog.glob("*.app")):
            sprawdzane.append(app_bundle / "Contents" / "Resources")

    for res in sprawdzane:
        if (res / "app.asar").is_file() or (res / "app.asar.oryginal").is_file():
            return res
    return None


def wykryj_katalog_gry() -> Path | None:
    for bibl in _kandydaci_katalogow_steam():
        common = bibl / "steamapps" / "common"
        if not common.is_dir():
            continue
        for pod in sorted(common.iterdir(), key=lambda p: p.name.lower()):
            if not pod.is_dir():
                continue
            nazwa_low = pod.name.lower()
            if "night road" in nazwa_low and "vampire" in nazwa_low:
                if _znajdz_resources_w_katalogu(pod) is not None:
                    return pod
        for pod in sorted(common.iterdir(), key=lambda p: p.name.lower()):
            if pod.is_dir() and NAZWA_GRY_WSKAZOWKA.lower() in pod.name.lower():
                if _znajdz_resources_w_katalogu(pod) is not None:
                    return pod
    return None


def sprawdz_czy_gra_dziala() -> bool:
    if sys.platform.startswith("win"):
        try:
            wynik = subprocess.run(
                ["tasklist", "/FI", "IMAGENAME eq NightRoad.exe", "/NH"],
                capture_output=True,
                text=True,
                check=False,
            )
            return "nightroad.exe" in wynik.stdout.lower()
        except OSError:
            return False
    return False


def popros_o_katalog_gry() -> Path:
    print("Nie wykryto automatycznie folderu z grą na Steamie.")
    print("Wpisz lub przeciągnij tutaj ścieżkę do folderu gry (np. ...\\Vampire The Masquerade — Night Road)")
    print("albo naciśnij Ctrl+C, aby przerwać.")
    while True:
        try:
            wejscie = input("Ścieżka do folderu gry: ").strip().strip('"').strip("'")
        except (EOFError, KeyboardInterrupt):
            raise SystemExit(1)
        if not wejscie:
            continue
        p = Path(wejscie)
        if _znajdz_resources_w_katalogu(p) is not None:
            return p
        print(f"Nie znaleziono pliku resources/app.asar w: {p}. Spróbuj ponownie.")


def przywroc_oryginal(resources_dir: Path) -> int:
    docelowy = resources_dir / "app.asar"
    kopia = resources_dir / "app.asar.oryginal"
    if not kopia.is_file():
        print(f"BŁĄD: Brak kopii zapasowej oryginału: {kopia}", file=sys.stderr)
        print(
            "Jeśli chcesz przywrócić oryginalne pliki, użyj na Steamie opcji "
            "„Właściwości → Zainstalowane pliki → Sprawdź spójność plików gry”.",
            file=sys.stderr,
        )
        return 1

    shutil.copy2(kopia, docelowy)
    print(f"Przywrócono oryginalny plik gry: {docelowy}")
    return 0


def instaluj_latke(resources_dir: Path) -> int:
    docelowy = resources_dir / "app.asar"
    kopia = resources_dir / "app.asar.oryginal"

    if not docelowy.is_file() and not kopia.is_file():
        print(f"BŁĄD: Brak pliku app.asar w: {resources_dir}", file=sys.stderr)
        return 1

    if not kopia.is_file():
        naglowek = asar_narzedzie.czytaj_naglowek(docelowy)
        if _naglowek_ma_plik(naglowek, "deploy", "lang_pl.js"):
            print(
                "BŁĄD: Wykryto już zmodyfikowany plik app.asar, ale brakuje jego kopii zapasowej (app.asar.oryginal).",
                file=sys.stderr,
            )
            print(
                "Aby bezpiecznie zainstalować tę wersję spolszczenia, wykonaj na Steamie: "
                "„Sprawdź spójność plików gry”, a następnie uruchom instalator ponownie.",
                file=sys.stderr,
            )
            return 1
        if not _naglowek_ma_plik(naglowek, "deploy", "scenes", "startup.txt") or not _naglowek_ma_plik(
            naglowek, "deploy", "util.js"
        ):
            print(
                f"BŁĄD: Plik {docelowy} nie wygląda na oryginalną instalację Vampire: The Masquerade — Night Road.",
                file=sys.stderr,
            )
            return 1
        shutil.copy2(docelowy, kopia)
        print(f"Utworzono kopię zapasową oryginału: {kopia}")
    else:
        naglowek_kopii = asar_narzedzie.czytaj_naglowek(kopia)
        if _naglowek_ma_plik(naglowek_kopii, "deploy", "lang_pl.js"):
            print(
                f"BŁĄD: Plik kopii zapasowej {kopia} jest już spatchowany zamiast być czystym oryginałem.",
                file=sys.stderr,
            )
            print(
                "Przywróć czyste pliki przez Steam („Sprawdź spójność plików gry”) i uruchom instalator ponownie.",
                file=sys.stderr,
            )
            return 1

    dane_pl = ROOT / "dane" / "pl"
    manifest = ROOT / "dane" / "manifest_scen.json"
    kod_pl = ROOT / "kod_pl"
    grafiki_pl = ROOT / "grafiki_pl"

    for wymagana in (dane_pl, manifest, kod_pl, grafiki_pl):
        if not wymagana.exists():
            print(f"BŁĄD: Brak wymaganego zasobu łatki: {wymagana}", file=sys.stderr)
            return 1

    tmp_asar = resources_dir / "app.asar.pl.tmp"
    if tmp_asar.exists():
        tmp_asar.unlink()

    print(f"Nakładanie spolszczenia na bazie: {kopia}")
    try:
        pakowacz_cs.patchuj_asar(
            kopia,
            tmp_asar,
            zrodlo_json=dane_pl,
            manifest_path=manifest,
            kod_pl_dir=kod_pl,
            grafiki_pl_dir=grafiki_pl,
        )
        os.replace(tmp_asar, docelowy)
    except Exception:
        if tmp_asar.exists():
            try:
                tmp_asar.unlink()
            except OSError:
                pass
        raise

    print()
    print("=== SPOLSZCZENIE ZAINSTALOWANE POMYŚLNIE ===")
    print(f"Docelowy plik gry: {docelowy}")
    print(f"Kopia oryginału:   {kopia}")
    print()
    print("Co znajdziesz w grze (Menu -> Ustawienia):")
    print("  * Przełącznik języka: Polski / English")
    print("  * Styl widoku: Nocna Trasa (V5) (wariant ciemny i jasny + wybór koloru dialogów)")
    print("  * Panele boczne V5 (HUD): działają opcjonalnie w każdym motywie")
    print()
    print("Aby wrócić do oryginalnej wersji Steam, uruchom PRZYWROC_ORYGINAL.bat lub parametr --przywroc.")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(
        description="Instalator spolszczenia Vampire: The Masquerade — Night Road"
    )
    ap.add_argument(
        "--katalog-gry",
        type=Path,
        help="ścieżka do folderu z grą (zawierającego podkatalog resources)",
    )
    ap.add_argument(
        "--przywroc",
        action="store_true",
        help="przywraca oryginalny plik app.asar z kopii app.asar.oryginal",
    )
    ap.add_argument(
        "--bez-pauzy",
        action="store_true",
        help="nie zatrzymuj skryptu po zakończeniu",
    )
    args = ap.parse_args()

    print("Instalator spolszczenia: Vampire: The Masquerade — Night Road")
    print()

    if sprawdz_czy_gra_dziala():
        print(
            "BŁĄD: Gra NightRoad.exe jest aktualnie uruchomiona. Zamknij ją i uruchom instalator ponownie.",
            file=sys.stderr,
        )
        return 1

    katalog_gry = args.katalog_gry
    if katalog_gry is None:
        katalog_gry = wykryj_katalog_gry()
        if katalog_gry is not None:
            print(f"Wykryto instalację gry: {katalog_gry}")
        elif args.bez_pauzy:
            print(
                "BŁĄD: Nie wykryto automatycznie folderu gry. Podaj ścieżkę przez --katalog-gry.",
                file=sys.stderr,
            )
            return 1
        else:
            katalog_gry = popros_o_katalog_gry()

    resources_dir = _znajdz_resources_w_katalogu(katalog_gry)
    if resources_dir is None:
        print(f"BŁĄD: Nie znaleziono pliku resources/app.asar w: {katalog_gry}", file=sys.stderr)
        return 1

    if args.przywroc:
        rc = przywroc_oryginal(resources_dir)
    else:
        rc = instaluj_latke(resources_dir)

    if not args.bez_pauzy and sys.stdin and sys.stdin.isatty():
        try:
            input("\nNaciśnij Enter, aby zamknąć okno...")
        except (EOFError, KeyboardInterrupt):
            pass
    return rc


if __name__ == "__main__":
    sys.exit(main())
