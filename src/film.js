export const shotFields = [
  "name",
  "action",
  "camera",
  "anchor",
  "exit",
  "sound",
  "check",
  "repair",
];
export const videoModel = "dreamina-seedance-2-5-260628";
export function shotPrompt(film, shot, refs = []) {
  const parts = [
    film.look,
    film.continuity,
    ...refs.map(
      (r, i) =>
        "Image " + (i + 1) + ": " + r.name + (r.note ? ". " + r.note : ""),
    ),
    "Opening frame: " + shot.anchor,
    "Movement: " + shot.action,
    "Camera: " + shot.camera,
    "End pose: " + shot.exit,
    shot.coverage || "Single uninterrupted shot. Leave lettering and HUD for the edit.",
  ];
  return parts.filter(Boolean).join("\n");
}

export function stillPrompt(film, shot, refs = []) {
  return [
    film.look,
    film.continuity,
    ...refs.map(
      (r, i) => "Image " + (i + 1) + ": " + r.name + ". " + (r.note || ""),
    ),
    "A single production color key. " + (shot.keyframe || shot.anchor),
    shot.camera,
    "Compose for " +
      film.ratio +
      ". Keep the subject legible at phone size. Unlettered image.",
  ].join("\n");
}

export function createBody({
  prompt,
  ratio,
  seconds,
  images = [],
  first = false,
  audio = false,
}) {
  if (!["9:16", "16:9", "1:1", "3:4", "4:3"].includes(ratio))
    throw Error("Choose a supported aspect ratio.");
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 30)
    throw Error("Each cut must be 1–30 seconds.");
  if (first && images.length !== 1)
    throw Error("First-frame mode needs one exact opening frame.");
  return {
    model: videoModel,
    content: [
      { type: "text", text: prompt },
      ...images.map((url) => ({
        type: "image_url",
        image_url: { url },
        role: first ? "first_frame" : "reference_image",
      })),
    ],
    ratio: first ? "adaptive" : ratio,
    resolution: "1080p",
    duration: Math.max(4, Math.ceil(seconds)),
    generate_audio: audio,
    watermark: false,
    return_last_frame: true,
  };
}

export function emptyFilm() {
  return {
    title: "Untitled film",
    mission: "",
    brief: "",
    ratio: "9:16",
    duration: 48,
    treatment: "",
    look: "",
    continuity: "",
    sound: "",
    writingStyle:
      "Use concrete verbs and the vocabulary of the people reading. Say what the audience will see and hear. Keep sentences direct.",
    cast: [],
    palette: [],
    references: [],
    shots: [],
  };
}

export function validateFilm(film) {
  for (const k of ["title", "brief", "look", "continuity", "sound"])
    if (typeof film?.[k] !== "string" || !film[k].trim())
      throw Error("Missing project field: " + k);
  return validateCut(film);
}

export function validateCut(film) {
  if (!film.shots?.length) throw Error("The project needs 1–24 shots.");
  checkShots(film);
  if (film.shots.reduce((n, s) => n + s.seconds, 0) !== film.duration)
    throw Error("Shot lengths must add up to the requested runtime.");
  return film;
}

function checkShots(film) {
  if (!Array.isArray(film.shots) || film.shots.length > 24)
    throw Error("The project can hold up to 24 shots.");
  if (!["9:16", "16:9", "1:1", "3:4", "4:3"].includes(film.ratio))
    throw Error("Invalid aspect ratio.");
  const ids = new Set();
  for (const s of film.shots) {
    if (typeof s.id !== "string" || !/^s[0-9]{2}$/.test(s.id) || ids.has(s.id))
      throw Error("Each shot needs a unique ID like s01.");
    ids.add(s.id);
    for (const k of shotFields)
      if (typeof s[k] !== "string" || !s[k].trim())
        throw Error("Missing " + k + " in " + s.id);
    if (!Number.isInteger(s.seconds) || s.seconds < 1 || s.seconds > 30)
      throw Error("Invalid duration in " + s.id);
  }
}

// A saved project can contain a brief, a partially planned cut, or a finished film.
export function readEditableFilm(source) {
  if (
    typeof source?.title !== "string" ||
    typeof source.brief !== "string" ||
    !Array.isArray(source.shots) ||
    !Number.isInteger(source.duration) ||
    source.duration < 1 ||
    source.duration > (source.shots.length ? 720 : 180)
  )
    throw Error("Invalid film brief in this package.");
  const film = { ...emptyFilm(), ...source };
  checkShots(film);
  return film;
}
