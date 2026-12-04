const THREE = globalThis.THREE;
const Astronomy = globalThis.Astronomy;

const R=100, D=Math.PI/180;
const $=id=>document.getElementById(id);
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1));
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x05070d);
const camera=new THREE.PerspectiveCamera(70,1,0.1,3000);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

// direction helper: az 0=N, 90=E; world x=E, y=up, -z=N
const dirOf=(az,al)=>new THREE.Vector3(Math.cos(al)*Math.sin(az),Math.sin(al),-Math.cos(al)*Math.cos(az));

// ground + guide rings
const GU={uDir:{value:[...Array(9)].map(()=>new THREE.Vector3())},uCi:{value:new Array(9).fill(2)},uCo:{value:new Array(9).fill(1.5)},uStr:{value:new Array(9).fill(0)}};
const gm=new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,uniforms:{uDir:GU.uDir,uCi:GU.uCi,uCo:GU.uCo,uStr:GU.uStr,uGc:{value:new THREE.Color(0x0b1018)}},vertexShader:'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uDir[9];uniform float uCi[9];uniform float uCo[9];uniform float uStr[9];uniform vec3 uGc;varying vec3 vW;void main(){vec3 d=normalize(vW);float a=1.;for(int i=0;i<3;i++){float f=0.;float w=uCo[i]-uCi[i];if(w>0.&&uStr[i]>.001){float t=length(d-uDir[i]);if(t<uCo[i]){f=1.-clamp((t-uCi[i])/w,0.,1.);f=f*f*f*(f*(f*6.-15.)+10.)*uStr[i];}}a=min(a,1.-f);}if(a<.03)discard;gl_FragColor=vec4(uGc,a);}'});
gm.color=gm.uniforms.uGc.value;
const ground=new THREE.Mesh(new THREE.SphereGeometry(90,48,16,0,Math.PI*2,Math.PI/2,Math.PI/2),gm);
scene.add(ground);
const atmU={uSunD:{value:new THREE.Vector3(0,-1,0)},uSunG:{value:0}};
const atm=new THREE.Mesh(new THREE.SphereGeometry(110,32,12,0,Math.PI*2,Math.PI/2,Math.PI/2),new THREE.ShaderMaterial({uniforms:atmU,side:THREE.BackSide,vertexShader:'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uSunD;uniform float uSunG;varying vec3 vW;void main(){float f=smoothstep(-.17,.87,dot(normalize(vW),uSunD))*uSunG;gl_FragColor=vec4(mix(vec3(.016,.024,.05),vec3(.36,.6,.88),f),1.);}'}));
atm.frustumCulled=false;scene.add(atm);
const dome=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),new THREE.ShaderMaterial({uniforms:{top:{value:new THREE.Color('#02030a')},bot:{value:new THREE.Color('#04060d')}},vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 top;uniform vec3 bot;varying vec3 v;void main(){gl_FragColor=vec4(mix(bot,top,pow(clamp(v.y,0.,1.),.6)),1.);}',side:THREE.BackSide,depthWrite:false}));
dome.renderOrder=-1;dome.frustumCulled=false;scene.add(dome);
for(const alt of [0,30,60]){const pts=[];for(let i=0;i<=128;i++)pts.push(dirOf(i/128*2*Math.PI,alt*D).multiplyScalar(R*0.98));
 scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:alt?0x1b2740:0x3a5280})))}

function label(text,color,w){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');
 g.font='600 34px system-ui';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=8;g.strokeStyle='rgba(0,0,0,.8)';g.strokeText(text,128,32);g.fillStyle=color;g.fillText(text,128,32);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true}));s.scale.set(w,w/4,1);return s}
[['N',0,'#ff6b6b'],['E',90,'#9db4d9'],['S',180,'#9db4d9'],['W',270,'#9db4d9']].forEach(([t,a,col])=>{
 const s=label(t,col,14);s.position.copy(dirOf(a*D,4*D).multiplyScalar(R*0.95));scene.add(s)});

// bodies
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'#fff');gr.addColorStop(.3,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=gr;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const DEF=[['Sun','#ffd24a',7],['Moon','#e8e8e0',6],['Mercury','#c0c0c0',2.5],['Venus','#f6e8b8',3.5],['Mars','#ff7a55',3],['Ceres','#9b9b88',1.5],['Jupiter','#f0cfa5',4],['Saturn','#e6d29a',3.5],['Uranus','#9be3ea',2.5],['Neptune','#6f8cff',2.5],['Pluto','#b7a5c8',1.8],['Haumea','#b8b8a8',1.5],['Makemake','#c98f70',1.5],['Eris','#d2d4df',1.5]];
const dotTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#fff');gr.addColorStop(.45,'#fff');gr.addColorStop(.55,'rgba(255,255,255,.25)');gr.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=gr;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const RKM={Sun:696340,Moon:1737.4,Mercury:2439.7,Venus:6051.8,Mars:3389.5,Ceres:469.7,Jupiter:69911,Saturn:58232,Uranus:25362,Neptune:24622,Pluto:1188.3,Haumea:715,Makemake:714,Eris:1200,Io:1821.6,Europa:1560.8,Ganymede:2634.1,Callisto:2410.3};

// Element epochs: Ceres 2461000.5; Eris 2461200.5; Haumea and Makemake 2460600.5 (JD TDB).
// These are approximate two-body orbits, not full N-body ephemerides.
const KEPLER={
 Ceres:{a:2.76562,e:.0795763,i:10.58789,node:80.2496286,peri:73.29974,M:231.53975,epoch:2461000.5},
 Eris:{a:67.93394688,e:.43823853,i:43.92582795,node:36.004770444172,peri:150.79492358403,M:211.77443427501,epoch:2461200.5},
 Haumea:{a:42.920225,e:.198319012,i:28.208444387,node:121.865674,peri:240.997564,M:220.879736,epoch:2460600.5},
 Makemake:{a:45.384038,e:.163531207,i:29.033737873,node:79.260501,peri:296.753585,M:168.417269,epoch:2460600.5}
};
// Approximate two-body propagation of J2000-ecliptic osculating elements.
function dwarfHelioVector(k,date){
 const jd=date.getTime()/86400000+2440587.5,n=.01720209895/Math.pow(k.a,1.5);
 const M=((k.M*D+n*(jd-k.epoch))%(2*Math.PI)+2*Math.PI)%(2*Math.PI);let E=M;
 for(let i=0;i<8;i++)E-=(E-k.e*Math.sin(E)-M)/(1-k.e*Math.cos(E));
 const x=k.a*(Math.cos(E)-k.e),y=k.a*Math.sqrt(1-k.e*k.e)*Math.sin(E),w=k.peri*D,O=k.node*D,I=k.i*D,co=Math.cos(O),so=Math.sin(O),cw=Math.cos(w),sw=Math.sin(w),ci=Math.cos(I),si=Math.sin(I);
 const xe=(co*cw-so*sw*ci)*x+(-co*sw-so*cw*ci)*y,ye=(so*cw+co*sw*ci)*x+(-so*sw+co*cw*ci)*y,ze=sw*si*x+cw*si*y,eps=23.439291111*D;
 return new Astronomy.Vector(xe,ye*Math.cos(eps)-ze*Math.sin(eps),ye*Math.sin(eps)+ze*Math.cos(eps),Astronomy.MakeTime(date))
}
function dwarfEquator(k,date){
 const earth=Astronomy.HelioVector('Earth',date);let body=dwarfHelioVector(k,date),geo=new Astronomy.Vector(body.x-earth.x,body.y-earth.y,body.z-earth.z,body.t),lt=geo.Length()*499.004783836/86400;
 body=dwarfHelioVector(k,new Date(date.getTime()-lt*86400000));geo=new Astronomy.Vector(body.x-earth.x,body.y-earth.y,body.z-earth.z,body.t);
 return Astronomy.EquatorFromVector(Astronomy.RotateVector(Astronomy.Rotation_EQJ_EQD(date),geo))
}
const objs=DEF.map(([name,col,size])=>{
 const grp=new THREE.Group();
 const m=new THREE.Sprite(new THREE.SpriteMaterial({map:(name==='Sun'||name==='Moon')?glowTex:dotTex,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
 m.scale.set(size*4,size*4,1);grp.add(m);
 const l=label(name,col,16);l.position.y=size*1.6+2;grp.add(l);scene.add(grp);return{name,grp,m,l,col,rkm:RKM[name],ang:0.5,alt:-90,big:name==='Sun'||name==='Moon',kepler:KEPLER[name]||null}});

const GALILEAN=[['Io','io','#f5c66d'],['Europa','europa','#d8d2bd'],['Ganymede','ganymede','#a9a09a'],['Callisto','callisto','#8c8177']];
const moonObjs=GALILEAN.map(([name,key,col])=>{const grp=new THREE.Group(),m=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));m.scale.set(1.5,1.5,1);grp.add(m);const l=label(name,col,12);grp.add(l);scene.add(grp);return{name,key,grp,m,l,col,rkm:RKM[name],ang:0,alt:-90,dist:5,big:false,isMoon:true}});
function updateGalileanMoons(d,obs){
 const jm=Astronomy.JupiterMoons(d),jv=Astronomy.GeoVector('Jupiter',d,true),rot=Astronomy.Rotation_EQJ_EQD(d);
 for(const o of moonObjs){const q=jm[o.key],v=new Astronomy.Vector(jv.x+q.x,jv.y+q.y,jv.z+q.z,jv.t),eq=Astronomy.EquatorFromVector(Astronomy.RotateVector(rot,v)),h=Astronomy.Horizon(d,obs,eq.ra,eq.dec,'normal');
  o.grp.position.copy(dirOf(h.azimuth*D,h.altitude*D).multiplyScalar(R));o.alt=h.altitude;o.dist=eq.dist;o.ang=2*Math.atan(o.rkm/(eq.dist*149597870.7))/D}
}


// state
let lat=0,lon=0,located=false,simTime=Date.now(),speed=1,useSensors=true,dev=null,gotSensor=false,snap=true,nEv=0,evType='none',evAbs=null,lastEv=0,lastGeo='not requested',permState='?';
let heading=0,pitch=0.3,sMode='hyb',sSrc='none',sErr='',haveQ=false,tau=0,yawOff=0,hold=null,hdT=0,vis=[],sA=null,sR=null,haveA=false,haveR=false,nA=0,nR=0,eA='',eR='',phiT=0,phiS=0,phiInit=false,tauH=1000,used='none',sizeMode='abs',zoom=1,pinch=0,sunAlt=-30;
const qa=new THREE.Quaternion(),qr=new THREE.Quaternion(),qY2=new THREE.Quaternion(),tmp=new THREE.Quaternion(),tmp2=new THREE.Quaternion(),qs=new THREE.Quaternion(),qY=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);

function updateSky(){
 const d=new Date(simTime),obs=new Astronomy.Observer(lat,lon,0);let rows='';vis=[];
 for(const o of objs){
  const eq=o.kepler?dwarfEquator(o.kepler,d):Astronomy.Equator(o.name,d,obs,true,true);
  const h=Astronomy.Horizon(d,obs,eq.ra,eq.dec,'normal');
  o.grp.position.copy(dirOf(h.azimuth*D,h.altitude*D).multiplyScalar(R));
  {const want=h.altitude<=0?1:-1,lk=lat+','+lon;if(!o.ev||o.ev.k!==want||o.ev.loc!==lk||simTime>=o.ev.t||simTime<o.ev.t0){try{const rr=Astronomy.SearchRiseSet(o.name,obs,want,d,2);o.ev={k:want,t:rr?rr.date.getTime():Infinity,t0:simTime,loc:lk}}catch(e){o.ev={k:want,t:Infinity,t0:simTime,loc:lk}}}}if(h.altitude>2)vis.push(o.name);if(o.name==='Sun')sunAlt=h.altitude;o.alt=h.altitude;o.dist=eq.dist;o.ang=2*Math.atan(o.rkm/(eq.dist*149597870.7))/D;o.st=(h.altitude<=0?(o.ev&&o.ev.k===1&&isFinite(o.ev.t)?'rises in '+fmtP(o.ev.t-simTime,false):''):(o.ev&&o.ev.k===-1&&isFinite(o.ev.t)?'sets in '+fmtP(o.ev.t-simTime,false):''));o.st2='\n'}
 updateGalileanMoons(d,obs);if(performance.now()-lT>1000){lT=performance.now();$('list').innerHTML=treeHTML();syncTgt()}skyColor();applySizes();moonUpdate(d);ringUpdate(d,obs);starUpdate(d,obs)}

// sensors
const q1=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5)),zee=new THREE.Vector3(0,0,1),eu=new THREE.Euler(),q0=new THREE.Quaternion(),tq=new THREE.Quaternion();
function onOri(e){evType=e.type;if(e.alpha==null)return;gotSensor=true;nEv++;lastEv=performance.now();evAbs=e.absolute;let a=e.alpha;if(e.webkitCompassHeading!=null){a=360-e.webkitCompassHeading;evAbs=true}dev={a,b:e.beta,g:e.gamma}}
function devQuat(){const o=(screen.orientation?screen.orientation.angle:0)*D;
 eu.set(dev.b*D,dev.a*D,-dev.g*D,'YXZ');tq.setFromEuler(eu);tq.multiply(q1);tq.multiply(q0.setFromAxisAngle(zee,-o));return tq}

