import {clamp,mix,tau,unit,add,ramp} from './brush.js';

const COAT='#101012',WHITE='#fffefa';
function stroke(c,d,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d));
}
function ellipse(c,x,y,rx,ry,color,angle=0){
  c.beginPath();c.fillStyle=color;c.ellipse(x,y,rx,ry,angle,0,tau);c.fill();
}
// Curves are drawn in the head's own space. The cheeks and the shoulders
// share control points so a turning head still makes one flowing silhouette.
function headSpace({x,y,a,sx,sy}){
  const co=Math.cos(a),si=Math.sin(a);
  return (u,v)=>[x+(co*u-si*v)*sx,y+(si*u+co*v)*sy];
}
function silhouette(at,breathe,ear,hunch,reach){
  const p=new Path2D();
  const C=(...a)=>p.bezierCurveTo(...a);
  const local=(u,v,x,y,a,b)=>C(...at(u,v),...at(x,y),...at(a,b));
  // Let the ears tilt with the gaze while the haunches stay planted.
  const left=at(-115,-17),right=at(115,-17);
  p.moveTo(...left);
  local(-119,-41,-131-6*ear,-99+6*ear,-114-5*ear,-107+5*ear);
  local(-100,-115+6*ear,-73,-84,-56,-69);
  local(-24,-77,23,-77,56,-69);
  local(75,-83,100,-115,113+6*ear,-107+6*ear);
  local(129+4*ear,-98+8*ear,119,-41,115,-17);

  // One continuous arc from each cheek around a broad, soft belly.
  const w=193+1.6*breathe,hip=11+31*hunch;
  C(mix(right[0],w,.625),mix(right[1],hip,.25),w,mix(right[1],hip,.573),w,hip);
  C(w,mix(hip,180,.55),146+7*hunch,164+6*hunch,54,178);
  const toes=(...v)=>C(...v.map((n,i)=>i%2?mix(n,182-.00135*v[i-1]**2,reach):n));
  toes(51,191,39,195,30,188);
  toes(24,195,10,195,2,188);
  toes(-5,196,-21,195,-27,188);
  toes(-37,196,-50,191,-54,178);
  C(-145-7*hunch,164+6*hunch,-w,mix(hip,180,.55),-w,hip);
  C(-w,mix(left[1],hip,.573),mix(left[0],-w,.625),mix(left[1],hip,.25),...left);
  p.closePath();
  return p;
}
// A graduated tail drawn along a cubic spine, with a round, heavier tip.
function ribbon(a,b,c,d,radius){
  const left=[],right=[];
  let startA=0,lastA=0;
  for(let i=0;i<=37;i++){
    const t=i/37,k=1-t;
    const pos=name=>k**3*a[name]+3*k*k*t*b[name]+3*k*t*t*c[name]+t**3*d[name];
    const tangent=name=>k*k*(b[name]-a[name])+2*k*t*(c[name]-b[name])+t*t*(d[name]-c[name]);
    const v=unit(tangent('x'),tangent('y')),n={x:-v.y,y:v.x},p={x:pos('x'),y:pos('y')};
    left.push(add(p,n,radius(t)));right.push(add(p,n,-radius(t)));
    lastA=Math.atan2(n.y,n.x);if(!i)startA=lastA;
  }
  const path=new Path2D();
  for(const p of left)path.lineTo(p.x,p.y);
  path.arc(d.x,d.y,radius(1),lastA,lastA-Math.PI,true);
  for(const p of right.reverse())path.lineTo(p.x,p.y);
  path.arc(a.x,a.y,radius(0),startA-Math.PI,startA-tau,true);
  path.closePath();return path;
}
function tail(t,anim,pet,breathe,fold,dip,body,narrow,swivel=0){
  const wag=anim*(.40*Math.sin(t*1.28)+.15*Math.sin(t*3.49));
  const curl=wag*6+12*pet+body.swish*11;
  const trail=body.air*(1-.64*fold),coil=body.press;
  const base={x:111,y:130};
  const control={x:mix(238+curl*.4,138,fold),y:146+breathe*2};
  const elbow={x:mix(308+curl*.36,123,fold),y:mix(53+dip*86,119,fold)};
  const tip={x:mix(257+curl+dip*5,115,fold),y:mix(-10+dip*105+wag*4-26*pet,94,fold)};
  // Move the tip faster than the bend and keep the base on the haunch.
  const flick=swivel*(1-fold)*(1-.66*dip)*(1-.16*narrow);
  tip.x+=31*flick;
  tip.y+=22*flick+7*flick*flick;
  elbow.x+=13*flick;
  elbow.y+=8*flick;
  control.x+=4*flick;control.y-=7*flick;
  tip.y+=body.swish*53*(1-.68*dip);
  // Coil into a hook at the bottom of the crouch. Keep a little
  // room along the outside edge for a whole word on narrow pages.
  const wind=coil*(1-fold);
  tip.x=mix(tip.x,225,wind);tip.y=mix(tip.y,24,wind);
  elbow.x=mix(elbow.x,301,wind);elbow.y=mix(elbow.y,-10,wind);
  control.x=mix(control.x,294,wind);
  control.x=mix(control.x,170,trail);control.y=mix(control.y,145,trail);
  elbow.x=mix(elbow.x,246,trail);elbow.y=mix(elbow.y,192,trail);
  tip.x=mix(tip.x,293,trail);tip.y=mix(tip.y,254,trail);
  const inset=narrow*(1-fold)*(1-.4*wind);
  control.x-=inset*17;elbow.x-=inset*31;tip.x-=inset*24;
  const radius=s=>(14.5+1.65*Math.cos(s*4.8)+10.8*s**3)*(1-.11*narrow);
  const plume=ribbon(base,control,elbow,tip,radius);
  // Overlap the cap so a tight bend never leaves a pinhole at the tip.
  plume.moveTo(tip.x+radius(1),tip.y);
  plume.arc(tip.x,tip.y,radius(1),0,-tau,true);
  plume.closePath();
  return plume;
}
function eye(c,s,x,y,blink,joy,attention){
  c.save();
  c.translate(s*47+x*6,1+y*4-s*.8);c.rotate(s*.055+x*.022);
  if(blink>.92){
    stroke(c,'M-27 4 Q-2 '+(-9-16*joy)+' 27 3',WHITE,5.1);c.restore();return;
  }
  c.scale(s<0?.984:1.04,Math.max(.075,1-blink));
  // The white rims are slightly non-concentric, like two brush shapes.
  c.fillStyle=WHITE;
  c.fill(new Path2D('M-32 -1 C-31 -21 -19 -34 0 -33 C20 -33 32 -18 31 1 C31 20 18 33 -1 33 C-21 32 -33 20 -32 -1Z'));
  ellipse(c,x*(4.2-attention*.75),y*4-.32,25.9+attention*.6,26.8+attention*.7,COAT,-s*.08);
  c.restore();
}
function face(c,head,gx,gy,blink,aff,attention,bodyShape){
  c.save();c.translate(head.x,head.y);c.scale(head.sx,head.sy);c.rotate(head.a);
  const far=155;
  function whiskers(color){
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const shift=s*gx;
      const start=94+shift*5;
      stroke(c,`M${start} 11 Q123 ${8+shift*3} ${far+6} ${11+shift*2} M${start-2} 26 Q122 29 ${far+3} ${37-shift*2}`,color,4.35);
      c.restore();
    }
  }
  whiskers(COAT);c.restore();
  c.save();c.clip(bodyShape);c.translate(head.x,head.y);c.scale(head.sx,head.sy);c.rotate(head.a);
  whiskers(WHITE);
  eye(c,-1,gx,gy,Math.max(blink,aff.shutL),aff.pet,attention);
  eye(c, 1,gx,gy,Math.max(blink,aff.shutR),aff.pet,attention);
  if(aff.blush>.001){
    c.globalAlpha=aff.blush*.92;
    for(const side of [-1,1]){
      const x=side*65+gx*5,y=41+gy*2;
      for(const i of [-1,0,1]){
        ellipse(c,x+i*7,y+Math.abs(i)*1.5,2.1,i?4.7:6.4,BLUSH,.34);
      }
    }
  }
  c.restore();
}

