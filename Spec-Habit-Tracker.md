# Spec: Eigener Gewohnheiten-Tracker (Ersatz für Habitify)

Stand: 22.12.2026 · Version 1 live · Etappe A gebaut (A1 Backup, A2 Gewohnheiten verwalten, siehe Abschnitt 10) · Etappe B gebaut (Notizen, 12-Monats-Übersicht, siehe Abschnitt 11) · Etappe C gebaut (Avatar, Ränge und Abzeichen, siehe Abschnitt 12) · Etappe D1 gebaut (Neuinstallation startet leer, siehe Abschnitt 13) · Etappe E gebaut (Gesamtkalender, Joker und Rettung für Wochenziele, Zähler, eigene Unterpunkte, siehe Abschnitt 14) · Etappe F gebaut (neuer Avatar, siehe Abschnitt 15) · Etappe G gebaut (Backup-Hinweis, Auswertung für den Zähler, siehe Abschnitt 16) · Etappe H gebaut (Heute-Liste sortiert, Gestern nachtragen, siehe Abschnitt 17) · Etappe I gebaut (Mengen und Dauer, siehe Abschnitt 18) · Etappe J gebaut (Leiste, Einstellungen, kompakte Gewohnheiten, siehe Abschnitt 19) · Etappe K gebaut (Zurück-Wischen, Ticken beim Abhaken, Kampftag-Animation, siehe Abschnitt 20; K3 auf dem iPhone noch zu prüfen)
Name: *Agoge* (entschieden 06.12.2026, siehe Abschnitt 9)

---

## 1. Ziel und Nutzer
Eine eigene Web-App (PWA) ersetzt Habitify. Sie liegt mit eigenem Icon auf dem iPhone-Home-Bildschirm und dient dazu, tägliche und wöchentliche Gewohnheiten abzuhaken, Streaks zu verfolgen und den Verlauf je Gewohnheit im Kalender zu sehen.
- **Version 1:** nur ein Nutzer (der Projektinhaber), ein Gerät (iPhone).
- **Später:** Die Familie soll die App auch nutzen und sich gegenseitig sehen können. Das braucht Server und Login und kommt in eine spätere Stufe (Backlog). Das Datenmodell bekommt deshalb schon jetzt ein Feld `userId`, damit die Daten später umziehen können.

## 2. Ablauf aus Nutzersicht
1. App über das Icon öffnen. Oben steht der **englische Motivationsspruch des Tages**, darunter die **Heute-Liste** mit allen heute fälligen Gewohnheiten und ihrem Streak.
2. **Gewohnheit antippen:** Sie wird abgehakt. Nochmal tippen hebt den Haken wieder auf.
3. **Gewohnheit mit Auswahl** (nur Ausdauer): Antippen öffnet die Auswahl Laufen, Radfahren oder Schwimmen. Erst mit der Wahl ist die Gewohnheit erledigt. Nochmal Antippen nimmt Haken und Wahl zurück. *(Geändert 05.12.2026: Krafttraining ohne Auswahl, Morgensport ohne Übungsliste, beides im Backlog.)*
4. *(entfällt in Version 1, siehe Backlog Punkt 10)*
5. **Wochenziele** (Kraft 3×, Ausdauer 2×) zeigen den Fortschritt der laufenden Woche, z. B. „1/3“.
6. **Antippen des Namens bzw. Streaks** öffnet den **Monatskalender** dieser Gewohnheit. Abgehakt wird in der Heute-Liste über den **Kreis links** (entschieden 06.12.2026). Dort kann jeder vergangene Tag nachträglich abgehakt oder korrigiert werden. Streaks und Joker werden danach neu berechnet.
7. **Fehlerfälle:** Wird etwas versehentlich abgehakt, wird es durch nochmaliges Tippen zurückgenommen. Eine Rückfrage gibt es nicht *(Ausnahme seit Etappe I: Sind Mengen eingetragen, fragt die App nach)*. Ist der Speicher leer (z. B. nach Neuinstallation), startet die App mit den fest hinterlegten Gewohnheiten und ohne Historie.

## 3. Muss-Funktionen (Version 1)
- Heute-Liste mit Abhaken und Rückgängig
- Gewohnheitstypen: täglich · an bestimmten Wochentagen · X-mal pro Woche
- Auswahl-Unterpunkte (eine Option wählen) bei Ausdauer
- Streak je Gewohnheit, mit Joker-Regel und Streak-Rettung (Abschnitt 6)
- Monatskalender je Gewohnheit, nachträgliches Ändern beliebiger vergangener Tage
- Englischer Motivationsspruch, einer pro Tag
- Hell/Dunkel folgt der iPhone-Einstellung
- Installierbar als PWA (Icon, Vollbild, offline nutzbar)

## 4. Rahmen, Nicht-Ziele und Backlog
**Rahmen**
- Gebaut auf dem privaten Mac mit Claude Code. Gehostet kostenlos über GitHub Pages (HTTPS ist für die Installation auf dem iPhone nötig).
- Technik bewusst einfach: reines HTML, CSS und JavaScript, kein Framework, kein Build-Schritt. Dazu ein `manifest.json` (Icon, Name) und ein Service Worker, damit die App offline läuft.
- Installation: Seite in Safari öffnen, Teilen-Menü, „Zum Home-Bildschirm“.
- Daten: nur private Gewohnheitsdaten, keine Konzerndaten.
- Aufwand: Wochenendprojekt, Fertigstellung bis Sonntag, 06.12.2026.

**Nicht-Ziele (Version 1)**
- Keine Push-Erinnerungen (würden auf dem iPhone einen Server brauchen)
- Keine Mengen- oder Dauerangaben (Minuten, Liter) *(seit Etappe I möglich, Abschnitt 18)*
- Kein Gesamtkalender in Prozent, keine Statistiken über den Kalender hinaus *(seit Etappe B gibt es die 12-Monats-Übersicht je Gewohnheit, Abschnitt 11; seit Etappe E1 den Gesamtkalender, Abschnitt 14; seit Etappe G2 die Auswertung für den Zähler, Abschnitt 16)*
- Kein Import aus Habitify, Neustart ohne Altdaten
- Kein Sync. *(Geändert 06.12.2026: Backup per Export/Import gibt es seit Etappe A1, siehe Abschnitt 10. Ohne regelmäßiges Backup gilt weiter: Wird die App gelöscht, sind die Daten weg.)*

**Backlog (später, nicht jetzt bauen)**
1. Gewohnheiten in der App anlegen, bearbeiten und archivieren (in Version 1 fest im Code) → **erledigt in Etappe A2**
2. Familie: mehrere Nutzer, gegenseitig sehen (Server, Login, z. B. Online-Datenbank)
3. Backup: Export und Import als Datei (**erledigt in Etappe A1**), später automatischer Sync
4. Mengen und Dauer (z. B. 20 Minuten) → **erledigt in Etappe I** (Abschnitt 18). Entschieden am 22.12.2026:
   - **Wofür:** Jede Gewohnheit kann wahlweise Mengen bekommen, z. B. Lesen in Seiten, Meditation in Minuten, Laufen in Kilometern und Minuten.
   - **Bis zu zwei Werte** je Gewohnheit, z. B. Laufen: km und Minuten.
   - **Dazuzählen:** Jede Eingabe wird addiert (morgens 10 + abends 20 = 30 Seiten). Die letzte Eingabe lässt sich zurücknehmen, Korrekturen gehen im Kalender.
   - **Kein Tagesziel:** Jede Menge macht den Tag erledigt, ein Haken ohne Zahl bleibt möglich. Streak, Joker und Kampftage rechnen unverändert.
   - **Auswertung:** Jahr (Summe, bester Tag), Monat und Wochen (wie beim Zähler) sowie Durchschnitt an Tagen mit Eintrag. Wichtig: Sie darf nicht unübersichtlich werden.
5. Gesamtkalender mit Erfüllungsgrad in % → **erledigt in Etappe E1** (Abschnitt 14)
6. Erinnerungen
7. Joker und Streak-Rettung auch für Wochenziele → **erledigt in Etappe E2** (Abschnitt 6, W6–W11)
8. Notizen: je Gewohnheit und Tag eine kurze Notiz (z. B. „nur 10 Minuten, Knie zwickt“) → **erledigt in Etappe B**
9. Jahres- und Monatsübersicht: Raster der letzten 12 Monate je Gewohnheit (ein Kästchen pro Tag, erledigt/Joker/verpasst) → **je Gewohnheit erledigt in Etappe B**; zusammengefasst über alle Gewohnheiten **erledigt in Etappe E1**
10. Übungs-Checkliste beim Morgensport (Übungen optional, beeinflussen den Erledigt-Status nicht; Übungen noch festzulegen) → **erledigt in Etappe E3b** als eigene Unterpunkte (Abschnitt 14)
11. Auswahl beim Krafttraining (Vorschlag: Ganzkörper · Oberkörper · Beine · Kettlebell) → **erledigt in Etappe E3b** als eigene Unterpunkte statt fester Auswahl (Abschnitt 14)
12. Avatar mit Skins, die durch Streaks freigeschaltet werden (z. B. bei 7, 30, 100 Tagen), ohne Kauf. Geht auch ohne Server. → **erledigt in Etappe C** (Abschnitt 12)
13. High Five: anderen Familienmitgliedern ein Daumen-hoch schicken. Braucht die Familienstufe mit Server (Punkt 2).
14. Zähler pro Tag: eine Übung mehrmals am Tag machen und jedes Mal antippen (z. B. Liegestütz, 5–6× am Tag 20 Stück). → **erledigt in Etappe E3a** (Abschnitt 14). Deckt einen Teil von Punkt 4 ab.
15. Avatar überarbeiten: feinere Zeichnung, männlich/weiblich, mehr Auswahl beim Aussehen schon ab dem ersten Rang (z. B. Hautton, Frisur, Haarfarbe, Bart, Kleidung). → **erledigt in Etappe F** (Abschnitt 15)
16. Backup-Hinweis: Die App merkt sich, wann zuletzt ein Backup exportiert wurde, zeigt das in der Ansicht „Daten“ an und erinnert beim Öffnen, wenn es zu lange her ist (Vorschlag: 30 Tage). Geht ohne Server. → **erledigt in Etappe G1** (Abschnitt 16)
17. Auswertung für den Zähler: Summen pro Woche und Monat (z. B. „420 Liegestütze diese Woche“) und der beste Tag. Geht ohne Server. → **erledigt in Etappe G2** (Abschnitt 16)
18. Heute-Liste: Offenes nach oben, Erledigtes nach unten, Zähler immer ganz oben. → **erledigt in Etappe H1** (Abschnitt 17)
19. „Gestern vergessen?“: gestern Offenes auf der Startseite nachtragen. → **erledigt in Etappe H2** (Abschnitt 17)
20. Erledigte Gewohnheiten in der Heute-Liste einklappen. → **erledigt in Etappe H3** (Abschnitt 17)
21. Spürbares Feedback (Idee vom 22.12.2026): kurze Vibration beim Abhaken, stärker beim erfüllten Kampftag. Die übliche Web-Funktion `navigator.vibrate` gibt es auf dem iPhone nicht. Möglich wäre nur ein Umweg über ein Schalter-Element (seit iOS 18, leichtes „Ticken“, ohne Garantie, zuerst auf dem iPhone testen). Sichere Alternative: kräftigere Animation beim Kampftag. → **gebaut in Etappe K3** (Abschnitt 20)

22. Gesamtkalender und Einstellungen ohne Scrollen erreichbar → **Etappe J** (Abschnitt 19), als Leiste am unteren Rand
23. Gewohnheiten kompakter verwalten, auf- und zuklappbar → **Etappe J** (Abschnitt 19)
24. „Einstellungen“ statt „Daten“, mit Unterseiten → **Etappe J** (Abschnitt 19)
25. Zurück-Wischen vom linken Rand → **erledigt in Etappe K1** (Abschnitt 20)

## 5. Daten
**Gewohnheiten** *(bis Etappe A2 fest im Code; seit A2 im Speicher und in der App verwaltet. Diese Liste ist die Startliste nur noch für die Migration von Version-1-Daten und Backups im Format 1. Eine Neuinstallation (leerer Speicher) startet seit Etappe D1 mit leerer Liste, siehe Abschnitt 13.)*

| Gewohnheit | Rhythmus | Unterpunkte |
|---|---|---|
| Duolingo | täglich | – |
| Deepstash (Lesen) | täglich | – |
| Schach-Taktikaufgaben | täglich | – |
| Morgensport-Routine | täglich | – (Übungs-Checkliste im Backlog) |
| Morgenroutine | täglich | – |
| Körperpflege | täglich | – |
| Krafttraining | 3× pro Woche, beliebige Tage | – (Auswahl im Backlog) |
| Ausdauer | 2× pro Woche, beliebige Tage | Auswahl: Laufen · Radfahren · Schwimmen |

**Speicherung:** im Browserspeicher des iPhones (localStorage), also nur auf diesem einen Gerät.

**Was gespeichert wird:** nur die **Rohdaten**, also je Gewohnheit und Datum: erledigt ja/nein und bei Ausdauer die gewählte Option. Dazu `userId` und das Startdatum je Gewohnheit. Seit Etappe B zusätzlich je Gewohnheit und Tag eine optionale Notiz (getrennt von den Haken gespeichert). Seit Etappe E3a bei Gewohnheiten mit Zähler die Sätze des Tages, seit E3b die abgehakten Unterpunkte (getrennt von den Haken), seit Etappe I die eingetragenen Mengen.

**Namen in der Startliste** sind seit 06.12.2026 neutral formuliert, weil das Repository öffentlich ist. Gespeichert und gerechnet wird nur mit den Kennungen (`id`); die Namen auf dem Gerät stehen im Speicher und werden durch eine Änderung der Startliste nicht berührt.

**Speicherschlüssel:** `agoge-data-v6` (die Daten, seit Etappe I mit Mengen), `agoge-data-v5` (Stand nach Etappe H, seit der Migration zu v6 eingefroren, nur Sicherung), `agoge-data-v4` (Stand nach Etappe E2, seit der Migration zu v5 eingefroren, nur Sicherung), `agoge-data-v3` (Stand nach Etappe B, seit der Migration zu v4 eingefroren, nur Sicherung), `agoge-data-v2` (Stand nach A2, seit der Migration zu v3 eingefroren, nur Sicherung), `agoge-data-v1` (Stand von Version 1, eingefroren, nur Sicherung), `agoge-before-import` (Stand vor dem letzten Import), `agoge-data-v6-defekt` (nur falls der Speicher je unlesbar wäre; vorher `agoge-data-v5-defekt`, `agoge-data-v4-defekt`, `agoge-data-v3-defekt` bzw. `agoge-data-v2-defekt`), `agoge-ui` (seit Etappe C: nur Anzeige-Zustand, kein Backup; seit Etappe G1 auch der Tag des letzten Backups). Siehe Abschnitte 10 bis 12, 14, 16 und 18.

**Was nicht gespeichert wird:** Streaks und Joker. Sie werden bei jedem Öffnen und nach jeder Änderung **aus der Historie neu berechnet**. Nur so bleiben sie richtig, wenn vergangene Tage nachträglich geändert werden. Das ist wie eine Excel-Formel statt eines fest eingetragenen Werts.

**Menge:** wenige Einträge pro Tag, die Historie bleibt unbegrenzt. Jeder Eintrag bleibt änderbar.

## 6. Fachregeln (Streak, Joker, Rettung)
Quelle: Vorgaben des Projektinhabers vom 05.12.2026. Die mit *(Annahme)* markierten Punkte hat Claude ergänzt, sie sind noch nicht bestätigt.

**Tägliche Gewohnheiten und feste Wochentage**
1. **Fällig** ist ein Tag ab dem Startdatum der Gewohnheit und nur an ihren Rhythmustagen. Nicht fällige Tage zählen nicht und brechen nichts.
2. **Heute** zählt +1, sobald abgehakt. Solange heute offen ist, bricht nichts. Erst nach Mitternacht gilt der Tag als verpasst.
3. **Joker-Konto je Gewohnheit:** Jeden Montag kommt 1 Joker dazu, auch ohne perfekte Woche. Höchstens **4** können angesammelt werden. Den ersten Joker gibt es am Starttag der Gewohnheit (entschieden 05.12.2026). Die Gutschrift passiert zu Beginn des Montags, also bevor der Montag selbst bewertet wird. *(Annahme)*
4. **Verpasster Tag mit Joker:** Der Joker wird automatisch verbraucht, der Tag zählt als **Joker-Tag +1** im Streak. Das gilt **nur, wenn der Streak gerade größer als 0 ist**: Ein Joker schützt einen laufenden Streak, er erzeugt keinen. Steht der Streak auf 0 (noch nie abgehakt oder nach einem Bruch), bleibt der Joker auf dem Konto und der Tag zählt nicht (entschieden 05.12.2026, Testfälle T9, T10).
5. **Verpasster Tag ohne Joker:** Der Streak fällt auf **0**.
6. **Streak-Rettung:** Nach einem Bruch läuft ein Rettungsfenster von **genau 7 Tagen**, beginnend am Tag nach dem Bruch (entschieden 05.12.2026). Sind darin alle fälligen Tage erledigt (**ohne** Joker-Verbrauch), lebt der alte Streak wieder auf. Neuer Streak = alter Streak + 1 (der Bruchtag) + alle Tage seitdem. Während das Fenster läuft, zählt der Streak sichtbar ab 0 hoch, mit dem Hinweis „Rettung läuft bis …“ (letzter Tag des Fensters).
7. Die Berechnung läuft **chronologisch** vom Startdatum bis heute durch.
8. **Wann die Rettung gelingt:** sobald der 7. Tag des Fensters abgehakt ist. Ist der 7. Tag heute und noch offen, läuft die Rettung noch. *(Annahme)*
9. **Joker im Fenster:** Muss im Fenster ein Joker verbraucht werden, ist die Rettung sofort gescheitert, der Hinweis verschwindet. Der Joker-Tag zählt trotzdem +1. *(Annahme)*
10. **Zweiter Bruch im Fenster:** Die erste Rettung ist gescheitert. Ein neues 7-Tage-Fenster beginnt; „alter Streak“ ist dann der Stand, der direkt vor dem zweiten Bruch sichtbar war. *(Annahme, Testfall T4d)*
11. **Bruch bei Streak 0:** Es gibt nichts zu retten, also kein Rettungsfenster. *(Annahme, Testfall T4e)*

