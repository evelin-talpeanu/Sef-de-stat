// aceeași logică? compară pachetul de acum cu unul făcut dintr-o copie mai veche a surselor: node t/cmpb.mjs cale/veche
import fs from 'fs';import {build} from 'esbuild';import crypto from 'crypto';
const old=process.argv[2],V='src_vechi';fs.cpSync(old,V,{recursive:true});
const go=async d=>{const r=await build({entryPoints:[d+(fs.existsSync(d+'/ui.ts')?'/ui.ts':'/ui.js')],bundle:true,format:'iife',charset:'utf8',target:'es2022',write:false,logLevel:'error',legalComments:'none'});
 return r.outputFiles[0].text.split('\n').filter(l=>!/^ *\/\/ .*$/.test(l)).join('\n').replaceAll(V,'src').replaceAll('.ts"','.js"').replace(/\b([A-Za-z_$]+)[0-9]+\b/g,'$1').replace(/\b([A-Za-z_$]+): \1\b(?! *\()/g,'$1')};
try{const[a,b]=await Promise.all([go(V),go('src')]);const h=x=>crypto.createHash('sha1').update(x).digest('hex').slice(0,12);
 console.log(h(a),h(b),a===b?'IDENTIC':'DIFERIT');if(a!==b){const A=a.split('\n'),B=b.split('\n');let n=0;for(let i=0;i<Math.max(A.length,B.length)&&n<8;i++)if(A[i]!==B[i]){console.log(i,'-',A[i]?.slice(0,200),'\n   +',B[i]?.slice(0,200));n++}}}
finally{fs.rmSync(V,{recursive:true,force:true})}
