import "@fontsource-variable/dm-sans";
import "./pier-nine.css";
import production from "./pier-nine-production.json";

const assets = "/pier-nine/";
const still = (name, alt, extra = "") => `<img src="${assets}${name}.webp" alt="${alt}" ${extra}>`;
const html = (value) => String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const sources = [
  { title: "KPop Demon Hunters", credit: "Sony Pictures Animation · Netflix", url: "https://www.youtube.com/watch?v=AzCAwdp1uIQ", images: [["kpop-group","Three dancers drop to different heights in front of a stadium crowd"],["kpop-crowd","Three concertgoers lean into the same cheer"]], note: "At 0:06 the three performers move on one count. At 1:22 the cut finds three fans leaning together. Kit and Tala share the saber handoff in one frame. Later, a porter gets his own decision to make." },
  { title: "Blade Runner 2099", credit: "Prime Video", url: "https://www.youtube.com/watch?v=vfTiEyJTcjU", images: [["blade-street","Pedestrians cross a car’s headlights in a wet industrial street"],["blade-workroom","A figure passes between occupied worktables and a backlit wall of drawers"]], note: "Bhavani picked the headlamps in the rain and the people working in silhouette. The blue sedan passes occupied, amber-lit stalls. Through the windscreen, the hunter cuts across both lanes of light." },
  { title: "Get Jiro!", credit: "Adult Swim · Color studies supplied by Bhavani", url: "https://www.youtube.com/watch?v=n2QmYdw9aJk", artists: true, images: [["jiro-counter","Sunlight cuts across an illustrated kitchen counter"],["jiro-city","A figure leans over an edge against an orange city sky"]], note: "A band of sunlight can describe a whole counter. The supplied color script and city layouts gave each space a readable shape. In our harbor, warm shop arches separate the two levels of the chase." },
  { title: "Grand Theft Auto VI", credit: "Rockstar Games · Trailer 2", url: "https://www.rockstargames.com/newswire/article/3928aaa9471o3a/grand-theft-auto-vi-watch-trailer-2-now", images: [["gta-street","A neighborhood seen from a roof with traffic on the street below"],["gta-life","A performer and clubgoers under stage lights"]], note: "Bhavani described hearing music from a vehicle as it passes. The point was distance. Rain lands close on the car roof, the market slips behind it, and the crew’s boots ring against the steel ferry ramp." }
];

