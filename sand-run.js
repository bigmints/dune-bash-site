// The sand run uses metres for the course and a 220-unit-high drawing surface.
const canvas = document.querySelector('#sand-run');
const ctx = canvas.getContext('2d');
const gas = document.querySelector('#throttle');
const tip = document.querySelector('#run-tip');
const distanceLabel = document.querySelector('#run-distance');
const finish = 300;
const scale = 8;
let width = 600;
let distance, speed, height, fallSpeed, elapsed, airborne, finished;
let held = false;
let frame = 0;
let last = 0;
let best = 0;
try { best = Number(localStorage.getItem('sand-run-best')) || 0; } catch {}

function ground(m) {
  return 163 + 18 * Math.sin(m / 10 + .6) + 12 * Math.sin(m / 18 - .8) + 5 * Math.sin(m / 5 + .4);
}
function resetRun() {
  distance = speed = fallSpeed = elapsed = 0;
  height = ground(0);
  airborne = finished = false;
  gas.innerHTML = 'Hold to drive <b aria-hidden="true">→</b>';
  tip.textContent = best ? 'Best run · ' + best.toFixed(1) + ' s' : 'Hold here or press Space';
  distanceLabel.textContent = '0 / 300 m';
}
function polygon(points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fill();
}
function disk(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function ridge(base, amplitude, frequency, drift, color, jagged) {
  const points = [[-4, 224]];
  for (let x = -4; x <= width + 6; x += 4) {
    const t = (x + distance * drift) / frequency;
    const wave = Math.sin(t) + .55 * Math.sin(2.3 * t + 1.5) + .24 * Math.sin(4.7 * t);
    const y = base - amplitude * (jagged ? Math.abs(wave) : wave);
    points.push([x, y]);
  }
  points.push([width + 6, 224]);
  polygon(points, color);
}
function truck(x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#222921';
  ctx.fillRect(-23,-16,46,10);
  polygon([[-25,-19],[-20,-28],[6,-28],[17,-20],[25,-18],[24,-10],[-25,-10]],'#fa6d2b');
  polygon([[-19,-27],[-5,-27],[-5,-20],[-20,-20]],'#364f4c');
  polygon([[-3,-27],[5,-27],[14,-20],[-3,-20]],'#7db7aa');
  polygon([[-24,-19],[21,-19],[25,-17],[-25,-16]],'#ffc588');
  ctx.fillStyle='#262c27'; ctx.fillRect(-22,-30,29,2);ctx.fillRect(-29,-20,5,12);
  ctx.fillStyle='#ffffc7';ctx.fillRect(22,-17,4,3);
  ctx.fillStyle='#302923';ctx.fillRect(-24,-44,1.2,24);
  polygon([[-23,-44],[-12,-42],[-23,-38]],'#ff6025');
  for (const wheel of [-16,15]) {
    disk(wheel,-6,7,'#252c28'); disk(wheel,-6,3.6,'#d5b883'); disk(wheel,-6,1.6,'#57584b');
  }
  ctx.restore();
}
function draw() {
  const unit = canvas.height / 220;
  ctx.setTransform(unit,0,0,unit,0,0);
  width = canvas.width / unit;
  const sky = ctx.createLinearGradient(0,0,0,178);
  sky.addColorStop(0,'#77b9bd');sky.addColorStop(.5,'#f5c58c');sky.addColorStop(1,'#f3a66c');
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,220);
  disk(width * .76 - distance * .035,50,26,'#ffe8a7');
  ridge(116,20,63,.44,'#bd8270',true);
  ridge(132,19,76,.85,'#a76b5d',true);
  ridge(144,13,82,1.4,'#e6a267',false);
  ridge(157,13,69,2.2,'#c87c4e',false);
  const anchor = Math.min(136,width*.27);
  const origin = distance - anchor/scale;
  const sand = [[-4,224]];
  for (let x=-4;x<=width+5;x+=3) sand.push([x,ground(origin+x/scale)]);
  sand.push([width+5,224]);
  polygon(sand,'#9c5536');
  for(let band=0;band<3;band++) {
    const points=[];
    for(let x=-4;x<=width+5;x+=4) points.push([x,ground(origin+x/scale) + band*7 + 2]);
    for(let i=points.length-1;i>=0;i--) points.push([points[i][0],points[i][1]+(band?1:3)]);
    polygon(points,band?'#b76b43':'#ffcb84');
  }
  for(const mark of [100,200,finish]) {
    const x=anchor+(mark-distance)*scale;
    if(x < -42 || x > width) continue;
    const y=ground(mark);
    ctx.fillStyle='#33382f';ctx.fillRect(x,y-36,2,36);
    polygon([[x+2,y-36],[x+28,y-32],[x+2,y-24]],'#fee9b3');
    ctx.fillStyle='#332d21';ctx.font='bold 7px monospace';ctx.fillText(String(mark),x+3,y-29);
  }
  if (speed>2 && !airborne) {
    for(let i=0;i<8;i++) {
      const phase=(distance*.12+i/8)%1;
      disk(anchor-22-phase*49,height-6-phase*9+3*Math.sin(i*4),1+phase*3,'rgba(255,214,150,'+(.52*(1-phase))+')');
    }
  }
  const angle = Math.atan((ground(distance+1)-ground(distance-1))/(2*scale));
  truck(anchor,height,Math.max(-.43,Math.min(.43,angle)) * (airborne ? .55 : 1));
}
function resize() {
  const box = canvas.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1,2);
  canvas.width = Math.round(box.width*dpr);
  canvas.height = Math.round(box.height*dpr);
  draw();
}
function releaseGas() {
  held=false;
  gas.classList.remove('held');
}
function step(now) {
  const seconds = last ? (now-last)/1000 : 0;
  const dt = Math.min(seconds,.05);
  last=now;
  elapsed+=seconds;
  const prev=distance;
  const slope=(ground(distance+1)-ground(distance-1))/(2*scale);
  const acceleration = (held ? (airborne?1:13) : -13) + slope*10;
  speed = Math.max(0,Math.min(26,speed+acceleration*dt));
  distance = Math.min(finish,distance+speed*dt);
  const floor=ground(distance);
  if(airborne){
    fallSpeed+=172*dt; height+=fallSpeed*dt;
    if(height>=floor){height=floor;airborne=false;speed*=.80;}
  } else {
    height=floor;
    if(held && speed>18 && slope<0 && ground(distance+2)-2*floor+ground(distance-2)>.8){
      airborne=true;fallSpeed=slope*speed*scale-21;
    }
  }
  if(Math.floor(prev)!==Math.floor(distance)) distanceLabel.textContent=Math.floor(distance)+' / 300 m';
  tip.textContent=airborne?'Wheels up!':speed>0?Math.round(speed*3.6)+' km/h  ·  '+elapsed.toFixed(1)+' s':'Hold here or press Space';
  draw();
  if(distance>=finish){
    finished=true;releaseGas();
    best=best?Math.min(best,elapsed):elapsed;
    try {localStorage.setItem('sand-run-best',String(best));} catch {}
    tip.textContent='Finish · '+elapsed.toFixed(1)+' s';
    document.querySelector('#run-result').textContent='All three flags in '+elapsed.toFixed(1)+' seconds.';
    gas.textContent='Run again ↻';
  }
  if(!finished && (held || speed>.02 || airborne)) frame=requestAnimationFrame(step);
  else {frame=0;last=0;}
}
function startGas() {
  if(held) return;
  if(finished) resetRun();
  held=true;
  gas.classList.add('held');
  if(!frame) frame=requestAnimationFrame(step);
}
gas.addEventListener('pointerdown',event=>{
  if(event.button!==0) return;
  event.preventDefault();gas.setPointerCapture(event.pointerId);gas.focus({preventScroll:true});startGas();
});
for(const name of ['pointerup','pointercancel','lostpointercapture']) gas.addEventListener(name,releaseGas);
gas.addEventListener('keydown',event=>{
  if(event.code==='Space' || event.key==='Enter'){event.preventDefault();if(!event.repeat)startGas();}
});
gas.addEventListener('keyup',event=>{
  if(event.code==='Space' || event.key==='Enter'){event.preventDefault();releaseGas();}
});
gas.addEventListener('blur',releaseGas);
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.code !== 'Space' || event.target !== document.body) return;
  const rect = canvas.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) return;
  event.preventDefault();
  gas.focus({preventScroll:true});
  startGas();
});
function pauseRun() {
  releaseGas();cancelAnimationFrame(frame);frame=0;last=0;
}
window.addEventListener('blur',pauseRun);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseRun();});
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)pauseRun();}).observe(canvas);
resetRun();
new ResizeObserver(resize).observe(canvas);
resize();
