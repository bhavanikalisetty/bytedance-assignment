import { escape, mount, photo, playButton } from './film-page.js';
import { editorUrl } from './site-nav.js';
import { projectRecord as log } from './production-record.js';
import production from './pier-nine-production.json';

const stills = [
  ['direct-grip','Kit lifts the amber core'],['kit','Kit boards the sedan'],['crew-reaction','Kit, Tala and Bo'],
  ['quay','The marshal drops from the bridge toward Bo’s car'],['exchange','Tala takes the hilt'],['fight','Tala on the wet roof'],
  ['rollover','The sedan rolls'],['locals','A dockworker holds the awning'],['pilot-catch','The ferry pilot catches the bag'],['ferry','The ferry leaves the quay']
];
function sequence(shot,i) {
  const times=shot.windows.match(/\d+\.\d+/g).map(Number);
  const [start,end]=[times[0],times.at(-1)];
  return `<article id="sequence-${i+1}" class="sequence-row"><figure>${photo(...stills[i])}</figure><div><span class="sequence-time">${start.toFixed(2)} to ${end.toFixed(2)} s</span><h3>${escape(shot.name)}</h3><p>${escape(shot.edit)}</p><div class="sequence-actions">${playButton('Play sequence',{start,end,style:'clip-link'})}<details><summary>Prompt and controls</summary><p>${escape(shot.controls || 'Text only')}</p><pre>${escape(shot.prompt)}</pre></details></div></div></article>`;
}
mount('project/ai-hunter', `<article class="page-width process dossier">
  <header class="project-intro"><div><p class="kicker">Game trailer by Bhavani Kalisetty</p><h1>AI Hunter</h1><p class="subtitle">Catch the Uranium</p><p>Three rebels steal the fuel that powers an AI-ruled city. A marshal takes a shortcut to their getaway car. Their last way out is a ferry across the harbor.</p><div class="project-actions">${playButton('Watch trailer <span class="duration">0:35</span>')}<a class="quiet-link" href="${editorUrl}">Open editable shot list</a></div></div><figure>${photo('fight','Tala faces the marshal on the rain-soaked roof',false)}</figure></header>
  <div class="work-columns"><section><h2>How the story changed</h2><p>The first studies put a quest banner and a mechanical hound beside a racetrack. I kept the crew colors and comic-book introductions. I moved the core inside the training hall so the crew had a reason to go there. A dockworker and a ferry pilot gave the city’s residents a part in the escape.</p><a class="quiet-link" href="/moodboard">See the original references</a></section>
  <section><h2>How we made the cut</h2><p>We compared two ways to open, then reviewed the chase one take at a time. The final edit draws on ${log.heistUsed} of ${log.heistReturned} returned Seedance takes. I checked Kit’s hair, the handoff outside the window and who reached the ferry first. Codex cut the picture and mixed the instrumental and effects.</p><a class="quiet-link" href="/making-of">Read the making-of and request log</a></section></div>
  <section class="sequence-list"><header class="section-title"><h2>The final cut</h2><p>10 sequences · 1080 × 1920 · 24 fps</p></header>${production.shots.map(sequence).join('')}</section></article>`);
