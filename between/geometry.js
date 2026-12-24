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
// Colour-independent quadrilateral detector. The seam is supporting evidence, not a prerequisite.
function detectPair(rgba,w,h,tracked=false){
 const n=w*h,minor=Math.min(w,h),channels=[new Uint8Array(n),new Uint8Array(n),new Uint8Array(n),new Uint8Array(n),new Uint8Array(n),new Uint8Array(n)];
 const [g,r,gc,b,rb,sat]=channels;
 for(let i=0;i<n;i++){const j=i*4,R=rgba[j],G=rgba[j+1],B=rgba[j+2];r[i]=R;gc[i]=G;b[i]=B;g[i]=(77*R+150*G+29*B)>>8;rb[i]=Math.round(127+(B-R)*.5);sat[i]=Math.max(R,G,B)-Math.min(R,G,B)}
 function rgb(p){let x=clamp(p.x,0,w-2),y=clamp(p.y,0,h-2),i=x|0,j=y|0,a=x-i,c=y-j,k=(j*w+i)*4;return [0,1,2].map(d=>(rgba[k+d]*(1-a)+rgba[k+4+d]*a)*(1-c)+(rgba[k+w*4+d]*(1-a)+rgba[k+w*4+4+d]*a)*c)}
 const delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/Math.sqrt(3);
 const lum=c=>(c[0]*77+c[1]*150+c[2]*29)/256;
 let best=null;const tested=new Set();
 function score(q){
  const ar=area(q);if(ar<n*.022||ar>n*.88||q.some(p=>p.x<1||p.y<1||p.x>w-2||p.y>h-2))return;
  const width=(dist(q[0],q[1])+dist(q[2],q[3]))*.5,height=(dist(q[1],q[2])+dist(q[3],q[0]))*.5,ratio=width/height;
  if(ratio<.14||ratio>4.5||Math.min(...q.map((p,i)=>dist(p,q[(i+1)%4])))<minor*.065)return;
  const m=homography(q);if(!m)return;
  // Estimate the metric aspect after deprojecting the plane, rather than requiring its apparent screen aspect.
  const a=m[0]-w*.5*m[6],ay=m[3]-h*.5*m[6],bb=m[1]-w*.5*m[7],by=m[4]-h*.5*m[7];
  let metricError=Infinity;for(const f of [.64,.85,1.1,1.42].map(v=>v*Math.max(w,h))){
   const u=[a/f,ay/f,m[6]],v=[bb/f,by/f,m[7]],nu=Math.hypot(...u),nv=Math.hypot(...v);
   if(nu<.001||nv<.001)continue;const orth=Math.abs(u.reduce((s,x,i)=>s+x*v[i],0)/(nu*nv)),aspect=nu/nv;
   metricError=Math.min(metricError,Math.abs(Math.log(aspect/.75))+.55*orth);
  }
  if(metricError>.72)return;
  const key=q.map(p=>Math.round(p.x/4)+','+Math.round(p.y/4)).join(';');if(tested.has(key))return;tested.add(key);
  const uv=(side,t,d)=>side===0?[t,d]:side===1?[1-d,t]:side===2?[t,1-d]:[d,t];
  let edge=0,edgeSupport=0,sides=0;
  for(let side=0;side<4;side++){let total=0,support=0;for(let j=1;j<=16;j++){const t=j/17,inside=rgb(project(m,...uv(side,t,.028))),outside=rgb(project(m,...uv(side,t,-.028))),value=delta(inside,outside);total+=Math.min(70,value);if(value>=8)support++}
   edge+=total/16;edgeSupport+=support/16;if(support>=9)sides++}
  if(sides<3||edgeSupport<2.65||edge<40)return;
  // A plain envelope can be any colour. Reject clutter using local texture (not absolute brightness/saturation).
  let noisy=0,interior=0,totalDiff=0;for(let yi=1;yi<18;yi++)for(let xi=1;xi<14;xi++){let x=.06+xi*.88/14,y=.04+yi*.92/18;if(Math.abs(y-.5)<.055)continue;
   const c=rgb(project(m,x,y)),dx=delta(c,rgb(project(m,x+.013,y))),dy=delta(c,rgb(project(m,x,y+.013))),d=Math.max(dx,dy);interior++;totalDiff+=Math.min(d,45);if(d>16)noisy++}
  if(noisy/interior>.15||totalDiff/interior>10.5)return;
  // The floral paper has coloured/printed border ornamentation and scallops.
  // Measure local colour changes close to the perimeter, not the actual colour.
  let borderNoisy=0,borderN=0,borderDiff=0;
  for(let side=0;side<4;side++)for(let j=1;j<=27;j++)for(const inset of [.05,.09,.13]){
   const t=j/28,c=rgb(project(m,...uv(side,t,inset))),along=rgb(project(m,...uv(side,t+.018,inset))),across=rgb(project(m,...uv(side,t,inset+.018))),d=Math.max(delta(c,along),delta(c,across));
   borderN++;borderDiff+=Math.min(45,d);if(d>14)borderNoisy++}
  if(borderNoisy/borderN>.18||borderDiff/borderN>10)return;

  // Seam can be a thin shadow, bright gap, or invisible. Search a wider rectified centre band.
  let seam={val:0,support:0,strength:0,y:.5};for(let y=.40;y<=.60;y+=.006){let support=0,strength=0;for(let j=0;j<32;j++){let x=.06+j*.88/31,mid=rgb(project(m,x,y)),upper=rgb(project(m,x,y-.009)),lower=rgb(project(m,x,y+.009)),peak=Math.max(delta(mid,upper),delta(mid,lower),delta(upper,lower));if(peak>5)support++;strength+=Math.min(24,peak)}
   const val=support/32*.75+strength/32/24*.25-Math.abs(y-.5)*.5;if(val>seam.val)seam={val,support:support/32,strength:strength/32,y}}
  const hasSeam=seam.support>=.48&&seam.strength>=4.5;
  // Without seam evidence, demand a clearer geometric fit and stronger consistent exterior.
  if(!hasSeam&&(metricError>.36||sides<4||edgeSupport<3.15||edge<55||noisy/interior>.10||totalDiff/interior>7))return;
  const value=2.4*(edgeSupport/4)+Math.min(edge/160,1.5)+Math.max(0,1-metricError*2)+Math.min(ar/n,.65)*.35+(hasSeam?1.25+seam.val:0)-noisy/interior*2-totalDiff/interior*.055;
  if(!best||value>best.score)best={q,score:value,seam:hasSeam?seam.y:null,support:seam.support,metricError,edgeSupport};
 }
 function consider(hh){if(hh.length<4)return;const q=reduceQuad(hh);if(q.length!==4||area(q)/area(hh)<.82)return;for(let i=0;i<4;i++)score(q.slice(i).concat(q.slice(0,i)))}
 const seen=new Uint8Array(n),queue=new Int32Array(n),mins=new Int32Array(h),maxs=new Int32Array(h);
 function scan(arr,t,high){
  seen.fill(0);const comps=[];
  const inside=v=>high?v>=t:v<=t;
  for(let i=0;i<n;i++){if(seen[i]||!inside(arr[i]))continue;
   let head=0,tail=1,minY=h,maxY=0;queue[0]=i;seen[i]=1;mins.fill(w);maxs.fill(-1);
   while(head<tail){const k=queue[head++],x=k%w,y=k/w|0;if(x<mins[y])mins[y]=x;if(x>maxs[y])maxs[y]=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
    let j=k-1;if(x>0&&!seen[j]&&inside(arr[j])){seen[j]=1;queue[tail++]=j}j=k+1;if(x+1<w&&!seen[j]&&inside(arr[j])){seen[j]=1;queue[tail++]=j}j=k-w;if(y>0&&!seen[j]&&inside(arr[j])){seen[j]=1;queue[tail++]=j}j=k+w;if(y+1<h&&!seen[j]&&inside(arr[j])){seen[j]=1;queue[tail++]=j}
   }
   if(tail<n*.018||tail>n*.94)continue;
   const pts=[];for(let y=minY;y<=maxY;y++)if(maxs[y]>=0){pts.push({x:mins[y],y});if(maxs[y]>mins[y])pts.push({x:maxs[y],y})}const hh=hull(pts);if(hh.length<4)continue;const ar=area(hh);if(ar<1||tail/ar<.67)continue;
   consider(hh);comps.push({h:hh,ar,tail});
  }
  // A visible seam may split the two envelopes. Their image areas can differ substantially under tilt.
  comps.sort((a,b)=>b.tail-a.tail);for(let i=0;i<Math.min(comps.length,6);i++)for(let j=i+1;j<Math.min(comps.length,6);j++){const a=comps[i],b=comps[j];if(a.ar/b.ar>3.5||b.ar/a.ar>3.5)continue;const hh=hull(a.h.concat(b.h));if((a.tail+b.tail)/area(hh)>.76)consider(hh)}
 }
 // Search chromatic contrast, luminance, and both polarities. A blue envelope on a bright orange table is often darker in luminance.
 for(const arr of [rb,g,b,r,gc,sat]){const t=otsu(arr);if(t>3&&t<252){scan(arr,t,true);scan(arr,t,false)}if(best&&best.seam!==null&&best.score>5.7)break;}
 if(!best||best.score<5.5){
  for(const arr of [b,g,r,rb]){const t=otsu(arr);for(const k of [...new Set([t+18,t+36,t+54,175,195,215].map(v=>clamp(v,3,252)))]){scan(arr,k,true);if(best?.score>5.7&&best.seam!==null)break}if(best?.score>5.7&&best.seam!==null)break}
 }
 // Refine each straight edge by looking for colour contrast on its normal; robustly fit the line.
 if(best){const original=best,m=homography(original.q),lines=[];
  for(let side=0;side<4;side++){const pts=[],uv=(t,d)=>side===0?[t,d]:side===1?[1-d,t]:side===2?[t,1-d]:[d,t];
   for(let j=2;j<=22;j++){const t=j/24;let pick=null;for(let o=-.20;o<=.07;o+=.004){const c=delta(rgb(project(m,...uv(t,o+.006))),rgb(project(m,...uv(t,o-.006)))),val=c-Math.abs(o)*45;if(c>=8&&(!pick||val>pick.val))pick={...project(m,...uv(t,o)),val}}if(pick)pts.push(pick)}
   if(pts.length<12)break;
   let inliers=[];for(let i=0;i<pts.length;i++)for(let j=i+5;j<pts.length;j++){const a=pts[i],b=pts[j],D=dist(a,b);if(D<minor*.12)continue;const set=pts.filter(p=>Math.abs(cross(a,b,p))/D<Math.max(2,minor*.006));if(set.length>inliers.length)inliers=set}
   if(inliers.length<12)break;const horizontal=side===0||side===2;let mx=0,my=0;for(const v of inliers){mx+=(horizontal?v.x:v.y)/inliers.length;my+=(horizontal?v.y:v.x)/inliers.length}let num=0,den=0;for(const v of inliers){const x=(horizontal?v.x:v.y)-mx,y=(horizontal?v.y:v.x)-my;num+=x*y;den+=x*x}const slope=num/Math.max(1,den),intercept=my-slope*mx;lines.push(horizontal?[-slope,1,intercept]:[1,-slope,intercept]);
  }
  if(lines.length===4){const q=lines.map((l,i)=>{const a=lines[(i+3)%4],d=a[0]*l[1]-l[0]*a[1];return Math.abs(d)<.001?null:{x:(a[2]*l[1]-l[2]*a[1])/d,y:(a[0]*l[2]-l[0]*a[2])/d}});if(q.every(Boolean)&&q.every((p,i)=>dist(p,original.q[i])<minor*.23)){best=null;tested.clear();score(q);if(!best||best.score<original.score*.80)best=original}}
 }
 return best;
}

