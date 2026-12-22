// node test/app.test.mjs <prueba|todas>   (necesita playwright; las teselas del IGN y el tiempo se simulan)
import {createRequire} from 'node:module';import {readFileSync as rd} from 'node:fs';
const rq=createRequire(import.meta.url);let pw;try{pw=rq('playwright')}catch{pw=rq('/opt/node22/lib/node_modules/playwright')}
const HTML=process.env.HTML||new URL('../index.html',import.meta.url),SHOT=process.env.SHOTS;
const html=rd(HTML,'utf8'),T=JSON.parse(html.match(/^<script>const D=\{"track":(\[\[.*?\]\])/m)[1]);
let bad=0;const ok=(n,c,x='')=>{console.log((c?'ok   ':'FALLO ')+n,x);if(!c)bad++};
const clock=iso=>iso?`{const O=Date,off=+new O('${iso}')-O.now();window.Date=class extends O{constructor(...a){a.length?super(...a):super(O.now()+off)}static now(){return O.now()+off}}};`:'';
async function open({gps=[T[100][0],T[100][1]],ls={},at='',hang=false,dpr=1,wait=true}={}){
 const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:dpr,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'es-ES',timezoneId:'Atlantic/Canary',permissions:['geolocation'],geolocation:{latitude:gps[0],longitude:gps[1],accuracy:8}});
 await c.addInitScript(clock(at)+`if(!localStorage.__i){localStorage.__i=1;const l=${JSON.stringify({layer2:'rel',...ls})};for(const k in l)localStorage[k]=JSON.stringify(l[k])}`);
 const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&!/GPU|WebGL|swiftshader|Playwright|Could not load image/i.test(m.text()))err.push(m.text())});
 await p.route('**/*',r=>{const u=r.request().url();if(u==='https://app.test/')return r.fulfill({contentType:'text/html',body:html});if(hang&&u.includes('ign.es'))return;return r.abort()});
 await p.goto('https://app.test/');if(wait)await p.waitForFunction('window.__ready',null,{timeout:60000});
 const E=s=>p.evaluate(s),fix=async(g,ms=1300,accuracy=8)=>{await c.setGeolocation({latitude:g[0],longitude:g[1],accuracy});await p.waitForTimeout(ms)};
 return{b,p,E,fix,err,shot:async n=>{if(!SHOT)return;await p.waitForFunction('map.loaded()&&map.areTilesLoaded()',null,{timeout:15000}).catch(()=>console.log('sin terminar de cargar'));await p.waitForTimeout(1500);await p.screenshot({path:`${SHOT}/${n}.png`})},vis:id=>E(`getComputedStyle(document.getElementById('${id}')).display!=='none'`),txt:s=>E(`document.querySelector('${s}').textContent`),end:async()=>{ok('sin errores de JavaScript',!err.length,err.join(' | '));await b.close()}}}
