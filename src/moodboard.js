import { asset, escape, external, mount, photo, playButton } from './film-page.js';
import { editorUrl } from './site-nav.js';
import { references } from './film-references.js';

function printCard(source, index, label, position) {
  const [file, caption] = references[source].frames[index];
  return `<button type="button" class="print-card ${position}" data-source="${source}" data-index="${index}" aria-label="View ${escape(caption)}"><span>${photo(file,caption,false)}</span><small>${label}</small></button>`;
}
const mainFrames = ['rain-alley','jiro-colors','saber-reference','gta-street','scale-1'];
const referenceCards = references.map((source, i) => {
  const index = source.frames.findIndex(([name]) => name === mainFrames[i]);
  return `<article class="reference"><button class="reference-print" type="button" data-source="${i}" data-index="${index}" aria-label="Browse ${escape(source.title)} frames">${photo(...source.frames[index])}</button><h3>${source.title}</h3><p>${source.note}</p><button class="quiet-link" type="button" data-source="${i}" data-index="${index}">View ${source.frames.length} frames</button></article>`;
}).join('');
const story = [
  ['direct-grip','Kit’s orange glove closes around the amber core','The theft','Kit lifts the core inside the training hall. Bo waits outside in the rain. Tala misses the door and pulls herself onto the roof.'],
  ['fight','Tala faces the marshal on the moving sedan','The chase','The marshal takes a shortcut over the bridge and lands above Bo. Kit passes Tala a saber through the opposite window. More hunters open fire. Bo swerves and the car rolls.'],
  ['pilot-catch','The pilot holds the satchel on the ferry','The escape','A dockworker holds the awning as the crew runs past. Kit throws the bag to the ferry pilot. She catches it alone. All three rebels sprint aboard.']
];
mount('moodboard', `<section class="poster" aria-labelledby="film-title">
  ${printCard(0,1,'Blade Runner 2099','print-sky')}${printCard(0,2,'Blade Runner 2099','print-alley')}${printCard(1,4,'Get Jiro!','print-city')}${printCard(2,0,'KPop Demon Hunters','print-stage')}${printCard(4,0,'Scale study','print-scale')}
  <div class="poster-type"><p class="kicker">A game trailer by Bhavani Kalisetty</p><h1 id="film-title">AI HUNTER<span>Catch the Uranium</span></h1><p class="logline">AI rules the city. Three rebels steal the uranium that powers its data center.</p>${playButton('Watch trailer <span class="duration">0:35</span>')}</div>
  </section>
  <section class="page-width story-spread" id="changes"><div class="director-note"><p class="kicker">Director’s treatment</p><h2>Inside the game</h2><p>I was watching dystopian shows while everyone talked about AI taking over and GTA VI. I pictured a game where AI already ruled and humans played to feed it training data. What could three players steal that the AI would miss?</p><p>An early cut put the uranium on a racetrack. I moved it inside the AI’s training hall. Now the rebels could steal the fuel that kept the computers running. The mechanical dog gave way to a marshal who knew a shortcut.</p><p>I chose sculpted faces and the painted shadows I liked in <i>Get Jiro!</i>. Rain catches the headlights like it does in my <i>Blade Runner</i> references. Bo’s yellow jacket, Kit’s cyan hair and Tala’s magenta jacket let me follow the three of them through the dark.</p><details class="early-studies"><summary>See the early game studies</summary><figure>${photo('early-hud','Early game banner reading Steal the Uranium')}<figcaption>The first mission prompt</figcaption></figure><figure>${photo('early-hound','Metal hound in an early rain-soaked street study')}<figcaption>The original pursuer</figcaption></figure><figure>${photo('early-clock','Tala and Bo at the clock in the early rink sequence')}<figcaption>The rink that became the training hall</figcaption></figure></details></div>
  <div class="story-scenes" id="sequence">${story.map(([file,alt,title,copy])=>`<figure><div class="scene-image">${photo(file,alt)}</div><figcaption><h3>${title}</h3><p>${copy}</p></figcaption></figure>`).join('')}</div></section>
  <section class="page-width reference-section" id="references"><div class="section-title"><h2>On my moodboard</h2><a class="quiet-link noprint-attach" href="${editorUrl}&amp;view=moodboard">Attach images or videos to your copy</a></div><div class="references">${referenceCards}</div></section>
  <section id="pinned" hidden class="page-width reference-section"><h2>Saved selections</h2><div class="pins" id="pin-grid"></div></section>
`);

const gallery = document.createElement('dialog');
gallery.className = 'viewer gallery';
gallery.setAttribute('aria-labelledby','gallery-title');
gallery.innerHTML = `<div class="viewer-bar"><strong id="gallery-title"></strong><button type="button" data-dismiss>Close</button></div><div class="gallery-image"><img alt=""></div><div class="gallery-bottom"><div aria-live="polite"><strong class="gallery-caption"></strong><small class="gallery-credit"></small></div><nav aria-label="Reference frames"><button type="button" data-step="-1">Previous</button><span class="frame-count"></span><button type="button" data-step="1">Next</button></nav></div>`;
document.body.append(gallery);
let source = references[0], frame = 0;
function showFrame() {
  const [file, caption] = source.frames[frame];
  const image = gallery.querySelector('img');
  image.src = asset(file); image.alt = caption;
  gallery.querySelector('.gallery-caption').textContent = caption;
  gallery.querySelector('.frame-count').textContent = `${frame + 1} / ${source.frames.length}`;
}
function step(change) { frame = (frame + change + source.frames.length) % source.frames.length; showFrame(); }
document.addEventListener('click', event => {
  const button = event.target.closest('[data-source]');
  if (!button) return;
  source = references[Number(button.dataset.source)]; frame = Number(button.dataset.index);
  gallery.querySelector('#gallery-title').textContent = source.title;
  gallery.querySelector('.gallery-credit').innerHTML = [source.link ? external(source.credit, source.link) : source.credit, ...(source.artists || []).map(([name,url])=>external(name,url))].join(' · ');
  showFrame(); gallery.showModal();
});
gallery.addEventListener('click', event => {const button = event.target.closest('[data-step]'); if (button) step(Number(button.dataset.step));});
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); step(event.key === 'ArrowLeft' ? -1 : 1); }
});
if (location.hash === '#making') location.replace('/making-of');
else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
import('./film-pins.js');