// drag fallback
let drag=null;const cv=$('c');
cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY]});
addEventListener('pointerup',()=>drag=null);
addEventListener('pointermove',e=>{if(!drag||useSensors||pinch)return;
 heading-=(e.clientX-drag[0])*0.004/zoom;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*0.004/zoom));drag=[e.clientX,e.clientY]});

// ui
$('mode').onclick=()=>{useSensors=!useSensors;snap=true;$('mode').textContent='Mode: '+(useSensors?'Sensors':'Drag');
 if(!useSensors){const v=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);heading=Math.atan2(v.x,-v.z);pitch=Math.asin(v.y)}};
$('spd').oninput=e=>{const v=+e.target.value;speed=v?Math.sign(v)*Math.pow(10,Math.abs(v)*0.06):1;$('spv').textContent=v?fmtSpd(speed):'live'};
$('now').onclick=()=>{simTime=Date.now();paused=false;$('pz').textContent='⏸ Pause';$('spd').value='0';speed=1;$('spv').textContent='live'};
$('go').onclick=async()=>{
 $('ov').style.display='none';
 if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){try{await DeviceOrientationEvent.requestPermission()}catch(e){}}
 listenSensors();
 
 locate();
 
  };

// loop
function listenSensors(){
 startSensor();
 }
function locate(){
 lastGeo='requesting…';ease(0,.15,4,'Getting your location…');
 if(!navigator.geolocation){lastGeo='unsupported';return}
 navigator.geolocation.getCurrentPosition(p=>{lat=p.coords.latitude;lon=p.coords.longitude;located=true;lastGeo='ok ±'+Math.round(p.coords.accuracy)+'m';gpsAcc=p.coords.accuracy;updateSky();geocode();loadMap()},
  e=>{lastGeo='error '+e.code+': '+e.message;setLoad('Location: '+e.message,1,true);updateSky()},{enableHighAccuracy:true,timeout:15000,maximumAge:0});
 try{navigator.permissions.query({name:'geolocation'}).then(r=>{permState=r.state;r.onchange=()=>permState=r.state}).catch(()=>{})}catch(e){}}
async function geocode(){
 $('loc').textContent='Looking up address…';
 try{
  const r=await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=en&zoom=18&lat='+lat+'&lon='+lon);
  const j=await r.json(),a=j.address||{};
  const city=a.city||a.town||a.village||a.county||'';
  $('loc').textContent=[a.road,a.neighbourhood||a.suburb,city,a.state,a.country].filter((x,i,arr)=>x&&arr.indexOf(x)===i).join(', ')||j.display_name||'No address found';
 }catch(e){$('loc').textContent='Address lookup unavailable ('+(e.message||'blocked')+')'}}
const fmtQ=q=>[q.x,q.y,q.z,q.w].map(v=>v.toFixed(3)).join(',');
function dbg(hd,pt){
 let fr='?';try{fr=window.top!==window.self?'YES':'no'}catch(e){fr='YES'}
 const age=lastEv?((performance.now()-lastEv)/1000).toFixed(1)+'s ago':'never';
 const ah=haveA?hdOf(gsQuat(qa)):null,rh=haveR?hdOf(gsQuat(qr)):null;
 const hdg=(v)=>v===null?'—':v.toFixed(1)+'°';
 const delta=ah!==null&&rh!==null?wrap(ah-rh).toFixed(1)+'°':'—';
 $('dbg').textContent='secure: '+(isSecureContext?'yes':'NO')+' | in frame: '+fr+'\ngeo: '+permState+' | '+lastGeo+'\nsensor: '+evType+(evAbs===false?' (relative, north unreliable)':'')+' | '+sSrc+' | filter '+(tau?tau+'ms':'off')+(sErr?' | ERR '+sErr:'')+' | events '+nEv+(nEv?'':' ⚠ NONE')+' | last '+age+'\n'+(dev?'alpha '+dev.a.toFixed(0)+' beta '+dev.b.toFixed(0)+' gamma '+dev.g.toFixed(0):'-')+'\nusing: '+used+' | abs '+nA+(eA?' ERR '+eA:'')+' | rel '+nR+(eR?' ERR '+eR:'')+'\nA q(x,y,z,w): '+(haveA?fmtQ(qa):'—')+'\nR q(x,y,z,w): '+(haveR?fmtQ(qr):'—')+'\nA heading '+hdg(ah)+' | R heading '+hdg(rh)+' | Δ '+delta+'*\n*R heading is relative-reference; Δ is diagnostic only\ncompass raw '+phiT.toFixed(1)+'° smoothed '+phiS.toFixed(1)+'° align offset '+yawOff.toFixed(1)+'°'}
// Keep uncaught animation-loop errors visible on mobile, where the browser console is not readily available.
addEventListener('error',e=>{
 const d=$('dbg');if(!d)return;
 d.style.display='block';
 d.textContent='RUNTIME ERROR — animation may have stopped\n'+(e.message||'Unknown error')+'\n'+(e.filename||'inline script')+':'+(e.lineno||'?')+':'+(e.colno||'?')+'\n'+(e.error&&e.error.stack?e.error.stack:'No stack trace available');
});
$('locb').onclick=locate;
let fbOn=false;
function fbEvents(){if(fbOn)return;fbOn=true;sSrc='DeviceOrientation events';addEventListener('ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation',onOri)}
function mk(C,qq,abs){
 if(!C)return null;
 try{const s=new C({frequency:60});
  s.onreading=()=>{const q=s.quaternion;if(!q)return;qq.set(q[0],q[1],q[2],q[3]);if(abs){haveA=true;nA++}else{haveR=true;nR++}nEv++;lastEv=performance.now();evType=abs?'abs sensor':'rel sensor';evAbs=abs};
  s.onerror=e=>{const m=e.error.name+': '+e.error.message;if(abs){eA=m;haveA=false}else{eR=m;haveR=false}if(eA&&eR)fbEvents()};
  s.start();return s}catch(e){const m=e.name+': '+e.message;if(abs)eA=m;else eR=m;return null}}
function startSensor(){
 sSrc='Generic Sensor API';eA=eR='';
 sA=mk(window.AbsoluteOrientationSensor,qa,true);sR=mk(window.RelativeOrientationSensor,qr,false);
 if(!sA&&!sR)fbEvents()}
function pickQ(dt){
 let m=sMode;
 if(m==='hyb'&&!(haveA&&haveR))m=haveR?'loc':'abs';
 if(m==='abs'&&!haveA)m=haveR?'loc':'dev';
 if(m==='loc'&&!haveR)m=haveA?'abs':'dev';
 used={hyb:'hybrid',abs:'absolute',loc:'local',dev:'events'}[m];
 if(m==='dev')return devQuat();
 if(m==='abs')return gsQuat(qa);
 const q=gsQuat(qr);
 if(m==='hyb'){
  tmp.copy(qa).multiply(tmp2.copy(qr).conjugate());
  const s=tmp.w<0?-1:1;phiT=2*Math.atan2(s*tmp.z,s*tmp.w)/D;
  if(!phiInit){phiS=phiT;phiInit=true}else phiS+=wrap(phiT-phiS)*(1-Math.exp(-dt/tauH));
  q.premultiply(qY2.setFromAxisAngle(UP,phiS*D))}
 return q}
const tg=new THREE.Quaternion();
function gsQuat(s){const o=(screen.orientation?screen.orientation.angle:0)*D;return tg.copy(q1).multiply(s).multiply(q0.setFromAxisAngle(zee,-o))}
const wrap=a=>((a+540)%360)-180,fwd=q=>new THREE.Vector3(0,0,-1).applyQuaternion(q),hdOf=q=>{const f=fwd(q);return (Math.atan2(f.x,-f.z)/D+360)%360};
function syncTgt(){const s=$('tgt'),k=vis.join();
 if(s.dataset.v!==k){const cur=s.value;s.innerHTML=vis.map(n=>'<option>'+n+'</option>').join('');s.dataset.v=k;
  s.value=vis.includes(cur)?cur:(['Sun','Moon','Jupiter','Venus','Mars','Saturn'].find(n=>vis.includes(n))||vis[0]||'')}
 $('al').textContent='🎯 Align'+(s.value?' '+s.value:'')}