**Wochenziele (Kraft 3×, Ausdauer 2×)** *(W6–W11 entschieden 19.12.2026, Etappe E2)*
- W1. Eine Woche läuft von **Montag bis Sonntag**. Pro Tag zählt höchstens ein Haken.
- W2. Der Streak zählt in **Wochen**: Eine Woche mit erreichtem Ziel zählt +1, eine verfehlte Woche setzt ihn auf 0 (Ausnahme Joker, W7).
- W3. Die **laufende Woche** zählt +1, sobald das Ziel erreicht ist (wie „Heute zählt, sobald abgehakt“). Ist es noch nicht erreicht, bricht sie nichts, bis sie am Sonntag endet. *(Annahme, Testfall T12)*
- W4. **Mehr als das Ziel** ist erlaubt und wird angezeigt (z. B. „4/3“), zählt aber nur als eine erreichte Woche. *(Annahme, Testfall T13)*
- W5. **Startwoche:** Gezählt wird ab dem Starttag. Eine angebrochene Startwoche, in der das Ziel verfehlt wird, kostet nichts, weil der Streak ohnehin bei 0 steht. *(Testfall T14)*
- W6. **Joker-Konto je Wochenziel:** 1 Joker in der Startwoche, danach alle **4 Wochen** einer (zu Beginn des Montags), höchstens **3**. *(Bis Etappe E1: weder Joker noch Rettung.)*
- W7. **Joker einsetzen:** Fehlt in einer abgelaufenen Woche **genau 1 Haken** und ist der Streak größer als 0, wird automatisch 1 Joker verbraucht und die Woche zählt +1. Bei „1× pro Woche“ gleicht er damit die ganze Woche aus.
- W8. **Bruch:** Fehlen 2 oder mehr Haken oder ist kein Joker da, fällt der Streak auf 0. Vorhandene Joker bleiben auf dem Konto.
- W9. **Rettung:** Wird in den **nächsten 2 Wochen** beide Male das Ziel ohne Joker erreicht, lebt der alte Streak wieder auf: alter Streak + 1 (Bruchwoche) + Wochen seitdem. Sie gelingt, sobald das Ziel der zweiten Woche erreicht ist. Wird im Fenster ein Joker verbraucht, ist sie gescheitert. Ein zweiter Bruch im Fenster ersetzt sie (wie Regel 10); bei Streak 0 gibt es nichts zu retten (wie Regel 11).
- W10. **Wochen mit Archivtagen** sind neutral (erreicht +1, verfehlt bricht nichts), verbrauchen keinen Joker und verlängern eine laufende Rettung um eine Woche. *(Anders als bei täglichen Gewohnheiten, wo die Rettung in Kalendertagen weiterläuft.)*
- W11. Die Regeln gelten auch rückwirkend, weil immer alles aus der Historie berechnet wird.

**Motivationsspruch:** feste Liste mit ca. 60 kurzen englischen Sprüchen im Code. Aus dem Datum wird eindeutig ein Spruch bestimmt, er bleibt also den ganzen Tag gleich.

## 7. Testfälle mit erwartetem Ergebnis
**Hinweis:** Der Projektinhaber hat diese Fälle nicht selbst vorab festgelegt, Claude hat sie entworfen. Das Vier-Augen-Prinzip ist damit geschwächt. **Der Projektinhaber prüft die erwarteten Ergebnisse vor dem Bau.**
Alle Fälle verwenden die Gewohnheit „Duolingo“ (täglich), außer es ist etwas anderes angegeben. Mo 07.12.2026 ist ein Montag.

| # | Situation | Erwartet |
|---|---|---|
| T1 | Start Mo 07.12. Mo–Fr erledigt. Heute ist Sa 12.12., noch offen. | Streak **5**, Joker **1**. Samstag ist offen, kein Bruch. |
| T2 | Start Mo 07.12. Mo, Di erledigt, **Mi verpasst**, Do–So erledigt. Stand So 13.12. abends. | Streak **7** (Mi ist Joker-Tag), Joker **0**. Am Mo 14.12. morgens: Joker **1**, Streak **7**. |
| T3 | Wie T2, zusätzlich **Fr 11.12. verpasst**. Stand So 13.12. abends. | Streak **2** (Sa, So), Joker **0**, Anzeige „Rettung läuft bis 18.12.“ (Fenster Sa 12.–Fr 18.12.) |
| T4a | Weiter wie T3: Mo 14.–So 20.12. alles erledigt. | Do 17.12. abends: Streak **6**, „Rettung läuft bis 18.12.“. Fr 18.12. abends: Rettung gelingt, Streak **12** (4 alt + 1 Bruchtag + 7 Fenstertage), kein Hinweis mehr. So 20.12. abends: Streak **14**, Joker **1**. |
| T4b | Weiter wie T3, aber **Mi 16.12. verpasst** (Joker vom 14.12. wird verbraucht), sonst alles erledigt. Stand So 20.12. abends. | Rettung scheitert, weil im Fenster ein Joker verbraucht wurde. Streak **9** (Sa, So + Mo, Di + Mi-Joker + Do–So), Joker **0**, kein Hinweis. |
| T4c | Weiter wie T3: Mo 14.–Fr 18.12. erledigt, **Sa 19.12. verpasst**, So 20.12. erledigt. Stand So 20.12. abends. | Rettung ist am 18.12. schon gelungen (Streak 12). Sa 19.12. liegt **nach** dem Fenster: Joker vom 14.12. wird verbraucht, Sa zählt +1. Streak **14**, Joker **0**. *(Dieser Fall unterscheidet das 7-Tage-Fenster vom alten „bis Sonntag der Folgewoche“: dort wäre die Rettung gescheitert.)* |
| T4d | Regel 10. Wie T3, aber **So 13.12. verpasst** statt erledigt. Ab Mo 14. bis So 20.12. alles erledigt. | Mo 14.12. morgens: Streak **0**, Joker **1** (Montags-Gutschrift), neue Rettung läuft bis **20.12.** (der alte Streak ist jetzt **1**, nämlich der Sa). *(Erst Mo morgens, weil So 13. abends noch „heute“ ist und nach Regel 2 nicht bricht.)* So 20.12. abends: Rettung gelingt, 1 + 1 + 7 = **9**, Joker **1**. |
| T4e | Regel 11. Wie T3, aber **Sa 12.12. verpasst** statt erledigt. Ab So 13.12. alles erledigt. | Weil der Streak schon auf 0 steht, gibt es nichts zu retten. Es wird **keine** Rettung angezeigt. So 20.12. abends: Streak **8** (So 13. bis So 20.), Joker **1**. |
| T5 | Start Mo 02.11. Jeden Tag bis So 13.12. erledigt (6 Wochen). Danach wird **Di 10.11. nachträglich auf „nicht erledigt“** gesetzt. | Vorher: Streak **42**, Joker **4** (Obergrenze). Nachher: Streak **42** (10.11. ist jetzt Joker-Tag), Joker **4** (Konto nach dem Verbrauch wieder aufgefüllt). |
| T6 | Start Mo 07.12. Woche 07.–13.12.: Kraft am Mo, Do und Sa. Ausdauer nur am Mi (Laufen). | Mi 09.12. abends: Kraft „1/3“, Wochen-Streak **0**, kein Bruch. So 13.12. abends: Kraft „3/3“, Wochen-Streak **1**; Ausdauer „1/2“, Wochen-Streak **0** (Woche läuft noch). Mo 14.12. morgens: Kraft „0/3“, Streak **1**; Ausdauer „0/2“, Streak **0**. |
| T7 | **Sichtprüfung Auswahl:** Ausdauer antippen, „Laufen“ wählen. Danach nochmal antippen. Zusätzlich: Auswahl öffnen und abbrechen. | Nach der Wahl: erledigt, Anzeige „Laufen“, gespeichert `{ done: true, option: "Laufen" }`. Nochmal tippen: Haken und Wahl weg. Abbrechen: bleibt unerledigt. *(Ersetzt den alten Übungslisten-Fall, geändert 05.12.2026)* |
| T8 | **Sichtprüfung:** App mehrmals am selben Tag öffnen, dann das Gerätedatum einen Tag weiterstellen. | Am selben Tag immer derselbe Spruch, am Folgetag ein anderer. |
| T9 | Regel 4. Start Mo 07.12., Mo und Di verpasst (nie abgehakt). Heute ist Mi 09.12., noch offen. | Streak **0**, Joker **1** (wird nicht verbraucht, weil es keinen Streak zu schützen gibt). |
| T10 | Regel 4. Start Mo 07.12., Mo verpasst, Di erledigt, Mi verpasst. Heute ist Do 10.12., noch offen. | Streak **2** (Di + Mi als Joker-Tag), Joker **0**. |
| T11 | Regel W2. Kraft, Start Mo 07.12. Woche 1 (07.–13.) 3×, Woche 2 (14.–20.) 3×, Woche 3 (21.–27.) nur 2×. | So 27.12. abends: „2/3“, Wochen-Streak **2** (Woche läuft noch). Mo 28.12. morgens: „0/3“, Wochen-Streak **3**, Joker **0**. *(Geändert 19.12.2026 durch Regel W7, vorher Streak 0.)* |
| T12 | Regel W3. Kraft, Start Mo 07.12. Mo, Di, Mi erledigt. Heute ist Mi 09.12. | „3/3“, Wochen-Streak **1** (zählt sofort, nicht erst Sonntag). |
| T13 | Regel W4. Kraft, Start Mo 07.12. Mo bis Do erledigt. Stand So 13.12. abends. | „4/3“, Wochen-Streak **1**. |
| T14 | Regel W5. Ausdauer, Start **Sa 05.12.** Sa und So nichts (Startwoche verfehlt). Woche 07.–13.: Mi und Fr erledigt. | Mo 07.12. morgens: „0/2“, Streak **0**. So 13.12. abends: „2/2“, Wochen-Streak **1**. |
| T15 | Kalender, Kette ab T5 (Start 02.11., alles bis 13.12. erledigt, Stand So 13.12.): **10. und 11.11.** auf „nicht erledigt“. | Streak **42**, Joker **4**. 10. und 11.11. zeigen **Joker-Tag**. |
| T16 | Wie T15, zusätzlich **12.11.** | Kein Joker übrig: Bruch (alter Streak 10), Rettung 13.–19.11. gelingt: 10 + 1 + 7 = 18, dann 24 Tage. Streak **42**, Joker **4**. 12.11. zeigt **gerettet**. |
| T17 | Wie T16, zusätzlich **13.11.** | Zweiter Bruch bei Streak 0, keine Rettung (Regel 11). Streak **30** (14.11.–13.12.), Joker **4**. 12. und 13.11. zeigen **verpasst**. |
| T18 | Wie T17, dann **13.11. wieder auf erledigt**. | Zurück zu T16: Streak **42**, Joker **4**. |
| T19 | Kraft wie T6 (Mo, Do, Sa), im Kalender **Do 10.12. entfernt**. | So 13.12. abends: „2/3“, Streak **0**, Kalender zeigt Woche 1 „2/3“. Mo 14.12. morgens: Streak **0**. |
| T20 | Tageszustände für T3, Stand So 13.12. | 07., 08., 10., 12., 13. erledigt · 09. Joker-Tag · 11. verpasst. Mit T4a bis Fr 18.12.: 11. wechselt auf **gerettet**. |
| T21 | **Sichtprüfung Kalender:** Kreis vs. Rest der Zeile; T5 von Hand nachklicken; Zukunft und Tage vor dem Start antippen; Ausdauer an einem vergangenen Tag; Blättern an den Grenzen. | Kreis hakt ab, Rest öffnet den Kalender. 10.11. wird Joker-Tag, Streak bleibt 42, nach „Fertig“ zeigt die Liste 🔥 42. Zukunft/vor Start: nichts passiert. Ausdauer: erst Auswahl, dann grün. „‹“ im Startmonat und „›“ im aktuellen Monat sind deaktiviert. |

Für alle Fälle gilt: Die Rechenlogik wird über Testdaten geprüft, **und** die App wird zusätzlich auf dem iPhone durchgeklickt.

## 8. Arbeitsweise mit Claude
- Erst Plan, Bau erst nach Zustimmung.
- Reihenfolge: (1) Heute-Liste mit Abhaken und Speichern → (2) Streak ohne Joker → (3) Joker und Rettung samt Tests T1–T5 → (4) Wochenziele und Auswahl bei Ausdauer → (5) Kalender → (6) Spruch, Design, PWA, GitHub Pages.
- Die Streak-Berechnung kommt als eigene, reine Funktion in eine separate Datei, damit sie sich mit T1–T6 automatisch testen lässt.
- Nach jedem Schritt ein Git-Commit.

## 9. Offene Fragen und Annahmen *(Vorschlag, noch nicht entschieden)*
1. ~~**Joker-Gutschrift**~~ **Entschieden 05.12.2026:** jeden Montag 1 Joker, auch ohne perfekte Woche, höchstens 4.
2. ~~**Rettungsfenster**~~ **Entschieden 05.12.2026:** genau 7 Tage ab dem Tag nach dem Bruch.
3. ~~**Morgensport**~~ **Entschieden 05.12.2026:** in Version 1 ohne Übungs-Checkliste, nur Haken. Checkliste im Backlog (Punkt 10).
4. ~~**Wochenziele**~~ **Entschieden 19.12.2026:** Joker und Rettung gelten auch für Wochenziele (Regeln W6–W10).
5. ~~**Krafttraining-Auswahl**~~ **Entschieden 05.12.2026:** in Version 1 ohne Auswahl, nur Haken und Wochenziel 3×. Auswahl im Backlog (Punkt 11).
6. ~~**Name und Icon**~~ **Entschieden 06.12.2026:** Name „Agoge“, Icon weißes Λ (Lambda) auf dunkelgrünem Grund. Sprüche selbst formuliert.

## 10. Etappe A: Backup und Gewohnheiten verwalten
Wichtigste Regel: **Die echten Daten auf dem iPhone dürfen nicht verloren gehen.**
Das Repository ist öffentlich. Echte Backups liegen nur im Ordner `private/`, der wie alle Dateien `agoge-backup-*.json` in `.gitignore` steht. Vor jedem Commit wird mit `git status` geprüft, dass keine Backup-Datei dabei ist.

### A1: Export und Import *(gebaut 06.12.2026, Speicherformat unverändert)*
- **Zugang:** Link „Daten“ unter der Heute-Liste, öffnet die Ansicht „Daten“.
- **Export:** Datei `agoge-backup-v1-JJJJ-MM-TT.json` *(seit 06.12.2026 mit Uhrzeit, siehe A2: `agoge-backup-v2-JJJJ-MM-TT-HHMM.json`)*. Inhalt: `app: "agoge"`, `formatVersion: 1`, `exportedAt` (Gerätezeit), `data` = genau der Speicherinhalt. Auf dem iPhone öffnet sich das Teilen-Menü (Web Share API, z. B. „In Dateien sichern“). Kann das Gerät keine Dateien teilen, wird die Datei heruntergeladen. Abbrechen des Teilen-Menüs ist kein Fehler.
- **Import:** Dateiauswahl ohne Typ-Vorgabe (iOS graut `.json` sonst manchmal aus). Die Datei wird vollständig geprüft (lesbares JSON, Kennung `agoge`, bekannte Formatversion, echte Daten im Format JJJJ-MM-TT, `done` ja/nein, Auswahl als Text, höchstens 5 MB). Dann Rückfrage mit Vorschau: Exportzeitpunkt, Anzahl Gewohnheiten und Einträge, Zeitraum, „Ersetzt alle aktuellen Daten“. Zum Vergleich zeigt die Ansicht auch den aktuellen Stand.
- **Sicherheit:** Bei Fehler oder „Abbrechen“ bleibt alles unverändert. Vor dem Ersetzen wird der bisherige Speicherinhalt Zeichen für Zeichen unter `agoge-before-import` abgelegt. Klappt das nicht, wird nichts ersetzt.
- **Code:** `backup.js` (reine Funktionen: Dateiname, Export, Prüfen, Übersicht), `data-view.js` (Ansicht), `replaceAllData` in `storage.js`. Service-Worker-Cache `agoge-v2`.

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| A-T1 | Export (Duolingo wie T3, Kraft wie T6, Ausdauer „Laufen“), Import in leere App | Gleiche Streaks, Joker, Rettung und Kalendertage | automatisch + Browser |
| A-T2 | 22 kaputte oder fremde Dateien (leer, kein JSON, fremde App, falsche Version, falsches Datum …) | Fehlermeldung, nichts verändert | automatisch + Browser |
| A-T3 | Import über vorhandene Daten, Rückfrage abbrechen | Nichts verändert | Browser |
| A-T9 | Dateiname am 06.12.2026 um 14:30 *(geändert 06.12.2026)* | `agoge-backup-v2-2026-12-06-1430.json`; zwei Backups am selben Tag heißen verschieden | automatisch |
| A-T10 | Ausdauer „Laufen“ exportieren und importieren | `{ done: true, option: "Laufen" }` bleibt | automatisch |
| A-T11 | Datei mit `formatVersion: 99` | „Die Datei ist neuer als diese App …“ | automatisch |
| A-T12 | Teilen-Menü öffnen und abbrechen | Keine Fehlermeldung, nichts verändert | iPhone |
| A-T13 | Erfolgreicher Import | Liste neu berechnet, `agoge-before-import` = alter Stand; schlägt Speichern fehl: nichts ersetzt | automatisch + Browser |
| A-T14 | iPhone (PWA im Vollbild) | Teilen-Menü erscheint, „In Dateien sichern“ klappt, Datei ist beim Import wählbar | iPhone |

