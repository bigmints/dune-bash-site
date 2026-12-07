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
const film = document.querySelector('#hero-film');
const original = 'assets/maliha/drive.m3u8';
let inView = false;
let wantsPlayback = !reduceMotion.matches && !navigator.connection?.saveData;
let started = false;
let hls;
let usingYouTube = false;
let youtube;
let youtubeReady = false;
let resumeAt = 0;

function shouldPlay() {
  return wantsPlayback && inView && !document.hidden && !dialog.open;
}

function showMotionState(playing) {
  const label = playing ? 'Pause background video' : 'Play background video';
  motion.textContent = playing ? 'Ⅱ' : '▶';
  motion.setAttribute('aria-label', label);
  motion.title = label;
}

function playing() {
  if (!shouldPlay()) {
    syncHero();
    return;
  }
  filmWindow.classList.add('playing');
  showMotionState(true);
}

function enableControls() {
  sound.hidden = false;
  seek.disabled = false;
}

function playBlocked() {
  wantsPlayback = false;
  showMotionState(false);
}

function syncHero() {
  if (!started && shouldPlay()) {
    started = true;
    loadOriginal();
    return;
  }
  if (usingYouTube) {
    if (youtubeReady) {
      if (shouldPlay()) youtube.playVideo();
      else youtube.pauseVideo();
    }
  } else if (shouldPlay() && film.readyState >= HTMLMediaElement.HAVE_METADATA) {
    film.play().catch(error => {
      if (error.name === 'NotAllowedError') playBlocked();
    });
  } else if (!shouldPlay()) {
    film.pause();
  }
}

function loadScript(src, onload, onerror) {
  const script = document.createElement('script');
  script.src = src;
  script.onload = onload;
  script.onerror = onerror;
  document.head.append(script);
}

function loadOriginal() {
  if (film.canPlayType('application/vnd.apple.mpegurl')) {
    film.src = original;
    film.load();
    return;
  }
  loadScript('assets/vendor/hls.light.min.js', () => {
    if (!window.Hls?.isSupported()) {
      loadYouTube();
      return;
    }
    hls = new Hls({ maxBufferLength: 12, backBufferLength: 8 });
    hls.on(Hls.Events.ERROR, (_, error) => { if (error.fatal) loadYouTube(); });
    hls.loadSource(original);
    hls.attachMedia(film);
  }, loadYouTube);
}

function noVideo() {
  youtubeReady = false;
  filmWindow.classList.remove('playing');
  motion.hidden = true;
  sound.hidden = true;
  seek.disabled = true;
}

function loadYouTube() {
  if (usingYouTube) return;
  usingYouTube = true;
  resumeAt = Math.floor(film.currentTime || 0);
  const muted = film.muted;
  hls?.destroy();
  film.pause();
  film.removeAttribute('src');
  film.load();
  film.remove();
  filmWindow.classList.remove('playing');
  seek.disabled = true;
  sound.hidden = true;
  window.onYouTubeIframeAPIReady = () => {
    const mount = document.createElement('div');
    filmWindow.append(mount);
    youtube = new YT.Player(mount, {
      host: 'https://www.youtube-nocookie.com',
      videoId: 'uRyqKB-9WV8',
      width: filmWindow.clientWidth,
      height: filmWindow.clientHeight,
      playerVars: { controls: 0, playsinline: 1, disablekb: 1, loop: 1, playlist: 'uRyqKB-9WV8', origin: location.origin, rel: 0, start: resumeAt },
      events: {
        onReady() {
          youtubeReady = true;
          const iframe = youtube.getIframe();
          iframe.tabIndex = -1;
          iframe.title = 'Dune Bash — 10 minutes of uncut Maliha gameplay';
          if (muted) youtube.mute();
          enableControls();
          syncHero();
        },
        onStateChange({ data }) {
          if (data === YT.PlayerState.PLAYING) playing();
          else if (data === YT.PlayerState.PAUSED || data === YT.PlayerState.ENDED) showMotionState(false);
        },
        onAutoplayBlocked: playBlocked,
        onError: noVideo
      }
    });
  };
  loadScript('https://www.youtube.com/iframe_api', null, noVideo);
}

film.addEventListener('loadedmetadata', () => {
  if (usingYouTube) return;
  enableControls();
  syncHero();
});
film.addEventListener('playing', playing);
film.addEventListener('pause', () => { if (!usingYouTube) showMotionState(false); });
film.addEventListener('error', loadYouTube);
motion.addEventListener('click', () => {
  wantsPlayback = !started || (usingYouTube && youtubeReady
    ? youtube.getPlayerState() !== YT.PlayerState.PLAYING : film.paused);
  syncHero();
});
sound.addEventListener('click', () => {
  const turningOn = usingYouTube ? youtube.isMuted() : film.muted;
  if (usingYouTube) {
    if (turningOn) youtube.unMute();
    else youtube.mute();
  } else film.muted = !turningOn;
  if (turningOn) {
    wantsPlayback = true;
    syncHero();
  }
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
  if (youtubeReady) youtube.seekTo(Number(seek.value), true);
  else if (!usingYouTube) film.currentTime = Number(seek.value);
  scrubbing = false;
});
seek.addEventListener('pointercancel', () => { scrubbing = false; });
setInterval(() => {
  if (seek.disabled || !inView || document.hidden || scrubbing) return;
  const seconds = Math.floor((youtubeReady ? youtube.getCurrentTime() : film.currentTime) || 0);
  const duration = Math.floor(youtubeReady ? youtube.getDuration() : film.duration);
  if (duration > 0 && Number.isFinite(duration)) seek.max = duration;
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
  const sources = ['day-', 'night-'].map(prefix => 'assets/art/trails/' + prefix + selected + '.webp');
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
  return 'assets/art/garage/' + model + '-' + String(frame).padStart(2, '0') + '.webp';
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
  rigImage.alt = name + ' in the Dune Bash vehicle art series';
  const words = name.split(' ').map(word => {
    const span = document.createElement('span');
    span.textContent = word;
    return span;
  });
  featureTitle.replaceChildren(words[0], document.createElement('br'), words[1]);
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
