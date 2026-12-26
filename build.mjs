// Genera dist/index.html (un solo archivo). Usa esbuild (global o local).
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire(import.meta.url);
let esbuild;try{esbuild=require('esbuild');}catch{esbuild=require('/opt/npm-tools/node_modules/esbuild');}
const r=await esbuild.build({entryPoints:['src/main.js'],bundle:true,format:'iife',minify:true,write:false,legalComments:'none'});
const js='/* three.js r180 - MIT - Copyright 2010-2025 Three.js Authors */\n'+r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',fs.readFileSync('src/index.html','utf8').replace('<!--SCRIPT-->',()=>'<script>'+js+'</script>'));
fs.mkdirSync('docs',{recursive:true});fs.copyFileSync('dist/index.html','docs/index.html'); // copia para GitHub Pages
console.log('dist/index.html',(fs.statSync('dist/index.html').size/1024).toFixed(0),'KB');
