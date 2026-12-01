import { siteHeader } from './site-nav.js';

const video = document.getElementById('film');
const play = document.getElementById('play-film');
document.body.insertAdjacentHTML('afterbegin', siteHeader(video ? 'ai-film' : 'making-of/walkthrough'));

if (play) {
  play.hidden = false;
  function updateButton() {
    play.textContent = video.ended ? 'Replay trailer' : video.paused ? 'Play trailer' : 'Pause trailer';
  }
  play.addEventListener('click', async () => {
    if (!video.paused) {
      video.pause();
      return;
    }
    if (video.ended) video.currentTime = 0;
    try {
      await video.play();
      video.scrollIntoView({block: 'nearest'});
    } catch {
      video.focus();
    }
  });
  for (const event of ['play', 'pause', 'ended']) video.addEventListener(event, updateButton);
}
