let seed=1;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
// binomial draw: exact for small n, normal approximation otherwise
function binom(n,p){if(n<=0||p<=0)return 0;if(n<24){let k=0;for(let i=0;i<n;i++)if(rnd()<p)k++;return k}
 const k=Math.round(n*p+Math.sqrt(n*p*(1-p)*-2*Math.log(rnd()+1e-12))*Math.cos(6.283185*rnd()));return k<0?0:k>n?n:k}
function blur(src,w,h,sigma){const r=Math.round(Math.sqrt(sigma*sigma+.25)-.5);let a=src.slice();if(r<1)return a;const b=new Float32Array(a.length);
 const pass=(from,to,len,lines,step,jump)=>{for(let l=0;l<lines;l++){const o=l*jump,at=i=>from[o+Math.min(len-1,Math.max(0,i))*step];let s=0;for(let i=-r;i<=r;i++)s+=at(i);for(let i=0;i<len;i++){to[o+i*step]=s/(2*r+1);s+=at(i+r+1)-at(i-r)}}};
 for(let k=0;k<3;k++){pass(a,b,w,h,1,w);pass(b,a,h,w,w,1)}return a}
const latentP=E=>{let p=0;for(const[share,speed]of[[.15,14],[.2,4],[.25,1.2],[.4,.15]]){const l=Math.min(E*speed*17,60);p+=share*(1-Math.exp(-l)*(1+l+l*l/2+l*l*l/6))}return .004+.996*p};
const STEPS=24;
function gray(E,s,minutes,temp){const L=latentP(E),k=2*s.film[1]*s.dir,m=s.film[3]==='bw'?.3:1.7,r=.5*2**((temp-38)/10)*minutes/STEPS;let d=0;for(let i=0;i<STEPS;i++)d+=(L-d)*(1-Math.exp(-r*Math.min(1,Math.max(.05,1-k*m*d))));return d}
const enc=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
function print(d,w,h,s){const kind=s.film[3],mid=gray(.18,s,s.minutes,s.temp),g=2.2*s.contrast,gain=2**s.bright;
 const tone=v=>{if(kind==='slide')return .18*gain*10**(g*1.5*(v-mid));const x=10**(g*1.8*(v-mid))*.2195*gain;return x/(1+x)};
 const black=tone(gray(0,s,s.minutes,s.temp)),lut=new Float32Array(4097);for(let i=0;i<=4096;i++)lut[i]=255*enc(Math.min(1,Math.max(0,(tone(i/4096)-black)/(1-black))));
 const out=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){const v=d.map(p=>lut[Math.min(4096,p[i]*4096|0)]),r=v[0],gr=v[1]??r,b=v[2]??r,y=.21*r+.72*gr+.07*b;
  out[i*4]=y+(r-y)*s.sat;out[i*4+1]=y+(gr-y)*s.sat;out[i*4+2]=y+(b-y)*s.sat;out[i*4+3]=255}return out}
function negative(d,w,h,kind){const out=new Uint8ClampedArray(w*h*4),mask=kind==='neg'||kind==='inv'?[.85,.55,.34]:[1,1,1];for(let i=0;i<w*h;i++){for(let c=0;c<3;c++){const p=d[c]||d[0];out[i*4+c]=255*(10**(-2.2*p[i])*mask[c])**(1/2.2)}out[i*4+3]=255}return out}
function stars(P,w,h,s){if(!s.arms.length||!s.star)return;const side=Math.max(w,h),Y=new Float32Array(w*h);for(let i=0;i<w*h;i++)Y[i]=Math.max(P[0][i],P[1][i],P[2][i]);
 // a light is brighter than everything on a ring around it, so straight edges do not count
 const rr=Math.max(3,side*.025|0),mask=new Float32Array(w*h),kept=[];
 for(let y=rr;y<h-rr;y++)for(let x=rr;x<w-rr;x++){const i=y*w+x,v=Y[i];if(v<=s.thresh)continue;const e=v-Math.max(Y[i-rr],Y[i+rr],Y[i-rr*w],Y[i+rr*w]);if(e>.08)mask[i]=e}
 for(let i=0;i<w*h;i++){if(!mask[i])continue;let n=0,sx=0,sy=0,e=0,best=i;const todo=[i];while(todo.length){const q=todo.pop(),m=mask[q];if(!m)continue;mask[q]=0;n++;sx+=q%w;sy+=q/w|0;if(m>e){e=m;best=q}todo.push(q-1,q+1,q-w,q+w)}
  kept.push([e,Math.round(sx/n),Math.round(sy/n),best])}
 kept.sort((a,b)=>b[0]-a[0]);kept.length=Math.min(kept.length,300);
 const len=s.length*side,wide=Math.max(1,side/1200|0);for(const[e,x,y,i]of kept){const col=P.map(p=>p[i]/(Y[i]||1)*Math.min(e,1.5)*s.star);
  for(const a of s.arms){const rad=(a+s.angle)*Math.PI/180,dx=Math.cos(rad),dy=-Math.sin(rad);for(let t=2;t<len;t++)for(let o=0;o<wide;o++){const X=Math.round(x+dx*t-dy*o),Z=Math.round(y+dy*t+dx*o);if(X<0||Z<0||X>=w||Z>=h)break;const f=(1-t/len)**2;for(let c=0;c<3;c++)P[c][Z*w+X]+=col[c]*f}}}}