### A2: Gewohnheiten verwalten *(gebaut 06.12.2026)*
- Anlegen (Name höchstens 40 Zeichen, Rhythmus täglich / Wochentage / X-mal pro Woche, Startdatum = heute), umbenennen, Reihenfolge ändern (↑/↓), archivieren, wiederherstellen, endgültig löschen mit Rückfrage. Rhythmus und Startdatum sind danach nicht änderbar.
- Neues Speicherformat v2 unter `agoge-data-v2` mit Gewohnheitsliste. Einmalige Migration aus `agoge-data-v1` und der bisherigen Liste in `habits.js`; der alte Schlüssel wird nie verändert. Import von v1-Backups bleibt möglich.
- Streaks und Joker weiter nur aus der Historie.
- **Bedienung:** Ansicht „Daten“, Bereich „Gewohnheiten“. Aktive Gewohnheiten mit ↑ ↓ · Umbenennen · Archivieren; „+ Neue Gewohnheit“ (Name, Rhythmus, bei Wochentagen Mo–So zum Antippen, bei X-mal pro Woche 1–7). Archivierte mit Wiederherstellen · Kalender (nur ansehen) · Löschen (Rückfrage mit Anzahl der Einträge).
- **Speicherformat v2:** `{ version: 2, userId, habits: [ { id, name, rhythm, days?, target?, startDate, options?, archived: [ { from, to } ] } ], entries }`. `to` ist der letzte archivierte Tag, `null` = gerade archiviert. Archivieren wirkt ab heute; Wiederherstellen beendet die Pause gestern (am selben Tag: Zeitraum entfällt). Neue Gewohnheiten bekommen eine Kennung `h-…`, die nie wiederverwendet wird.
- **Migration:** beim ersten Start ohne `agoge-data-v2`: Einträge aus `agoge-data-v1` plus Startliste werden als v2 gespeichert. `agoge-data-v1` wird nur gelesen. Läuft mehrfach ohne Wirkung.
- **Rechnen:** `isDueOn` (fällig = ab Start, nicht archiviert, bei Wochentagen nur an den gewählten Tagen). Nicht fällige Tage zeigt der Kalender als „nicht fällig“ bzw. „archiviert“, sie sind nicht antippbar; ein Haken an so einem Tag zählt nicht.
- **Backup:** Format 2 mit Gewohnheitsliste. Backups im Format 1 werden beim Import migriert.
- **Dateiname mit Uhrzeit** *(ergänzt 06.12.2026)*: `agoge-backup-v2-JJJJ-MM-TT-HHMM.json` (Gerätezeit), damit sich zwei Backups am selben Tag nicht überschreiben. Der Import prüft nur den Inhalt, nie den Namen; ältere Backups ohne Uhrzeit bleiben importierbar. Das Schutzmuster `agoge-backup-*.json` in `.gitignore` deckt beide Namensformen ab.
- **Service Worker** (`agoge-v3`, nach dem Dateinamen-Update `agoge-v4`): fragt bei jeder Datei beim Server nach (`no-cache`), damit nach einem Update keine alten und neuen Dateien gemischt werden.

**Entscheidungen vom 06.12.2026**
1. Archivieren = Pause: archivierte Tage sind nicht fällig. Montags-Joker werden weiter gutgeschrieben (höchstens 4). Wird am selben Tag wiederhergestellt, verschwindet der Archivzeitraum ganz. Eine laufende Rettung läuft in Kalendertagen weiter.
2. Rhythmus Wochentage: Rettungsfenster 7 Kalendertage. Sie gelingt, wenn der letzte fällige Tag im Fenster und alle fälligen Tage davor erledigt sind. Ohne fälligen Tag im Fenster scheitert sie.
3. Wochenziel mit Archivtagen in der Woche: neutrale Woche (erreicht +1, verfehlt bricht nichts).
4. Endgültig löschen entfernt auch alle Einträge der Gewohnheit.
5. Neue Gewohnheiten haben keine Auswahl-Optionen; Ausdauer behält „Laufen · Radfahren · Schwimmen“.
6. Name höchstens 40 Zeichen.

**Testfälle A2** (alle automatisch in `tests.html`, dazu im Browser durchgeklickt; Stand 06.12.2026: 139 von 139 grün): A-T4 (Migration v1, gleiche Werte, alter Schlüssel unverändert), A-T5 (neue Gewohnheit „Meditation“: Streak 0, Joker 1), A-T6 (Umbenennen), A-T7 (Archivieren/Wiederherstellen), A-T8 (alle bisherigen Tests grün), A-T15 (Migration zweimal), A-T16 (leerer Speicher), A-T17 (Wochentage Mo/Mi/Fr), A-T18 (Archiv Do–So, Streak bleibt), A-T19 (Wochenziel mit Archivtagen), A-T20 (Reihenfolge nach Neuladen), A-T21 (Löschen abbrechen/bestätigen), A-T22 (v1-Backup nach A2 importieren), A-T23 (leerer Name), A-T24 (echtes Backup aus `private/` läuft durch die Migration: gleiche Streaks, Joker und Kalendertage wie in der App vor dem Update; die Datei bleibt in `private/` und kommt nie ins Repository).

**A-T24 im Detail:** Die Sollwerte (`private/a-t24-erwartet.json`) wurden vor dem Umbau mit dem alten Code (Stand 5ea4358) aus dem echten Backup berechnet, für die Stände 06.12., 08.12. und 14.12.2026. `tests.html` vergleicht sie mit (1) der Migration des Speichers und (2) dem Import der Backup-Datei. Ohne `private/` (z. B. auf GitHub Pages) wird der Test übersprungen.

**Sichtprüfung auf dem iPhone (A2):** Nach dem Update dieselben Streaks und Joker wie vorher · Gewohnheit anlegen, umbenennen, verschieben, archivieren, wiederherstellen · Ruhetage und archivierte Tage im Kalender · Backup exportieren (Format 2).

## 11. Etappe B: Notizen und 12-Monats-Übersicht *(gebaut 06.12.2026)*
Wichtigste Regel wie in Etappe A: **Die echten Daten auf dem iPhone dürfen nicht verloren gehen.**

### B1: Speicherformat v3 und Backup-Format 3
- **Speicherformat v3** unter `agoge-data-v3`: `{ version: 3, userId, habits, entries, notes }` mit `notes = { "JJJJ-MM-TT": { habitId: "Text" } }`.
- Notizen stehen **getrennt** von den Haken. Entfernt man einen Haken, löscht `toggleDone` den ganzen Eintrag, die Notiz bleibt davon unberührt. Die Streak-Berechnung liest nur `entries`, eine Notiz kann den Erledigt-Status, Streak, Joker und Rettung also nie ändern.
- **Migration:** beim ersten Start ohne `agoge-data-v3` wird `agoge-data-v2` übernommen (alles gleich, Notizen leer). Gibt es nur `agoge-data-v1`, geht es über Version 2 weiter nach Version 3. Alte Schlüssel werden nur gelesen. Läuft mehrfach ohne Wirkung.
- **Backup Format 3** (Datei `agoge-backup-v3-JJJJ-MM-TT-HHMM.json`) mit Notizen. Backups im Format 1 und 2 bleiben importierbar und werden ohne Verlust übernommen (Notizen leer). Der Import prüft die Notizen (echtes Datum, Text, höchstens 200 Zeichen); die Vorschau zeigt die Anzahl der Notizen.
- Endgültig löschen entfernt auch die Notizen der Gewohnheit; die Rückfrage nennt ihre Anzahl.
- Service Worker `agoge-v5`.

### B2: Notizen im Monatskalender
- Umschalter **„Abhaken | Notiz“** über dem Kalender (entschieden 06.12.2026). Im Modus „Abhaken“ bleibt alles wie bisher (T21). Im Modus „Notiz“ öffnet ein Tipp unter dem Kalender ein Textfeld mit Abbrechen · Löschen · Speichern.
- **Erlaubte Tage:** alle Tage vom Start bis heute, auch Ruhetage und archivierte Tage. Nicht in der Zukunft und nicht vor dem Start. Bei archivierten Gewohnheiten sind Notizen nur lesbar (antippbar sind nur Tage mit Notiz).
- **Text:** höchstens 200 Zeichen, Leerzeichen außen werden entfernt, leerer Text = Notiz löschen.
- **Zeichen:** kleiner Punkt unten im Tageskreis (in der Farbe der Zahl). Unter dem Kalender stehen die Notizen des angezeigten Monats zum Lesen.
- Service Worker `agoge-v6`.

### B3: 12-Monats-Übersicht
- Knopf **„12-Monats-Übersicht“** im Monatskalender. Ansicht mit 12 kleinen Monatsblöcken (aktueller Monat und 11 davor, neuester oben), zwei nebeneinander, ein Kästchen pro Tag. Passt ohne seitliches Scrollen aufs iPhone (Kästchen etwa 20 Punkte).
- **Farben** wie im Monatskalender: erledigt (grün gefüllt) · Joker-Tag (grüner Rand) · gerettet (oranger Rand) · verpasst (rot) · heute offen (grauer Rand) · nicht fällig (grau gefüllt, nur bei Wochentagen) · **archiviert** (gestrichelt, eigene Farbe, getrennt von „nicht fällig“) · vor dem Start (blass) · Zukunft (leer). Wochenziele: erledigt · nicht abgehakt · archiviert · vor dem Start.
- **Eine Rechnung:** `calculateYearOverview` (streak.js) übernimmt die Zustände unverändert aus `calculateDayStatus`, also aus derselben Rechnung wie Streak, Heute-Liste und Kalender. Ergänzt werden nur „vor dem Start“ und „Zukunft“.
- **Tippen** auf ein Kästchen (Start bis heute) öffnet den Monatskalender in diesem Monat, der Tag ist markiert. „Fertig“ in der Übersicht führt zurück zum Kalender.
- Notizzeichen gibt es in der Übersicht nicht (Kästchen zu klein).
- Service Worker `agoge-v7`.

### Testfälle Etappe B
Automatisch in `tests.html` (Stand 06.12.2026: 181 von 181 grün, mit A-T24/B-T17 aus `private/`), dazu im Browser in Handygröße hell und dunkel durchgeklickt.

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| B-T1 | T3-Daten, Notiz an Fr 11.12. (verpasst) | Tag bleibt „verpasst“, Streak 2, Joker 0, Rettung bis 18.12. | automatisch + Browser |
| B-T2 | Export mit 3 Notizen (Umlaute, Emoji), Import in leere App | Notizen Zeichen für Zeichen gleich, Streaks gleich, Vorschau „3 Notizen“ | automatisch |
| B-T3 | Backup aus Etappe A (Format 2) | Angenommen, Gewohnheiten und Einträge ohne Verlust, keine Notizen | automatisch |
| B-T4 | T2-Daten (Mi 09.12. verpasst) in der Übersicht | Mi 09.12. in Joker-Farbe | automatisch + Browser |
| B-T5 | iPhone hell und dunkel | Raster ohne seitliches Scrollen, alles lesbar | im Browser (375 Punkte breit) geprüft; iPhone ✓ (20.12.2026) |
| B-T6 | Erster Start mit Speicher v2 | Version 3, gleiche Daten, leere Notizen, `agoge-data-v2` unverändert, zweiter Start ändert nichts | automatisch + Browser |
| B-T7 | Notiz an erledigtem Tag, dann Haken entfernen (und umgekehrt) | Notiz bleibt | automatisch + Browser |
| B-T8 | Notiz ändern, mit leerem Text löschen; 200/201 Zeichen | Gelöscht, Punkt weg; 200 erlaubt, 201 abgelehnt | automatisch + Browser |
| B-T9 | Backup mit kaputter Notiz (Zahl, 201 Zeichen, falsches Datum …) | Fehlermeldung, nichts verändert | automatisch |
| B-T10 | Gewohnheit mit Notizen endgültig löschen | Ihre Notizen weg, andere bleiben | automatisch + Browser |
| B-T11 | Übersicht für 11 Datensätze (T2–T19, Wochentage, Archiv, Wochenziel, über ein Jahr) | Jedes Kästchen = `calculateDayStatus` | automatisch |
| B-T12 | Ränder der Übersicht | 12 Monate, Jahreswechsel, „vor dem Start“, „Zukunft“, archiviert ≠ nicht fällig, Wochenziel ohne „verpasst“ | automatisch + Browser |
| B-T13 | Kästchen 22.10. antippen | Kalender Oktober, 22. markiert | Browser |
| B-T14 | Backup im Format 1 | Angenommen, keine Notizen | automatisch |
| B-T15 | Backup mit Formatversion 4 | „Die Datei ist neuer als diese App …“ | automatisch |
| B-T16 | Archivierte Gewohnheit, Notiz-Modus | Notizen lesbar, nicht änderbar | Browser |
| B-T17 | Echtes Backup aus `private/`: Update Speicher v2 → v3 | Gleiche Streaks, Joker und Kalendertage wie A-T24 | automatisch (nur lokal) |
| B-T18 | Alle bisherigen Tests | Grün. Angepasst wurden nur Erwartungen, die die Formatversion nennen (Dateiname v3, Datenversion 3, Vorschau mit Notizanzahl) | automatisch |

**Sichtprüfung auf dem iPhone (Etappe B):** Nach dem Update dieselben Streaks und Joker wie vorher · Notiz anlegen, ändern, löschen · Punkt im Kalender · 12-Monats-Übersicht hell und dunkel, ohne seitliches Scrollen · Kästchen antippen · Backup exportieren (Format 3) und die Notizanzahl in der Vorschau prüfen.

## 12. Etappe C: Avatar mit Rängen und Abzeichen *(gebaut 06.12.2026)*
*(Zeichnung und Grundfiguren seit Etappe F neu, siehe Abschnitt 15. Ränge, Kampftage und Abzeichen gelten unverändert.)*

Wichtigste Regel wie in Etappe A und B: **Die echten Daten auf dem iPhone dürfen nicht verloren gehen.**

**Bauschritte:** C1 Rechenlogik (`rank.js`) · C2 Speicher v4 und Backup-Format 4 · C3 Avatar-Zeichnung (`avatar.js`) und Vorschau · C4 Startseite (Avatar, „Noch … offen“, Rang-Meldung, Vollbild „Kampftag erfüllt“) · C5 Profil und Ansicht „Ränge“ (Texte in `rank-texts.js`) · C6 Abschluss und Sichtprüfung.

### Regeln
- **Kampftag:** Ein Tag, an dem mindestens eine Gewohnheit fällig ist und alle fälligen erledigt sind. Als erledigt zählen erledigt, Joker-Tag und geretteter Tag.
- **Bruch:** Mindestens eine fällige Gewohnheit ist verpasst (ohne Joker, nicht gerettet). Die Kampfserie fällt auf 0.
- **Neutral:** Ein Tag, an dem nichts fällig ist (Ruhetage, archivierte Tage, vor dem Start). Er zählt nicht und bricht nichts.
- **Heute:** zählt erst, wenn alles Fällige erledigt ist. Solange etwas offen ist, bricht der Tag nichts.
- **Rang** = Bestwert (beste je erreichte Kampfserie). Ein späterer Bruch kostet keinen Rang; eine nachträgliche Korrektur kann ihn senken.
- **Fortschritt:** „noch X Kampftage bis …“ rechnet mit der **laufenden** Serie, denn den nächsten Rang erreicht nur eine Serie dieser Länge. Beispiel: Bestwert 35, aktuell 2 → noch 58 bis Enomotarch.
- **Laufende Rettung:** Der Bruchtag gilt als Bruch, bis die Rettung gelingt. Danach zählt er nachträglich als Kampftag (alles wird aus der Historie neu berechnet).
- **Eine Rechnung:** `calculateBattleDays` liest die Tageszustände unverändert aus `calculateDayStatus`. Rang, Serie und Abzeichen werden nie gespeichert.
- Ränge (Bestwert → Rang): 0 Pais · 3 Paidiskos · 7 Doryphoros · 14 Aspidophoros · 30 Hoplit · 60 Enomotarch · 100 Pentekonter · 180 Lochagos · 365 Polemarch. Die Schwellen bleiben vorerst gleich und werden nach etwa 8 Wochen mit echten Daten geprüft (entschieden 06.12.2026).

