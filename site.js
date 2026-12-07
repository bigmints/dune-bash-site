const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const filmWindow = document.querySelector('#film-window');
const motion = document.querySelector('#hero-motion');
const sound = document.querySelector('#hero-sound');
const timecode = document.querySelector('.timecode');
const dialog = document.querySelector('#player');
const trailer = dialog.querySelector('video');
let heroPlayer;
let ready = false;
let inView = true;
let wantsPlayback = !reduceMotion.matches && !navigator.connection?.saveData;

function syncHero() {
  if (!ready) return;
  if (wantsPlayback && inView && !document.hidden && !dialog.open) heroPlayer.playVideo();
  else heroPlayer.pauseVideo();
}

function showMotionState(playing) {
  const label = playing ? 'Pause background video' : 'Play background video';
  motion.textContent = playing ? 'Ⅱ' : '▶';
  motion.setAttribute('aria-label', label);
  motion.title = label;
}

window.onYouTubeIframeAPIReady = () => {
  const mount = document.createElement('div');
  filmWindow.append(mount);
  heroPlayer = new YT.Player(mount, {
    host: 'https://www.youtube-nocookie.com',
    videoId: 'uRyqKB-9WV8',
    playerVars: { controls: 0, playsinline: 1, disablekb: 1, loop: 1, playlist: 'uRyqKB-9WV8', origin: location.origin, rel: 0 },
    events: {
      onReady(event) {
        const iframe = event.target.getIframe();
        iframe.tabIndex = -1;
        iframe.title = 'Dune Bash — 10 minutes of uncut Maliha gameplay';
        event.target.mute();
        ready = true;
        motion.hidden = false;
        sound.hidden = false;
        syncHero();
      },
      onStateChange({ data }) {
        if (data === YT.PlayerState.PLAYING) {
          filmWindow.classList.add('playing');
          showMotionState(true);
        } else if (data === YT.PlayerState.PAUSED || data === YT.PlayerState.ENDED) {
          showMotionState(false);
        }
      },
      onAutoplayBlocked() { showMotionState(false); },
      onError() {
        ready = false;
        filmWindow.classList.remove('playing');
        motion.hidden = true;
        sound.hidden = true;
      }
    }
  });
};
const api = document.createElement('script');
api.src = 'https://www.youtube.com/iframe_api';
api.async = true;
document.head.append(api);

motion.addEventListener('click', () => {
  wantsPlayback = heroPlayer.getPlayerState() !== YT.PlayerState.PLAYING;
  syncHero();
});
sound.addEventListener('click', () => {
  const turningOn = heroPlayer.isMuted();
  if (turningOn) {
    heroPlayer.unMute();
    wantsPlayback = true;
    syncHero();
  } else heroPlayer.mute();
  sound.textContent = turningOn ? 'Sound on' : 'Sound off';
  sound.setAttribute('aria-pressed', String(turningOn));
});
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  syncHero();
}).observe(hero);
document.addEventListener('visibilitychange', syncHero);
reduceMotion.addEventListener('change', () => {
  if (reduceMotion.matches) {
    wantsPlayback = false;
    syncHero();
  }
});
setInterval(() => {
  if (!ready || !inView || document.hidden) return;
  const seconds = Math.floor(heroPlayer.getCurrentTime() || 0);
  timecode.textContent = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}, 1000);

const trails = [
  ['Maliha', 'مليحة', 'Fossil Rock on the horizon. Aim for the low gap in the ridge and carry your speed through the bowl.', 'Fossil Rock above the dunes of Maliha'],
  ['Nahil', 'ناهل', 'Date palms mark the farm edge. Follow the marshal through the low dunes and pick your moment to pass.', 'Date palms along the Nahil trail'],
  ['Al Qua', 'القوع', 'Roll past the stargazers’ camp. Keep moving through the soft bowls, especially after dark.', 'A stargazing camp in Al Qua'],
  ['Badayar', 'البداير', 'Big Red fills the windscreen. Ease off at the lip and let the wheels settle on the way down.', 'The steep face of a dune in Badayar'],
  ['Sweihan', 'سويحان', 'The ridges come in pairs. Where you cross the first one sets up your climb over the next.', 'Dunes behind the rails of the Sweihan racecourse'],
  ['Liwa', 'ليوا', 'Past the floodlights, the longest climb is waiting. Build speed at the bottom and save some for the crest.', 'The hill-climb grounds in Liwa']
];
let selected = 0;
let lighting = 'day';
let sceneRevision = 0;
const trailButtons = [...document.querySelectorAll('[data-trail]')];
const lights = [...document.querySelectorAll('[data-light]')];
const picture = document.querySelector('#trail-img');
const trailView = document.querySelector('#trail-view');

async function showTrail(index, light = lighting) {
  selected = (index + trails.length) % trails.length;
  lighting = light;
  const revision = ++sceneRevision;
  const [name, arabic, tip, alt] = trails[selected];
  const path = 'assets/' + (light === 'night' ? 'night' : 'trail') + '-' + selected + '.webp';
  for (const [i, btn] of trailButtons.entries()) btn.setAttribute('aria-pressed', String(i === selected));
  for (const btn of lights) btn.setAttribute('aria-pressed', String(btn.dataset.light === light));
  document.querySelector('#trail-name').textContent = name;
  document.querySelector('#trail-ar').textContent = arabic;
  document.querySelector('#trail-tip').textContent = tip;
  const preload = new Image();
  preload.src = path;
  try { await preload.decode(); } catch { /* Let the image element handle the request. */ }
  if (sceneRevision !== revision) return;
  picture.src = path;
  picture.alt = alt + (light === 'night' ? ' at night' : ' in daylight');
  if (!reduceMotion.matches) picture.animate([{ opacity: .55, transform: 'scale(1.045)' }, { opacity: 1, transform:'scale(1)' }], { duration: 430, easing: 'ease-out' });
}
for (const [i, btn] of trailButtons.entries()) btn.addEventListener('click', () => showTrail(i));
for (const btn of lights) btn.addEventListener('click', () => showTrail(selected, btn.dataset.light));
document.querySelector('#prev-trail').addEventListener('click', () => showTrail(selected - 1));
document.querySelector('#next-trail').addEventListener('click', () => showTrail(selected + 1));
let touchStart;
trailView.addEventListener('touchstart', event => { touchStart = event.changedTouches[0]; }, { passive:true });
trailView.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.6) showTrail(selected + (dx < 0 ? 1 : -1));
  touchStart = null;
}, { passive:true });

document.querySelector('[data-film]').addEventListener('click', event => {
  if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  dialog.showModal();
  syncHero();
  trailer.play().catch(() => {});
});
document.querySelector('#close-film').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { trailer.pause(); syncHero(); });

const copyLink = document.querySelector('.copy-link');
if (navigator.clipboard?.writeText) {
  copyLink.hidden = false;
  copyLink.addEventListener('click', async () => {
    const link = new URL('#get-the-app', document.querySelector('link[rel="canonical"]').href);
    const status = document.querySelector('.copy-status');
    try { await navigator.clipboard.writeText(link.href); status.textContent = 'Game link copied.'; }
    catch { status.textContent = link.href; }
  });
}

const entrances = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entrances.unobserve(entry.target);
    if (!reduceMotion.matches) entry.target.animate([
      { transform: 'translateY(18px)', opacity: .48 },
      { transform: 'translateY(0)', opacity: 1 }
    ], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
}, { threshold: .15 });
for (const section of document.querySelectorAll('.ride-intro,.arcade,.trail-head,.release-text')) {
  entrances.observe(section);
}
