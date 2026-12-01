import { siteHeader, projectUrl, editorUrl } from "./site-nav.js";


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
    .map(v=>`<option ${v===(draft.ratio||"9:16")?"selected":""}>${v}</option>`).join("");
  const saved = projects.filter(q=>!isBlankProject(q));
  return `${siteHeader("create")}<main class="creator"><header class="creator-intro"><div><h1>Workflow builder</h1><p>Edit your own footage, generate a film with AI, or cut the two together.</p></div><button class="nav-utility" data-action="connections">Connections</button></header>
  <div class="creator-grid"><section class="brief-panel"><h2>Start a project</h2><form id="create-film"><label class="create-label" for="idea">What happens in your film?</label>
  <textarea name="brief" id="idea" placeholder="Describe the characters, setting and action." maxlength="24000" required>${safe(draft.brief||"")}</textarea>
  <div class="brief-attachments" id="moodboard-files"><strong>Moodboard references</strong><button type="button" data-action="draft-attach">Attach images or videos</button><ul id="brief-references" aria-live="polite"></ul></div>
  <label class="creator-field"><span>Visual direction <small>(optional)</small></span><input name="inspiration" value="${safe(draft.inspiration||"")}" placeholder="A film, a color palette, a camera move…"></label>
  <div class="brief-attachments" id="source-footage"><strong>Your footage <small>(optional)</small></strong><button type="button" data-action="draft-footage">Add recorded clips</button><ul id="brief-footage" aria-live="polite"></ul></div>
  <label class="creator-field"><span>Working title <small>(optional)</small></span><input name="title" maxlength="180" value="${safe(draft.title||"")}" placeholder="Untitled film"></label>
  <div class="format-row"><label class="creator-field"><span>Aspect ratio</span><select name="ratio">${options}</select></label><label class="creator-field"><span>Runtime in seconds</span><input type="number" name="duration" min="4" max="180" step="1" required value="${safe(draft.duration||48)}"></label></div>
  <button type="submit" class="primary create-submit">Create project</button></form></section>
  <article class="featured-project"><a class="feature-art" href="${projectUrl}" aria-label="View the AI Hunter project"><img src="/pier-nine/fight.webp" alt="Tala turns on the rain-soaked roof to face the marshal"></a><div class="feature-copy"><p class="feature-spec">35 seconds · Vertical game trailer</p><h2>AI Hunter</h2><p class="feature-subtitle">Catch the Uranium</p><p>Three rebels steal the core that powers an AI-ruled city. Follow the project from the first test at the training hall to the final ferry shot.</p><div class="feature-links"><a href="${projectUrl}">View project</a><a href="${editorUrl}">Edit shot list</a></div></div></article></div>
  <section class="library"><header class="library-head"><div><h2>Saved projects</h2><p>Your edits and imported projects stay in this browser.</p></div><button data-action="importproj">Import project</button></header>
  ${saved.length?'<div class="recent-list">'+saved.map(q=>`<button data-action="openproj" data-id="${safe(q.id)}"><span><b>${safe(q.film.title)}</b><small>${safe(q.film.ratio)} · ${safe(q.film.duration)} seconds · ${q.film.shots.length} shots</small></span><span class="open-label">Open</span></button>`).join("")+"</div>":'<p class="library-empty">Create a project or open the AI Hunter shot list to save your first copy.</p>'}</section></main>`;
}
