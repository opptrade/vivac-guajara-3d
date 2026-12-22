{
const $=id=>document.getElementById(id);
const R=Math.PI/180,DEST=[28.216657,-16.61182];
const fmt=(n,d=0)=>(+n.toFixed(d)||0).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const kmH=m=>m<1000?`${fmt(Math.round(m))}<small>m</small>`:`${fmt(m/1000,1)}<small>km</small>`;
const km=m=>m<1000?fmt(Math.round(m))+' m':fmt(m/1000,m<10000?2:1)+' km';
const dur=s=>{s=Math.max(0,Math.round(s/60));const h=Math.floor(s/60),m=s%60;return h?`${h} h ${String(m).padStart(2,'0')} min`:`${m} min`};
const hm=d=>d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Atlantic/Canary'});
const ls={get:(k,d=null)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(_){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(_){return false}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// write only what changed: rebuilding a button on every GPS fix would swallow the tap in progress
const put=(e,h)=>{if(e&&e._h!==h){e._h=h;e.innerHTML=h}};
const IC={
 warn:'<svg viewBox="0 0 24 24"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/></svg>',
 rec:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="currentColor" stroke="none"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
 stop:'<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
 share:'<svg viewBox="0 0 24 24"><path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
 phone:'<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
 refresh:'<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
 copy:'<svg viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
 trash:'<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
 doc:'<svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>'
};

// ---------- route geometry ----------
const P=D.track,N=P.length,lat0=P[0][0],kx=111320*Math.cos(lat0*R),ky=110574;
const X=P.map(p=>(p[1]-P[0][1])*kx),Y=P.map(p=>(p[0]-P[0][0])*ky);
const dist=[0];for(let i=1;i<N;i++)dist.push(dist[i-1]+Math.hypot(X[i]-X[i-1],Y[i]-Y[i-1]));
const TOT=dist[N-1];
const E=P.map((p,i)=>{let s=0,w=0;for(let j=Math.max(0,i-2);j<=Math.min(N-1,i+2);j++){const k=3-Math.abs(i-j);s+=P[j][2]*k;w+=k}return s/w});
const slope=E.map((e,i)=>{let a=i,b=i;while(a>0&&dist[i]-dist[a]<40)a--;while(b<N-1&&dist[b]-dist[i]<40)b++;const dd=dist[b]-dist[a];return dd>0?(E[b]-E[a])/dd*100:0});
const sc=s=>{const a=Math.abs(s);return a<10?0:a<20?1:a<30?2:3};
const SC=['#30d158','#ffd60a','#ff9f0a','#ff453a'],SN=['Suave','Moderada','Fuerte','Muy fuerte'];
let up=0;for(let i=1;i<N;i++){const d=E[i]-E[i-1];if(d>0)up+=d}
const emin=Math.min(...E),emax=Math.max(...E);
// climb still ahead on the way up, and descent still ahead on the way back
const UPF=Array(N).fill(0),DNB=Array(N).fill(0);for(let i=N-2;i>=0;i--)UPF[i]=UPF[i+1]+Math.max(0,E[i+1]-E[i]);for(let i=1;i<N;i++)DNB[i]=DNB[i-1]+Math.max(0,E[i]-E[i-1]);
const upFrom=i=>Math.round(UPF[Math.max(0,i)]),downFrom=i=>Math.round(DNB[Math.max(0,i)]);
const ptAt=m=>{let i=1;while(i<N-1&&dist[i]<m)i++;const t=dist[i]===dist[i-1]?0:Math.max(0,Math.min(1,(m-dist[i-1])/(dist[i]-dist[i-1])));return{i,t,lon:P[i-1][1]+(P[i][1]-P[i-1][1])*t,lat:P[i-1][0]+(P[i][0]-P[i-1][0])*t,ele:E[i-1]+(E[i]-E[i-1])*t,s:slope[i]}};
const coords=P.map(p=>[p[1],p[0]]);
const segs=[];{let c=sc(slope[0]),cur=[coords[0]];for(let i=1;i<N;i++){cur.push(coords[i]);const ci=sc(slope[i]);if(ci!==c||i===N-1){segs.push({type:'Feature',properties:{c:SC[c]},geometry:{type:'LineString',coordinates:cur}});cur=[coords[i]];c=ci}}}
// time from the Parador on the way up (PT) and to the Parador on the way back (PB): Tobler's pace, scaled to Komoot's time
const PT=[0],PB=[0];{const cost=(d,g)=>d/1000/(6*Math.exp(-3.5*Math.abs(g+0.05)))*3600;for(let i=1;i<N;i++){const d=dist[i]-dist[i-1],g=d>0?(E[i]-E[i-1])/d:0;PT.push(PT[i-1]+cost(d,g));PB.push(PB[i-1]+cost(d,-g))}const k=D.komoot.dur/PT[N-1];for(let i=1;i<N;i++){PT[i]*=k;PB[i]*=k}}
const lerpT=(A,m)=>{const p=ptAt(m);return A[p.i-1]+(A[p.i]-A[p.i-1])*p.t},ptTime=m=>lerpT(PT,m),pbTime=m=>lerpT(PB,m);
const geo=(a,b)=>{const dx=(b[1]-a[1])*111320*Math.cos(a[0]*R),dy=(b[0]-a[0])*110574;return{d:Math.hypot(dx,dy),br:(Math.atan2(dx,dy)/R+360)%360}};
const CARD=['N','NE','E','SE','S','SO','O','NO'],card=b=>CARD[Math.round(((b%360)+360)%360/45)%8];

// ---------- sun ----------
function sun(date,lat,lon){const J=date/864e5-0.5+2440588,d=J-2451545,lw=-lon*R,n=Math.round(d-0.0009-lw/(2*Math.PI)),ds=0.0009+lw/(2*Math.PI)+n,M=R*(357.5291+0.98560028*ds),C=R*(1.9148*Math.sin(M)+0.02*Math.sin(2*M)+0.0003*Math.sin(3*M)),L=M+C+R*102.9372+Math.PI,dec=Math.asin(Math.sin(L)*Math.sin(R*23.4397)),Jt=2451545+ds+0.0053*Math.sin(M)-0.0069*Math.sin(2*L),h0=R*(-0.833-1.6),w=Math.acos((Math.sin(h0)-Math.sin(lat*R)*Math.sin(dec))/(Math.cos(lat*R)*Math.cos(dec))),Js=2451545+0.0009+(w+lw)/(2*Math.PI)+n+0.0053*Math.sin(M)-0.0069*Math.sin(2*L),Jr=Jt-(Js-Jt),tD=j=>new Date((j+0.5-2440588)*864e5);return[tD(Jr),tD(Js)]}
const sunNow=()=>{const n=new Date(),[r,s]=sun(n,DEST[0],DEST[1]),[r2]=sun(new Date(+n+864e5),DEST[0],DEST[1]);return{rise:r,set:s,riseTom:r2}};

// sun position: azimuth from north and altitude, in degrees
function sunPos(date,lat,lon){const d=date/864e5-0.5+2440588-2451545,M=R*(357.5291+0.98560028*d),L=M+R*(1.9148*Math.sin(M)+0.02*Math.sin(2*M)+0.0003*Math.sin(3*M))+R*102.9372+Math.PI,e=R*23.4397,
 dec=Math.asin(Math.sin(L)*Math.sin(e)),ra=Math.atan2(Math.sin(L)*Math.cos(e),Math.cos(L)),h=R*(280.16+360.9856235*d+lon)-ra,f=lat*R;
 return{az:(Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(f)-Math.tan(dec)*Math.cos(f))/R+180+360)%360,alt:Math.asin(Math.sin(f)*Math.sin(dec)+Math.cos(f)*Math.cos(dec)*Math.cos(h))/R}}

// ---------- direction: up to the bivouac or back to the Parador ----------
let back=ls.get('dir','ida')==='vuelta';
const goal=()=>back?[P[0][0],P[0][1]]:DEST,goalName=()=>back?'Parador':'Vivac';
const left=m=>back?m:TOT-m,timeLeft=m=>back?pbTime(m):D.komoot.dur-ptTime(m);

// ---------- static UI ----------
const hMin=s=>{const m=Math.round(s/60);return m<60?`${m}<small>min</small>`:`${Math.floor(m/60)}<small>h</small>${String(m%60).padStart(2,'0')}<small>min</small>`};
const statRow=a=>{const el=$('stats');if(el.children.length!==4)el.innerHTML='<div><b></b><span></span></div>'.repeat(4);a.forEach(([v,l],i)=>{put(el.children[i].firstChild,v);put(el.children[i].lastChild,l)})};
const mt=(n,sg='')=>`${sg}${fmt(Math.round(n))}<small>m</small>`;
function renderStats(){const f=lastFix;$('stats').classList.toggle('live',!!f);
 if(!f)statRow([[kmH(TOT),'Distancia'],[mt(up,back?'−':'+'),'Desnivel'],[mt(back?E[0]:emax),back?'Llegada':'Altura máx.'],[hMin(back?PB[N-1]:D.komoot.dur),'Tiempo']]);
 else if(back)statRow([[kmH(f.m),'Quedan'],[mt(downFrom(f.i),'−'),'Por bajar'],[mt(f.ele),'Altitud'],[hMin(pbTime(f.m)*pace()),'Tiempo']]);
 else statRow([[kmH(f.m),'Recorrido'],[kmH(TOT-f.m),'Quedan'],[mt(upFrom(f.i-1),'+'),'Por subir'],[mt(f.ele),'Altitud']])}
$('legend').innerHTML=SC.map((c,i)=>`<span style="--c:${c}">${SN[i]}</span>`).join('')+D.surfaces.map(s=>`<span style="--c:${s[3]}">${s[2]}</span>`).join('');
$('surf').innerHTML=D.surfaces.map(s=>`<i style="flex:${dist[Math.min(s[1],N-1)]-dist[s[0]]};background:${s[3]}"></i>`).join('');
const ARW={S:'M5 12h14M13 6l6 6-6 6',L:'M15 19V11a4 4 0 0 0-4-4H5M9 3L5 7l4 4',R:'M9 19V11a4 4 0 0 1 4-4h6M15 3l4 4-4 4'};
// way back: the same junctions in reverse order, with the turns swapped and the heading taken from the track
const brg=(a,b)=>(Math.atan2(X[b]-X[a],Y[b]-Y[a])/R+360)%360,DIRN=['norte','noreste','este','sureste','sur','suroeste','oeste','noroeste'];
const BACKT={306:['Gira a la derecha','R'],222:['Gira a la izquierda','L'],196:['Giro cerrado a la derecha','R'],190:['Gira a la derecha','R'],44:['Sigue por la pista','S'],4:['Sal a la carretera por la derecha','R']};
const backDirs=()=>{const to=i=>{let j=i;while(j>0&&dist[i]-dist[j]<35)j--;return ` hacia el ${DIRN[Math.round(brg(i,j)/45)%8]}`},J=[N-1,...D.dirs.slice(1).map(d=>d[0]).reverse()];
 return J.map((i,k)=>{const t=k?BACKT[i]:['Sal de la zona de vivac por el mismo sendero,','S'];return[i,t[0]+to(i),dist[i]-(k+1<J.length?dist[J[k+1]]:0),t[1]]})};
const endRow=(m,t,i)=>`<li data-m="${m}"><div class="n" style="background:var(--bad)"><svg viewBox="0 0 24 24"><path d="M4 20L12 5l8 15zM12 5v15"/></svg></div><div class="t">${t}<small>km ${fmt(TOT/1000,2)} · ${fmt(Math.round(E[i]))} m</small></div></li>`;
function renderSteps(){$('steps').innerHTML=(back?backDirs():D.dirs).map(d=>`<li data-m="${dist[d[0]]}"><div class="n"><svg viewBox="0 0 24 24"><path d="${ARW[d[3]]}"/></svg></div><div class="t">${d[1]}<small>km ${fmt((back?TOT-dist[d[0]]:dist[d[0]])/1000,2)} · ${fmt(Math.round(E[d[0]]))} m · sigue ${km(d[2])}</small></div></li>`).join('')+(back?endRow(0,'Parador de Las Cañadas',0):endRow(TOT,'Zona de vivac, Montaña de Guajara',N-1))}
$('more').innerHTML=`
<div class="card"><h3>Itinerario</h3><ul class="steps" id="steps"></ul></div>
<div class="card"><h3>Terreno</h3><p>Unos metros de asfalto y una pista compactada hasta el km ${fmt(dist[44]/1000,1)}. Después, ${km(TOT-dist[44])} de sendero alpino con piedra suelta y lava. La subida fuerte va del km 1,2 al 3,5.</p></div>
<div class="card"><h3>Lo que dicen en Komoot</h3>${D.tips.map(t=>`<p>${t}</p>`).join('')}</div>
<p class="note">Foto aérea PNOA y mapa topográfico MTN © Instituto Geográfico Nacional (CC BY 4.0). Relieve: Terrain Tiles/Mapzen (~30 m). Tiempo: Open-Meteo (CC BY 4.0). Ruta: Komoot. Motor: MapLibre.</p>`;
$('more').addEventListener('click',e=>{const li=e.target.closest('li[data-m]');if(!li)return;const m=+li.dataset.m,p=ptAt(m);showAt(m);snap(1,false);setFollow(0);cam({center:[p.lon,p.lat],zoom:16,pitch:is3d?55:0,padding:pad()},1200)});
renderSteps();

// ---------- tabs ----------
let tab='ruta';
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id==='p-'+tab));$('body').scrollTop=0;
 if(tab==='ruta'){if(si===0)snap(1)}else snap(2,false);if(tab==='sos'){if(watch===null&&'geolocation' in navigator)startGPS();renderSOS()}if(tab==='tiempo')renderWx()});

