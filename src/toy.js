import {clamp,tau} from './brush.js';

const threadPath=wave=>new Path2D(`M-11 20 C-15 33 -30 34 -37 25 C-45 15 -31 14 -32 23 C-33 34 -48 ${22+wave} -56 ${28+wave}`);
const restingThread=threadPath(0);
// A knot of vermilion yarn, with a loose thread that lags behind the ball.
export function paintYarn(c,L,b,t,anim,part='both',wrap=null){
  const {x,y,vx=0,vy=0,rotation=0,side=1}=b;
  const r=L.r;
  c.save();c.lineJoin=c.lineCap='round';
  c.translate(x,y);c.scale(r/28,r/28);
  if(part!=='ball'){
    c.save();
    const sy=y>L.h-r*1.72?-1:1;
    const turn=.445+clamp(-vx*side*.00018,-.31,.24)+.027*anim*Math.sin(t*2.7);
    c.scale(side,sy);c.rotate(turn);
    const wave=clamp(vy*.008,-7,7)+3.6*anim*Math.sin(t*2.33);
    const thread=threadPath(wave);
    if(wrap){
      wrap.save();wrap.translate(x,y);
      const rest=Math.abs(vx)+Math.abs(vy)<32;
      wrap.scale(side*r/28,sy*r/28);wrap.rotate(rest?.445:turn);
      wrap.lineWidth=rest?13:8;wrap.lineCap='round';
      wrap.stroke(rest?restingThread:thread);
      wrap.restore();
    }
    c.strokeStyle='#fcfbf8';c.lineWidth=6.7;c.stroke(thread);
    c.strokeStyle='#ed4b32';c.lineWidth=2.85;c.stroke(thread);
    c.restore();
  }
  if(part==='thread'){c.restore();return}
  c.rotate(rotation);c.fillStyle='#f34e32';c.beginPath();c.arc(0,0,28,0,tau);c.fill();c.clip();
  const strands=(d,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(d))};
  strands('M-29 -22 Q-7 -26 17 -8 M-33 -16 Q-9 -18 13 -2 M-34 -8Q-15 -12 7 3 M-32 -1Q-15 -5 1 7 M-35 6 Q-21 2 -13 7','#cc3524',2.45);
  strands('M-33 20Q-11 2 17 2M-22 27 C-11 8 13 3 35 -7 M-11 30 Q1 11 31 4 M-2 34Q8 16 32 12 M11 34Q15 23 29 20','#bc321e',2.4);
  strands('M-17 19Q-1 6 18 2 M-4 18Q4 10 20 7 M-23 -13 Q-7 -14 10 0 M-25 -5Q-15 -6 -6 -2','#ff9674',1.8);
  strands('M-16 -23 Q0 -23 6 -33 M-9 -19 Q8 -18 17 -30 M1 -14Q11 -14 24 -24 M9 -8 Q20 -11 31 -20 M16 -2 Q26 -6 33 -13','#b83120',2.1);
  strands('M-5 -22 Q5 -22 9 -26 M4 -17 Q13 -18 18 -24 M11 -11 Q20 -14 23 -18','#ff9e7b',1.65);
  c.restore();
}
