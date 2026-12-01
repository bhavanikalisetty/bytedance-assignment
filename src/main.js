import "./style.css";
import "./art-direction.css";
import "./creator.css";
import "./site-nav.css";
import { projectUrl } from "./site-nav.js";
import { projectRecord, releaseSummary } from "./production-record.js";
import {
  creatorPage,
  isBlankProject,
  readDraft,
  storeDraft,
} from "./creator.js";
import { brand, filmPoster, posterAlt } from "./release.js";
import { loadCore } from "./load-core.js";
import {
  emptyFilm,
  shotPrompt,
  stillPrompt,
  validateFilm,
  validateCut,
  readEditableFilm,
  videoModel,
  shotFields,
} from "./film.js";
import {
  get,
  put,
  allKeys,
  uid,
  assetBlob,
  saveBlob,
  src,
  smallImage,
  moodboardAccept,
  draftReferences,
  attachReferences,
  removeDraftReference,
  saveNewBrief,
  planningImage,
  musicHitNear,
  saveFile,
  frameAt,
  videoInfo,
  sha,
} from "./media.js";
const root = document.querySelector("#app"),
  dialog = document.querySelector("#modal");
let onHome = true;
let p,
  tab = "Workbench",
  pick = "s01",
  busy = "",
  toastTimer,
  activeRun = false,
  renderPass = 0;
dialog.addEventListener("close",()=>dialog.querySelectorAll("video").forEach(v=>v.pause()));
const creds = { ARK: "", OPENAI: "", ELEVEN: "" };
const titles = ["Workbench", "Mood board", "Shot list", "Sound", "Notebook"];
const icons = ["▦", "▧", "▤", "♩", "≡"];
const safe = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const attr = safe;
const btn = (action, text, cls = "", id = "") =>
  `<button type="button" data-action="${action}" data-id="${attr(id)}" class="${cls}">${safe(text)}</button>`;
const field = (id, label, value = "", type = "text") =>
  `<label class="field">${safe(label)}${type === "area" ? `<textarea id="${id}">${safe(value)}</textarea>` : `<input id="${id}" type="${type}" value="${attr(value)}" autocomplete="off">`}</label>`;
const val = (id) => document.getElementById(id)?.value || "";
const getShot = () =>
  p.film.shots.find((s) => s.id === pick) || p.film.shots[0];
const sel = (id) => p.takes.find((t) => t.id === p.selected[id]);
const goodURL = (x) => {
  try {
    return new URL(x).protocol === "https:";
  } catch {
    return false;
  }
};
const dlName = () =>
  p.film.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "film";
function message(s) {
  clearTimeout(toastTimer);
  document.querySelector("#toast").textContent = s;
  toastTimer = setTimeout(
    () => (document.querySelector("#toast").textContent = ""),
    7000,
  );
}
function modal(title, html) {
  document.querySelector("#dialog-body").innerHTML =
    "<h2>" + safe(title) + "</h2>" + html;
  if (!dialog.open) dialog.showModal();
}
function setBusy(s) {
  busy = s;
  const el = document.querySelector("#workstatus");
  if (el) el.textContent = s;
}
function event(kind, detail, extra = {}) {
  p.events.push({ time: new Date().toISOString(), kind, detail, ...extra });
}
const save = async () => {
  p.updated = new Date().toISOString();
  await put("projects", p.id, p);
  await put("prefs", "active", p.id);
  if (p.huntEdition) await put("prefs", "huntBoardProject", p.id);
};
function project(film) {
  return {
    id: uid(),
    created: new Date().toISOString(),
    film,
    assets: [],
    tracks: [],
    takes: [],
    events: [],
    selected: {},
    notes: [],
    shotFrames: {},
    timers: [],
    pilot: null,
    summary: "",
    nativeAudio: false,
  };
}
async function loadReleaseFilm() {
  const response = await fetch("/pier-nine/shot-list.json");
  if (!response.ok) throw Error("The AI Hunter shot list could not be loaded.");
  return validateFilm(await response.json());
}
async function refreshReleaseCopy(savedProject) {
  if (!savedProject.pierNineEdition || savedProject.releaseRevision) return;
  // Only replace a film brief that still exactly matches the original published template.
  const original = "e1a79ab1d30ebbd52e73129509e80dd35b85c07e884104c610d0ca508505b28c";
  if (await sha(new Blob([JSON.stringify(savedProject.film)])) === original) {
    try {
      savedProject.film = await loadReleaseFilm();
    } catch {
      return;
    }
  }
  savedProject.releaseRevision = 2;
  await put("projects", savedProject.id, savedProject);
}
async function openPierNine() {
  const savedId = await get("prefs", "pierNineProject");
  const existing = savedId && await get("projects", savedId);
  if (existing) return existing;
  const film = await loadReleaseFilm();
  const draft = project(film);
  draft.releaseRevision = 2;
  const files = [...new Set(film.shots.flatMap((shot) => shot.refs))];
  const captions = {
    bo: "Bo at the wheel", kit: "Kit with the core", tala: "Tala at the window",
    quay: "The upper market walkway", marshal: "The marshal",
    exchange: "Tala receives the saber", rollover: "The overturned sedan",
    bag: "The orange zipper", "direct-grip": "The amber core",
    "kit-passenger": "Kit in the passenger seat", "pilot-catch": "The pilot catches the satchel",
  };
  for (const name of files) {
    const image = await fetch("/pier-nine/" + encodeURIComponent(name) + ".webp");
    if (!image.ok) throw Error("A selected frame could not be loaded. Reopen the shot list to retry.");
    const blob = await image.blob();
    draft.assets.push({
      id: name, name: captions[name] || name, note: "Frame from a reviewed Seedance take.",
      kind: "image", provider: "Seedance", source: "Selected take", usable: true,
      blob: await saveBlob(blob), sha256: await sha(blob),
    });
  }
  draft.pierNineEdition = true;
  draft.nativeAudio = false;
  await put("projects", draft.id, draft);
  await put("prefs", "pierNineProject", draft.id);
  return draft;
}
async function demo() {
  const r = await fetch("/ai-hunter.json");
  if (!r.ok) throw Error("Example project is unavailable.");
  const q = project(validateFilm(await r.json()));
  q.huntEdition = true;
  return q;
}
function tabs(to) {
  onHome = false;
  tab = to;
  history.replaceState(null, "", "/create?project=" + encodeURIComponent(p.id));
  render();
  scrollTo({ top: 0, behavior: "instant" });
}
function coverImage(a, cls = "", alt = "") {
  return a
    ? `<img class="${cls}" data-asset="${attr(a.id)}" alt="${attr(alt || a.name)}">`
    : "";
}
const usableRef = (a) =>
  a.kind !== "video" && !!a.usable &&
  (!p.huntEdition || ["Seedream", "Seedance"].includes(a.provider));
const refList = (s) =>
  s?.refs
    ?.map((id) => p.assets.find((a) => a.id === id && usableRef(a)))
    .filter(Boolean) || [];