// ---------- bottom sheet ----------
const sh=$('sheet'),SHH=()=>sh.offsetHeight;
const SB=(()=>{const d=document.createElement('div');d.style.cssText='position:fixed;bottom:0;height:env(safe-area-inset-bottom)';document.body.appendChild(d);const h=d.offsetHeight;d.remove();return h})();
const snaps=()=>{const h=$('head').offsetHeight,b=Math.max(SB,8);return[h+b,h+44+188+b,SHH()]};
let si=0,vis=0,follow=0;
function setVis(v,anim){vis=v;sh.classList.toggle('anim',!!anim);sh.style.transform=`translate3d(0,${SHH()-v}px,0)`;$('gpsB').style.bottom=(Math.min(v,innerHeight*.55)+14)+'px'}
const pad=()=>({top:110,bottom:Math.min(vis,innerHeight*.5),left:0,right:56});
function snap(i,move=true){si=i;setVis(snaps()[i],true);if(move&&!fly&&i<2)follow?followCam(350):cam({padding:pad()},350)}
{let y0=null,v0=0,t0=0,lastY=0,moved=false,tgt=null;const hd=$('head');
 hd.addEventListener('pointerdown',e=>{y0=e.clientY;lastY=y0;v0=vis;t0=performance.now();moved=false;tgt=e.target.closest('.dirSw button');hd.setPointerCapture(e.pointerId)});
 hd.addEventListener('pointermove',e=>{if(y0==null)return;const dy=y0-e.clientY;if(Math.abs(dy)>5)moved=true;lastY=e.clientY;setVis(Math.max(snaps()[0]-30,Math.min(SHH(),v0+dy)),false)});
 const end=()=>{if(y0==null)return;const vel=(y0-lastY)/Math.max(1,performance.now()-t0);y0=null;
  if(!moved&&tgt){setDir(tgt.dataset.d==='vuelta');return}
  if(!moved){snap(si===0?1:si===1?2:1);return}
  const s=snaps();let best=0;s.forEach((h,i)=>{if(Math.abs(h-vis)<Math.abs(s[best]-vis))best=i});
  if(Math.abs(vel)>.6)best=Math.max(0,Math.min(2,si+(vel>0?1:-1)));snap(best)};
 hd.addEventListener('pointerup',end);hd.addEventListener('pointercancel',end);}
// the header captures the pointer, so taps on the switch are handled above; this is for keyboard and VoiceOver
document.querySelectorAll('.dirSw button').forEach(b=>b.addEventListener('click',e=>{if(e.detail===0)setDir(b.dataset.d==='vuelta')}));
addEventListener('resize',()=>setVis(snaps()[si],false));
const hro=new ResizeObserver(()=>{if(!sh.classList.contains('anim'))setVis(snaps()[si],false)});hro.observe($('head'));