**Abzeichen** (berechnet; eine Korrektur kann sie wieder entfernen)
- **Mit dem Schild:** irgendwo eine gelungene Streak-Rettung (Tag „gerettet“).
- **Olivenkranz:** eine abgeschlossene Woche Mo–So (Sonntag vor heute), in der jeder fällige Tag „erledigt“ ist, ohne Joker-Tag und ohne geretteten Tag, und mindestens ein Tag fällig war. *(Annahme: Eine angebrochene Startwoche zählt auch, wenn ihre fälligen Tage alle erledigt sind.)*
- **Eisenbarren:** eine Gewohnheit an 30 fälligen Tagen in Folge erledigt, ohne Joker und ohne Rettung. Ruhetage und archivierte Tage unterbrechen nicht.
- **Gymnasion:** 4 Wochen in Folge alle Wochenziele erreicht. Die laufende Woche zählt, sobald alle erreicht sind.
- **Die 300:** Bestwert 300. Schaltet den Sonderhelm frei.

**Avatar-Wahl** (das Einzige, was gespeichert wird; ab C2): Grundfigur 1–3, Umhangfarbe Rot/Purpur/Ocker, Ausstattung (jeder erreichte Rang; Standard „immer der höchste“), Schildzeichen Λ/Keule/Rosette (sichtbar ab Aspidophoros), Helm Standard/Sonderhelm (ab „Die 300“). Ist eine gewählte Ausstattung nicht mehr freigeschaltet, wird der höchste erlaubte Rang gezeigt. Die gespeicherte Wahl bleibt dabei unverändert. Unbekannte Werte werden durch den Standard ersetzt.

**Entscheidungen vom 06.12.2026** (Vorschläge aus dem Plan übernommen)
1. Wochenziele zählen nicht für Kampftage und nicht für den Olivenkranz; dafür gibt es „Gymnasion“.
2. Die gewählte Umhangfarbe färbt ab Start den Saum des Chitons. Der Umhang erscheint ab Hoplit in dieser Farbe (Standard Rot). Polemarch: längerer Umhang mit Goldborte.
3. „Skin“ = die oben genannte Avatar-Wahl.
4. Schildzeichen: Λ (Standard), Keule, Rosette, alles selbst gezeichnet.
5. Gerettete Tage und Joker-Tage zählen nicht für den Olivenkranz.
6. Gymnasion: Eine Woche mit Archivtagen ist neutral.
7. Der Vollbild-Hinweis „Kampftag erfüllt“ kommt nur beim Abhaken in der Heute-Liste.
8. Sprüche dafür: 12 eigene, deutsche Sprüche, freigegeben am 06.12.2026 (stehen in `rank-texts.js`).
9. Speicher: neuer Schlüssel `agoge-data-v4`, `agoge-data-v3` wird nur noch gelesen.
10. Testfall C-T8 angepasst, weil Joker automatisch greifen (Regel 3 und 4): Im Wortlaut wäre Tag 11 ein Joker-Tag, also derselbe Fall wie C-T9.
11. Vorschau nur über die Adresse `?vorschau=avatar`, ohne Knopf in der App.
12. Schwellen unverändert.

### C1: Rechenlogik *(gebaut 06.12.2026)*
- `rank.js`: `calculateBattleDays`, `rankIndexFor`, `rankProgress`, `ranksWithStatus`, `unlockHint`, `calculateBadges`, `calculateProgress`, `cleanAvatar`, `resolveAvatar`. Reine Funktionen, in C1 noch nicht in der App eingebunden.

### C2: Speicherformat v4 und Backup-Format 4 *(gebaut 06.12.2026)*
- **Speicherformat v4** unter `agoge-data-v4`: `{ version: 4, userId, habits, entries, notes, avatar }` mit `avatar = { figure, cloak, outfit, shieldSign, helmet }` (Standard: Figur 1, Rot, `outfit: null` = immer höchster Rang, Λ, Standardhelm).
- **Migration:** beim ersten Start ohne `agoge-data-v4` wird `agoge-data-v3` übernommen (alles gleich, Standard-Skin). Gibt es nur v2 oder v1, geht es über die Zwischenstufen weiter. Alte Schlüssel werden nur gelesen. Läuft mehrfach ohne Wirkung.
- **Fehlertoleranz beim Skin:** Fehlt die Avatar-Wahl im Speicher oder ist sie kaputt, gilt der Standard; die Daten werden deshalb nie als defekt behandelt.
- **Backup Format 4** (Datei `agoge-backup-v4-JJJJ-MM-TT-HHMM.json`) mit Avatar-Wahl. Formate 1–3 bleiben importierbar (Standard-Skin, Notizen aus Format 3 ohne Verlust). Unbekannte Skin-Werte werden durch den Standard ersetzt, statt die Datei abzulehnen. Format 5 oder höher: „neuer als diese App“.
- **Anzeige-Zustand** `agoge-ui`: `{ celebratedDay, seenRank }` für den Vollbild-Hinweis und die Rang-Meldung (ab C4). Eigener Schlüssel, nicht im Backup, vom Import unberührt.
- `rank.js` wird jetzt von der App geladen (der Speicher nutzt `cleanAvatar`). Service Worker `agoge-v8`.
- **Geprüft im Browser:** Speicher v3 mit Testdaten → v4 identisch plus Standard-Skin, `agoge-data-v3` unverändert, Streak unverändert, keine Fehlermeldungen, Exportname `agoge-backup-v4-…`.

### C3: Avatar-Zeichnung und Vorschau *(gebaut 06.12.2026)*
- `avatar.js`: `buildAvatarSvg(avatar, { size, showBadges, badges })` zeichnet den Krieger als SVG aus Ebenen, `avatarLayers` nennt die Ebenen. Eingabe ist das Ergebnis von `resolveAvatar`. Reine Funktionen, alle Formen selbst entworfen (flach, angelehnt an Silhouetten der Vasenmalerei).
- **Ebenen** (hinten → vorne, ab Rang): Hintergrund · Umhang (Hoplit) bzw. Feldherrnumhang mit Goldborte (Polemarch) · Körper mit Chiton, Saum in der Umhangfarbe, barfuß · Beinschienen (Pentekonter) · Brustpanzer mit Verzierung (Lochagos) · Kopf mit Haaren/Bart der Grundfigur · korinthischer Helm (Hoplit) · Helmbusch in der Umhangfarbe (Enomotarch) · Übungsstab (Paidiskos) bzw. Speer (ab Doryphoros) · Rundschild mit Λ, Keule oder Rosette (Aspidophoros) · Gold: Gewandspangen, goldener Schildrand, Helmband, Speerspitze, Buschhalter (Polemarch) · Abzeichen-Reihe unter der Figur (nur auf Wunsch, z. B. im Profil).
- **Grundfiguren:** 1 kurze Haare und kurzer Bart · 2 lange Haare und Vollbart · 3 Locken ohne Bart. Sie unterscheiden sich nur im Kopf.
- **Sonderhelm** („Die 300“): dunkle Bronze, goldenes Stirnband, quer stehender Busch.
- **Hintergrund** über die Farbe `--avatar-bg` in `style.css`, passend für hell und dunkel.
- **Vorschau:** `index.html?vorschau=avatar` leitet auf `vorschau.html`. Diese Seite lädt `storage.js` nicht und kann deshalb keine echten Daten lesen oder speichern. Für jeden Rang werden Testdaten erzeugt (eine Gewohnheit, so viele Tage erledigt wie der Rang verlangt); Rang und Avatar kommen aus derselben Rechnung wie in der App. Umschaltbar: Rang, Grundfigur, Umhangfarbe, Schildzeichen, Abzeichen, Helm. Darunter alle 9 Ränge nebeneinander.
- **Geprüft im Browser** (375 Punkte breit, hell und dunkel): alle Ränge, Figuren, Farben, Schildzeichen, Sonderhelm und Abzeichen; kein seitliches Scrollen; Speicher nach dem Durchklicken Zeichen für Zeichen gleich. Die Keule wurde nach der Sichtprüfung deutlicher gezeichnet (knotiger Kopf).
- Service Worker `agoge-v9` (neu im Zwischenspeicher: `avatar.js`, `vorschau.html`, `vorschau.js`).

### C4: Startseite *(gebaut 06.12.2026)*
- **Avatar** klein (48 Punkte) rechts neben dem Datum, gezeichnet mit der gespeicherten Wahl und dem berechneten Rang. Antippen öffnet das Profil (seit C5).
- **Hinweis** unter dem Datum: „Noch 2 offen für den Kampftag“, solange heute fällige tägliche/Wochentags-Gewohnheiten offen sind. Wochenziele zählen nicht. Ist alles erledigt oder nichts fällig, verschwindet er.
- **Vollbild „Kampftag erfüllt“:** erscheint, wenn ein Antippen in der Heute-Liste den heutigen Tag zum Kampftag macht. Helm-Icon (korinthischer Helm, Busch in der Umhangfarbe, Sonderhelm falls gewählt und freigeschaltet), Schriftzug, darunter der Spruch des Tages (fest je Datum, wie der englische Spruch). Verschwindet nach 2 Sekunden oder beim Antippen. Pro Tag höchstens einmal: Der Tag wird in `agoge-ui` gemerkt, gilt also auch nach Neuladen. Bei „Bewegung reduzieren“ ohne Einblenden.
- **Rang-Meldung:** dezente Leiste unten, z. B. „Neuer Rang: Hoplit · Korinthischer Helm und Umhang“, 4 Sekunden oder bis zum Antippen. Kommt gleichzeitig das Vollbild, folgt die Meldung danach. Gemeldet wird nur ein Aufstieg gegenüber dem zuletzt gemerkten Rang. Beim ersten Start mit Etappe C, nach einem Import und bei einem Abstieg (Korrektur) wird der Rang nur still gemerkt *(Annahme)*. Ein Aufstieg durch nachträgliches Abhaken im Kalender wird gemeldet.
- **Code:** `openHintText`, `shouldCelebrate`, `rankAnnouncement` (rank.js, reine Funktionen), `buildHelmetIcon` (avatar.js), Sprüche und neue Elemente je Rang in `rank-texts.js`, Anzeige in `app.js`. Service Worker `agoge-v10`.
- **Geprüft im Browser** (375 Punkte breit, hell und dunkel, mit `?heute=`): Hinweis „Noch 1 offen“ erscheint und verschwindet · Vollbild nach dem letzten Haken, nach etwa 2 Sekunden weg · zurücknehmen und neu setzen: kein zweites Mal · nach Neuladen: kein zweites Mal · am nächsten Tag wieder · Rang-Meldung erscheint und verschwindet · kein seitliches Scrollen.

### C5: Profil und Ansicht „Ränge“ *(gebaut 06.12.2026)*
- **Profil** (Antippen des Avatars): großer Avatar mit erreichten Abzeichen, Rangname mit deutscher Übersetzung, Kampfserie und Bestwert · **Rangleiste** mit 9 Punkten (erreichte gefüllt, eigener Rang hervorgehoben) und Balken „Noch X Kampftage bis …“ (rechnet mit der laufenden Serie) · Knopf „Alle Ränge und Abzeichen“ · **Aussehen:** Grundfigur (mit kleinem Bild), Umhangfarbe, Ausstattung („Automatisch“ = immer höchster Rang, oder jeder erreichte Rang), Schildzeichen (ab Aspidophoros), Helm (Sonderhelm ab „Die 300“). Nicht wählbare Knöpfe sind ausgegraut und nennen die Bedingung. Jede Wahl wird sofort gespeichert.
- **Ansicht „Ränge“:** oben die Erklärung, was ein Kampftag ist · alle 9 Ränge mit kleinem Avatar, Übersetzung und Status („Dein Rang“, „erreicht“ oder „ab 30 Kampftagen“, nicht erreichte ausgegraut) · alle 5 Abzeichen mit Icon, Bedingung und Status. Antippen klappt die Erklärung auf: griechischer Name, Übersetzung, ab welchem Bestwert, Bedeutung in Sparta (2–3 Sätze), neues Element und ein Hinweis zur Quellenlage bzw. Vereinfachung; bei Abzeichen Bedingung und Herkunft des Namens.
- **Historische Texte** (in `rank-texts.js`) vorsichtig formuliert. Gekennzeichnet als Vereinfachung bzw. unsichere Quellenlage: Agoge-Altersstufen (späte Quellen), Doryphoros und Aspidophoros (in Sparta keine festen Ränge), Λ auf Schilden (erst ab spätem 5. Jh. v. Chr. belegt), Heeresaufbau (Thukydides und Xenophon widersprechen sich), Mora (nicht zu allen Zeiten sicher), Rangzeichen wie Busch, Panzer und Gold (freie Gestaltung), Spruch der spartanischen Mutter und Lykurg (Anekdote bzw. halb legendär).
- **Code:** `profile.js` (Ansichten), `skinOptions` und `progressShare` (rank.js, reine Funktionen), `buildBadgeIcon` (avatar.js). Service Worker `agoge-v11`.
- **Geprüft im Browser** (375 Punkte breit, hell und dunkel): Avatar öffnet das Profil · Auswahl von Figur, Farbe und Ausstattung wird gespeichert und erscheint auf der Startseite · gesperrte Optionen ausgegraut („ab 365 Kampftagen“, „ab „Die 300““) · Ränge und Abzeichen aufklappbar und lesbar · „Fertig“ führt zurück · kein seitliches Scrollen · keine Fehlermeldungen.

### C6: Sichtprüfung auf dem iPhone *(06.12.2026)*
- Nach dem Update auf dem iPhone durch den Projektinhaber geprüft, hell und dunkel: Startseite mit Avatar und Hinweis, Vollbild „Kampftag erfüllt“, Profil mit Auswahl, Ansicht „Ränge“. Alles lesbar, kein seitliches Scrollen. Ergebnis: alle Prüfungen bestanden.