function detect(rgba,w,h,mode='pair'){
 if(mode==='pair'||mode==='pair-tracked')return detectPair(rgba,w,h,mode==='pair-tracked');
 const n=w*h,g=new Uint8Array(n),sat=new Uint8Array(n),neutral=new Uint8Array(n),red=new Uint8Array(n);for(let i=0;i<n;i++){let r=rgba[4*i],gg=rgba[4*i+1],b=rgba[4*i+2];g[i]=(r*77+gg*150+b*29)>>8;sat[i]=Math.max(r,gg,b)-Math.min(r,gg,b);neutral[i]=Math.min(r,gg,b);red[i]=r}
 function sample(arr,p){const x=clamp(p.x,0,w-2),y=clamp(p.y,0,h-2),i=x|0,j=y|0,fx=x-i,fy=y-j,k=j*w+i;return arr[k]*(1-fx)*(1-fy)+arr[k+1]*fx*(1-fy)+arr[k+w]*(1-fx)*fy+arr[k+w+1]*fx*fy}
 let best=null;
 function score(q){
  if(mode==='pair'&&((q[0].y+q[1].y)>(q[2].y+q[3].y)||q[0].x>q[1].x))return;
  const a=area(q);if(a<n*.045||a>n*.82||q.some(p=>p.x<2||p.y<2||p.x>w-3||p.y>h-3))return;
  const width=(dist(q[0],q[1])+dist(q[2],q[3]))/2,height=(dist(q[1],q[2])+dist(q[3],q[0]))/2,ratio=width/height;
  if(ratio<.14||ratio>4.0||Math.min(...q.map((p,i)=>dist(p,q[(i+1)%4])))<Math.min(w,h)*.075)return;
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
 if(mode==='paper'&&hullPoints){
  // The scallops round off the corners. Intersect the long supporting hull edges,
  // so the writing surface is a perspective trapezoid rather than a bounding box.
  const lines=q.map((p,i)=>{const n=q[(i+1)%4],D=dist(p,n);let bestEdge=null;for(let j=0;j<hullPoints.length;j++){const u=hullPoints[j],v=hullPoints[(j+1)%hullPoints.length],L=dist(u,v);if(L<D*.15)continue;const align=((n.x-p.x)*(v.x-u.x)+(n.y-p.y)*(v.y-u.y))/(D*L);if(align<.93)continue;const cx=(u.x+v.x)/2,cy=(u.y+v.y)/2,t=((cx-p.x)*(n.x-p.x)+(cy-p.y)*(n.y-p.y))/(D*D),off=Math.abs(cross(p,n,{x:cx,y:cy}))/D;if(t<.04||t>.96||off>D*.13)continue;const score=L/D-.6*off/D+.25*align;if(!bestEdge||score>bestEdge.score)bestEdge={line:[(v.y-u.y)/L,(u.x-v.x)/L,((v.y-u.y)*u.x+(u.x-v.x)*u.y)/L],score}}return bestEdge?.line||null});
  if(lines.every(Boolean)){const outer=lines.map((l,i)=>{const a=lines[(i+3)%4],det=a[0]*l[1]-l[0]*a[1];return Math.abs(det)<.05?null:{x:(a[2]*l[1]-l[2]*a[1])/det,y:(a[0]*l[2]-l[0]*a[2])/det}});if(outer.every(Boolean)&&outer.every((p,i)=>dist(p,q[i])<Math.min(w,h)*.14)&&area(outer)/area(hullPoints)>.96&&area(outer)/area(hullPoints)<1.20){const old=best;for(let i=0;i<4;i++)score(outer.slice(i).concat(outer.slice(0,i)));if(best!==old&&best)best.score+=.25}}
  let rect=null,arMin=Infinity;for(let i=0;i<hullPoints.length;i++){const a=hullPoints[i],b=hullPoints[(i+1)%hullPoints.length],d=dist(a,b);if(d<8)continue;const ux=(b.x-a.x)/d,uy=(b.y-a.y)/d,vx=-uy,vy=ux;let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const p of hullPoints){const u=p.x*ux+p.y*uy,v=p.x*vx+p.y*vy;x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}const ar=(x1-x0)*(y1-y0);if(ar<arMin){arMin=ar;rect=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([u,v])=>({x:u*ux+v*vx,y:u*uy+v*vy}))}}
 if(rect&&area(hullPoints)/arMin>.92&&Math.min(dist(q[0],q[1]),dist(q[2],q[3]))/Math.max(dist(q[0],q[1]),dist(q[2],q[3]))>.90&&Math.min(dist(q[1],q[2]),dist(q[3],q[0]))/Math.max(dist(q[1],q[2]),dist(q[3],q[0]))>.90){const original=best;for(let i=0;i<4;i++)score(rect.slice(i).concat(rect.slice(0,i)));if(best&&best!==original)best.score-=.15}
 }
}
 const queue=new Int32Array(n),seen=new Uint8Array(n),mins=new Int32Array(h),maxs=new Int32Array(h);
 const base=otsu(g),thresholds=[base,base*.75,base*.56,base*.38,base+18].map(t=>clamp(t|0,28,225));
 for(const [arr,t] of [[g,base],[red,175],[neutral,175],[g,185],[red,195],[neutral,195],...[...new Set(thresholds)].map(t=>[g,t]),...[g,red,neutral].flatMap(v=>[155,175,185,195,210,225].map(t=>[v,t]))]){
  seen.fill(0);const comps=[];
  for(let i=0;i<n;i++){if(seen[i]||arr[i]<t)continue;let head=0,tail=1;queue[0]=i;seen[i]=1;mins.fill(w);maxs.fill(-1);let minY=h,maxY=0;
   while(head<tail){const k=queue[head++],x=k%w,y=k/w|0;mins[y]=Math.min(mins[y],x);maxs[y]=Math.max(maxs[y],x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    for(const v of [x?k-1:-1,x<w-1?k+1:-1,y?k-w:-1,y<h-1?k+w:-1])if(v>=0&&!seen[v]&&arr[v]>=t){seen[v]=1;queue[tail++]=v}}
   if(tail<n*.025||tail>n*.94)continue;const pts=[];for(let y=minY;y<=maxY;y++)if(maxs[y]>=0){pts.push({x:mins[y],y});if(maxs[y]>mins[y])pts.push({x:maxs[y],y})}const hh=hull(pts),q=reduceQuad(hh),ar=area(q);if(q.length!==4||ar<1||tail/ar<.62||ar/area(hh)<.84)continue;consider(q,hh);comps.push({h:hh,ar,tail})
  }
  // A tiny dark seam can split two otherwise touching envelopes into separate components.
  if(mode==='pair')for(let a=0;a<Math.min(8,comps.length);a++)for(let b=a+1;b<Math.min(8,comps.length);b++){let A=comps[a],B=comps[b];if(A.ar/B.ar<.56||A.ar/B.ar>1.8)continue;const hh=hull(A.h.concat(B.h)),q=reduceQuad(hh),ar=area(q);if(q.length===4&&(A.tail+B.tail)/ar>.82&&ar/area(hh)>.91)consider(q)}
  if(mode==='paper'&&best?.rules>=10&&best.score>3.5)break;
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
function virtualPose(w,h){const angle=1.10,a=[1,0,0],b=[0,Math.cos(angle),-Math.sin(angle)],z=[0,-Math.sin(angle),-Math.cos(angle)],f=Math.max(w,h)*.95;return {a,b,z,t:[0,.70,3.8],f,cx:w/2,cy:h/2}}
root.BetweenGeometry={detect,homography,project,matrix,pose,project3,virtualPose};
})(typeof self!=='undefined'?self:globalThis);


