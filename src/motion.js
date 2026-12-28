import {clamp,ramp,mix,between,distance,unit,add,tau} from './brush.js';

export function layout(w,h){
  // A round body with readable columns on both sides, even on a phone.
  const breadth=.51+.056*ramp(w,370,860);
  const u=Math.min(h*.72/427,w*breadth/386);
  const x=w*.5-5*u,y=h*.5+17*u;
  const r=clamp(25.5*u,Math.min(15.7,w*.043,34*u),Math.max(38,21*u));
  return {w,h,u,x,y,r,park:{x:x-241*u,y:y-37*u}};
}
export function inPage(L,p){
  const pad=L.r+3;
  return {x:clamp(p.x,pad,L.w-pad),y:clamp(p.y,pad,L.h-pad)};
}
export const doubleWindow=.32;

// Model space origin is in the chest. Transform around the seated baseline.
export function seated(L){
  return {x:L.x,y:L.y,u:L.u,sx:1,sy:1,air:0,jump:0,press:0,reach:0,swish:0,dir:-1};
}

// Smooth key poses. Keep the tangent zero when an axis reverses direction.
// This keeps a held contact still, without freezing the rest of the hand.
function curve(keys,t) {
  let i=0;
  while(i<keys.length-2&&t>keys[i+1][0])i++;
  const b=keys[i],c=keys[i+1],a=keys[i-1]||b,d=keys[i+2]||c;
  const span=c[0]-b[0],s=clamp((t-b[0])/span);
  const tangent=(l,m,r,j)=>(r[j]-m[j])*(m[j]-l[j])<=0?0:
    (r[j]-l[j])*span/(r[0]-l[0]);
  return b.slice(1).map((_,k)=>{
    const j=k+1;
    return mix(b[j],c[j],s*s*(3-2*s))+
      s*(1-s)*((1-s)*tangent(a,b,c,j)-s*tangent(b,c,d,j));
  });
}

// The per-paw tracks run in a frame pointing at the wool. The values
// are setback and spread in ball radii, wrist bend in degrees and palm roll.
// An open paw turns edge-on and then shows its back during a hooked sweep.
const leftTrack=[
  [0,    5.2, 1.65, 24,  .8],
  [.138, 4.9, 2.15, 17, 1],
  [.212, 5.3, 3.35,-39,-.96],
  [.277, 3.6,  .35, 55, 1],
  [.340,   0,    0, 29, 1],
  [.395,   0,    0,  1, .84],
  [.463, 4.6, 3.18,-54,-1],
  [.525, 4.2, 1.88, 14, .92],
  [.604, 3.3, -.65, 59, 1],
  [.682,  .1,  .98, 15, .95],
  [.741,   0,    0,-28,-.85],
  [.817, 3.7, -.52, 60, 1],
  [.891, 4.8,-3.65, 86,-.96],
  [1.01, 4.9,-2.14, 74,-1],
  [1.10, 4.9,    0, 48,-1]
];
const rightTrack=[
  [0,    3.8, 2.2, 74,-1],
  [.172, 2.7,  .8, 101,-1],
  [.225, 2.1,  .3,  12, 1],
  [.29,   .1,  .2, -14, 1],
  [.34,    0,   0,   7, .85],
  [.395,   0,   0,  41, .98],
  [.475, 2.4,  .3,  19, .9],
  [.55,  3.8,-1.6, -65, 1],
  [.62,    0,   0,  93,-1],
  [.697, 3.1,-2.8, -64, 1],
  [.752, 2.6,  .3, -10, .95],
  [.814,  .1,  .3,   9, 1],
  [.888, 2.9,  .9,  99,-1],
  [.973, 2.7, 1.2,  96,-1],
  [1.10, 4.8,  .8,  48,-1]
];
const shape=[
  [0,1,1],[.073,.968,.888],[.159,1.158,.684],[.18,1.125,.70],
  [.254,.87,.94],[.328,.896,.905],[.442,.99,.858],
  [.554,1.017,.87],[.665,.941,.99],[.70,.985,1],
  [.762,1.064,.91],[.91,1,1]
];
const flightStart=.18,flightEnd=.70;
function leap(L,body,t){
  const [sx,sy]=curve(shape,t);
  const q=clamp((t-flightStart)/(flightEnd-flightStart));
  body.air=4*q*(1-q);
  body.jump=105*L.u*body.air;
  body.sx=sx;body.sy=sy;
  body.y=L.y+193*L.u*(1-sy)-body.jump;
  body.press=ramp(t,.008,.155)*(1-ramp(t,.18,.27));
}

// Adapt the wrists to the page boundaries without changing the target.
function contacts(L,point,axis,normal,pad){
  const radius=L.r+.55*pad;
  return [-1,1].map(side=>{
    const goal=add({x:-axis.x*.40,y:-axis.y*.40},normal,side*.9165);
    let best=null,score=-Infinity;
    for(let i=0;i<96;i++){
      const angle=i*tau/96;
      const ray={x:Math.cos(angle),y:Math.sin(angle)};
      const p=add(point,ray,radius);
      const space=Math.min(p.x,p.y,L.w-p.x,L.h-p.y);
      const rank=ray.x*goal.x+ray.y*goal.y-5*clamp(1-space/(pad*1.33));
      if(rank>score){best=p;score=rank}
    }
    return best;
  });
}
export function plan(L,p,scrub=false,reduced=false){
  const {x,y,u}=L;
  const point=inPage(L,p);
  const axis=unit(point.x-x,point.y-y-u*24);
  if(!axis.x&&!axis.y)axis.y=-1;
  const normal={x:-axis.y,y:axis.x};
  const dir=axis.x<0?-1:1;
  const pad=clamp(25.1*u,Math.min(L.r*.85,14),L.r*1.03);
  const tips=contacts(L,point,axis,normal,pad);
  const start=.34,end=scrub?.844:.82;
  return {point,scrub,dir,axis,normal,pad,tips,start,end,duration:1.095,reduced};
}