$('smode').onchange=e=>{const old=sMode;sMode=e.target.value;if(sMode==='loc')hold=hdT;else if(old==='loc')yawOff=0;snap=true;phiInit=false};
$('filt').onchange=e=>{tau=+e.target.value};
$('hb').onchange=e=>{tauH=+e.target.value};
const world=new THREE.Scene(),EYE=1.6,occ={uDir:GU.uDir,uCi:GU.uCi,uCo:GU.uCo,uStr:GU.uStr,uMin:{value:0},uDay:{value:0}};
world.position.y=-EYE;let mapKey='',mapObjs=[];
function mk3(line){return new THREE.ShaderMaterial({transparent:true,uniforms:{uDir:occ.uDir,uCi:occ.uCi,uCo:occ.uCo,uStr:occ.uStr,uMin:occ.uMin,uDay:occ.uDay,uLine:{value:line?1:0}},
 vertexShader:'varying vec3 vW;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:'uniform vec3 uDir[9];uniform float uCi[9];uniform float uCo[9];uniform float uStr[9];uniform float uMin;uniform float uDay;uniform float uLine;varying vec3 vW;varying vec3 vN;void main(){vec3 d=normalize(vW);float a=1.;for(int i=0;i<3;i++){float f=0.;float w=uCo[i]-uCi[i];if(w>0.&&uStr[i]>.001){float t=length(d-uDir[i]);if(t<uCo[i]){f=1.-clamp((t-uCi[i])/w,0.,1.);f=f*f*f*(f*(f*6.-15.)+10.)*uStr[i];}}a=min(a,1.-f);}a*=smoothstep(uMin*.7,uMin*1.3+.001,length(vW));vec3 c;if(uLine>.5){c=mix(vec3(.55,.7,1.),vec3(.1,.18,.3),uDay);a*=.95;}else{float sh=.55+.45*dot(normalize(vN),normalize(vec3(.4,.8,.3)));c=mix(vec3(.05,.06,.1),vec3(.62,.64,.68)*sh,uDay);a*=.88;}if(a<.03)discard;gl_FragColor=vec4(c,a);}'})}
const occView=new THREE.Vector3(),occDir=new THREE.Vector3();
function updateOcc(){
 const S=occ.uStr.value,Dv=occ.uDir.value,Ci=occ.uCi.value,Co=occ.uCo.value;
 for(let i=0;i<9;i++)S[i]=0;
 occView.set(0,0,-1).applyQuaternion(camera.quaternion);
 const hdg=Math.atan(Math.hypot(1,camera.aspect)*Math.tan(camera.fov*D/2));
 for(const o of objs){
  const dir=occDir.copy(o.grp.position).normalize();
  const inn=Math.max(0.008*camera.fov,(o.dsp||o.ang)*(o.ring?1.3:.6)),out=inn+Math.max(0.05*camera.fov,inn*.8);
  const ph=Math.acos(Math.max(-1,Math.min(1,occView.dot(dir)))),u=Math.max(0,Math.min(1,(ph/hdg-.15)/.85));
  const strength=1-u*u*u*(u*(u*6-15)+10);
  // Keep the nine strongest candidates; the ground shader evaluates the top three.
  if(strength<=S[8])continue;
  let i=8;
  while(i>0&&strength>S[i-1]){S[i]=S[i-1];Ci[i]=Ci[i-1];Co[i]=Co[i-1];Dv[i].copy(Dv[i-1]);i--}
  S[i]=strength;Ci[i]=inn*D;Co[i]=Math.min(out,170)*D;Dv[i].copy(dir);
 }
}
function pickTop(){
 const S=occ.uStr.value,Dv=occ.uDir.value,Ci=occ.uCi.value,Co=occ.uCo.value;
 for(let a=0;a<3;a++){let b=a;for(let j=a+1;j<9;j++)if(S[j]>S[b])b=j;
  if(b!==a){let t=S[a];S[a]=S[b];S[b]=t;t=Ci[a];Ci[a]=Ci[b];Ci[b]=t;t=Co[a];Co[a]=Co[b];Co[b]=t;const v=Dv[a].clone();Dv[a].copy(Dv[b]);Dv[b].copy(v)}}
 for(let j=3;j<9;j++)S[j]=0}
async function loadMap(){
 const key=lat.toFixed(3)+','+lon.toFixed(3);if(key===mapKey){setLoad(null);off=[(lon-org.lon)*111320*Math.cos(org.lat*D),(lat-org.lat)*110574];fine=[0,0];fineUI();applyOff();mmDirty=true;return}mapKey=key;
 const st=$('mst');st.textContent='loading…';ease(.15,.55,6,'Waiting for map server…');
 const q='[out:json][timeout:25];(way["building"](around:'+mapRad+','+lat+','+lon+');way["highway"](around:'+mapRad+','+lat+','+lon+'););out geom tags;';
 let j=null,err='';
 for(const u of ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']){
  try{const r=await fetch(u,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'}});if(!r.ok)throw new Error('HTTP '+r.status);j=await readJson(r);break}catch(e){err=e.message||'blocked';ease(.15,.55,6,'Retrying with backup server…')}}
 if(!j){st.textContent='failed ('+err+')';mapKey='';mapTry++;if(mapTry<=6){const s=Math.min(30,3*mapTry);setLoad('Map failed ('+err+'). Retrying in '+s+' s…',1,true);setTimeout(loadMap,s*1000)}else setLoad('Map failed: '+err,1,true);return}
 mapTry=0;buildMap(j.elements)}
async function buildMap(els){
 for(const m of mapObjs){world.remove(m);m.geometry.dispose()}mapObjs=[];mapBlds=[];mapRoads=[];for(const s of lblObjs)world.remove(s);lblObjs=[];org={lat,lon};off=[0,0];fine=[0,0];fineUI();applyOff();
 const mx=111320*Math.cos(lat*D),my=110574,P=[],N=[],E=[],S=[];let nb=0,nr=0;
 let ix=0;for(const el of els){if(++ix%40===0){setLoad('Building 3D… '+ix+'/'+els.length,.8+.2*ix/els.length);await new Promise(r=>setTimeout(r))}
  if(!el.geometry||el.geometry.length<2)continue;const t=el.tags||{},pts=el.geometry.map(p=>[(p.lon-lon)*mx,(p.lat-lat)*my]);
  if(t.building&&pts.length>3){try{
   pts.pop();const h=Math.max(3,Math.min(400,parseFloat(t.height)||(parseFloat(t['building:levels'])*3.2)||9));mapBlds.push({pts:pts.slice(),t,h});
   const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))),{depth:h,bevelEnabled:false});
   g.rotateX(-Math.PI/2);
   P.push(g.attributes.position.array);N.push(g.attributes.normal.array);
   E.push(new THREE.EdgesGeometry(g,25).attributes.position.array);nb++}catch(e){}}
  else if(t.highway){mapRoads.push({pts,name:t['name:en']||t.name||''});for(let i=0;i<pts.length-1;i++)S.push(pts[i][0],0,-pts[i][1],pts[i+1][0],0,-pts[i+1][1]);nr++}}
 const cat=a=>{const o=new Float32Array(a.reduce((s,x)=>s+x.length,0));let k=0;for(const x of a){o.set(x,k);k+=x.length}return o};
 const add=(pos,nor,line)=>{if(!pos.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));if(nor)g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  const m=line?new THREE.LineSegments(g,mk3(true)):new THREE.Mesh(g,mk3(false));m.frustumCulled=false;world.add(m);mapObjs.push(m)};
 add(cat(P),cat(N),false);add(cat(E),null,true);add(new Float32Array(S),null,true);
 $('mst').textContent=nb+' bldg, '+nr+' roads';makeLabels();mmDirty=true;setLoad('Done: '+nb+' buildings',1);setTimeout(()=>setLoad(null),1500)}
$('bld').onchange=e=>{world.visible=e.target.value==='1'};
let ldT=0,ldI=0;
function ease(a,b,tau,txt){clearInterval(ldI);const t0=performance.now(),tick=()=>setLoad(txt,a+(b-a)*(1-Math.exp(-(performance.now()-t0)/1000/tau)),false,true);tick();ldI=setInterval(tick,150)}
let mmBig=false,mmS=120,mmR=90,mmDirty=true,off=[0,0],fine=[0,0],eyeH=1.6,focal=26,mz=1,dbgT=0,lc=0,camS=null,fpsOn=true,fpsN=0,fpsT=0,selName='',mapTry=0,paused=false,skyIv=250,mapRad=350,expo=1,stabOn=false,stabA=50,lT=0,watchId=null,mapT=0,org={lat:0,lon:0},mapBlds=[],mapRoads=[],lblObjs=[],gpsAcc=0;
const dpr=Math.min(devicePixelRatio||1,2),mmBase=document.createElement('canvas');
function applyOff(){world.position.set(-(off[0]+fine[0]),-eyeH,off[1]+fine[1])}
function mmSize(){mmS=mmBig?Math.round(Math.min(innerWidth*.86,innerHeight*.5)):120;mmR=(mmBig?160:90)/mz;const m=$('mm');m.width=m.height=mmS*dpr;m.style.width=m.style.height=mmS+'px';$('mmb').style.display=mmBig?'block':'none';document.body.classList.toggle('mapbig',mmBig);mmDirty=true}
function drawBase(){
 const S=mmS*dpr,g=mmBase.getContext('2d'),k=S/2/mmR,X=x=>S/2+(x-off[0]-fine[0])*k,Y=y=>S/2-(y-off[1]-fine[1])*k;
 mmBase.width=mmBase.height=S;g.lineJoin='round';g.strokeStyle='#5d7299';g.lineWidth=Math.max(1,dpr*1.3);
 for(const r of mapRoads){g.beginPath();r.pts.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.stroke()}
 g.fillStyle='rgba(130,150,190,.35)';g.strokeStyle='#a9bde0';g.lineWidth=dpr;
 for(const b of mapBlds){g.beginPath();b.pts.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath();g.fill();g.stroke()}
 g.strokeStyle='rgba(255,200,80,.9)';g.lineWidth=dpr*1.5;g.beginPath();g.arc(X(0),Y(0),Math.max(3*dpr,gpsAcc*k),0,7);g.stroke();
 if(mmBig){g.font='600 '+(10*dpr)+'px system-ui';g.textAlign='center';g.lineWidth=3*dpr;g.strokeStyle='rgba(0,0,0,.8)';const seen={};
  for(const r of mapRoads)if(r.name&&!seen[r.name]){seen[r.name]=1;const p=r.pts[r.pts.length>>1];g.fillStyle='#9fd0ff';g.strokeText(r.name,X(p[0]),Y(p[1]));g.fillText(r.name,X(p[0]),Y(p[1]))}
  for(const b of mapBlds)if(b.txt){g.fillStyle='#ffe9a8';g.strokeText(b.txt,X(b.cx),Y(b.cy));g.fillText(b.txt,X(b.cx),Y(b.cy))}}}
function updateMap(hd){
 $('cw').style.bottom=($('bar').offsetHeight+10)+'px';
 if(mmDirty){drawBase();mmDirty=false}
 const S=mmS*dpr,g=$('mm').getContext('2d'),L=S*.2,hf=Math.min(85,Math.atan(Math.tan(camera.fov*D/2)*camera.aspect)/D);
 g.clearRect(0,0,S,S);g.drawImage(mmBase,0,0);g.save();g.translate(S/2,S/2);g.rotate(hd*D);
 g.fillStyle='rgba(127,178,255,.35)';g.beginPath();g.moveTo(0,0);g.arc(0,0,L*1.5,-Math.PI/2-hf*D,-Math.PI/2+hf*D);g.closePath();g.fill();
 g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=dpr;g.beginPath();g.moveTo(0,-L*.6);g.lineTo(L*.2,L*.15);g.lineTo(0,0);g.lineTo(-L*.2,L*.15);g.closePath();g.fill();g.stroke();g.restore();
 g.fillStyle='#ff6b6b';g.font='700 '+(11*dpr)+'px system-ui';g.textAlign='center';g.fillText('N',S/2,12*dpr);
 $('cwt').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(hd/45)%8]+' '+hd.toFixed(0)+'°'+(mmBig?' · tap the map to place yourself':'')}