const tr=i=>[T[i][0],T[i][1]],side=(i,m)=>{const a=T[i];let best,bs=1e9;for(let q=0;q<360;q+=10){const g=[a[0]+Math.cos(q/57.3)*m/110574,a[1]+Math.sin(q/57.3)*m/98100],d=Math.min(...T.map(t=>Math.hypot((t[1]-g[1])*98100,(t[0]-g[0])*110574)));if(Math.abs(d-m)<bs){bs=Math.abs(d-m);best=g}}return best};
const tests={
 async seguir(){const a=await open({gps:tr(268)}),{E,fix,p}=a;await E('gpsB.click()');await p.waitForTimeout(2500);
  const y=()=>E("(()=>{const r=document.querySelector('.me').getBoundingClientRect();return [r.left+36|0,r.top+36|0]})()");let q=await y();ok('punto azul visible en 3D',q[1]>250&&q[1]<560&&q[0]>90&&q[0]<300,q);await a.shot('seguir');
  await fix(tr(275),1500);q=await y();ok('y sigue visible al andar',q[1]>250&&q[1]<560,q);
  await E('bLay.click()');await fix(tr(280));ok('el menú de capas no se cierra solo',await E("layers.classList.contains('show')"));
  await E('map.jumpTo({zoom:14})');await fix(tr(284),1500);const z=await E('map.getZoom()');ok('respeta tu zoom',Math.abs(z-14)<.05,z);
  await E("document.querySelector('#tabs [data-t=sos]').click();window.__a=document.querySelector('#p-sos a')");const c0=await a.txt('#sosXY');await fix(tr(290));ok('el botón del 112 no se rehace',await E('__a.isConnected')&&await a.txt('#sosXY')!==c0);
  await fix([28.4682,-16.2546]);ok('sin aviso de sendero en Santa Cruz',!await a.vis('warn')&&!await a.vis('alert'));await a.end()},
 async cobertura(){const a=await open({hang:true,ls:{layer2:'sat'},wait:false});await a.p.waitForTimeout(12000);ok('arranca con cobertura colgada',await a.E("!document.getElementById('loading')"));await a.end();
  const s=await open({ls:{}});await s.E("document.querySelector('#tabs [data-t=sos]').click()");await s.p.waitForTimeout(1500);ok('SOS enciende el GPS solo',/28,|28\./.test(await s.txt('#sosXY')),await s.txt('#sosXY').catch(()=>'-'));await s.end()},
 async aviso(){const a=await open({gps:tr(200),at:'2026-12-22T15:10:00Z'}),{E,fix}=a;await E('gpsB.click()');await fix(tr(201));await fix(tr(202));const g=side(225,130),j=m=>[g[0]+m/110574,g[1]];
  await fix(g);ok('un solo punto malo no avisa',!await a.vis('alert'));await fix(j(1));await fix(j(2));await fix(j(3));ok('avisa fuera del sendero',await a.vis('alert'),await a.txt('#alT'));
  await E('alV.click()');await a.p.waitForTimeout(2500);await a.shot('fuera');ok('dibuja la línea al sendero',await E("map.queryRenderedFeatures({layers:['back']}).length>0"));
  await E('alM.click()');ok('silenciar lo reduce',!await a.vis('alert')&&await a.vis('warn'),await a.txt('#warn'));
  await fix(tr(225));ok('se quita al volver',!await a.vis('alert')&&!await a.vis('warn'),await a.txt('#toast'));
  await E("document.querySelector('#avT').click()");for(const m of [0,1,2,3])await fix(j(m));ok('desactivado no avisa',!await a.vis('alert'));await a.end()},
 async vuelta(){const a=await open({gps:tr(270),at:'2026-12-23T09:20:00Z'}),{E,fix,p}=a;await E('gpsB.click()');await p.waitForTimeout(1500);const box=await p.locator('.dirSw [data-d=vuelta]').boundingBox();await p.touchscreen.tap(box.x+40,box.y+15);await p.waitForTimeout(1200);
  ok('datos de vuelta',/3,3.*Quedan.*−4\d\d.*Por bajar.*Tiempo/.test(await a.txt('#stats')),await a.txt('#stats'));ok('llegada al Parador',/Parador/.test(await a.txt('#etaT')),await a.txt('#etaT'));ok('flecha al Parador',/^Parador a 1,8/.test(await a.txt('#destT')),await a.txt('#destT'));
  console.log((await E("[...document.querySelectorAll('#steps .t')].map(e=>e.innerText.replace('\\n',' | ')).join('\\n')")));await p.waitForTimeout(3000);await a.shot('vuelta');
  await fix(tr(0));ok('al llegar lo dice',/Has llegado/.test(await a.txt('#etaT')));await p.reload();await p.waitForFunction('window.__ready',null,{timeout:60000});ok('se recuerda la vuelta',await E("document.querySelector('.dirSw .on').dataset.d")==='vuelta');await a.end()},
 async datos(){const now=Date.now(),pts=[];for(let i=0;i<100;i++)pts.push([...tr(i),2100+i,now-2*864e5+i*20000]);pts[50].push(1);const rec={st:'off',pts,t0:pts[0][3],m0:0};
  const a=await open({ls:{rec,kit:{0:true,3:true},night:true,layer2:'topo'}}),{E}=a;const r=await E('JSON.stringify(__t.REC.pts)');ok('conserva el recorrido guardado',r===JSON.stringify(pts));ok('conserva material, capa y modo noche',await E("document.querySelectorAll('.kit li.on').length===2&&document.documentElement.classList.contains('night')&&map.getLayoutProperty('topo','visibility')==='visible'"));
  ok('muestra sus datos',/km/.test(await a.txt('#rsD')),await a.txt('#recCard'));await a.shot('noche');await E('bNight.click()');await a.end()},
 async olvidada(){const now=Date.now(),mk=(ago,n=100)=>{const p=[];for(let i=0;i<n;i++)p.push([...tr(200+i),2500,now-ago-(n-i)*15000]);return{st:'on',pts:p,t0:p[0][3],m0:0}};
  let a=await open({gps:[28.4682,-16.2546],ls:{rec:mk(864e5)}});await a.p.waitForTimeout(1500);ok('olvidada un día: queda en pausa',await a.E("__t.REC.st==='pause'&&__t.REC.pts.length===100&&__t.recStats().d<5000"));await a.end();
  a=await open({gps:[28.4682,-16.2546],ls:{rec:mk(3600e3)}});await a.p.waitForTimeout(2500);ok('en coche hasta casa: pausa sin línea recta',await a.E("__t.REC.st==='pause'&&__t.REC.pts.length===100"));await a.end()},
 async grabar(){const a=await open({gps:tr(100)}),{E,fix,p}=a;await E('rStart.click()');await p.waitForTimeout(2500);for(const i of [104,110,116])await fix(tr(i),2000);await p.waitForTimeout(1500);const n=await E('__t.REC.pts.length');ok('graba puntos',n>=3,n);
  await E('rPause.click()');await fix(tr(122));await fix(tr(140));ok('en pausa no graba',await E('__t.REC.pts.length')===n);const d0=await E('__t.recStats().d');await E('rResume.click()');await fix(tr(146),2000);await fix(tr(156),2500);
  ok('tras la pausa empieza otro tramo',await E("__t.REC.pts.filter(p=>p[4]===4).length===1&&__t.mine().features.length===2"));const d=await E('__t.recStats().d')-d0;ok('no suma lo andado en pausa',d<250,d|0);
  await p.waitForTimeout(3500);ok('se guarda en el móvil',await E("JSON.parse(localStorage.rec).pts.length===__t.REC.pts.length"));
  await E("window.__f=null;navigator.canShare=()=>true;navigator.share=async o=>{__f=await o.files[0].text()};document.querySelector('#rGpx').click()");await p.waitForTimeout(300);const x=await E('__f');ok('GPX con dos tramos',(x.match(/<trkseg>/g)||[]).length===2&&(x.match(/<\/trkseg>/g)||[]).length===2);await a.end()},
 async luz(){const a=await open({at:'2026-12-22T16:40:00Z',dpr:SHOT?2:1}),{E,p}=a;await p.waitForTimeout(800);await a.shot('vista');const g=k=>E(`map.getPaintProperty('hill','hillshade-illumination-${k}')`);const az=await g('direction');ok('sol de la tarde al suroeste',Math.abs((await az.valueOf())-232)<8,az);
  await E('bLay.click()');await E("document.querySelector('#light [data-k=manana]').click()");const m=await g('direction');ok('por la mañana al sureste',m>110&&m<135,m);await E("document.querySelector('#light [data-k=ocaso]').click()");await p.waitForTimeout(1500);await a.shot('luz');
  const ov=await E("(()=>{const v=[...document.querySelectorAll('.pin,.maplibregl-marker.lbl,.km,.turn')].filter(e=>!e.classList.contains('hid')).map(e=>e.getBoundingClientRect());let n=0;v.forEach((a,i)=>v.slice(i+1).forEach(b=>{if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)n++}));return n+'/'+v.length})()");ok('etiquetas sin pisarse',ov.startsWith('0/'),ov);
  await E('b3d.click()');await p.waitForTimeout(2200);await E('b3d.click()');await p.waitForTimeout(1500);ok('2D y vuelta a 3D',await E('map.getPitch()>50&&!!map.getTerrain()'));
  await E('bFly.click()');await p.waitForTimeout(4000);await a.shot('vuelo');ok('sobrevuelo en marcha',await E("bFly.classList.contains('on')&&map.getCenterElevation()>2500"));await E('bFit.click()');ok('el menú se cierra al sobrevolar',!await a.vis('layers'));await a.end()}};
const which=process.argv[2]||'todas';for(const n of which==='todas'?Object.keys(tests):which.split(',')){console.log('--',n);try{await tests[n]()}catch(e){ok(n,false,e.message.slice(0,300))}}
process.exit(bad?1:0);
