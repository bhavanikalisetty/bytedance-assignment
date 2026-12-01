const db = new Promise((ok, fail) => {
  const r = indexedDB.open("takecraft-v1", 1);
  r.onupgradeneeded = () => {
    for (const name of ["projects", "blobs", "prefs"])
      r.result.createObjectStore(name);
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => fail(r.error);
});
async function store(name, mode, run) {
  const d = await db;
  return new Promise((ok, fail) => {
    const tx = d.transaction(name, mode);
    let result;
    const r = run(tx.objectStore(name));
    r.onsuccess = () => {
      result = r.result;
    };
    tx.oncomplete = () => ok(result);
    tx.onabort = tx.onerror = () => fail(tx.error || r.error);
  });
}
export const get = (n, k) => store(n, "readonly", (s) => s.get(k));
export const put = (n, k, v) => store(n, "readwrite", (s) => s.put(v, k));
export const allKeys = (n) => store(n, "readonly", (s) => s.getAllKeys());
export const uid = () => crypto.randomUUID();
export async function saveBlob(blob) {
  const id = uid();
  await put("blobs", id, blob);
  return id;
}
const urls = new Map();
export async function assetBlob(asset) {
  if (asset.blob) return get("blobs", asset.blob);
  throw Error("This file is unavailable. Import it again.");
}
export async function src(asset) {
  const id = asset.blob || asset.path;
  if (!urls.has(id)) urls.set(id, URL.createObjectURL(await assetBlob(asset)));
  return urls.get(id);
}
export const fileData = (file) =>
  new Promise((ok, fail) => {
    const f = new FileReader();
    f.onload = () => ok(f.result);
    f.onerror = () => fail(f.error);
    f.readAsDataURL(file);
  });
export async function smallImage(blob, max = 1024) {
  const im = await createImageBitmap(blob);
  const sc = Math.min(1, max / Math.max(im.width, im.height));
  const c = document.createElement("canvas");
  c.width = Math.round(im.width * sc);
  c.height = Math.round(im.height * sc);
  c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  im.close();
  return c.toDataURL("image/jpeg", 0.8);
}
export function saveFile(name, blob) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export function videoInfo(url) {
  return new Promise((ok, fail) => {
    const v = document.createElement("video");
    v.preload = "auto";
    v.muted = true;
    const timer = setTimeout(
      () => fail(Error("Video metadata took too long to load.")),
      25000,
    );
    v.onerror = () => {
      clearTimeout(timer);
      fail(
        Error(
          "The browser cannot decode the video. MP4 export can still use the original.",
        ),
      );
    };
    v.onloadedmetadata = () => {
      clearTimeout(timer);
      ok(v);
    };
    v.src = url;
  });
}
export async function frameAt(v, time) {
  await new Promise((ok, fail) => {
    const timer = setTimeout(() => {
      v.onseeked = null;
      fail(Error("Could not capture that frame."));
    }, 15000);
    v.onseeked = () => {
      clearTimeout(timer);
      v.onseeked = null;
      ok();
    };
    v.currentTime = Math.max(0.001, Math.min(v.duration - 0.05, time));
  });
  const c = document.createElement("canvas");
  const scale = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
  c.width = Math.round(v.videoWidth * scale);
  c.height = Math.round(v.videoHeight * scale);
  c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.88));
}
export async function sha(blob) {
  const bytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
  );
  return [...bytes].map((v) => v.toString(16).padStart(2, "0")).join("");
}

export const moodboardAccept = "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,.mov";
const draftRefPrefix = "moodboard-draft/";
export async function draftReferences() {
  const keys = (await allKeys("prefs")).filter(k => typeof k === "string" && k.startsWith(draftRefPrefix));
  const refs = await Promise.all(keys.map(k => get("prefs", k)));
  return refs.filter(Boolean).sort((a,b) => a.added - b.added);
}

// Commit each set of files and its owner together, including when a quota error aborts a write.
async function writeMedia(stores, write) {
  const database = await db;
  return new Promise((resolve, reject) => {
    const tx = database.transaction(stores, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || Error("Could not save the moodboard files."));
    write(tx);
  });
}

