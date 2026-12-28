import {clamp,mix,tau,ramp} from './brush.js';

// The artwork supplies a silhouette in page coordinates. Each line is a
// series of free intervals cut from it, all on the same upright baseline.
const cjk=/[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff01-\uffef\uac00-\ud7af]/u;
const closers=/^[，！、。？；：…”’）】》,.!?;:]/u;
const openers=/[“‘（【《]$/u;
const inkIndex=(t)=>Math.round(t*30);
function colors(from,to) {
  function rgb(value){return value.match(/[0-9a-f]{2}/gi).map(s=>parseInt(s,16))}
  const a=rgb(from),b=rgb(to);
  return Array.from({length:31},(_,i)=>'rgb('+a.map((v,k)=>Math.round(mix(v,b[k],i/30))).join(',')+')');
}
export class Page {
  constructor(canvas) {
    this.ctx=canvas.getContext('2d');
    this.scan=document.createElement('canvas');
    this.reader=this.scan.getContext('2d',{willReadFrequently:true});
    this.theme();
  }
  theme(){
    const css=getComputedStyle(document.documentElement);
    this.tones=colors(css.getPropertyValue('--text'),css.getPropertyValue('--ink'));
  }
  compose(story,w,h){
    this.w=w;this.h=h;
    const c=this.ctx;
    this.breaks=new Map();
    const isHan=(story.slice(0,200).match(/[\u3400-\u9fff]/g)||[]).length>20;
    const phoneSize=isHan?15.6:15.2+.65*ramp(w,355,392);
    const fs=clamp(Math.min(w/52,13.3+h/85),w<620?phoneSize:17.2,28)*(isHan?.92:1);
    this.size=fs;
    this.lines=Math.max(4,Math.round(h/(fs*(isHan?1.73:1.55))));
    this.advance=(h-1.23*fs)/(this.lines-1);
    this.start=fs*.60;
    const family='Georgia,"Times New Roman","Songti SC","Noto Serif CJK SC",serif';
    c.font='400 '+fs+'px '+family;
    c.textAlign='left'; c.textBaseline='middle';
    c.fontKerning='normal';
    this.gap=c.measureText(' ').width;
    this.last=null;this.isHan=isHan;
    const cache=new Map();
    let tokens=[],space=0,prefix='';
    const add=(word)=>{
      let size=cache.get(word);
      if(!size){
        size=c.measureText(word).width;
        cache.set(word,size);
      }
      tokens.push({s:word,w:size,g:space});
      space=isHan&&cjk.test(word)?.075*fs:0;
    }
    const normalized=story.trim().replace(/\r/g,'').replace(/\n+/g,'\n');
    // Keep punctuation with its neighbour. Long unbroken strings can still wrap.
    for(let piece of normalized.match(/\s+|[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff01-\uffef\uac00-\ud7af“”‘…]|[^\s\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff01-\uffef\uac00-\ud7af“”‘…]+/gu)||[]){
      if(/^\s+$/.test(piece)){
        space=piece.includes('\n')?fs*1.1:this.gap;
        continue;
      }
      if(openers.test(piece)){prefix+=piece; continue}
      if(closers.test(piece)&&tokens.length&&space<=.15*fs&&piece.length<=3){
        const prev=tokens.pop();space=prev.g;add(prev.s+piece);continue;
      }
      piece=prefix+piece;prefix='';
      if(piece.length>6&&c.measureText(piece).width>Math.min(w*.41,fs*15)){
        let a='';for(const ch of Array.from(piece)){
          if(a.length>=5&&c.measureText(a).width>Math.min(w*.17,fs*7.5)){add(a);a='';}
          a+=ch;
        }
        if(a)add(a);
      }else add(piece);
    }
    if(prefix)add(prefix);
    if(!tokens.length)add('…');
    tokens[0].g=fs;
    this.tokens=tokens;
    // A compact CPU canvas avoids reading the high-DPI canvas on every tick.
    const step=clamp(Math.max(w,h)/704,1.05,3);
    this.scan.width=Math.ceil(w/step);
    this.scan.height=Math.ceil(h/step);
    this.sx=this.scan.width/w;this.sy=this.scan.height/h;
    this.reader.setTransform(this.sx,0,0,this.sy,0,0);
    this.reader.fillStyle=this.reader.strokeStyle='#000';
    this.rows=Array.from({length:this.lines},(_,index)=>{
      const y=this.start+index*this.advance;
      const half=fs*(isHan?.578:.53);
      return {y,from:Math.max(0,Math.floor((y-half)*this.sy)),
        to:Math.min(this.scan.height-1,Math.floor((y+half)*this.sy))};
    });
  }
  begin({ball,gx,gy,paws,pet,bob}){
    // Breathing, blinking and small tail flicks shouldn't keep changing a
    // sentence at rest. Refit the whole outline while in motion.
    const moving=!!paws||pet>0||Math.abs(bob)>.01;
    const prev=this.last;
    if(prev&&!moving&&!prev.moving&&Math.abs(prev.x-ball.x)<.38&&Math.abs(prev.y-ball.y)<.38&&
        Math.abs(gx-prev.gx)<.02&&Math.abs(gy-prev.gy)<.02)return null;
    this.last={x:ball.x,y:ball.y,gx,gy,moving};
    this.reader.clearRect(0,0,this.w+1,this.h+1);
    return this.reader;
  }
  channels(pix,row){
    const sw=this.scan.width,fs=this.size;
    const first=row.from*sw,last=row.to*sw;
    const pad=fs*(this.w<590?.39:.49);
    const min=fs*(this.isHan?1:1.12);
    // Expand by a small, constant reading margin. Combine touching intervals
    // before setting type, including when a hand crosses the ball or the tail.
    let x=1,inside=false;
    const gaps=[];
    for(let i=0;i<sw;i++){
      let hit=false;
      for(let j=first+i;j<=last+i;j+=sw){
        if(pix[j*4+3]>35){hit=true;break;}
      }
      if(inside===hit)continue;
      inside=hit;
      if(hit){
        const edge=i/this.sx-pad;
        if(edge-x>=min)gaps.push([x,edge]);
      }else x=i/this.sx+pad;
    }
    if(!inside&&this.w-1-x>=min)gaps.push([x,this.w-1]);
    return gaps;
  }
  paint(ball,radius,pose){
    const m=this.reader,c=this.ctx,f=this.size,w=this.w,h=this.h;
    const beat=pose.active?Math.sin(pose.phase*Math.PI)**2:0;
    m.beginPath();
    m.arc(ball.x,ball.y,radius+f*(.12+.55*beat),0,tau);
    m.fill();
    const pix=m.getImageData(0,0,this.scan.width,this.scan.height).data;
    const focus=Math.max(radius*4.45,f*(w<650?5.3:7.6));
    let index=0,carry=null;
    const tokens=this.tokens;
    c.clearRect(0,0,w,h);
    // One forward pass through the text. A wrapped word is never stamped
    // into a temporary hole or drawn behind the cat.
    for(const row of this.rows){
      const y=row.y;
      for(const [a,b] of this.channels(pix,row)){
        const width=b-a;
        const run=[];
        let used=0,spaces=0;
        while(run.length<1000){
          const word=carry||tokens[index];
          const gap=run.length?word.g:0;
          const need=used+gap+word.w;
          const flexible=spaces+Math.min(gap,this.gap);
          if(need>width+.19*flexible){
            if(!run.length&&w<680){
              const split=this.splitWord(word,width);
              if(split){
                run.push(split[0]);carry=split[1];used=split[0].w;
              }
            }
            break;
          }
          run.push(word);used=need;spaces=flexible;
          carry=null;index=(index+1)%tokens.length;
        }
        if(!run.length)continue;
        // Only spaces change width. English words and Chinese punctuation
        // clusters keep their exact measured widths and normal letterforms.
        const rag=width-used;
        const flex=rag<0?rag/(spaces||1):0;
        const add=rag>0&&run.length>1?Math.min(f*(this.isHan?.078:.235),rag/(run.length-1)):0;
        let x=a;
        if(a>2&&b<w-2)x+=.5*Math.max(0,rag-add*(run.length-1));
        for(let i=0;i<run.length;i++){
          const word=run[i];
          if(i)x+=word.g+add+Math.min(word.g,this.gap)*flex;
          const d=Math.hypot(x+word.w*.5-ball.x,y-ball.y);
          const light=1-ramp(d,radius+f*.4,focus);
          c.fillStyle=this.tones[inkIndex(light)];
          c.fillText(word.s,x,y);
          x+=word.w;
        }
      }
    }
  }
  splitWord(word,room){
    const key=word.s;
    if(!this.breaks.has(key)){
      const parts=[],base=key.toLowerCase().replace(/[^a-z-]+$/,'');
      const syllables={'fur-covered':[4,7],stranger:[5],particular:[3,6],paragraph:[4],considerable:[3,6],especially:[2,4,7],authority:[2,6],invitation:[2,4,6],everything:[5],comfortable:[3,7],although:[2],appointment:[2,7],pointment:[5],something:[4],afternoon:[5],underneath:[5],expression:[2,6],waiting:[4],beginning:[2,5],whisker:[5],suddenly:[3,6],disappears:[3,5],between:[2],sentence:[3],looking:[4],perfectly:[3,7],yesterday:[3,6],tuesday:[4]};
      const choices=syllables[base]||(base.includes('-')?[base.indexOf('-')+1]:[]);
      for(const n of choices){
        if(n<2||n>base.length-2)continue;
        const a=key.slice(0,n)+(key[n-1]==='-'?'':'-'),b=key.slice(n);
        parts.unshift([{s:a,w:this.ctx.measureText(a).width,g:word.g},{s:b,w:this.ctx.measureText(b).width,g:0}]);
      }
      this.breaks.set(key,parts);
    }
    return this.breaks.get(key).find(pair=>pair[0].w<room);
  }
}
