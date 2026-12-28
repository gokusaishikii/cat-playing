import {clamp,mix,ramp,distance} from './brush.js';
import {english,shortStory} from './story.js';
import {paintKitten} from './kitten.js';
import {paintYarn} from './toy.js';
import {layout,inPage,seated,plan,sample,doubleWindow} from './motion.js';
import {idleClock,idlePose,startPet,petPose,petKinds} from './reactions.js';
import {unlockSound,playSound,scheduleSound,hush} from './sound.js';
import {Page} from './typesetter.js';

const $=q=>document.querySelector(q);
const play=$('#play'),art=$('#art'),words=$('#words'),editor=$('#editor');
const c=art.getContext('2d'),page=new Page(words);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let anim=reduced.matches?0:1;
function loadStory(){
  let saved;
  try {saved=localStorage.getItem('ink-cat-story')?.trim()}catch{}
  if(!saved)return english;
  // Recognize the old second preset while keeping readers’ custom text.
  if(saved.length===1157){
    let check=0;
    for(let i=0;i<saved.length;i++)check=(Math.imul(check,31)+saved.charCodeAt(i))>>>0;
    if(check===974849628)return shortStory;
  }
  return saved;
}
let story=loadStory();
let L,D=1,catContains=()=>false;
let ball={x:0,y:0,rotation:0,side:1,vx:0,vy:0};
let pin=null,cursor=null,hover=false,down=null,prevTap=null,prevPet=null;
let job=null;
let gx=-.96,gy=.16,t=0,last=0,raf=0;
let idle=idleClock(),petAction=null,nextPet=0;
const fine=()=>!matchMedia('(pointer:coarse)').matches;
const clock=()=>performance.now()*.001;
const smoothTo=(a,b,s,dt)=>mix(a,b,1-Math.exp(-s*dt));

function resetText(){
  $('#reading').textContent=story;
  page.compose(story,L.w,L.h);
  const parked=distance(ball,L.park)<.1;
  const line=Math.floor((L.y-37*L.u-page.start)/page.advance);
  L.park.y=page.start+(line+.5)*page.advance;
  if(parked)Object.assign(ball,L.park);
}
function resize(){
  const view=play.getBoundingClientRect();
  const w=Math.round(view.width),h=Math.round(view.height),dpr=clamp(devicePixelRatio||1,1,2.4);
  if(w<48||h<52||L&&L.w===w&&L.h===h&&D===dpr)return;
  L=layout(w,h);D=dpr;
  for(const canvas of [words,art]){
    canvas.width=Math.round(w*D);canvas.height=Math.round(h*D);
    canvas.getContext('2d').setTransform(D,0,0,D,0,0);
  }
  job=down=prevTap=prevPet=null;forget();petAction=null;idle=idleClock(t);hush();
  Object.assign(ball,L.park,{vx:0,vy:0});
  resetText();draw(.001);
}

