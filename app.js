import LibRaw from './libraw/index.js';
const $=id=>document.getElementById(id);
const FILMS={'Daylight 100':[600,.12,.15,'neg',1,1,1],'Daylight 400':[220,.15,.2,'neg',1,1,1],'Night 800T, no remjet':[120,.1,1,'neg',.75,1,1.4],'Slide 100':[700,.28,.08,'slide',1,1,1],'Black & white 400':[200,0,.15,'bw',1,1,1],'Liminal 640T':[180,.15,.8,'neg',.8,1,1.3],'Impossible 640T (cold)':[160,.15,.7,'inv',.78,1,1.3]};
// grain factor, softness, vignette, distortion, fringing, leak, square
const CAMS={'35 mm SLR':[1,.2,.15,0,.4,0],'Rangefinder':[1,.1,.25,-.01,.2,0],'Compact':[1,.5,.35,-.03,1.2,0],'Disposable':[1,1.2,.5,-.06,3,.25],'Plastic toy 6×6':[.65,2,.8,-.08,4,.5,1],'Medium format 6×6':[.65,.05,.12,0,.1,0,1],'Half frame':[2,.3,.25,-.01,.8,0],'110 pocket':[2.1,.9,.4,-.03,2,.1],'APS':[1.2,.35,.3,-.02,1,0],'Instant':[.5,1,.45,-.01,1,.1],'35 mm panoramic':[.55,.2,.3,-.02,.5,0],'4×5 large format':[.3,.03,.15,0,0,0],'Pinhole':[.65,4,.9,0,0,.15]};
const PATTERNS={'Off':[],'X, four arms':[45,135,225,315],'Cross, four arms':[0,90,180,270],'Horizontal streak':[0,180],'Vertical streak':[90,270],'Six arms':[0,60,120,180,240,300],'Eight arms':[0,45,90,135,180,225,270,315]};
const GROUPS={'Light and stars':[['star','Star strength',0,3,1],['length','Arm length',.01,.4,.1],['angle','Rotate arms',0,90,0],['thresh','Which lights sparkle',.2,1.5,.6],['glow','Glow',0,2,0],['bloom','Diffusion',0,.6,0],['halation','Halation',0,3,1],['leak','Light leak',0,1,0]],
'Exposure and development':[['ev','Exposure (stops)',-3,3,0],['minutes','Development (min)',.5,8,3.25],['temp','Temperature (°C)',25,45,38],['dir','DIR couplers',0,2,1],['grain','Grain size',.3,4,1],['warm','Cold to warm',-2,2,0],['tint','Green to magenta',-2,2,0]],
'Print':[['contrast','Contrast',.5,2,1],['bright','Brightness (stops)',-2,2,0],['sat','Saturation',0,2,1]],
'Lens':[['vignette','Vignette',0,2,1],['soft','Softness',0,3,1],['distort','Distortion',0,2,1],['fringe','Extra colour fringing',0,3,0]]};
for(const[id,o]of[['film',FILMS],['camera',CAMS],['pattern',PATTERNS]])for(const n in o)$(id).add(new Option(n));
const inputs={},PRINT=['contrast','bright','sat'];
for(const[g,list]of Object.entries(GROUPS)){const d=document.createElement('details');d.open=g[0]!=='L'||g==='Light and stars';d.innerHTML=`<summary>${g}</summary>`;
for(const[k,name,min,max,def]of list){const l=document.createElement('label');l.innerHTML=`${name}<output>${def}</output><input type="range" min="${min}" max="${max}" step="${max-min>40?1:.01}" value="${def}">`;
const i=l.querySelector('input');inputs[k]=i;i.oninput=()=>l.querySelector('output').value=i.value;if(PRINT.includes(k))i.onchange=reprint;d.append(l)}$('controls').append(d)}
const settings=()=>{const s={};for(const k in inputs)s[k]=+inputs[k].value;const c=CAMS[$('camera').value];return{...s,film:FILMS[$('film').value],cam:c,arms:PATTERNS[$('pattern').value],size:+$('size').value,seed:7}};
const KEYS=['film','camera','pattern','size'];
$('keep').onclick=()=>{const o={};KEYS.forEach(k=>o[k]=$(k).value);for(const k in inputs)o[k]=inputs[k].value;try{localStorage.fb=JSON.stringify(o);say('Settings saved on this device.')}catch{say('This browser blocked saving.')}};
$('reset').onclick=()=>{try{localStorage.removeItem('fb')}catch{}location.reload()};
try{const o=JSON.parse(localStorage.fb);for(const k in o){const e=inputs[k]||$(k);e.value=o[k];e.oninput?.()}}catch{}
let jobs=[],current=null,workers=[],running=false,split=.5,t0=0;
const say=t=>$('status').textContent=t;
const canvasOf=(rgba,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(rgba,w,h),0,0);return c};
function draw(){const j=current,v=$('view');$('empty').hidden=!!j;if(!j)return;const img=j.out||j.live||j.orig;if(!img)return;v.width=img.width;v.height=img.height;const x=v.getContext('2d');x.drawImage(img,0,0);
if(j.out){const cut=split*v.width;x.save();x.beginPath();x.rect(cut,0,v.width-cut,v.height);x.clip();x.drawImage(j.orig,0,0,v.width,v.height);x.restore();x.fillStyle='#fff';x.fillRect(cut,0,Math.max(1,v.width/600),v.height)}}
$('view').onpointerdown=$('view').onpointermove=e=>{if(!e.buttons)return;const r=$('view').getBoundingClientRect();split=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));draw()};
function select(j){current=j;jobs.forEach(o=>o.el.setAttribute('aria-current',o===j));draw()}
$('files').onchange=e=>{for(const f of e.target.files){const j={file:f,el:document.createElement('button')};j.el.innerHTML='<img alt=""><span></span>';j.el.lastChild.textContent=`${jobs.length+1}A ${f.name}`;j.el.onclick=()=>select(j);if(!/\.(dng|cr2|cr3|nef|arw|raf|rw2|orf)$/i.test(f.name))j.el.firstChild.src=URL.createObjectURL(f);$('strip').append(j.el);jobs.push(j)}e.target.value='';if(!current&&jobs[0])select(jobs[0]);say(`${jobs.length} in the queue.`)};
const toLin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
async function decode(file,size){
 if(/\.(dng|cr2|cr3|nef|arw|raf|rw2|orf)$/i.test(file.name)){const lr=new LibRaw();try{
  await lr.open(new Uint8Array(await file.arrayBuffer()),{useCameraWb:true,outputBps:16,outputColor:1,noAutoBright:true,gamm:[1,1],highlight:2,halfSize:size<=2500});
  const im=await lr.imageData();const src=im.data instanceof Uint16Array?im.data:new Uint16Array(im.data.buffer,im.data.byteOffset,im.data.byteLength/2);
  const f=Math.min(1,size/Math.max(im.width,im.height)),w=Math.round(im.width*f),h=Math.round(im.height*f),out=new Float32Array(w*h*3),n=new Uint32Array(w*h);
  for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const q=Math.min(h-1,y*f|0)*w+Math.min(w-1,x*f|0),p=(y*im.width+x)*im.colors;n[q]++;for(let c=0;c<3;c++)out[q*3+c]+=src[p+c]/65535}
  for(let i=0;i<out.length;i++)out[i]/=n[i/3|0];return{rgb:out,w,h}}finally{lr.dispose()}}
 let bmp;try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{throw new Error('this browser cannot open that format')}
 const f=Math.min(1,size/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*f);c.height=Math.round(bmp.height*f);
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bmp,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data,rgb=new Float32Array(c.width*c.height*3),lut=Array.from({length:256},(_,i)=>toLin(i/255));
 for(let i=0,k=0;i<d.length;i+=4){rgb[k++]=lut[d[i]];rgb[k++]=lut[d[i+1]];rgb[k++]=lut[d[i+2]]}return{rgb,w:c.width,h:c.height}}