export async function attachReferences(files, project, purpose = "inspiration") {
  if (!files.length) return [];
  const records = [];
  for (const file of files) {
    let kind, duration;
    if (["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      if (purpose === "footage") throw Error("Choose a video for your recorded footage.");
      kind = "image";
      try { await smallImage(file, 128); }
      catch { throw Error("Cannot read the image " + file.name + "."); }
    } else if (["video/mp4", "video/webm", "video/quicktime"].includes(file.type) || (!file.type && /\.(mp4|webm|mov)$/i.test(file.name))) {
      kind = "video";
      const url = URL.createObjectURL(file);
      try {
        const video = await videoInfo(url);
        if (!video.videoWidth) throw Error("Missing video track.");
        if (Number.isFinite(video.duration)) duration = video.duration;
        video.removeAttribute("src");
        video.load();
      } catch { throw Error("Cannot play " + file.name + " in this browser. Try an H.264 MP4."); }
      finally { URL.revokeObjectURL(url); }
    } else {
      throw Error("Choose a JPG, PNG, WebP, MP4, WebM or MOV file.");
    }
    const id = uid();
    records.push({ id, blob:id, kind, purpose, duration, name:file.name, source:"Upload", usable:false, note:"", added:Date.now(), sha256:await sha(file) });
  }
  const updated = project && {...project, updated:new Date().toISOString(), assets:[...project.assets,...records], events:[...project.events,{time:new Date().toISOString(),kind:"References added",detail:records.map(a=>a.name).join(", ")}]};
  await writeMedia(["blobs", project ? "projects" : "prefs"], tx => {
    records.forEach((record,i) => {
      tx.objectStore("blobs").put(files[i],record.blob);
      if (!project) tx.objectStore("prefs").put(record,draftRefPrefix + record.id);
    });
    if (project) tx.objectStore("projects").put(updated,project.id);
  });
  if (project) Object.assign(project,updated);
  return records;
}

export async function removeDraftReference(id) {
  await writeMedia(["prefs","blobs"], tx => {
    const prefs = tx.objectStore("prefs"), key = draftRefPrefix + id;
    const lookup = prefs.get(key);
    lookup.onsuccess = () => {
      if (!lookup.result) return;
      tx.objectStore("blobs").delete(lookup.result.blob);
      prefs.delete(key);
    };
  });
}

export async function saveNewBrief(project, references) {
  const assets = [...project.assets];
  const updated = new Date().toISOString();
  await writeMedia(["projects","prefs"], tx => {
    const prefs = tx.objectStore("prefs");
    let remaining = references.length;
    const finish = () => {
      tx.objectStore("projects").put({...project, assets, updated},project.id);
      prefs.put(project.id,"active");
    };
    if (!remaining) return finish();
    for (const ref of references) {
      const key = draftRefPrefix + ref.id;
      const lookup = prefs.get(key);
      lookup.onsuccess = () => {
        if (lookup.result) {
          assets.push(lookup.result);
          prefs.delete(key);
        }
        if (--remaining === 0) finish();
      };
    }
  });
  Object.assign(project,{assets,updated});
}

export async function planningImage(asset) {
  if (asset.kind !== "video") return smallImage(await assetBlob(asset),720);
  const video = await videoInfo(await src(asset));
  try {
    const time = Number.isFinite(video.duration) ? video.duration / 2 : 0.05;
    return await smallImage(await frameAt(video,time),720);
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}

export async function musicHitNear(track, seconds) {
  const context = new AudioContext();
  try {
    const audio = await context.decodeAudioData(await (await assetBlob(track)).arrayBuffer());
    const channel = audio.getChannelData(0);
    const hop = Math.max(1,Math.round(audio.sampleRate * .01));
    const first = Math.max(0,Math.floor((seconds-.75)*audio.sampleRate/hop)*hop);
    const end = Math.min(channel.length, (seconds+.75)*audio.sampleRate);
    let previous, strongest = .007, hit;
    for (let i=first; i+hop<=end; i+=hop) {
      let energy=0;
      for (let j=i; j<i+hop; j++) energy+=channel[j]*channel[j];
      const rms=Math.sqrt(energy/hop);
      if (previous !== undefined && rms-previous > strongest) {
        strongest=rms-previous;
        hit=i/audio.sampleRate;
      }
      previous=rms;
    }
    if (hit === undefined) throw Error("No clear music hit near this cut. Choose another cut or set the start manually.");
    return hit;
  } finally {
    await context.close();
  }
}