function lab(text,col){const c=document.createElement('canvas');c.width=512;c.height=64;const g=c.getContext('2d');
 g.font='600 36px system-ui';const w=g.measureText(text).width;if(w>496)g.font='600 '+Math.floor(36*496/w)+'px system-ui';
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=8;g.strokeStyle='rgba(0,0,0,.8)';g.strokeText(text,256,32);g.fillStyle=col;g.fillText(text,256,32);
 return new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}))}
function addLbl(text,col,x,y,z){const s=lab(text,col);s.position.set(x,y,z);s.renderOrder=2;world.add(s);lblObjs.push(s)}
function makeLabels(){
 for(const b of mapBlds){let sx=0,sy=0;for(const p of b.pts){sx+=p[0];sy+=p[1]}b.cx=sx/b.pts.length;b.cy=sy/b.pts.length;
  const t=b.t,nm=t['name:en']||t.name||'',hn=t['addr:housenumber']||'';
  b.txt=nm?(hn?nm+' '+hn:nm):(hn?hn+(t['addr:street']?' '+t['addr:street']:''):'')}
 const bl=mapBlds.filter(b=>b.txt).sort((a,b)=>Math.hypot(a.cx,a.cy)-Math.hypot(b.cx,b.cy)).slice(0,40),rm={};
 for(const r of mapRoads){if(!r.name)continue;const p=r.pts[r.pts.length>>1],d=Math.hypot(p[0],p[1]);if(!rm[r.name]||d<rm[r.name].d)rm[r.name]={d,x:p[0],y:p[1]}}
 for(const b of bl)addLbl(b.txt,'#ffe9a8',b.cx,b.h+2.5,-b.cy);
 for(const v of Object.entries(rm).sort((a,b)=>a[1].d-b[1].d).slice(0,25))addLbl(v[0],'#9fd0ff',v[1].x,.6,-v[1].y)}
function updateLbl(){
 const ppd=innerHeight/camera.fov,wp=world.position;
 for(const s of lblObjs){const p=s.position,d=Math.hypot(p.x+wp.x,p.y+wp.y,p.z+wp.z);
  s.visible=d>occ.uMin.value*.8&&d<300;if(!s.visible)continue;
  const w=2*d*Math.tan(110/ppd*D/2);s.scale.set(w,w/8,1)}}
$('mm').addEventListener('pointerdown',e=>{
 if(!mmBig){mmBig=true;mmSize();return}
 const r=$('mm').getBoundingClientRect(),k=mmS/2/mmR;
 off=[off[0]+fine[0]+(e.clientX-r.left-mmS/2)/k,off[1]+fine[1]-(e.clientY-r.top-mmS/2)/k];fine=[0,0];fineUI();applyOff();mmDirty=true});
$('mmx').onclick=()=>{mmBig=false;mmSize()};
$('mmr').onclick=()=>{off=[0,0];fine=[0,0];fineUI();applyOff();mmDirty=true};
function fineUI(){$('fx').value=0;$('fy').value=0;$('fxv').textContent=$('fyv').textContent='0.0 m'}
$('fx').oninput=e=>{fine[0]=e.target.value/10;$('fxv').textContent=fine[0].toFixed(1)+' m';applyOff();mmDirty=true};
$('fy').oninput=e=>{fine[1]=e.target.value/10;$('fyv').textContent=fine[1].toFixed(1)+' m';applyOff();mmDirty=true};
$('flr').oninput=e=>{eyeH=+e.target.value;$('flv').textContent=eyeH.toFixed(1)+' m';applyOff()};
$('mzi').onclick=()=>{mz=Math.min(8,mz*1.5);mmSize()};$('mzo').onclick=()=>{mz=Math.max(.4,mz/1.5);mmSize()};
$('mm').addEventListener('wheel',e=>{e.preventDefault();mz=Math.min(8,Math.max(.4,mz*Math.exp(-e.deltaY*.002)));mmSize()},{passive:false});
$('fl').oninput=e=>{focal=+e.target.value;$('flb').textContent=focal+' mm';setZoom(zoom)};
$('camsel').onchange=async e=>{const v=$('cam');
 if(e.target.value==='1'){try{camS=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});v.srcObject=camS;v.style.display='block';$('c').style.opacity=$('cop').value/100}catch(err){setLoad('Camera blocked ('+err.name+'). Allow Camera in Chrome site settings.',1,true);e.target.value='0'}}
 else{if(camS)camS.getTracks().forEach(t=>t.stop());camS=null;v.style.display='none';$('c').style.opacity=1}};
$('cop').oninput=e=>{if(camS)$('c').style.opacity=e.target.value/100};
$('fpss').onchange=e=>{fpsOn=e.target.value==='1';$('fps').style.display=fpsOn?'block':'none'};
$('lh').onclick=()=>{const l=$('list'),h=l.style.display!=='none';l.style.display=h?'none':'';$('sq').style.display=h?'none':'';$('lh').textContent=(h?'▸':'▾')+' Sky'};
const fmtEta=ms=>{const m=Math.round(ms/60000);return m>=2880?Math.round(m/1440)+' d':m>=60?Math.floor(m/60)+'h '+(m%60)+'m':m+'m'};
const moonO=objs.find(o=>o.name==='Moon'),sunO=objs.find(o=>o.name==='Sun'),sat=objs.find(o=>o.name==='Saturn');
const moonC=document.createElement('canvas');moonC.width=moonC.height=128;const moonT=new THREE.CanvasTexture(moonC);moonO.m.material.map=moonT;moonO.m.material.color.set('#ffffff');moonO.m.material.needsUpdate=true;
function moonUpdate(d){
 const th=Astronomy.MoonPhase(d)*D,k=(1-Math.cos(th))/2,g=moonC.getContext('2d'),R0=16;
 g.clearRect(0,0,128,128);
 const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,'+(.5*k)+')');gr.addColorStop(.3,'rgba(255,255,255,'+(.3*k)+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
 g.fillStyle='rgba(95,100,115,.45)';g.beginPath();g.arc(64,64,R0,0,7);g.fill();
 g.fillStyle='#f6f2e4';g.beginPath();g.arc(64,64,R0,-Math.PI/2,Math.PI/2,false);g.ellipse(64,64,R0*Math.abs(Math.cos(th)),R0,0,Math.PI/2,-Math.PI/2,Math.cos(th)>0);g.fill();
 moonT.needsUpdate=true}
function moonRot(){const m=moonO.grp.position.clone().normalize(),s=sunO.grp.position.clone().normalize();s.addScaledVector(m,-s.dot(m)).applyQuaternion(qInv.copy(camera.quaternion).invert());moonO.m.material.rotation=Math.atan2(s.y,s.x)}
const ringC=document.createElement('canvas');ringC.width=ringC.height=128;const ringT=new THREE.CanvasTexture(ringC);
sat.ring=new THREE.Sprite(new THREE.SpriteMaterial({map:ringT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sat.grp.add(sat.ring);
let ringTilt=99;const satPole=new THREE.Vector3(0,1,0);
function ringDraw(tl){const g=ringC.getContext('2d'),b=Math.max(.05,Math.abs(Math.sin(tl*D)));g.clearRect(0,0,128,128);g.fillStyle='rgba(235,215,160,.85)';g.beginPath();g.ellipse(64,64,62,62*b,0,0,7);g.moveTo(100,64);g.ellipse(64,64,36,36*b,0,0,7);g.fill('evenodd');ringT.needsUpdate=true}
function ringUpdate(d,obs){try{const t=Astronomy.Illumination('Saturn',d).ring_tilt;if(Math.abs(t-ringTilt)>.2){ringTilt=t;ringDraw(t)}
 const ax=Astronomy.RotationAxis('Saturn',d),h=Astronomy.Horizon(d,obs,ax.ra,ax.dec,'normal');satPole.copy(dirOf(h.azimuth*D,h.altitude*D))}catch(e){if(ringTilt===99){ringTilt=20;ringDraw(20)}}}
function ringRot(){const s=sat.grp.position.clone().normalize(),p=satPole.clone();p.addScaledVector(s,-p.dot(s)).applyQuaternion(qInv.copy(camera.quaternion).invert());sat.ring.material.rotation=Math.atan2(p.y,p.x)-Math.PI/2}
const TN=61;let trWin=6,trT0=0,trLast=0,trLoc='';
const trails=objs.filter(o=>!o.kepler).map(o=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(TN*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(TN*3),3));
 const l=new THREE.Line(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));l.frustumCulled=false;l.visible=false;scene.add(l);return{o,l,c:new THREE.Color(o.col)}});
function trailPos(d){
 const obs=new Astronomy.Observer(lat,lon,0),W=trWin*3600e3;
 for(const tr of trails){const p=tr.l.geometry.attributes.position.array;
  for(let i=0;i<TN;i++){const t=new Date(d.getTime()-W+2*W*i/(TN-1)),eq=tr.o.kepler?dwarfEquator(tr.o.kepler,t):Astronomy.Equator(tr.o.name,t,obs,true,true),h=Astronomy.Horizon(t,obs,eq.ra,eq.dec,'normal'),v=dirOf(h.azimuth*D,h.altitude*D).multiplyScalar(R*.99);p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z}
  tr.l.geometry.attributes.position.needsUpdate=true}
 trT0=d.getTime()}