function preview({rgb,w,h}){const o=new Uint8ClampedArray(w*h*4);let s=0;for(let i=0;i<w*h;i++)s+=Math.log(rgb[i*3+1]+1e-3);const g=Math.min(8,.18/Math.exp(s/(w*h)));
 for(let i=0;i<w*h;i++){for(let c=0;c<3;c++)o[i*4+c]=255*Math.min(1,rgb[i*3+c]*g)**(1/2.2);o[i*4+3]=255}return canvasOf(o,w,h)}
const ask=(wk,msg,transfer,onstep)=>new Promise((ok,no)=>{wk.onmessage=({data})=>{if(data.step!=null)onstep(data);else ok(data)};wk.onerror=e=>no(new Error(e.message||'worker crashed'));wk.cancel=()=>no(new Error('stopped'));wk.postMessage(msg,transfer)});
async function develop(j,wk,s,tick){const src=await decode(j.file,s.size);j.orig=preview(src);j.out=null;j.el.firstChild.src=j.orig.toDataURL('image/jpeg',.6);if(j===current)draw();
 const r=await ask(wk,{...src,s},[src.rgb.buffer],m=>{if(m.neg){j.live=canvasOf(m.neg,m.w,m.h);if(j===current)draw()}tick(m.step)});
 j.out=canvasOf(r.print,r.w,r.h);j.neg=canvasOf(r.neg,r.w,r.h);j.dens=r.dens;j.s=s;j.live=null;j.el.firstChild.src=j.out.toDataURL('image/jpeg',.6);if(j===current)draw()}
