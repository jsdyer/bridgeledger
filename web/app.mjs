import {
  byId,
  choices,
  element,
  number,
  table,
  sourceLink,
  downloadCsv,
  loadEdition,
  failed,
} from "./ui.mjs";
import { scopeBridges, rating, comparable } from "./model.mjs";
try {
  const data = await loadEdition("inspection records");
  const harbour = await fetch("./data/harbour.json").then(r => r.json());
  const catalog = [...data.bridges, ...harbour.crossings].sort(
    (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  );
  choices("scope", [
    ["all", "All covered structures"],
    ["harbour", "Halifax Harbour crossings"],
    ["both", "Includes 2023 transcription"],
    ["HFX", "Halifax County"],
    ["ANN", "Annapolis County"],
  ]);
  choices("level", [
    ["1", "Level 1 · general"],
    ["2", "Level 2 · detailed"],
    ["2v", "Level 2v · verification"],
    ["all", "All inspection types"],
  ]);
  const named = new Map(catalog.map((b) => [b.id, b]));
  const approach = b => harbour.approaches[b.id];
  function label(b) {
    if (b.history) return b.name + " · Harbour crossing · No rating here";
    return approach(b) ? approach(b) + " · Road structure " + b.id : b.name + " · " + b.id;
  }
  function related(b) {
    const panel = byId("related");
    panel.replaceChildren();
    if (!b || (!b.history && !approach(b))) return;
    const buttons = element("div");
    buttons.className = "actions";
    const group = b.id === "macdonald" ? harbour.crossings :
      [named.get("mackay"), ...Object.keys(harbour.approaches).map(id => named.get(id))];
    panel.append(element("p", b.id === "macdonald" ? "Both Halifax Harbour crossings" : harbour.distinction));
    for (const item of group) {
      const button = element("button", label(item));
      button.setAttribute("aria-pressed", String(item === b));
      button.onclick = () => {
        byId("scope").value = "all";
        byId("search").value = item.id === "macdonald" ? "Macdonald" : "MacKay";
        filter(item.id);
        panel.querySelector('[aria-pressed="true"]').focus({preventScroll: true});
      };
      buttons.append(button);
    }
    panel.append(buttons);
  }
  let csv = [];
  function render() {
    const b = named.get(byId("bridge").value),
      level = byId("level").value;
    related(b);
    for (const id of ["location", "details", "permalink", "context", "visits", "finding"]) byId(id).replaceChildren();
    for (const id of ["type", "records", "ratings"]) byId(id).hidden = !b || !!b.history;
    csv = [];
    byId("csv").disabled = !b;
    if (!b) {
      byId("structure").textContent = "";
      byId("finding").textContent =
        "No matching structure in this edition. Try a shorter name or a different scope.";
      byId("visits").replaceChildren();
      return;
    }
    byId("structure").textContent = b.history ? b.name : label(b);
    const query = "?id=" + encodeURIComponent(b.id) + (b.history ? "" : "&level=" + level);
    byId("permalink").append(sourceLink("Link to this selection", query));
    if (b.history) {
      byId("csv").disabled = true;
      byId("context").textContent = b.intro;
      byId("finding").append(harbour.coverage, " ", sourceLink("How annual inspections guide maintenance", harbour.inspectionSource));
      byId("details").append(element("p", b.event), sourceLink(b.eventLabel, b.eventSource),
        element("br"), sourceLink("Bridge history and dimensions from Halifax Harbour Bridges", b.history));
      byId("permalink").append(" · ", sourceLink("Read the bridge profile", "./bridges/" + b.id + "/"));
      return;
    }
    if (approach(b)) byId("context").textContent = "Public Works lists this road structure as “" + b.name + "”.";

    if (b.location) {
      const [lat, lon] = b.location;
      byId("location").append(
        sourceLink(
          "Map the registry location",
          "https://www.openstreetmap.org/?mlat=" +
            lat +
            "&mlon=" +
            lon +
            "#map=15/" +
            lat +
            "/" +
            lon,
        ),
        " · Provincial ID " +
          b.registryId +
          " · " +
          lat.toFixed(4) +
          ", " +
          lon.toFixed(4),
      );
    } else
      byId("location").textContent =
        "No unique coordinate match in the provincial registry.";
    const rows = b.visits.filter((r) => level === "all" || r.level === level);
    const comparableRows = comparable(rows, level),
      a = comparableRows[0],
      z = comparableRows.at(-1);
    if (level === "all")
      byId("finding").textContent =
        "Choose an inspection type to compare ratings on its own scale.";
    else if (level === "2v")
      byId("finding").textContent =
        "Verification entries refer to an earlier Level 2 inspection. Its rating can be read in the Level 2 history.";
    else if (a && z && a !== z)
      byId("finding").textContent =
        "Finalised Level " +
        level +
        " · " +
        a.date +
        " was " +
        rating(level, a.rating) +
        ". On " +
        z.date +
        " the recorded rating was " +
        rating(level, z.rating) +
        ".";
    else
      byId("finding").textContent = a
        ? "One distinct date has a finalised numerical rating for this inspection type."
        : "This selection has no finalised numerical rating in the included records.";
    table(
      "visits",
      [
        "Inspection date",
        "Type",
        "Recorded rating",
        "Record status",
        "Released evidence",
      ],
      rows.map((r) => {
        const sources = element("span");
        for (const [i, e] of r.evidence.entries()) {
          if (i) sources.append(" · ");
          sources.append(
            sourceLink(
              e.release + " PDF p. " + e.page,
              data.sources[e.release] + "#page=" + e.page,
            ),
          );
        }
        const state =
          (r.finalised ? "Finalised" : "Unfinished") +
          (r.evidence.some((e) => e.inError) ? " · flagged in error" : "");
        return [
          r.date,
          "Level " + r.level,
          rating(r.level, r.rating),
          state,
          sources,
        ];
      }),
    );
    csv = [
      [
        "structure",
        "name",
        "date",
        "level",
        "rating",
        "finalised",
        "release",
        "created_in_error",
        "source_page",
      ],
    ];
    for (const row of rows)
      for (const e of row.evidence)
        csv.push([
          b.id,
          b.name,
          row.date,
          row.level,
          row.rating,
          row.finalised,
          e.release,
          e.inError,
          data.sources[e.release] + "#page=" + e.page,
        ]);
    byId("csv").disabled = rows.length === 0;
  }
  function filter(preferred) {
    const found = scopeBridges(
      catalog,
      byId("search").value,
      byId("scope").value,
    );
    choices(
      "bridge",
      found.map((b) => [b.id, label(b)]),
    );
    if (found.some((b) => b.id === preferred)) byId("bridge").value = preferred;
    byId("matchcount").textContent =
      number(found.length) + " matching · Search covers " + number(data.bridges.length) + " inspected structures and two harbour profiles.";
    if (byId("scope").value !== "all") {
      byId("matchcount").append(" ", sourceLink("Search all records", "?q=" + encodeURIComponent(byId("search").value)));
    }
    render();
  }
  byId("search").oninput = () => filter();
  byId("scope").onchange = () => filter();
  byId("bridge").onchange = render;
  byId("level").onchange = render;
  byId("csv").onclick = () => downloadCsv("bridge-inspections.csv", csv);
  for (const link of document.querySelectorAll(".actions a[href^='?id=']")) {
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const id = new URL(link.href).searchParams.get("id");
      byId("scope").value = "all";
      byId("level").value = "1";
      byId("search").value = named.get(id).history ? named.get(id).name.split(" ").at(-2) : "";
      filter(id);
      byId("structure").focus({ preventScroll: true });
      byId("related").scrollIntoView({ block: "start" });
    };
  }
  const params = new URLSearchParams(location.search);
  if (["1", "2", "2v", "all"].includes(params.get("level"))) byId("level").value = params.get("level");
  const id = params.get("id");
  byId("search").value = params.get("q") || (named.get(id)?.history ? id : "");
  filter(id || "ANN002");
} catch {
  failed();
}