function pointAt(p){
  const next=inPage(L,p);
  ball.rotation+=anim*(next.x-ball.x)/L.r*.52;
  Object.assign(ball,next,{vx:0,vy:0});
}
function disturb(point,scrub=false,upgrade=null){
  hush();unlockSound();
  prevPet=petAction=null;
  // A second press picks up both wrists at their actual screen positions.
  // The jump clock starts on that press, even for a slow double-tap.
  const jumping=!!upgrade||scrub;
  const carry=job?sample(L,job,job.time):null;
  job={...plan(L,upgrade?.point||point,jumping,!anim),time:0,carry,began:clock()};
  // Schedule from the gesture rather than counting rendered frames. The
  // first contact is later than the double-click window.
  scheduleSound(jumping?'jump':'swat',jumping?.18:job.start);
  pointAt(job.point);setCursor(job.point,false);
  return job;
}
function setCursor(p,pet){
  // When entering the coat, park the wool on the same side so it doesn't
  // cross the face. A tap itself freezes it without initiating a play action.
  if(pet&&!hover&&!job){
    freezeToy();
    const step=(pin.x<L.x?-1:1)*L.r*.42;
    for(let i=0;i<32&&coversFur(pin);i++)pin.x+=step;
  }
  cursor=p;hover=pet;
  if(!pet)pin=null;
  play.classList.toggle('pet',pet);
}
function coversFur(p){
  if(catContains(p))return true;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    if(catContains({x:p.x+1.23*L.r*Math.cos(a),y:p.y+1.23*L.r*Math.sin(a)}))return true;
  }
  return false;
}
function freezeToy(){
  pin={x:ball.x,y:ball.y};ball.vx=ball.vy=0;
}
function petCat(p){
  // The toy stays put through a pet. No swat or jump is queued.
  prevTap=job=null;
  unlockSound();playSound('pet');
  setCursor(p,true);freezeToy();
  prevPet={time:clock(),point:p};
  const side=p.x<L.x?-1:1;
  petAction=startPet(nextPet,side,t,petAction,anim);
  nextPet=(nextPet+1)%petKinds.length;
  idle=idleClock(t+petAction.duration);
}
function forget(){
  cursor=pin=null;hover=false;ball.vx=ball.vy=0;play.classList.remove('pet');
}
function follow(dt,target){
  const before=ball.x;
  if(!anim){
    ball.x=target.x;ball.y=target.y;ball.vx=ball.vy=0;
  }else {
    const k=cursor&&!hover?38:18;
    for(let i=0;i<dt;){
      const step=Math.min(1/120,dt-i);i+=step;
      ball.vx+=((target.x-ball.x)*k*k-1.74*k*ball.vx)*step;
      ball.vy+=((target.y-ball.y)*k*k-1.74*k*ball.vy)*step;
      ball.x+=step*ball.vx;ball.y+=step*ball.vy;
    }
  }
  Object.assign(ball,inPage(L,ball));
  ball.rotation+=anim*(ball.x-before)/L.r*.55;
}
function draw(dt){
  t+=dt;
  if(job&&job.time>=job.duration)job=null;
  let pose;
  if(job){
    const waiting=down?.upgrade===job&&clock()-down.time<.72;
    if(!waiting){
      let next=Math.min(clock()-job.began,job.duration);
      // On a slow screen always show the first two-paw contact, even
      // if no frame arrived during the short hold.
      if(job.time<job.start&&next>job.start+.05){
        next=job.start+.025;
        job.began=clock()-next;
      }
      job.time=next;
    }
    pose=sample(L,job,job.time);
    // Keep the passage and marker at the click; only the cat reaches.
    Object.assign(ball,job.point,{vx:0,vy:0});
  }else{
    const target=hover?pin:cursor;
    if(target)follow(dt,inPage(L,target));
    pose={body:seated(L)};
  }
  const {body}=pose;
  // Guide the free end away from the pads unless we are at a page edge.
  if(ball.x<3.26*L.r)ball.side=-1;
  else if(ball.x>L.w-3.26*L.r)ball.side=1;
  else if(ball.x>body.x+L.r&&ball.x<L.w-3.6*L.r)ball.side=-1;
  else if(ball.x<body.x-L.r&&ball.x>3.6*L.r)ball.side=1;

  const dx=(ball.x-body.x)/L.u+14,dy=(ball.y-body.y)/L.u+111;
  const length=Math.max(54,Math.hypot(dx,dy));
  gx=smoothTo(gx,dx/length,16.3,dt);
  gy=smoothTo(gy,dy/length,16.3,dt);
  if(petAction&&t-petAction.start>=petAction.duration)petAction=null;
  const affection=petPose(petAction,t,anim);
  const quiet=!job&&!petAction;
  const idleState=idlePose(idle,t,anim);
  const {pet,bob}=affection;
  const state={...pose,ball,t,anim,gx,gy,pet,bob,affection,
    blink:quiet?idleState.blink:0,
    swivel:quiet?idleState.swivel:affection.tail,
    ear:quiet?idleState.ear:affection.ear};
  c.clearRect(0,0,L.w,L.h);
  const inHand=body.reach>.6;
  const wrap=page.begin(state);
  if(inHand)paintYarn(c,L,ball,t,anim,'thread',wrap);
  catContains=paintKitten(c,L,state,wrap);
  paintYarn(c,L,ball,t,anim,inHand?'ball':'both',wrap);
  if(wrap)page.paint(ball,L.r,pose);
}