$('go').onclick=async()=>{if(running||!jobs.length)return;running=true;$('go').disabled=true;const todo=[...jobs],s=settings(),part=new Map();let done=0,next=0;t0=performance.now();say('Decoding the first frame…');
 const lanes=Math.min(todo.length,s.size>2500?1:Math.max(1,Math.min(3,(navigator.hardwareConcurrency||2)-1)));
 const show=()=>{const p=(done+[...part.values()].reduce((a,b)=>a+b,0))/todo.length;$('bar').value=p;if(p>.02){const left=Math.round((performance.now()-t0)/p*(1-p)/1000);say(`${done} of ${todo.length} done. About ${left/60|0}:${String(left%60).padStart(2,'0')} left.`)}};
 const errors=[];await Promise.all(Array.from({length:lanes},async(_,n)=>{while(running&&next<todo.length){const j=todo[next++];workers[n]??=new Worker('engine.js');
  try{await develop(j,workers[n],s,v=>{part.set(n,v);show()})}catch(e){if(running)errors.push(`${j.file.name}: ${e.message}`)}part.delete(n);done++;show()}}));
 if(running)say(errors.length?`Finished with errors. ${errors.join(' · ')}`:`${done} developed in ${Math.round((performance.now()-t0)/1000)} s.`);running=false;$('go').disabled=false};
$('stop').onclick=()=>{if(!running)return;running=false;workers.forEach(w=>{w.cancel?.();w.terminate()});workers=[];say('Stopped.')};
async function reprint(){const j=current;if(running||!j?.dens)return;running=true;const s={...j.s};PRINT.forEach(k=>s[k]=+inputs[k].value);workers[0]??=new Worker('engine.js');
 try{const r=await ask(workers[0],{dens:j.dens,w:j.out.width,h:j.out.height,s},[],()=>{});j.out=canvasOf(r.print,r.w,r.h);draw();say('Reprinted from the same negative.')}finally{running=false}}
async function save(list,key){const files=[];for(const j of list)if(j?.[key]){const b=await new Promise(r=>j[key].toBlob(r,'image/jpeg',.95));files.push(new File([b],j.file.name.replace(/\.\w+$/,'')+(key==='neg'?'_negative':'_film')+'.jpg',{type:'image/jpeg'}))}
 if(!files.length)return say('Develop a photo first.');
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files}))return navigator.share({files}).catch(()=>{});
 for(const f of files){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}}
$('save').onclick=()=>save([current],'out');$('saveneg').onclick=()=>save([current],'neg');$('saveall').onclick=()=>save(jobs,'out');
navigator.serviceWorker?.register('sw.js');