function trailUpdate(){
 if(!trWin){for(const tr of trails)tr.l.visible=false;return}
 const W=trWin*3600e3;
 if((Math.abs(simTime-trT0)>W/6||trLoc!==lat+','+lon)&&performance.now()-trLast>400){trailPos(new Date(simTime));trLoc=lat+','+lon;trLast=performance.now()}
 for(const tr of trails){tr.l.visible=true;const c=tr.l.geometry.attributes.color.array;
  for(let i=0;i<TN;i++){const dt=trT0-W+2*W*i/(TN-1)-simTime,pa=tr.l.geometry.attributes.position.array,bd=tr.o.grp.position,an=Math.acos(Math.max(-1,Math.min(1,(pa[i*3]*bd.x+pa[i*3+1]*bd.y+pa[i*3+2]*bd.z)/(R*R*.99)))),g0=Math.max((tr.o.dsp||tr.o.ang)*(tr.o.ring?1.3:.65),.012*camera.fov)*D,gx=Math.max(0,Math.min(1,(an-g0)/(Math.max(.05*camera.fov,g0/D*.6)*D))),f=Math.pow(Math.max(0,1-Math.abs(dt)/W),2.2)*(dt>0?.12:1)*gx*gx*(3-2*gx);c[i*3]=tr.c.r*f;c[i*3+1]=tr.c.g*f;c[i*3+2]=tr.c.b*f}
  tr.l.geometry.attributes.color.needsUpdate=true}}
$('trs').onchange=e=>{trWin=+e.target.value;trT0=0;trLast=0};
$('list').onclick=e=>{const n=e.target.closest('[data-n]');if(!n)return;const k=n.dataset.n;selName=selName===k?'':k;lT=0;updateSky()};
$('setx').onclick=()=>$('set').classList.remove('open');
$('dtA').onclick=()=>{const v=$('dtv').value;if(v)simTime=new Date(v).getTime()};
$('locA').onclick=()=>{const a=parseFloat($('lav').value),b=parseFloat($('lov').value);if(isNaN(a)||isNaN(b)||Math.abs(a)>90||Math.abs(b)>180)return;lat=a;lon=b;located=true;gpsAcc=0;lastGeo='manual';updateSky();geocode();loadMap()};
$('locm').onchange=e=>{if(watchId!==null){navigator.geolocation.clearWatch(watchId);watchId=null}
 if(e.target.value==='dyn'&&navigator.geolocation)watchId=navigator.geolocation.watchPosition(p=>{lat=p.coords.latitude;lon=p.coords.longitude;gpsAcc=p.coords.accuracy;located=true;lastGeo='ok ±'+Math.round(gpsAcc)+'m (live)';loadMap();updateSky()},er=>{lastGeo='error '+er.code+': '+er.message},{enableHighAccuracy:true,maximumAge:0})};
$('stb').onchange=e=>{stabOn=e.target.value==='1'};$('sta').oninput=e=>{stabA=+e.target.value};
$('expo').oninput=e=>{expo=+e.target.value;skyColor();applySizes()};
$('skyiv').onchange=e=>{skyIv=+e.target.value};
$('rq').onchange=e=>{renderer.setPixelRatio(+e.target.value);resize()};
$('mapr').oninput=e=>{mapRad=+e.target.value;$('maprv').textContent=mapRad+' m';clearTimeout(mapT);mapT=setTimeout(()=>{if(located){mapKey='';loadMap()}},600)};
$('pz').onclick=()=>{paused=!paused;$('pz').textContent=paused?'▶ Resume':'⏸ Pause'};
$('sq').oninput=()=>{lT=0;updateSky()};
const PER={Mercury:87.97,Venus:224.7,Mars:686.98,Ceres:1681.214,Jupiter:4332.6,Saturn:10759,Uranus:30688,Neptune:60182,Pluto:90560,Haumea:102704.6475,Makemake:111675.1875,Eris:204516.6605,Moon:27.32},ON=96;
const orbs=Object.keys(PER).map(n=>{const o=objs.find(x=>x.name===n),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(ON*3),3));
 const l=new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:o.col,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));l.frustumCulled=false;l.visible=false;scene.add(l);return{o,l,ra:new Float32Array(ON),dec:new Float32Array(ON)}});
let orbOn=false,orbT0=-1e18,orbH=0;
function orbRD(d){const rot=Astronomy.Rotation_EQJ_EQD(d),ea=Astronomy.HelioVector('Earth',d);
 for(const ob of orbs){const P=PER[ob.o.name]*864e5;
  for(let i=0;i<ON;i++){const t=new Date(d.getTime()+P*i/ON);let v;
   if(ob.o.name==='Moon')v=Astronomy.GeoMoon(t);else{const h=ob.o.kepler?dwarfHelioVector(ob.o.kepler,t):Astronomy.HelioVector(ob.o.name,t);v=new Astronomy.Vector(h.x-ea.x,h.y-ea.y,h.z-ea.z,h.t)}
   const e=Astronomy.EquatorFromVector(Astronomy.RotateVector(rot,v));ob.ra[i]=e.ra;ob.dec[i]=e.dec}}
 orbT0=d.getTime()}
function orbUpdate(){
 if(!orbOn){for(const ob of orbs)ob.l.visible=false;return}
 const now=performance.now();if(now-orbH<500)return;orbH=now;
 const d=new Date(simTime),obs=new Astronomy.Observer(lat,lon,0);
 if(Math.abs(simTime-orbT0)>864e5)orbRD(d);
 for(const ob of orbs){ob.l.visible=true;const p=ob.l.geometry.attributes.position.array;
  for(let i=0;i<ON;i++){const h=Astronomy.Horizon(d,obs,ob.ra[i],ob.dec[i],'normal'),v=dirOf(h.azimuth*D,h.altitude*D).multiplyScalar(R*.985);p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z}
  ob.l.geometry.attributes.position.needsUpdate=true}}
$('orb').onchange=e=>{orbOn=e.target.value==='1';orbH=0;orbT0=-1e18};
const STARS=[['Sirius',6.7525,-16.7161,-1.46],['Canopus',6.3992,-52.6957,-.74],['Arcturus',14.261,19.1824,-.05],['Rigil Kentaurus',14.66,-60.834,-.01],['Vega',18.6156,38.7837,.03],['Capella',5.2782,45.998,.08],['Rigel',5.2423,-8.2016,.13],['Procyon',7.655,5.225,.34],['Betelgeuse',5.9195,7.4071,.5],['Achernar',1.6286,-57.2367,.46],['Hadar',14.0637,-60.373,.61],['Altair',19.8464,8.8683,.76],['Acrux',12.4433,-63.0991,.76],['Aldebaran',4.5987,16.5093,.85],['Antares',16.4901,-26.432,1.09],['Spica',13.4199,-11.1613,.98],['Pollux',7.7553,28.0262,1.14],['Fomalhaut',22.9608,-29.6222,1.16],['Deneb',20.6905,45.2803,1.25],['Mimosa',12.7954,-59.6888,1.25],['Regulus',10.1395,11.9672,1.35],['Castor',7.5767,31.8883,1.58],['Gacrux',12.5194,-57.1132,1.64],['Bellatrix',5.4189,6.3497,1.64],['Alnilam',5.6036,-1.2019,1.69],['Alnitak',5.6793,-1.9426,1.77],['Mintaka',5.5334,-.2991,2.23],['Saiph',5.7959,-9.6696,2.06],['Dubhe',11.0621,61.751,1.79],['Merak',11.0307,56.3824,2.37],['Phecda',11.8972,53.6948,2.44],['Megrez',12.2571,57.0326,3.31],['Alioth',12.9005,55.9598,1.77],['Mizar',13.3988,54.9254,2.04],['Alkaid',13.7923,49.3133,1.86],['Polaris',2.5303,89.2641,1.98],['Proxima Centauri',14.4953,-62.6795,1.9],['Shaula',17.5601,-37.1038,1.62],['Caph',.153,59.1498,2.27],['Schedar',.6751,56.5373,2.24],['Gamma Cassiopeiae',.9451,60.7167,2.47],['Ruchbah',1.4303,60.2353,2.68],['Segin',1.9066,63.6701,3.38],['Sadr',20.3705,40.2567,2.23],['Albireo',19.512,27.9597,3.18],['Gienah',20.7702,33.9703,2.48],['Delta Cygni',19.7496,45.1308,2.87],['Dschubba',16.0056,-22.6217,2.29],['Graffias',16.0907,-19.8054,2.62],['Sargas',17.6219,-42.9978,1.86],['Algieba',10.3329,19.8415,2.28],['Denebola',11.8177,14.572,2.14],['Zosma',11.2351,20.5236,2.56],['Imai',12.2524,-58.7489,2.8],['Andromeda Galaxy',.7123,41.269,3.4]];
const CL=[[8,23],[8,25],[23,26],[26,24],[24,25],[25,27],[26,6],[28,29],[29,30],[30,31],[31,28],[31,32],[32,33],[33,34],[38,39],[39,40],[40,41],[41,42],[12,22],[19,53],[18,43],[43,44],[46,43],[43,45],[48,47],[47,14],[14,49],[49,37],[20,50],[50,52],[52,51]];
const NS=STARS.length,sPos=new Float32Array(NS*3),sCol=new Float32Array(NS*3),cPos=new Float32Array(CL.length*6),sRA=new Float32Array(NS),sDec=new Float32Array(NS),sV=STARS.map(()=>new THREE.Vector3());
let starT0=-1e18,stOn=true;
const starTargets=STARS.map((s,i)=>({name:s[0],grp:{position:sV[i]},col:'#cfe2ff',alt:-90,big:false,isStar:true}));
STARS.forEach((s,i)=>{const b=Math.max(.28,Math.min(1,1-(s[3]+1.5)*.17));sCol[i*3]=b;sCol[i*3+1]=b;sCol[i*3+2]=Math.min(1,b*1.05)});
const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sPos,3));sg.setAttribute('color',new THREE.BufferAttribute(sCol,3));
const starMat=new THREE.PointsMaterial({size:3.5,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),starPts=new THREE.Points(sg,starMat);starPts.frustumCulled=false;scene.add(starPts);
const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.BufferAttribute(cPos,3));
const conMat=new THREE.LineBasicMaterial({color:0x5d7bb8,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}),conL=new THREE.LineSegments(cg,conMat);conL.frustumCulled=false;scene.add(conL);
const andC=document.createElement('canvas');andC.width=andC.height=128;{const g=andC.getContext('2d');g.translate(64,64);g.rotate(-.6);g.scale(1,.3);const gr=g.createRadialGradient(0,0,0,0,0,62);gr.addColorStop(0,'rgba(255,240,215,.95)');gr.addColorStop(.35,'rgba(200,215,255,.45)');gr.addColorStop(1,'rgba(150,170,255,0)');g.fillStyle=gr;g.fillRect(-64,-64,128,128)}
const andM=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(andC),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));andM.scale.set(8,8,1);scene.add(andM);
const starLbl=STARS.map(s=>{if(!(s[3]<1.4||['Polaris','Proxima Centauri','Andromeda Galaxy'].includes(s[0])))return null;const l=lab(s[0],'#cfe2ff');l.renderOrder=1;scene.add(l);return l});
function starRD(d){const rot=Astronomy.Rotation_EQJ_EQD(d);STARS.forEach((s,i)=>{const e=Astronomy.EquatorFromVector(Astronomy.RotateVector(rot,Astronomy.VectorFromSphere(new Astronomy.Spherical(s[2],s[1]*15,1),d)));sRA[i]=e.ra;sDec[i]=e.dec});starT0=d.getTime()}
function starUpdate(d,obs){
 if(Math.abs(simTime-starT0)>864e5)starRD(d);
 const dy=Math.max(0,Math.min(1,(sunAlt+6)/12));starMat.opacity=1-dy;conMat.opacity=.5*(1-dy);andM.material.opacity=.85*(1-dy);
 STARS.forEach((s,i)=>{const h=Astronomy.Horizon(d,obs,sRA[i],sDec[i],'normal'),v=sV[i].copy(dirOf(h.azimuth*D,h.altitude*D)).multiplyScalar(R*.995);starTargets[i].alt=h.altitude;sPos[i*3]=v.x;sPos[i*3+1]=v.y;sPos[i*3+2]=v.z});
 sg.attributes.position.needsUpdate=true;
 CL.forEach((c,k)=>{cPos.set([sPos[c[0]*3],sPos[c[0]*3+1],sPos[c[0]*3+2],sPos[c[1]*3],sPos[c[1]*3+1],sPos[c[1]*3+2]],k*6)});cg.attributes.position.needsUpdate=true;
 andM.position.copy(sV[NS-1])}
