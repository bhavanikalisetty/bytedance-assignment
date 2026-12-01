import '@fontsource-variable/dm-sans';
import '@fontsource/barlow-condensed/latin-900.css';
import './pier-nine.css';

export const asset = name => `/pier-nine/${name}.webp`;
export const trailer = '/pier-nine/AI-Hunter-Pier-Nine.mp4?cut=catch-the-uranium';
export const comparison = '/pier-nine/opening-comparison.mp4';
export const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
export const photo = (name, alt, lazy = true) => `<img src="${asset(name)}" alt="${escape(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
export const external = (label, url) => `<a href="${url}" target="_blank" rel="noreferrer">${escape(label)}</a>`;
export function playButton(label, options = {}) {
  const {source = trailer, start, end, style = 'play-button'} = options;
  const window = start === undefined ? '' : ` data-start="${start}" data-end="${end}"`;
  return `<button type="button" class="${style}" data-video="${source}"${window}><i class="play-mark" aria-hidden="true"></i>${label}</button>`;
}
export function mount(page, contents) {
  const nav = (id, label) => `<a href="/${id}"${page === id ? ' aria-current="page"' : ''}>${label}</a>`;
  document.body.innerHTML = `<header class="mast"><div class="mast-inner"><a class="brand" href="/" aria-label="Takecraft Studio home">Takecraft<span>Studio</span></a><nav aria-label="Film pages">${nav('moodboard','Moodboard')}${nav('making-of','Making of')}</nav></div></header><main id="direction">${contents}</main><footer class="folio-end"><div><b>AI Hunter</b> <span>Catch the Uranium</span></div><div>${nav(page === 'making-of' ? 'moodboard' : 'making-of',page === 'making-of' ? 'View moodboard' : 'Read the making-of')}<a href="/?example=pier-nine">Open shot list</a></div></footer>
    <dialog class="viewer film-player" aria-labelledby="player-heading"><div class="viewer-bar"><strong id="player-heading"></strong><a class="download" download>Download MP4</a><button type="button" data-dismiss>Close</button></div><video playsinline controls preload="none"></video></dialog>`;
  const dialog = document.querySelector('.film-player');
  const video = dialog.querySelector('video');
  let start = 0, end = Infinity;
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-video]');
    if (!button) return;
    start = Number(button.dataset.start || 0);
    end = Number(button.dataset.end || Infinity);
    const file = button.dataset.video;
    dialog.querySelector('strong').textContent = file === comparison ? 'The two opening tests' : start ? button.textContent.trim() : 'AI Hunter · Catch the Uranium';
    dialog.querySelector('.download').href = file;
    video.src = start ? `${file}#t=${start},${end}` : file;
    video.muted = false;
    dialog.showModal();
    video.play().catch(() => {});
  });
  video.addEventListener('timeupdate', () => {
    if (!video.paused && video.currentTime >= end) video.pause();
  });
  video.addEventListener('play', () => {
    if (Number.isFinite(end) && video.currentTime >= end - 0.07) video.currentTime = start;
  });
  dialog.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load(); });
  document.addEventListener('click', event => {
    if (event.target.matches('[data-dismiss]')) event.target.closest('dialog').close();
    if (event.target.tagName === 'DIALOG') {
      const b = event.target.getBoundingClientRect();
      if (event.clientX < b.left || event.clientX >= b.right || event.clientY < b.top || event.clientY >= b.bottom) event.target.close();
    }
  });
}
