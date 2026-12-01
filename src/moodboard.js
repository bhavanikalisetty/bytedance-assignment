import "./style.css";
import "./art-direction.css";
import "./moodboard.css";
import "./creator.css";
import "./board-edition.css";
import {
  brand,
  filmPoster,
  filmStills,
  posterAlt,
  posterCaption,
  releaseUrl,
} from "./release.js";
import { sources, chapters } from "./references.js";
import { playPulse } from "./pulse.js";
import { get, src } from "./media.js";
import { loadCore } from "./load-core.js";
const root = document.getElementById("direction");
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
async function start() {
  const [fr, mr] = await Promise.all([
    fetch("/ai-hunter.json"),
    fetch("/board/selections.json"),
  ]);
  if (!fr.ok || !mr.ok) throw Error("Could not load the board.");
  const f = await fr.json(),
    media = await mr.json();
  const video = releaseUrl("ai-hunter.mp4");
  const pdf = releaseUrl("treatment.pdf");
  const making = releaseUrl("making-of.pdf");
  const productionFrames = filmStills
    .map(
      (still) =>
        `<button class="still-tile" data-still="${releaseUrl(still.name)}" type="button"><img src="${releaseUrl(still.name)}" alt="${esc(still.title)} · ${esc(still.note)}" loading="lazy"><span><strong>${esc(still.title)}</strong><small>${esc(still.note)}</small></span></button>`,
    )
    .join("");
  const heroVisual = filmPoster
    ? `<div class="board-key"><img src="${filmPoster}" alt="${esc(posterAlt)}"><span>${esc(posterCaption)}</span></div>`
    : '<div class="core-stage"><core-view></core-view><div class="core-legend"><span>Quest drum · Material study</span><span>Drag to turn</span></div></div>';
  const colorBar = f.palette
    .map(
      (c) =>
        `<span style="background:${/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : "#bbb"}"></span>`,
    )
    .join("");
  root.innerHTML = `<header class="board-bar"><a href="/" class="brand-link" aria-label="Takecraft home">${brand}</a><nav aria-label="Moodboard sections"><a href="#sequence">Sequence</a><a href="#influences">References</a><a href="#palette">Palette</a></nav><a class="studio-link" href="/">Create a film</a></header>
  <div class="board-page"><section class="board-lead"><div class="lead-text"><p class="board-kicker">Director’s moodboard</p><h1>AI <em>HUNTER</em></h1><h2>Steal the uranium.</h2><p>The harbor AI remembers every turn Iri makes. She breaks the pattern by throwing the stolen core to Moss. When it changes hands, so does the player.</p><div class="specs"><span>9:16</span><span>48 seconds</span><span>Game teaser</span></div><div class="lead-actions">${video ? '<a class="btn primary" href="#film">Watch the teaser</a>' : '<a class="btn primary" href="#sequence">Explore the sequence</a>'}<a class="underlink" href="/?example=ai-hunter">Open example project</a></div></div>${heroVisual}</section>
  ${video ? `<section id="film" class="screening"><div><p class="board-kicker">The film</p><h2>AI Hunter</h2><p>Iri rides. Moss catches. Fen takes the wheel.</p><a href="${video}" download>Download MP4</a></div><video controls playsinline preload="metadata" ${filmPoster ? 'poster="' + (releaseUrl("vault.webp") || filmPoster) + '"' : ""} aria-label="AI Hunter game teaser"><source src="${video}" type="video/mp4"></video></section>` : ""}
  <section id="production" ${productionFrames || media.length ? "" : "hidden"}><div class="sect-title"><h2>Frames and design keys</h2><span id="count"></span></div>${productionFrames ? '<div class="production-grid">' + productionFrames + "</div>" : ""}<div class="frame-grid" id="selections"></div><div id="own-selects"></div></section>
  <section id="sequence"><div class="sect-title"><h2>The handoff</h2><span>Sequence / 48 sec</span></div><div class="sequence-layout"><div class="cast-rail"><h3>Who has the core?</h3><div><strong>Iri</strong><span>Courier / skimmer</span></div><div><strong>Moss</strong><span>Dock worker / cargo rig</span></div><div><strong>Fen</strong><span>Ferry pilot / hydrofoil</span></div></div><div class="chapters">${chapters.map((c, i) => `<details class="chapter" ${i === 0 ? "open" : ""}><summary><time>${c.range}s</time><strong>${c.title}</strong></summary><p>${c.note} <a href="/?shot=${c.shot}">Shot directions</a></p></details>`).join("")}</div></div></section>
  <section id="influences"><div class="sect-title"><h2>Visual references</h2><span>Official trailers</span></div><div class="source-grid">${sources.map((s) => `<a class="source-tile" href="https://www.youtube.com/watch?v=${s.id}${s.time ? "&t=" + s.time + "s" : ""}" target="_blank" rel="noreferrer"><div class="poster"><img loading="lazy" src="https://i.ytimg.com/vi/${s.id}/maxresdefault.jpg" alt="${s.title} official trailer thumbnail"><span class="play-mark" aria-hidden="true">▶</span></div><div class="source-info"><small>${s.focus}</small><h3>${s.title}</h3><p>${s.note}</p><span class="source-studio">${s.studio}</span></div></a>`).join("")}</div><div class="artist-links"><a href="https://www.instagram.com/tiffaniemangart/" target="_blank" rel="noreferrer">Tiffanie Mang’s color studies</a><a href="https://www.instagram.com/hoekstraart/" target="_blank" rel="noreferrer">Get Jiro! art direction</a><a href="https://www.rockstargames.com/VI" target="_blank" rel="noreferrer">GTA VI street life</a></div></section>
  <div class="board-split"><section id="palette"><div class="sect-title"><h2>Harbor palette</h2></div><p class="palette-note">Warm windows mark the living harbor. The machine replays its memory in cyan. A cobalt stripe lets the player follow the core between hands.</p><div class="palette-ribbon" aria-hidden="true">${colorBar}</div><div class="color-grid">${f.palette.map((c) => `<div><i style="background:${/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : "#111111"}"></i><b>${esc(c.name)}</b><small>${esc(c.hex)}</small></div>`).join("")}</div></section>
  <section><div class="sect-title"><h2>Sound &amp; movement</h2></div><div class="soundcard"><span class="overline">${releaseUrl("harbor-mix.m4a") ? "Final mix / 150 BPM" : "Original rhythm study / 144 BPM"}</span><h3>Two knocks in the crowd.</h3><p>Iri’s mirror rings twice. A seller copies it with her ladle. Across the water, the crowd picks up the rhythm. The bass drops out for the throw and returns under Moss’s catch.</p>${releaseUrl("harbor-mix.m4a") ? '<audio controls preload="none" aria-label="The wake, ladle and crowd from the final mix" src="/film/harbor-mix.m4a"></audio>' : '<button id="pulse" type="button" aria-pressed="false">Play rhythm study</button>'}</div>${filmPoster ? '<details class="prop-study"><summary>Inspect the quest drum</summary><p>Its cobalt stripe stays visible as Iri passes the drum to Moss. Drag the model or use the left and right arrow keys.</p><div class="core-stage" id="prop-stage"></div></details>' : ""}</section></div>
  <section class="print-treatment"><h1>${esc(f.title)}</h1><h2>${esc(f.mission)}</h2><p>48 seconds · 9:16 · Original game teaser</p><h3>Story</h3><p>${esc(f.treatment)}</p><h3>Look and sound</h3><p>${esc(f.look)}</p><p>${esc(f.sound)}</p><h3>References</h3>${sources.map((x) => `<p><b>${esc(x.title)}</b> · ${esc(x.focus)}. ${esc(x.note)}</p>`).join("")}<div class="print-colors">${f.palette.map((c) => `<span style="border-top:10px solid ${c.hex}">${esc(c.name)}</span>`).join("")}</div></section>
  <footer><span>AI Hunter · Bhavani Kalisetty</span><div>${pdf ? '<a class="btn small" href="' + pdf + '" download>Download treatment</a>' : '<button class="small" type="button" id="print-treatment">Print treatment</button>'}${making ? '<a class="btn small" href="' + making + '" download>Download making-of</a>' : ""}${releaseUrl("production-log.json") ? '<a href="/film/production-log.json" download>Download prompts &amp; take notes</a>' : ""}<a href="/?shot=s04">Open the hound pilot</a></div></footer></div>
  <dialog id="still-view" aria-label="Production still"><form method="dialog"><button aria-label="Close image">Close</button></form><img alt=""><p></p></dialog>`;
  const viewer = document.getElementById("still-view");
  root.querySelectorAll("[data-still]").forEach((button) =>
    button.addEventListener("click", () => {
      const image = viewer.querySelector("img");
      image.src = button.dataset.still;
      image.alt = button.querySelector("img").alt;
      viewer.querySelector("p").textContent =
        button.querySelector("strong").textContent;
      viewer.showModal();
    }),
  );
  document.querySelectorAll(".poster img").forEach((im) => {
    im.addEventListener("error", () => {
      im.hidden = true;
    });
  });
  const selections = document.querySelector("#selections");
  const count = media.length + filmStills.length;
  document.querySelector("#count").textContent = count
    ? count + (count === 1 ? " select" : " selects")
    : "";
  const display = (host, m, url) => {
    const fig = document.createElement("figure");
    const el = document.createElement(m.kind === "video" ? "video" : "img");
    if (m.kind === "video") {
      el.controls = true;
      el.playsInline = true;
      el.preload = "metadata";
    } else el.alt = m.title;
    el.src = url;
    const label = document.createElement("figcaption");
    label.textContent = [m.shot, m.provider, m.title]
      .filter(Boolean)
      .join(" · ");
    fig.append(el, label);
    host.append(fig);
  };
  for (const m of media)
    if (/^\/board\/media\/[a-zA-Z0-9_.-]+$/.test(m.file))
      display(selections, m, m.file);
  let stop;
  const btn = document.querySelector("#pulse");
  if (btn) btn.onclick = () => {
    if (stop) {
      stop();
      return;
    }
    btn.textContent = "Stop rhythm study";
    btn.setAttribute("aria-pressed", "true");
    stop = playPulse(() => {
      stop = null;
      btn.textContent = "Play rhythm study";
      btn.setAttribute("aria-pressed", "false");
    });
  };
  window.addEventListener("pagehide", () => stop?.(), { once: true });
  document
    .querySelector("#print-treatment")
    ?.addEventListener("click", () => window.print());
  const propStudy = document.querySelector(".prop-study");
  propStudy?.addEventListener("toggle", () => {
    if (propStudy.open && !propStudy.querySelector("core-view")) {
      document
        .getElementById("prop-stage")
        .append(document.createElement("core-view"));
      loadCore();
    }
  });
  loadCore();
  try {
    const id = await get("prefs", "huntBoardProject");
    const p = id ? await get("projects", id) : null;
    const locals = p
      ? [...p.assets, ...p.takes].filter((a) => a.boardPin && a.blob)
      : [];
    if (locals.length) {
      document.getElementById("production").hidden = false;
      const local = document.querySelector("#own-selects");
      local.innerHTML =
        '<h3>Selections on this device</h3><div class="frame-grid"></div>';
      const grid = local.lastElementChild;
      for (const a of locals) {
        display(
          grid,
          {
            title: a.name || a.label,
            provider: a.provider || a.source || "Seedance",
            kind: a.kind === "image" ? "image" : "video",
            shot: a.shot,
          },
          await src(a),
        );
      }
    }
  } catch {
    /* The published board also works without browser storage. */
  }
}
start().catch(() => {
  root.innerHTML =
    '<p class="loading">The board could not load. <a href="/moodboard">Reload</a> or <a href="/">open the studio</a>.</p>';
});
