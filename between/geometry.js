/* Shape-based AR detector for the photographed BETWEEN stationery and paired envelopes. */
(function(root){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function hull(p){p=p.slice().sort((a,b)=>a.x-b.x||a.y-b.y);const l=[],r=[];for(const a of p){while(l.length>1&&cross(l.at(-2),l.at(-1),a)<=0)l.pop();l.push(a)}for(const a of p.slice().reverse()){while(r.length>1&&cross(r.at(-2),r.at(-1),a)<=0)r.pop();r.push(a)}return l.slice(0,-1).concat(r.slice(0,-1))}
function area(q){return Math.abs(q.reduce((s,a,i)=>{const b=q[(i+1)%q.length];return s+a.x*b.y-a.y*b.x},0))/2}
function reduceQuad(q){q=q.slice();while(q.length>4){let j=0,best=Infinity;for(let i=0;i<q.length;i++){const v=Math.abs(cross(q[(i+q.length-1)%q.length],q[i],q[(i+1)%q.length]));if(v<best){j=i;best=v}}q.splice(j,1)}return q}
function homography(q){const[a,b,c,d]=q,dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y,det=dx1*dy2-dx2*dy1;if(Math.abs(det)<1e-6)return null;const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;return[b.x-a.x+g*b.x,d.x-a.x+h*d.x,a.x,b.y-a.y+g*b.y,d.y-a.y+h*d.y,a.y,g,h]}
function project(m,x,y){const z=m[6]*x+m[7]*y+1;return{x:(m[0]*x+m[1]*y+m[2])/z,y:(m[3]*x+m[4]*y+m[5])/z}}
function matrix(q,w,h){const m=homography(q);if(!m)return '';return 'matrix3d('+[m[0]/w,m[3]/w,0,m[6]/w,m[1]/h,m[4]/h,0,m[7]/h,0,0,1,0,m[2],m[5],0,1].join(',')+')'}
function otsu(g){let hist=new Uint32Array(256),sum=0;for(const v of g){hist[v]++;sum+=v}let c=0,p=0,best=-1,t=100;for(let i=0;i<255;i++){c+=hist[i];p+=i*hist[i];if(!c||c===g.length)continue;const v=c*(g.length-c)*(p/c-(sum-p)/(g.length-c))**2;if(v>best){best=v;t=i}}return t}
function detect(rgba,w,h,mode='pair'){
 const n=w*h,g=new Uint8Array(n),sat=new Uint8Array(n);for(let i=0;i<n;i++){let r=rgba[4*i],gg=rgba[4*i+1],b=rgba[4*i+2];g[i]=(r*77+gg*150+b*29)>>8;sat[i]=Math.max(r,gg,b)-Math.min(r,gg,b)}
 function sample(arr,p){const x=clamp(p.x,0,w-2),y=clamp(p.y,0,h-2),i=x|0,j=y|0,fx=x-i,fy=y-j,k=j*w+i;return arr[k]*(1-fx)*(1-fy)+arr[k+1]*fx*(1-fy)+arr[k+w]*(1-fx)*fy+arr[k+w+1]*fx*fy}
 let best=null;
 function score(q){
  if(mode==='pair'&&((q[0].y+q[1].y)>(q[2].y+q[3].y)||q[0].x>q[1].x))return;
  const a=area(q);if(a<n*.045||a>n*.82||q.some(p=>p.x<2||p.y<2||p.x>w-3||p.y>h-3))return;
  const width=(dist(q[0],q[1])+dist(q[2],q[3]))/2,height=(dist(q[1],q[2])+dist(q[3],q[0]))/2,ratio=width/height;
  if(ratio<.49||ratio>1.12||Math.min(...q.map((p,i)=>dist(p,q[(i+1)%4])))<Math.min(w,h)*.12)return;
  const m=homography(q);if(!m)return;
  // Require a coherent outside/inside contrast along all edges instead of accepting arbitrary quadrilaterals.
  let edge=0,validEdges=0;
  for(let side=0;side<4;side++){let c=0;for(let j=1;j<=12;j++){let u=j/13,v=.028;const p=side===0?[u,v]:side===1?[1-v,u]:side===2?[u,1-v]:[v,u],o=side===0?[u,-v]:side===1?[1+v,u]:side===2?[u,1+v]:[-v,u];c+=sample(g,project(m,...p))-sample(g,project(m,...o))}c/=12;edge+=c;if(c>9)validEdges++}
  if(validEdges<3||edge<64)return;
  let value=0,detail={};
  if(mode==='pair'){
    let colorful=0,total=0;for(let yi=0;yi<26;yi++)for(let xi=0;xi<22;xi++){const p=project(m,(xi+.5)/22,(yi+.5)/26);if(sample(sat,p)>22)colorful++;total++}if(colorful/total>.018)return;
    let sum=0,sq=0,sc=0,count=0;for(let y=.08;y<.96;y+=.08)for(let x=.08;x<.96;x+=.08){if(Math.abs(y-.5)<.04)continue;const p=project(m,x,y),v=sample(g,p);sum+=v;sq+=v*v;sc+=sample(sat,p);count++}
    const avg=sum/count,dev=Math.sqrt(Math.max(0,sq/count-avg*avg));if(avg<65||sc/count>32||dev>38)return;
    // The two identical envelopes meet at y=0.5. Search for a continuous, straight seam.
    let seam=null;for(let y=.467;y<=.533;y+=.0025){let support=0,strength=0;for(let j=0;j<36;j++){const x=.07+j*.86/35;let peak=0;for(let d of [-.003,0,.003]){const z=y+d,v0=sample(g,project(m,x,z)),v1=sample(g,project(m,x,z-.007)),v2=sample(g,project(m,x,z+.007));peak=Math.max(peak,Math.abs(v1-v0),Math.abs(v2-v0),Math.abs(v1-v2))}if(peak>Math.max(5,avg*.038))support++;strength+=Math.min(40,peak)}
      const val=support/36*.7+strength/36/40*.3;if(!seam||val>seam.val)seam={y,support:support/36,strength:strength/36,val}}
    if(!seam||seam.support<.73||seam.strength<6.2)return;
    // Exclude stationery and busy posters; two halves must be neutral and similar.
    let top=0,bottom=0;for(let j=0;j<12;j++){const x=.08+j*.84/11;top+=sample(g,project(m,x,.29));bottom+=sample(g,project(m,x,.70))}if(Math.abs(top-bottom)/12>Math.max(45,avg*.3))return;
    // Strongest horizontal discontinuity must occur near the expected seam; reject unrelated divided layouts.
    value=seam.val*4+edge/250-Math.abs(Math.log(ratio/.75))*1.4-Math.abs(seam.y-.5)*12;detail={seam:seam.y,support:seam.support,contrast:seam.strength};
  }else{
    // Blue/yellow flowers occupy the entire scalloped frame, while the middle is nearly uncoloured.
    let border=0,center=0,regions=[0,0,0,0],nB=0,nC=0;
    for(let yi=0;yi<23;yi++)for(let xi=0;xi<19;xi++){const x=(xi+.5)/19,y=(yi+.5)/23,p=project(m,x,y),s=sample(sat,p);if(x<.18||x>.82||y<.13||y>.88){border+=s;nB++;if(s>23){if(y<.16)regions[0]++;if(x>.8)regions[1]++;if(y>.86)regions[2]++;if(x<.2)regions[3]++}}else{center+=s;nC++}}
    if(border/nB-center/nC<3.2||regions.filter(v=>v>=3).length<3||center/nC>48)return;
    let ruleStrength=0,ruleCount=0;for(let k=0;k<14;k++){let peak=0;for(let d=-.014;d<.015;d+=.003){const y=.2+k*.0498+d;let s=0;for(let j=0;j<20;j++){const x=.2+j*.6/19;const c=sample(g,project(m,x,y));s+=(sample(g,project(m,x,y-.007))+sample(g,project(m,x,y+.007)))/2-c}peak=Math.max(peak,s/20)}if(peak>1.4)ruleCount++;ruleStrength+=Math.min(8,peak)}
    if(ruleCount<5&&border/nB-center/nC<10)return;
    value=(border/nB-center/nC)/12+ruleCount*.15+edge/420-Math.abs(Math.log(ratio/.786));detail={rules:ruleCount};
  }
  if(!best||value>best.score)best={q,score:value,...detail};
 }
 function consider(q,hullPoints){if(q.length!==4)return;for(let i=0;i<4;i++)score(q.slice(i).concat(q.slice(0,i)));
 if(mode==='paper'&&hullPoints){let rect=null,arMin=Infinity;for(let i=0;i<hullPoints.length;i++){const a=hullPoints[i],b=hullPoints[(i+1)%hullPoints.length],d=dist(a,b);if(d<8)continue;const ux=(b.x-a.x)/d,uy=(b.y-a.y)/d,vx=-uy,vy=ux;let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const p of hullPoints){const u=p.x*ux+p.y*uy,v=p.x*vx+p.y*vy;x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}const ar=(x1-x0)*(y1-y0);if(ar<arMin){arMin=ar;rect=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([u,v])=>({x:u*ux+v*vx,y:u*uy+v*vy}))}}
 if(rect&&area(hullPoints)/arMin>.88){const original=best;for(let i=0;i<4;i++)score(rect.slice(i).concat(rect.slice(0,i)));if(best&&best!==original)best.score+=.10}
 }
}
 const queue=new Int32Array(n),seen=new Uint8Array(n),mins=new Int32Array(h),maxs=new Int32Array(h);
 const base=otsu(g),thresholds=[base,base*.75,base*.56,base*.38,base+18].map(t=>clamp(t|0,28,225));
 for(const t of [...new Set(thresholds)]){
  seen.fill(0);const comps=[];
  for(let i=0;i<n;i++){if(seen[i]||g[i]<t)continue;let head=0,tail=1;queue[0]=i;seen[i]=1;mins.fill(w);maxs.fill(-1);let minY=h,maxY=0;
   while(head<tail){const k=queue[head++],x=k%w,y=k/w|0;mins[y]=Math.min(mins[y],x);maxs[y]=Math.max(maxs[y],x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    for(const v of [x?k-1:-1,x<w-1?k+1:-1,y?k-w:-1,y<h-1?k+w:-1])if(v>=0&&!seen[v]&&g[v]>=t){seen[v]=1;queue[tail++]=v}}
   if(tail<n*.025||tail>n*.94)continue;const pts=[];for(let y=minY;y<=maxY;y++)if(maxs[y]>=0){pts.push({x:mins[y],y});if(maxs[y]>mins[y])pts.push({x:maxs[y],y})}const hh=hull(pts),q=reduceQuad(hh),ar=area(q);if(q.length!==4||ar<1||tail/ar<.62||ar/area(hh)<.84)continue;consider(q,hh);comps.push({h:hh,ar,tail})
  }
  // A tiny dark seam can split two otherwise touching envelopes into separate components.
  if(mode==='pair')for(let a=0;a<Math.min(8,comps.length);a++)for(let b=a+1;b<Math.min(8,comps.length);b++){let A=comps[a],B=comps[b];if(A.ar/B.ar<.56||A.ar/B.ar>1.8)continue;const hh=hull(A.h.concat(B.h)),q=reduceQuad(hh),ar=area(q);if(q.length===4&&(A.tail+B.tail)/ar>.82&&ar/area(hh)>.91)consider(q)}
  
 }
 if(best&&mode==='pair'){
  const original=best,m=homography(original.q),lines=[];
  for(let side=0;side<4;side++){
   let points=[];for(let j=1;j<20;j++){const t=j/20;let pick=null;for(let o=-.14;o<=.065;o+=.003){const uv=v=>side===0?[t,v]:side===1?[1-v,t]:side===2?[t,1-v]:[v,t];const p=project(m,...uv(o)),contrast=sample(g,project(m,...uv(o+.007)))-sample(g,project(m,...uv(o-.007)));const val=contrast-Math.abs(o)*35;if(contrast>14&&(!pick||val>pick.val))pick={...p,val}}
    if(pick)points.push(pick)}
   if(points.length<11){lines.length=0;break}
   const horizontal=side===0||side===2;function fit(pts){let mx=0,my=0;for(const p of pts){mx+=(horizontal?p.x:p.y)/pts.length;my+=(horizontal?p.y:p.x)/pts.length}let num=0,den=0;for(const p of pts){const a=(horizontal?p.x:p.y)-mx,b=(horizontal?p.y:p.x)-my;num+=a*b;den+=a*a}const slope=num/Math.max(1,den);return {slope,intercept:my-slope*mx}}
   let l=fit(points);points=points.filter(p=>Math.abs((horizontal?p.y:p.x)-l.slope*(horizontal?p.x:p.y)-l.intercept)<3.8);if(points.length<9){lines.length=0;break}l=fit(points);lines.push(horizontal?[-l.slope,1,l.intercept]:[1,-l.slope,l.intercept])
  }
  if(lines.length===4){const q=lines.map((l,i)=>{const a=lines[(i+3)%4],det=a[0]*l[1]-l[0]*a[1];return Math.abs(det)<.001?null:{x:(a[2]*l[1]-l[2]*a[1])/det,y:(a[0]*l[2]-l[0]*a[2])/det}});if(q.every(Boolean)&&q.every((p,i)=>dist(p,original.q[i])<Math.min(w,h)*.15)){best=null;score(q);if(!best||best.score<original.score*.67)best=original}}
 }
 if(best&&(best.q[0].y+best.q[1].y)>(best.q[2].y+best.q[3].y))best.q=best.q.slice(2).concat(best.q.slice(0,2));
 return best;
}
// Approximate a calibrated camera pose from detected paper corners and known aspect ratio.
// Coordinates are centered on the paired envelopes; +z points away from the paper toward the camera.
const norm=v=>Math.hypot(...v),mul=(v,k)=>v.map(a=>a*k),add=(a,b)=>a.map((v,i)=>v+b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=v=>mul(v,1/norm(v)),cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function pose(q,w,h,aspect=.75){
 const m=homography(q);if(!m)return null;const f=Math.max(w,h)*.9,cx=w/2,cy=h/2;
 const inv=(x,y,z)=>[(x-cx*z)/f,(y-cy*z)/f,z];let a=mul(inv(m[0],m[3],m[6]),1/aspect),b=inv(m[1],m[4],m[7]),t=inv(m[2],m[5],1);
 const k=2/(norm(a)+norm(b));a=unit(a);b=unit(add(b,mul(a,-dot(a,b))));let z=mul(cross3(a,b),-1);t=add(mul(t,k),add(mul(a,aspect/2),mul(b,.5)));
 return {a,b,z,t,f,cx,cy};
}
function project3(p,x,y,z){const v=add(p.t,add(mul(p.a,x),add(mul(p.b,y),mul(p.z,z))));if(v[2]<.08)return null;return {x:p.cx+p.f*v[0]/v[2],y:p.cy+p.f*v[1]/v[2],depth:v[2]}}
function virtualPose(w,h){const angle=1.00,a=[1,0,0],b=[0,Math.cos(angle),-Math.sin(angle)],z=[0,-Math.sin(angle),-Math.cos(angle)],f=Math.max(w,h)*.95;return {a,b,z,t:[0,.50,3.3],f,cx:w/2,cy:h/2}}
root.BetweenGeometry={detect,homography,project,matrix,pose,project3,virtualPose};
})(typeof self!=='undefined'?self:globalThis);