### Testfälle Etappe C
Stichtage ab Mo 07.12.2026. A, B, C = tägliche Gewohnheiten mit Start 07.12. Stand C5: 296 von 296 grün (mit A-T24/B-T17/C-T23 aus `private/`). In älteren Tests wurden nur Erwartungen angepasst, die die Formatversion nennen (Version 4, Dateiname v4, „zu neu“ ab Format 5).

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| C-T1 | Bestwert 6 / 7; alle Schwellen und Schwelle − 1 | Paidiskos / Doryphoros | automatisch ✓ |
| C-T2 | A seit 02.11. erledigt, B (Start 07.12.) am Starttag verpasst, 08.–09. alles erledigt, heute 10. offen | Serie 2, Bestwert 35, Hoplit; noch 58 bis Enomotarch | automatisch ✓ |
| C-T3 | A seit 02.11., B seit 22.11., bis 02.12. erledigt (Bestwert 31); Korrektur: B am 22.11. entfernt | Bestwert 20, Aspidophoros; Hoplit-Wahl zeigt Aspidophoros, Wahl bleibt gespeichert | automatisch ✓ |
| C-T4 | T4a (Rettung gelungen) / T4b (gescheitert) / T3 (läuft noch) | Abzeichen / keins / keins | automatisch ✓ |
| C-T5 | Leerer Speicher; keine Gewohnheiten | Pais, Figur 1, Rot; Serie 0 | automatisch ✓ |
| C-T6 | Avatar-Wahl nach Export und Import; Backup v1–v3 | gleich; Standard (Format 3: Notizen ohne Verlust) | automatisch ✓ |
| C-T7 | Bestwert 20 | Pais–Aspidophoros frei, ab Hoplit „ab 30 Kampftagen“ (Ränge und Ausstattung) | automatisch ✓ + Browser |
| C-T8 | A verpasst Mi 09. und Mi 16. (Joker-Tage) und Do 17. (kein Joker mehr), B und C alles erledigt, Stand Fr 18. morgens | Serie 0, Bestwert 10; B, C Streak 11; 16. Kampftag, 17. Bruch, 18. offen | automatisch ✓ |
| C-T9 | A verpasst nur Do 17. (Joker) | Serie 11 | automatisch ✓ |
| C-T10 | A 10.–14. archiviert; nur Mo/Mi/Fr-Gewohnheit; alle an einem Tag archiviert | Serie läuft weiter (10); Ruhetage neutral (4); Tag neutral (3) | automatisch ✓ |
| C-T11 | Heute B offen / heute alles erledigt | Serie 6, Tag offen, 1 offen / Serie 7 | automatisch ✓ |
| C-T12 | Alle bisherigen Tests | grün | automatisch ✓ |
| C-T13 | iPhone hell und dunkel | lesbar, kein seitliches Scrollen | Browser (375 Punkte) ✓ + iPhone ✓ |
| C-T14 | A wie T3, B und C erledigt: Do 17. / Fr 18. (Rettung gelingt) | 11. Bruch, Serie 6 / 11. Kampftag, Serie 12 | automatisch ✓ |
| C-T15 | A wie T4b (Rettung scheitert), Stand So 20. | 11. bleibt Bruch, Serie 9 | automatisch ✓ |
| C-T16 | Kraft verfehlt das Wochenziel, tägliche erledigt | Serie unberührt | automatisch ✓ |
| C-T17 | Neue Gewohnheit heute, offen / morgen: Starttag verpasst | kein Bruch / Bruch | automatisch ✓ |
| C-T18 | Woche 07.–13. perfekt, Stand Mo 14. / Woche mit Joker-Tag / Stand So 13. | Olivenkranz / keiner / noch keiner | automatisch ✓ |
| C-T19 | 30 Tage in Folge / 29 + Joker-Tag | Eisenbarren / keiner | automatisch ✓ |
| C-T20 | 4 Wochen Kraft 3/3 + Ausdauer 2/2 / Woche 4 Ausdauer 1/2 / Archivwoche dazwischen | Gymnasion / keins / Gymnasion | automatisch ✓ |
| C-T21 | Bestwert 299 / 300 | kein Abzeichen, Standardhelm / „Die 300“, Sonderhelm | automatisch ✓ |
| C-T22 | Erster Start mit Speicher v3 | v4, gleiche Daten, Standard-Avatar, v3 unverändert, zweiter Start ändert nichts | automatisch ✓ + Browser |
| C-T23 | Echtes Backup aus `private/` nach v4 | gleiche Werte wie A-T24/B-T17 | automatisch ✓ (nur lokal) |
| C-T24 | Unbekannte, fehlende oder teilweise gültige Avatar-Werte / Backup Format 5 | Standard (gültige Teile bleiben) / „neuer als diese App“ | automatisch ✓ |
| C-T25 | Letzte Gewohnheit abhaken; zurücknehmen und neu setzen; neu laden; nächster Tag; vorletzte bzw. Wochenziel abhaken | Vollbild einmal; nicht erneut; nicht erneut; wieder möglich; kein Vollbild | automatisch ✓ + Browser |
| C-T26 | Tag ohne fällige Gewohnheit | kein „Noch … offen“, kein Vollbild | automatisch ✓ |
| C-T27 | Neuer Rang / erster Start / nach Import oder Korrektur | Meldung einmal / keine Meldung / keine Meldung | automatisch ✓ + Browser |
| C-T28 | Vorschau durchschalten | Speicherinhalt unverändert; Vorschau lädt `storage.js` nicht | automatisch ✓ + Browser |
| C-T29 | Avatar je Rang, Schwelle − 1, Rückfall (C-T3), Figuren, Farben, Schildzeichen, Sonderhelm, Gold, Abzeichen, Größe | richtige Ebenen vorhanden bzw. fehlend | automatisch ✓ + Browser |
| C-T30 | „Noch 2 offen“ / alles erledigt / nur Wochenziele offen | Text / weg / weg | automatisch ✓ + Browser |

---

## 13. Etappe D1: Neuinstallation startet leer *(gebaut 06.12.2026)*
Anlass: Die App soll auch auf weiteren Geräten (z. B. für ein Familienmitglied) nutzbar sein, ohne dass dort fremde Startgewohnheiten mit Startdatum 05.12.2026 erscheinen.

**Entscheidung (06.12.2026): Variante B.** Ein leerer Speicher startet mit leerer Gewohnheitsliste. Statt „Heute ist nichts fällig.“ erscheint „Noch keine aktiven Gewohnheiten. Lege deine erste an – sie zählt ab heute.“ mit dem Knopf „Gewohnheit anlegen“. Der Knopf öffnet die Ansicht „Daten“ mit offenem Formular.

- **Gleich geblieben:** Speicherformat v4, Backup-Format 4, alle Migrationen. Altdaten aus Version 1 (Speicher oder Backup im Format 1) bekommen weiterhin die Startliste mit Start 05.12.2026, damit ihre Haken passen.
- **Bestehende Geräte:** Wer schon Daten in `agoge-data-v4` (oder v3/v2) hat, merkt nichts. Auch eine vorhandene, leere Liste wird nicht aufgefüllt.
- **Code:** `loadData` nutzt `emptyData()` statt `defaultData()` (storage.js; `defaultData` nur noch in Tests). `todayEmptyKind` (manage.js) unterscheidet „keine aktiven Gewohnheiten“ (auch wenn alle archiviert sind) von „heute nichts fällig“. Anzeige in `app.js`. Service Worker `agoge-v12`.
- **Bewusst geänderte ältere Tests:** A-T16 erwartete bisher bei leerem Speicher die 8 Startgewohnheiten, jetzt eine leere Liste (gleichzeitig D-T1). A-T20 (Reihenfolge) brauchte Gewohnheiten zum Verschieben und baut seine Testdaten jetzt selbst mit `defaultData()` auf; die geprüfte Regel ist unverändert.

### Testfälle Etappe D1
Stand: 307 von 307 grün (mit A-T24/B-T17/C-T23 aus `private/`).

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| D-T1 | Leerer Speicher (Neuinstallation) | Version 4, leere Liste, Standard-Skin, Pais, kein „Noch … offen“, Knopf „Gewohnheit anlegen“ | automatisch ✓ + Browser |
| D-T2 | Zweiter Start | bleibt leer, Speicher unverändert | automatisch ✓ |
| D-T3 | Altdaten Version 1 im Speicher | Startliste mit Start 05.12.2026 wie bisher | automatisch ✓ |
| D-T4 | Backup im Format 1 importieren | Startliste mit Start 05.12.2026 wie bisher | automatisch ✓ |
| D-T5 | Vorhandener Speicher v4, auch mit leerer Liste | bleibt unverändert, nichts ergänzt | automatisch ✓ |
| D-T6 | Alle Gewohnheiten archiviert | ebenfalls Knopf „Gewohnheit anlegen“ | automatisch ✓ |
| D-T7 | Gewohnheiten vorhanden, heute nichts fällig / etwas fällig | „Heute ist nichts fällig.“ / normale Liste | automatisch ✓ |
| D-T8 | Erste Gewohnheit nach leerem Start anlegen | Start heute, Streak 0, 1 Joker, keine roten Tage | automatisch ✓ + Browser |
| D-T9 | Handygröße hell und dunkel | lesbar, kein seitliches Scrollen | Browser (375 Punkte) ✓ |

## 14. Etappe E: Gesamtkalender, Wochenziel-Joker, Unterpunkte
**Bauschritte:** E1 Gesamtkalender *(gebaut 19.12.2026)* · E2 Joker und Rettung für Wochenziele *(gebaut 19.12.2026)* · E3a Zähler „mehrmals am Tag“ *(gebaut 19.12.2026)* · E3b eigene Unterpunkte je Gewohnheit *(gebaut 19.12.2026)*. Dauer und Mengen mit Einheiten wie Minuten oder Liter (Backlog Punkt 4) sind bewusst nicht dabei.

### E1: Gesamtkalender *(Plan freigegeben und gebaut 19.12.2026)*
- **Zugang:** Knopf „Gesamtkalender“ unter der Heute-Liste. Umschalter „Monat | 12 Monate“. Nur zum Ansehen, gespeichert wird nichts; Speicher- und Backup-Format bleiben unverändert.
- **Prozent pro Tag** = erledigte / fällige Gewohnheiten (täglich und feste Wochentage). Ruhetage, archivierte Tage und Tage vor dem Start sind nicht fällig. Ist nichts fällig, gibt es keine Prozentzahl.
- **Joker-Tage und gerettete Tage** zählen nicht als erledigt. Ein Kampftag hat trotzdem einen goldenen Rand; ein Tag kann also 75 % und Kampftag zugleich sein.
- **Runden:** ganze Prozent. 0 % und 100 % stehen nur da, wenn gar nichts bzw. wirklich alles erledigt ist.
- **Farbstufen:** 0 % (rot) · bis 49 % · 50–79 % · 80–99 % · 100 %. Heute mit 0 % ist grau umrandet statt rot, weil der Tag noch läuft.
- **Wochenziele** zählen nicht in die Tagesprozente. Neben jeder Woche steht, wie viele Ziele erreicht sind (z. B. „1/2“). Eine Woche mit Archivtagen zählt nur mit, wenn das Ziel trotzdem erreicht wurde.
- **Schnitt** (Monat bzw. 12 Monate) = alle erledigten / alle fälligen, ohne heute.
- **Antippen** eines Tages zeigt darunter die fälligen Gewohnheiten mit Zustand, dazu an dem Tag abgehakte Wochenziele. Antippen in den 12 Monaten öffnet den Monat mit diesem Tag.
- **Endgültig gelöschte** Gewohnheiten fehlen auch in den vergangenen Prozenten, weil ihre Einträge gelöscht sind.
- **Code:** `overall.js` (reine Funktionen auf Basis von `calculateDayStatus` und `calculateBattleDays`), `overall-view.js` (Ansicht). Service Worker `agoge-v13`.

### Testfälle Etappe E1
Stand: 324 von 324 grün (mit A-T24/B-T17/C-T23 aus `private/`).

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| E-T1 | 4 fällig, 3 erledigt, 1 verpasst | 75 %, kein Kampftag | automatisch ✓ |
| E-T2 | 4 fällig, 3 erledigt, 1 Joker-Tag | 75 % mit goldenem Rand | automatisch ✓ + Browser |
| E-T3 | Nichts fällig | keine Prozentzahl, zählt nicht im Schnitt | automatisch ✓ |
| E-T4 | Tag 1: 4 von 4, Tag 2: 1 von 2 | Monatsschnitt 83 % (5 von 6) | automatisch ✓ |
| E1 | Blättern, Umschalten, Antippen, leere App, Handygröße hell und dunkel | kein seitliches Scrollen, Speicher unverändert | Browser (375 Punkte) ✓; iPhone ✓ (20.12.2026) |

### E2: Joker und Rettung für Wochenziele *(Plan freigegeben und gebaut 19.12.2026)*
- **Regeln:** Abschnitt 6, W6–W11. Gewählt wurden: alle 4 Wochen ein Joker, höchstens 3 (Vorschlag war 2), 1 Joker = 1 fehlender Haken, Rettung über 2 Wochen.
- **Anzeige:** Heute-Liste „1/3 diese Woche · 2 Joker“ bzw. „1/3 diese Woche · Rettung läuft bis So 10.01.“. Im Monatskalender steht neben einer Joker-Woche „2/3 J“, eine gerettete Woche ist orange.
- **Abzeichen:** „Mit dem Schild“ gibt es auch für eine gerettete Woche. „Gymnasion“ verlangt weiter echte Haken, Joker-Wochen und gerettete Wochen zählen dafür nicht.
- **Gesamtkalender:** Joker-Wochen und gerettete Wochen zählen dort nicht als erreichtes Ziel (wie Joker-Tage bei den Prozenten).
- **Unverändert:** Speicherformat v4, Backup-Format 4, alle täglichen Regeln. Service Worker `agoge-v14`.
- **Bewusst geänderte ältere Tests:** T11 (siehe Abschnitt 7) und die Kontrolle zu A-T19 (jetzt mit laufender Rettung bis 03.01.). Alle Wochenziel-Tests erwarten jetzt den Start-Joker statt „keine Joker“. A-T24/B-T17/C-T23: Die Sollwerte in `private/` bleiben unverändert; beim Vergleich wird nur das Joker-Feld der Wochenziele auf 1 gesetzt.

### Testfälle Etappe E2
Stand: 344 von 344 grün (mit A-T24/B-T17/C-T23 aus `private/`). Kraft 3×, Start Mo 07.12.2026; die Zahlen sind Haken pro Woche.

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| E-T5 | 3, 3, 2 | Mo 28.12.: Streak 3, Joker 0, Woche mit „J“ | automatisch ✓ |
| E-T6 | 3, 3, 1 | Mo 28.12.: Streak 0, Joker 1, Rettung bis So 10.01. | automatisch ✓ + Browser |
| E-T7 | 3, 3, 1, 3, 3 | Rettung gelingt: Streak 5, Joker 2 | automatisch ✓ + Browser |
| E-T8 | 3, 3, 1, 3, 2 | Mo 11.01.: Rettung gescheitert, Streak 2, Joker 1 | automatisch ✓ |
| E-T9 | 3, 2, 2 | Mo 28.12.: Streak 0, Joker 0, Rettung bis So 10.01. | automatisch ✓ |
| E-T15 | jede Woche geschafft | 04.01.: 2 Joker · 01.02.: 3 · 01.03.: weiter 3 | automatisch ✓ |
| E2 | Archivwoche im Fenster, zweiter Bruch, nachträglich abhaken, Streak 0, Abzeichen | wie W7–W10 | automatisch ✓ |
| E2 | Heute-Liste und Kalender in Handygröße hell und dunkel | lesbar, kein seitliches Scrollen | Browser (375 Punkte) ✓; iPhone ✓ (20.12.2026) |

### E3a: Zähler „mehrmals am Tag“, Speicherformat v5, Backup-Format 5 *(Plan freigegeben und gebaut 19.12.2026)*
Anlass: Übungen, die über den Tag verteilt mehrmals gemacht werden (z. B. Liegestütz).

- **Einschalten:** Ansicht „Daten“, Knopf „Mehrmals am Tag zählen: an/aus“ je Gewohnheit, oder gleich beim Anlegen. Gewohnheiten mit fester Auswahl (Ausdauer) haben keinen Zähler. Ein- und Ausschalten ändert weder Haken noch Streak; gezählte Sätze bleiben gespeichert.
- **Zählen:** Jeder Tipp auf den Kreis ist ein Satz (höchstens 99 am Tag). Der Kreis zeigt die Anzahl, darunter steht z. B. „3 Sätze · 80 Stück“.
- **Kein Tagesziel:** Schon der **erste Satz** macht den Tag erledigt. Streak, Joker, Kampftage und Gesamtkalender rechnen unverändert. Bei Wochenzielen zählt ein Tag mit mehreren Sätzen einmal.
- **Stückzahl:** Feld „Stück pro Satz“ (1–999, leer = nur Sätze zählen). Eine Änderung gilt ab dem nächsten Satz, bereits gezählte Sätze behalten ihre Zahl. *(Ergänzt in G3: Heutige Sätze ohne Zahl bekommen die eingetragene Zahl, siehe Abschnitt 16.)* Am nächsten Tag wird die letzte Zahl vorgeschlagen. Ungültige Eingaben werden zurückgesetzt.
- **„−“** nimmt den letzten Satz zurück; ohne Satz ist der Tag wieder offen.
- **Alte Haken** (vor dem Einschalten) haben keine Sätze und bleiben erledigt.
- **Vergangene Tage:** im Monatskalender antippen, dann „+ Satz“ oder „−“. Eine dort geänderte Stückzahl gilt nur für diesen Tag.
- **Speicherformat v5** unter `agoge-data-v5`: wie v4, dazu an der Gewohnheit `counter: { reps }` und am Tag `sets: [40, 20, 20]` (Stückzahl je Satz oder `null`). Beim ersten Start wird `agoge-data-v4` übernommen und nur gelesen; ältere Stände laufen über die Zwischenstufen.
- **Backup-Format 5** (Datei `agoge-backup-v5-JJJJ-MM-TT-HHMM.json`). Formate 1–4 bleiben importierbar. Kaputte Sätze oder Zähler werden mit Fehlermeldung abgelehnt.
- **Code:** `counter.js` (reine Funktionen), Anzeige in `app.js` und `calendar.js`. Service Worker `agoge-v15`.
- **Bewusst geänderte ältere Tests:** nur Erwartungen, die die Formatnummer nennen (Dateiname v5, Datenversion 5, „neuer als diese App“ ab Format 6).

### Testfälle Etappe E3a
Stand: 368 von 368 grün (mit den Tests zum echten Backup aus `private/`).

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| E-T13 | Update Speicher v4 → v5, auch mit echtem Backup | gleiche Daten, Streaks, Joker und Kalendertage; v4 unverändert | automatisch ✓ + Browser |
| E-T14 | Backup mit Zähler hin und zurück; Format 4 importieren; kaputte Sätze | ohne Verlust; Fehlermeldung bei kaputten Sätzen | automatisch ✓ |
| E-T16 | 3 Tipps mit 20 pro Satz | „3 Sätze · 60 Stück“, erledigt, Kampftag ab dem ersten Satz | automatisch ✓ |
| E-T17 | 1 Satz mit 40, dann 5 mit 20 | „6 Sätze · 140 Stück“ | automatisch ✓ |
| E-T18 | Nächster Tag | 0 Sätze, offen, Vorschlag 20 | automatisch ✓ + Browser |
| E-T19 | 1 Satz, dann „−“ | wieder offen, Streak wie vorher | automatisch ✓ |
| E-T20 | Zähler bei alter Gewohnheit ein- und ausschalten | Haken, Streak und Kalender gleich | automatisch ✓ + Browser |
| E3a | Zahl eingeben und direkt auf den Kreis tippen; im Kalender nachtragen; Handygröße hell und dunkel | neue Zahl gilt, kein seitliches Scrollen | Browser (375 Punkte) ✓; iPhone ✓ (20.12.2026) |

