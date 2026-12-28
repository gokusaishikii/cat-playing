import {mix, ramp, tau} from './brush.js';

// A hold with soft entry and release. Timings are in seconds.
const beat=(age,a,b,c,d)=>ramp(age,a,b)*(1-ramp(age,c,d));
const rest={pet:0,dx:0,bob:0,tilt:0,shutL:0,shutR:0,ear:0,tail:0,
  waveL:0,waveR:0,swing:0,hideL:0,hideR:0,blush:0,heart:0,rise:0};

export function idleClock(t=0,random=Math.random){
  return {random,blinkAt:-10,nextBlink:t+1.15+1.65*random(),speed:1,pair:false,
    wagAt:-10,nextWag:t+1.8+1.55*random(),span:1,power:1,flip:1,
    twitchAt:-10,nextTwitch:t+1.2+random()*2.9};
}
export function idlePose(clock,t,anim){
  if(!anim)return {blink:0,swivel:0,ear:0};
  const r=clock.random;
  if(t>=clock.nextBlink){
    clock.blinkAt=t;
    clock.speed=r()<.27?1.63:1;
    clock.pair=clock.speed===1&&r()<.32;
    clock.nextBlink=t+2.55+r()*3.97;
  }
  if(t>=clock.nextWag){
    clock.wagAt=t;clock.span=1.27+.93*r();
    clock.power=.76+.24*r();
    clock.flip=r()<.30?-1:1;
    clock.nextWag=t+clock.span+1.95+r()*4.1;
  }
  if(t>=clock.nextTwitch){
    clock.twitchAt=t;clock.nextTwitch=t+3.45+r()*4.75;
  }
  const blinkAge=t-clock.blinkAt;
  const blink=Math.max(beat(blinkAge/clock.speed,0,.082,.149,.282),
    clock.pair?beat(blinkAge,.37,.45,.51,.63):0);
  // A large sweep, a smaller counter-sweep, then a soft flick at the tip.
  const w=(t-clock.wagAt)/clock.span;
  const swivel=clock.flip*clock.power*(beat(w,0,.23,.26,.49)
    -.71*beat(w,.35,.58,.61,.8)+.31*beat(w,.7,.83,.85,1));
  const earAge=t-clock.twitchAt;
  const ear=beat(earAge,0,.087,.104,.213)-.28*beat(earAge,.19,.25,.26,.36);
  return {blink,swivel,ear};
}

export const petKinds=['nuzzle','wink','peek'];
export const petLengths=[1.22,1.30,1.62];
export function startPet(index,side,now,previous,anim){
  const carry=previous?petPose(previous,now,anim):null;
  return {kind:petKinds[index],duration:petLengths[index],side,start:now,carry};
}
export function petPose(action,t,anim=1){
  if(!action)return rest;
  const age=t-action.start,{side,kind,duration,carry}=action;
  if(age<0||age>=duration)return rest;
  const pose={...rest};
  pose.pet=beat(age,0,.16,duration-.36,duration);
  const a=pose.pet;
  if(kind==='nuzzle'){
    const rub=beat(age,.065,.36,.45,.81)-.45*beat(age,.55,.81,.86,1.2);
    pose.dx=side*16*rub;
    pose.tilt=side*(.29*rub+.06*a);
    pose.bob=11*beat(age,0,.092,.10,.235)-19*beat(age,.08,.33,.41,.69)
      -8*beat(age,.63,.79,.82,1.15);
    pose.shutL=pose.shutR=beat(age,0,.115,.83,1.13);
    pose.ear=.8*beat(age,0,.18,.43,.82);
    pose.blush=beat(age,.09,.26,.79,1.10);
    pose.heart=beat(age,.14,.29,.80,1.08);
    pose.rise=ramp(age,.14,1.10);
    pose.tail=beat(age,.04,.45,.51,1.05);
  }else if(kind==='wink'){
    const salute=beat(age,.03,.325,.905,1.26);
    const wink=beat(age,.12,.246,.76,1.08);
    pose[side<0?'waveL':'waveR']=salute;
    pose[side<0?'shutL':'shutR']=wink;
    pose.swing=salute*Math.sin((age-.255)*tau*2.52);
    pose.tilt=-side*(.23*a+.04*pose.swing);
    pose.bob=-11*salute+pose.swing*3;
    pose.ear=.62*beat(age,.04,.17,.23,.34)-.4*pose.swing;
    pose.tail=-.83*pose.swing;
  }else{
    // One paw slips down first. The eyes open behind it before the other follows.
    pose.hideL=beat(age,.025,.32,side<0?.65:.98,side<0?1.04:1.41);
    pose.hideR=beat(age,.09,.39,side>0?.65:.98,side>0?1.04:1.41);
    pose.shutL=beat(age,.10,.28,side<0?.63:.93,side<0?.85:1.16);
    pose.shutR=beat(age,.13,.31,side>0?.63:.93,side>0?.85:1.16);
    pose.bob=22*beat(age,0,.34,.57,.99)-11*beat(age,.74,1.04,1.15,1.57);
    pose.dx=side*11*beat(age,.57,.91,1.08,1.5);
    pose.tilt=side*.19*beat(age,.51,.92,1.12,1.55);
    pose.ear=1.12*beat(age,.10,.31,.52,.86);
    pose.tail=.83*beat(age,.06,.36,.57,.90)-.6*beat(age,.73,.96,1.1,1.52);
    pose.blush=.85*beat(age,.61,.91,1.27,1.56);
  }
  if(!anim){
    // Leave a distinct expression but keep the resting outline.
    return {...rest,pet:a,shutL:pose.shutL,shutR:pose.shutR,blush:pose.blush};
  }
  if(carry&&age<.15){
    const ratio=ramp(age,0,.15);
    for(const k of Object.keys(pose))pose[k]=mix(carry[k],pose[k],ratio);
  }
  return pose;
}