function starLblUpdate(){
 const ppd=innerHeight/camera.fov,lw=2*R*Math.tan(90/ppd*D/2);
 starLbl.forEach((l,i)=>{if(!l)return;l.visible=stOn;l.material.opacity=starMat.opacity;l.scale.set(lw,lw/8,1);l.position.copy(sV[i]);l.position.y-=lw*.09});
 andM.visible=stOn;const aw=2*R*Math.tan(Math.max(3.2,1.2*3*(1/ppd))*D/2);andM.scale.set(aw,aw,1)}
$('sts').onchange=e=>{stOn=e.target.value==='1';starPts.visible=stOn};
$('cns').onchange=e=>{conL.visible=e.target.value==='1'};
function starRows(q){let h='';const L=STARS.filter(s=>s[0]!=='Andromeda Galaxy'&&(q?s[0].toLowerCase().includes(q):(s[3]<1.4||s[0]==='Polaris'||s[0]==='Proxima Centauri'))).sort((a,b)=>a[3]-b[3]);
 if(L.length)h+='<span class="nd">● Stars</span>\n'+L.map(s=>'<span data-n="'+s[0]+'"'+(selName===s[0]?' class="sel"':'')+'>  └ ✦ '+s[0]+'</span>\n').join('');
 if(!q||'andromeda galaxy m31'.includes(q))h+='<span class="nd">● Galaxies</span>\n<span data-n="Andromeda Galaxy"'+(selName==='Andromeda Galaxy'?' class="sel"':'')+'>  └ ✦ Andromeda Galaxy</span>\n';return h}
addEventListener('resize',()=>setZoom(zoom));
const TREE=[['Sun',0],['Mercury',1],['Venus',1],['Earth',1],['Moon',2],['Mars',1],['Ceres',1],['Jupiter',1],['Io',2],['Europa',2],['Ganymede',2],['Callisto',2],['Saturn',1],['Uranus',1],['Neptune',1],['Pluto',1],['Haumea',1],['Makemake',1],['Eris',1]];
const fmtP=(ms,p)=>{if(!(ms>=0))return '';let s=ms/1000;const d=Math.floor(s/86400);s-=d*86400;const h=Math.floor(s/3600);s-=h*3600;const m=Math.floor(s/60);s-=m*60;return (d?d+'d ':'')+(h||d?h+'h ':'')+(m||h||d?m+'m ':'')+(p?s.toFixed(3):Math.floor(s))+'s'};
function treeHTML(){const q=$('sq').value.toLowerCase();let h='';
 for(const [n,dp] of TREE){if(q&&!n.toLowerCase().includes(q))continue;const o=objs.find(x=>x.name===n)||moonObjs.find(x=>x.name===n),pre=(q?'':dp?'  '.repeat(dp-1)+'└ ':'');
  if(!o){h+='<span class="nd">'+pre+'● '+n+'</span>\n';continue}
  h+='<span data-n="'+n+'"'+(n===selName?' class="sel"':'')+'>'+pre+'<i style="color:'+o.col+'">'+(o.alt>0?'●':'○')+'</i> '+n+(o.st?' <em>'+o.st+'</em>':'')+'</span>\n'}
 h+=starRows(q);return h}
function drawLabel(o,t2){const c=o.l.material.map.image,g=c.getContext('2d');c.width=256;c.height=96;g.clearRect(0,0,256,96);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='rgba(0,0,0,.85)';
 g.font='600 38px system-ui';g.lineWidth=8;g.strokeText(o.name,128,t2?30:48);g.fillStyle=o.col;g.fillText(o.name,128,t2?30:48);
 if(t2){let f=26;g.font='500 26px system-ui';while(g.measureText(t2).width>246&&f>12){f-=2;g.font='500 '+f+'px system-ui'}g.lineWidth=6;g.strokeText(t2,128,70);g.fillStyle='#cfe2ff';g.fillText(t2,128,70)}
 o.l.material.map.needsUpdate=true}
for(const o of objs)drawLabel(o,'');
function updLabels(){for(const o of objs){const t=(o.alt<=0&&o.ev&&o.ev.k===1&&isFinite(o.ev.t))?'rises in '+fmtP(o.ev.t-simTime,false):'';if(o._lt!==t){o._lt=t;drawLabel(o,t)}}}
// Eclipse ephemeris searches can take long enough to block mobile rendering.
const ECLIPSE_WORKER_CODE=`importScripts('https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js');
onmessage=function(ev){var d=ev.data;try{var now=d.now,date=new Date(now),obs=new Astronomy.Observer(d.lat,d.lon,0),fd=function(x){return x.toLocaleDateString([],{year:'numeric',month:'short',day:'numeric'})},ft=function(x){return x.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})},c;
if(d.name==='Sun'){var g=Astronomy.SearchGlobalSolarEclipse(date),gp=g.peak.date,e=Astronomy.SearchLocalSolarEclipse(date,obs),p=e.peak.time.date;c={t:Math.min(gp.getTime(),p.getTime()),s:['next solar eclipse (anywhere): '+fd(gp)+' · '+g.kind,'next one here: '+fd(p)+' '+ft(p)+' · '+e.kind+(e.peak.altitude<0?' (Sun below horizon)':'')]};}
else{var e=Astronomy.SearchLunarEclipse(date),p=e.peak.date;c={t:p.getTime(),s:['next lunar eclipse: '+fd(p)+' '+ft(p)+' · '+e.kind,'']};}
postMessage({id:d.id,name:d.name,loc:d.loc,result:c});
}catch(err){postMessage({id:d.id,name:d.name,loc:d.loc,error:String(err&&err.message||err)});}};`;
let eclipseWorker=null,eclipseWorkerFailed=false,eclSeq=0,eclPending={};
function getEclipseWorker(){if(eclipseWorker||eclipseWorkerFailed)return eclipseWorker;try{const u=URL.createObjectURL(new Blob([ECLIPSE_WORKER_CODE],{type:'text/javascript'}));eclipseWorker=new Worker(u);eclipseWorker.onmessage=e=>{const d=e.data;if(!d||!eclPending[d.id])return;delete eclPending[d.id];const key=d.name+'2',old=eclC[key];if(old&&old.id===d.id)eclC[key]=d.error?{t:Infinity,t0:old.t0,loc:d.loc,s:['eclipse data unavailable','']}:{...d.result,t0:old.t0,loc:d.loc};};eclipseWorker.onerror=()=>{eclipseWorkerFailed=true;eclipseWorker=null;for(const id in eclPending){const key=Object.keys(eclC).find(k=>eclC[k].id===+id);if(key)eclC[key]={t:Infinity,t0:eclC[key].t0,loc:eclC[key].loc,pending:false,s:['Eclipse details unavailable in this browser','']};delete eclPending[id]}};return eclipseWorker}catch(e){eclipseWorkerFailed=true;return null}}
function eclipse2(o){const k=o.name,now=simTime,lk=lat+','+lon,key=k+'2';let c=eclC[key];
 if(!c||(!c.pending&&(now>=c.t||now<c.t0||c.loc!==lk))){const id=++eclSeq;c={id,pending:true,t:Infinity,t0:now,loc:lk,s:['Calculating eclipse details…','']};eclC[key]=c;const w=getEclipseWorker();if(w){eclPending[id]=true;w.postMessage({id,name:k,now,lat,lon,loc:lk})}else{c.pending=false;c.s=['Eclipse details unavailable in this browser','']}}
 return c.s}
$('ic').innerHTML='';const icH=document.createElement('div');icH.style.cssText='font-size:15px;font-weight:700;margin-bottom:2px';$('ic').appendChild(icH);
const icN=[0,1,2,3,4,5,6,7].map(()=>{const d=document.createElement('div');$('ic').appendChild(d);return d});
const STAR_CLASS={
 'Sirius':'A1V · main-sequence star','Canopus':'A9 II · bright giant','Arcturus':'K1.5 III · red giant','Rigil Kentaurus':'G2V + K1V · Alpha Centauri binary','Vega':'A0V · main-sequence star','Capella':'G8 III + G0 III · giant binary','Rigel':'B8 Ia · blue supergiant','Procyon':'F5 IV–V · subgiant/main-sequence','Betelgeuse':'M1–M2 Ia–ab · red supergiant','Achernar':'B6 Vpe · rapidly rotating star','Hadar':'B1 III · blue giant','Altair':'A7 V · main-sequence star','Acrux':'B-type multiple star','Aldebaran':'K5 III · red giant','Antares':'M1.5 Iab · red supergiant','Spica':'B1 III–IV · blue giant','Pollux':'K0 III · orange giant','Fomalhaut':'A3 V · main-sequence star','Deneb':'A2 Ia · blue-white supergiant','Regulus':'B8 IVn · subgiant','Castor':'A-type multiple star','Polaris':'F7 Ib · yellow supergiant / Cepheid','Proxima Centauri':'M5.5 Ve · red dwarf','Sadr':'F8 Ib · supergiant','Albireo':'K-type + B-type binary','Andromeda Galaxy':'Spiral galaxy · Messier 31'};
