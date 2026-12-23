# Bridge Ledger

Look up both Halifax Harbour crossings and search road structures in Halifax and Annapolis counties. Compare dated ratings within one inspection type and open the relevant page of the original release.

[Open Bridge Ledger](https://coolcode.ca/bridgeledger/)

## Try it

<!-- coolcode:guide -->
Search MacKay to see the harbour crossing alongside two distinct road structures. Only the Barrington Street structure and the exit ramp have ratings here. Search Macdonald or Old Bridge for the other harbour crossing. For a comparison, Anderson Brook Bridge in Annapolis County received a general rating of Good on April 22, 2020 and Fair on April 26, 2023. Each dated rating highlights its position on the inspection scale and links to the original PDF page. Detailed inspections use a separate scale. Press Enter in the search box to jump to the selected record. The place link comes from a unique match on the provincial structure ID.
<!-- /coolcode:guide -->

[Browse bridge inspection histories](https://coolcode.ca/bridgeledger/bridges/) for the harbour profiles and named structures with two or more qualifying inspection dates on one rating scale. Each inspection profile links to the cited release pages and opens that structure and inspection level in the explorer.

## Sources and interpretation

The 2020 information release supplies entries for the two county prefixes ANN and HFX. The 2023 scan contributes selected rows for 48 structures from PDF pages 3, 100, 103 and 113. The edition has 727 inspected structures and 1,654 distinct inspection records. A case can appear in both releases. Identical inspection details share one history entry with both citations. The CSV preserves a row for each supporting source.

On PDF page 113 (printed page 112), HFX451 has two inspections dated December 13, 2022. HFX457 has only the earlier release here. The transcription skips HFX452 and HFX453 because their direction labels switch between releases. The scan repeats an identical HFX458 row, included once.

The [MacKay](https://coolcode.ca/bridgeledger/bridges/mackay/) and [Macdonald](https://coolcode.ca/bridgeledger/bridges/macdonald/) profiles use [Halifax Harbour Bridges](https://halifaxharbourbridges.ca/about/) histories and linked project material. The agency describes annual inspections. Neither span has comparable ratings in this edition. Both profiles stay outside inspection counts, exports and comparisons. Review the dated references in `web/data/harbour.json` manually when updating these profiles.

Level 1 uses 1 (Poor), 2 (Fair) and 3 (Good). Level 2 uses 0–9. A Level 2v verification can leave the rating field empty. The comparison uses finalised, comparable dates of the selected inspection type. Unfinished or error-flagged records are labelled, and conflicting ratings on one date are omitted from the comparison. Use the original dated documents to interpret a change. The tool does not assess a bridge’s present condition. Coordinates are joined only on a unique provincial ID, preserving letter suffixes.

[2020 inspection release](https://openinformation.novascotia.ca/api/views/8psg-54u5/files/d1162ffb-acd0-4911-8983-5074ef4c8bd9?download=true&filename=2020-00906-TIR_PublicPackage.pdf) · [2023 inspection release and scale](https://openinformation.novascotia.ca/download/5twe-uvhv/application/pdf#page=2) · [Nova Scotia Structures Database](https://data.novascotia.ca/Roads-Driving-and-Transport/Structures-Database/gs26-c3fm)

## Refresh and verification

Monthly. Install Poppler’s pdftotext program for the 2020 report. The importer verifies both PDFs, reads the reviewed 2023 rows and refreshes the registry join. The retrieval date records the last successful source check in UTC. The coverage on the homepage and in the tool describes the underlying records. A changed archive requiring review or a failed download leaves the previous edition available. The scheduled workflow validates the data, runs the tests and publishes the resulting snapshot. For a manual refresh, run `python3 scripts/refresh.py`.

The interface, selections and CSV exports run locally in the browser. Visiting a source or map link opens the publisher’s site. The offline build uses the checked-in edition. To build and preview it, run the following commands.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

The Pages workflow also exercises the tool in Chromium at its project subpath and checks the mobile layout. Update the source sentence in `tool.json` and the marked guide above when changing coverage or interpretation.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [refresh.yml](.github/workflows/refresh.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/bridgeledger/actions) with the [published freshness data](https://coolcode.ca/bridgeledger/data/edition.json).
<!-- /schedule-reliability -->

Nova Scotia publishes the [full CSV export](https://data.novascotia.ca/api/v3/views/gs26-c3fm/export.csv) through its v3 endpoint. The collector uses the same dataset and column names as earlier editions. Each live download is checked against the [published row count](https://data.novascotia.ca/resource/gs26-c3fm.json?$select=count(*)) before filtering. A mismatch blocks the update.
