# Vampire: The Masquerade — Night Road (Spolszczenie PL — v1.3)

Kompletne, nieoficjalne spolszczenie gry ***Vampire: The Masquerade — Night Road*** (gra podstawowa wraz z dodatkami DLC *Usurpers and Outcasts* oraz *Secrets and Shadows*).

### 👉 [Pobierz spolszczenie (ZIP)](https://github.com/TomasWarchol/Vampire-The-Masquerade-Night-Road-Spolszczenie/archive/refs/heads/main.zip)

> **Ważne:** Ta paczka zawiera **wyłącznie łatkę polonizującą** — nie ma w niej żadnych oryginalnych plików gry i nie pozwala uruchomić gry samodzielnie. Do działania wymaga legalnej kopii gry na Steamie.
>
> Po pobraniu paczki w środku znajdziesz też zwykły plik tekstowy **[INSTRUKCJA.txt](INSTRUKCJA.txt)**, który otworzysz w Notatniku.

---

## Jak zainstalować (Windows 10 / 11)

Nie trzeba instalować żadnych programów, Pythona ani dodatkowych bibliotek.

1. **[Pobierz paczkę ze spolszczeniem (ZIP)](https://github.com/TomasWarchol/Vampire-The-Masquerade-Night-Road-Spolszczenie/archive/refs/heads/main.zip)** i rozpakuj archiwum w dowolne miejsce na dysku.
2. Upewnij się, że gra jest **zamknięta**.
3. Kliknij dwukrotnie plik **ZAINSTALUJ_SPOLSZCZENIE.bat**.
4. Instalator sam znajdzie grę na Steamie, zrobi kopię zapasową oryginału i wgra spolszczenie. Po wszystkim uruchom grę normalnie przez Steam.

---
<img width="1920" height="1017" alt="image" src="https://github.com/user-attachments/assets/9f009d86-21e5-4116-8d1d-e3c50d5c2092" />

## Co daje spolszczenie

- **100% gry i obu DLC po polsku** — ponad 29 000 zredagowanych kwestii i opisów z oficjalną polską terminologią *Wampira: Maskarady V5* oraz poprawną polską odmianą imion, klanów, pojazdów i broni.
- **Przełącznik języka w locie** — w `Menu → Ustawienia` możesz przełączać się między polskim i angielskim w trakcie rozgrywki.
- **Nowy, opcjonalny widok „Nocna Trasa (V5)”** — tryb ciemny i jasny zaprojektowany do wygodnego czytania oraz 6 opcji wyróżniania dialogów.
- **Opcjonalne panele boczne V5** — boczne karty ze stanem wampira, zasobami, relacjami, przekonaniami, atrybutami, umiejętnościami i dyscyplinami (działają w każdym trybie tła).
- **Polskie nagłówki graficzne i osiągnięcia** — 31 ostrych nagłówków rozdziałów i sekcji w wysokiej rozdzielczości oraz pełne tłumaczenie 30 osiągnięć i menu gry.

---

## Historia zmian

### v1.3
- **Poprawki językowe i płci postaci z testów w grze** — poprawiono formy płci gracza w rozmowach z Elin Olivecroną (`5_migrant_camp`) i Dove (`7_halfway_to_dawn`), dopracowano stylistykę wizji z księżycem w Tucson (`last_three_intros`) oraz opis Forda Mustanga z 1973 roku (`tucson`).

### v1.2
- **Informacja o wersji w grze** — na ekranie `Menu → Ustawienia` dodano wyświetlanie aktualnej wersji spolszczenia (`v1.2`).

### v1.1
- **Pełna odmiana marek i modeli pojazdów** — dodano wszystkie przypadki i rodzaj gramatyczny dla 48 aut gracza oraz 5 aut łowców (ponad 740 przeredagowanych kwestii bez nawiasowych skrótów).
- **Poprawki płci, stylu, interfejsu i szwów silnika** — ujednolicono pauzy dialogowe, poprawiono wycieki form rodzajowych, zlikwidowano sklejania linii i braki wielkich liter wykryte w 1 000 przebiegach testowych oraz uzupełniono komunikaty UI.
- **Pełna weryfikacja jakości** — 29 037 / 29 037 rekordów zatwierdzonych, 0 błędów walidatora i leksykonu.

---

## Jak wrócić do oryginału

- Kliknij dwukrotnie **PRZYWROC_ORYGINAL.bat** w folderze ze spolszczeniem, **albo**
- na Steamie wybierz: **Właściwości → Zainstalowane pliki → Sprawdź spójność plików gry**.

---

## Linux / Steam Deck / macOS

W rozpakowanym folderze otwórz terminal i uruchom:

```bash
python3 instaluj_spolszczenie.py
```

Przywrócenie oryginału:

```bash
python3 instaluj_spolszczenie.py --przywroc
```

---

## Informacje prawne

Niekomercyjna lokalizacja fanowska stworzona przez społeczność. W repozytorium nie ma żadnych chronionych prawem autorskim materiałów oryginalnej gry. Autorskie skrypty i dodatki interfejsu udostępnione są na licencji [MIT](LICENSE).

*Vampire: The Masquerade* oraz *World of Darkness* są znakami towarowymi Paradox Interactive AB. Gra *Night Road* została wydana przez Choice of Games LLC (autor: Kyle Marquis).