// The front legs are a separate flat colour over the coat, so a paw can
// cross the other forearm, the whiskers or the forehead on the way back.
const FAR='#28282e',NEAR='#35353c',BLUSH='#ffa6a1';
const padShape=new Path2D('M-.47 .12 C-.53 -.06 -.29 -.36 -.11 -.37 C.12 -.42 .46 -.19 .49 .075 C.53 .41 .26 .39 .08 .34 C-.12 .286 -.35 .53 -.47 .12Z');
function forearm(c,paw,color){
  const {root,palm,r,c1,c2}=paw;
  const fore=ribbon(root,c1,c2,palm,t=>r*(.37-.05*Math.sin(t*3.1)+.08*t*t));
  c.fillStyle=color;c.fill(fore);
  return fore;
}
function hand(c,paw,color){
  const {palm,r,angle,progress,face}=paw;
  // The knuckles stay attached as the pad turns away. The centre toe leads,
  // then the two outside toes fan out, with a shorter profile seen edge-on.
  const open=ramp(face,-.84,.93),flat=.54+.46*Math.abs(face);
  const tilt=angle+Math.PI*.5;
  const radius=r*(.84+.16*ramp(progress,.05,.67));
  const transform=new DOMMatrix().translate(palm.x,palm.y)
    .rotate(tilt*180/Math.PI).scale(radius,radius*flat);
  const palmShape=new Path2D();
  palmShape.ellipse(0,0,.98,.92,0,0,tau);
  const toes=[];
  for(const s of [-1,0,1]){
    const x=s*(.645+.37*open);
    const y=s?(-.48-.145*open):(-.68-.54*open);
    const spread=s*(.27+.38*open);
    const toe={x,y,spread};toes.push(toe);
    const path=new Path2D();
    path.ellipse(x,y,.535,.677,spread,0,tau);
    palmShape.addPath(path);
  }
  const silhouette=new Path2D();
  silhouette.addPath(palmShape,transform);
  c.fillStyle=color;c.fill(silhouette);
  if(face>0){
    c.save();
    c.transform(transform.a,transform.b,transform.c,transform.d,transform.e,transform.f);
    c.globalAlpha*=ramp(face,.025,.53);
    c.fillStyle=BLUSH;c.fill(padShape);
    for(const {x,y,spread} of toes)ellipse(c,x*.965,y-.047,.238,.297,BLUSH,spread);
    c.restore();
  }
  return silhouette;
}
function paintPaws(c,paws){
  const hit=[];
  if(!paws)return hit;
  const order=paws.slice().sort((a,b)=>a.face-b.face);
  c.save();
  for(const draw of [forearm,hand]){
    for(const paw of order){
      if(paw.progress<.001)continue;
      c.globalAlpha=ramp(paw.progress,0,.18);
      hit.push(draw(c,paw,paw.lead?NEAR:FAR));
    }
  }
  c.restore();
  return hit;
}

