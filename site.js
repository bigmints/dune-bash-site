const scenes = document.querySelectorAll('[data-mode]');
const shots = document.querySelectorAll('.shot');
const driveby = document.querySelector('.driveby');
const playScene = document.querySelector('.scene-play');
let lighting = 'day';

function stopScene() {
  driveby.pause();
  driveby.hidden = true;
  playScene.textContent = '▶ Play scene';
  playScene.setAttribute('aria-pressed', 'false');
}

playScene.addEventListener('click', () => {
  if (!driveby.hidden) {
    stopScene();
    return;
  }
  const source = 'assets/' + lighting + '-run.mp4';
  if (driveby.getAttribute('src') !== source) driveby.src = source;
  driveby.hidden = false;
  playScene.textContent = 'Ⅱ Pause scene';
  playScene.setAttribute('aria-pressed', 'true');
  driveby.play().catch(error => {
    if (error.name !== 'AbortError') stopScene();
  });
});
for (const button of scenes) {
  button.addEventListener('click', () => {
    if (lighting === button.dataset.mode) return;
    stopScene();
    lighting = button.dataset.mode;
    const night = lighting === 'night';
    shots[0].hidden = night;
    shots[1].hidden = !night;
    for (const item of scenes) item.setAttribute('aria-pressed', String(item === button));
  });
}

const trails = [
  ['Maliha', 'مليحة', 'Fossil Rock on the horizon. Look for the low gap in the ridge and carry your speed through the bowl.', 'Layered rock rising above the dunes in Maliha'],
  ['Nahil', 'ناهل', 'Date palms mark the farm edge. Follow the marshal through the low dunes and pick your moment to pass.', 'Date palms along the Nahil trail'],
  ['Al Qua', 'القوع', 'Headlights on. Follow the red tail lights past the stargazers’ camp and keep moving through the soft bowls.', 'A stargazing camp under the Al Qua night sky'],
  ['Badayar', 'البداير', 'Big Red fills the windscreen. Ease off at the lip and let the wheels settle on the way down.', 'The steep orange face of a dune in Badayar'],
  ['Sweihan', 'سويحان', 'The ridges come in pairs. Where you cross the first one sets up your climb over the next.', 'Dunes behind the rails of the Sweihan racecourse'],
  ['Liwa', 'ليوا', 'Past the floodlights, the longest climb is waiting. Build speed at the bottom and save some for the crest.', 'The floodlit hill-climb grounds in Liwa']
];
const buttons = document.querySelectorAll('[data-trail]');
for (const button of buttons) {
  button.addEventListener('click', () => {
    const index = Number(button.dataset.trail);
    const [name, arabic, tip, alt] = trails[index];
    const picture = document.querySelector('#trail-img');
    picture.src = 'assets/trail-' + index + '.webp';
    picture.alt = alt;
    document.querySelector('#route-name').textContent = name;
    document.querySelector('#route-ar').textContent = arabic;
    document.querySelector('#route-tip').textContent = tip;
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
  });
}

const player = document.querySelector('#player');
const video = player.querySelector('video');
for (const link of document.querySelectorAll('[data-film]')) {
  link.addEventListener('click', event => {
    if (!player.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    stopScene();
    player.showModal();
    video.play().catch(() => {});
  });
}
document.querySelector('#close-film').addEventListener('click', () => player.close());
player.addEventListener('click', event => {
  if (event.target === player) player.close();
});
player.addEventListener('close', () => video.pause());

const copyLink = document.querySelector('.copy-link');
if (navigator.clipboard?.writeText) {
  copyLink.hidden = false;
  copyLink.addEventListener('click', async () => {
    const link = new URL('#get-the-app', document.querySelector('link[rel="canonical"]').href);
    const status = document.querySelector('.copy-status');
    try {
      await navigator.clipboard.writeText(link.href);
      status.textContent = 'Game link copied.';
    } catch {
      status.textContent = link.href;
    }
  });
}
