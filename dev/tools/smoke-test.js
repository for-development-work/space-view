// usage: node dev/tools/smoke-test.js content/sky.html
// 1) syntax-checks the last inline <script>; 2) loads it with a stubbed DOM/THREE/Astronomy and runs frames + UI handlers.
// It catches syntax errors, ReferenceError/TDZ ordering problems and handler typos. It does NOT test rendering, sensors or maths.
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2]||'content/sky.html','utf8');
const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
try{new vm.Script(code)}catch(e){console.log('SYNTAX ERROR:',e.message);process.exit(1)}
function mk(){const store={};return new Proxy(function(){},{get(t,k){if(k===Symbol.toPrimitive)return()=>0;if(k==='then'||typeof k==='symbol')return undefined;if(k in store)return store[k];return store[k]=mk()},set(t,k,v){store[k]=v;return true},apply(){return mk()},construct(){return mk()},has(){return true}})}
const els={};
Object.assign(globalThis,{document:{getElementById:id=>els[id]||(els[id]=mk()),createElement:()=>mk(),body:mk(),documentElement:mk(),addEventListener(){}},THREE:mk(),Astronomy:mk(),innerWidth:400,innerHeight:800,devicePixelRatio:2,screen:{orientation:{angle:0}},isSecureContext:true,addEventListener(){},removeEventListener(){},Blob:class{}});
globalThis.window=globalThis;
Object.defineProperty(globalThis,'navigator',{value:{geolocation:{getCurrentPosition(){},watchPosition(){return 1},clearWatch(){}},mediaDevices:{}},configurable:true});
const rafs=[];globalThis.requestAnimationFrame=f=>rafs.push(f);
process.on('unhandledRejection',e=>console.log('UNHANDLED REJECTION:',e&&e.stack||e));
try{vm.runInThisContext(code,{filename:'sky.html:script'})}catch(e){console.log('LOAD ERROR:',e.stack.split('\n').slice(0,6).join('\n'));process.exit(1)}
let t=1000;const run=n=>{for(let i=0;i<n;i++){const f=rafs.shift();if(!f)break;try{f(t+=16)}catch(e){console.log('FRAME ERROR:',e.stack.split('\n').slice(0,6).join('\n'));process.exit(1)}}};
run(5);
const ev=v=>({target:{value:v},clientX:10,clientY:10,preventDefault(){},deltaY:1});
for(const [id,v] of [['orb','1'],['sts','1'],['cns','1'],['trs','6'],['stb','1'],['expo','0.5'],['skyiv','100'],['rq','1'],['mapr','400'],['spd','50'],['flr','5'],['fl','30'],['zm','80'],['szm','norm'],['locm','dyn'],['smode','abs'],['filt','100'],['hb','1000'],['fx','20'],['fy','-30'],['camsel','0'],['fpss','1']]){const e=els[id],h=e&&(e.onchange||e.oninput);if(typeof h==='function'){try{h(ev(v))}catch(x){console.log('HANDLER ERROR',id,x.message)}}else console.log('no handler for',id)}
for(const id of ['pz','now','gear','setx','dtA','locA','mzi','mzo','mmr','mmx','rc','al','mode','locb','dbgb','lh']){const e=els[id];if(e&&typeof e.onclick==='function'){try{e.onclick(ev(''))}catch(x){console.log('CLICK ERROR',id,x.message)}}else console.log('no click for',id)}
run(30);console.log('smoke test passed');
// The app stub creates intervals/timeouts; terminate after the synchronous smoke checks.
process.exit(0);