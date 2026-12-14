# -*- coding: utf-8 -*-
"""Narzędzie do rozpakowywania i pakowania archiwów Electron ASAR (czysty Python 3.10+).

Format nagłówka ASAR (Chromium Pickle):
  uint32(4)          - rozmiar pola payload_size (zawsze 4)
  uint32(header_size)
  uint32(header_size - 4)
  uint32(json_len)
  <json_len bajtów UTF-8>
  <padding zerowy do wielokrotności 4 bajtów>
  <konkatenacja zawartości wszystkich spakowanych plików>
"""

from __future__ import annotations

import argparse
import json
import struct
import sys
from pathlib import Path


def _align4(n: int) -> int:
    return (n + 3) & ~3


def czytaj_naglowek(asar_path: Path) -> dict:
    """Odczytuje i zwraca drzewo JSON nagłówka z pliku ASAR bez rozpakowywania danych."""
    if not asar_path.is_file():
        raise FileNotFoundError(f"Brak pliku ASAR: {asar_path}")
    with asar_path.open("rb") as f:
        nagl = f.read(16)
        if len(nagl) != 16:
            raise EOFError(f"Nieprawidłowy lub uszkodzony nagłówek ASAR: {asar_path}")
        _, _, _, json_len = struct.unpack("<IIII", nagl)
        header_bytes = f.read(json_len)
        if len(header_bytes) != json_len:
            raise EOFError(f"Nieoczekiwany koniec nagłówka ASAR: {asar_path}")
    return json.loads(header_bytes.decode("utf-8"))


def wyodrebnij_unpacked(node: dict) -> dict | None:
    """Rekurencyjnie wyodrębnia z nagłówka ASAR wyłącznie gałęzie z `unpacked: true`."""
    if node.get("unpacked"):
        return json.loads(json.dumps(node))
    if "files" not in node:
        return None
    zebrane: dict[str, dict] = {}
    for nazwa, dziecko in node["files"].items():
        pod = wyodrebnij_unpacked(dziecko)
        if pod is not None:
            zebrane[nazwa] = pod
    if zebrane:
        return {"files": zebrane}
    return None


def rozpakuj(asar_path: Path, cel_dir: Path, unpacked_meta_out: Path | None = None) -> None:
    if not asar_path.is_file():
        raise FileNotFoundError(f"Brak pliku ASAR: {asar_path}")
    cel_dir.mkdir(parents=True, exist_ok=True)

    with asar_path.open("rb") as f:
        _, header_size, _, json_len = struct.unpack("<IIII", f.read(16))
        header_bytes = f.read(json_len)
        header = json.loads(header_bytes.decode("utf-8"))
        base_offset = 8 + header_size

        licznik = 0
        pominiete = 0

        def walk(node: dict, rel: Path) -> None:
            nonlocal licznik, pominiete
            if "files" in node:
                (cel_dir / rel).mkdir(parents=True, exist_ok=True)
                for nazwa, dziecko in node["files"].items():
                    walk(dziecko, rel / nazwa)
            else:
                if node.get("unpacked"):
                    pominiete += 1
                    return
                offset = int(node["offset"])
                size = int(node["size"])
                f.seek(base_offset + offset)
                dane = f.read(size)
                if len(dane) != size:
                    raise EOFError(f"Nieoczekiwany koniec pliku przy odczycie: {rel}")
                out_path = cel_dir / rel
                out_path.parent.mkdir(parents=True, exist_ok=True)
                out_path.write_bytes(dane)
                licznik += 1

        walk(header, Path())

    if unpacked_meta_out is not None:
        meta = wyodrebnij_unpacked(header)
        if meta is not None:
            unpacked_meta_out.parent.mkdir(parents=True, exist_ok=True)
            unpacked_meta_out.write_text(
                json.dumps(meta, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )

    print(f"Rozpakowano {licznik} plików do: {cel_dir} (pominięto unpacked: {pominiete})")


def _scal_wezly(cel: dict, dodatek: dict) -> None:
    """Rekurencyjnie scala drzewo metadanych `unpacked` z istniejącym drzewem ASAR."""
    if dodatek.get("unpacked"):
        cel["unpacked"] = True
    cel_files = cel.setdefault("files", {})
    for nazwa, wezel in dodatek.get("files", {}).items():
        if nazwa in cel_files and "files" in cel_files[nazwa] and "files" in wezel:
            _scal_wezly(cel_files[nazwa], wezel)
        elif nazwa not in cel_files:
            cel_files[nazwa] = wezel


def spakuj(zrodlo_dir: Path, asar_path: Path, unpacked_meta: Path | None = None) -> None:
    if not zrodlo_dir.is_dir():
        raise NotADirectoryError(f"Brak katalogu źródłowego: {zrodlo_dir}")
    asar_path.parent.mkdir(parents=True, exist_ok=True)

    bufs: list[bytes] = []
    offset_acc = 0

    def build_tree(katalog: Path) -> dict:
        nonlocal offset_acc
        files_dict: dict[str, dict] = {}
        for wpis in sorted(katalog.iterdir(), key=lambda p: p.name):
            if wpis.is_dir():
                files_dict[wpis.name] = build_tree(wpis)
            elif wpis.is_file():
                dane = wpis.read_bytes()
                size = len(dane)
                files_dict[wpis.name] = {
                    "size": size,
                    "offset": str(offset_acc),
                }
                bufs.append(dane)
                offset_acc += size
        return {"files": files_dict}

    tree = build_tree(zrodlo_dir)
    if unpacked_meta is not None and unpacked_meta.is_file():
        meta = json.loads(unpacked_meta.read_text(encoding="utf-8"))
        _scal_wezly(tree, meta)
    json_bytes = json.dumps(tree, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    json_len = len(json_bytes)
    padded_json_len = _align4(json_len)
    padding = b"\x00" * (padded_json_len - json_len)
    payload_size = 4 + padded_json_len  # uint32(json_len) + padded JSON
    header_size = 4 + payload_size       # uint32(payload_size) + payload

    with asar_path.open("wb") as out:
        out.write(struct.pack("<IIII", 4, header_size, payload_size, json_len))
        out.write(json_bytes)
        out.write(padding)
        for chunk in bufs:
            out.write(chunk)

    print(f"Spakowano {len(bufs)} plików ({offset_acc} B danych) → {asar_path}")


def main() -> None:
    ap = argparse.ArgumentParser(description="Rozpakowywanie i pakowanie plików Electron .asar")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_unp = sub.add_parser("rozpakuj", help="Rozpakuj .asar do katalogu")
    p_unp.add_argument("asar", type=Path)
    p_unp.add_argument("katalog", type=Path)
    p_unp.add_argument(
        "--zapisz-unpacked-meta",
        type=Path,
        help="opcjonalny plik JSON wyjściowy dla metadanych unpacked",
    )

    p_pak = sub.add_parser("spakuj", help="Spakuj katalog do .asar")
    p_pak.add_argument("katalog", type=Path)
    p_pak.add_argument("asar", type=Path)
    p_pak.add_argument("--unpacked-meta", type=Path, help="opcjonalny JSON z wpisami unpacked")

    args = ap.parse_args()
    if args.cmd == "rozpakuj":
        rozpakuj(args.asar, args.katalog, unpacked_meta_out=args.zapisz_unpacked_meta)
    elif args.cmd == "spakuj":
        spakuj(args.katalog, args.asar, unpacked_meta=args.unpacked_meta)


if __name__ == "__main__":
    main()
