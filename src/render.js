import { FFmpeg } from "@ffmpeg/ffmpeg";
import coreURL from "@ffmpeg/core?url";
import wasmURL from "@ffmpeg/core/wasm?url";
import { assetBlob } from "./media.js";
export async function exportCut(
  p,
  report,
  { endTitle = "", endLine = "" } = {},
) {
  const { film } = p;
  const f = new FFmpeg();
  let logs = [];
  f.on("log", ({ message }) => {
    logs.push(message);
    if (logs.length > 130) logs.shift();
  });
  const run = async (args) => {
    logs = [];
    const code = await f.exec(args);
    if (code !== 0)
      throw Error("Export failed. " + logs.slice(-3).join(" ").slice(-320));
  };
  const bytes = async (asset) =>
    new Uint8Array(await (await assetBlob(asset)).arrayBuffer());
  try {
    await f.load({ coreURL, wasmURL });
    const size = {
      "9:16": [1080, 1920],
      "16:9": [1920, 1080],
      "1:1": [1080, 1080],
      "3:4": [1080, 1440],
      "4:3": [1440, 1080],
    }[film.ratio];
    const [w, h] = size,
      segments = [];
    if (endTitle) {
      await document.fonts.ready;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      const fade = ctx.createLinearGradient(0, h * 0.5, 0, h * 0.92);
      fade.addColorStop(0, "rgba(12,25,27,0)");
      fade.addColorStop(1, "rgba(12,25,27,.85)");
      ctx.fillStyle = fade;
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      ctx.fillStyle = "#f3e6c8";
      ctx.font = "700 " + Math.round(w * 0.126) + 'px "Barlow Condensed"';
      ctx.fillText(endTitle, w * 0.075, h * 0.812, w * 0.85);
      ctx.fillStyle = "#e0e9b7";
      ctx.font = "600 " + Math.round(w * 0.029) + 'px "DM Sans Variable"';
      ctx.fillText(endLine, w * 0.079, h * 0.857, w * 0.84);
      const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
      await f.writeFile("title.png", new Uint8Array(await blob.arrayBuffer()));
    }
    for (const shot of film.shots) {
      const t = p.takes.find((t) => t.id === p.selected[shot.id]);
      if (!t?.blob) throw Error("Select a saved take for " + shot.id + ".");
      report("Conforming " + shot.id + " of " + film.shots.length);
      await f.writeFile("input.mp4", await bytes(t));
      await run([
        "-i",
        "input.mp4",
        "-hide_banner",
        "-f",
        "null",
        "-t",
        "0.05",
        "-",
      ]).catch(() => {});
      const audio = logs.some((l) => /Stream .*Audio:/.test(l));
      const start = Math.max(0, Number(t.inPoint) || 0);
      const dur = logs.join(" ").match(/Duration: (\d+):(\d+):([\d.]+)/);
      if (
        !dur ||
        Number(dur[1]) * 3600 +
          Number(dur[2]) * 60 +
          Number(dur[3]) -
          start +
          0.055 <
          shot.seconds
      )
        throw Error(shot.id + " has too little usable footage for the cut.");
      const args = [
        "-ss",
        String(start),
        "-i",
        "input.mp4",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=48000:cl=stereo",
      ];
      const vf = `setpts=PTS-STARTPTS,fps=24,scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,setsar=1`;
      if (endTitle && shot.id === film.shots.at(-1).id) {
        args.push(
          "-i",
          "title.png",
          "-filter_complex",
          `[0:v]${vf}[plate];[plate][2:v]overlay=enable='gte(t,${Math.max(0, shot.seconds - 2)})'[out]`,
          "-map",
          "[out]",
        );
      } else args.push("-map", "0:v:0", "-vf", vf);
      args.push(
        "-map",
        audio ? "0:a:0" : "1:a:0",
        "-af",
        "asetpts=PTS-STARTPTS,apad",
        "-t",
        String(shot.seconds),
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "pcm_s16le",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-threads",
        "1",
      );
      const file = shot.id + ".mkv";
      await run([...args, file]);
      segments.push(file);
      await f.deleteFile("input.mp4");
    }
    await f.writeFile(
      "order.txt",
      segments.map((s) => "file '" + s + "'").join("\n"),
    );
    await run([
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      "order.txt",
      "-c",
      "copy",
      "cut.mkv",
    ]);
    for (const file of segments) await f.deleteFile(file);
    const tracks = p.tracks.filter((t) => t.enabled !== false);
    report("Mixing and packaging MP4");
    let args = ["-i", "cut.mkv"],
      filters = [],
      ins = [], speech = [], music = [];
    if (!tracks.some((t) => t.kind === "mix")) {
      filters.push("[0:a]volume=1[a0]");
      speech.push("[a0]");
    }
    for (const [i, t] of tracks.entries()) {
      const name = "track" + i;
      await f.writeFile(name, await bytes(t));
      args.push("-ss", String(Math.max(0,Number(t.sourceStart)||0)), "-i", name);
      filters.push(
        `[${i + 1}:a]aresample=48000,volume=${Math.max(0, Math.min(Number(t.gain ?? 1), 2))},adelay=${Math.round(Math.max(0, Number(t.offset) || 0) * 1000)}:all=1[a${i + 1}]`,
      );
      const bus = t.kind === "music" && t.duck ? music : t.kind === "voice" ? speech : ins;
      bus.push("[a" + (i + 1) + "]");
    }
    if (speech.length && music.length) {
      filters.push(speech.join("") + `amix=inputs=${speech.length}:normalize=0,apad,asplit=2[foreground][trigger]`);
      filters.push(music.join("") + `amix=inputs=${music.length}:normalize=0[score]`);
      filters.push("[score][trigger]sidechaincompress=threshold=0.035:ratio=5:attack=12:release=260[ducked]");
      ins.push("[foreground]","[ducked]");
    } else ins.push(...speech,...music);
    filters.push(
      ins.join("") +
        `amix=inputs=${ins.length}:duration=longest:normalize=0,alimiter=limit=0.85,apad[a]`,
    );
    await run([
      ...args,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "0:v",
      "-map",
      "[a]",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "224k",
      "-t",
      String(film.duration),
      "-movflags",
      "+faststart",
      "film.mp4",
    ]);
    return new Blob([await f.readFile("film.mp4")], { type: "video/mp4" });
  } finally {
    f.terminate();
  }
}