// ---------- map ----------
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
maplibregl.addProtocol('dem',async p=>{const k=p.url.replace(/^dem:\/\//,'');const s=D.dem[k];if(!s)throw new Error('no tile '+k);return{data:b64(s)}});
// real altitude of any point from the z14 tiles, also in 2D
const demPx={};
async function elevAt(lat,lon){const n=2**14,x=(lon+180)/360*n,y=(1-Math.asinh(Math.tan(lat*R))/Math.PI)/2*n,k=`14/${Math.floor(x)}/${Math.floor(y)}`;if(!D.dem[k])return null;
 if(!demPx[k]){const im=await createImageBitmap(new Blob([b64(D.dem[k])]),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);demPx[k]=g.getImageData(0,0,im.width,im.height)}
 const I=demPx[k],o=(Math.floor(y%1*I.height)*I.width+Math.floor(x%1*I.width))*4;return I.data[o]*256+I.data[o+1]+I.data[o+2]/256-32768}
const B=D.bounds,EX=1.3;
const WM=(svc,layer)=>`https://www.ign.es/wmts/${svc}?layer=${layer}&style=default&tilematrixset=GoogleMapsCompatible&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix={z}&TileCol={x}&TileRow={y}`;
const URLS={sat:WM('pnoa-ma','OI.OrthoimageCoverage'),topo:WM('mapa-raster','MTN')};
const demSrc={type:'raster-dem',tiles:['dem://{z}/{x}/{y}'],tileSize:256,encoding:'terrarium',minzoom:9,maxzoom:14,bounds:B};
let layer=ls.get('layer2','sat');if(!['sat','topo','rel'].includes(layer))layer='sat';
const cc=l=>l==='sat'?['rgba(255,255,255,.14)','rgba(255,255,255,.28)']:['rgba(40,22,12,.32)','rgba(40,22,12,.55)'];
const RET=devicePixelRatio>1.5;
let REC=ls.get('rec',{st:'off',pts:[],t0:0,m0:null});
// point = [lat,lon,ele,t,s]; s: 1 estimated point on the trail, 2 real point reached by a straight estimate, 3 real point reached along the trail
// 4 real point that starts a new stretch after a pause
const segK=p=>p[4]===3?1:p[4]===4?0:(p[4]||0);
const mine=()=>{const p=REC.pts,F=[],f=(c,k)=>{if(c&&c.length>1)F.push({type:'Feature',properties:{k},geometry:{type:'LineString',coordinates:c}})};let cur=null,k=0;
 for(let i=0;i<p.length;i++){const s=i?segK(p[i]):0;if(p[i][4]===4){f(cur,k);cur=null;k=0}if(cur&&s!==k){f(cur,k);cur=[[p[i-1][1],p[i-1][0]]];k=s}if(!cur)cur=[];cur.push([p[i][1],p[i][0]])}f(cur,k);return{type:'FeatureCollection',features:F}};
const map=new maplibregl.Map({container:'map',pixelRatio:Math.min(devicePixelRatio,3),fadeDuration:120,refreshExpiredTiles:false,maxTileCacheSize:150,
 style:{version:8,sources:{
  dem:demSrc,shade:{...demSrc},
  sat:{type:'raster',tiles:[URLS.sat],tileSize:RET?128:256,minzoom:11,maxzoom:17,bounds:B},
  topo:{type:'raster',tiles:[URLS.topo],tileSize:256,minzoom:11,maxzoom:16,bounds:B},
  contours:{type:'geojson',data:D.contours},
  route:{type:'geojson',data:{type:'FeatureCollection',features:segs}},
  routeAll:{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coords}}},
  mine:{type:'geojson',data:mine()},
  back:{type:'geojson',data:{type:'FeatureCollection',features:[]}}
 },
 sky:{'sky-color':'#5d9be0','horizon-color':'#f6e3cf','fog-color':'#efe2d3','sky-horizon-blend':0.5,'horizon-fog-blend':0.35,'fog-ground-blend':0.985,'atmosphere-blend':['interpolate',['linear'],['zoom'],10,0.8,14,0.2]},
 layers:[
  {id:'bg',type:'background',paint:{'background-color':'#2a211b'}},
  {id:'relief',type:'color-relief',source:'shade',paint:{'color-relief-color':['interpolate',['linear'],['elevation'],1500,'#7d8a55',1900,'#a99a68',2100,'#c4ac80',2300,'#b48f68',2500,'#9c7656',2700,'#866253',2950,'#6f5149',3200,'#5e4744',3450,'#8d827c',3650,'#e7e2dc']}},
  {id:'hill',type:'hillshade',source:'shade',paint:{'hillshade-exaggeration':0.5,'hillshade-method':'basic','hillshade-illumination-anchor':'map','hillshade-shadow-color':'rgba(58,36,40,.7)','hillshade-highlight-color':'rgba(255,240,215,.45)'}},
  {id:'sat',type:'raster',source:'sat',paint:{'raster-fade-duration':120,'raster-contrast':0.06},layout:{visibility:layer==='sat'?'visible':'none'}},
  {id:'topo',type:'raster',source:'topo',paint:{'raster-fade-duration':120},layout:{visibility:layer==='topo'?'visible':'none'}},
  {id:'topoShade',type:'hillshade',source:'shade',layout:{visibility:layer==='topo'?'visible':'none'},paint:{'hillshade-exaggeration':0.35,'hillshade-illumination-anchor':'map','hillshade-shadow-color':'#3a2a1f','hillshade-highlight-color':'rgba(255,255,255,0)','hillshade-accent-color':'rgba(0,0,0,0)'}},
  {id:'c20',type:'line',source:'contours',filter:['==',['get','i'],0],minzoom:13,layout:{visibility:layer==='topo'?'none':'visible'},paint:{'line-color':cc(layer)[0],'line-opacity':.6,'line-width':['interpolate',['linear'],['zoom'],13,.4,17,1]}},
  {id:'c100',type:'line',source:'contours',filter:['==',['get','i'],1],layout:{visibility:layer==='topo'?'none':'visible'},paint:{'line-color':cc(layer)[1],'line-width':['interpolate',['linear'],['zoom'],11,.6,17,1.8]}},
  {id:'glow',type:'line',source:'routeAll',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#000','line-opacity':.18,'line-blur':4,'line-width':['interpolate',['linear'],['zoom'],11,7,17,18]}},
  {id:'casing',type:'line',source:'routeAll',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#1a1412','line-width':['interpolate',['linear'],['zoom'],11,4.5,17,11]}},
  {id:'route',type:'line',source:'route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':['get','c'],'line-width':['interpolate',['linear'],['zoom'],11,2.6,17,7]}},
  {id:'mineC',type:'line',source:'mine',filter:['==',['get','k'],0],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],11,3,17,8]}},
  {id:'mine',type:'line',source:'mine',filter:['==',['get','k'],0],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#0a84ff','line-width':['interpolate',['linear'],['zoom'],11,1.8,17,5]}},
  {id:'mineE1',type:'line',source:'mine',filter:['==',['get','k'],1],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#64d2ff','line-width':['interpolate',['linear'],['zoom'],11,2.6,17,6.5],'line-dasharray':[0,1.9]}},
  {id:'mineE2',type:'line',source:'mine',filter:['==',['get','k'],2],layout:{'line-join':'round','line-cap':'butt'},paint:{'line-color':'#64d2ff','line-opacity':.9,'line-width':['interpolate',['linear'],['zoom'],11,1.6,17,4],'line-dasharray':[2.2,1.6]}},
  {id:'backC',type:'line',source:'back',layout:{'line-cap':'round'},paint:{'line-color':'#1a1412','line-opacity':.55,'line-width':9}},
  {id:'back',type:'line',source:'back',layout:{'line-cap':'round'},paint:{'line-color':'#fff','line-width':5,'line-dasharray':[0,2]}}
 ]},
 center:[-16.629,28.242],zoom:12.3,pitch:50,bearing:-18,
 maxBounds:[[B[0]-0.03,B[1]-0.03],[B[2]+0.03,B[3]+0.03]],
 maxPitch:80,minZoom:10.5,maxZoom:18.5,attributionControl:false
});
window.map=map;
// ---------- camera ----------
// MapLibre leaves the centre at the wrong height after a flight over 3D terrain (the GPS dot ended up under the top bar),
// so every move of ours goes through here, with the ground height of the centre set on each frame
let mv=null,touching=false;
const ground=c=>{if(!map.getTerrain())return 0;const h=map.queryTerrainElevation(c);return h==null?map.getCenterElevation():h};
function stopCam(){if(mv){cancelAnimationFrame(mv);mv=null}}
function cam(o,ms=700){stopCam();const mix=(a,b,k)=>a+(b-a)*k,c0=map.getCenter(),c1=o.center?maplibregl.LngLat.convert(o.center):c0,z0=map.getZoom(),z1=o.zoom??z0,p0=map.getPitch(),p1=o.pitch??p0,b0=map.getBearing(),db=o.bearing==null?0:((o.bearing-b0+540)%360)-180,d0=map.getPadding(),d1=o.padding||d0,e0=map.getCenterElevation();
 const px=geo([c0.lat,c0.lng],[c1.lat,c1.lng]).d/(156543*Math.cos(c0.lat*R)/2**Math.min(z0,z1)/2),hop=Math.min(1.5,Math.max(0,Math.log2(px/900+.001)));let t0=null;
 const go=k=>{const q=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,pd={};for(const s of ['top','bottom','left','right'])pd[s]=mix(d0[s],d1[s],q);
  map.jumpTo({center:[mix(c0.lng,c1.lng,q),mix(c0.lat,c1.lat,q)],zoom:mix(z0,z1,q)-hop*Math.sin(Math.PI*q),pitch:mix(p0,p1,q),bearing:b0+db*q,padding:pd,elevation:mix(e0,ground(c1),q)})};
 if(!ms||document.hidden){go(1);return}
 const step=t=>{if(t0==null)t0=t;const k=Math.min(1,(t-t0)/ms);mv=k<1?requestAnimationFrame(step):null;go(k);if(k===1&&o.done)o.done()};mv=requestAnimationFrame(step)}
{const c=map.getCanvasContainer();c.addEventListener('touchstart',()=>{touching=true;stopCam();stopFly()},{passive:true});c.addEventListener('mousedown',()=>{stopCam();stopFly()});c.addEventListener('wheel',()=>{stopCam();stopFly()},{passive:true});
 for(const n of ['touchend','touchcancel'])c.addEventListener(n,e=>{touching=e.touches.length>0},{passive:true})}
const home=()=>({center:[-16.6176,28.2172],zoom:innerWidth<500?13.95:14.5,pitch:55,bearing:-20,padding:pad()});
// start as soon as the style is ready: waiting for every tile left the app stuck on the loading screen with weak signal
let shown=false;
function show(){if(shown)return;shown=true;const l=$('loading');if(l){l.style.opacity=0;setTimeout(()=>l.remove(),500)}
 const end=()=>{window.__ready=true};if(REC.st==='on'){cam(home(),0);end()}else cam({...home(),done:end},2200)}
map.once('style.load',()=>{map.setTerrain({source:'dem',exaggeration:EX});try{map.setSourceTileLodParams(4,8,'sat');map.setSourceTileLodParams(4,8,'topo');map.setSourceTileLodParams(5,5,'dem');map.setSourceTileLodParams(5,5,'shade')}catch(_){}
 setVis(snaps()[0],false);applyNight();applyLight();map.once('idle',show);setTimeout(show,4500);
 wakeRec();if(REC.st==='on'){startGPS();setFollow(1);toast('Grabación reanudada')}});
// iPhone can drop the 3D context in the background and leave the map black: start again, the track is saved
let lostT=0;const checkGL=()=>{clearTimeout(lostT);lostT=setTimeout(()=>{const g=map.getCanvas().getContext('webgl2')||map.getCanvas().getContext('webgl');if(document.hidden||!g||!g.isContextLost())return;
 const n=+sessionStorage.getItem('glr')||0;if(n>2)return;sessionStorage.setItem('glr',n+1);saveRec();location.reload()},2500)};
map.on('webglcontextlost',checkGL);
map.on('error',e=>{const m=e&&e.error&&e.error.message||'';if(!/no tile|fetch|Network|Load failed|offline/i.test(m))console.warn(m)});
const nIc=$('nIc');map.on('rotate',()=>{const b=map.getBearing();nIc.style.transform=`rotate(${-b}deg)`;$('north').classList.toggle('show',Math.abs(b)>2||hdMode);if(heading==null)updDest()});
$('north').onclick=()=>{if(hdMode)setFollow(1);cam({bearing:0},500)};

const el=(cls,html)=>{const d=document.createElement('div');d.className=cls;d.innerHTML=html;return d};
const add=(e,ll,anchor='center',o={})=>new maplibregl.Marker({element:e,anchor,...o}).setLngLat(ll).addTo(map);
// labels by importance: when two touch, the less important one hides
const LB=[];const lab=(e,ll,pr,anchor='center',minz=0)=>{add(e,ll,anchor);LB.push({e,ll,pr,b:anchor==='bottom',minz})};
lab(el('pin',`<div class="lbl">Zona de vivac<small>Guajara · ${fmt(Math.round(E[N-1]))} m</small></div><div class="dot" style="background:#ff453a"><svg viewBox="0 0 24 24"><path d="M4 20L12 5l8 15zM12 5v15"/></svg></div>`),coords[N-1],0,'bottom');
lab(el('pin',`<div class="lbl">Parador<small>${fmt(Math.round(E[0]))} m</small></div><div class="dot" style="background:#30d158"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg></div>`),coords[0],1,'bottom');
D.peaks.forEach(p=>lab(el('lbl',`${p[0]}<small>${fmt(p[3])} m</small>`),[p[2],p[1]],2));
for(let m=1000;m<TOT-150;m+=1000){const p=ptAt(m);lab(el('km',m/1000),[p.lon,p.lat],3)}
D.dirs.slice(1).forEach(d=>lab(el('turn',''),coords[d[0]],4,'center',15.3));
LB.sort((a,b)=>a.pr-b.pr);
function declutter(){const ok=[],z=map.getZoom();for(const l of LB){if(!l.w){l.w=l.e.offsetWidth;l.h=l.e.offsetHeight}if(z<l.minz){l.e.classList.add('hid');continue}
  const p=map.project(l.ll),x=p.x-l.w/2,y=p.y-(l.b?l.h:l.h/2),hit=ok.some(o=>x<o[2]+3&&x+l.w>o[0]-3&&y<o[3]+3&&y+l.h>o[1]-3);l.e.classList.toggle('hid',hit);if(!hit)ok.push([x,y,x+l.w,y+l.h])}}
let dqT=0;const dq=()=>{if(!dqT)dqT=setTimeout(()=>{dqT=0;declutter()},120)};map.on('move',dq);map.on('idle',dq);
const curM=add(el('cur',''),coords[0]);curM.getElement().style.display='none';

// ---------- layers ----------
function setLayer(l){layer=l;ls.set('layer2',l);const v=(id,on)=>map.setLayoutProperty(id,'visibility',on?'visible':'none');
 v('sat',l==='sat');v('topo',l==='topo');v('topoShade',l==='topo');v('c20',l!=='topo');v('c100',l!=='topo');
 map.setPaintProperty('c20','line-color',cc(l)[0]);map.setPaintProperty('c100','line-color',cc(l)[1]);
 document.querySelectorAll('#layers button[data-l]').forEach(b=>b.classList.toggle('on',b.dataset.l===l));applyNight();applyLight()}
let night=ls.get('night',false),night0=null;
function applyNight(){const h=document.documentElement,inv=night&&layer!=='sat';h.classList.toggle('night',night);h.classList.toggle('inv',inv);
 $('bNight').classList.toggle('on',night);const tc=document.querySelector('meta[name=theme-color]');if(tc)tc.content=night?'#170504':'#0e0d0c';
 try{if(!map.getLayer('route'))return}catch(_){return}
 const P=[['route','line-color'],['casing','line-color'],['casing','line-opacity'],['glow','line-color']];
 if(!night0)night0=P.map(([id,p])=>[id,p,map.getPaintProperty(id,p)]);
 if(night){const hi=inv?'#000':'#fff',lo=inv?'#fff':'#000';map.setPaintProperty('route','line-color',hi);map.setPaintProperty('casing','line-color',lo);map.setPaintProperty('casing','line-opacity',.85);map.setPaintProperty('glow','line-color',lo)}
 else night0.forEach(([id,p,v])=>map.setPaintProperty(id,p,v))}
$('bNight').onclick=()=>{night=!night;ls.set('night',night);applyNight();applyLight();toast(night?'Modo noche: rojo tenue para no perder la visión nocturna':'Modo noche desactivado')};
// light of the relief: real sun position now, or a chosen moment of today. The satellite photo has its own shadows, so there only the sky changes
let luz=ls.get('luz','ahora'),litK='';
const SKY={day:['#5d9be0','#f6e3cf','#efe2d3'],low:['#4a69a8','#ffbf88','#e6b796'],dusk:['#2b3760','#c98a78','#7d6a72'],dark:['#0b1020','#26304a','#1b2233']};
function applyLight(){try{if(!map.getLayer('hill'))return}catch(_){return}
 const S=sunNow(),noon=(+S.rise+ +S.set)/2,m=layer==='sat'||night?'ahora':luz,at=m==='manana'?+S.rise+75*6e4:m==='mediodia'?noon:m==='ocaso'?S.set-40*6e4:Date.now(),s=sunPos(at,DEST[0],DEST[1]);
 const k=s.alt>9?'day':s.alt>1?'low':s.alt>-7?'dusk':'dark',flat=night||k==='dark';
 const key=[k,flat,Math.round(s.az/2),Math.round(s.alt)].join();if(key!==litK){litK=key;
  // the light is never lower than 24°, so the shadows don't swallow the map
  const H=flat?[315,45,'rgba(38,40,58,.7)','rgba(225,230,255,.35)']:[s.az,24+Math.max(0,Math.min(40,s.alt*.9)),k==='day'?'rgba(58,36,40,.72)':'rgba(48,32,62,.76)',k==='day'?(s.alt<25?'rgba(255,226,180,.55)':'rgba(255,240,215,.45)'):'rgba(255,178,110,.58)'];
  ['direction','altitude'].forEach((p,i)=>map.setPaintProperty('hill','hillshade-illumination-'+p,H[i]));map.setPaintProperty('hill','hillshade-shadow-color',H[2]);map.setPaintProperty('hill','hillshade-highlight-color',H[3]);map.setPaintProperty('topoShade','hillshade-illumination-direction',H[0]);
  const c=SKY[k];map.setSky({'sky-color':c[0],'horizon-color':c[1],'fog-color':c[2],'sky-horizon-blend':0.5,'horizon-fog-blend':0.35,'fog-ground-blend':0.985,'atmosphere-blend':['interpolate',['linear'],['zoom'],10,0.8,14,0.2]});
  // tiles already draped on the terrain keep the old light unless they are redrawn
  try{map.terrain&&map.terrain.tileManager.freeRtt()}catch(_){}map.triggerRepaint()}
 $('light').style.display=layer==='sat'||night?'none':'';document.querySelectorAll('#light button').forEach(b=>b.classList.toggle('on',b.dataset.k===luz))}
document.querySelectorAll('#light button').forEach(b=>b.onclick=()=>{luz=b.dataset.k;ls.set('luz',luz);applyLight()});
setInterval(()=>{if(!document.hidden)applyLight()},5*60000);
document.querySelectorAll('#layers button[data-l]').forEach(b=>{b.classList.toggle('on',b.dataset.l===layer);b.onclick=()=>{setLayer(b.dataset.l);$('layers').classList.remove('show')}});
$('bLay').onclick=e=>{e.stopPropagation();$('layers').classList.toggle('show')};
map.on('movestart',e=>{if(e.originalEvent)$('layers').classList.remove('show')});

// ---------- profile ----------
const cv=$('prof'),cx=cv.getContext('2d');let PW=0,PH=0,sel=null,me=null;
const PADL=30,PADR=4,PADT=8,PADB=16;
const xm=m=>PADL+(m/TOT)*(PW-PADL-PADR),ye=e=>PADT+(1-(e-(emin-20))/(emax-emin+40))*(PH-PADT-PADB);
let drawQ=0;const draw=()=>{if(drawQ)return;drawQ=requestAnimationFrame(()=>{drawQ=0;drawNow()})};
const path=()=>{cx.beginPath();E.forEach((e,i)=>i?cx.lineTo(xm(dist[i]),ye(e)):cx.moveTo(xm(0),ye(e)))};
function drawNow(){const r=Math.min(devicePixelRatio||1,3);PW=cv.clientWidth;PH=cv.clientHeight;if(!PW)return;if(cv.width!==Math.round(PW*r)){cv.width=Math.round(PW*r);cv.height=Math.round(PH*r)}cx.setTransform(r,0,0,r,0,0);cx.clearRect(0,0,PW,PH);
 cx.font='500 10px -apple-system,system-ui,sans-serif';cx.fillStyle='rgba(255,255,255,.5)';cx.strokeStyle='rgba(255,255,255,.08)';cx.lineWidth=1;
 for(let e=Math.ceil(emin/100)*100;e<=emax+20;e+=100){const y=Math.round(ye(e))+.5;cx.beginPath();cx.moveTo(PADL,y);cx.lineTo(PW-PADR,y);cx.stroke();cx.fillText(fmt(e),0,y+3)}
 cx.textAlign='center';for(let m=0;m<=TOT;m+=1000)cx.fillText(m?m/1000+' km':'0',Math.min(Math.max(xm(m),PADL+4),PW-14),PH-3);cx.textAlign='left';
 const gr=cx.createLinearGradient(PADL,0,PW-PADR,0);for(let i=0;i<N;i+=2)gr.addColorStop(dist[i]/TOT,SC[sc(slope[i])]);
 cx.save();cx.beginPath();cx.moveTo(xm(0),PH-PADB);E.forEach((e,i)=>cx.lineTo(xm(dist[i]),ye(e)));cx.lineTo(xm(TOT),PH-PADB);cx.closePath();cx.clip();
 cx.fillStyle=gr;cx.globalAlpha=.3;cx.fillRect(0,0,PW,PH);cx.globalAlpha=1;const fade=cx.createLinearGradient(0,PADT,0,PH-PADB);fade.addColorStop(0,'rgba(20,19,18,0)');fade.addColorStop(1,'rgba(20,19,18,.55)');cx.fillStyle=fade;cx.fillRect(0,0,PW,PH);cx.restore();
 if(me){cx.save();cx.beginPath();back?cx.rect(xm(me.m),0,PW-xm(me.m),PH):cx.rect(PADL,0,xm(me.m)-PADL,PH);cx.clip();cx.strokeStyle='rgba(10,132,255,.45)';cx.lineWidth=8;cx.lineJoin='round';path();cx.stroke();cx.restore()}
 cx.strokeStyle=gr;cx.lineWidth=2.8;cx.lineJoin='round';path();cx.stroke();
 D.dirs.slice(1).forEach(d=>{cx.fillStyle='#fff';cx.beginPath();cx.arc(xm(dist[d[0]]),ye(E[d[0]]),2.6,0,7);cx.fill()});
 if(sel!=null){const p=ptAt(sel),x=Math.round(xm(sel))+.5;cx.strokeStyle='rgba(255,255,255,.7)';cx.lineWidth=1;cx.beginPath();cx.moveTo(x,PADT);cx.lineTo(x,PH-PADB);cx.stroke();cx.fillStyle='#fff';cx.strokeStyle='#ff6a2b';cx.lineWidth=3;cx.beginPath();cx.arc(xm(sel),ye(p.ele),5,0,7);cx.fill();cx.stroke()}
 if(me){cx.fillStyle='#0a84ff';cx.strokeStyle='#fff';cx.lineWidth=2.5;cx.beginPath();cx.arc(xm(me.m),ye(me.e),6,0,7);cx.fill();cx.stroke()}
}
const ro=new ResizeObserver(drawNow);ro.observe(cv);
function showAt(m){sel=Math.max(0,Math.min(TOT,m));const p=ptAt(sel);curM.setLngLat([p.lon,p.lat]);curM.getElement().style.display='';
 put($('rL'),`<b>km ${fmt((back?TOT-sel:sel)/1000,2)}</b> · ${fmt(Math.round(p.ele))} m`);put($('rR'),`<b style="color:${SC[sc(p.s)]}">${fmt(Math.round(back?-p.s:p.s))} %</b> · quedan ${back?'−'+fmt(downFrom(p.i)):'+'+fmt(upFrom(p.i-1))} m`);draw()}
const pm=e=>{const r=cv.getBoundingClientRect();return (e.clientX-r.left-PADL)/(r.width-PADL-PADR)*TOT};
let drag=false;
cv.addEventListener('pointerdown',e=>{drag=true;cv.setPointerCapture(e.pointerId);showAt(pm(e))});
cv.addEventListener('pointermove',e=>{if(drag)showAt(pm(e))});
cv.addEventListener('pointerup',()=>{drag=false;if(sel!=null){setFollow(0);const p=ptAt(sel);cam({center:[p.lon,p.lat]},600)}});
cv.addEventListener('pointercancel',()=>{drag=false});

const pop=new maplibregl.Popup({closeButton:false,offset:10});
map.on('click',e=>{$('layers').classList.remove('show');elevAt(e.lngLat.lat,e.lngLat.lng).then(h=>{if(h!=null)pop.setLngLat(e.lngLat).setHTML(fmt(Math.round(h))+' m').addTo(map)}).catch(()=>{})});

// ---------- view buttons ----------
let is3d=true,fly=null;
const toast=(t,ms=3500)=>{const d=$('toast');d.textContent=t;d.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>d.style.display='none',ms)};
$('b3d').onclick=()=>{is3d=!is3d;$('b3d').textContent=is3d?'2D':'3D';if(is3d){map.setTerrain({source:'dem',exaggeration:EX});cam({pitch:55},800)}else cam({pitch:0,done:()=>{if(!is3d){map.setTerrain(null);cam({},0)}}},800)};
$('bFit').onclick=()=>{stopFly();setFollow(0);const h=home();if(!is3d){h.pitch=0;h.bearing=0;h.zoom+=.3}cam(h,1500)};
function stopFly(){if(fly){cancelAnimationFrame(fly.raf);fly=null;$('bFly').classList.remove('on')}}
$('bFly').onclick=()=>{if(fly){stopFly();snap(1);return}if(!is3d)$('b3d').onclick();setFollow(0);$('layers').classList.remove('show');snap(0,false);$('bFly').classList.add('on');
 const s=ptAt(0);cam({center:[s.lon,s.lat],zoom:15.2,pitch:62,bearing:120,padding:{top:0,bottom:vis,left:0,right:0}},1500);
 const T0=performance.now()+1600,DUR=45000;fly={raf:0};
 const step=t=>{if(!fly)return;if(t<T0){fly.raf=requestAnimationFrame(step);return}const k=Math.min(1,(t-T0)/DUR),m=k*TOT,p=ptAt(m),a=ptAt(Math.min(TOT,m+250)),b=ptAt(Math.max(0,m-120));
  const br=Math.atan2((a.lon-b.lon)*kx,(a.lat-b.lat)*ky)/R;const e1=ground([p.lon,p.lat]);fly.e=fly.e==null?e1:fly.e+(e1-fly.e)*.08;fly.b=fly.b==null?br:fly.b+(((br-fly.b+540)%360)-180)*.06;map.jumpTo({center:[p.lon,p.lat],zoom:15.2,pitch:62,bearing:fly.b,elevation:fly.e});showAt(m);
  if(k<1)fly.raf=requestAnimationFrame(step);else{stopFly();snap(1)}};fly.raf=requestAnimationFrame(step)};