function cover() {
  return p.assets.filter((a) => a.kind === "image").slice(0, 3);
}
function shotTimes(id) {
  let n = 0;
  for (const s of p.film.shots) {
    if (s.id === id) return n;
    n += s.seconds;
  }
  return n;
}
function hero() {
  const f = p.film,
    images = cover();
  const visual = p.huntEdition
    ? filmPoster
      ? `<div class="project-cover"><img src="${filmPoster}" alt="${safe(posterAlt)}"></div>`
      : '<div class="core-stage"><core-view></core-view><div class="core-legend"><span>Quest drum · Material study</span><span>Drag to turn</span></div></div>'
    : images.length
      ? '<div class="cover">' +
        images.map((a) => coverImage(a)).join("") +
        "</div>"
      : "";
  return `<section class="hero ${visual ? "" : "no-cover"}"><div class="hero-copy"><div class="eyebrow">${safe(f.ratio)} &nbsp; / &nbsp; ${f.duration} SEC &nbsp; / &nbsp; ${f.shots.length} SHOTS</div><h1>${safe(f.title)}</h1><div class="mission">${safe(f.mission)}</div><p>${safe(p.huntEdition ? "Iri rides. Moss catches. Fen takes the wheel. You control whoever holds the core as three hunters fight the machine that remembers every run." : f.brief)}</p><div class="controls">${p.huntEdition ? btn("shot", "Open pilot shot", "lime", f.preferredPilot || "s04") + '<a href="/moodboard" class="btn text-button">View moodboard</a>' : f.shots.length ? btn("brief", "Edit film brief", "lime") : btn("plan", "Plan shot list", "lime") + btn("addshot", "Add a shot manually", "text-button")}</div></div>${visual}</section>`;
}
function heading(title, sub = "", actions = "", h = "h1") {
  return `<div class="headrow"><div><${h}>${safe(title)}</${h}>${sub ? '<p class="muted">' + safe(sub) + "</p>" : ""}</div><div class="controls">${actions}</div></div>`;
}
function onWork() {
  const f = p.film;
  return (
    hero() +
    (p.pierNineEdition ? releaseLinks() : "") +
    heading(
      "Production board",
      "",
      f.shots.length
        ? btn("plan", "Plan from brief", "small") +
            btn("tab", "View all shots", "small", "Shot list")
        : "",
      "h2",
    ) +
    (f.shots.length
      ? '<div class="cutlist">' +
        f.shots
          .map(
            (sh) =>
              `<button class="cutrow" data-action="shot" data-id="${attr(sh.id)}"><span class="cut-id">${safe(sh.id.toUpperCase())}</span><span class="cut-time">${shotTimes(sh.id)}–${shotTimes(sh.id) + sh.seconds}s</span><b>${safe(sh.name)}</b><small>${sel(sh.id) ? "Take selected" : sh.id === f.preferredPilot ? "Pilot study" : "Shot direction"} ›</small></button>`,
          )
          .join("") +
        "</div>"
      : '<div class="slot">Your shot list will appear here as you plan the sequence.</div>')
  );
}
function board() {
  const f = p.film;
  return (
    `<div class="printonly">${safe(f.title)} · ${safe(f.mission)}</div>` +
    heading(
      "Mood board",
      f.mission,
      btn("image", "Attach images or videos", "primary") + btn("footage", "Add recorded clips") +
        btn("copy", "Draft treatment") +
        btn("print", "Print / PDF") +
        ((p.huntEdition || p.pierNineEdition)
          ? '<a class="btn" href="/moodboard">View director’s board</a>' +
            ([...p.assets, ...p.takes].some((a) => a.boardPin)
              ? btn("boardrelease", "Export board selections", "small")
              : "")
          : ""),
    ) +
    `<div class="boardimgs">${p.assets.map((a) => `<figure>${a.kind === "video" ? `<video controls playsinline preload="metadata" data-asset="${attr(a.id)}" aria-label="${attr(a.name)}"></video>` : coverImage(a)}<figcaption><b>${safe(a.name)}</b> · ${a.purpose === "footage" ? "Recorded footage" : a.usable ? "Production reference" : "Inspiration"}<br>${safe(a.note)} <button class="quiet small noprint" data-action="asset-edit" data-id="${attr(a.id)}">Edit</button> ${pinButton(a)}</figcaption></figure>`).join("")}</div>
  <div class="palette">${(f.palette || [])
    .filter((c) => /^#[0-9a-f]{6}$/i.test(c.hex))
    .map(
      (c) =>
        `<div class="swatch" style="background:${c.hex}"><span>${safe(c.name)}</span></div>`,
    )
    .join("")}</div>
  <div class="grid two"><article class="card notes"><h3>Treatment</h3><p>${safe(f.treatment || f.brief || "Add the story in Edit brief.")}</p><h3>Look</h3><p>${safe(f.look)}</p><h3>Sound</h3><p>${safe(f.sound)}</p>${btn("brief", "Edit brief", "small noprint")}</article><article class="card notes"><h3>Cast & continuity</h3><p>${safe(f.continuity)}</p>${(f.cast || []).map((c) => "<p><b>" + safe(c.name) + "</b> · " + safe(c.detail) + "</p>").join("")}<h3>References</h3>${(f.references || []).map((r) => "<p>" + (goodURL(r.thumbnail) ? '<img class="check-thumb" loading="lazy" referrerpolicy="no-referrer" src="' + attr(r.thumbnail) + '" alt="Visual reference">' : "") + safe(r.note) + " " + (goodURL(r.url) ? '<a target="_blank" rel="noreferrer" href="' + attr(r.url) + '">' + safe(r.title) + "</a>" : safe(r.title)) + "</p>").join("")}</article></div>`
  );
}
function continuityCheck(shot) {
  const hound =
    p.huntEdition &&
    /hound|quadruped/i.test(
      [shot.action, shot.check, shot.anchor, shot.exit].join(" "),
    );
  return hound
    ? "Track all four hound legs through contact and occlusion. Check that the same leg reappears and that the stance, core and riders stay consistent across the cut."
    : "Follow each character, prop and contact point from the opening frame to the last. Check the direction of movement against the next shot.";
}
function shotList() {
  const f = p.film,
    s = getShot();
  if (!s)
    return heading(
      "Shot list",
      "Plan a sequence from your brief or add the first shot.",
      btn("addshot", "Add shot", "primary") + btn("plan", "Plan from brief"),
    );
  const ts = p.takes.filter((t) => t.shot === s.id);
  const originalSequence = p.pierNineEdition && /^s(0[1-9]|10)$/.test(s.id)
    ? `<a class="archive-link" href="${projectUrl}#sequence-${Number(s.id.slice(1))}">See the finished sequence and original prompt</a>` : "";
  return (
    heading(
      "Shot list",
      f.title,
      btn("addshot", "Add shot", "small") +
        btn("prompts", "Download prompts", "small") +
        btn("batch", "Generate remaining", "primary") +
        btn("export", "Export MP4"),
    ) +
    `
  ${p.pierNineEdition ? releaseLinks() : ""}
  <div class="editor"><nav class="shotnav">${f.shots.map((sh) => btn("shot", sh.id.toUpperCase() + "   " + sh.name, sh.id === s.id ? "on" : "", sh.id)).join("")}</nav><article class="card">
  <div class="linebar"><span class="tag">${s.id}</span><span class="time">${shotTimes(s.id)}–${shotTimes(s.id) + s.seconds}s</span>${p.pilot === s.id ? '<span class="tag">Pilot approved</span>' : ""}</div>
  ${heading(s.name, "", btn("editshot", "Edit directions", "small"), "h2")}<p>${safe(s.action)}</p><p class="desc"><strong>Camera</strong> · ${safe(s.camera)}</p>
  <p class="desc"><strong>Sound</strong> · ${safe(s.sound)}</p><details><summary>Model prompt and references</summary><pre>${safe(shotPrompt(f, s, refList(s)))}</pre><div class="controls">${btn("editshot", "Assign references", "small")}${btn("still", "Generate Seedream key", "small")}</div></details>
  <div class="box"><b>Continuity check</b><p>${safe(s.check)} ${safe(continuityCheck(s))}</p><b>If the take misses</b><p>${safe(s.repair)}</p></div>
  ${originalSequence}<div class="headrow"><h2>${p.pierNineEdition ? "Takes in this copy" : "Takes"}</h2><div class="controls">${p.assets.some(a=>a.purpose==="footage") ? btn("use-footage","Use recorded clip","small") : ""}${ts.filter(t=>t.blob).length>1 ? btn("compare","Compare takes","small") : ""}${btn("importtake", "Import take", "small")}${btn("generate", "Generate take", "primary")}</div></div>
  ${
    ts.length
      ? ts
          .slice()
          .reverse()
          .map(
            (t) =>
              `<div class="card"><div class="row"><b>${safe(t.label)}</b><span class="tag">${safe(t.status)}</span></div>${t.blob ? `<video class="take-video" controls preload="metadata" data-take="${t.id}"></video><div class="controls">${btn("select", p.selected[s.id] === t.id ? "Selected" : "Select take", "small", t.id)}${btn("capture", "Use frame as reference", "small", t.id)}${btn("vision", "Review frames", "small", t.id)}${btn("trim", "Set in point", "small", t.id)}${pinButton(t)}</div>` : t.providerId ? btn("poll", "Check / save result", "small", t.id) : ""} ${t.problem ? "<p>" + safe(t.problem) + "</p>" : ""}${t.review ? "<p>" + safe(t.review) + "</p>" : ""}${t.humanDecision ? "<p><b>Editor review · " + safe(t.humanDecision) + "</b> " + safe(t.reviewReason) + "</p>" : ""}${btn("feedback", "Review take", "quiet small", t.id)}</div>`,
          )
          .join("")
      : (p.pierNineEdition ? '<div class="slot">Generate or import a take to edit this sequence in your copy.</div>' : '<div class="slot">Generate the pilot or import an existing clip.</div>')
  }
  ${sel(s.id) ? btn("pilot", "Approve pilot for batch", "small") : ""}</article></div>`
  );
}
function sound() {
  const cues = p.film.shots
    .map(
      (sh) =>
        `<li class="cue-row"><span class="cue-time">${shotTimes(sh.id)}s</span><div><b>${safe(sh.name)}</b><p>${safe(sh.sound)}</p></div></li>`,
    )
    .join("");
  return (
    heading(
      "Sound",
      p.film.sound,
      btn("track", "Import audio", "primary") +
        btn("voice", "Generate voice") +
        btn("foley", "Generate effect"),
    ) +
    `<div class="grid two">${p.tracks.map((t) => `<article class="card"><span class="time">${safe(t.kind)} · ${t.offset || 0} s</span><h3>${safe(t.name)}</h3><audio controls data-track="${attr(t.id)}"></audio><div class="controls">${btn("trackedit", "Timing & level", "small", t.id)}${t.kind==="music" && p.film.shots.length ? btn("sync-music","Align a music hit","small",t.id) : ""}${btn("toggletrack", t.enabled === false ? "Enable" : "Mute", "small", t.id)}</div></article>`).join("")}</div><div class="box" style="margin-top:16px">Import a score from <a href="https://suno.com/create" target="_blank" rel="noreferrer">Suno</a> or add your own audio. Music can dip under voices and take audio. Place effects at the times in the cue sheet.</div><section class="cue-sheet" id="cue-sheet"><h2>Cue sheet</h2><ol>${cues}</ol></section>`
  );
}
function releaseLinks() {
  return `<div class="release-links"><a href="${projectUrl}">View finished project</a><a href="/moodboard">Moodboard</a><a href="/making-of">Making of</a></div>`;
}
function notebook() {
  const gens = p.events.filter((e) => e.kind === "Generation accepted");
  return (
    heading(
      "Production notebook",
      p.film.title,
      btn("note", "Add decision", "primary") +
        btn(
          "timer",
          p.timers.at(-1)?.end == null && p.timers.length
            ? "Stop work timer"
            : "Start work timer",
        ) +
        btn("print", "Print / PDF") +
        btn("downloadlog", "Export log"),
    ) +
    (p.pierNineEdition ? `<section class="release-note"><h2>The finished trailer</h2><p>${safe(releaseSummary)}</p><p>${projectRecord.heistSubmitted} accepted Seedance requests · ${projectRecord.heistReturned} returned takes · ${projectRecord.activeCut} active work on the heist.</p>${releaseLinks()}</section><h2>Work in this copy</h2>` : "") +
    `<div class="grid two"><div class="card"><span class="time">Accepted generations</span><h2>${gens.length}</h2><p>${
      Object.entries(
        gens.reduce(
          (n, e) => (
            (n[e.provider || "Other"] = (n[e.provider || "Other"] || 0) + 1),
            n
          ),
          {},
        ),
      )
        .map(([k, v]) => safe(k) + " " + v)
        .join(" · ") || "No accepted provider calls recorded."
    }</p></div><div class="card"><span class="time">Recorded work time</span><h2>${Math.round(p.timers.reduce((n, i) => n + (new Date(i.end || Date.now()) - new Date(i.start)), 0) / 60000)} min</h2><p>${p.timers.at(-1)?.end == null && p.timers.length ? "Timer running" : "From recorded work sessions"}</p></div></div>
 ${heading("Making-of", "", btn("making", "Build note", "small") + btn("polish", "Draft narration", "small") + btn("makingdl", "Download note", "small"), "h2")}<div class="card notes"><div style="white-space:pre-wrap">${safe(p.summary || (p.pierNineEdition ? releaseSummary : "") || "Build the note from the shot list, accepted generations, review decisions and recorded work time.")}</div></div>
 ${heading("Review decisions", "", "", "h2")}${p.notes.map((n) => '<div class="card"><b>' + safe(n.shot || "Edit") + "</b><p>" + safe(n.text) + "</p></div>").join("")}${p.events
   .slice()
   .reverse()
   .map(
     (e) =>
       `<div class="log"><span class="time">${safe(new Date(e.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))}</span><div><b>${safe(e.kind)}</b><p class="desc">${safe(e.detail)}</p>${e.prompt ? "<details><summary>Request snapshot</summary><pre>" + safe(JSON.stringify({ prompt: e.prompt, model: e.model, controls: e.controls, referenceIds: e.refs }, null, 2)) + "</pre></details>" : ""}</div></div>`,
   )
   .join("")}`
  );
}
let releaseEditor;
async function acquireEditor() {
  if (!navigator.locks || releaseEditor) return;
  await new Promise((resolve, reject) => {
    navigator.locks
      .request("takecraft-editor-v1", { ifAvailable: true }, (lock) => {
        if (!lock) {
          reject(
            Error(
              "The editor is open in another tab. Return to its creator page or close it to edit here.",
            ),
          );
          return;
        }
        return new Promise((done) => {
          releaseEditor = () => {
            releaseEditor = null;
            done();
          };
          resolve();
        });
      })
      .catch(reject);
  });
}
async function savedProjects() {
  const keys = await allKeys("projects");
  return (await Promise.all(keys.map((id) => get("projects", id))))
    .filter(Boolean)
    .sort((a, b) =>
      (b.updated || b.created || "").localeCompare(
        a.updated || a.created || "",
      ),
    );
}
let briefReferences = [];
function showBriefReferences() {
  for (const [id,footage] of [["brief-references",false],["brief-footage",true]]) {
    const list = document.getElementById(id);
    if (list) list.innerHTML = briefReferences.filter(a => (a.purpose === "footage") === footage).map(a =>
      `<li><span>${safe(a.name)}</span><button type="button" class="quiet small" data-action="draft-remove" data-id="${attr(a.id)}" aria-label="Remove ${attr(a.name)}">Remove</button></li>`
    ).join("");
  }
}
async function home() {
  releaseEditor?.();
  onHome = true;
  const focusAttachments = location.hash === "#moodboard-files";
  history.replaceState(null, "", focusAttachments ? "/create#moodboard-files" : "/create");
  const [projects, references] = await Promise.all([savedProjects(),draftReferences()]);
  briefReferences = references;
  const draft = readDraft();
  if (isBlankProject(p)) {
    draft.ratio ??= p.film.ratio;
    draft.duration ??= p.film.duration;
  }
  root.innerHTML = creatorPage(projects, draft, safe);
  showBriefReferences();
  const form = document.getElementById("create-film");
  form.addEventListener("input", () => storeDraft(form));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (handling) return;
    handling = true;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const data = new FormData(form);
      const idea = String(data.get("brief")).trim();
      if (!idea) {
        document.getElementById("idea").focus();
        throw Error("Write a film brief first.");
      }
      await acquireEditor();
      const next = isBlankProject(p) ? structuredClone(p) : project(emptyFilm());
      Object.assign(next.film, {
        title: String(data.get("title")).trim() || "Untitled film",
        brief: idea,
        look: String(data.get("inspiration") || "").trim(),
        duration: Number(data.get("duration")),
        ratio: data.get("ratio"),
      });
      next.events.push({time:new Date().toISOString(),kind:"Brief created",detail:next.film.title});
      await saveNewBrief(next, briefReferences);
      p = next;
      briefReferences = [];
      storeDraft(null);
      tabs("Workbench");
    } catch (err) {
      message(err.message);
    } finally {
      submit.disabled = false;
      handling = false;
    }
  });
  if (focusAttachments) document.getElementById("moodboard-files").scrollIntoView({block:"center"});
  else scrollTo(0, 0);
}
async function render() {
  if (onHome) return home();
  if (!p) return;
  const token = ++renderPass;
  if (p.pierNineEdition && !p.releaseRevision) {
    await refreshReleaseCopy(p);
    if (token !== renderPass || onHome) return;
  }
  root.innerHTML = `<aside class="side"><a class="studio-home" href="/create" data-action="home" aria-label="${brand} home">${brand}</a><div class="account">Film workspace</div><nav>${titles.map((t, i) => `<button class="${tab === t ? "active" : ""}" data-action="tab" data-id="${t}"><span class="ico" aria-hidden="true">${icons[i]}</span>${t}</button>`).join("")}</nav><div class="bottom"><a href="/create" data-action="home">Workflow builder</a><a href="/project/ai-hunter">AI Hunter project</a><small>Saved on this device</small></div></aside><div class="workspace"><header class="top"><div class="crumb">Studio &nbsp;/&nbsp; <b>${safe(tab)}</b></div><div class="controls">${btn("newproj", "Create film", "small")}${btn("brief", "Brief", "small")}${btn("projects", "Projects", "small")}${btn("connections", "Connections", "small")}</div></header><main class="shell"><div id="workstatus" role="status">${safe(busy)}</div>${[onWork, board, shotList, sound, notebook][titles.indexOf(tab)]()}</main></div>`;
  loadCore();
  await Promise.allSettled(
    [...root.querySelectorAll("[data-asset],[data-take],[data-track]")].map(
      async (el) => {
        const a = el.dataset.asset
          ? p.assets.find((x) => x.id === el.dataset.asset)
          : el.dataset.track
            ? p.tracks.find((x) => x.id === el.dataset.track)
            : p.takes.find((x) => x.id === el.dataset.take);
        const url = await src(a);
        if (renderPass === token) el.src = url;
      },
    ),
  );
}
function settings() {
  modal(
    "Connections",
    `<p>Keys stay in this tab’s memory and go to the studio server only for the provider you choose. Add the keys you want to use.</p>${field("ark", "BytePlus ModelArk key", creds.ARK, "password")}${field("openai", "OpenAI API key", creds.OPENAI, "password")}${field("eleven", "ElevenLabs API key", creds.ELEVEN, "password")}${btn("keys-save", "Use connections", "primary")}`,
  );
}
async function api(op, provider, data = {}) {
  if (!creds[provider]) {
    settings();
    throw Error("Add a connection, then repeat the action.");
  }
  const request = JSON.stringify({ op, ...data });
  if (new Blob([request]).size > 4000000)
    throw Error(
      "The reference set exceeds 4 MB. Use fewer images for this shot.",
    );
  const res = await fetch("/api/studio", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-provider-key": creds[provider] || "",
    },
    body: request,
  });
  const x = await res.json().catch(() => ({
    error: "Studio server unavailable (HTTP " + res.status + ").",
  }));
  if (!res.ok || x.error) throw Error(x.error || "Request failed");
  return x;
}
const picker = (accept, multiple = false) =>
  new Promise((ok) => {
    const e = document.createElement("input");
    e.type = "file";
    e.accept = accept;
    e.multiple = multiple;
    e.onchange = () => ok([...e.files]);
    e.oncancel = () => ok([]);
    e.click();
  });
