node -e "require('esbuild').buildSync({entryPoints:['src/engine.ts'],bundle:true,format:'cjs',platform:'node',outfile:'t/engine.cjs'})"
