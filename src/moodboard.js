import "./style.css";
import "./art-direction.css";
import "./moodboard.css";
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
  root.innerHTML = `<header class="board-bar"><a href="/" class="brand-link">Takecraft<span>/</span></a><nav aria-label="Board sections"><a href="#influences">References</a><a href="#sequence">Sequence</a><a href="#production">Frames</a></nav><a class="studio-link" href="/">Open studio ↗</a></header>
  <div class="board-page"><section class="board-lead"><div class="lead-text"><p class="overline">AI HUNTER &nbsp; / &nbsp; DIRECTOR’S MOODBOARD</p><h1>STEAL THE<br><em>URANIUM.</em></h1><p>Every run teaches the harbor AI how to catch Iri. On this run she throws the prize to someone else. The player goes with it.</p><div class="specs"><span>9:16</span><span>48 seconds</span><span>3 playable hunters</span></div></div><div class="core-stage"><core-view></core-view><div class="core-legend"><span>QUEST DRUM · MATERIAL STUDY</span><span>DRAG TO TURN</span></div></div></section>
  <section id="influences"><div class="sect-title"><h2>Visual references</h2><span>Publisher trailers</span></div><div class="source-grid">${sources.map((s) => `<a class="source-tile" href="https://www.youtube.com/watch?v=${s.id}&t=${s.time}s" target="_blank" rel="noreferrer"><div class="poster"><img src="https://i.ytimg.com/vi/${s.id}/maxresdefault.jpg" alt="${s.title} official trailer thumbnail"><span class="play-mark" aria-hidden="true">▶</span></div><div class="source-info"><small>${s.focus}</small><h3>${s.title} ↗</h3><p>${s.note}</p></div></a>`).join("")}</div><p class="source-note">The artists’ color studies informed the palette. <a href="https://www.instagram.com/tiffaniemangart/" target="_blank" rel="noreferrer">Tiffanie Mang ↗</a> &nbsp; <a href="https://www.instagram.com/hoekstraart/" target="_blank" rel="noreferrer">Get Jiro! art direction ↗</a> &nbsp; <a href="https://www.rockstargames.com/VI" target="_blank" rel="noreferrer">GTA VI · street life ↗</a></p></section>
  <section><div class="sect-title"><h2>Harbor palette</h2></div><div class="color-grid">${f.palette.map((c) => `<div><i style="background:${/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : "#111111"}"></i><b>${esc(c.name)}</b><small>${esc(c.hex)}</small></div>`).join("")}</div></section>
  <div class="board-split"><section id="sequence"><div class="sect-title"><h2>The hunt</h2></div>${chapters.map((c, i) => `<details class="chapter" ${i === 0 ? "open" : ""}><summary><time>${c.range}s</time><strong>${c.title}</strong></summary><p>${c.note}</p></details>`).join("")}</section>
  <section><div class="sect-title"><h2>Sound & movement</h2></div><div class="soundcard"><span class="overline">ORIGINAL RHYTHM STUDY · 144 BPM</span><h3>Two knocks in the crowd.</h3><p>Iri’s mirror rings twice. A seller copies it with her ladle. Across the water, the crowd picks up the rhythm. The bass falls out for the throw and returns under Moss’s catch.</p><button id="pulse" type="button" aria-pressed="false">▶ Play rhythm study</button></div><p class="source-note">Sculpted faces, shaped hair and clear silhouettes. Hold the wide angle through contact. Put the crowd in focus when control changes hands.</p></section></div>
  <section id="production"><div class="sect-title"><h2>Production frames</h2><span id="count"></span></div><div class="frame-grid" id="selections"></div><div id="own-selects"></div></section>
  <section class="print-treatment"><h1>${esc(f.title)}</h1><h2>${esc(f.mission)}</h2><p>48 seconds · 9:16 · Original game teaser</p><h3>Story</h3><p>${esc(f.treatment)}</p><h3>Look and sound</h3><p>${esc(f.look)}</p><p>${esc(f.sound)}</p><h3>References</h3>${sources.map((x) => `<p><b>${esc(x.title)}</b> · ${esc(x.focus)}. ${esc(x.note)}</p>`).join("")}<div class="print-colors">${f.palette.map((c) => `<span style="border-top:10px solid ${c.hex}">${esc(c.name)}</span>`).join("")}</div></section>
  <footer><button class="small" type="button" id="print-treatment">Print one-page treatment</button><span>AI Hunter · Bhavani Kalisetty</span><a href="/?shot=s04">Open the hound pilot in studio ↗</a></footer></div>`;
  document.querySelectorAll(".poster img").forEach((im) => {
    im.addEventListener("error", () => {
      im.hidden = true;
    });
  });
  const selections = document.querySelector("#selections");
  document.querySelector("#count").textContent = media.length
    ? media.length + " published"
    : "Awaiting first select";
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
  if (!selections.children.length)
    selections.innerHTML =
      '<p class="empty-frame">First study: Iri slides beneath the hound while the seller catches a falling bowl. Approved Seedream frames and Seedance takes will appear here.</p>';
  let stop;
  const btn = document.querySelector("#pulse");
  btn.onclick = () => {
    if (stop) {
      stop();
      return;
    }
    btn.textContent = "■ Stop study";
    btn.setAttribute("aria-pressed", "true");
    stop = playPulse(() => {
      stop = null;
      btn.textContent = "▶ Play rhythm study";
      btn.setAttribute("aria-pressed", "false");
    });
  };
  window.addEventListener("pagehide", () => stop?.(), { once: true });
  document.querySelector("#print-treatment").onclick = () => window.print();
  loadCore();
  try {
    const id = await get("prefs", "huntBoardProject");
    const p = id ? await get("projects", id) : null;
    const locals = p
      ? [...p.assets, ...p.takes].filter((a) => a.boardPin && a.blob)
      : [];
    if (locals.length) {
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
