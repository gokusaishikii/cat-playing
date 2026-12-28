import {clips} from './recordings.js';

// Keep the original performances. Skip the quiet lead-in of the voice
// and balance the three different recording levels.
const settings={
  pet: {start:.047,level:1.13},
  swat:{start:.006,level:.91},
  jump:{start:0,level:.56}
};
let context,current,serial=0,pending;
const decoded=new Map();

function preload(audio){
  for(const [key,base64] of Object.entries(clips)){
    const bytes=Uint8Array.from(atob(base64),ch=>ch.charCodeAt(0));
    decoded.set(key,audio.decodeAudioData(bytes.buffer).catch(()=>null));
  }
}

// Start/resume on the user's actual input, including a first click on the cat.
export function unlockSound(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try {
    if(!context||context.state==='closed'){
      context=new Audio({latencyHint:'interactive'});
      preload(context);
    }
    if(context.state!=='running')context.resume().catch(()=>{});
  }catch{}
}

export function hush(){
  // Invalidate a pending decode as well as a sound already in progress.
  clearTimeout(pending);
  serial++;
  if(!current)return;
  const {source,gain}=current;
  current=null;
  const now=source.context.currentTime;
  gain.gain.setTargetAtTime(0,now,.003);
  source.stop(now+.018);
}

// A second press can cancel the first cue before a sound source is created.
export function scheduleSound(key,delay){
  clearTimeout(pending);
  pending=setTimeout(()=>playSound(key),delay*1000);
}

export async function playSound(key){
  hush();
  const ticket=serial,audio=context;
  if(!audio)return;
  try {
    const buffer=await decoded.get(key);
    if(!buffer||serial!==ticket||document.hidden)return;
    const source=audio.createBufferSource(),gain=audio.createGain();
    source.buffer=buffer;
    gain.gain.value=settings[key].level;
    source.connect(gain);gain.connect(audio.destination);
    source.onended=()=>{
      if(current?.source===source)current=null;
      source.disconnect();gain.disconnect();
    };
    current={source,gain};
    source.start(0,settings[key].start);
  }catch{}
}