function brief() {
  const f = p.film;
  modal(
    "Film brief",
    field("ft", "Film title", f.title) +
      field("fm", "Mission or subtitle", f.mission) +
      field("fb", "What happens in the film?", f.brief, "area") +
      `<div class="grid two">${field("fd", "Runtime in seconds", f.duration, "number")}<label class="field">Aspect ratio<select id="fr">${["9:16", "16:9", "1:1", "3:4", "4:3"].map((r) => "<option " + (f.ratio === r ? "selected" : "") + ">" + r + "</option>").join("")}</select></label></div>` +
      field("fl", "Look for the image and video models", f.look, "area") +
      field("fc", "Continuity rules for all shots", f.continuity, "area") +
      field("fs", "Score and sound", f.sound, "area") +
      field("ftx", "Treatment for people", f.treatment, "area") +
      field(
        "fws",
        "Writing preferences for the treatment and notebook",
        f.writingStyle,
        "area",
      ) +
      btn("brief-save", "Save brief", "primary"),
  );
}
function shotForm(s, isNew = false) {
  const names = {
    name: "Shot name",
    anchor: "Opening frame",
    action: "Action and order of movement",
    camera: "Camera position and movement",
    exit: "End pose / next cut",
    sound: "Sound cue",
    check: "What must be visible?",
    repair: "Repair direction if the take misses",
  };
  modal(
    isNew ? "Add a shot" : "Shot directions",
    shotFields
      .map((k) =>
        field("sh-" + k, names[k], s[k] || "", k === "name" ? "text" : "area"),
      )
      .join("") +
      field("sh-time", "Cut length in seconds", s.seconds || 4, "number") +
      ('<label class="field">Carry a frame from an earlier take<select id="dependency"><option value="">Independent shot</option>' +
        p.film.shots
          .filter((sh) => sh.id < s.id)
          .map(
            (sh) =>
              '<option value="' +
              sh.id +
              '" ' +
              (s.dependsOn === sh.id ? "selected" : "") +
              ">" +
              safe(sh.id + " · " + sh.name) +
              "</option>",
          )
          .join("") +
        "</select></label>") +
      "<h3>Production references</h3>" +
      p.assets
        .filter(usableRef)
        .map(
          (a) =>
            `<label class="check"><input type="checkbox" name="sref" value="${attr(a.id)}" ${s.refs?.includes(a.id) ? "checked" : ""}>${safe(a.name)}</label>`,
        )
        .join("") +
      btn(isNew ? "shot-add-save" : "shot-save", "Save shot", "primary", s.id),
  );
}
async function remoteMedia(url) {
  if (!goodURL(url)) throw Error("Provider did not return a valid media URL.");
  const r = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!r.ok) throw Error("Media download failed (HTTP " + r.status + ").");
  return r.blob();
}
async function refData(s) {
  const refs = refList(s).slice(0, 5);
  return {
    refs,
    images: await Promise.all(
      refs.map(async (a) => smallImage(await assetBlob(a))),
    ),
  };
}
async function poll(t) {
  const x = await api("status", "ARK", { id: t.providerId });
  t.status = x.status || "unknown";
  if (x.status === "succeeded" && !t.blob) {
    try {
      const file = await remoteMedia(x.url);
      if (!file.size) throw Error("Empty response");
      t.blob = await saveBlob(file);
      t.sha256 = await sha(file);
      t.status = "saved";
      delete t.remote;
      t.problem = "";
      event("Take saved", t.shot + " · " + t.label, {
        shot: t.shot,
        take: t.id,
        sha256: t.sha256,
      });
    } catch {
      t.status = "download needed";
      t.problem =
        "The provider finished the take. Use Download from provider, then attach that file to this take.";
      if (x.url) temporaryLinks.set(t.id, x.url);
    }
  } else if (
    ["failed", "expired", "cancelled", "canceled"].includes(t.status)
  ) {
    t.problem = x.reason || "The provider could not finish this take.";
  }
  await save();
  return t;
}
const temporaryLinks = new Map();
async function submit(s, mode = "refs") {
  const { refs, images } =
    mode === "text" ? { refs: [], images: [] } : await refData(s);
  if (mode === "refs" && s.dependsOn) {
    const parent = sel(s.dependsOn);
    if (!parent?.blob)
      throw Error("Select a take for " + s.dependsOn + " before " + s.id + ".");
    if (p.huntEdition && !parent.providerId && parent.provider !== "Seedance")
      throw Error("Select a Seedance take for continuity in AI Hunter.");
    const old = p.assets.find(
      (a) => a.parentTake === parent.id && a.parentIn === (parent.inPoint || 0),
    );
    let a = old;
    if (!a) {
      const prev = p.film.shots.find((q) => q.id === s.dependsOn);
      const v = await videoInfo(await src(parent));
      const b = await frameAt(v, (parent.inPoint || 0) + prev.seconds - 0.1);
      a = {
        id: uid(),
        name: "Continuity from " + prev.id,
        note: "End of the selected cut. Preserve identity and prop geometry.",
        source: "Selected take",
        provider:
          parent.providerId || parent.provider === "Seedance" ? "Seedance" : "",
        kind: "image",
        usable: true,
        parentTake: parent.id,
        parentIn: parent.inPoint || 0,
        blob: await saveBlob(b),
        sha256: await sha(b),
      };
      p.assets.push(a);
      await save();
    }
    if (refs.length === 5) {
      refs.pop();
      images.pop();
    }
    refs.push(a);
    images.push(await smallImage(await assetBlob(a)));
  }
  if (mode === "first" && refs.length !== 1)
    throw Error("Assign one exact opening frame for first-frame mode.");
  const text = shotPrompt(p.film, s, refs),
    controls = {
      ratio: mode === "first" ? "adaptive" : p.film.ratio,
      cutSeconds: s.seconds,
      requestSeconds: Math.max(4, s.seconds),
      resolution: "1080p",
      mode,
      nativeAudio: p.nativeAudio,
    };
  const x = await api("create", "ARK", {
    prompt: text,
    ratio: p.film.ratio,
    seconds: s.seconds,
    images,
    first: mode === "first",
    audio: p.nativeAudio,
  });
  const t = {
    id: uid(),
    providerId: x.id,
    shot: s.id,
    label: "Take " + (1 + p.takes.filter((t) => t.shot === s.id).length),
    status: "queued",
    inPoint: 0,
    prompt: text,
    controls,
    created: new Date().toISOString(),
  };
  p.takes.push(t);
  event("Generation accepted", s.id + " · " + t.label, {
    provider: "Seedance",
    model: x.model,
    shot: s.id,
    take: t.id,
    providerId: x.id,
    prompt: text,
    controls,
    refs: refs.map((a) => ({
      id: a.id,
      name: a.name,
      note: a.note,
      sha256: a.sha256 || "",
    })),
  });
  await save();
  return t;
}
const pending = (t) =>
  [
    "queued",
    "running",
    "pending",
    "processing",
    "succeeded",
    "download needed",
  ].includes(t.status) && !!t.providerId;