function showStarInfo(st){
 const s=STARS[starTargets.indexOf(st)],ic=$('ic'),ra=s[1],rh=Math.floor(ra),rm=Math.floor((ra-rh)*60),rs=((ra-rh)*60-rm)*60,ad=Math.abs(s[2]),dd=Math.floor(ad),dm=Math.floor((ad-dd)*60),ds=((ad-dd)*60-dm)*60;
 const dec=(s[2]>=0?'+':'−')+dd+'° '+dm+'′ '+ds.toFixed(1)+'″';
 const type=s[0]==='Andromeda Galaxy'?'Galaxy · Messier 31':s[0]==='Proxima Centauri'?'Red dwarf star · Alpha Centauri system':'Star';
 const stellarClass=STAR_CLASS[s[0]]||(s[0]==='Proxima Centauri'?'M5.5 Ve · red dwarf':'Spectral classification not in this star catalog');
 const distance=s[0]==='Proxima Centauri'?'Distance: 4.246 light-years':s[0]==='Andromeda Galaxy'?'Distance: about 2.54 million light-years':'Distance: not included in the current catalogue';
 const W=innerWidth,H=innerHeight,th=Math.tan(camera.fov*D/2),asp=W/H,v=st.grp.position.clone().applyQuaternion(qInv.copy(camera.quaternion).invert()),depth=Math.abs(v.z)>1e-4?v.z:(v.z<0?-1e-4:1e-4),X=W/2+v.x/(-depth)/(th*asp)*W/2,Y=H/2-v.y/(-depth)/th*H/2;
 ic.style.display='block';ic.style.opacity='1';ic.style.backgroundColor='rgba(8,14,26,.2)';ic.style.border='1px solid rgba(170,200,255,.28)';ic.style.color='rgba(223,230,243,.84)';ic.style.transform='translate('+(X+14).toFixed(1)+'px,'+(Y-16).toFixed(1)+'px)';
 icH.style.color='rgba(207,226,255,.92)';icH.textContent=s[0];
 const lines=[type,stellarClass,'Apparent magnitude: '+s[3].toFixed(2),'Right ascension: '+rh+'h '+rm+'m '+rs.toFixed(1)+'s','Declination: '+dec,distance];
 lines.forEach((v,i)=>{const e=icN[i];if(e._t!==v){e.textContent=v;e._t=v}e.style.opacity='1';e.style.display='block'});
 for(let i=lines.length;i<icN.length;i++)icN[i].style.display='none';
}
const BODY_CLASS={Sun:'G2V · main-sequence star (yellow dwarf)',Moon:'Natural satellite of Earth',Mercury:'Terrestrial planet · rocky',Venus:'Terrestrial planet · rocky',Mars:'Terrestrial planet · rocky',Ceres:'Dwarf planet · main asteroid belt',Jupiter:'Gas giant · hydrogen/helium-rich',Saturn:'Gas giant · hydrogen/helium-rich',Uranus:'Ice giant · water/ammonia/methane-rich interior',Neptune:'Ice giant · water/ammonia/methane-rich interior',Pluto:'Dwarf planet · Kuiper Belt',Haumea:'Dwarf planet · rapidly rotating, elongated',Makemake:'Dwarf planet · Kuiper Belt',Eris:'Dwarf planet · scattered disc',Io:'Jupiter moon · volcanically active',Europa:'Jupiter moon · icy shell; subsurface ocean candidate',Ganymede:'Jupiter moon · largest moon in the Solar System',Callisto:'Jupiter moon · heavily cratered'};
function updateInfo2(){
 const ic=$('ic');for(const o of objs.concat(moonObjs))o.l.visible=true;updLabels();
 const starSel=starTargets.find(x=>x.name===selName);if(starSel){showStarInfo(starSel);return}
 if(zoom<1.5){ic.style.display='none';return}
 const cf=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);let best=null,ba=9;
 for(const o of objs.concat(moonObjs)){const a=Math.acos(Math.max(-1,Math.min(1,cf.dot(o.grp.position)/R)));if(a<ba){ba=a;best=o}}
 const lim=.2*camera.fov*D;if(!best||ba>lim){ic.style.display='none';return}
 const o=best,W=innerWidth,H=innerHeight,th=Math.tan(camera.fov*D/2),asp=W/H,v=o.grp.position.clone().applyQuaternion(qInv.copy(camera.quaternion).invert());
 const X=W/2+v.x/(-v.z)/(th*asp)*W/2,Y=H/2-v.y/(-v.z)/th*H/2,rp=(o.dsp||0)/2*(o.ring?2.34:o.big?1.7:1)*H/camera.fov,cl=Math.min(1,(1-ba/lim)*3),ho=ST(1.5,2.5,zoom)*cl;
 if(!o.cs){const c=new THREE.Color(o.col),f=k=>[c.r,c.g,c.b].map(x=>Math.round(255*Math.min(1,x*k))).join(',');o.cs={bg:'rgba('+f(.16)+',.2)',bd:'rgba('+f(1)+',.3)',hd:'rgba('+f(1)+',.92)',tx:'rgba('+[c.r,c.g,c.b].map(x=>Math.round(255*(.72+.28*x))).join(',')+',.84)'}}
 if(ic._o!==o){ic._o=o;ic.style.backgroundColor=o.cs.bg;ic.style.border='1px solid '+o.cs.bd;ic.style.color=o.cs.tx;icH.style.color=o.cs.hd;icH.textContent=o.name}
 ic.style.display='block';ic.style.opacity=ho.toFixed(2);
 const gap=16;
 ic.style.transform='translate('+(X+rp+gap).toFixed(1)+'px,'+(Y-16).toFixed(1)+'px)';
 const km=o.dist*149597870.7,ls=km/299792.458,ec=(o.name==='Sun'||o.name==='Moon')&&zoom>=3.5?eclipse2(o):['',''];
  const L=[o.ev&&isFinite(o.ev.t)?(o.ev.k===1?'rises in ':'sets in ')+fmtP(o.ev.t-simTime,true):'',BODY_CLASS[o.name]||'Celestial body',
  'distance '+(km>1e7?o.dist.toFixed(3)+' AU':Math.round(km).toLocaleString()+' km')+' · light '+(ls<120?ls.toFixed(1)+' s':ls<7200?(ls/60).toFixed(1)+' min':(ls/3600).toFixed(1)+' h'),
  'radius '+RKM[o.name].toLocaleString()+' km','mass '+MASS[o.name].toExponential(2).replace('e+',' × 10^')+' kg',
  'apparent size '+(o.ang<.1?(o.ang*3600).toFixed(1)+'″':o.ang.toFixed(2)+'°'),ec[0],(o.kepler?'orbit model: approximate two-body':ec[1])];
 const T=[[1.5,2.5],[2,3.5],[2.5,4.5],[3,5.5],[3.5,7],[4,8],[4,8],[4,8]];
 L.forEach((s,i)=>{const e=icN[i],range=T[i]||T[T.length-1],op=ST(range[0],range[1],zoom);if(e._t!==s){e.textContent=s;e._t=s}e.style.opacity=op.toFixed(2);e.style.display=op<.02||!s?'none':'block'})}
const MASS={Sun:1.989e30,Moon:7.342e22,Mercury:3.301e23,Venus:4.867e24,Mars:6.417e23,Ceres:9.38416e20,Jupiter:1.898e27,Saturn:5.683e26,Uranus:8.681e25,Neptune:1.024e26,Pluto:1.303e22,Haumea:4.006e21,Makemake:3.1e21,Eris:1.66e22,Io:8.9319e22,Europa:4.7998e22,Ganymede:1.4819e23,Callisto:1.0759e23};
const ST=(a,b,z)=>{const t=Math.max(0,Math.min(1,(z-a)/(b-a)));return t*t*(3-2*t)},icL=[0,1,2,3,4,5].map(()=>{const d=document.createElement('div');$('ic').appendChild(d);return d});
let eclC={};
function eclipse(o,obs){const k=o.name,now=simTime,lk=lat+','+lon;let c=eclC[k];
 if(!c||now>=c.t||now<c.t0||c.loc!==lk){const fd=x=>x.toLocaleDateString([],{year:'numeric',month:'short',day:'numeric'});
  try{if(k==='Sun'){const e=Astronomy.SearchLocalSolarEclipse(new Date(now),obs),p=e.peak.time.date;c={t:p.getTime(),t0:now,loc:lk,s:'next solar eclipse here: '+fd(p)+' · '+e.kind+(e.peak.altitude<0?' (Sun below horizon)':'')}}
  else{const e=Astronomy.SearchLunarEclipse(new Date(now)),p=e.peak.date;c={t:p.getTime(),t0:now,loc:lk,s:'next lunar eclipse: '+fd(p)+' · '+e.kind}}}
  catch(x){c={t:Infinity,t0:now,loc:lk,s:'eclipse data unavailable'}}eclC[k]=c}
 return c.s}
function updateInfo(){
 const ic=$('ic');if(zoom<2){ic.style.display='none';return}
 const cf=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);let best=null,ba=9;
 for(const o of objs){const a=Math.acos(Math.max(-1,Math.min(1,cf.dot(o.grp.position)/R)));if(a<ba){ba=a;best=o}}
 const lim=.2*camera.fov*D;if(!best||ba>lim){ic.style.display='none';return}
 const o=best,W=innerWidth,H=innerHeight,th=Math.tan(camera.fov*D/2),asp=W/H,v=o.grp.position.clone().applyQuaternion(qInv.copy(camera.quaternion).invert());
 const X=W/2+v.x/(-v.z)/(th*asp)*W/2,Y=H/2-v.y/(-v.z)/th*H/2,rp=(o.dsp||0)/2*H/camera.fov;
 ic.style.display='block';ic.style.opacity=Math.min(1,(1-ba/lim)*3).toFixed(2);
 ic.style.transform='translate('+Math.max(6,Math.min(W-236,X-115)).toFixed(0)+'px,'+Math.min(H-150,Y+rp+14).toFixed(0)+'px)';
 const km=o.dist*149597870.7,ls=km/299792.458;
 const L=[o.ev&&isFinite(o.ev.t)?(o.ev.k===1?'rises in ':'sets in ')+fmtEta(o.ev.t-simTime):'',
  'distance '+(km>1e7?o.dist.toFixed(3)+' AU':Math.round(km).toLocaleString()+' km')+' · light '+(ls<120?ls.toFixed(1)+' s':ls<7200?(ls/60).toFixed(1)+' min':(ls/3600).toFixed(1)+' h'),
  'radius '+RKM[o.name].toLocaleString()+' km','mass '+MASS[o.name].toExponential(2).replace('e+',' × 10^')+' kg',
  'apparent size '+(o.ang<.1?(o.ang*3600).toFixed(1)+'″':o.ang.toFixed(2)+'°'),
  (o.name==='Sun'||o.name==='Moon')&&zoom>=8?eclipse(o,new Astronomy.Observer(lat,lon,0)):''];
 const T=[[2,3.5],[3,5],[4,6.5],[5,8],[6,10],[8,12]];
 L.forEach((s,i)=>{const e=icL[i],op=ST(T[i][0],T[i][1],zoom);if(e._t!==s){e.textContent=s;e._t=s}e.style.opacity=op.toFixed(2);e.style.display=op<.02||!s?'none':'block'})}