map.on('dragstart',()=>{if(follow){setFollow(0);toast('Seguimiento pausado: toca la flecha para volver')}});

// ---------- GPS + compass ----------
let watch=null,hdMode=false,meM=null,wl=null,last=ls.get('lastPos',null),heading=null,hx=0,hy=0,lastFix=null,compassOn=false;
const meEl=el('me','<div class="cone"></div><div class="d"></div>');
const inMap=f=>f.lon>B[0]&&f.lon<B[2]&&f.lat>B[1]&&f.lat<B[3];
function setFollow(f){if(f&&lastFix&&!inMap(lastFix)){toast(`Estás fuera de este mapa, a ${km(geo([lastFix.lat,lastFix.lon],[P[0][0],P[0][1]]).d)} del Parador`);f=0}
 follow=f;hdMode=f===2;$('gpsB').classList.toggle('on',f===1);$('gpsB').classList.toggle('hd',f===2);
 northVis();if(f&&lastFix)followCam(800,Math.max(map.getZoom(),15.4))}
const northVis=()=>$('north').classList.toggle('show',hdMode||Math.abs(map.getBearing())>2);
// keeps the user's own zoom, and waits while there are fingers on the map
function followCam(ms,zoom){if(!lastFix||touching||fly)return;const o={center:[lastFix.lon,lastFix.lat],padding:pad()};if(zoom)o.zoom=zoom;if(hdMode&&heading!=null)o.bearing=heading;cam(o,ms)}
function onOrient(e){let h=null;if(typeof e.webkitCompassHeading==='number')h=e.webkitCompassHeading;else if(e.absolute&&e.alpha!=null)h=360-e.alpha;if(h==null||isNaN(h)||h<0)return;
 const so=(screen.orientation&&screen.orientation.angle)||0;h=(h+so+360)%360;
 hx=hx*.8+Math.cos(h*R)*.2;hy=hy*.8+Math.sin(h*R)*.2;heading=(Math.atan2(hy,hx)/R+360)%360;compassQ()}
// at most 20 times a second and only when it really turned: the sensor fires all the time and that drains the battery
let cq=0,lastB=null,lastH=null;const turned=(a,b)=>a==null||Math.abs(((b-a+540)%360)-180)>1.5;
function compassQ(){if(cq)return;cq=setTimeout(()=>{cq=0;if(heading==null||document.hidden||!turned(lastH,heading))return;lastH=heading;
 if(meM){meM.setRotation(heading);meEl.classList.add('hd')}
 if(hdMode&&!fly&&!mv&&!touching&&turned(lastB,heading)){lastB=heading;map.jumpTo({bearing:heading,elevation:ground(map.getCenter())})}
 updDest();updOff()},50)}
const oriEv='ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation';
function stopCompass(){removeEventListener(oriEv,onOrient);compassOn=false;heading=lastH=lastB=null;hx=hy=0;meEl.classList.remove('hd')}
async function enableCompass(){if(compassOn)return true;try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted'){toast('Sin permiso para la brújula');return false}}
 addEventListener(oriEv,onOrient);compassOn=true;return true}catch(_){toast('Brújula no disponible en este navegador');return false}}
// nearest point of the trail. With a hint (where you were), a leg that runs alongside only wins if it is clearly closer
function nearest(lat,lon,hint){const x=(lon-P[0][1])*kx,y=(lat-P[0][0])*ky;let best={d:1e9,i:1,m:0,t:0},near=best;
 for(let i=1;i<N;i++){const ax=X[i-1],ay=Y[i-1],dx=X[i]-ax,dy=Y[i]-ay,L=dx*dx+dy*dy;let t=L?((x-ax)*dx+(y-ay)*dy)/L:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-ax-t*dx,y-ay-t*dy);
  if(d<best.d)best={d,i,m:dist[i-1]+t*(dist[i]-dist[i-1])};if(hint!=null&&d<near.d){const m=dist[i-1]+t*(dist[i]-dist[i-1]);if(Math.abs(m-hint)<150)near={d,i,m}}}
 return near.d<best.d+12?near:best}
let fixAt=0,lastSeen=0;
function onPos(pos){const c=pos.coords,la=c.latitude,lo=c.longitude,al=c.altitude,ac=c.accuracy||0,first=!lastFix,gap=Date.now()-fixAt;fixAt=Date.now();
 if(watch===null)return;
 if(!meM)meM=add(meEl,[lo,la],'center',{rotationAlignment:'map',pitchAlignment:'map'});else meM.setLngLat([lo,la]);
 meEl.classList.remove('old');$('nogps').style.display='none';
 const n=nearest(la,lo,gap<120000&&lastFix?lastFix.m:null),p=ptAt(n.m);me={m:n.m,e:p.ele};draw();
 const dem=map.queryTerrainElevation?map.queryTerrainElevation([lo,la]):null,ele=al!=null?al:(dem!=null?dem/EX:p.ele),was=lastFix;
 lastFix={lat:la,lon:lo,ele,ac,t:pos.timestamp||Date.now(),m:n.m,i:n.i,off:n.d};last=lastFix;if(fixAt-lastSeen>10000){lastSeen=fixAt;ls.set('lastPos',last)}
 recPoint(la,lo,ele,ac,lastFix.t);checkOff(gap>30000);renderStats();updDest();updOff();updETA();if(tab==='sos')renderSOS();
 // move the map only if you moved: a still phone doesn't need to redraw the 3D view every second
 if(follow){if(first&&!inMap(lastFix))setFollow(0);else if(first)followCam(800,Math.max(map.getZoom(),15.4));else if(!was||geo([was.lat,was.lon],[la,lo]).d>2||farFromCentre())followCam(600)}}