async function waitTake(t) {
  for (let i = 0; i < 120; i++) {
    if (!activeRun && i > 0) return t;
    await new Promise((r) => setTimeout(r, i ? 5000 : 1200));
    await poll(t);
    setBusy(t.shot + " · " + t.status);
    if (!pending(t) || t.status === "download needed") return t;
  }
  return t;
}
async function generateStill() {
  const s = getShot(),
    { refs, images } = await refData(s);
  const prompt = stillPrompt(p.film, s, refs);
  const x = await api("still", "ARK", { prompt, images, ratio: p.film.ratio });
  event("Generation accepted", s.id + " color key", {
    shot: s.id,
    provider: "Seedream",
    model: x.model,
    prompt,
    refs: refs.map((r) => r.id),
  });
  await save();
  try {
    const b = await remoteMedia(x.url);
    const id = uid();
    p.assets.push({
      id,
      blob: await saveBlob(b),
      kind: "image",
      usable: false,
      shot: s.id,
      provider: "Seedream",
      name: s.name + " · key",
      note: s.anchor,
      source: "Seedream",
      sha256: await sha(b),
    });
    await save();
    message("Color key saved to Mood board. Assign it in Edit directions.");
  } catch {
    modal(
      "Save color key",
      '<p>The provider finished the image. Download and add it to the mood board.</p><a class="btn" rel="noreferrer" target="_blank" href="' +
        attr(x.url) +
        '">Open generated image</a>',
    );
  }
}
async function makeTrack(blob, name, kind = "overlay", offset = 0) {
  p.tracks.push({
    id: uid(),
    blob: await saveBlob(blob),
    name,
    kind,
    offset,
    gain: kind === "music" ? .45 : 1,
    duck: kind === "music",
    enabled: true,
  });
  await save();
}
async function importSound(file,name) {
  const kind = val("import-kind") || "music";
  await makeTrack(file,name,kind);
  event("Audio imported", name, {trackType: kind});
  await save();
  dialog.close();render();
}
function buildNote() {
  const f = p.film,
    notes = p.notes.map((n) => [n.shot, n.text].filter(Boolean).join(" · "));
  const accepted = p.events.filter((e) => e.kind === "Generation accepted");
  const counts =
    Object.entries(
      accepted.reduce(
        (v, e) => (
          (v[e.model || e.provider || "Other"] = (v[e.model || e.provider || "Other"] || 0) + 1),
          v
        ),
        {},
      ),
    )
      .map(([k, n]) => k + " " + n)
      .join(", ") || "0";
  const mins = Math.round(
    p.timers.reduce(
      (n, t) => n + (new Date(t.end || Date.now()) - new Date(t.start)),
      0,
    ) / 60000,
  );
  const directorRequests = new Map();
  for (const e of p.events) {
    if (e.directorModel) directorRequests.set(e.directorModel, (directorRequests.get(e.directorModel) || 0) + 1);
  }
  const selected = f.shots.map(s=>[s,sel(s.id)]).filter(([,t])=>t);
  const chosen = selected.map(([s,t]) => s.name + " · " + t.label + " · " + (t.provider || (t.providerId ? "Seedance" : "Imported footage")) + " · in at " + (t.inPoint || 0) + "s");
  const tested = f.shots.filter(s=>p.takes.some(t=>t.shot===s.id && (t.reviewReason || t.review || t.problem))).slice(0,3);
  const revisions = tested.map(s => {
    const takes=p.takes.filter(t=>t.shot===s.id);
    const observations=takes.filter(t=>t.reviewReason || t.review || t.problem).map(t=>t.label+" · "+(t.reviewReason || t.review || t.problem));
    const kept=sel(s.id);
    return [s.name,...observations,kept ? "Chosen take: "+kept.label : "Selection pending"].join("\n");
  });
  const controls=p.events.filter(e=>e.prompt && e.kind==="Generation accepted").map(e=>
    [e.shot,e.model || e.provider,e.controls ? JSON.stringify(e.controls) : "",e.prompt.slice(0,200)].filter(Boolean).join(" · "));
  const times=p.events.map(e=>Date.parse(e.time)).filter(Number.isFinite).sort((a,b)=>a-b);
  const activeEstimate=Math.round(times.reduce((total,t,i)=>i && t-times[i-1]<=90000 ? total+t-times[i-1] : total,0)/60000);
  return [
    f.title + " / " + f.mission,
    ...(p.pierNineEdition ? [releaseSummary, "Published production record", ...projectRecord.models.map(m => m.name + ": " + m.requests + " requests, " + m.outputs + " " + m.unit), projectRecord.activeCut + " on the heist. " + projectRecord.activeAssignment + " across the assignment.", projectRecord.accounting, projectRecord.studies, projectRecord.timeMethod, "Work in this copy"] : []),
    f.treatment || f.brief,
    "Planning and references",
    f.look,
    p.assets.map(a=>[a.name,a.purpose==="footage"?"Recorded footage":a.kind==="video"?"Video reference":"Image reference",a.note].filter(Boolean).join(" · ")).join("\n"),
    (f.references || []).map((r) => r.title + " · " + r.note).join("\n"),
    "Storyboard and controls",
    f.shots
      .map((s) => s.id + " " + s.name + " · " + s.seconds + "s")
      .join(", "),
    controls.join("\n"),
    "Take selection",
    chosen.join("\n") || "No takes selected yet.",
    ...(revisions.length ? ["Difficult shots",revisions.join("\n\n")] : []),
    "Edit and review decisions",
    notes.join("\n") || "No review decisions recorded yet.",
    "Time and generations",
    (p.timers.length
      ? mins + " minutes recorded."
      : activeEstimate ? "About " + activeEstimate + " minutes between logged actions less than 90 seconds apart. No work timer ran." : "Too few timed actions to estimate work time.") +
      " Accepted generations: " +
      counts +
      ".",
    ...Array.from(directorRequests, ([model, count]) => model + " · " + count + (count === 1 ? " successful directing request" : " successful directing requests")),
    ...(p.tracks.length ? ["Sound edit"] : []),
    p.tracks
      .map((t) => [t.name, t.kind, "at " + (t.offset || 0) + "s", "source in " + (t.sourceStart || 0) + "s", "gain " + (t.gain ?? 1), t.kind === "music" && t.duck ? "ducked under voice and take audio" : "", t.enabled === false ? "muted" : ""].filter(Boolean).join(" · "))
      .join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n");
}
async function exportProject() {
  const { zipSync, strToU8 } = await import("fflate");
  const files = {};
  const cp = structuredClone(p);
  for (const a of [...cp.assets, ...cp.tracks, ...cp.takes]) {
    if (a.blob || a.path) {
      const blob = await assetBlob(a);
      const id = a.blob || uid();
      files["media/" + id] = new Uint8Array(await blob.arrayBuffer());
      a.blob = id;
      a.mime = blob.type;
      delete a.path;
    }
  }
  files["project.json"] = strToU8(JSON.stringify(cp, null, 2));
  saveFile(
    dlName() + ".bytedance-bhavani.zip",
    new Blob([zipSync(files, { level: 0 })], { type: "application/zip" }),
  );
}
async function importProject(file) {
  const { unzipSync, strFromU8 } = await import("fflate");
  if (file.size > 380e6)
    throw Error("Use a project package below 380 MB for this browser.");
  const items = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) =>
      f.originalSize < 380e6 &&
      (f.name === "project.json" || /^media\/[A-Za-z0-9-]+$/.test(f.name)),
  });
  const q = JSON.parse(strFromU8(items["project.json"]));
  q.film = readEditableFilm(q.film);
  for (const k of ["assets", "tracks", "takes", "events", "notes", "timers"])
    if (!Array.isArray(q[k])) throw Error("Incomplete project package.");
  await acquireEditor();
  for (const a of [...q.assets, ...q.tracks, ...q.takes]) {
    delete a.path;
    if (!a.blob) continue;
    const buf = items["media/" + a.blob];
    if (!buf) throw Error("Missing media in package.");
    a.blob = await saveBlob(
      new Blob([buf], { type: a.mime || "application/octet-stream" }),
    );
  }
  q.id = uid();
  p = q;
  pick = p.film.shots[0]?.id || "s01";
  event("Project imported", file.name);
  await save();
  tabs("Workbench");
}
async function projectList() {
  let list = [];
  for (const id of await allKeys("projects")) {
    const v = await get("projects", id);
    list.push(v);
  }
  modal(
    "Projects",
    list
      .map(
        (q) =>
          '<div class="row"><b>' +
          safe(q.film.title) +
          "</b>" +
          btn("openproj", "Open", "small", q.id) +
          "</div>",
      )
      .join("") +
      '<hr class="rule"><div class="controls">' +
      btn("newproj", "New film", "primary") +
      btn("exportproj", "Export current package") +
      btn("importproj", "Import package") +
      "</div>",
  );
}
function pinButton(a) {
  return (p.huntEdition || p.pierNineEdition) &&
    a.blob &&
    (a.providerId || ["Seedream", "Seedance"].includes(a.provider))
    ? btn(
        "pinboard",
        a.boardPin ? "Remove from board" : "Pin to board",
        "small",
        a.id,
      )
    : "";
}
function useFootage(asset, shot, inPoint) {
  const take = {id:uid(),shot:shot.id,label:asset.name,kind:"video",provider:"Recorded footage",sourceAsset:asset.id,blob:asset.blob,sha256:asset.sha256,status:"saved",inPoint,created:new Date().toISOString()};
  p.takes.push(take);
  p.selected[shot.id] = take.id;
  event("Recorded clip selected",asset.name,{shot:shot.id,take:take.id,inPoint});
}
async function chooseBoardFiles(inProject, purpose) {
  const accept = purpose === "footage" ? "video/mp4,video/webm,video/quicktime,.mov" : moodboardAccept;
  const files = await picker(accept,true);
  if (!files.length) return;
  await attachReferences(files,inProject ? p : null,purpose);
  if (inProject) return render();
  briefReferences = await draftReferences();
  showBriefReferences();
}
const actions = {
  home,
  prompts: () => {
    const sections = p.film.shots.map((shot) => {
      const refs = refList(shot);
      return [
        "## " + shot.id.toUpperCase() + " · " + shot.name,
        "### Seedream color key",
        stillPrompt(p.film, shot, refs),
        "### Seedance take",
        shotPrompt(p.film, shot, refs),
        "### Review",
        shot.check,
        continuityCheck(shot),
      ].join("\n\n");
    });
    saveFile(
      dlName() + "-shot-prompts.md",
      new Blob(["# " + p.film.title + "\n\n" + sections.join("\n\n")], {
        type: "text/markdown",
      }),
    );
  },
  pinboard: async (id) => {
    const a = [...p.assets, ...p.takes].find((item) => item.id === id);
    if (!a || !pinButton(a)) throw Error("Select a saved ByteDance result.");
    a.boardPin = !a.boardPin;
    event(
      a.boardPin ? "Board selection added" : "Board selection removed",
      a.name || a.label,
    );
    await save();
    render();
    message(
      a.boardPin
        ? "Pinned to the moodboard on this device."
        : "Removed from the moodboard on this device.",
    );
  },
  boardrelease: async () => {
    const records = [...p.assets, ...p.takes].filter(
      (a) => a.boardPin && a.blob,
    );
    if (!records.length)
      throw Error("Pin a Seedream frame or Seedance take first.");
    const { zipSync, strToU8 } = await import("fflate"),
      files = {},
      items = [];
    for (const a of records) {
      const b = await assetBlob(a),
        bytes = new Uint8Array(await b.arrayBuffer()),
        hash = await sha(b);
      const ext = b.type.includes("png")
        ? "png"
        : b.type.includes("webp")
          ? "webp"
          : b.type.includes("jpeg")
            ? "jpg"
            : a.kind === "image"
              ? "img"
              : "mp4";
      const file = hash + "." + ext;
      files[file] = bytes;
      items.push({
        file,
        kind: a.kind === "image" ? "image" : "video",
        provider: a.provider || "Seedance",
        title: a.name || a.label,
        shot: a.shot || "",
      });
    }
    files["selections.json"] = strToU8(JSON.stringify(items, null, 2));
    saveFile(
      "ai-hunter-board.zip",
      new Blob([zipSync(files, { level: 0 })], { type: "application/zip" }),
    );
  },
  polish: async () => {
    const x = await api("narrate", "OPENAI", {
      style: p.film.writingStyle,
      evidence: buildNote(),
    });
    p.summary = x.text;
    p.automaticNote = false;
    event("Narration drafted", "Derived from the production record.", {directorModel: x.model});
    await save();
    render();
  },
  tab: async (id) => tabs(id),
  shot: async (id) => {
    pick = id;
    tabs("Shot list");
  },
  brief,
  connections: settings,
  projects: projectList,
  "keys-save": () => {
    creds.ARK = val("ark");
    creds.OPENAI = val("openai");
    creds.ELEVEN = val("eleven");
    dialog.close();
    message("Connections set for this tab.");
  },
  "brief-save": async () => {
    const f = p.film;
    const n = Number(val("fd"));
    if (!Number.isInteger(n) || n < 4 || n > 180)
      throw Error("Choose a runtime of 4–180 seconds.");
    if (!val("ft").trim()) throw Error("Name your film.");
    Object.assign(f, {
      title: val("ft"),
      mission: val("fm"),
      brief: val("fb"),
      duration: n,
      ratio: val("fr"),
      look: val("fl"),
      continuity: val("fc"),
      sound: val("fs"),
      treatment: val("ftx"),
      writingStyle: val("fws"),
    });
    event("Brief edited", f.title);
    await save();
    dialog.close();
    render();
  },
  newproj: async () => {
    dialog.close();
    await home();
    document.getElementById("idea").focus({ preventScroll: true });
  },
  openproj: async (id) => {
    const selected = await get("projects", id);
    if (isBlankProject(selected)) {
      p = selected;
      dialog.close();
      return home();
    }
    await acquireEditor();
    p = selected;
    await save();
    pick = p.film.shots[0]?.id || "s01";
    dialog.close();
    tabs("Workbench");
  },
  exportproj: async () => {
    await exportProject();
    message("Project package saved.");
  },
  importproj: async () => {
    const [f] = await picker(".zip");
    if (f) {
      dialog.close();
      await importProject(f);
    }
  },
  "draft-attach": () => chooseBoardFiles(false,"inspiration"),
  "draft-footage": () => chooseBoardFiles(false,"footage"),
  "draft-remove": async id => {
    await removeDraftReference(id);
    briefReferences = await draftReferences();
    showBriefReferences();
  },
  image: () => chooseBoardFiles(true,"inspiration"),
  footage: () => chooseBoardFiles(true,"footage"),
  "asset-edit": (id) => {
    const a = p.assets.find((a) => a.id === id);
    modal(
      a.kind === "video" ? "Reference video" : "Reference image",
      field("an", "Name", a.name) +
        (a.source === "Upload" && a.kind !== "video"
          ? '<label class="field">Image source<select id="origin"><option value="">Uploaded inspiration</option><option value="Seedream" ' +
            (a.provider === "Seedream" ? "selected" : "") +
            '>My Seedream output</option><option value="Seedance" ' +
            (a.provider === "Seedance" ? "selected" : "") +
            ">Frame from my Seedance output</option></select></label>"
          : "") +
        field("ad", "What should carry into the shot?", a.note, "area") +
        (a.kind === "video" ? "" : `<label class="check"><input id="au" type="checkbox" ${a.usable ? "checked" : ""} ${p.huntEdition && !["Seedream", "Seedance"].includes(a.provider) ? "disabled" : ""}> ${p.huntEdition ? "Approve a ByteDance frame for continuity." : "Approve this image as a production reference."}</label>`) +
        btn("asset-save", "Save reference", "primary", id),
    );
  },
  "asset-save": async (id) => {
    const a = p.assets.find((a) => a.id === id);
    a.name = val("an");
    if (a.source === "Upload") {
      a.provider = val("origin");
      if (!a.provider) a.boardPin = false;
    }
    a.note = val("ad");
    a.usable =
      a.kind !== "video" && document.querySelector("#au").checked &&
      (!p.huntEdition || ["Seedream", "Seedance"].includes(a.provider));
    await save();
    dialog.close();
    render();
  },
  copy: async () => {
    const f = p.film;
    const x = await api("copy", "OPENAI", {
      brief: f.brief,
      look: f.look,
      sound: f.sound,
      style: f.writingStyle,
      referenceNotes: (f.references || [])
        .map((r) => r.title + " " + r.note)
        .join("\n"),
    });
    f.treatment = x.text;
    event("Treatment drafted", "Creator writing preferences applied.", {directorModel: x.model});
    await save();
    render();
  },
  print: () => window.print(),
  plan: () =>
    modal(
      "Plan a sequence",
      "<p>The director reads the brief and mood references, then writes the storyboard. Planning an existing film creates a new project version.</p>" +
        field(
          "pi",
          "What references or influences should it research?",
          "",
          "area",
        ) +
        '<label class="check"><input id="web" type="checkbox"> Search the web for sources</label>' +
        btn("plan-run", "Generate shot plan", "primary"),
    ),
  "plan-run": async () => {
    const f = p.film;
    if (!f.brief.trim()) throw Error("Add a story in Edit brief first.");
    const copyProject = !!f.shots.length;
    const search = document.querySelector("#web").checked;
    const footage = p.assets.filter(a => a.purpose === "footage");
    const mood = p.assets.filter(a => a.purpose !== "footage" && (!p.huntEdition || usableRef(a)));
    const sampled = footage.slice(0,Math.max(2,4-mood.length));
    const references = [...sampled,...mood].slice(0,4);
    const inspiration = [f.look, f.continuity, f.sound, val("pi"), ...references.map((a,i) =>
      [`Image ${i+1}`, a.name, a.purpose === "footage" ? "Recorded clip " + a.id : a.kind === "video" ? "Still from reference video" : "", a.note].filter(Boolean).join(" · ")
    )].filter(Boolean).join("\n");
    const images = await Promise.all(references.map(planningImage));
    const { film, model } = await api("plan", "OPENAI", {
      brief: f.brief,
      images,
      ratio: f.ratio,
      duration: f.duration,
      search,
      inspiration,
      footage: footage.map(({id,name,duration})=>({id,name,duration})),
    });
    const old = p;
    film.writingStyle = f.writingStyle;
    const usable = old.assets
      .filter(usableRef)
      .slice(0, 3)
      .map((a) => a.id);
    film.shots.forEach((s) => (s.refs = usable.slice()));
    if (copyProject) {
      p = project(film);
      p.assets = structuredClone(old.assets);
      p.tracks = structuredClone(old.tracks);
    } else p.film = film;
    for (const shot of film.shots) {
      const asset = footage.find(a => a.id === shot.footageId);
      const start = Number(shot.inPoint || 0);
      if (asset && Number.isFinite(start) && start >= 0 && start + shot.seconds <= asset.duration + .05)
        useFootage(asset,shot,start);
    }
    event(
      "Storyboard planned",
      film.shots.length + " shots with reference notes",
      {directorModel: model},
    );
    await save();
    dialog.close();
    pick = film.shots[0].id;
    tabs("Shot list");
  },
  editshot: () => shotForm(getShot()),
  addshot: () => {
    const max = Math.max(0, ...p.film.shots.map((s) => Number(s.id.slice(1))));
    if (max >= 99) throw Error("Shot identifier limit reached.");
    shotForm({ id: "s" + String(max + 1).padStart(2, "0"), refs: [] }, true);
  },
  "shot-save": (id) => saveShot(id, false),
  "shot-add-save": (id) => saveShot(id, true),
  still: generateStill,
  generate: () => {
    const s = getShot();
    modal(
      "Generate " + s.id.toUpperCase(),
      "<p>" +
        safe(s.name) +
        " · " +
        Math.max(4, s.seconds) +
        's request · 1080p · Seedance 2.5</p><label class="field">Input control<select id="gm"><option value="refs">Assigned reference images</option><option value="first">One locked first frame</option><option value="text" ' +
        (refList(s).length || s.dependsOn ? "" : "selected") +
        '>Text only</option></select></label><label class="check"><input id="na" type="checkbox" ' +
        (p.nativeAudio ? "checked" : "") +
        "> Generate native take audio</label>" +
        btn("generate-run", "Submit take", "primary"),
    );
  },
  "generate-run": async () => {
    const s = getShot(),
      mode = val("gm");
    p.nativeAudio = document.querySelector("#na").checked;
    const t = await submit(s, mode);
    dialog.close();
    activeRun = true;
    render();
    try {
      await waitTake(t);
    } finally {
      activeRun = false;
      await render();
    }
  },
  poll: async (id) => {
    const t = p.takes.find((t) => t.id === id);
    await poll(t);
    if (temporaryLinks.has(t.id)) {
      modal(
        "Save provider result",
        '<p>Save the original clip, then attach it to this receipt.</p><a target="_blank" rel="noreferrer" class="btn" href="' +
          attr(temporaryLinks.get(t.id)) +
          '">Download from provider</a> ' +
          btn("attach", "Attach downloaded file", "primary", t.id),
      );
    }
    render();
  },
  attach: async (id) => {
    const [f] = await picker("video/*");
    if (f) {
      await attach(
        f,
        p.takes.find((t) => t.id === id),
      );
      dialog.close();
      render();
    }
  },
  compare: async () => {
    const takes = p.takes.filter(t=>t.shot===getShot().id && t.blob);
    if (takes.length<2) return;
    const options=takes.map(t=>`<option value="${attr(t.id)}">${safe(t.label)} · ${safe(({text:"Text only",first:"First frame",refs:"Reference images"})[t.controls?.mode] || t.provider || "Imported footage")}</option>`).join("");
    modal("Compare takes",`<div class="compare-grid">${["First take","Second take"].map(label=>`<div><label class="field">${label}<select>${options}</select></label><video controls playsinline preload="metadata"></video></div>`).join("")}</div>`);
    const panels=[...dialog.querySelectorAll(".compare-grid > div")];
    await Promise.all(panels.map(async (panel,i)=>{
      const select=panel.querySelector("select"), video=panel.querySelector("video");
      select.selectedIndex=takes.length-2+i;
      const load=async () => {
        const take=takes.find(t=>t.id===select.value);
        const url=await src(take);
        if(select.value===take.id) video.src=url+"#t="+(take.inPoint||0);
      };
      select.onchange=load;
      video.onplay=()=>panels.filter(other=>other!==panel).forEach(other=>other.querySelector("video").pause());
      await load();
    }));
  },
  "use-footage": () => {
    const options = p.assets.filter(a=>a.purpose==="footage").map(a=>`<option value="${attr(a.id)}">${safe(a.name)}</option>`).join("");
    modal("Use recorded footage",`<label class="field">Clip<select id="clip-choice">${options}</select></label>`+field("clip-start","Start in source seconds",0,"number")+btn("set-footage","Use in this shot","primary"));
  },
  "set-footage": async () => {
    const asset = p.assets.find(a=>a.id===val("clip-choice") && a.purpose==="footage");
    const start=Number(val("clip-start")),shot=getShot();
    if (!asset || !Number.isFinite(start) || start<0) throw Error("Choose a clip and a valid start time.");
    const duration=asset.duration || (await videoInfo(await src(asset))).duration;
    if (start+shot.seconds>duration+.05) throw Error("Choose an earlier start or shorten this shot.");
    useFootage(asset,shot,start);
    await save();dialog.close();render();
  },
  importtake: () =>
    modal(
      "Import a take",
      '<label class="field">Source<select id="take-origin"><option value="">Other footage</option><option value="Seedance">My Seedance output</option></select></label>' +
        btn("importtakefile", "Choose video", "primary"),
    ),
  importtakefile: async () => {
    const [f] = await picker("video/*");
    if (f) {
      const s = getShot();
      const t = {
        id: uid(),
        shot: s.id,
        label: f.name,
        provider: val("take-origin"),
        inPoint: 0,
        created: new Date().toISOString(),
      };
      p.takes.push(t);
      await attach(f, t);
      dialog.close();
      render();
    }
  },
  select: async (id) => {
    const t = p.takes.find((t) => t.id === id);
    if (["Revise", "Reject"].includes(t.humanDecision))
      throw Error("Update the review before selecting this take.");
    p.selected[t.shot] = t.id;
    event("Take selected", t.shot + " · " + t.label, {
      shot: t.shot,
      take: t.id,
    });
    await save();
    render();
  },
  trim: (id) => {
    const t = p.takes.find((t) => t.id === id);
    modal(
      "Take in point",
      field("inp", "Start in source seconds", t.inPoint || 0, "number") +
        btn("trim-save", "Apply", "primary", id),
    );
  },
  "trim-save": async (id) => {
    const t = p.takes.find((t) => t.id === id),
      n = Number(val("inp"));
    if (!Number.isFinite(n) || n < 0) throw Error("Enter a valid in point.");
    const v = await videoInfo(await src(t));
    if (
      n + p.film.shots.find((s) => s.id === t.shot).seconds >
      v.duration + 0.055
    )
      throw Error("The trimmed take is too short.");
    t.inPoint = n;
    await save();
    dialog.close();
    render();
  },
  capture: async (id) => {
    const t = p.takes.find((t) => t.id === id),
      v = root.querySelector('[data-take="' + id + '"]');
    const reader = await videoInfo(await src(t));
    const b = await frameAt(reader, v.currentTime || 0.02);
    const a = {
      id: uid(),
      kind: "image",
      name:
        t.shot +
        " · " +
        t.label +
        " @ " +
        (v.currentTime || 0).toFixed(2) +
        "s",
      note: "Frame from reviewed take",
      shot: t.shot,
      provider: t.providerId || t.provider === "Seedance" ? "Seedance" : "",
      usable: false,
      source: t.providerId ? "Seedance frame" : "Imported take frame",
      blob: await saveBlob(b),
      sha256: await sha(b),
    };
    p.assets.push(a);
    event("Reference promoted", a.name);
    await save();
    message("Frame saved. Assign it to later shots in Edit directions.");
  },
  vision: async (id) => {
    const t = p.takes.find((t) => t.id === id);
    await reviewTake(
      t,
      p.film.shots.find((s) => s.id === t.shot),
    );
    render();
  },
  feedback: (id) => {
    const t = p.takes.find((item) => item.id === id);
    const shot = p.film.shots.find((item) => item.id === t.shot);
    modal(
      "Review " + t.label,
      "<p>" +
        safe(shot.check) +
        " " +
        safe(continuityCheck(shot)) +
        "</p>" +
        '<label class="field">Editor decision<select id="decision">' +
        ["Inspect", "Keep", "Revise", "Reject"]
          .map(
            (value) =>
              `<option ${t.humanDecision === value ? "selected" : ""}>${value}</option>`,
          )
          .join("") +
        "</select></label>" +
        field(
          "feedback",
          "What did you see? Include the time of any defect.",
          t.reviewReason || "",
          "area",
        ) +
        btn("feedback-save", "Save review", "primary", id),
    );
  },
  "feedback-save": async (id) => {
    const t = p.takes.find((item) => item.id === id);
    const reason = val("feedback").trim();
    if (!reason) throw Error("Describe what you saw in the take.");
    t.humanDecision = val("decision");
    t.reviewReason = reason;
    if (
      ["Revise", "Reject"].includes(t.humanDecision) &&
      p.selected[t.shot] === t.id
    ) {
      delete p.selected[t.shot];
      if (p.pilot === t.shot) p.pilot = null;
    }
    const text = t.label + " · " + t.humanDecision + " · " + reason;
    p.notes.push({ shot: t.shot, text, take: id });
    event("Take reviewed", text, {
      shot: t.shot,
      take: id,
      decision: t.humanDecision,
    });
    await save();
    dialog.close();
    render();
  },
  pilot: async () => {
    p.pilot = getShot().id;
    event("Pilot approved", p.pilot);
    await save();
    render();
  },
  batch: () => {
    if (!p.pilot || !sel(p.pilot))
      throw Error("Select and approve a pilot take first.");
    const n = p.film.shots.filter((s) => !sel(s.id)).length;
    modal(
      "Generate remaining shots",
      "<p>" +
        n +
        ' shots without selected takes. Independent jobs can run two at a time. Linked shots wait for the source take.</p><label class="check"><input id="batchQA" type="checkbox"> Review three samples from each take with the director</label><label class="check"><input id="batchFix" type="checkbox"> Allow one additional take per shot for a visible defect</label>' +
        btn("batch-run", "Run sequence", "primary"),
    );
  },
  "batch-run": async () => {
    const qa = document.querySelector("#batchQA").checked,
      fix = document.querySelector("#batchFix").checked;
    if (fix && !qa) throw Error("Enable frame review to use a repair pass.");
    if ((!creds.ARK) || (qa && !creds.OPENAI)) {
      settings();
      return;
    }
    dialog.close();
    activeRun = true;
    try {
      let remaining = p.film.shots.filter((s) => !sel(s.id));
      while (remaining.length) {
        const ready = remaining
          .filter((s) => !s.dependsOn || sel(s.dependsOn))
          .slice(0, 2);
        if (!ready.length)
          throw Error(
            "Choose an earlier selected take for the remaining shot dependencies.",
          );
        const results = await Promise.allSettled(
          ready.map((s) => runShot(s, qa, fix)),
        );
        const failure = results.find((r) => r.status === "rejected");
        if (failure) throw failure.reason;
        remaining = remaining.filter((s) => !ready.includes(s));
      }
      message("Sequence ready for selection review.");
    } finally {
      activeRun = false;
      render();
    }
  },
  track: () => modal("Import audio",
    '<label class="field">Track type<select id="import-kind"><option value="music">Music</option><option value="overlay">Sound effect</option><option value="voice">Voice</option><option value="mix">Full replacement mix</option></select></label>'+
    btn("track-file","Choose audio file","primary")+
    field("audio-url","Or paste a direct audio file URL","","url")+btn("track-url","Import from URL")),
  "track-file": async () => {
    const [file] = await picker("audio/*");
    if (file) await importSound(file,file.name);
  },
  "track-url": async () => {
    const url = val("audio-url").trim();
    if (!goodURL(url)) throw Error("Enter an HTTPS link to an audio file.");
    let file;
    try { file = await remoteMedia(url); }
    catch { throw Error("The audio host did not allow this download. Choose the audio file from your device."); }
    if (!file.type.startsWith("audio/")) throw Error("This link must return an audio file.");
    await importSound(file,decodeURIComponent(new URL(url).pathname.split("/").pop() || "Imported audio"));
  },
  foley: () =>
    modal(
      "Generate a sound effect",
      field(
        "effect",
        "Describe the source, distance and movement",
        "",
        "area",
      ) +
        field("effectlength", "Length in seconds", "3", "number") +
        field("effectoffset", "Start in the cut, seconds", "0", "number") +
        btn("foley-run", "Generate effect", "primary"),
    ),
  "foley-run": async () => {
    const text = val("effect").trim(),
      seconds = Number(val("effectlength")),
      offset = Number(val("effectoffset"));
    if (
      !text ||
      !Number.isFinite(seconds) ||
      seconds < 0.5 ||
      seconds > 30 ||
      !Number.isFinite(offset) ||
      offset < 0 ||
      offset >= p.film.duration
    )
      throw Error("Enter a sound, 0.5–30 seconds and a start inside the cut.");
    const out = await api("effect", "ELEVEN", { text, seconds });
    const blob = await (await fetch(out.audio)).blob();
    await makeTrack(blob, text, "overlay", offset);
    event("Generation accepted", text, {
      provider: "ElevenLabs",
      model: "eleven_text_to_sound_v2",
      prompt: text,
      controls: { seconds, offset },
    });
    await save();
    dialog.close();
    render();
  },
  voice: () =>
    modal(
      "Generate a voice cue",
      field("vid", "ElevenLabs voice ID") +
        field("line", "Spoken line", "", "area") +
        field("offset", "Timeline start, seconds", "0", "number") +
        btn("voice-run", "Generate cue", "primary"),
    ),
  "voice-run": async () => {
    const text = val("line"),
      start = Number(val("offset")),
      voiceId = val("vid");
    if (
      !text.trim() ||
      !Number.isFinite(start) ||
      start < 0 ||
      start >= p.film.duration
    )
      throw Error("Enter a line and a start within the film.");
    const x = await api("voice", "ELEVEN", { voiceId, line: text });
    const b = await (await fetch(x.audio)).blob();
    await makeTrack(b, text, "voice", start);
    event("Generation accepted", text, {
      provider: "ElevenLabs",
      model: "eleven_multilingual_v2",
      prompt: text,
      controls: { voiceId, offset: start },
    });
    await save();
    dialog.close();
    render();
  },
  "sync-music": id => {
    const options=p.film.shots.map(s=>`<option value="${attr(s.id)}">${shotTimes(s.id)}s · ${safe(s.name)}</option>`).join("");
    modal("Align a music hit",`<p>Line up the strongest nearby rise in the music with the start of a shot.</p><label class="field">Cut<select id="sync-shot">${options}</select></label>`+btn("sync-hit","Align music","primary",id));
  },
  "sync-hit": async id => {
    const track=p.tracks.find(t=>t.id===id), at=shotTimes(val("sync-shot"));
    const source=at-(track.offset||0)+(track.sourceStart||0);
    const hit=await musicHitNear(track,source);
    track.offset=Math.max(0,at-hit);
    track.sourceStart=Math.max(0,hit-at);
    event("Music hit aligned",track.name,{shot:val("sync-shot"),sourceTime:hit,timelineTime:at});
    await save();dialog.close();render();
  },
  trackedit: (id) => {
    const t = p.tracks.find((t) => t.id === id);
    modal(
      "Audio timing",
      field("tn", "Track name", t.name) +
        field("to", "Timeline start in seconds", t.offset, "number") +
        field("music-in", "Start in audio file, seconds", t.sourceStart || 0, "number") +
        field("tg", "Linear gain, 0–2", t.gain, "number") +
        `<label class="field">Mix behavior<select id="tk">${["music", "mix", "overlay", "voice"].map((k) => "<option " + (t.kind === k ? "selected" : "") + ">" + k + "</option>").join("")}</select></label>` +
        `<label class="check"><input type="checkbox" id="duck-music" ${t.duck ? "checked" : ""}> Lower this music under take audio and voice</label>` + btn("tracksave", "Save track", "primary", id),
    );
  },
  tracksave: async (id) => {
    const t = p.tracks.find((t) => t.id === id);
    const offset = Number(val("to")),
      gain = Number(val("tg"));
    const sourceStart=Number(val("music-in"));
    if (!Number.isFinite(sourceStart) || sourceStart<0 || offset < 0 || offset >= p.film.duration || gain < 0 || gain > 2)
      throw Error("Check the offset and gain.");
    Object.assign(t, { name: val("tn"), offset, gain, sourceStart, kind: val("tk"), duck: document.querySelector("#duck-music").checked });
    event("Mix adjusted", t.name, {trackType: t.kind, offset, sourceStart, gain, duck: t.duck});
    await save();
    dialog.close();
    render();
  },
  toggletrack: async (id) => {
    const t = p.tracks.find((t) => t.id === id);
    t.enabled = t.enabled === false;
    await save();
    render();
  },
  note: () =>
    modal(
      "Production decision",
      field("ns", "Shot or edit stage") +
        field("nt", "What happened? What did you change?", "", "area") +
        btn("notesave", "Save decision", "primary"),
    ),
  notesave: async () => {
    if (!val("nt").trim()) throw Error("Add the decision first.");
    p.notes.push({ shot: val("ns"), text: val("nt") });
    event("Decision recorded", val("nt"), { shot: val("ns") });
    await save();
    dialog.close();
    render();
  },
  timer: async () => {
    const last = p.timers.at(-1);
    if (last && !last.end) last.end = new Date().toISOString();
    else p.timers.push({ start: new Date().toISOString() });
    await save();
    render();
  },
  making: async () => {
    p.summary = buildNote();
    p.automaticNote = true;
    await save();
    render();
  },
  makingdl: () =>
    saveFile(
      dlName() + "-making-of.md",
      new Blob([p.summary || buildNote()], { type: "text/markdown" }),
    ),
  downloadlog: () =>
    saveFile(
      dlName() + "-receipts.json",
      new Blob(
        [
          JSON.stringify(
            {
              project: p.film.title,
              ...(p.pierNineEdition ? { publishedProduction: projectRecord } : {}),
              shots: p.film.shots,
              events: p.events,
              notes: p.notes,
              sessions: p.timers,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    ),
  export: () => {
    validateCut(p.film);
    if (p.film.shots.some((s) => !sel(s.id)?.blob))
      throw Error("Each shot needs a selected local take before exporting.");
    modal(
      "Export film",
      "<p>1080 resolution, 24 fps, H.264 picture and stereo AAC.</p>" +
        field("endtitle", "End title", p.film.title) +
        field(
          "endline",
          "End line (optional)",
          p.huntEdition ? "HOLD THE HARBOR" : p.film.mission,
        ) +
        btn("export-run", "Render MP4", "primary"),
    );
  },
  "export-run": async () => {
    const endTitle = val("endtitle"),
      endLine = val("endline");
    dialog.close();
    validateCut(p.film);
    if (p.film.shots.some((s) => !sel(s.id)?.blob))
      throw Error("Each shot needs a selected local take before exporting.");
    const { exportCut } = await import("./render.js");
    const b = await exportCut(p, setBusy, { endTitle, endLine });
    saveFile(dlName() + ".mp4", b);
    event(
      "MP4 exported",
      p.film.duration + "s · " + p.film.ratio + " · 1080 · H.264/AAC",
    );
    if (!p.summary || p.automaticNote) {
      p.summary = buildNote();
      p.automaticNote = true;
    }
    await save();
    render();
  },
};
async function reviewTake(t, s) {
  const reader = await videoInfo(await src(t));
  const imgs = [];
  for (const q of [0.1, 0.5, 0.9])
    imgs.push(
      await smallImage(
        await frameAt(reader, (t.inPoint || 0) + s.seconds * q),
        700,
      ),
    );
  const out = await api("review", "OPENAI", {
    prompt:
      (t.prompt || shotPrompt(p.film, s, refList(s))) +
      "\nCheck: " +
      s.check +
      "\n" +
      continuityCheck(s),
    images: imgs,
  });
  t.review = out.verdict.toUpperCase() + " · " + out.text;
  t.suggestedAction = out.action;
  t.verdict = out.verdict;
  event("Sampled frame review", t.review, { shot: s.id, take: t.id, directorModel: out.model });
  await save();
  return out;
}
async function runShot(s, qa, fix) {
  let t =
    p.takes
      .filter(
        (t) =>
          t.shot === s.id &&
          !["Revise", "Reject"].includes(t.humanDecision) &&
          (t.blob || pending(t)),
      )
      .at(-1) || (await submit(s));
  if (!t.blob) await waitTake(t);
  if (!t.blob) throw Error(s.id + " needs attention (" + t.status + ").");
  if (qa) {
    let r = await reviewTake(t, s);
    if (
      r.verdict === "revise" &&
      fix &&
      r.action &&
      !p.takes.some((t) => t.shot === s.id && t.isRepair)
    ) {
      p.notes.push({
        shot: s.id,
        text: r.text + " Repair direction: " + r.action,
      });
      await save();
      t = await submit({ ...s, action: r.action });
      t.isRepair = true;
      await save();
      await waitTake(t);
      if (!t.blob)
        throw Error(s.id + " repair needs review (" + t.status + ").");
      r = await reviewTake(t, s);
    }
    if (r.verdict !== "keep")
      throw Error(
        s.id +
          " needs a human decision. Inspect the sampled review and select a take.",
      );
  }
  p.selected[s.id] = t.id;
  event("Provisional select", s.id, { take: t.id });
  await save();
}
async function attach(f, t) {
  t.blob = await saveBlob(f);
  t.sha256 = await sha(f);
  t.status = "saved";
  t.problem = "";
  event("Take imported", f.name, {
    shot: t.shot,
    take: t.id,
    sha256: t.sha256,
  });
  await save();
}
async function saveShot(id, create) {
  const s = {
    id,
    dependsOn: val("dependency") || null,
    refs: [...document.querySelectorAll("[name=sref]:checked")].map(
      (e) => e.value,
    ),
    seconds: Number(val("sh-time")),
  };
  if (s.refs.length > 5) throw Error("Use up to five production references.");
  for (const k of shotFields) {
    s[k] = val("sh-" + k).trim();
    if (!s[k]) throw Error("Complete " + k + " before saving the shot.");
  }
  if (!Number.isInteger(s.seconds) || s.seconds < 1 || s.seconds > 30)
    throw Error("Use a shot duration between 1 and 30 seconds.");
  if (create) p.film.shots.push(s);
  else
    Object.assign(
      p.film.shots.find((q) => q.id === id),
      s,
    );
  p.film.duration = p.film.shots.reduce((n, q) => n + q.seconds, 0);
  event("Shot directions edited", id);
  await save();
  dialog.close();
  pick = id;
  tabs("Shot list");
}
const paid = new Set([
  "foley-run",
  "generate-run",
  "still",
  "plan-run",
  "copy",
  "vision",
  "voice-run",
  "batch-run",
]);
let handling = false;
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  e.preventDefault();
  const a = b.dataset.action;
  if (handling) {
    if (a === "tab" || a === "shot") {
      await actions[a](b.dataset.id);
      return;
    }
    if (a === "print") {
      window.print();
      return;
    }
    message("This operation is still running. You can browse the workspace.");
    return;
  }
  const fn = actions[a];
  if (!fn) return;
  handling = true;
  b.disabled = true;
  if (paid.has(a) || ["export", "exportproj", "importproj"].includes(a))
    setBusy(a === "export" ? "Preparing browser export…" : "Working…");
  try {
    await fn(b.dataset.id);
  } catch (err) {
    if (onHome) releaseEditor?.();
    message(err.message || String(err));
    if (paid.has(a)) {
      event("Request did not complete", String(err.message).slice(0, 360), {
        action: a,
        shot: getShot()?.id,
      });
      await save().catch(() => {});
    }
  } finally {
    handling = false;
    b.disabled = false;
    setBusy("");
  }
});
async function init() {
  const id = await get("prefs", "active");
  p = id ? await get("projects", id) : null;
  const params = new URLSearchParams(location.search);
  const target = params.get("shot");
  if (["ai-hunter-heist", "pier-nine"].includes(params.get("example"))) {
    await acquireEditor();
    p = await openPierNine();
    await save();
    onHome = false;
    tab = new Map([["notebook","Notebook"],["moodboard","Mood board"],["sound","Sound"]]).get(params.get("view")) || "Shot list";
    pick = p.film.shots[0]?.id || "s01";
  } else if (target || params.get("example") === "ai-hunter") {
    await acquireEditor();
    onHome = false;
    if (!p?.huntEdition) {
      const huntId = await get("prefs", "huntBoardProject");
      p = (huntId && (await get("projects", huntId))) || (await demo());
      await save();
    }
    if (p.film.shots.some((s) => s.id === target)) {
      pick = target;
      tab = "Shot list";
    } else pick = p.film.shots[0]?.id || "s01";
  } else if (params.has("project")) {
    const selected = await get("projects", params.get("project"));
    if (selected) {
      p = selected;
      onHome = isBlankProject(selected);
      if (!onHome) await acquireEditor();
      pick = p.film.shots[0]?.id || "s01";
    }
  }
  await render();
}
async function start() {
  try {
    await init();
  } catch (e) {
    if (e.message.includes("another tab")) {
      await home();
      message(e.message);
      return;
    }
    root.innerHTML =
      '<main class="shell"><h2>Studio could not open</h2><p>' +
      safe(e.message) +
      "</p></main>";
  }
}
start();
