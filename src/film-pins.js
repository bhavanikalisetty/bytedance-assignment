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