const farFromCentre=()=>{const c=map.getCenter();return geo([c.lat,c.lng],[lastFix.lat,lastFix.lon]).d>6};
function onErr(e){if(e.code===1){const rec=REC.st==='on';stopGPS();if(rec)pauseRec();toast('Sin permiso de ubicación. Actívalo en Ajustes › Privacidad › Localización › Safari',7000)}}
const GEO={enableHighAccuracy:true,maximumAge:3000,timeout:30000};
function startGPS(){if(watch!==null||!('geolocation' in navigator))return;fixAt=Date.now();watch=navigator.geolocation.watchPosition(onPos,onErr,GEO);lockScreen()}
function restartGPS(){if(watch===null)return;navigator.geolocation.clearWatch(watch);watch=navigator.geolocation.watchPosition(onPos,onErr,GEO)}
// iPhone sometimes stops sending positions without any error: ask again, and say it if there is still no signal
let gpsTick=0;setInterval(()=>{if(watch===null||document.hidden)return;const s=(Date.now()-fixAt)/1000;if(s<20){gpsTick=0;return}
 if(gpsTick++%6===0)restartGPS();if(s<40)return;const e=$('nogps');e.style.display='block';put(e,lastFix?`Sin señal GPS desde hace ${s<90?Math.round(s/10)*10+' s':Math.round(s/60)+' min'}`:'Buscando señal GPS: mejor a cielo abierto');meEl.classList.add('old')},5000);
function stopGPS(){if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;setFollow(0);stopCompass();$('nogps').style.display='none';$('dest').style.display='none';if(meM){meM.remove();meM=null}if(lastFix)ls.set('lastPos',last);me=null;lastFix=null;OFF.on=false;OFF.n=0;updOff();renderStats();draw();updETA();unlockScreen()}

// ---------- off the trail ----------
let AV=ls.get('aviso',true);const OFF={on:false,n:0,mute:false,beepAt:0,back:null},seenOn=()=>Date.now()-ls.get('enRuta',0)<18*3600e3;let seenT=0;
// it only warns once you have been on the trail, and not around the Parador or the bivouac, where you walk about
function checkOff(resumed){const f=lastFix,x=f.off,near=Math.min(geo([f.lat,f.lon],DEST).d,geo([f.lat,f.lon],[P[0][0],P[0][1]]).d)<150;
 if(x<Math.max(30,Math.min(60,f.ac))){if(Date.now()-seenT>60000){seenT=Date.now();ls.set('enRuta',seenT)}if(OFF.on){toast('De nuevo en el sendero');if(!OFF.mute)beep(true)}OFF.on=OFF.mute=false;OFF.n=0;return}
 if(!AV||near||x>3000||!seenOn()){OFF.on=OFF.mute=false;OFF.n=0;return}
 if(!OFF.on){if(f.ac<=60&&x>Math.max(50,f.ac*1.5))OFF.n++;else OFF.n=0;if(OFF.n>=3||(resumed&&OFF.n&&f.ac<=25)){OFF.on=true;OFF.mute=false;OFF.beepAt=0;$('layers').classList.remove('show')}}
 if(OFF.on&&!OFF.mute&&Date.now()-OFF.beepAt>30000){OFF.beepAt=Date.now();beep()}}
const DIRL=['norte','noreste','este','sureste','sur','suroeste','oeste','noroeste'];let bkK='',offA=0;
const spin=(from,to)=>from+(((to-from)%360+540)%360)-180; // shortest way round, so the arrow doesn't do a full turn at north
function updOff(){const f=lastFix,full=OFF.on&&!OFF.mute;$('alert').style.display=full?'block':'none';document.body.classList.toggle('alerting',full);
 const chip=$('warn'),s=map.getSource&&map.getSource('back');let g=null,p=null;
 if(f&&f.off>50&&f.off<3000){p=ptAt(f.m);g=geo([f.lat,f.lon],[p.lat,p.lon])}
 const line=OFF.on&&g?[[f.lon,f.lat],[p.lon,p.lat]]:null,k=JSON.stringify(line);if(s&&k!==bkK){bkK=k;s.setData({type:'FeatureCollection',features:line?[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:line}}]:[]})}
 if(!g||full){chip.style.display='none'}else{chip.style.display='block';chip.classList.toggle('soft',!OFF.on);put(chip,`Sendero a ${km(Math.round(g.d/10)*10)} · ${card(g.br)}`)}
 if(full&&g){put($('alT'),`Está a ${km(Math.round(g.d/10)*10)} hacia el ${DIRL[Math.round(g.br/45)%8]}. Mira bien el terreno antes de ir en línea recta.`);offA=spin(offA,g.br-(heading!=null?heading:map.getBearing()));$('alA').style.transform=`rotate(${offA}deg)`}}
$('alM').onclick=()=>{OFF.mute=true;updOff()};
$('alV').onclick=()=>{const f=lastFix;if(!f)return;const p=ptAt(f.m),b=geo([f.lat,f.lon],[p.lat,p.lon]);setFollow(0);cam({center:[(f.lon+p.lon)/2,(f.lat+p.lat)/2],zoom:Math.max(12,Math.min(17,16.6-Math.log2(Math.max(60,b.d)/110))),pitch:is3d?40:0,padding:{top:290,bottom:Math.min(vis,innerHeight*.5),left:10,right:60}},900)};
let au=null;function wakeAudio(){try{au=au||new (window.AudioContext||window.webkitAudioContext)();if(au.state!=='running')au.resume()}catch(_){}}
document.addEventListener('touchend',()=>{if(watch!==null&&AV&&(!au||au.state!=='running'))wakeAudio()},{passive:true});
async function beep(soft){try{const se=navigator.audioSession;if(se)se.type='playback';wakeAudio();if(!au)return false;await Promise.race([au.resume(),new Promise(r=>setTimeout(r,500))]);if(au.state!=='running')return false;
 const n=soft?[[660,0,.12],[880,.14,.2]]:[[880,0,.18],[660,.24,.18],[880,.48,.18],[660,.72,.3]];n.forEach(([hz,t,d])=>{const o=au.createOscillator(),g=au.createGain(),T=au.currentTime+t;o.type=soft?'sine':'square';o.frequency.value=hz;g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(soft?.25:.3,T+.02);g.gain.setValueAtTime(soft?.25:.3,T+d-.03);g.gain.linearRampToValueAtTime(0,T+d);o.connect(g).connect(au.destination);o.start(T);o.stop(T+d)});
 if(!soft&&navigator.vibrate)navigator.vibrate([300,120,300]);if(se)setTimeout(()=>{se.type='auto'},1500);return true}catch(_){return false}}
function renderAviso(){put($('avCard'),`<h3><span>Aviso al salirte del sendero</span></h3><p>Suena y te guía de vuelta si te alejas más de 50 m.</p><p class="lim">${IC.warn}<span>Solo avisa con la app abierta y la pantalla encendida. Con el iPhone bloqueado o en otra app no puede avisar.</span></p><div class="row2"><button class="btn" id="avT">${AV?'Desactivar':'Activar'}</button><button class="btn" id="avS">Probar sonido</button></div>`);$('avCard').classList.toggle('dis',!AV);
 $('avT').onclick=()=>{AV=!AV;ls.set('aviso',AV);if(!AV){OFF.on=false;OFF.n=0;updOff()}renderAviso();toast(AV?'Aviso activado':'Aviso desactivado')};$('avS').onclick=async()=>{if(!(await beep()))toast('El móvil no ha dejado sonar el aviso. Prueba otra vez')}}
renderAviso();
function setDir(b){if(b===back)return;back=b;ls.set('dir',b?'vuelta':'ida');if(lastFix&&REC.st!=='off'){REC.m0=lastFix.m;REC.mv0=recStats().mov;saveRec()}
 dirUI();renderSteps();renderStats();updDest();updETA();if(sel!=null)showAt(sel);draw()}
const dirUI=()=>document.querySelectorAll('.dirSw button').forEach(x=>{const on=(x.dataset.d==='vuelta')===back;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});dirUI();
let nsv=null;const needAwake=()=>REC.st==='on'||watch!==null;
async function lockScreen(){if(document.visibilityState!=='visible')return;
 try{if(wl&&!wl.released)return;wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{if(needAwake()&&document.visibilityState==='visible')setTimeout(lockScreen,400)});if(nsv)nsv.pause();return}catch(_){}
 // fallback for iPhones where the wake lock isn't available: a silent, invisible looping video keeps the screen on
 try{if(!nsv){nsv=document.createElement('video');nsv.setAttribute('playsinline','');nsv.setAttribute('muted','');nsv.muted=true;nsv.loop=true;nsv.setAttribute('aria-hidden','true');
  nsv.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01;pointer-events:none';nsv.src='data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAMzbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAD6AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAl10cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAD6AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAA+gAAAAAAABAAAAAAHVbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAABAAAABAABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABgG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAUBzdGJsAAAAuHN0c2QAAAAAAAAAAQAAAKhhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2MC4zMS4xMDIgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALmF2Y0MBQsAK/+EAFmdCwArZHsBEAAADAAQAAAMACDxImSABAAVoy4PEyAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAAAVSAAAFUgAAABhzdHRzAAAAAAAAAAEAAAAEAABAAAAAABRzdHNzAAAAAAAAAAEAAAABAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAAEAAAAAQAAACRzdHN6AAAAAAAAAAAAAAAEAAACiQAAAAsAAAALAAAACgAAABRzdGNvAAAAAAAAAAEAAANjAAAAYnVkdGEAAABabWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAtaWxzdAAAACWpdG9vAAAAHWRhdGEAAAABAAAAAExhdmY2MC4xNi4xMDAAAAAIZnJlZQAAArFtZGF0AAACcgYF//9u3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE2NCByMzEwOCAzMWUxOWY5IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAyMyAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTAgcmVmPTMgZGVibG9jaz0xOi0zOi0zIGFuYWx5c2U9MHgxOjB4MTExIG1lPWhleCBzdWJtZT03IHBzeT0xIHBzeV9yZD0yLjAwOjAuNzAgbWl4ZWRfcmVmPTEgbWVfcmFuZ2U9MTYgY2hyb21hX21lPTEgdHJlbGxpcz0xIDh4OGRjdD0wIGNxbT0wIGRlYWR6b25lPTIxLDExIGZhc3RfcHNraXA9MSBjaHJvbWFfcXBfb2Zmc2V0PS00IHRocmVhZHM9MSBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9MCBibHVyYXlfY29tcGF0PTAgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD0yNTAga2V5aW50X21pbj0xIHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9NDAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4yMACAAAAAD2WIhAXzn///D0UAAVefgAAAAAdBmjgL5zqAAAAAB0GaVAL5zqAAAAAGQZpgF851';document.body.appendChild(nsv)}await nsv.play()}catch(_){}}
function unlockScreen(){try{wl&&wl.release()}catch(_){}wl=null;if(nsv)nsv.pause()}
let compassWas=false;
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveRec();if(lastFix)ls.set('lastPos',last);compassWas=compassOn;if(compassOn)removeEventListener(oriEv,onOrient);return}
 if(compassWas&&compassOn)addEventListener(oriEv,onOrient);checkGL();wakeRec();applyLight();
 if(needAwake())lockScreen();
 if(REC.st==='on'&&watch===null)startGPS();else restartGPS();
 if(watch!==null)navigator.geolocation.getCurrentPosition(onPos,()=>{},{enableHighAccuracy:true,maximumAge:0,timeout:20000});renderRec();setPill()});
addEventListener('pagehide',()=>saveRec());
$('gpsB').onclick=async()=>{stopFly();if(!('geolocation' in navigator)){toast('Este navegador no da acceso al GPS');return}
 wakeAudio();if(watch===null){startGPS();setFollow(1);toast('Buscando tu posición… (el GPS funciona sin datos)');return}
 if(follow===0){setFollow(1);return}
 if(follow===1){if(!(await enableCompass()))return;setFollow(2);toast('Brújula: el mapa gira hacia donde miras');return}
 if(REC.st!=='off'){stopCompass();setFollow(1);cam({center:[lastFix?lastFix.lon:map.getCenter().lng,lastFix?lastFix.lat:map.getCenter().lat],bearing:0,padding:pad()},500);toast('Brújula desactivada. El GPS sigue grabando');return}
 stopGPS();toast('GPS desactivado')};
let destA=0;
function updDest(){const d=$('dest');if(!lastFix){d.style.display='none';return}const g=geo([lastFix.lat,lastFix.lon],goal());if(g.d<40){d.style.display='none';return}
 d.style.display='flex';destA=spin(destA,g.br-(heading!=null?heading:map.getBearing()));d.querySelector('.arr').style.transform=`rotate(${destA}deg)`;
 put($('destT'),`${goalName()} a ${g.d<1000?km(g.d):fmt(g.d/1000,1)+' km'} en línea recta`)}