### E3b: Eigene Unterpunkte *(Plan freigegeben und gebaut 19.12.2026)*
Anlass: Übungen beim Morgensport oder Krafttraining einzeln abhaken können.

- **Verwalten:** Ansicht „Daten“, Knopf „Unterpunkte“ bei jeder Gewohnheit: anlegen, umbenennen (direkt im Feld), verschieben, entfernen. Höchstens 20 je Gewohnheit, Namen bis 40 Zeichen und nicht doppelt.
- **Heute-Liste:** Unter der Gewohnheit steht „Unterpunkte 2/5“. Antippen klappt die Liste auf. Jeden Tag beginnen die Punkte leer.
- **Freiwillig:** Unterpunkte ändern weder Haken noch Streak, Joker oder Kampftage, auch nicht, wenn alle abgehakt sind. Umgekehrt ändert der Haken der Gewohnheit keine Unterpunkte.
- **Vergangene Tage:** im Monatskalender dritter Modus „Punkte“ (nur sichtbar, wenn die Gewohnheit Unterpunkte hat oder hatte). Tage mit abgehakten Punkten tragen dort einen kleinen Punkt. Bei archivierten Gewohnheiten nur zum Ansehen.
- **Entfernen:** Der Punkt verschwindet aus der Heute-Liste. War er schon einmal abgehakt, bleiben diese Häkchen gespeichert und am alten Tag sichtbar. Wird später ein Punkt mit gleichem Namen angelegt, gehören die alten Häkchen wieder dazu *(Annahme)*.
- **Ausdauer** behält die Auswahl Laufen/Radfahren/Schwimmen und kann zusätzlich Unterpunkte haben.
- **Speicher:** weiterhin Format v5, um zwei freiwillige Felder ergänzt: an der Gewohnheit `steps: [{ id, name }]` (entfernte mit `removed: true`), getrennt davon `checks: { Tag: { Gewohnheit: [ids] } }`. Keine neue Migration. Backup-Format bleibt 5; kaputte Unterpunkte werden mit Fehlermeldung abgelehnt.
- **Code:** `steps.js` (reine Funktionen), Anzeige in `app.js`, `calendar.js` und `data-view.js`. Service Worker `agoge-v16`.

### Testfälle Etappe E3b
Stand: 384 von 384 grün (mit den Tests zum echten Backup aus `private/`).

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| E-T10 | 2 von 5 Unterpunkten abhaken; alle abhaken | „2/5“ bzw. „5/5“, Gewohnheit bleibt offen, Streak gleich | automatisch ✓ + Browser |
| E-T11 | Haken der Gewohnheit entfernen | Unterpunkte bleiben abgehakt | automatisch ✓ + Browser |
| E-T12 | Unterpunkt entfernen | aus der Liste weg, frühere Häkchen bleiben | automatisch ✓ + Browser |
| E-T14 | Backup mit Unterpunkten hin und zurück; kaputte Unterpunkte | ohne Verlust; Fehlermeldung | automatisch ✓ |
| E3b | Anlegen, umbenennen, verschieben; im Kalender nachtragen; Handygröße hell und dunkel | alles bedienbar, kein seitliches Scrollen | Browser (375 Punkte) ✓; iPhone ✓ (20.12.2026) |

## 15. Etappe F: Neuer Avatar *(Plan freigegeben und gebaut 19.12.2026)*
Anlass: Die alte Figur aus Rechtecken wirkte grob, und es gab nur drei männliche Grundfiguren. Aus drei Stilproben (feine Illustration, griechische Vase, Porträt) wurde die Verbindung aus Illustration und Porträt gewählt.

### Regeln
- **Zwei Bilder, ein Kopf:** Startseite zeigt das Porträt (Kopf und Schultern), Profil und Ansicht „Ränge“ die ganze Figur. Beide benutzen denselben gezeichneten Kopf. Das Vollbild „Kampftag erfüllt“ zeigt den Helm im neuen Stil.
- **Aussehen**, alles ab dem ersten Rang frei *(Auswahl: Annahme)*: Figur (Mann, Frau) · Hautton (5) · Frisur (kurz, Locken, lang, Zopf, hochgesteckt, Glatze; für beide Figuren) · Haarfarbe (6) · Bart (keiner, Stoppeln, kurz, voll; nur beim Mann) · Gewand (Leinen, Weiß, Blau, Oliv).
- **Bart bei der Frau:** nicht zu sehen und nicht wählbar. Die gespeicherte Wahl bleibt und ist beim Wechsel zurück wieder da.
- **Helm auf/ab** *(Annahme)*: ab Hoplit wählbar, Standard „auf“. „Ab“ blendet Helm und Helmbusch aus, damit Frisur und Bart zu sehen sind. In der Ansicht „Ränge“ ist der Helm immer zu sehen.
- **Unverändert:** Ränge, Schwellen, Kampftage, Abzeichen, Umhangfarbe, Ausstattung, Schildzeichen, Sonderhelm. Jeder Rang bringt dieselbe Ausrüstung wie vorher.
- **Alte Figuren:** 1 → Mann, kurzes Haar, kurzer Bart · 2 → Mann, langes Haar, Vollbart · 3 → Mann, Locken, kein Bart.

### Technik
- Speicherformat v5 und Backup-Format 5 bleiben. `avatar` hat zusätzlich `helmetOn`, `body`, `skin`, `hair`, `hairColor`, `beard`, `garment`. Fehlt ein Feld oder ist es unbekannt, gilt der Wert der alten Figur (`figure`, bleibt gespeichert, ist aber nicht mehr wählbar). Keine Migration nötig; Haken und Streaks sind nicht betroffen.
- `rank.js`: `LOOK_VALUES`, `FIGURE_LOOKS`, erweiterte `cleanAvatar`, `resolveAvatar`, `skinOptions`. `avatar.js`: `buildAvatarSvg` (Figur), `buildPortraitSvg`, `buildHelmetIcon`, `buildBadgeIcon`. Vorschau wie bisher über `?vorschau=avatar`. Service Worker `agoge-v17`.
- **Bewusst geänderte ältere Tests:** „C-T29: drei Grundfiguren unterscheiden sich nur im Kopf“ entfällt (Mann und Frau haben verschiedene Körper), ersetzt durch F-T1 und F-T4. C-T29 prüft dieselben Ebenen je Rang, aber in der neuen Zeichenreihenfolge. C5 prüft Frisur statt Grundfigur.

### Testfälle Etappe F
Stand: 408 von 408 grün (mit den Tests zum echten Backup aus `private/`).

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| F-T1 | Update mit jeder der drei alten Figuren | passendes Aussehen; Haken, Streaks und Rang gleich | automatisch ✓ + Browser (Figur 2) |
| F-T2 | Aussehen wählen, neu laden | Wahl bleibt, Porträt und Figur stimmen überein | automatisch ✓ + Browser |
| F-T3 | Alle 9 Ränge | dieselbe Ausrüstung je Rang wie bisher | automatisch ✓ + Sichtprüfung |
| F-T4 | Frau gewählt, zurück zum Mann | kein Bart, Auswahl ausgeblendet; alter Bart wieder da | automatisch ✓ + Browser |
| F-T5 | Helm „ab“ ab Hoplit | Frisur sichtbar, übrige Ausrüstung bleibt | automatisch ✓ + Browser |
| F-T6 | Helm „auf“ | Helm sitzt, keine Stirnhaare und kein Dutt | automatisch ✓ + Sichtprüfung |
| F-T7 | Backup hin und zurück; altes Backup | ohne Verlust; altes Backup wie F-T1 | automatisch ✓ |
| F-T8 | Unbekannte Werte im Backup | Standard statt Fehler, Daten bleiben | automatisch ✓ |
| F-T9 | Handygröße, hell und dunkel | klein erkennbar, kein seitliches Scrollen | Browser (375 Punkte) ✓; iPhone ✓ (20.12.2026) |

## 16. Etappe G: Backup-Hinweis und Auswertung für den Zähler
**Bauschritte:** G1 Backup-Hinweis *(gebaut 19.12.2026)* · G2 Auswertung für den Zähler *(gebaut 19.12.2026)*. Beides ohne Server.

### G1: Backup-Hinweis *(Plan freigegeben und gebaut 19.12.2026)*
- **Was als Backup zählt:** ein abgeschlossenes Teilen oder ein gestarteter Download. Abbrechen zählt nicht. Ob die Datei wirklich gesichert wurde, kann die App nicht erkennen.
- **Anzeige:** Ansicht „Daten“, z. B. „Letztes Backup: 19.11.2026 (vor 30 Tagen).“ oder „Noch kein Backup bekannt.“
- **Hinweis:** ab dem **30. Kalendertag** über der Heute-Liste, mit „Später“ und „Zum Backup“. Er erscheint nur beim Öffnen der App (keine Push-Nachricht).
- **„Zum Backup“** öffnet „Daten“ beim Backup-Bereich. **„Später“** blendet den Hinweis 7 Tage aus, ein Export sofort.
- **Kein Backup bekannt:** Die 30 Tage zählen ab dem frühesten Startdatum der Gewohnheiten. Ohne Gewohnheiten kommt kein Hinweis. Exporte von vor Etappe G1 kennt die App nicht.
- **Import:** Das Exportdatum der Datei gilt als letztes Backup. Fehlt es, ist es ungültig oder liegt es in der Zukunft, bleibt der bisherige Wert.
- **Speicher:** `agoge-ui` hat zusätzlich `lastBackupDay` und `backupSnoozedUntil`. Speicherformat v5 und Backup-Format 5 bleiben, keine Migration.
- **Code:** `lastBackupText`, `backupReminderText`, `backupDayOfImport` (backup.js, reine Funktionen), Anzeige in `app.js` und `data-view.js`. Service Worker `agoge-v18`.
- **Bewusst geänderte ältere Tests:** zwei C2-Tests zum Anzeige-Zustand erwarten jetzt auch die beiden neuen Felder.

### Testfälle Etappe G1
Stand: 421 von 421 grün (mit den Tests zum echten Backup aus `private/`). Heute = Sa 19.12.2026. Das Teilen-Menü wurde im Browser nachgestellt.

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| G-T1 | Letztes Backup 20.11. | „vor 29 Tagen“, kein Hinweis | automatisch ✓ |
| G-T2 | Letztes Backup 19.11. | „vor 30 Tagen“, Hinweis | automatisch ✓ + Browser |
| G-T3 | Wie G-T2, dann Export | „heute“, Hinweis weg; wieder ab 18.01.2027 | automatisch ✓ + Browser |
| G-T4 | Wie G-T2, Teilen-Menü abgebrochen | Datum und Hinweis bleiben | Browser ✓ |
| G-T5 | Wie G-T2, „Später“ | bis 25.12. kein Hinweis, ab 26.12. wieder | automatisch ✓ + Browser |
| G-T6 | Kein Backup bekannt, frühester Start 05.12. | kein Hinweis, ab 04.01.2027 Hinweis | automatisch ✓ + Browser |
| G-T7 | Keine Gewohnheiten, kein Backup bekannt | kein Hinweis | automatisch ✓ + Browser |
| G-T8 | Import einer Datei vom 10.11. | „10.11.2026 (vor 39 Tagen)“, Hinweis | automatisch ✓ + Browser |
| G-T9 | Import ohne gültiges Exportdatum | Import klappt, bisheriges Datum bleibt | automatisch ✓ + Browser |
| G-T10 | `agoge-ui` alt oder kaputt | keine Fehlermeldung, gültige alte Werte und Haken bleiben | automatisch ✓ |
| G-T11 | Export 23:50 Uhr, geöffnet 00:10 Uhr | „gestern“ | automatisch ✓ |
| G-T12 | Handygröße, hell und dunkel | lesbar, kein seitliches Scrollen | Browser (375 Punkte) ✓; iPhone ✓ (19.12.2026) |

### G2: Auswertung für den Zähler *(Plan freigegeben und gebaut 19.12.2026)*
- **Ort:** Karte „Auswertung“ im Monatskalender, nur bei eingeschaltetem Zähler.
- **Inhalt:** Summe des angezeigten Monats, jede seiner Wochen mit Sätzen (neueste zuerst, die laufende heißt „Diese Woche“) und der beste Tag überhaupt.
- **Was gezählt wird, steht dabei** (entschieden 19.12.2026): „420 Liegestütze“ statt „420 Stück“, auch in der Heute-Liste und beim Nachtragen. Standard ist der Name der Gewohnheit. Unter „Daten“ lässt sich im Feld „Gezählt wird“ etwas anderes eintragen, z. B. „Klimmzüge“ bei „Morgensport“ (höchstens 40 Zeichen, leer = wieder der Name) *(eigenes Feld: Annahme)*. Die Bezeichnung gilt auch für bereits gezählte Sätze. Schaltet man den Zähler aus, wird sie wie die Stückzahl vergessen.
- **Wochen** laufen Mo–So und zählen auch über den Monatswechsel voll. Die Wochensummen ergeben deshalb nicht immer die Monatssumme.
- **Bester Tag:** die meisten Stück; gibt es nirgends Stückzahlen, die meisten Sätze. Bei Gleichstand gilt der frühere Tag *(Annahme)*.
- **Ohne Stückzahl** zählt ein Satz nur als Satz. Alte Haken ohne Sätze zählen nicht mit.
- **Speicher:** An der Gewohnheit kann zusätzlich `counter.unit` stehen. Sonst wird nichts gespeichert, alles kommt aus der Historie. Speicherformat v5 und Backup-Format 5 bleiben; eine kaputte Bezeichnung im Backup wird mit Fehlermeldung abgelehnt.
- **Code:** `counterStats`, `unitOf`, `setUnit` (counter.js, reine Funktionen), Anzeige in `calendar.js`, `app.js` und `data-view.js`. Service Worker `agoge-v19`.

### Testfälle Etappe G2
Stand: 439 von 439 grün (mit den Tests zum echten Backup aus `private/`). „Liegestütze“, täglich, Start Mo 30.11.2026, Stand Sa 19.12.2026. Sätze: 30.11. 2 × 20 · 01.12. 3 × 20 · 07.12. 1 × 40 und 5 × 20 · 09.12. 5 × 20 · 13.12. 6 × 30 · 14.12. 3 × 20.

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| G-T13 | Woche 07.–13.12. | 17 Sätze · 420 Liegestütze | automatisch ✓ + Browser |
| G-T14 | Laufende Woche | „Diese Woche“: 3 Sätze · 60 Liegestütze | automatisch ✓ |
| G-T15 | Woche 30.11.–06.12. | 5 Sätze · 100, in beiden Monaten | automatisch ✓ + Browser |
| G-T16 | Monatssummen | November 2 Sätze · 40, Dezember 23 Sätze · 540 | automatisch ✓ |
| G-T17 | Bester Tag | So 13.12.: 6 Sätze · 180 | automatisch ✓ + Browser |
| G-T18 | Am 13.12. zwei Sätze zurücknehmen | Woche 360, Dezember 480, bester Tag 07.12. mit 140 | automatisch ✓ + Browser |
| G-T19 | Zusätzlich am 15.12. 6 × 30 | bester Tag bleibt der 13.12. | automatisch ✓ |
| G-T20 | Nur Sätze ohne Stückzahl: 3 am Mo, 5 am Di | Woche 8 Sätze, bester Tag Di | automatisch ✓ |
| G-T21 | Ein Satz ohne Stückzahl, einer mit 40 | 2 Sätze · 40 (1 ohne Zahl) *(Anzeige geändert in G3)* | automatisch ✓ |
| G-T22 | Nur alte Haken oder noch kein Satz | „Noch keine Sätze gezählt.“ | automatisch ✓ + Browser |
| G-T23 | Zähler aus, dann wieder an | Auswertung weg, dann gleiche Werte | automatisch ✓ + Browser (ohne Zähler keine Karte) |
| G-T24 | Backup hin und zurück, auch mit eigener Bezeichnung | gleiche Auswertung | automatisch ✓ |
| G-T25 | Streak, Kampftage und Einträge vorher und nachher | unverändert | automatisch ✓ |
| G-T26 | Handygröße, hell und dunkel, auch mit 40 Zeichen langer Bezeichnung | lesbar, kein seitliches Scrollen | Browser (375 Punkte) ✓; iPhone ✓ (19.12.2026) |
| G-T27 | Bezeichnung eintragen, leeren, 41 Zeichen | gilt sofort; wieder der Name; abgelehnt | automatisch ✓ + Browser (eintragen) |
| G-T28 | Kaputte Bezeichnung im Backup | Fehlermeldung | automatisch ✓ |

### G3: Korrektur „Stückzahl übernehmen“ *(Plan freigegeben und gebaut 19.12.2026)*
Anlass: Auf dem iPhone stand „5 Sätze · 30 Liegestütz“ bei 10 pro Satz. Sätze ohne Zahl zählen nicht in die Summe, und die App zeigte das nicht an. Außerdem wurde eine Zahl erst beim Verlassen des Feldes übernommen; ein Tipp auf den Kreis davor zählte einen Satz ohne Zahl und verwarf die Eingabe.