// Delay the second wrist. Both emerge from in front of the chest and cut
// back across each other just before folding underneath the chin.
function pawPose(L,a,body,side,t){
  const {point,axis,normal,dir,pad,tips,scrub,reduced}=a;
  const lead=side===-dir;
  const physical=side*(normal.x*53+normal.y*17<0?-1:1);
  const old=a.carry?.paws.find(p=>p.physical===physical);
  const {u,r}=L;
  const shoulder={x:body.x+physical*50*u*body.sx,y:body.y+(24+physical*16)*u*body.sy};
  const rest={x:body.x+physical*32*u*body.sx,y:body.y+167*u*body.sy};
  const pace=scrub&&!reduced;
  const enter=lead?ramp(t,0,pace?.169:.143):ramp(t,pace?.035:.056,pace?.188:.218);
  const back=lead?ramp(t,.882,1.036):ramp(t,.92,1.095);
  const progress=mix(old?.progress||0,1,enter)*(1-back);
  const P=lead?0:1;
  const track=lead?leftTrack:rightTrack;
  const time=pace&&t<.34?mix(0,.34,(t/.34)**1.37):t;
  const [behind,spread,bend,roll]=curve(track,time);
  const near=clamp((distance(point,shoulder)/r-2)/13,.29,1.03);
  const ease=(reduced?.1:1)*near;
  const radius=r*(scrub?1.025:1);
  const contact=tips[side<0?0:1];
  let aim=add(add(contact,axis,-behind*radius*ease),normal,side*spread*radius*ease);
  const drawIn=pace?body.press:0;
  if(drawIn>0){
    // Wind up with the wrists still raised, then uncurl on takeoff.
    const tuck=add(add(shoulder,axis,139*u),normal,side*18*u);
    tuck.y-=u*10;
    aim=between(aim,tuck,drawIn*.94);
  }
  const swing=Math.sin(Math.PI*progress);
  const fan=(reduced?0:1)*swing*radius*(t<.34?2.54:-1.8);
  let palm=add(between(rest,aim,progress),normal,side*fan);
  let turn=dir*bend*Math.PI/180,face=mix(-1,roll,ramp(progress,.22,.71));
  if(old&&t<.125){
    const blend=ramp(t,0,.125);
    turn=mix(old.turn,turn,blend);face=mix(old.face,face,blend);
  }
  const inset=pad*1.49;
  palm.x=clamp(palm.x,inset,L.w-inset);
  palm.y=clamp(palm.y,inset,L.h-inset);
  // Retain a common contact even when one wrist must turn along the edge.
  const touch=clamp(1-Math.hypot(behind,spread)*1.8)*ramp(progress,.9,1);
  palm=between(palm,contact,touch);
  if(old&&t<.125)palm=between(old.palm,palm,ramp(t,0,.125));
  const root=between({x:rest.x,y:rest.y-u*36},shoulder,ramp(progress,0,.64));
  const arm=unit(palm.x-root.x,palm.y-root.y);
  const perpendicular={x:-arm.y,y:arm.x};
  const wrist=clamp(distance(root,palm)/(u*107));
  const hook=clamp(turn,-1.2,1.2)*progress;
  // At full reach the forearm is long and almost straight, with most
  // of the flex concentrated in the last stretch before the paw.
  const c1=add(between(root,palm,.39),perpendicular,-hook*13*u*wrist);
  const c2=add(between(root,palm,.80),perpendicular,-hook*42*u*wrist);
  c1.y+=wrist*u*(5+4*P+5*swing);
  c2.y+=wrist*u*4;
  const angle0=Math.atan2(arm.y,arm.x);
  const angle=angle0+turn*progress;
  const angleFromDown=Math.atan2(-Math.cos(angle),Math.sin(angle));
  return {side,physical,palm,root,c1,c2,r:pad,face,turn,progress,
    angle:Math.PI*.5+angleFromDown*ramp(progress,.18,.8),lead};
}
export function sample(L,a,t){
  const {dir,scrub,reduced,start,end,point}=a;
  const body=seated(L);
  body.dir=dir;
  if(scrub&&!reduced)leap(L,body,t);
  const paws=[-1,1].map(side=>pawPose(L,a,body,side,t));
  body.reach=Math.max(...paws.map(p=>p.progress));
  body.swish=(reduced?0:1)*body.reach*(.52+.48*Math.sin(t*16));
  const phase=clamp((t-start)/(end-start));
  const touching=paws.every(p=>distance(p.palm,point)<=p.r+L.r);
  const active=t>=start&&t<=end;
  return {body,paws,ball:point,active,touching,phase,aimY:(point.y-L.y)/L.u};
}
