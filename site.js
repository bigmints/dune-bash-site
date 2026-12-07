const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const filmWindow = document.querySelector('#film-window');
const motion = document.querySelector('#hero-motion');
const sound = document.querySelector('#hero-sound');
const timecode = document.querySelector('.timecode');
const seek = document.querySelector('#film-seek');
let scrubbing = false;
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
        seek.disabled = false;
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
        seek.disabled = true;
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
function showTime(seconds) {
  timecode.textContent = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}
seek.addEventListener('input', () => {
  scrubbing = true;
  showTime(Number(seek.value));
});
seek.addEventListener('change', () => {
  if (ready) heroPlayer.seekTo(Number(seek.value), true);
  scrubbing = false;
});
seek.addEventListener('pointercancel', () => { scrubbing = false; });
setInterval(() => {
  if (!ready || !inView || document.hidden || scrubbing) return;
  const seconds = Math.floor(heroPlayer.getCurrentTime() || 0);
  const duration = Math.floor(heroPlayer.getDuration() || 0);
  if (duration) seek.max = duration;
  seek.value = seconds;
  showTime(seconds);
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
let sceneRevision = 0;
const trailButtons = [...document.querySelectorAll('[data-trail]')];
const dayImage = document.querySelector('#trail-img');
const nightImage = document.querySelector('#trail-night');
const compare = document.querySelector('#compare');
const mix = document.querySelector('#light-mix');

mix.addEventListener('input', () => {
  compare.style.setProperty('--split', mix.value + '%');
  mix.setAttribute('aria-valuetext', mix.value + ' percent daylight');
});
async function showTrail(index) {
  selected = (index + trails.length) % trails.length;
  const revision = ++sceneRevision;
  const [name, arabic, tip, alt] = trails[selected];
  const sources = ['trail-', 'night-'].map(prefix => 'assets/' + prefix + selected + '.webp');
  trailButtons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === selected)));
  await Promise.all(sources.map(src => {
    const img = new Image();
    img.src = src;
    return img.decode().catch(() => {});
  }));
  if (revision !== sceneRevision) return;
  [dayImage.src, nightImage.src] = sources;
  dayImage.alt = alt + ' in daylight';
  nightImage.alt = alt + ' at night';
  document.querySelector('#trail-name').textContent = name;
  document.querySelector('#trail-ar').textContent = arabic;
  document.querySelector('#trail-tip').textContent = tip;
  if (!reduceMotion.matches) compare.animate([{opacity: .65}, {opacity: 1}], {duration: 260});
}
trailButtons.forEach((btn, i) => btn.addEventListener('click', () => showTrail(i)));
document.querySelector('#prev-trail').addEventListener('click', () => showTrail(selected - 1));
document.querySelector('#next-trail').addEventListener('click', () => showTrail(selected + 1));

const rigs = {
  atlas: ['Atlas Raid', 'High-torque expedition 4×4', 8, '3,200'],
  sirocco: ['Sirocco GT', 'Modern sport utility 4×4', 8, '5,200'],
  ridge: ['Ridge RS', 'Lightweight rally 4×4', 6, '1,600']
};
const rigImage = document.querySelector('#rig-img');
const rigDisplay = document.querySelector('.rig-display');
const angle = document.querySelector('#rig-angle');
const rigButtons = [...document.querySelectorAll('[data-rig]')];
const featureImage = document.querySelector('#spec-img');
const featureTitle = document.querySelector('#spec-name');
let currentRig = 'atlas';
let angleAtStart = 4;
let dragStart = null;
const warmed = new Set();
function frameUrl(model, frame) {
  return 'assets/showroom/' + model + '-' + String(frame).padStart(2, '0') + '.webp';
}
function warmRig() {
  if (warmed.has(currentRig)) return;
  warmed.add(currentRig);
  for (let i = 0; i <= Number(angle.max); i++) {
    const image = new Image();
    image.src = frameUrl(currentRig, i);
  }
}
function setAngle(value) {
  const frame = Math.max(0, Math.min(Number(angle.max), Math.round(value)));
  angle.value = frame;
  rigImage.src = frameUrl(currentRig, frame);
}
function chooseRig(model) {
  currentRig = model;
  const [name, description, cylinders, cost] = rigs[model];
  rigButtons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.rig === model)));
  document.querySelector('#rig-name').textContent = name;
  document.querySelector('#rig-description').textContent = description;
  document.querySelector('#rig-engine').textContent = cylinders + ' cylinders';
  document.querySelector('#rig-price').textContent = cost + ' convoy points';
  rigImage.alt = name + ' in the Dune Bash showroom';
  const words = name.split(' ').map(word => {
    const span = document.createElement('span');
    span.textContent = word;
    return span;
  });
  featureTitle.replaceChildren(words[0], document.createElement('br'), words[1]);
  featureImage.dataset.model = model;
  featureImage.src = frameUrl(model, 4);
  setAngle(4);
  if (!reduceMotion.matches) featureImage.animate([{opacity:.35},{opacity:1}],{duration:280});
}
rigButtons.forEach(btn => btn.addEventListener('click', () => chooseRig(btn.dataset.rig)));
document.querySelector('#feature-next').addEventListener('click', () => {
  const models = Object.keys(rigs);
  chooseRig(models[(models.indexOf(currentRig) + 1) % models.length]);
});
angle.addEventListener('input', () => setAngle(Number(angle.value)));
rigDisplay.addEventListener('pointerenter', warmRig);
angle.addEventListener('focus', warmRig);
rigDisplay.addEventListener('pointerdown', event => {
  if (event.button !== 0 || event.target.closest('.rig-control')) return;
  warmRig();
  dragStart = event.clientX;
  angleAtStart = Number(angle.value);
  rigDisplay.setPointerCapture(event.pointerId);
});
rigDisplay.addEventListener('pointermove', event => {
  if (dragStart === null) return;
  setAngle(angleAtStart + (event.clientX - dragStart) * 22 / rigDisplay.clientWidth);
});
rigDisplay.addEventListener('lostpointercapture', () => { dragStart = null; });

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
for (const section of document.querySelectorAll('.section-intro,.trail-head,.release-text')) {
  entrances.observe(section);
}