- **Übernehmen:** Jeder Tipp in der Heute-Liste und beim Nachtragen im Monatskalender liest das Feld zuerst selbst aus.
- **Nachtragen** *(Annahme)*: Wird in der Heute-Liste eine Zahl eingetragen, bekommen heutige Sätze ohne Zahl diesen Wert. Sätze mit Zahl und frühere Tage bleiben unverändert. Im Monatskalender gilt die Zahl weiterhin nur für neue Sätze.
- **Anzeige:** Haben nur einige Sätze keine Zahl, steht z. B. „5 Sätze · 30 Liegestütz (2 ohne Zahl)“, auch in der Auswertung.
- **Code:** `fillOpenSets`, `setsText` (counter.js), `applyReps` (app.js), `applyCalReps` (calendar.js). Kein neues Speicherformat. Service Worker `agoge-v20`.
- **Bewusst geänderte ältere Tests:** ein E3a-Test und G-T21 erwarten jetzt den Zusatz „(1 ohne Zahl)“.

### Testfälle Etappe G3
Stand: 444 von 444 grün (mit den Tests zum echten Backup aus `private/`).

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| G-T29 | 10 eintippen, ohne das Feld zu verlassen auf den Kreis | 1 Satz · 10; ebenso „+ Satz“ im Kalender | Browser ✓; iPhone ✓ (19.12.2026) |
| G-T30 | 2 Sätze ohne Zahl, 10 eintragen, 3 weitere Sätze | 5 Sätze · 50 | automatisch ✓ + Browser |
| G-T31 | 1 Satz mit 40, dann 20 | Satz mit 40 bleibt, 2 Sätze · 60 | automatisch ✓ + Browser |
| G-T32 | Feld leer; Tag ohne Sätze; alter Haken | nichts ändert sich | automatisch ✓ |
| G-T33 | Früherer Tag mit Satz ohne Zahl | bleibt; Streak und Joker gleich | automatisch ✓ |
| G-T34 | Gemischte Sätze | „(2 ohne Zahl)“ | automatisch ✓ |

## 17. Etappe H: Heute-Liste *(gebaut 19.12.2026)*
Anlass: Bei vielen Gewohnheiten standen die noch offenen zufällig unten und waren auf dem Handy nicht zu sehen. Speicherformat v5 und Backup-Format 5 bleiben. Service Worker `agoge-v21`.

### H1: Offenes nach oben *(Plan freigegeben)*
- **Reihenfolge:** (1) Zähler, immer oben, auch nach dem ersten Satz · (2) noch offen · (3) Wochenziel schon erreicht, heute nicht abgehakt *(Annahme)* · (4) erledigt, unter der Überschrift „Erledigt (5)“ *(Annahme)*. Innerhalb einer Gruppe gilt die Reihenfolge aus „Daten“; sie wird nie verändert.
- **Verzögert:** Nach einem Tipp bleibt alles etwa 1 Sekunde stehen, jeder weitere Tipp verlängert das. Erst dann rutschen die Zeilen (bei „Bewegung reduzieren“ ohne Animation) *(Annahme)*.
- **Beim Eintippen einer Stückzahl** bewegt sich nichts; einsortiert wird nach dem Verlassen des Feldes *(Annahme)*.

### H2: „Gestern vergessen?“ *(Idee freigegeben, Einzelheiten sind Annahmen)*
- **Karte** über der Heute-Liste mit allem, was gestern fällig war und keinen Haken hat. Antippen trägt den Haken für gestern nach; Serie und Joker werden wie immer neu berechnet. Etwa 1 Sekunde lang nimmt ein zweiter Tipp ihn wieder zurück, danach geht das im Kalender.
- **Zähler und Gewohnheiten mit Auswahl** (mit „›“) öffnen den Kalender direkt am gestrigen Tag, weil Satzzahl bzw. Auswahl gebraucht wird.
- **Nicht dabei:** Wochenziele (kein einzelner Tag ist Pflicht), Ruhetage, archivierte Gewohnheiten, Gewohnheiten ab heute.
- **„Ausblenden“** gilt bis zum nächsten Tag (`yesterdayHiddenOn` in `agoge-ui`, nicht im Backup).

### H3: „Erledigt“ einklappen *(Idee freigegeben)*
- Tipp auf „Erledigt (5)“ klappt die erledigten Zeilen ein und aus. Die App merkt sich das (`doneCollapsed` in `agoge-ui`, nicht im Backup). Standard: ausgeklappt *(Annahme)*.

**Code:** `todayOrder`, `openYesterday`, `needsCalendar` (today.js, reine Funktionen), `renderHeld`, `settle`, `renderYesterday` (app.js), `openCalendarOn` (calendar.js).
**Bewusst geänderte ältere Tests:** fünf Tests zum Anzeige-Zustand (C2, G1, G-T10) erwarten zusätzlich die zwei neuen Felder.

### Testfälle Etappe H
Stand: 460 von 460 grün (mit den Tests zum echten Backup aus `private/`). Stand der Testdaten: Sa 19.12.2026.

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| H-T1 | A, B, C offen, B abhaken | A, C, dann „Erledigt (1)“: B | automatisch ✓ + Browser |
| H-T2 | Haken bei B zurücknehmen | wieder A, B, C | automatisch ✓ + Browser |
| H-T3 | Zähler steht in „Daten“ ganz unten | in der Heute-Liste ganz oben, auch nach 3 Sätzen | automatisch ✓ + Browser |
| H-T4 | Wochenziel 3/3, heute kein Haken | unter den offenen, über „Erledigt“; nächste Woche wieder offen | automatisch ✓ + Browser |
| H-T5 | Wochenziel 1/3, heute abgehakt | unter „Erledigt“ | automatisch ✓ + Browser |
| H-T6 | Ausdauer antippen, noch nichts gewählt | bleibt stehen, erst nach der Wahl nach unten | Browser ✓ |
| H-T7 | Alle Unterpunkte abgehakt, Gewohnheit nicht | bleibt bei den offenen | automatisch ✓ + Browser |
| H-T8 | Zwei Zeilen schnell nacheinander abhaken | beide richtig abgehakt, dann rutschen beide | automatisch ✓ + Browser |
| H-T9 | Nächster Tag | wieder die eigene Reihenfolge, Zähler oben | automatisch ✓ + Browser |
| H-T10 | Reihenfolge in „Daten“ und Einträge | unverändert | automatisch ✓ + Browser |
| H-T11 | Gestern A erledigt, B und C offen | Karte mit B und C | automatisch ✓ + Browser |
| H-T12 | Gestern alles erledigt | keine Karte | automatisch ✓ |
| H-T13 | Wochenziel, Ruhetag, Start heute, archiviert | nicht in der Karte | automatisch ✓ |
| H-T14 | Serie 12 mit verbrauchtem Joker, gestern nachtragen | Serie 12, Joker wieder da (1 → 2) | automatisch ✓ + Browser |
| H-T15 | Zähler in der Karte antippen | Kalender am gestrigen Tag, „+ Satz“ trägt nach, danach aus der Karte weg | automatisch ✓ + Browser |
| H-T16 | Nachgetragenen Haken gleich nochmal antippen | wieder offen | Browser ✓ |
| H-T17 | „Ausblenden“, neu laden, nächster Tag | weg, weg, wieder da | Browser ✓ |
| H-T18 | Ausgeblendet und eingeklappt merken; kaputte Werte | bleibt nach Neuladen; Kaputtes wird verworfen | automatisch ✓ + Browser |
| H-T19 | Stückzahl eintippen, kurz nach einem Haken | Liste steht still, Zahl bleibt erhalten | Browser ✓ |
| H-T20 | Handygröße, hell und dunkel, 40 Zeichen langer Name | lesbar, kein seitliches Scrollen | Browser (375 Punkte) ✓; iPhone ✓ (19.12.2026) |

## 18. Etappe I: Mengen und Dauer *(Plan freigegeben und gebaut 22.12.2026)*
Anlass: Backlog Punkt 4, z. B. Lesen in Seiten, Meditation in Minuten, Laufen in km und Minuten.

**Bauschritte:** I1 Rechenfunktionen, Speicherformat 6, Backup-Format 6 · I2 Einrichten und Heute-Liste · I3 Nachtragen und Korrigieren im Kalender · I4 Auswertung. Veröffentlicht wird erst nach I4, weil ein Tipp im Kalender vorher Mengen löschen könnte.

### Regeln
- **Einrichten:** Ansicht „Daten“, Knopf „Mengen“ je Gewohnheit, höchstens zwei Einheiten: Minuten, km, Seiten oder eine eigene (höchstens 20 Zeichen). Beim Anlegen einer Gewohnheit gibt es den Knopf noch nicht *(Annahme)*.
- **Einheit ändern** geht nur durch Entfernen und neu Anlegen, sonst würden aus Seiten plötzlich Minuten. Werte einer entfernten Einheit bleiben gespeichert und sind nach erneutem Anlegen wieder da *(Annahme)*.
- **Zähler oder Mengen:** Eine Gewohnheit hat nur eines von beiden. Zum Wechseln wird das andere zuerst ausgeschaltet.
- **Zahlen:** Minuten und Seiten ganzzahlig, km und eigene Einheiten mit bis zu 2 Nachkommastellen, Komma oder Punkt. Über 0 bis 9.999 je Eingabe, höchstens 99 Eingaben am Tag. „1.000“ wird abgelehnt, weil es 1 oder 1000 heißen könnte *(Annahme)*.
- **Dazuzählen:** „+“ zählt die Eingabe dazu, „−“ nimmt die letzte zurück. Bei zwei Einheiten reicht ein ausgefülltes Feld *(Annahme)*.
- **Kein Tagesziel:** Jede Menge macht den Tag erledigt, ein Haken ohne Zahl bleibt möglich. Streak, Joker, Rettung, Kampftage und Gesamtkalender rechnen unverändert.
- **Zurücknehmen** stellt den Stand vor der Eingabe her: wieder offen, oder ein vorher gesetzter Haken bleibt *(Annahme)*.
- **Kreis antippen:** Steht eine Zahl im Feld, wird sie eingetragen *(Annahme)*. Sind schon Mengen eingetragen und die Felder leer, fragt die App nach, bevor sie Haken und Mengen entfernt. *(Bewusste Ausnahme von Abschnitt 2, Punkt 7.)*
- **Mehrere Sportarten am Tag** (entschieden 22.12.2026): Bei Gewohnheiten mit Auswahl hat jede Eingabe ihre eigene Sportart. Ein Haken ohne Zahl geht nur mit einer Sportart, jede weitere braucht eine Zahl *(Annahme)*. Für das Wochenziel zählt der Tag einmal (W1).
- **Heute-Liste:** normale Reihenfolge, also nach dem Eintragen unter „Erledigt“; dort lässt sich weiter dazuzählen *(Annahme)*. „Gestern vergessen?“ öffnet den Kalender *(Annahme)*.
- **Kalender:** Ein Tipp auf den Tag zeigt alle Eingaben einzeln mit „✕“ und die Felder zum Nachtragen; Sportart änderbar, Mengen bleiben dabei *(Annahme)*.
- **Auswertung** im Monatskalender mit Umschalter „Monat | Jahr“ *(Annahme)*. Monat: Summe und Wochen Mo–So. Jahr: Summe des Kalenderjahres, Durchschnitt je Tag mit Wert (höchstens 1 Nachkommastelle) und bester Tag je Einheit, bei Gleichstand der frühere *(Annahme)*. Bei Gewohnheiten mit Auswahl zusätzlich ein Filter nach Sportart.
- **Nicht dabei:** Tagesziele, Tempo (Min. pro km), Diagramme *(Annahme)*.

### Technik
- **Speicherformat v6** unter `agoge-data-v6`: wie v5, dazu an der Gewohnheit `measures: [{ id, unit }]` (entfernte mit `removed: true`) und am Tag `amounts: [{ option, values: { "m-1": 5.2 } }]` (eine Zeile je Eingabe, `option` nur bei Auswahl) sowie `ticked: true`, wenn der Haken vor der ersten Menge schon gesetzt war. `agoge-data-v5` wird nur gelesen.
- **Backup-Format 6** (`agoge-backup-v6-JJJJ-MM-TT-HHMM.json`). Formate 1–5 bleiben importierbar, kaputte Mengen werden mit Fehlermeldung abgelehnt.
- **Code:** `amounts.js` (reine Funktionen). Service Worker `agoge-v22`.
- **Korrektur 22.12.2026:** Der Knopf „Mengen“ wurde schon beim Aufklappen grün und zeigte dabei „aus“. Jetzt steht dort „Einheit wählen“, grün wird er erst mit einer Einheit; ein Pfeil zeigt auf- oder zugeklappt. Service Worker `agoge-v23`.
- **Bewusst geänderte ältere Tests:** nur Erwartungen, die die Formatnummer nennen (Dateiname v6, Datenversion 6, „neuer als diese App“ ab Format 7).

### Testfälle Etappe I
Stand: 499 von 499 grün (mit den Tests zum echten Backup aus `private/`).

Testdaten A „Lesen“ (Seiten), Stand Di 22.12.2026: 30.11. 20 · 01.12. 10 + 20 · 05.12. nur Haken · 07.12. 40 · 09.12. 15 + 25 · 13.12. 60 · 21.12. 10 · 22.12. 10 + 20.
Testdaten B „Ausdauer“ (2× pro Woche, km und Minuten): Mo 14.12. Laufen 5,2 km, 31 Min. · Do 17.12. Radfahren 20 km, 60 Min. · Sa 19.12. Laufen 3,1 km · Mo 21.12. Schwimmen 40 Min.

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| I-T1 | Update v5 → v6, auch mit echtem Backup | gleiche Haken, Streaks, Joker und Kalendertage; v5 unverändert; zweiter Start ändert nichts | automatisch ✓ |
| I-T2 | v5 mit Unterpunkten, Zähler, Notizen, Avatar | alles vollständig in v6 | automatisch ✓ |
| I-T3 | Speichern schlägt beim Update fehl | Daten trotzdem da, v5 unverändert | automatisch ✓ |
| I-T4 | Backup mit Mengen hin und zurück | ohne Verlust | automatisch ✓ |
| I-T5 | Backups Format 1–5 / Format 7 | angenommen / „neuer als diese App“ | automatisch ✓ |
| I-T6 | Kaputte Menge oder Einheit im Backup | Fehlermeldung | automatisch ✓ |
| I-T7 | Lesen 10, dann 20 | „30 Seiten“, erledigt ab der ersten Eingabe | automatisch ✓ |
| I-T8 | Danach zweimal „−“ | „10 Seiten“, dann offen | automatisch ✓ |
| I-T9 | Haken ohne Zahl, dann 10, dann „−“ | Haken bleibt | automatisch ✓ |
| I-T10 | 5,2 + 3.1 km; 0,1 + 0,2 km | 8,3; genau 0,3 | automatisch ✓ |
| I-T11 | „0“, „−5“, „abc“, „1.000“, „5,123“ km, „2,5“ Seiten, alles leer | abgelehnt | automatisch ✓ |
| I-T12 | 20 eintippen, direkt auf den Kreis | 20 Seiten eingetragen | Browser ✓ |
| I-T13 | 30 Seiten, Feld leer, Kreis antippen | Rückfrage; Abbrechen: alles bleibt; Entfernen: offen | Browser ✓ |
| I-T14 | Laufen 5,2 km und Radfahren 20 km; Laufen auf Schwimmen ändern | Schwimmen 5,2 km, Radfahren 20 km | automatisch ✓ |
| I-T15 | Zahl eintippen, dann andere Gewohnheit abhaken | Zahl steht noch im Feld | Browser ✓ |
| I-T16 | Zähler → Mengen → Zähler, Satz zurücknehmen | Menge bleibt gespeichert, Tag erledigt | automatisch ✓ |
| I-T17 | Einheit entfernen und wieder anlegen | Werte weg, dann wieder da; Haken gleich | automatisch ✓ |
| I-T18 | Von 10 und 20 die 10 löschen | „20 Seiten“ | automatisch ✓ |
| I-T19 | Gleiche Historie mit und ohne Mengen | Streak, Joker, Rettung, Kampftage gleich | automatisch ✓ |
| I-T20 | A: Monatssummen | November 20, Dezember 210 | automatisch ✓ + Browser |
| I-T21 | A: Wochen im Dezember | Diese Woche 40 · 07.–13.12. 140 · 30.11.–06.12. 50 | automatisch ✓ + Browser |
| I-T22 | A: Jahr 2026 | 230, bester Tag So 13.12. mit 60 | automatisch ✓ + Browser |
| I-T23 | A: Durchschnitt | 32,9 (230 ÷ 7 Tage, ohne 05.12.) | automatisch ✓ + Browser |
| I-T24 | A: zusätzlich am 15.12. 60 | bester Tag bleibt der 13.12. | automatisch ✓ |
| I-T25 | 31.12. 10, 01.01. 20 | Woche 30; 2026: 10; 2027: 20 | automatisch ✓ |
| I-T26 | B: Woche 14.–20.12. | 28,3 km · 91 Min.; Wochenziel 3/2 | automatisch ✓ + Browser |
| I-T27 | B: Jahr, alle | 28,3 km · 131 Min.; Durchschnitt 9,4 km · 43,7 Min. | automatisch ✓ + Browser |
| I-T28 | B: Jahr, nur Laufen | 8,3 km · 31 Min.; Durchschnitt 4,2 km · 31 Min.; bester Tag 14.12. | automatisch ✓ + Browser |
| I-T29 | Noch keine Menge | „Noch keine Mengen eingetragen.“ | automatisch ✓ |
| I-T30 | Alle bisherigen Tests | grün | automatisch ✓ |
| I-T31 | Handygröße hell und dunkel, zwei Einheiten, lange Namen | lesbar, kein seitliches Scrollen | Browser (375 Punkte) ✓; iPhone ✓ (22.12.2026) |
| I-T32 | Zifferntastatur auf dem iPhone | Komma bei km eingebbar | iPhone ✓ (22.12.2026, 20,5 km) |
| I-T37 | „Mengen“ in „Daten“ antippen, Einheit hinzufügen, wieder entfernen | „aus ▸“ → „Einheit wählen ▾“ (nicht grün) → „km ▾“ (grün) → „Einheit wählen ▾“ | Browser ✓ |
| I-T33 | Laufen 5 km, Schwimmen 1 km, Radfahren 45 Min. an einem Tag | alle sichtbar, erledigt, Wochenziel 1/2 | automatisch ✓ |
| I-T34 | Auswertung dieses Tages | Alle 6 km · 45 Min.; Laufen 5 km; Radfahren 45 Min. | automatisch ✓ |
| I-T35 | Danach „−“ | Laufen und Schwimmen bleiben, erledigt | automatisch ✓ |
| I-T36 | Alter Eintrag „Laufen“ ohne Menge | bleibt „Laufen“ | automatisch ✓ |

