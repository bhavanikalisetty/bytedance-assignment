const available = new Set(__PUBLIC_FILM_FILES__);
export const releaseUrl = (name) =>
  available.has(name) ? "/film/" + name : "";
export const filmStills = [
  { name: "vault.webp", title: "The vault", note: "Seedance shot 04 · Selected take" },
  { name: "wake.webp", title: "Fen’s wake", note: "Seedance shot 10 · Selected take" },
  { name: "fen.webp", title: "The second Shutter", note: "Seedance shot 12 · Selected take" },
  { name: "harbor.webp", title: "The Shutter", note: "Seedream harbor key" },
  {
    name: "iri.webp",
    title: "Iri and her skimmer",
    note: "Seedream character key",
  },
  {
    name: "relay.webp",
    title: "Moss and his cargo rig",
    note: "Seedream character key",
  },
].filter((still) => available.has(still.name));
export const filmPoster =
  releaseUrl("harbor.webp") ||
  releaseUrl("iri.webp") ||
  releaseUrl("relay.webp");
export const posterCaption = available.has("harbor.webp")
  ? "Seedream environment key"
  : "Seedream character key";
export const posterAlt = available.has("harbor.webp")
  ? "The Shutter’s square amber eye glows above the canal, framed by three ivory lobes"
  : available.has("iri.webp")
    ? "Iri leans over her blue skimmer in the harbor"
    : "Moss carries the striped drum in the left cradle of his cargo rig";
export const brand =
  '<span class="tc-brand"><i class="tc-mark" aria-hidden="true"><i></i><i></i><i></i></i>Takecraft</span>';
