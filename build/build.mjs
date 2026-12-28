import {buildSync} from 'esbuild';import {readFileSync as r,writeFileSync as w} from 'fs';
const o=buildSync({entryPoints:['src/ui.ts'],bundle:true,minify:true,format:'iife',charset:'utf8',target:'es2022',write:false,logLevel:'warning'});
const h=`<!DOCTYPE html>
<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0b1a2b"><title>Șef de stat</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%2312303a'/%3E%3Ccircle cx='16' cy='16' r='9' fill='%23ffd23f'/%3E%3Cpath d='M7 16h18M16 7c-5 5-5 13 0 18M16 7c5 5 5 13 0 18' stroke='%2312303a' stroke-width='1.6' fill='none'/%3E%3C/svg%3E">
<style>
${r('src/fonts.css','utf8')}
${r('src/style.css','utf8')}</style></head><body><noscript>Jocul are nevoie de JavaScript.</noscript><div id="globe"></div><div id="app"></div><div id="ov"></div><div id="tip" role="presentation"></div><div id="toast" role="status" aria-live="polite"></div>
<script>${o.outputFiles[0].text}</script></body></html>`;
w('../Sef-de-stat.html',h);console.log((h.length/1024).toFixed(0)+' KB');