// ---------- track recording ----------
// the whole track is written every few seconds, not on every point, and always when the app goes to the background
let savT=0,savBad=false;const saveRec=()=>{clearTimeout(savT);savT=0;const ok=ls.set('rec',REC);if(!ok&&!savBad&&REC.pts.length){savBad=true;toast('El móvil no deja guardar el recorrido: expórtalo en GPX antes de cerrar',9000)}if(ok)savBad=false};
const saveSoon=()=>{if(!savT)savT=setTimeout(saveRec,4000)};
const lastT=()=>REC.pts.length?REC.pts[REC.pts.length-1][3]:REC.t0;
function pauseRec(at){if(REC.st!=='on')return;REC.st='pause';REC.pz=at||Date.now();saveRec();renderRec();setPill()}
function resumeRec(){REC.pt=(REC.pt||0)+Math.max(0,Date.now()-(REC.pz||lastT()));REC.pz=0;REC.brk=REC.pts.length>0;REC.st='on';saveRec();startGPS();renderRec();setPill()}
// a recording left on for hours (asleep at the bivouac, or already at home) waits for you to decide
function wakeRec(){if(REC.st==='on'&&REC.pts.length&&Date.now()-lastT()>3*3600e3){pauseRec(lastT());toast('Grabación en pausa: llevaba horas sin señal. Toca Seguir para continuar',7000)}}
let recQ=0;
// a gap = no point for a while (screen locked, other app, no signal) and you moved: fill it along the planned trail
function fillGap(L,la,lo,t,d){const a=nearest(L[0],L[1]),b=nearest(la,lo),lim=70,mins=Math.round((t-L[3])/60000);
 if(a.d<lim&&b.d<lim&&Math.abs(b.m-a.m)<d*2.5+150){const lo_=Math.min(a.m,b.m),hi=Math.max(a.m,b.m),ms=[a.m];
  if(b.m>=a.m){for(let j=0;j<N;j++)if(dist[j]>lo_&&dist[j]<hi)ms.push(dist[j])}else{for(let j=N-1;j>=0;j--)if(dist[j]>lo_&&dist[j]<hi)ms.push(dist[j])}
  ms.push(b.m);const q=ms.map(ptAt),path=[[L[0],L[1]],...q.map(p=>[p.lat,p.lon]),[la,lo]],cum=[0];
  for(let i=1;i<path.length;i++)cum.push(cum[i-1]+geo(path[i-1],path[i]).d);const tot=cum[cum.length-1]||1;let prev=[L[0],L[1]];
  q.forEach((p,i)=>{if(geo(prev,[p.lat,p.lon]).d<4)return;prev=[p.lat,p.lon];REC.pts.push([+p.lat.toFixed(6),+p.lon.toFixed(6),Math.round(p.ele*10)/10,Math.round(L[3]+(t-L[3])*cum[i+1]/tot),1])});
  toast(`${mins>=1?`Sin GPS ${mins} min`:'Sin GPS un momento'}: tramo rellenado por el sendero`);return 3}
 toast(`${mins>=1?`Sin GPS ${mins} min`:'Sin GPS un momento'} fuera del sendero: unido en línea recta`);return 2}
function recPoint(la,lo,ele,ac,t){if(REC.st!=='on'||ac>40)return;const L=REC.pts[REC.pts.length-1];let s=0;
 if(L&&REC.brk){s=4;REC.brk=false}
 else if(L){const d=geo([L[0],L[1]],[la,lo]).d,dt=t-L[3];if(d<Math.max(6,Math.min(15,ac*.6)))return;if(d>1500&&dt<60000)return;
  if(dt>45000&&d>1000&&(d>5000||d/dt*1000>3.5)){pauseRec(L[3]);toast('Grabación en pausa: te has movido más rápido que a pie. Toca Seguir para continuar',7000);return}
  if(dt>45000&&d>50)s=fillGap(L,la,lo,t,d)}
 if(REC.m0==null)REC.m0=nearest(la,lo).m;
 const pt=[+la.toFixed(6),+lo.toFixed(6),Math.round(ele*10)/10,t];if(s)pt.push(s);REC.pts.push(pt);saveSoon();
 if(!recQ)recQ=setTimeout(()=>{recQ=0;const s=map.getSource("mine");if(s)s.setData(mine())},1000);renderRec();setPill()}
// running totals: only the new points are added each time. Climb counts from 5 m up, so GPS noise doesn't add metres
let RS=null;
function recStats(){const p=REC.pts;if(!RS||RS.p!==p||RS.n>p.length)RS={p,n:0,d:0,up:0,mov:0,a:null};
 for(let i=RS.n;i<p.length;i++){const q=p[i],o=p[i-1];if(!o||q[4]===4||(q[4]===1)!==(o[4]===1))RS.a=q[2];if(o&&q[4]!==4){const g=geo([o[0],o[1]],[q[0],q[1]]).d,dt=(q[3]-o[3])/1000;RS.d+=g;if(dt>0&&dt<180&&g/dt>.25)RS.mov+=dt}
  if(q[2]-RS.a>=5){RS.up+=q[2]-RS.a;RS.a=q[2]}else if(RS.a-q[2]>=5)RS.a=q[2]}RS.n=p.length;
 const el=REC.t0?Math.max(0,((REC.st==='on'?Date.now():lastT())-REC.t0-(REC.pt||0))/1000):0;return{d:RS.d,up:RS.up,mov:RS.mov,el}}
let recK='';
function renderRec(){const c=$('recCard'),est=REC.pts.some(p=>p[4]===1||p[4]===2),K=[REC.st,!!REC.pts.length,est].join();
 if(K!==recK){recK=K;c.classList.toggle('on',REC.st==='on');
 const head=`<h3><span>Mi recorrido</span><em>${REC.st==='on'?'<span class="recDot"></span> Grabando':REC.st==='pause'?'En pausa':REC.pts.length?'Terminado':''}</em></h3>`;
 if(REC.st==='off'&&!REC.pts.length)c.innerHTML=head+`<p style="color:var(--mute);font-size:14px;margin:0 0 10px">Graba tu recorrido real con el GPS y expórtalo en GPX. La pantalla se queda encendida mientras grabas. Si se bloquea o cambias de app, al volver sigue grabando y el hueco se rellena por el sendero.</p><button class="btn red" id="rStart">${IC.rec} Empezar a grabar</button>`;
 else c.innerHTML=head+`<div class="big"><div><b id="rsT"></b><span>Tiempo</span></div><div><b id="rsD"></b><span>Distancia</span></div><div><b id="rsU"></b><span>Subido</span></div><div><b id="rsP"></b><span>min/km</span></div></div>${REC.st==='on'?`<div class="recNote"><span>Pantalla encendida. El recorrido se guarda solo en el móvil</span></div>`:''}${est?`<div class="recNote"><i class="estDot"></i><span>Tramo estimado: sin señal</span></div>`:''}
 <div class="row2">${REC.st==='on'?`<button class="btn" id="rPause">${IC.pause} Pausa</button>`:REC.st==='pause'?`<button class="btn red" id="rResume">${IC.rec} Seguir</button>`:`<button class="btn" id="rNew">${IC.trash} Borrar</button>`}${REC.st==='off'?`<button class="btn acc" id="rGpx">${IC.share} Exportar GPX</button>`:`<button class="btn" id="rStop">${IC.stop} Terminar</button>`}</div>
 ${REC.st==='off'?`<button class="btn lnk" id="rResume">${IC.rec} Seguir grabando en este recorrido</button>`:REC.pts.length?`<button class="btn lnk" id="rGpx">${IC.share} Exportar GPX ahora</button>`:''}`;
 const on=(id,f)=>{const b=$(id);if(b)b.onclick=f};
 on('rStart',()=>{REC={st:'on',pts:[],t0:Date.now(),m0:lastFix?lastFix.m:null};saveRec();wakeAudio();startGPS();if(!follow)setFollow(1);renderRec();setPill();toast('Grabando tu recorrido')});
 on('rPause',()=>pauseRec());
 on('rResume',()=>{wakeAudio();resumeRec()});
 on('rStop',()=>{if(REC.st==='on')REC.pz=Date.now();REC.st='off';saveRec();renderRec();setPill();toast('Recorrido guardado en el móvil')});
 on('rNew',()=>{if(c.dataset.confirm!=='1'){c.dataset.confirm='1';toast('Toca otra vez Borrar para eliminar el recorrido');setTimeout(()=>c.dataset.confirm='',3500);return}REC={st:'off',pts:[],t0:0,m0:null};saveRec();const s=map.getSource('mine');if(s)s.setData(mine());renderRec()});
 on('rGpx',exportGPX)}
 if($('rsT')){const s=recStats();put($('rsT'),dur(s.el));put($('rsD'),km(s.d));put($('rsU'),`+${fmt(Math.round(s.up))} m`);put($('rsP'),s.d>200&&s.mov>0?fmt(s.mov/60/(s.d/1000),0)+'′':'–')}}
setInterval(()=>{if(REC.st==='on'){renderRec();setPill()}},30000);
async function exportGPX(){if(!REC.pts.length){toast('Aún no hay puntos grabados');return}
 const d=new Date(REC.t0),name=`Vivac Guajara ${d.toLocaleDateString('es-ES')}`;
 const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Vivac Guajara" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${esc(name)}</name><time>${d.toISOString()}</time></metadata>\n<trk><name>${esc(name)}</name><type>hiking</type><trkseg>\n`+REC.pts.map((p,i)=>`${i&&p[4]===4?'</trkseg><trkseg>\n':''}<trkpt lat="${p[0]}" lon="${p[1]}"><ele>${p[2]}</ele><time>${new Date(p[3]).toISOString()}</time>${p[4]===1?'<desc>Estimado: sin señal GPS, siguiendo el sendero</desc>':''}</trkpt>`).join('\n')+`\n</trkseg></trk>\n</gpx>\n`;
 const fn=`vivac-guajara-${d.toISOString().slice(0,10)}.gpx`;
 for(const type of ['application/gpx+xml','text/xml']){const f=new File([xml],fn,{type});if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:name});return}catch(e){if(e.name==='AbortError')return}}}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xml],{type:'application/gpx+xml'}));a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}

// ---------- ETA + daylight ----------
// your pace against the planned one, once there is enough of the recording to tell
function pace(){if(!lastFix||REC.st==='off'||REC.m0==null)return 1;const s=recStats(),mov=s.mov-(REC.mv0||0),pl=back?pbTime(REC.m0)-pbTime(lastFix.m):ptTime(lastFix.m)-ptTime(REC.m0);return pl>600&&mov>300?Math.max(.5,Math.min(3,mov/pl)):1}
function updETA(){const now=new Date(),S=sunNow(),to=back?' al Parador':'';let rem,lead;const on=lastFix&&lastFix.off<300;
 if(on){const q=pace();
  if(left(lastFix.m)<60){setEta('',back?'<b>Has llegado al Parador.</b>':`<b>Estás en la zona de vivac.</b> ${now<S.set&&now>S.rise?`Puesta de sol a las ${hm(S.set)}`:`Amanece a las ${hm(now<S.rise?S.rise:S.riseTom)}`}`);return}
  rem=timeLeft(lastFix.m)*q;lead=`Llegas${to} ~<b>${hm(new Date(+now+rem*1000))}</b>${q!==1?' a tu ritmo':''}`}
 else{rem=back?PB[N-1]:D.komoot.dur;lead=`Si sales ahora, llegas${to} ~<b>${hm(new Date(+now+rem*1000))}</b>`}
 const spare=(S.set-(+now+rem*1000))/60000;
 if(now>S.set||now<S.rise){setEta('bad',`De noche: lleva la frontal · ${on?lead.replace('Llegas','llegas'):`amanece a las <b>${hm(now<S.rise?S.rise:S.riseTom)}</b>`}`);return}
 if(spare<0)setEta('bad',`${lead} · <b>${dur(-spare*60)}</b> después de la puesta (${hm(S.set)})`);
 else if(spare<45)setEta('am',`${lead} · solo <b>${dur(spare*60)}</b> de luz de margen`);
 else setEta('',`${lead} · <b>${dur(spare*60)}</b> de luz de margen`)}
function setEta(c,h){$('eta').className=c;put($('etaT'),h)}
renderStats();updETA();setInterval(updETA,60000);