const studies = [
  ["saber-reference","KPop Demon Hunters","The weapon reads in silhouette from hand to curved tip."],
  ["saber-sweep","KPop Demon Hunters","The bright edge stays legible through the swing."],
  ["blade-sun","Blade Runner 2099","Two vehicles cross the sun at different depths."],
  ["blade-towers","Blade Runner 2099","A single small craft gives the offshore towers their scale."],
  ["blade-water","Blade Runner 2099","A city’s light barely reaches the blue water."],
  ["blade-interior","Blade Runner 2099","A cold monitor holds the eye in a room of yellow panels."],
  ["jiro-alley","Get Jiro!","Street cables lead into a single lit window."],
  ["jiro-shaft","Get Jiro!","Repeating landings draw the eye up a shaft."],
];
const revisions = [
  {old:"early-hud", oldAlt:"The old HARBOR AI training replay title card", current:"direct-grip", currentAlt:"Kit takes the amber core", title:"Put the objective in Kit’s hand", text:"The training replay and quest banners covered the action. Bhavani moved the theft inside the AI training hall. Kit takes the core, zips it into his bag and carries it to the ferry."},
  {old:"early-hound", oldAlt:"Earlier mechanical hound with an awkward rear leg", current:"strike", currentAlt:"The human-faced marshal reaches the sedan", title:"Give the pursuer a move", text:"A mechanical dog with a broken leg silhouette gave the crew little to react to. The marshal jumps from the bridge, catches the front corner of the moving sedan and climbs toward Tala. Her saber knocks him into the flooded street."},
  {old:"saber-reference", oldAlt:"A long curved energy blade in the supplied KPop Demon Hunters reference", current:"saber", currentAlt:"Tala with a fully expanded blue crescent over the windshield", oldLabel:"Blade reference · Netflix", title:"Let the saber fill the frame", text:"The compact hilt fits through the window. Once Tala has it outside, an icy blue blade opens to the length of her body. The bright outer curve stays visible against the wet metal."},
  {old:"early-clock", oldAlt:"An earlier skate sequence under a giant clock with a floating brass piece", current:"exchange", currentAlt:"Kit passes the saber up to Tala", title:"Show where the saber came from", text:"A brass board appeared halfway through the clock-tower test. In this cut the hilt rides inside the car. Kit passes it through the window and Tala takes it on the roof."},
  {old:"guided-grip", oldAlt:"First-frame guided version of the amber core pickup", current:"direct-grip", currentAlt:"The text-only version of Kit lifting the core", title:"Let Seedance invent the opening", text:"Both four-second tests used the same written prompt. The Seedream starting frame gave the street richer detail. Bhavani preferred the grip, rain, training hall and pursuing figure in the text-only take. We cut away before its door closed by itself.", compare:true}
];
const beats = [
  ["bo","Bo","Waits with the engine running."],["kit","Kit","Gets the core into the car."],["exchange","Tala","Takes the saber on the roof."],["rollover","The quay","The second wave ends the drive."],["locals","The dockworkers","Hold the curtain until the last runner clears it."],["ferry","The ferry","The lights answer from across the water."]
];
const figure = ([file,alt]) => still(file,alt,'loading="lazy" decoding="async"');
const movieButton = (label="Watch trailer") => `<button class="watch" data-movie="AI-Hunter-Pier-Nine.mp4?cut=catch-the-uranium"><span aria-hidden="true">▶</span>${label}</button>`;
document.querySelector("#direction").innerHTML = `
<header class="site-head"><div class="wrap head-inner"><a class="wordmark" href="/">Takecraft</a><nav aria-label="Studio"><a href="/">Create a film</a><a href="/moodboard" aria-current="page">Moodboard</a></nav></div></header>
<div class="wrap">
  <section class="lead" id="film" aria-labelledby="title">
    <div class="lead-copy"><p class="eyebrow">Director’s moodboard</p><h1 id="title">AI Hunter</h1><h2>Catch the Uranium</h2><p class="logline">Kit steals the core. Bo has the car moving before Tala can get inside. At the end of the quay, a ferry full of people is waiting in the dark.</p>
    ${movieButton()}<div class="spec">Game teaser <span>·</span> 35 seconds <span>·</span> 9:16</div></div>
    <button class="triptych" data-movie="AI-Hunter-Pier-Nine.mp4?cut=catch-the-uranium" aria-label="Play AI Hunter: Catch the Uranium with sound">${still("kit","Kit with the wet amber core")}${still("fight","Tala confronts the hunter on the car roof")}${still("ferry","The crew escapes on the ferry")}</button>
  </section>
  <nav class="chapters" aria-label="Moodboard sections"><a href="#references">References</a><a href="#changes">What changed</a><a href="#sequence">The sequence</a><a href="#making">Making of</a></nav>
  <section class="board-section" id="references"><div class="section-head"><h2>References</h2><p>The images Bhavani brought to the cut, and where their influence shows up on screen.</p></div>
  <div class="ref-grid">${sources.map(s=>`<article class="ref"><a class="ref-visual" href="${s.url}" target="_blank" rel="noreferrer" aria-label="Open ${s.title} source">${s.images.map(figure).join("")}</a><h3><a href="${s.url}" target="_blank" rel="noreferrer">${s.title}<span class="arrow" aria-hidden="true">↗</span></a></h3><small>${s.credit}${s.artists?' · <a href="https://www.instagram.com/tiffaniemangart/" target="_blank" rel="noreferrer">Tiffanie Mang ↗</a> · <a href="https://www.instagram.com/hoekstraart/" target="_blank" rel="noreferrer">Hoekstra ↗</a>':''}</small><p>${s.note}</p></article>`).join("")}</div></section>
  <details class="more-studies"><summary>More frames from Bhavani’s reference board</summary><div class="study-grid">${studies.map(([f,source,caption])=>`<figure>${figure([f,caption])}<figcaption><b>${source}</b>${caption}</figcaption></figure>`).join("")}</div></details>
  <section class="board-section" id="changes"><div class="section-head"><h2>What changed</h2><p>The specific takes and gestures Bhavani asked us to revisit.</p></div>
  <article class="handoff-study"><div><h3>Pass it out the window</h3><p>The first pass made the hilt travel through the roof. The marshal climbs the driver’s side above Bo. Kit reaches out of the opposite passenger window with the hilt. Tala takes it over that edge and turns across the roof to fight.</p></div><figure>${figure(["roof-error","Rejected close-up of a saber passing through the roof panel"])}<figcaption>Rejected handoff</figcaption></figure><figure>${figure(["handoff-study","Four consecutive stages of the corrected handoff outside the passenger window"])}<figcaption>Replacement Seedance take</figcaption></figure></article>
  <div class="revision-grid">${revisions.map(r=>`<article class="revision"><div class="pair"><figure>${figure([r.old,r.oldAlt])}<figcaption>${r.oldLabel||"Earlier take"}</figcaption></figure><figure>${figure([r.current,r.currentAlt])}<figcaption>Selected cut</figcaption></figure></div><div><h3>${r.title}</h3><p>${r.text}</p>${r.compare?'<button class="text-button" data-movie="opening-comparison.mp4">Play both tests <span aria-hidden="true">↗</span></button>':''}</div></article>`).join("")}</div></section>
  <section class="board-section" id="sequence"><div class="section-head"><h2>The sequence</h2><p>The car, the bag and the rain connect the training hall to the ferry.</p></div><div class="sequence">${beats.map(([f,n,d])=>`<figure>${figure([f,d])}<figcaption><b>${n}</b>${d}</figcaption></figure>`).join("")}</div></section>
  <section id="pinned" hidden class="board-section"><div class="section-head"><h2>New selections</h2></div><div class="study-grid" id="pin-grid"></div></section>
  <section class="reaction-study"><figure>${figure(["crew-reaction","Kit looks toward the roof while Bo grips the wheel"])}<figcaption>Inside the sedan</figcaption></figure><figure>${figure(["tala-reaction","Tala looks back over a wet shoulder"])}<figcaption>On the roof</figcaption></figure><div><h3>One hit, three reactions</h3><p>Kit looks up. Bo keeps both hands on the wheel. Tala looks back to see whether the hunter stayed down. The second wave catches them in that breath.</p></div></section>
  <section class="board-section making" id="making"><div class="section-head"><h2>Making of</h2><p>Picture, sound and the decisions between takes.<br><a class="studio-link" href="/?example=pier-nine">Open the editable shot list ↗</a></p></div><div class="notes">
  <details open><summary>How the trailer was cut</summary><p>The opening came from a text-only Seedance 2.5 take. For the chase, we saved individual frames from reviewed takes to carry the actors, sedan, bag and hunter into the next setup. The harness saved the exact prompt, model settings and reference roles for every request. It sampled the picture every eight frames. We inspected the grips, exits and landings before choosing which frame the next shot could inherit. Separate shots could render together from those reviewed frames.</p><p>The model rendered the motion, lighting and location sound. The final cut and stereo mix were assembled locally with Python and FFmpeg. The cabin and roof share one frame for the crew introduction. The angular names come from the earlier rink study. Rain, music and physical effects carry the finished cut. The editable studio copy includes the shot list and its reviewed visual references. The reference films appear only in this moodboard.</p><p>${html(production.summary)}</p><details><summary>Earlier production totals</summary><p>${html(production.archive)}</p></details></details>
  <details><summary>Sound and the reference trailer</summary><p>We decoded Bhavani’s copy of the KPop Demon Hunters trailer. Around 0:11.87, its measured level jumps 11.8 dB into the fight. We used the change in level as a timing reference. The score dips under the grip and the saber ignition. The second wave breaks the rhythm with a wet skid.</p><p>The 150 BPM instrumental pairs an original three-note bass riff with break drums from Apple Loops. The rain, blade and gangway steps were mixed to picture alongside dock and skid effects from the project’s ElevenLabs sessions. All dialogue and camera audio were muted in the mix.</p></details>
  <details><summary>Shot prompts and edit decisions</summary>${production.shots.map(s=>`<div class="shot-note"><b>${html(s.name)}</b> <small>${html(s.windows||"")}</small><p>${html(s.edit)}</p><small>Inputs · ${html(s.controls||"")}</small><details><summary>Read generation prompt</summary><p class="prompt">${html(s.prompt)}</p></details></div>`).join("")}</details>
  <details><summary>Walkthrough script</summary><ol><li>Play the opening with sound. “I wanted a co-op heist where you could tell who was driving, who held the core and who got left outside.”</li><li>Open References. “The concert trailer gave me group blocking and reaction shots. Blade Runner gave the port its weather. Get Jiro! gave me readable light. GTA gave me the sound of a street that keeps working.”</li><li>Play the two opening tests. “I picked the direct take for the human grip. Then I could pass a still of this exact car into the next shot.”</li><li>Pause on the handoff. “I asked for an object we could track from the car to the roof. The crew’s next move has to follow from what you just saw.”</li><li>Show a shot prompt and the generation count above. Return to Create a film to show the brief, shot list, take review and sound timeline.</li></ol></details></div></section>
  <footer><span>AI Hunter · Catch the Uranium</span><a href="/">Create a film in Takecraft ↗</a></footer>
</div>
<dialog aria-labelledby="player-title"><div class="player-head"><strong id="player-title"></strong><a class="download" download>Download MP4</a><button class="close" aria-label="Close player">Close ×</button></div><video playsinline controls preload="none"></video></dialog>`;
const dialog=document.querySelector("dialog");
const video=dialog.querySelector("video");
let trigger;
document.addEventListener("click",event=>{
  const button=event.target.closest("[data-movie]");
  if(!button)return;
  trigger=button;
  dialog.querySelector("strong").textContent=button.dataset.movie==="opening-comparison.mp4"?"Opening tests · same prompt":"AI Hunter · Catch the Uranium";
  video.src=assets+button.dataset.movie;
  dialog.querySelector(".download").href=video.src;
  video.muted=false;
  dialog.showModal();
  video.play().catch(()=>{ /* Native controls remain available. */ });
});
dialog.querySelector(".close").onclick=()=>dialog.close();
dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()});
dialog.addEventListener("close",()=>{video.pause();video.removeAttribute("src");video.load();trigger?.focus()});
const pins = document.querySelector("#pin-grid");
function addPin(item, url, local) {
  const fig=document.createElement("figure"), media=document.createElement(item.kind==="video"?"video":"img");
  media.src=url;
  if(item.kind==="video"){media.controls=true;media.playsInline=true;media.preload="metadata";}
  else {media.alt=item.title||item.name||"Selected production frame";media.loading="lazy";}
  const caption=document.createElement("figcaption");
  caption.textContent=[local?"On this device":"Published selection",item.title||item.name||item.label,item.provider].filter(Boolean).join(" · ");
  fig.append(media,caption);pins.append(fig);document.querySelector("#pinned").hidden=false;
}
async function showPublishedPins() {
  const res=await fetch("/board/selections.json");
  if(!res.ok)return;
  for(const item of await res.json())if(/^\/board\/media\/[a-zA-Z0-9_.-]+$/.test(item.file))addPin(item,item.file,false);
}
async function showDevicePins() {
  const {get,src}=await import("./media.js");
  const ids=await Promise.all(["pierNineProject","huntBoardProject"].map(key=>get("prefs",key)));
  for(const id of new Set(ids.filter(Boolean))){
    const project=await get("projects",id);
    for(const item of [...(project?.assets||[]),...(project?.takes||[])])
      if(item.boardPin&&item.blob)addPin(item,await src(item),true);
  }
}
// The film and reference gallery are independent of device storage.
Promise.allSettled([showPublishedPins(),showDevicePins()]);
