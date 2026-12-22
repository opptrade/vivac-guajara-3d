// Monta index.html: sustituye estilos, HTML y código por los de src/. MapLibre y los datos del mapa viven en index.html.
import {readFileSync as rd,writeFileSync as wr} from 'node:fs';
const src=f=>rd(new URL('src/'+f,import.meta.url),'utf8').trimEnd().split('\n');
const file=new URL('index.html',import.meta.url),L=rd(file,'utf8').split('\n');
const at=(t,from=0)=>{const i=L.indexOf(t,from);if(i<0)throw new Error('no encuentro '+t);return i};
const put=(a,b,lines)=>L.splice(a+1,b-a-1,...lines);
put(at('<style>'),at('</style>'),src('app.css'));
put(at('<body>'),L.findIndex((l,i)=>i>at('<body>')&&l.startsWith('<script>/**')),src('body.html'));
const js=L.findIndex((l,i)=>l==='<script>'&&L[i-1].startsWith('<script>const D='));
put(js,at('</script>',js),src('app.js'));
wr(file,L.join('\n'));