## 19. Etappe J: Leiste, Einstellungen und kompakte Gewohnheiten *(Plan freigegeben und gebaut 22.12.2026, auf dem iPhone geprüft)*
Anlass: Bei vielen Gewohnheiten waren die Knöpfe „Gesamtkalender“ und „Daten“ erst nach langem Scrollen zu sehen, und auch die Ansicht „Daten“ war zu lang. Nur Anzeige: Speicherformat 6, Backup-Format 6, Streaks und Joker bleiben unverändert.

**Bauschritte:** J1 Gewohnheiten auf- und zuklappen · J2 Einstellungen mit Unterseiten · J3 Leiste am unteren Rand.

### Regeln
- **Leiste** (entschieden 22.12.2026, statt zweier Symbole oben, weil die App weiter wachsen soll): Heute · Kalender (Gesamtkalender) · Profil · Einstellungen. Immer sichtbar, der aktive Punkt ist hervorgehoben. Ein Tipp auf den aktiven Punkt führt auf seine oberste Seite. Beim Eintippen ist die Leiste ausgeblendet, damit sie über der Tastatur nichts verdeckt.
- **Avatar** auf der Startseite bleibt und führt weiter zum Profil.
- **Zurück:** Die vier Hauptseiten haben kein „Fertig“ mehr. Unterseiten (Gewohnheiten, Backup, Ränge, Monatskalender, 12 Monate) haben oben links „‹ Zurück“ und führen dorthin, wo sie geöffnet wurden.
- **„Einstellungen“** ersetzt „Daten“. Die Übersicht zeigt je Zeile den Stand: Gewohnheiten („8 aktiv, 1 archiviert“), Backup („vor 3 Tagen“, orange, sobald ein Backup fällig ist) *(Annahme)*, Ränge und Abzeichen (aktueller Rang). Aussehen und Ausrüstung bleiben im Profil.
- **Direkte Wege** bleiben: „Zum Backup“ im Hinweis und „Gewohnheit anlegen“ bei leerer App.
- **Gewohnheiten zugeklappt:** Name, „täglich · seit …“, ↑ ↓ und Pfeil. Ein Tipp klappt Umbenennen, Archivieren, Zähler, Mengen und Unterpunkte auf; es ist immer nur eine offen. Beim Öffnen der Seite ist alles zu, beim Verschieben bleibt eine offene offen *(Annahme)*.
- **Neue Gewohnheit:** Der Knopf steht über der Liste; eine neu angelegte ist gleich aufgeklappt *(Annahme)*.
- **Archivierte** stehen in einem eigenen, zugeklappten Bereich *(Annahme)*.
- **Meldungen** stehen bei der Gewohnheit. Nach Archivieren, Wiederherstellen und Löschen stehen sie oben auf der Seite, die App scrollt dorthin *(Annahme)*.

Ältere Abschnitte nennen noch „Daten“ und „Fertig“; gemeint sind seit Etappe J „Einstellungen“ und „‹ Zurück“.

### Testfälle Etappe J

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| J-T1 | 12 Gewohnheiten, ganz nach unten scrollen | Leiste immer sichtbar, letzte Gewohnheit nicht verdeckt | Browser ✓ |
| J-T2 | Alle vier Punkte antippen; Avatar antippen | richtige Seite, aktiver Punkt hervorgehoben; Profil | Browser ✓ |
| J-T4 | Leere App | Leiste da; „Gewohnheit anlegen“ öffnet direkt das Formular | Browser ✓ |
| J-T5 | 8 aktive, 1 archivierte; letztes Backup vor 3 Tagen | „8 aktiv, 1 archiviert“ · „vor 3 Tagen“ | automatisch ✓ + Browser ✓ |
| J-T6 | Keine Gewohnheit, kein Backup bekannt | „noch keine“ · „noch kein Backup bekannt“ | automatisch ✓ |
| J-T7 | Letztes Backup vor 29 / 30 Tagen | normal / orange | automatisch ✓ |
| J-T8 | Unterseite öffnen, „Zurück“ oder aktiven Punkt antippen | Übersicht der Einstellungen | Browser ✓ |
| J-T9 | Ränge aus Einstellungen / Profil öffnen, dann zurück | Einstellungen / Profil | Browser ✓ |
| J-T10 | Hinweis „Zum Backup“ | direkt auf der Backup-Seite | Browser ✓ |
| J-T11 | Seite „Gewohnheiten“ mit 8 Gewohnheiten | alles zugeklappt, höchstens etwa eine Bildschirmhöhe | Browser ✓ |
| J-T12 | Lesen aufklappen, dann Laufen | nur Laufen offen | Browser ✓ |
| J-T13 | Offene Gewohnheit zweimal mit ↓ verschieben | bleibt offen, Reihenfolge stimmt nach Neuladen | Browser ✓ |
| J-T14 | Zähler einschalten, obwohl Mengen aktiv sind | Hinweis bei dieser Gewohnheit sichtbar | Browser ✓ |
| J-T15 | Neue Gewohnheit anlegen | am Ende der Liste, aufgeklappt, im sichtbaren Bereich | Browser ✓ |
| J-T16 | Archivieren, wiederherstellen, löschen mit Rückfrage | wie bisher, Meldung sichtbar | Browser ✓ |
| J-T17 | Kalender einer archivierten Gewohnheit, „Zurück“ | Seite „Gewohnheiten“ | Browser ✓ |
| J-T18 | Export; Import mit „Abbrechen“ und „Ersetzen“ | wie bisher | Browser ✓ |
| J-T19 | Durch alle Ansichten klicken | gespeicherte Daten Zeichen für Zeichen gleich | Browser ✓ |
| J-T20 | Alle bisherigen Tests | grün | automatisch ✓ (503 mit den vier neuen) |
| J-T21 | Handygröße hell und dunkel, 40 Zeichen langer Name | lesbar, kein seitliches Scrollen | Browser (375 Punkte) ✓; iPhone ✓ (22.12.2026) |
| J-T22 | Zahl bei Mengen eintippen | Leiste weg, danach wieder da | Browser ✓; iPhone ✓ (22.12.2026) |
| J-T23 | „Neuer Rang“ und „Kampftag erfüllt“ | Meldung über der Leiste, Vollbild verdeckt sie | Browser ✓ |
| J-T24 | iPhone mit Balken am unteren Rand | Leiste sitzt darüber, alles gut antippbar | iPhone ✓ (22.12.2026) |

### Technik
- Neue Datei `nav.js`: Alle Seitenwechsel laufen über `openMainView`, `openView` und `goBack`. Der Rückweg steht in einer Liste (`viewStack`) samt Scroll-Stelle; das Zurück-Wischen in Etappe K kann darauf aufbauen.
- `habitCountText` (`manage.js`), `backupAgeText` und `backupIsDue` (`backup.js`) liefern den Stand für die Übersicht. Service Worker `agoge-v26`.

## 20. Etappe K: Zurück-Wischen und spürbares Feedback *(Plan freigegeben 22.12.2026)*
Nur Anzeige und Bedienung: Speicherformat 6, Backup-Format 6, Streaks und Joker bleiben unverändert.

**Bauschritte:** K1 Zurück-Wischen · K2 Testseite für das Ticken · K3 je nach Ergebnis Ticken, Animation oder beides.

### K1: Zurück-Wischen *(gebaut 22.12.2026, auf dem iPhone ausprobiert)*
- Vom linken Rand nach rechts wischen führt auf allen Unterseiten zurück, mit demselben Ziel und derselben Scroll-Stelle wie „‹ Zurück“. Auf den vier Hauptseiten passiert nichts; sie liegen auf einer Ebene (nach dem Test auf dem iPhone bestätigt, 22.12.2026).
- Start höchstens 30 Punkte vom Rand *(Annahme)*. Zurück geht es ab einem Drittel der Bildschirmbreite oder bei einem schnellen Wisch ab 50 Punkten (mindestens 0,5 Punkte je Millisekunde) *(Annahme)*. Sonst gleitet die Seite zurück.
- Die Seite folgt dem Finger (entschieden 22.12.2026), dahinter ist der leere Hintergrund *(Annahme)*. Bei „Bewegung reduzieren“ wechselt sie ohne Gleiten *(Annahme)*.
- Zweiter Finger, Anruf oder App-Wechsel brechen den Wisch ab.
- Ungesichertes verhält sich wie bei „‹ Zurück“: Felder ohne eigenen Knopf (z. B. Name eines Unterpunkts) werden übernommen, das Umbenennen einer Gewohnheit braucht weiter „Sichern“.
- **Technik:** neue Datei `swipe.js` (Regeln als reine Funktionen, dazu die Fingererkennung), angeschlossen in `nav.js`. Der Browser-Verlauf wird bewusst nicht benutzt. Service Worker `agoge-v27`.

### Testfälle Etappe K1 (Bildschirmbreite 375)

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| K-T1 | Start bei 10, langsam 130 nach rechts | zurück | automatisch ✓ |
| K-T2 | Start bei 10, langsam 100 | bleibt | automatisch ✓ + Browser ✓ |
| K-T3 | Start bei 10, 60 in 0,1 s | zurück | automatisch ✓ |
| K-T4 | Start bei 31, 200 nach rechts | bleibt | automatisch ✓ |
| K-T5 | Start bei 10, vor allem senkrecht | scrollt normal, bleibt | automatisch ✓; iPhone offen |
| K-T6 | nach links wischen oder zwei Finger | bleibt | automatisch ✓ |
| K-T7 | Einstellungen → Gewohnheiten → Kalender, zweimal wischen | Gewohnheiten, dann Einstellungen | Browser ✓; iPhone ✓ (Gewohnheiten → Einstellungen) |
| K-T8 | Heute → Kalender → 12 Monate, zweimal wischen | Kalender, dann Heute (gleiche Scroll-Stelle) | Browser ✓ |
| K-T9 | auf jeder Hauptseite wischen | nichts passiert | Browser ✓; iPhone ✓ |
| K-T10 | Wisch beginnt auf einem Knopf | Knopf löst nicht aus | iPhone offen |
| K-T11 | Name eines Unterpunkts geändert, Tastatur offen, dann wischen | Änderung übernommen, Leiste wieder da | Browser ✓; iPhone offen |
| K-T12 | Wisch wird unterbrochen | Seite steht wieder gerade | Browser ✓ |
| K-T13 | nur wischen, nichts ändern | gespeicherte Daten Zeichen für Zeichen gleich | Browser ✓ |
| K-T14 | alle bisherigen Tests | grün | automatisch ✓ (509 mit den sechs neuen) |
| K-T15 | App vom Home-Bildschirm | flüssig, kein Konflikt mit iPhone-Gesten | iPhone offen |

Im Browser sind die Finger simuliert. Auf dem iPhone funktioniert das Wischen aus den Unterseiten; die mit „iPhone offen“ markierten Einzelfälle sind nicht eigens gemeldet.

### K2: Testseite für das Ticken *(gebaut und auf dem iPhone getestet 22.12.2026, iOS 27.2.1)*
- `tick-test.html` war eine eigene, vorübergehende Seite ohne App-Dateien und ohne Speicherzugriff. Sie ist seit K3 wieder entfernt.
- **Ergebnis:** Es tickt nur beim direkten Tipp, auch bei sofortigem Neuzeichnen. Ein von der App ausgelöstes Ticken gibt es nicht, also auch kein stärkeres am Kampftag. Ein unsichtbarer Schalter über dem Kreis springt beim Scrollen um und ist deshalb ungeeignet.
- **Hintergrund:** Laut Entwicklerberichten (von Apple nicht bestätigt gefunden) tickt es ab iOS 26.5 nur noch, wenn der Finger direkt einen Schalter antippt. Die App könnte dann nicht mehr selbst ticken lassen, ein stärkeres Ticken am Kampftag wäre nicht möglich.

| # | Versuch auf der Seite | Erwartet bis iOS 26.4 *(Annahme)* | Erwartet ab iOS 26.5 *(Annahme)* | iPhone |
|---|---|---|---|---|
| K-T16 | 1: sichtbaren Schalter antippen | tickt | tickt | ✓ getickt |
| K-T17 | 2: Kreis mit unsichtbarem Schalter darüber | tickt | tickt | ✓ getickt |
| K-T18 | 3: wie 2, sofort neu gezeichnet (wie in der App) | tickt | unsicher | ✓ getickt |
| K-T18a | 4: wie 2, 0,3 s später neu gezeichnet (Ausweg, falls K-T18 scheitert) | tickt | tickt | ✓ getickt |
| K-T19 | 5: Ticken durch die App ausgelöst | tickt | nichts | nichts |
| K-T20 | 6: drei Ticks hintereinander | mehrere | nichts | nichts |
| K-T21 | 7: auf dem Kreis mit Scrollen beginnen | scrollt, hakt nicht ab | unsicher | ✗ hakt ab |

### K3: Feedback in der App *(gebaut 22.12.2026, Prüfung auf dem iPhone steht aus)*
- **Abhaken:** Ein Tipp auf den Kreis in der Heute-Liste tickt. Es tickt bei jedem Tipp auf den Kreis, auch beim Zurücknehmen (entschieden 22.12.2026) und beim Öffnen einer Auswahl. Andere Knöpfe („Gestern vergessen?“, Kalender, „+“ bei Mengen, Unterpunkte) ticken nicht *(Annahme)*.
- **Kreis:** Kommt etwas dazu (Haken, Satz, Menge), federt er zusätzlich kurz.
- **Kampftag:** Die kräftigere Animation kommt auf jeden Fall (entschieden 22.12.2026): Der Helm springt mit Schwung herein, dahinter laufen zwei goldene Ringe auseinander. Weiter etwa 2 Sekunden und einmal pro Tag.
- Bei „Bewegung reduzieren“ entfallen alle Bewegungen, das Ticken bleibt.
- **Technik:** Über dem Kreis liegt eine unsichtbare Beschriftung (`label`) mit einem Schalter (`input switch`). Der Finger trifft nur die Beschriftung, nicht den Schalter; Scrollen soll deshalb nicht mehr abhaken. *(Annahme: Auch der Tipp auf die Beschriftung tickt; so steht es in Entwicklerberichten, getestet war nur der Schalter selbst.)* Erst wenn der Schalter umspringt, wird der bisherige Knopf ausgelöst (`buildTickLayer`, `popCheck` in `app.js`). Tickt es nicht, funktioniert das Abhaken trotzdem. Service Worker `agoge-v28`.

| # | Situation | Erwartet | Prüfung |
|---|---|---|---|
| K-T22 | Gewohnheit abhaken | genau ein Haken, höchstens ein Tick | Browser ✓ (ein Haken); iPhone offen |
| K-T23 | Zähler dreimal schnell antippen | 3 Sätze | Browser ✓; iPhone offen |
| K-T24 | letzte fällige Gewohnheit abhaken | Kampftag-Bild mit Animation, einmal pro Tag | Browser ✓; iPhone offen |
| K-T25 | „Bewegung reduzieren“ an | Bild ohne Bewegung | Regel im Browser vorhanden, iPhone offen |
| K-T26 | Bedienung mit VoiceOver | Kreis wird wie bisher vorgelesen, nicht doppelt | Aufbau im Browser ✓; iPhone offen |
| K-T27 | hell und dunkel | gut erkennbar | Browser ✓; iPhone offen |
| K-T28 | auf dem Kreis mit Scrollen beginnen | Seite scrollt, hakt nicht ab | iPhone offen |
| K-T29 | Auswahl, Mengen, Rückfrage „Entfernen?“ über den Kreis | wie bisher | Browser ✓ |
