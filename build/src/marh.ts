// Semnele de pe glob pentru strâmtori închise și porturi blocate
type V3=[number,number,number];
export interface MarOpt{lon?:number;lat?:number;id?:string;n:string;t:string;k:string;p:number}
interface Ctx{scr:(v:V3)=>V3;vec:(lon:number,lat:number)=>V3;pos:(id:string)=>{v:V3};W:number;H:number;ins:{l:number;r:number;t:number;b:number}}
const hits:{x:number;y:number;h:string}[]=[];
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));
export const drawM=(c:CanvasRenderingContext2D,L:MarOpt[],h:Ctx):number[][]=>{hits.length=0;const bx:number[][]=[];c.save();c.setLineDash([]);
 for(const o of L){const q=h.scr(o.id?h.pos(o.id).v:h.vec(o.lon!,o.lat!)),x=q[0],y=q[1]+(o.id?26:0);if(q[2]<.1||x<h.ins.l||x>h.W-h.ins.r||y<h.ins.t||y>h.H-h.ins.b)continue;
  c.beginPath();c.arc(x,y,10,0,7);c.fillStyle='#c6362b';c.fill();c.lineWidth=2;c.strokeStyle='#fff';c.stroke();c.beginPath();c.moveTo(x-5,y);c.lineTo(x+5,y);c.lineWidth=3.4;c.stroke();
  c.font='700 14px Figtree, sans-serif';c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';const w=c.measureText(o.n).width,L0=[x-18-w,y-12,x+12,y+12],R0=[x-12,y-12,x+18+w,y+12],hit=(b:number[])=>b[2]>h.W-h.ins.r||b[0]<h.ins.l||bx.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]),b=!hit(R0)?R0:!hit(L0)?L0:[x-12,y-12,x+12,y+12],tx=b===R0?x+15:b===L0?x-15-w:null;hits.push({x,y,h:`<b>${esc(o.n)}</b><br>${esc(o.t)}`});bx.push(b);if(tx==null)continue;c.lineWidth=4;c.strokeStyle='#06101dcc';c.strokeText(o.n,tx,y);c.fillStyle='#fff';c.fillText(o.n,tx,y)}
 c.restore();return bx};
export const hitM=(x:number,y:number)=>hits.find(q=>Math.hypot(q.x-x,q.y-y)<14)||null;
