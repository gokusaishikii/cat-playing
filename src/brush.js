export const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>(t=clamp(t),t*t*(3-2*t));
export const ramp=(t,a,b)=>smooth((t-a)/(b-a));
export const between=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return {x:x/d,y:y/d}};
export const add=(a,v,d)=>({x:a.x+v.x*d,y:a.y+v.y*d});
export const tau=Math.PI*2;