// Petting paws move in head coordinates. Even when the head turns, the
// pads can hide the eyes without the paws reaching toward the yarn.
function petPaws(at,aff,gx,gy){
  const paws=[];
  for(const side of [-1,1]){
    const wave=side<0?aff.waveL:aff.waveR;
    const cover=side<0?aff.hideL:aff.hideR;
    const lift=wave+cover;
    if(lift<.001)continue;
    const hiding=cover/lift;
    const fan=Math.sin(lift*Math.PI);
    const [x,y]=at(mix(side*(80+14*aff.swing),side*47+gx*6,hiding),
                   mix(75-6*aff.swing,12+gy*4,hiding));
    const root={x:side*(37+17*lift),y:128-48*lift};
    const palm={x:mix(side*37,x,lift)+side*21*fan,y:mix(150,y,lift)};
    const c1={x:root.x+side*25*lift,y:mix(root.y,palm.y,.30)};
    const c2={x:palm.x+side*(10+25*hiding)*lift,y:mix(root.y,palm.y,.67)};
    const turn=side*((.15+.46*aff.swing)*(1-hiding)-.19*hiding);
    paws.push({palm,root,c1,c2,r:mix(21,27.5,hiding),progress:lift,
      angle:-Math.PI*.5+turn+side*fan*.65,face:2*ramp(lift,.1,.79)-1,lead:side>0});
  }
  return paws;
}

// One small floating heart between the ears. It cuts out its own space
// in the text using the same path that is painted on the artwork.
const heartShape=new Path2D('M0 13 C-3 10 -16 2 -16 -6 C-16 -14 -6 -17 0 -9 C7 -18 17 -13 16 -5 C15 2 5 10 0 13Z');
function petHeart(at,aff,bx,by){
  if(aff.heart<.004)return null;
  const [x,y]=at(-4+7*Math.sin(aff.rise*3),-86-44*aff.rise);
  const gap=Math.hypot(x-bx,y-by);
  if(gap<34)return null;
  const outline=new Path2D();
  const scale=Math.sqrt(aff.heart)*(1+.115*Math.sin(aff.rise*8))*ramp(gap,34,59);
  outline.addPath(heartShape,new DOMMatrix().translate(x,y).rotate(-10+17*aff.rise).scale(scale));
  return outline;
}

