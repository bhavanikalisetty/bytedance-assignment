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