function frame(ms){
  raf=requestAnimationFrame(frame);
  if(editor.open||!L)return;
  const busy=job||down||Math.hypot(ball.vx,ball.vy)>9||petAction;
  if(ms-last<1000/(busy?64:(anim?31:15))-1)return;
  const dt=clamp((ms-last)*.001,.001,.10);
  last=ms;draw(dt);
}
function point(e) {
  const box=play.getBoundingClientRect();
  return {x:e.clientX-box.left,y:e.clientY-box.top};
}
play.addEventListener('pointermove',e=>{
  if(!L||!e.isPrimary||(e.pointerType==='touch'&&!down))return;
  const p=point(e);
  if(down&&distance(p,down.point)>11)down.drag=true;
  if(down?.pet&&!down.drag)return;
  setCursor(p,catContains(p));
});
play.addEventListener('pointerdown',e=>{
  if(!L||!e.isPrimary||e.button!==0)return;
  const p=point(e),now=clock();
  // Classify the second press before hit testing a paw that just moved
  // into the same location as the original ball.
  const upgrade=prevTap&&now-prevTap.time<=doubleWindow&&distance(prevTap.point,p)<=25
    ?prevTap.action:null;
  if(upgrade)hush();
  const repeatPet=prevPet&&now-prevPet.time<=doubleWindow&&distance(prevPet.point,p)<=18;
  const pet=!upgrade&&(!!repeatPet||(catContains(p)&&distance(p,ball)>L.r));
  setCursor(p,pet);
  if(pet)freezeToy();
  else if(!job)pointAt(p);
  down={point:p,id:e.pointerId,pet,upgrade,time:now};
  play.setPointerCapture(e.pointerId);
});
play.addEventListener('pointerup',e=>{
  if(!down||down.id!==e.pointerId)return;
  const p=point(e),now=clock();
  if(!down.drag&&distance(p,down.point)<=12&&now-down.time<.72){
    if(down.pet)petCat(p);
    else{
      const action=disturb(p,false,down.upgrade);
      prevTap=down.upgrade?null:{time:now,point:p,action};
    }
  }else prevTap=null;
  down=null;
  if(p.x<0||p.y<0||p.x>L.w||p.y>L.h)forget();
});
play.addEventListener('pointercancel',()=>{down=prevTap=null;forget()});
play.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!down)forget()});
play.addEventListener('dblclick',e=>e.preventDefault());
play.addEventListener('contextmenu',e=>e.preventDefault());
if(!fine()){
  $('#swat span').textContent='Tap to swat';
  $('#scrub span').textContent='Double-tap to jump';
  play.setAttribute('aria-label','Drag to move the yarn. Tap to swat. Double-tap to jump. Tap the cat to pet her.');
}

play.addEventListener('keydown',e=>{
  const delta=Math.max(20,L.u*32);
  if([' ','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(e.key))e.preventDefault();
  const pos={...(cursor||ball)};
  switch(e.key){
    case ' ':case 'Enter':
      if(!e.repeat){if(hover)petCat(pos);else disturb(pos,e.key==='Enter')}
      return;
    case 'ArrowLeft':pos.x-=delta;break;
    case 'ArrowRight':pos.x+=delta;break;
    case 'ArrowUp':pos.y-=delta;break;
    case 'ArrowDown':pos.y+=delta;break;
    case 'Escape':job=prevTap=petAction=null;hush();forget();pointAt(L.park);return;
    default:return;
  }
  const p=inPage(L,pos);setCursor(p,catContains(p));
});
$('#swat').onclick=()=>disturb(ball);
$('#scrub').onclick=()=>disturb(ball,true);

const draft=$('#draft');
function evaluate(){
  const value=draft.value.trim();
  $('#apply').disabled=!value;
  $('#status').textContent=value?'Short texts repeat to fill the page.':'Write or choose a story.';
  $('#count').textContent=draft.value.length+' / 16,000';
  for(const [id,s] of [['#short',shortStory],['#original',english]])$(id).setAttribute('aria-pressed',String(value===s));
}
$('#edit').onclick=()=>{job=prevTap=petAction=null;hush();draft.value=story;evaluate();editor.showModal();draft.scrollTop=0;forget()};
for(const [id,s] of [['#short',shortStory],['#original',english]])$(id).onclick=()=>{draft.value=s;evaluate();draft.scrollTop=0};
draft.addEventListener('input',evaluate);
$('#cancel').onclick=$('.close').onclick=()=>editor.close();
$('#form').onsubmit=e=>{
  e.preventDefault();const s=draft.value.trim();if(!s)return;
  story=s;
  try {localStorage.setItem('ink-cat-story',s===english?'':s)}catch{}
  resetText();editor.close();
};
editor.addEventListener('click',e=>{
  const b=editor.getBoundingClientRect();
  if(e.target===editor&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))editor.close();
});
editor.onclose=()=>{last=performance.now();draw(.001)};
reduced.addEventListener('change',()=>{anim=reduced.matches?0:1;page.last=null});
new ResizeObserver(resize).observe(play);
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(raf);
  if(document.hidden)hush();
  if(!document.hidden){last=performance.now();raf=requestAnimationFrame(frame)}
});
window.addEventListener('blur',()=>{down=prevTap=null;forget()});
resize();raf=requestAnimationFrame(frame);
