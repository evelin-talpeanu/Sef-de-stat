// Legile: id-uri unice, chei valide, fiecare are un dezavantaj, pornire în orice țară, vot și efecte
import {createRequire} from 'module';const G=createRequire(import.meta.url)('./engine.cjs');const L=G.LAWS;
const bad=[];const ok=(c,t)=>c||bad.push(t);
ok(new Set(L.map(l=>l.id)).size===L.length,'id-uri repetate');
const EK=new Set('rev exp un pr san edu soc inf ord cer adm med lib corr stab rd g'.split(' ')),GK=new Set(Object.keys(G.GR));
for(const l of L){for(const k in l.e)ok(EK.has(k)||(k.startsWith('gr_')&&GK.has(k.slice(3))),l.id+' cheie '+k);for(const k in l.g||{})ok(GK.has(k),l.id+' grup '+k);for(const x of l.no||[])ok(L.some(q=>q.id===x),l.id+' no '+x);
 const minus=Object.values(l.g||{}).some(v=>v<0)||(l.e.exp>0)||(l.e.rev<0)||(l.e.g<0)||l.gov||l.pw;ok(minus,l.id+' fără dezavantaj')}
const cats={};for(const l of L)cats[l.k]=(cats[l.k]||0)+1;console.log('legi',L.length,JSON.stringify(cats));
let min=99,max=0;for(const id of G.IDS){const s=G.newGame(id,{seed:1,len:0});const n=Object.keys(s.laws).length;min=Math.min(min,n);max=Math.max(max,n);
 for(const x in s.laws){const l=L.find(q=>q.id===x);for(const y of l.no||[])ok(s.laws[y]==null,id+' conflict '+x+'/'+y)}}
console.log('în vigoare la pornire: de la',min,'la',max);
const s=G.newGame('ROU',{seed:1,len:0});console.log('ROU',Object.keys(s.laws).join(' '));
let v=0,pass=0;for(const l of L){if(s.laws[l.id]!=null||G.lawOk(s,l))continue;v++;const r=G.voteOf(s,l);ok(Number.isFinite(r.y)&&Number.isFinite(G.lawCost(s,l)),l.id+' vot');if(r.y>r.tot/2)pass++}console.log('ROU: se pot vota',v,'ar trece',pass);
for(const l of L)if(s.laws[l.id]==null&&!G.lawOk(s,l))G.enact(s,l,0,{y:200,tot:330});for(let m=0;m<24&&!s.over;m++){s.q=[];G.step(s)}const c=s.C.ROU;ok([c.gr,c.un,c.inf,c.st,c.db].every(Number.isFinite),'cifre stricate');
console.log('cu toate legile, 24 de luni: creștere',c.gr.toFixed(1),'șomaj',c.un.toFixed(1),'inflație',c.inf.toFixed(1),'stabilitate',c.st.toFixed(0),'încheiat',s.over?.k||'nu');
console.log(bad.length?'RĂU '+bad.join('; '):'în regulă');
