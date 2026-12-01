import { brand, filmPoster, posterAlt } from "./release.js";
import { sources } from "./references.js";

const draftKey = "takecraft-creator-draft-v1";

export function readDraft() {
  try {
    return JSON.parse(localStorage.getItem(draftKey)) || {};
  } catch {
    return {};
  }
}

export function storeDraft(form) {
  try {
    if (form)
      localStorage.setItem(
        draftKey,
        JSON.stringify(Object.fromEntries(new FormData(form))),
      );
    else localStorage.removeItem(draftKey);
  } catch {
    // The editor still works if the browser blocks localStorage.
  }
}

export function isBlankProject(q) {
  if (!q || q.film.title !== "Untitled film") return false;
  const f = q.film;
  return (
    ![
      f.brief,
      f.mission,
      f.look,
      f.sound,
      f.treatment,
      f.continuity,
      q.summary,
    ].some(Boolean) &&
    ![
      f.shots,
      f.cast,
      f.palette,
      f.references,
      q.assets,
      q.tracks,
      q.takes,
      q.notes,
    ].some((list) => list?.length)
  );
}

export function creatorPage(projects, draft, safe) {
  const options = ["9:16", "16:9", "1:1", "3:4", "4:3"]
    .map(
      (v) =>
        `<option ${v === (draft.ratio || "9:16") ? "selected" : ""}>${v}</option>`,
    )
    .join("");
  const featuredArt = filmPoster
    ? `<img class="featured-still" src="${filmPoster}" alt="${safe(posterAlt)}">`
    : `<div class="influence-strip" aria-label="Official trailer references">${sources.map((s) => `<div><img src="https://i.ytimg.com/vi/${s.id}/maxresdefault.jpg" alt=""><span>${safe(s.title)}</span></div>`).join("")}</div>`;
  const meaningful = projects.filter((q) => !isBlankProject(q));
  return `<header class="create-nav"><div class="create-nav-inner"><a href="/" aria-label="Takecraft home">${brand}</a><nav aria-label="Studio navigation"><a class="current" href="/" aria-current="page">Create</a><a href="/moodboard">Moodboard</a></nav><button class="nav-utility" data-action="connections">Connections</button></div></header>
  <main class="creator"><div class="creator-intro"><h1>Create a film<span>.</span></h1><p>Start with a brief. Build a shot list, generate takes and cut them to sound.</p></div>
  <div class="creator-grid"><section class="brief-panel"><div class="panel-cap"><span class="cap-line"></span> Film brief</div>
  <form id="create-film"><label class="create-label" for="idea">What happens in your film?</label><textarea name="brief" id="idea" placeholder="A night courier hears her missing sister’s voice on the last ferry…" maxlength="24000" required>${safe(draft.brief || "")}</textarea>
  <label class="creator-field"><span>Working title <small>(optional)</small></span><input name="title" value="${safe(draft.title || "")}" maxlength="180" placeholder="Untitled film"></label>
  <div class="format-row"><label class="creator-field"><span>Aspect ratio</span><select name="ratio">${options}</select></label><label class="creator-field"><span>Runtime in seconds</span><input type="number" name="duration" min="4" max="180" step="1" required value="${safe(draft.duration || 48)}"></label></div>
  <button type="submit" class="primary create-submit">Create project</button></form></section>
  <a class="featured-project" href="/moodboard" aria-label="Explore the AI Hunter example moodboard"><div class="feature-art">${featuredArt}</div><div class="feature-copy"><div class="feature-spec"><span>${filmPoster ? "Game teaser" : "Trailer references"}</span><span>9:16 / 48 SEC</span></div><h2>AI HUNTER</h2><p>Three hunters pass the stolen core through a harbor that remembers every run.</p><span class="feature-action">Explore the moodboard</span></div></a></div>
  <section class="library"><div class="library-head"><div><h2>Your projects</h2><p>Saved in this browser.</p></div><button data-action="importproj">Import project</button></div>${meaningful.length ? '<div class="recent-list">' + meaningful.map((q) => `<button data-action="openproj" data-id="${safe(q.id)}"><span class="project-icon" aria-hidden="true">▤</span><span><b>${safe(q.film.title)}</b><small>${safe(q.film.ratio)} · ${safe(q.film.duration)} seconds · ${q.film.shots.length} shots</small></span><span class="open-label">Open</span></button>`).join("") + "</div>" : '<p class="library-empty">Your first project will appear here. You can also import a Takecraft project package.</p>'}</section></main>`;
}