// ---------- weather (Open-Meteo multi-model, cached) ----------
const MODELS=['ecmwf_ifs','icon_seamless','ukmo_seamless','meteofrance_seamless'],MN={ecmwf_ifs:'ECMWF',icon_seamless:'ICON (Alemania)',ukmo_seamless:'UKMO (Reino Unido)',meteofrance_seamless:'Météo-France'};
const WX_URL='https://api.open-meteo.com/v1/forecast?latitude=28.2166&longitude=-16.6118&elevation=2700&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,freezing_level_height,is_day&models='+MODELS.join(',')+'&timezone=Atlantic%2FCanary&forecast_days=5&wind_speed_unit=kmh';
const AEMET='https://www.aemet.es/documentos/es/eltiempo/prediccion/montana/boletin_montana/BM_Teide.pdf';
let WX=ls.get('wx3',null);
// weather: automatic when there is connection (every 30 min at most), or on demand with the button; 3 tries with timeout for weak coverage
let wxBusy=false;
async function getWx(){for(let k=0;k<3;k++){const ac=new AbortController(),to=setTimeout(()=>ac.abort(),12000+k*6000);
 try{const r=await fetch(WX_URL,{cache:'no-store',signal:ac.signal});if(r.ok){const j=await r.json();clearTimeout(to);if(j.hourly)return j}}catch(_){}clearTimeout(to);
 if(k<2)await new Promise(r=>setTimeout(r,2500*(k+1)))}return null}
async function loadWx(force){if(wxBusy)return;const hasRH=WX&&WX.j&&WX.j.hourly&&Object.keys(WX.j.hourly).some(k=>k.startsWith('relative_humidity_2m'));
 if(!force&&(!navigator.onLine||(WX&&hasRH&&Date.now()-WX.at<30*60000)))return;
 wxBusy=true;wxBtn();const j=await getWx();wxBusy=false;
 if(j){WX={at:Date.now(),j};ls.set('wx3',WX);setPill();if(force)toast('Previsión actualizada')}else if(force)toast('Sin cobertura suficiente. Prueba otra vez cuando tengas algo de señal');
 if(tab==='tiempo')renderWx();else wxBtn()}
function wxBtn(){const b=$('wxUp');if(!b)return;b.disabled=wxBusy;b.classList.toggle('spin',wxBusy);b.querySelector('span').textContent=wxBusy?'Actualizando…':'Actualizar previsión'}
const wxWhen=at=>{const d=new Date(at),day=x=>new Date(x).toLocaleDateString('es-ES',{timeZone:'Atlantic/Canary'}),now=Date.now();
 return (day(at)===day(now)?'hoy':day(at)===day(now-864e5)?'ayer':d.toLocaleDateString('es-ES',{day:'numeric',month:'short',timeZone:'Atlantic/Canary'}))+' a las '+hm(d)};
const upBtn=()=>`<button class="btn wxUp" id="wxUp">${IC.refresh}<span>Actualizar previsión</span></button>`;
// times come as Canary local time (UTC+0 in winter, +1 in summer)
const tOf=s=>{const d=new Date(s+':00Z');const off=new Date(s+':00Z').toLocaleString('en-GB',{timeZone:'Atlantic/Canary',hour:'2-digit',hour12:false});const diff=((+off-d.getUTCHours())+24)%24;return +d-diff*3600e3};
const DROP='<svg viewBox="0 0 24 24"><path d="M12 3.5c3 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.5-6 5.5-10z" fill="currentColor" stroke="none"/></svg>';
const gv=(h,v,m,i)=>{const a=h[v+'_'+m]||h[v];return a?a[i]:null};
const pick=(h,v,i)=>{for(const m of MODELS){const x=gv(h,v,m,i);if(x!=null)return x}return null};
const WI=(c,day)=>{const s='<circle cx="32" cy="32" r="11" fill="#ffd60a"/><g stroke="#ffd60a" stroke-width="3.5" stroke-linecap="round">'+[0,45,90,135,180,225,270,315].map(a=>`<path d="M${(32+Math.cos(a*R)*17).toFixed(1)} ${(32+Math.sin(a*R)*17).toFixed(1)}L${(32+Math.cos(a*R)*22).toFixed(1)} ${(32+Math.sin(a*R)*22).toFixed(1)}"/>`).join('')+'</g>',
 mo='<path d="M38 14a17 17 0 1 0 12 28A14 14 0 0 1 38 14z" fill="#e5e1ff"/>',
 cl=(f,y=0)=>`<path transform="translate(0 ${y})" d="M20 50h26a10 10 0 0 0 0-20 14 14 0 0 0-27-2A11 11 0 0 0 20 50z" fill="${f}"/>`,
 small=svg=>`<g transform="translate(-6 -8) scale(.85)">${svg}</g>`,
 rain='<g stroke="#64d2ff" stroke-width="3" stroke-linecap="round"><path d="M24 54l-3 6M34 54l-3 6M44 54l-3 6"/></g>',
 snow='<g fill="#fff"><circle cx="23" cy="57" r="2.4"/><circle cx="33" cy="59" r="2.4"/><circle cx="43" cy="57" r="2.4"/></g>',
 bolt='<path d="M34 48l-6 10h6l-3 8 10-12h-6l3-6z" fill="#ffd60a"/>',fog='<g stroke="#c7c7cc" stroke-width="3.5" stroke-linecap="round"><path d="M14 30h36M18 40h32M14 50h30"/></g>';
 const sky=day?s:mo;let g;c=c==null?0:c;
 if(c===0)g=sky;else if(c<=2)g=small(sky)+cl('#f2f2f7',4);else if(c===3)g=cl('#d1d1d6');else if(c<=48)g=fog;
 else if(c<=67||(c>=80&&c<=82))g=cl('#aeaeb2',-4)+rain;else if(c<=77||c===85||c===86)g=cl('#d1d1d6',-4)+snow;else g=cl('#8e8e93',-6)+bolt;
 return `<svg viewBox="0 0 64 64">${g}</svg>`};
const WTXT=c=>c==null?'':c===0?'Despejado':c<=2?'Poco nuboso':c===3?'Cubierto':c<=48?'Niebla':c<=57?'Llovizna':c<=67?'Lluvia':c<=77?'Nieve':c<=82?'Chubascos':c<=86?'Chubascos de nieve':'Tormenta';
const arr=d=>`<svg viewBox="0 0 24 24" style="transform:rotate(${d+180}deg)"><path d="M12 20V4M6 10l6-6 6 6"/></svg>`;
function renderWx(){renderWx0();const b=$('wxUp');if(b)b.onclick=()=>loadWx(true);wxBtn()}
function renderWx0(){const el=$('p-tiempo');const aem=`<a class="btn" href="${AEMET}" target="_blank" rel="noopener" style="margin-top:10px">${IC.doc} Boletín de montaña AEMET · Teide</a>`;
 if(!WX){el.innerHTML=`<div class="card"><h3>Tiempo en Guajara · 2.700 m</h3><p>${navigator.onLine?'Descargando la previsión…':'Aún no hay previsión guardada. Abre la app una vez con conexión antes de salir.'}</p>${upBtn()}${aem}</div>`;return}
 const h=WX.j.hourly,now=Date.now(),T=h.time.map(tOf);const i0=T.findIndex((t,i)=>t>now-1800e3&&pick(h,'temperature_2m',i)!=null);
 if(i0<0){el.innerHTML=`<div class="card"><h3>Tiempo en Guajara · 2.700 m</h3><p>La previsión guardada es de ${wxWhen(WX.at)} y ya no vale. Actualízala cuando tengas cobertura.</p>${upBtn()}${aem}</div>`;return}
 const ago=(now-WX.at)/60000,agoT=ago<60?`hace ${Math.max(1,Math.round(ago))} min`:ago<1440?`hace ${Math.round(ago/60)} h`:`hace ${Math.round(ago/1440)} días`;
 const isDay=i=>{const v=pick(h,'is_day',i);return v==null?1:v};
 const win=[];for(let i=i0;i<Math.min(T.length,i0+30);i++)win.push(i);
 const n0=win.findIndex(i=>!isDay(i)),n1=n0<0?-1:win.findIndex((i,k)=>k>n0&&isDay(i)),nightI=n0<0?win:win.slice(n0,n1<0?undefined:n1); // only the coming night
 const per=MODELS.map(m=>{const t=nightI.map(i=>gv(h,'temperature_2m',m,i)).filter(x=>x!=null),g=win.slice(0,24).map(i=>gv(h,'wind_gusts_10m',m,i)).filter(x=>x!=null),p=win.slice(0,24).map(i=>gv(h,'precipitation',m,i)).filter(x=>x!=null);
  return{m,tmin:t.length?Math.min(...t):null,g:g.length?Math.max(...g):null,p:p.length?p.reduce((a,b)=>a+b,0):null}}).filter(x=>x.tmin!=null);
 const tmins=per.map(x=>x.tmin),gmaxs=per.map(x=>x.g).filter(x=>x!=null),pmax=Math.max(0,...per.map(x=>x.p||0));
 const lo=Math.min(...tmins),hi=Math.max(...tmins),gHi=gmaxs.length?Math.max(...gmaxs):0,gLo=gmaxs.length?Math.min(...gmaxs):0;
 const hrs=[];for(let i=i0;i<Math.min(T.length,i0+36);i+=2)hrs.push(i);
 const al=[];if(ago>1440)al.push(['r',`Esta previsión es de ${agoT}: puede haber cambiado. Actualízala si tienes cobertura.`]);
 if(gHi>=60)al.push(['r',`Rachas de hasta ${Math.round(gHi)} km/h según algún modelo: viento muy fuerte para dormir al raso.`]);else if(gHi>=40)al.push(['',`Rachas de hasta ${Math.round(gHi)} km/h: busca abrigo del viento para el vivac.`]);
 if(lo<=0)al.push(['',`Posible helada esta noche (mínima entre ${fmt(Math.round(lo))} y ${fmt(Math.round(hi))} °C a 2.700 m).`]);
 if(pmax>=1)al.push(['',`Algún modelo prevé precipitación (${fmt(pmax,1)} mm en 24 h). Revisa el boletín de AEMET.`]);
 if(hi-lo>=4)al.push(['',`Los modelos no coinciden (diferencia de ${fmt(Math.round(hi-lo))} °C): planifica para el escenario más frío.`]);
 const fz=pick(h,'freezing_level_height',i0);
 // humidity and dew/frost risk tonight (wet or frozen sleeping bag)
 const rhN=nightI.map(i=>pick(h,'relative_humidity_2m',i)).filter(x=>x!=null),rhMax=rhN.length?Math.max(...rhN):null;
 const spr=nightI.map(i=>{const t=pick(h,'temperature_2m',i),d=pick(h,'dew_point_2m',i);return t!=null&&d!=null?t-d:null}).filter(x=>x!=null),sprMin=spr.length?Math.min(...spr):null;
 const wN=nightI.map(i=>pick(h,'wind_speed_10m',i)).filter(x=>x!=null),wAvg=wN.length?wN.reduce((a,b)=>a+b,0)/wN.length:null;
 if(sprMin!=null&&rhMax!=null&&(sprMin<=2.5||rhMax>=90)){const cold=lo<=0.5,calm=wAvg!=null&&wAvg<15;
  al.push(['',`${cold?'Probable escarcha':'Probable rocío'} esta noche (humedad hasta ${Math.round(rhMax)} %${calm?', poco viento':''}): el saco puede amanecer ${cold?'helado':'mojado'}. Lleva funda de vivac o vivac bajo techo de roca.`])}
 const rh0=pick(h,'relative_humidity_2m',i0),td0=pick(h,'dew_point_2m',i0);
 el.innerHTML=`<div class="card"><h3><span>Guajara · 2.700 m</span><em>${agoT}</em></h3>
 <div class="wNow">${WI(pick(h,'weather_code',i0),isDay(i0))}<div class="t">${fmt(Math.round(pick(h,'temperature_2m',i0)))}°</div><div class="d">${WTXT(pick(h,'weather_code',i0))}<br>Sensación ${fmt(Math.round(pick(h,'apparent_temperature',i0)))}°<br>Viento ${card(pick(h,'wind_direction_10m',i0))} ${Math.round(pick(h,'wind_speed_10m',i0))} km/h · rachas ${Math.round(pick(h,'wind_gusts_10m',i0))}${rh0!=null?`<br>Humedad ${Math.round(rh0)} %${td0!=null?` · rocío ${fmt(Math.round(td0))}°`:''}`:''}</div></div>
 <div class="hours">${hrs.map(i=>{const pr=pick(h,'precipitation',i);return `<div><small>${new Date(T[i]).toLocaleTimeString('es-ES',{hour:'2-digit',timeZone:'Atlantic/Canary'})} h</small>${WI(pick(h,'weather_code',i),isDay(i))}<b>${fmt(Math.round(pick(h,'temperature_2m',i)))}°</b><div class="w">${arr(pick(h,'wind_direction_10m',i))}${Math.round(pick(h,'wind_speed_10m',i))}</div>${(rh=>rh!=null?`<div class="rh">${DROP}${Math.round(rh)}%</div>`:'')(pick(h,'relative_humidity_2m',i))}<div class="pp">${pr>=.2?fmt(pr,1)+' mm':''}</div></div>`}).join('')}</div>
 ${al.map(a=>`<div class="alert ${a[0]}">${IC.warn}<span>${a[1]}</span></div>`).join('')}${upBtn()}<p class="note" style="margin-top:7px;text-align:center">Última actualización: ${wxWhen(WX.at)}</p></div>
 <div class="card"><h3>Esta noche</h3><div class="big"${rhMax!=null?'':' style="grid-template-columns:repeat(3,minmax(0,1fr))"'}><div><b>${lo===hi?fmt(Math.round(lo)):fmt(Math.round(lo))+' a '+fmt(Math.round(hi))}°</b><span>Mínima</span></div><div><b>${Math.round(gLo)===Math.round(gHi)?Math.round(gHi):Math.round(gLo)+'–'+Math.round(gHi)}</b><span>Rachas km/h</span></div><div><b>${fz!=null?fmt(Math.round(fz/100)*100)+'<small> m</small>':'–'}</b><span>Isoterma 0°</span></div>${rhMax!=null?`<div><b>${Math.round(rhMax)} %</b><span>Humedad</span></div>`:''}</div></div>
 <div class="card"><h3>Comparación de modelos · próximas 24 h</h3><table class="mt"><tbody>${per.map(x=>`<tr class="${x.m==='ecmwf_ifs'?'pr':''}"><td>${MN[x.m]}</td><td>${fmt(Math.round(x.tmin))}°</td><td>${x.g!=null?Math.round(x.g)+' km/h':'–'}</td></tr>`).join('')}</tbody></table>
 <p class="note" style="margin-top:6px">Mínima de la noche y racha máxima. ECMWF es el modelo de referencia; si los demás difieren mucho, hay incertidumbre.</p></div>
 <div class="card"><h3>Referencia oficial</h3><p>El boletín de montaña del Teide lo redactan los predictores de AEMET: viento a 3.000 m, cota de nieve, isoterma y sensación térmica en Izaña y el Teide.</p>${aem}<p class="note" style="margin-top:6px">Necesita conexión. Ábrelo antes de salir y haz una captura de pantalla.</p></div>
 <div class="card"><h3>Sol</h3><div class="big" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><b>${hm(sunNow().set)}</b><span>Puesta hoy</span></div><div><b>${hm(sunNow().riseTom)}</b><span>Amanecer mañana</span></div></div></div>
 <p class="note">Previsión de Open-Meteo calculada para 2.700 m y guardada en el móvil. Se actualiza sola cuando la app tiene conexión, o al momento con el botón Actualizar previsión.</p>`}