function optics(rgb,w,h,s){const[grain,soft,vig,dist,fr,leak,square]=s.cam;let W=w,H=h,x0=0,y0=0;if(square){W=H=Math.min(w,h);x0=(w-W)>>1;y0=(h-H)>>1}
 let sum=0;for(let i=0;i<w*h;i++)sum+=Math.log(rgb[i*3+1]+1e-3);const auto=Math.min(8,.18/Math.exp(sum/(w*h)))*2**s.ev;
 const wb=[2**(s.warm*.3+s.tint*.09),2**(-s.tint*.18),2**(s.tint*.09-s.warm*.3)],cold=s.film.slice(4),ca=(fr+s.fringe)*.001,k=dist*s.distort,R=Math.hypot(W,H)/2;
 let P=[0,1,2].map(c=>{const p=new Float32Array(W*H),scale=1+(1-c)*ca,g=auto*wb[c];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=(x-W/2)/R,dy=(y-H/2)/R,r2=dx*dx+dy*dy,m=(1+k*r2)/(1+k)/scale*R;
   const u=Math.min(w-1.001,Math.max(0,x0+W/2+dx*m)),v=Math.min(h-1.001,Math.max(0,y0+H/2+dy*m)),ix=u|0,iy=v|0,fx=u-ix,fy=v-iy,q=(iy*w+ix)*3+c;
   p[y*W+x]=g*((rgb[q]*(1-fx)+rgb[q+3]*fx)*(1-fy)+(rgb[q+w*3]*(1-fx)+rgb[q+w*3+3]*fx)*fy)*Math.max(.05,1-vig*s.vignette*r2)}return p});
 const side=Math.max(W,H);
 if(s.film[3]==='inv')P=[P[2],P[1].map((v,i)=>.6*v+.2*(P[0][i]+P[2][i])),P[0]];
 P=P.map((p,c)=>blur(p,W,H,soft*s.soft*side/2000).map(v=>v*cold[c]));
 stars(P,W,H,s);
 if(s.glow)P=P.map(p=>{const hi=p.map(v=>Math.max(0,v-.45)),a=blur(hi,W,H,side*.008),b=blur(hi,W,H,side*.035);return p.map((v,i)=>v+s.glow*(a[i]+b[i]))});
 if(s.bloom)P=P.map(p=>{const b=blur(p,W,H,side*.012);return p.map((v,i)=>(1-s.bloom)*v+s.bloom*b[i])});
 const hal=s.film[2]*s.halation;if(hal){const ex=P[0].map((v,i)=>Math.max(0,(v+P[1][i]+P[2][i])/3-.6)),a=blur(ex,W,H,side*.004),b=blur(ex,W,H,side*.015);for(let i=0;i<W*H;i++){const g=hal*(a[i]+.5*b[i]);P[0][i]+=g;P[1][i]+=.22*g}}
 const amount=Math.max(leak,s.leak);if(amount)for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=amount*.5*Math.exp(-((x/(W*.28))**2)-((y-H*.6)/(H*.5))**2),i=y*W+x;P[0][i]+=v;P[1][i]+=v*.35;P[2][i]+=v*.08}
 return{P,W,H,grain}}
onmessage=({data:{rgb,dens,w,h,s}})=>{
 if(dens){postMessage({print:print(dens,w,h,s),w,h});return}
 seed=s.seed*2654435761|1;let{P,W,H,grain}=optics(rgb,w,h,s);const kind=s.film[3];
 if(kind==='bw')P=[P[0].map((v,i)=>.3*v+.55*P[1][i]+.15*P[2][i])];
 const side=Math.max(W,H),n=Math.round(Math.min(60000,Math.max(2,s.film[0]*grain*(2500/side)**2/s.grain**2))),N=W*H;
 const latent=P.map(p=>Uint16Array.from(p,v=>binom(n,latentP(v)))),dev=P.map(()=>new Uint16Array(N)),k=2*s.film[1]*s.dir,rate=.5*2**((s.temp-38)/10)*s.minutes/STEPS;
 const dye=()=>dev.map(a=>blur(Float32Array.from(a,v=>v/n),W,H,s.grain*side/7000));
 for(let step=0;step<STEPS;step++){const inh=dev.map(a=>blur(Float32Array.from(a,v=>v/n),W,H,side/1400));
  dev.forEach((a,c)=>{for(let i=0;i<N;i++){let load=.3*inh[c][i];for(let o=0;o<inh.length;o++)if(o!==c)load+=.7*inh[o][i];a[i]+=binom(latent[c][i]-a[i],1-Math.exp(-rate*Math.min(1,Math.max(.05,1-k*load))))}});
  const msg={step:(step+1)/(STEPS+1)};if(step%3===2){msg.neg=negative(dye(),W,H,kind);msg.w=W;msg.h=H}postMessage(msg)}
 const d=dye();postMessage({print:print(d,W,H,s),neg:negative(d,W,H,kind),dens:d,w:W,h:H})};