addEventListener('resize',mmSize);mmSize();
function setLoad(t,f,err,keep){const e=$('ld');clearTimeout(ldT);if(!keep)clearInterval(ldI);if(t===null){e.style.display='none';return}
 e.style.display='block';e.className=(err?'err ':'')+(f==null?'sp':'');$('ldt').textContent=t+(f!=null&&f<1?' '+Math.round(f*100)+'%':'');$('ldb').style.width=f==null?'':Math.round(f*100)+'%';
 if(err)ldT=setTimeout(()=>setLoad(null),7000)}
async function readJson(r){
 if(!(r.body&&r.body.getReader))return r.json();
 const rd=r.body.getReader(),ch=[],tot=+r.headers.get('content-length')||0;let n=0;
 for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;setLoad('Downloading '+(n/1024).toFixed(0)+' KB',tot?.55+.25*Math.min(1,n/tot):.55+.25*n/(n+250000))}
 return JSON.parse(await new Blob(ch).text())}
function oldCompass(hd){
 $('cw').style.bottom=($('bar').offsetHeight+10)+'px';
 const hf=Math.min(85,Math.atan(Math.tan(camera.fov*D/2)*camera.aspect)/D),x=26*Math.sin(hf*D),y=-26*Math.cos(hf*D);
 $('cwf').setAttribute('d','M0 0L'+(-x).toFixed(1)+' '+y.toFixed(1)+'A26 26 0 0 1 '+x.toFixed(1)+' '+y.toFixed(1)+'Z');
 $('cwg').setAttribute('transform','rotate('+hd.toFixed(1)+')');
 $('cwt').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(hd/45)%8]+' '+hd.toFixed(0)+'°'}
$('mind').oninput=e=>{occ.uMin.value=+e.target.value;$('mdv').textContent=e.target.value+' m'};
const indBox=document.createElement('div');document.body.insertBefore(indBox,$('hud'));
for(const o of objs.concat(moonObjs,starTargets)){
 const d=document.createElement('div'),sz=o.big?26:o.isMoon?14:o.isStar?12:20;d.className='ind';
 d.innerHTML='<span class="ia"></span><span class="ib"></span><span class="nm">'+o.name+'</span>';
 d.children[1].style.cssText='width:'+sz+'px;height:'+sz+'px;left:'+(-sz/2)+'px;top:'+(-sz/2)+'px;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.8),'+o.col+' 55%,rgba(0,0,0,.65))';
 o.ind=d;o.ia=d.children[0];o.nm=d.children[2];o.nw=o.name.length*3.3;o.r=sz/2+9;indBox.appendChild(d)}
const qInv=new THREE.Quaternion(),vv=new THREE.Vector3();
function updateInd(){
 const W=innerWidth,H=innerHeight,m=34,tp=m+58,bt=$('bar').offsetHeight+m;
 const cx=W/2,cy=(tp+H-bt)/2,hw=W/2-m,hh=(H-tp-bt)/2;
 qInv.copy(camera.quaternion).invert();
 const th=Math.tan(camera.fov*D/2),asp=W/H;
 for(const o of objs.concat(moonObjs,starTargets)){
  const el=o.ind;
  if((o.isStar&&selName!==o.name)||(selName?o.name!==selName:o.alt<=0)){el.style.display='none';continue}
  vv.copy(o.grp.position).applyQuaternion(qInv);
  const len=vv.length(),front=vv.z<0;
  if(front&&Math.abs(vv.x/(-vv.z)/(th*asp))<=1&&Math.abs(vv.y/(-vv.z)/th)<=1){el.style.display='none';continue}
  const dl=Math.hypot(vv.x,vv.y),dx=dl>1e-6?vv.x/dl:0,dy=dl>1e-6?vv.y/dl:-1;
  const t=Math.min(hw/(Math.abs(dx)||1e-6),hh/(Math.abs(dy)||1e-6));
  const c=Math.max(0,1-Math.acos(Math.max(-1,Math.min(1,-vv.z/len)))/(Math.PI/2));
  el.style.display='block';const sl=o.name===selName;el.style.opacity=sl?(0.75+0.25*c).toFixed(2):(0.1+0.9*Math.pow(c,1.6)).toFixed(2);el.style.filter='brightness('+(sl?1.5+.6*c:0.6+1.0*c*c).toFixed(2)+')';
  el.style.transform='translate('+(cx+dx*t).toFixed(1)+'px,'+(cy-dy*t).toFixed(1)+'px) scale('+(sl?1.1+0.4*c:0.75+0.4*c).toFixed(2)+')';
  o.ia.style.transform='rotate('+(Math.atan2(-dy,dx)/D).toFixed(0)+'deg) translateX('+o.r+'px)';
  o.nm.style.transform='translate(-50%,-50%) translate('+(-dx*(14+o.nw)).toFixed(0)+'px,'+(dy*22).toFixed(0)+'px)'}}
const fmtSpd=s=>{const a=Math.abs(s);return (s<0?'−':'')+'×'+(a>=1e6?(a/1e6).toFixed(1)+'M':a>=1e3?(a/1e3).toFixed(1)+'k':a.toFixed(a<10?1:0))};
const KF=[[-18,'#04060d','#02030a'],[-12,'#101a3d','#050a1e'],[-6,'#5a4a8a','#141c44'],[-1,'#f08a45','#2f4a95'],[4,'#f6c27a','#4a82d0'],[12,'#a8d0f0','#3b86e0'],[90,'#b4dcf6','#2f7ad8']],cA=new THREE.Color(),cB=new THREE.Color();
function skyColor(){
 const a=Math.max(-18,Math.min(90,sunAlt));let i=1;while(i<KF.length-1&&a>KF[i][0])i++;
 const k0=KF[i-1],k1=KF[i],t=(a-k0[0])/(k1[0]-k0[0]);
 dome.material.uniforms.bot.value.set(k0[1]).lerp(cA.set(k1[1]),t);
 dome.material.uniforms.top.value.set(k0[2]).lerp(cB.set(k1[2]),t);
 const day=Math.max(0,Math.min(1,(sunAlt+6)/12));occ.uDay.value=day;atmU.uSunG.value=Math.max(0,Math.min(1,-sunAlt/4));atmU.uSunD.value.copy(sunO.grp.position).normalize();
 ground.material.color.set('#0b1018').lerp(cA.set('#3a4a3a'),day);
 const ex=Math.min(1,.4+.6*expo);for(const o of objs){const dm=o.alt<0?.55:1;if(o.name==='Sun'){o.m.material.opacity=dm*ex;continue}const op=(o.name==='Moon'?(1-.25*day)*ex:1-.93*day)*dm;o.m.material.opacity=op;if(o.ring)o.ring.material.opacity=op*.8;o.l.material.opacity=Math.max(op,.9)}}
function applySizes(){
 const ppd=innerHeight/camera.fov;
 for(const o of objs.concat(moonObjs)){
  const deg=sizeMode==='abs'?Math.max(o.ang,3/ppd):5.4*Math.pow(o.ang,0.3);
  const w=2*R*Math.tan(deg*D/2);o.dsp=deg;
  const s=o.big?w*(1+3*expo):w*2.2;o.m.scale.set(s,s,1);if(o.ring)o.ring.scale.set(2.34*w,2.34*w,1);
  const lw=2*R*Math.tan(110/ppd*D/2);o.l.scale.set(lw,lw*.375,1);o.l.position.y=-(w*(o.big?1.1:.7)+lw*.22)}}
function setZoom(z){zoom=Math.min(2500,Math.max(1,z));camera.fov=2*Math.atan(((innerHeight>=innerWidth?18:12)/focal)/zoom)/D;camera.updateProjectionMatrix();$('zm').value=Math.log(zoom)/Math.log(2500)*100;$('zv').textContent='×'+(zoom<10?zoom.toFixed(1):zoom.toFixed(0));applySizes()}
$('szm').onchange=e=>{sizeMode=e.target.value;applySizes()};
$('zm').oninput=e=>setZoom(Math.pow(2500,e.target.value/100));
const td=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
cv.addEventListener('touchstart',e=>{if(e.touches.length===2)pinch=td(e)},{passive:true});
cv.addEventListener('touchmove',e=>{if(e.touches.length===2&&pinch){const d=td(e);setZoom(zoom*d/pinch);pinch=d}},{passive:true});
cv.addEventListener('touchend',e=>{if(e.touches.length<2)pinch=0},{passive:true});
cv.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*0.001))},{passive:false});
$('gear').onclick=()=>$('set').classList.toggle('open');
$('al').onclick=()=>{const o=objs.find(x=>x.name===$('tgt').value);if(!o||!(haveA||haveR||dev))return;const p=o.grp.position;yawOff+=wrap(Math.atan2(p.x,-p.z)/D-hdT);snap=true};
$('rc').onclick=()=>{useSensors=true;$('mode').textContent='Mode: Sensors';snap=true;phiInit=false;if(sMode==='loc')hold=hdT;else yawOff=0};
$('dbgb').onclick=()=>{const d=$('dbg');d.style.display=d.style.display==='none'?'':'none'};
let last=performance.now(),acc=0;updateSky();
function frame(t){
 const dt=t-last;last=t;if(!paused)simTime+=dt*speed;acc+=dt;
 if(acc>(speed===1?skyIv:0)){acc=0;updateSky()}
 if(useSensors&&(haveA||haveR||dev)){
  const q=pickQ(dt);
  if(hold!==null){const f=fwd(q);yawOff=wrap(hold-Math.atan2(f.x,-f.z)/D);hold=null}
  q.premultiply(qY.setFromAxisAngle(UP,-yawOff*D));
  hdT=hdOf(q);
  const te=Math.max(tau,stabOn?stabA/100*220*Math.log(zoom):0),a=(snap||!te)?1:1-Math.exp(-dt/te);
  if(a>=1){camera.quaternion.copy(q);snap=false}else camera.quaternion.slerp(q,a)}
 else if(!useSensors)camera.rotation.set(pitch,-heading,0,'YXZ');
 const v=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
 const hd=(Math.atan2(v.x,-v.z)/D+360)%360,pt=Math.asin(v.y)/D;
 
  $('info').textContent=(located?lat.toFixed(3)+'°, '+lon.toFixed(3)+'° · ':'no fix · ')+new Date(simTime).toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
 updateInd();updateInfo2();updateMap(hd);if((dbgT+=dt)>250){dbgT=0;dbg(hd,pt)}if(fpsOn){fpsN++;if(t-fpsT>=500){$('fps').textContent=Math.round(fpsN*1000/(t-fpsT))+' fps';fpsN=0;fpsT=t}}
 updateOcc();updateLbl();trailUpdate();moonRot();ringRot();orbUpdate();starLblUpdate();renderer.autoClear=false;renderer.clear();renderer.render(scene,camera);if(world.visible&&world.children.length){renderer.clearDepth();renderer.render(world,camera)}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
$('go').onclick();