loadWx();addEventListener('online',()=>{loadWx();prefetch()});setInterval(()=>loadWx(),10*60000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')loadWx()});

// ---------- kit ----------
const KIT=[['Permiso de vivac del Parque Nacional','En el móvil o impreso, con el DNI'],['Saco de dormir','Confort por debajo de 0 °C en invierno'],['Esterilla aislante',''],['Funda de vivac o tienda ligera',''],['Ropa de abrigo','Plumífero, gorro y guantes'],['Cortavientos e impermeable',''],['Frontal y pilas de repuesto',''],['Agua: 2–3 litros','No hay fuentes en la ruta'],['Cena, desayuno y algo para picar',''],['Batería externa y cable',''],['Botiquín y manta térmica',''],['Gafas de sol y crema solar','A 2.700 m el sol quema también en invierno'],['Bolsa para la basura','Llévatelo todo de vuelta'],['Botas de montaña','Piedra suelta y lava']];
let KS=ls.get('kit',{});
function renderKit(){const done=KIT.filter((_,i)=>KS[i]).length;$('p-kit').innerHTML=`<div class="card"><h3><span>Material para el vivac</span><em>${done} de ${KIT.length}</em></h3><div class="bar"><i style="width:${done/KIT.length*100}%"></i></div>
 <ul class="kit">${KIT.map((k,i)=>`<li data-i="${i}" class="${KS[i]?'on':''}"><div class="cb">${IC.check}</div><div class="tx">${k[0]}${k[1]?`<small>${k[1]}</small>`:''}</div></li>`).join('')}</ul></div>
 <div class="card"><h3>Recuerda</h3><p>Montaña de Guajara es zona autorizable para vivac: sin autorización del Parque Nacional del Teide no se puede pernoctar. En el Parque no se puede hacer fuego.</p></div>`}
$('p-kit').addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(!li)return;const i=li.dataset.i;KS[i]=!KS[i];ls.set('kit',KS);renderKit()});
renderKit();

// ---------- SOS ----------
const dms=(v,pos,neg)=>{const a=Math.abs(v),d=Math.floor(a),m=Math.floor((a-d)*60),s=((a-d)*60-m)*60;return `${d}° ${String(m).padStart(2,'0')}′ ${s.toFixed(1).padStart(4,'0')}″ ${v>=0?pos:neg}`};
let sosK='';
function renderSOS(){const f=lastFix||last;const age=f?(Date.now()-f.t)/60000:null;
 const K=[!!f,!!lastFix].join(),ageT=f?(age<1?'ahora':age<60?`hace ${Math.round(age)} min`:age<2880?`hace ${Math.round(age/60)} h`:`hace ${Math.round(age/1440)} días`):'',
  xy=f?`${f.lat.toFixed(5)}<br>${f.lon.toFixed(5)}<small>${dms(f.lat,'N','S')} · ${dms(f.lon,'E','O')}</small><small>Altitud ${fmt(Math.round(f.ele))} m · precisión ±${Math.round(f.ac||0)} m · km ${fmt(f.m/1000,1)} de la ruta</small>`:'';
 if(K===sosK){put($('sosAge'),ageT);put($('sosXY'),xy);return}sosK=K;
 $('p-sos').innerHTML=`<div class="card sosTop"><h3><span>Tu posición${f&&!lastFix?' (última conocida)':''}</span><em id="sosAge">${ageT}</em></h3>
 ${f?`<div class="coord" id="sosXY">${xy}</div>`:`<p>Buscando tu posición… Aquí saldrán tus coordenadas. Si no aparecen, revisa el permiso de ubicación.</p>`}
 <div class="row2"><a class="btn red" href="tel:112">${IC.phone} Llamar al 112</a><button class="btn" id="sCopy">${IC.copy} Copiar</button></div>
 ${f?`<button class="btn" id="sShare" style="margin-top:8px">${IC.share} Enviar mi ubicación</button>`:''}</div>
 <div class="card"><h3>Qué decir al 112</h3><p>«Estoy en el Parque Nacional del Teide, en el sendero del Parador a Montaña de Guajara.» Dicta las coordenadas de arriba despacio, número a número, y di cuántas personas sois y qué ha pasado.</p><p>El 112 funciona con cualquier operador aunque el tuyo no tenga cobertura. Si no hay señal, sube a un punto más alto.</p></div>
 <div class="card"><h3>Puntos de referencia</h3><p>Inicio: Parador de Las Cañadas (2.140 m), junto a la TF-21.<br>Destino: zona de vivac de Montaña de Guajara (${fmt(Math.round(E[N-1]))} m), ${DEST[0].toFixed(5)}, ${DEST[1].toFixed(5)}.</p></div>`;
 const c=$('sCopy');if(c)c.onclick=async()=>{const f=lastFix||last,t=f?`${f.lat.toFixed(5)}, ${f.lon.toFixed(5)}`:`${DEST[0]}, ${DEST[1]}`;try{await navigator.clipboard.writeText(t);toast('Coordenadas copiadas')}catch(_){toast(t)}};
 const s=$('sShare');if(s)s.onclick=async()=>{const f=lastFix||last,t=`Mi ubicación en el Teide: ${f.lat.toFixed(5)}, ${f.lon.toFixed(5)} (${Math.round(f.ele)} m) https://maps.apple.com/?ll=${f.lat.toFixed(5)},${f.lon.toFixed(5)}&q=Mi%20ubicaci%C3%B3n`;try{await navigator.share({text:t})}catch(e){if(e.name!=='AbortError'){try{await navigator.clipboard.writeText(t);toast('Copiado: pégalo en un mensaje')}catch(_){toast(t)}}}}}
renderSOS();

// ---------- pill status + offline download ----------
const offEl=$('off'),offT=offEl.querySelector('span');let offState=['','Preparando…'];
function setPill(){if(REC.st==='on'){const s=recStats();offEl.className='rec';put(offT,`Grabando · ${dur(s.el)} · ${km(s.d)}`);return}
 let [c,t]=offState;if(c==='ok'&&WX){const h=WX.j.hourly,T=WX.T||(Object.defineProperty(WX,'T',{value:h.time.map(tOf)}),WX.T);const i=T.findIndex(x=>x>Date.now()-1800e3);if(i>=0&&pick(h,'temperature_2m',i)!=null)t=`Listo sin conexión · ${fmt(Math.round(pick(h,'temperature_2m',i)))}° · viento ${Math.round(pick(h,'wind_speed_10m',i))} km/h`}
 offEl.className=c;put(offT,t)}
const setOff=(c,t)=>{offState=[c,t];setPill()};
function tileList(){const t=(lat,lon,z)=>{const n=2**z;return[Math.floor((lon+180)/360*n),Math.floor((1-Math.asinh(Math.tan(lat*R))/Math.PI)/2*n)]};const out=[];
 for(const [k,areas] of [['sat',D.satAreas],['topo',D.topoAreas]])for(const [z0,z1,w,s,e,n] of areas)for(let z=z0;z<=z1;z++){const [x0,y0]=t(n,w,z),[x1,y1]=t(s,e,z);for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)out.push(URLS[k].replace('{z}',z).replace('{x}',x).replace('{y}',y))}return out}
let pf=false,maps=null;
async function prefetch(){if(pf)return;pf=true;try{
 if(!('caches' in window)||!('serviceWorker' in navigator)||location.protocol!=='https:'){setOff('','Ruta y relieve sin conexión · capas solo online');return}
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(_){}
 const urls=tileList(),c=await caches.open('tiles-v1');
 const have=new Set((await c.keys()).map(r=>r.url)),todo=urls.filter(u=>!have.has(u)),tot=urls.length;let done=tot-todo.length,bad=0,stop=false;maps=[done,tot];
 if(!todo.length){setOff('ok','Listo para usar sin conexión');return}
 // out on the trail the battery and the little signal there is matter more
 if(!navigator.onLine||REC.st==='on'){setOff('',`Faltan mapas por guardar (${Math.floor(done/tot*100)} %)`);return}
 const upd=()=>{maps=[done,tot];setOff('dl',`Guardando mapas · ${Math.floor(done/tot*100)} %`)};upd();
 const worker=async()=>{while(todo.length&&!stop){const u=todo.pop(),ac=new AbortController(),to=setTimeout(()=>ac.abort(),20000);
  try{const r=await fetch(u,{mode:'cors',signal:ac.signal});if(!r.ok)throw 0;await c.put(u,r);done++;bad=0}catch(e){if(e&&e.name==='QuotaExceededError')stop=true;if(++bad>=15)stop=true}clearTimeout(to);if(REC.st==='on')stop=true;upd()}};
 await Promise.all([1,2,3,4,5,6].map(worker));
 if(done<tot)setOff('',`Mapas al ${Math.floor(done/tot*100)} % · toca para seguir`);else{setOff('ok','Listo para usar sin conexión');toast('Mapas guardados: ya funciona sin conexión')}
}catch(_){setOff('','No se pudieron revisar los mapas · toca para reintentar')}finally{pf=false}}
$('pill').onclick=()=>{const ios=/iPhone|iPad/.test(navigator.userAgent),inst=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
 toast(`${maps?`Mapas guardados: ${fmt(maps[0])} de ${fmt(maps[1])}.`:'Ruta y relieve guardados.'}${ios&&!inst?' Estás en Safari: para usarla sin conexión, Compartir › Añadir a pantalla de inicio y ábrela una vez desde ahí.':''}`,ios&&!inst?9000:4000);prefetch()};
// a new version is already saved: change to it when you want, the recording is kept
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='nueva')$('upd').style.display='flex'});
$('upd').onclick=()=>{saveRec();location.reload()};
renderRec();setPill();
window.__t={get REC(){return REC},saveRec,recStats,mine};
addEventListener('load',()=>setTimeout(prefetch,2000));
}