export function paintKitten(c,L,s,wrap=null){
  const {body,t,anim,gx,gy,pet,blink,ear,bob,affection:aff,swivel}=s;
  const {sx,sy,air,press,reach,dir}=body;
  const breath=anim*Math.sin(t*2.21);
  const turn=(gx>0?.81*gx:gx)*(1-.74*pet*anim);
  const head={
    x:turn*28*(1-.64*press)+aff.dx,
    y:-111+gy*9+breath*1.5+bob+72*(1/sy-1),
    a:turn*.214*(1-.65*press)+.014*Math.sin(t*1.55)*anim+aff.tilt,
    sx:.19+.81/sx,sy:.17+.83/sy
  };
  const at=headSpace(head);
  const tucked=anim?Math.max(aff.hideL,aff.hideR)*.35:0;
  const bodyShape=silhouette(at,breath,ear+.68*press,press+tucked,reach);
  const bx=(s.ball.x-body.x)/L.u/sx,by=(s.ball.y-body.y)/L.u/sy;
  const near=ramp(bx,140,188)*(1-ramp(bx,303,354))*
    ramp(by,-125,-58)*(1-ramp(by,188,234));
  const tuck=dir===1?reach*(1-air):0;
  const fold=Math.max(tuck*ramp(by,-116,48),near*ramp(by,-28,28));
  const dip=Math.max(tuck*ramp(by,-235,-62),near);
  const narrow=1-ramp(L.w,358,630);
  const plume=tail(t,anim,pet*anim,breath,fold,dip,body,narrow,swivel);
  const heart=petHeart(at,aff,bx,by);
  c.save();c.lineCap=c.lineJoin='round';
  c.translate(body.x,body.y);c.scale(L.u*sx,L.u*sy);
  c.fillStyle=COAT;c.fill(plume);c.fill(bodyShape);
  face(c,head,gx,gy,blink,aff,reach,bodyShape);
  if(heart){c.fillStyle='#f46752';c.fill(heart)}
  const greeting=pet?paintPaws(c,petPaws(at,aff,gx,gy)):[];
  c.restore();
  const legs=paintPaws(c,s.paws);
  if(wrap){
    // Use the very paths just drawn, including the moving fingertips.
    wrap.save();
    wrap.translate(body.x,body.y);wrap.scale(L.u*sx,L.u*sy);
    const rest=!s.paws&&!pet&&!bob;
    const h=rest?{...head,y:head.y-breath*1.5,a:turn*.214}:head;
    if(rest){
      // Use a repeatable resting outline. Tiny breathing and tail
      // movements stay within its margin without rebreaking every line.
      const relaxed=silhouette(headSpace(h),0,0,0,0);
      wrap.fill(relaxed);wrap.lineJoin='round';wrap.lineWidth=3.5;wrap.stroke(relaxed);
      // Keep reading lines still during little unscheduled tail sweeps.
      for(const tilt of (anim?[-1.06,0,1.06]:[0])){
        wrap.fill(tail(0,0,0,0,fold,dip,body,narrow,tilt));
      }
    }else{
      wrap.fill(bodyShape);wrap.fill(plume);
      if(heart)wrap.fill(heart);
      for(const part of greeting)wrap.fill(part);
    }
    wrap.translate(h.x,h.y);wrap.scale(h.sx,h.sy);wrap.rotate(h.a);
    wrap.lineWidth=rest?13.5:8;wrap.lineCap='round';
    for(const side of [-1,1]){
      wrap.beginPath();
      wrap.moveTo(side*91,11);wrap.quadraticCurveTo(side*123,8+side*gx*3,side*162,11+side*gx*2);
      wrap.moveTo(side*91,26);wrap.quadraticCurveTo(side*122,29,side*159,37-side*gx*2);
      wrap.stroke();
    }
    wrap.restore();
    for(const part of legs)wrap.fill(part);
  }
  return (p)=>{
    const x=(p.x-body.x)/L.u/sx,y=(p.y-body.y)/L.u/sy;
    c.save();c.resetTransform();
    const yes=c.isPointInPath(bodyShape,x,y)||c.isPointInPath(plume,x,y)||
      greeting.some(path=>c.isPointInPath(path,x,y))||legs.some(path=>c.isPointInPath(path,p.x,p.y));
    c.restore();return yes;
  };
}
