// Cablurile submarine pe glob: linii subțiri, roșii și întrerupte unde s-au rupt
type V3=[number,number,number];
export interface CabL{k:string;n:string;p:[number,number][];x:number;me:number}
interface Ctx{vec:(lon:number,lat:number)=>V3;addLine:(c:CanvasRenderingContext2D,a:Float32Array)=>void}
const CH:Record<string,Float32Array>={};
// traseul îndesit pe arc mare, ca linia să urmeze curbura globului
const pts=(L:CabL,h:Ctx)=>CH[L.k]??=(()=>{const o:number[]=[];for(let i=0;i<L.p.length-1;i++){const a=h.vec(...L.p[i]),b=h.vec(...L.p[i+1]),w=Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))||1e-6;for(let j=0;j<=12;j++){const t=j/12,p=Math.sin((1-t)*w)/Math.sin(w),r=Math.sin(t*w)/Math.sin(w);o.push(a[0]*p+b[0]*r,a[1]*p+b[1]*r,a[2]*p+b[2]*r)}}return new Float32Array(o)})();
export const drawK=(c:CanvasRenderingContext2D,L:CabL[],h:Ctx)=>{c.save();c.lineCap='round';
 for(const l of L){const a=pts(l,h);if(l.x){c.setLineDash([7,6]);c.strokeStyle='#ff5a47';c.lineWidth=3}else{c.setLineDash([]);c.strokeStyle=l.me?'#8ff0ff':'#8ff0ffaa';c.lineWidth=l.me?2.8:1.9}c.beginPath();h.addLine(c,a);c.stroke()}
 c.restore()};
