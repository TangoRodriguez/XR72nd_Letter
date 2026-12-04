(function(){'use strict';
const old=window.XRPaper,W=16,H=22,alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const refs=[
['gold','vrS2urm2sriyubGyrbCspre1qa6tqqmoqqippaajpqW4qLe5trSxsbGxsLCurZ2ir6y0trKxrq2trq+trKucorCnsbKvr6yqrK2sq6usoaenpa2wr6+sq6+vr62vsKSsp6CqrKysrbCzs7O0tLeutKGdp6ipqauvs7W4urzBucWhm6Wmpqipra+ytri8w73Hnpmho6OlqKuusbO1u8K4xJ2VnJ6go6apra+wtLzBtsWXkZmbnqCkqKutrrS7v7fGlo+YmZ2fo6aqra+2u8C9ypKOl5ebnaGkp6ywt7vCv8uRjZaXmZqfo6ersLi7xMPPjouUlZeZnaGlqrC4vcbDz4yJkpSWmJygpaiwub7HxM+KiZKUl5mcoKSpsLnAx8POiYeQlJaZnKCkqK65wcfBzYaCj5KWmZygpKiuucHGvs2Eg4GHi46RlZmdo6uzt8PPfoKFiY6SlZidoKawuL7Fyw=='],
['feather','tri5t7i0qpmjqaqmna2Zlbu2s6Wtp5mmp5aVkpiKjqa4tayssrOzs7OvnqWrqK6ws5SZpKmxsLCvra2tqZGKrJiPq62wrq2sq6mpnaqroaanq6+trKqpqKempqCpqaanrqqrqqmnp6alpKSlpqajpa2mqKalpKSjo6KhoqGjn6Kql6ekpKOjoqGhoKCfoJ2gpZekoqKhoJ+fnp2dnZ2YnqOfoqGgoKCfn56dnJydkp2hnaCgn5+fn56dnJucnJaboZ2fnp6enp2dnJubm5uZm6Cbn56dnZ2cnJybmpqamJqgnJ2bmpqampqamZmYmJWZnpubmZiXlpaVlpeYmJiVmZ6ZlpSSkZCPj5CWmJeYlZmblZCNi4qKiYmKk5aWl5WWm5CKiIaFhYSEgY+VlpaUl5qPhYKBgYGBgXiIjJaUk5aajoB+e2x0aGxxdYiSkpOYmI5+e3l4dXV4eYKUkpSUkg=='],
['feather','qrvFv8fIv627wLm5rMGmjsjLyb3DwbK9vq+vr7ivsrjAy8LEycrKycrHucHHxMu5w7KxvMHJycrKysrKxLGvvKeuxcfLysrJysnJvMrKw7K4xsrKysnKycnJycPKy8i2tsfKysrKysrKycnKysvHsbzGycnJycnJycjIyMjIxbGyusnIycnJycjIyMjHx8WutbrJyMjIx8bHx8fGxsbBrK7DycnIyMjHx8fHxsbHvK6yw8jJyMjIx8fHxsXGx8CossbHyMjIx8bHx8bFxcXDrrHDx8jIx8fHxsbFxMTEwqWyxMbGx8bGx8bGxcXEw8CvrsPExMTExMTDw8LCwsLApLLBw8PEw8PDw8LCwsPCwLKswMLBwsLCwsHBwMDAwL+ks77BwcHBwcLBu8C/wMC+tK6+wMHBv8HBvrm6tsHAv6a2vr/Av661qK+0rbi/v8C2lq26qLekrKKkp5uolaaUeQ=='],
['feather','iqC0o7amn5Cgrqewobickrq9va65tqm0t6WpqrKmprSuvba4v8DBwcK/srq+ub29tqGjsLW/v8DAwcPDvKijvpectbq/vr+/wcHCtcHBubysuL2+vr6/v8DBwrvCwr+4p7q+vr++v8DAwMDAwcO/trC6vr6/v7/AwMDAwMHDv7Olrr29vr+/v8DBwcHBw8Gzqq6+vr6/v7+/wcHBwsS/rpq3v76/v7+/wMHBwcPFurOctL6/v7+/wMHBwcHCxb+rlrK7vr/AwL/BwcHBw8TDtJmstr3AwMDAwMHBwcLEw6qWrLC4vb/AwcHCwsLCxMG2l6utsLa5vcDAwcHBw8TDqpirrK2vsLa+wMDAwcTFwrqWqqysrq6wuL/AwMHDxMOsmqqtrK6trrO7usHBw8TDvpmrrK2ura+ws7a8uMXGxLGdq6ysrZ6lmaGsrrrDxcXBiKKunKuZoZWYnZysm62fjw==']];
function decode(s){let out=[],n=0,b=0;for(const c of s.replace(/=+$/,'')){b=b<<6|alphabet.indexOf(c);n+=6;if(n>=8){n-=8;out.push(b>>n&255)}}if(out.length!==W*H)throw Error('Reference length '+out.length);return out}
const models=refs.map(([family,s])=>({family,feat:features(decode(s))}));

const blueRefs=[
'fH1+fn5/jpeIhYaGhISRkX6Af42Dh5GIh5uRjouYmYl+gIaGgYB/fn+DioWBgYB+gJmVioaAgICAgIGBgYqPfpGahIKAgICAgICAiIGBhX+Eg4CAgICAgICAgIWAgIJ+foF/gICAgICAgICAgICCf36AfoCAgICAgICAgICAgn9/h3+AgICAgIGBgICAgIKAf4d+gICAgIGCgoGAgICDgH+AfoCAgICBgoKBgICAhIB/gn6AgICAgYGCgYCAgIOAfn9+gICAgICAgICAgICBfn6BfoCAgICAgICAgICAgn9+f35+gICAgICAgICAgIJ+fn9+fn6AgICAgICAgICBfn1/fn5+foCAgIB/f3+AgX5+gH5+fn5+fn9/fn5+f4F+fYB+fn5+fn5+gX5+fn5/fXx/fn5+fn5+f4eChH5+gH1+gH9/gIyGkIyHjIR/f398fH1+fX5+gIF+fn59fn59fQ==',
'goGBgICAjpaIg4aIhoiVmIGCgo6FiJKLiZySjo6YmImBgYiHgYCAgICDioSCg4GChJqWjIeAgICAgICBgoyQgpSahYKAgICAgICAiIGBhoSIg4CAgICAgICAgIWAgIKDgoKAgICAgICAgICAgICDg4KCgICAgICAgICAgICBg4SDiYCAgICAgYGBgICBgYOEg4mAgICAgYGBgYGBgIGEhISDgICAgICAgIGBgYGBhYOCg4CAgICAgICBgICBgYSEg4KAgICAgICAgYGBgYGDhIOEgYCAgICBgYGBgIGAgoSDgoGBgYGAgYCAgIGAgIKEg4KAgYGAgICAgICAgICDhIOBgIGAgICAgICAgICAg4SEgoCAgICAgICAgICAgIOFg4OAgICAgICBhoCAgICCg4OCgIGBgYCBg4mGiICBgoSDhIODg5CLlo+LkIeCgoKDhoSDhIOEhIWEhIWEhYSGiQ==',
'hYOCg4KFkpqLh4uJh4mVk4KCgo+FiJKKiJqSjYuWl4SCg4mIgYCAgICCiYWCg4J9hJuZjIiAgICAgH+AgoqQfpSdhoOAgICAgICAiIGAhH6IhICAgICAgICAgIR/gIF+g4OAgICAgICAgICAgICAf4KCgICAgICAgICAgICAgYCCiYCAgICAgICAgICAgIGAg4qAgICAgICAgICAgICDgYWDgICAgICAgICAgICAhIKGhYCAgICAgICAgICAgIGCh4SBgICAgICAgICAgICBgoeGgoGAgICAgICAgICAgYKHh4aCgYGAgICAgICAgIKBh4eGhYOCgYCAgICAgICCgoiHhoaGhIKAgICAgICAgYKIh4aGhoaEgYCAgICAgIGDh4iGhoaGhoSChYCAgICBgoeHhoaGh4aGhomFh4CBgoGHh4aGh5SPmZONkIaBgYGBiIeGh4aHiIiHhYOCgYGAfw=='
].map(s=>centerBlue(decode(s)));
function centerBlue(a){const center=[];for(let y=7;y<17;y++)for(let x=4;x<12;x++)center.push(a[y*W+x]);center.sort((a,b)=>a-b);const baseline=center[center.length>>1];return Array.from(a,v=>Math.max(0,Math.min(40,v-baseline)))}
function blueCorr(a,b,start,end){let ab=0,aa=0,bb=0;for(let i=start;i<end;i++){ab+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]}return ab/Math.sqrt(Math.max(1,aa*bb))}
function blueSimilarity(a){const f=centerBlue(a);if(Math.max(...f.slice(0,6*W))<4||Math.max(...f.slice(17*W))<3)return -1;let best=-1;for(const b of blueRefs){const whole=blueCorr(f,b,0,W*H),top=blueCorr(f,b,0,6*W),bottom=blueCorr(f,b,17*W,22*W);if(top>=.57&&bottom>=.53&&whole>=.65)best=Math.max(best,.5*whole+.25*top+.25*bottom)}return best}

const skyRefs=["n6OlqaeoqamqqqmpqKinoqCBfn9+fn5+gICAgICBiaeeeHR1dXV2dXV2dnZ1dn+nnXZzdHNzdHV1dnd2dnV9ppt2c3Rzc3R0dHN1dnZ2faWad3V0dHV1dHNzdHV2dn6jmXd0dHN1dnV0c3N0dXZ9pJF0cnJzdXZ2dXRzdHV1faONcnBxcnN3dnV0dHR1dXyijHJwcXJydnZ2dXN0dHV8oYtycHFycnZ2d3R0dHR1e6GKcnBxcXN2dnZ1dXRzdXuhiXFsbHFzdHV2dXV0dHR6nnVrbGtuc3V2dnV1dXNyep5xbGttbW90dHV2dXVxcXmcb2xtb25vb3R2dXR0c3J4m3pubG1tbW90dXV0cnFxeJl8cGxra2xucXV1dHJxcXWIfHBtbGprbW5ydXNycG9ygn1wbmxra25tbXBwb3BvdIV+dHJycG9wcHFycnJycnZ7fn5+fHd1dnZ3eHuBe36Efg==","j5KUl5mbnZ+hoqSkpaempZN+fn9/f4KCg4KEhYaHjqaTd3V3d3h5enp6fHx7fYSlknd1d3d4eXp6ent7e3yEpJN5dnZ3eHl5eXp6e3t8hKOTeXZ3d3d4eXl5eXp7fISik3l2dnd3eHh4eHl5enyDoZJ3dnZ3d3h4eHh4eHl7gqCRd3Z3d3d4eHh4eHh5eoGgkXd2dnZ2dnh4eHh4eXh/nZJ5dnZ2dnd4eHh4eXh4fp2SenZ2dnd4eHd5eHh4eH6aknpzcnZ4eHh4eHh4eHh9mX10c3J0d3h4eHh4eHd4fZh5dHNzc3N2eHh4eHh4eHyWeHR0dHRzc3h4eHh4eHZ8lYB4dnV0c3V4eHh4dnd3e5ODeHZ1c3N0d3h3d3Z2dnmHg3l2dnVzc3N1dnZ2dXV3gYR5dnZ0dXZzc3R1dXR1eIOFfXp7eXh4dnZ2dnV1d3l8hYiKiIGAgH5+fX6CfoCEgQ=="].map(s=>centerBlue(decode(s)));
function skySimilarity(a){const f=centerBlue(a),top=f.slice(0,W);if(top.reduce((s,v)=>s+v,0)/W<7)return -1;const whole=Math.max(...skyRefs.map(b=>blueCorr(f,b,0,W*H)));return whole>=.72?whole:-1}
function features(a){let out=[];for(let y=0;y<H;y++)for(let x=0;x<W-1;x++)out.push(a[y*W+x+1]-a[y*W+x]);for(let y=0;y<H-1;y++)for(let x=0;x<W;x++)out.push(a[(y+1)*W+x]-a[y*W+x]);return out}
function corr(a,b){let ab=0,aa=0,bb=0;for(let i=0;i<a.length;i++){const v=Math.max(-18,Math.min(18,a[i])),u=Math.max(-18,Math.min(18,b[i]));if(Math.abs(u)<3)continue;ab+=v*u;aa+=v*v;bb+=u*u}return ab/Math.sqrt(Math.max(1,aa*bb))}

// Fit each printed inner border independently. The corners of the outer page
// are recovered by extrapolating the perspective transform of that frame.
function refineFrame(g,w,h,q,family,blue=null){
 const m=old.homography(q);if(!m)return null;
 const x0=family==='sky'?.07:family==='feather'?.072:.08,x1=1-x0,y0=family==='sky'?.057:family==='feather'?.052:.06,y1=family==='sky'?.945:.94;
 const ends=[[x0,y0,x1,y0],[x1,y0,x1,y1],[x1,y1,x0,y1],[x0,y1,x0,y0]];
 const sample=(x,y)=>{if(x<1||y<1||x>=w-2||y>=h-2)return NaN;const i=x|0,j=y|0,u=x-i,v=y-j,k=j*w+i;return g[k]*(1-u)*(1-v)+g[k+1]*u*(1-v)+g[k+w]*(1-u)*v+g[k+w+1]*u*v};
 const span=Math.min(Math.hypot(q[1].x-q[0].x,q[1].y-q[0].y),Math.hypot(q[2].x-q[3].x,q[2].y-q[3].y));
 if(span<55)return null;
 const radius=Math.max(5,Math.min(28,Math.round(span*(family==='feather'?.045:.075)))),band=Math.max(2,Math.min(5,span*.009));
 function fit(points){if(points.length<8)return null;let sx=0,sy=0,sxx=0,sxy=0;for(const p of points){sx+=p.t;sy+=p.d;sxx+=p.t*p.t;sxy+=p.t*p.d}const n=points.length,den=n*sxx-sx*sx;if(den<1e-5)return null;const b=(n*sxy-sx*sy)/den,a=(sy-b*sx)/n;return {a,b}}
 const lines=[];
 for(const [u,v,uu,vv] of ends){
  const a=old.project(m,u,v),b=old.project(m,uu,vv),dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L;if(L<40)return null;
  const pts=[];
  for(let i=0;i<30;i++){
   const t=.19+.62*i/29,x=a.x+t*dx,y=a.y+t*dy;let best=-Infinity,offset=0;
   for(let d=-radius;d<=radius;d++){
    const cx=x+nx*d,cy=y+ny*d,mid=sample(cx,cy),left=sample(cx-nx*band,cy-ny*band),right=sample(cx+nx*band,cy+ny*band);
    // A printed dark stroke has brighter paper on BOTH sides; a shadow
    // boundary or the edge of the table generally does not.
    let val=Math.min(left-mid,right-mid)-Math.abs(d)*.08;if(family==='feather'&&blue){const at=(x,y)=>blue[Math.round(y)*w+Math.round(x)];const c=at(cx,cy),a=at(cx-nx*band,cy-ny*band),b=at(cx+nx*band,cy+ny*band);const chrom=Math.min(c-a,c-b);if(Number.isFinite(chrom))val=.45*val+1.35*chrom-Math.abs(d)*.035}
    if(family==='sky'&&blue){const at=(x,y)=>blue[Math.round(y)*w+Math.round(x)];const contrast=Math.abs(at(cx-nx*band,cy-ny*band)-at(cx+nx*band,cy+ny*band));if(Number.isFinite(contrast))val=.35*Math.abs(left-right)+contrast-Math.abs(d)*.18}if(val>best){best=val;offset=d}
   }
   if(best>=1.35)pts.push({t,d:offset});
  }
  // Robust line model: consensus over sample pairs; reject feathers, glare,
  // and isolated texture rather than letting them pull the border.
  let chosen=[],error=Infinity;
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
   if(pts[j].t-pts[i].t<.22)continue;const slope=(pts[j].d-pts[i].d)/(pts[j].t-pts[i].t),off=pts[i].d-slope*pts[i].t;if(Math.abs(slope)>radius*1.8)continue;
   const inliers=pts.filter(p=>Math.abs(p.d-off-slope*p.t)<=Math.max(1.6,span*.0035));
   const e=inliers.reduce((s,p)=>s+Math.abs(p.d-off-slope*p.t),0)/Math.max(1,inliers.length)+Math.abs(off+slope*.5)*.035;
   if(inliers.length>chosen.length||inliers.length===chosen.length&&e<error){chosen=inliers;error=e}
  }
  const f=fit(chosen);if(!f||chosen.length<(family==='feather'?10:15)||chosen.at(-1).t-chosen[0].t<.32)return null;
  const p={x:a.x+nx*f.a,y:a.y+ny*f.a},r={x:b.x+nx*(f.a+f.b),y:b.y+ny*(f.a+f.b)};lines.push([p,r]);
 }
 function intersect([a,b],[c,d]){const x=b.x-a.x,y=b.y-a.y,u=d.x-c.x,v=d.y-c.y,den=x*v-y*u;if(Math.abs(den)<1e-5)return null;const t=((c.x-a.x)*v-(c.y-a.y)*u)/den;return{x:a.x+t*x,y:a.y+t*y}}
 const inner=lines.map((l,i)=>intersect(lines[(i+3)%4],l));if(inner.some(p=>!p))return null;
 const im=old.homography(inner);if(!im)return null;
 const out=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>old.project(im,(u-x0)/(x1-x0),(v-y0)/(y1-y0)));
 if(out.some((p,i)=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>=w-1||p.y>=h-1||Math.hypot(p.x-q[i].x,p.y-q[i].y)>span*.14))return null;
 if(!out.every((a,i)=>{const b=out[(i+1)%4],c=out[(i+2)%4];return(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)>span*span*.12}))return null;
 return out;
}

function detect(g,w,h,rgba,prior,priorFamily,localOnly=false){
 const {homography,project}=old,n=w*h;if(n<100)return null;const hist=new Uint32Array(256);for(const v of g)hist[v]++;let lo=0,hi=255,c=0;while(lo<255&&(c+=hist[lo])<n*.025)lo++;c=0;while(hi>0&&(c+=hist[hi])<n*.025)hi--;if(hi-lo>=12&&hi<140)g=Uint8Array.from(g,v=>Math.max(0,Math.min(255,v*210/hi)));
 const blue=rgba&&rgba.length===n*4?Float32Array.from({length:n},(_,i)=>(rgba[4*i+1]+rgba[4*i+2])*.5-rgba[4*i]):null;
 function sample(x,y){if(x<0||y<0||x>=w-1||y>=h-1)return -1;let ix=x|0,iy=y|0,fx=x-ix,fy=y-iy,k=iy*w+ix;return g[k]*(1-fx)*(1-fy)+g[k+1]*fx*(1-fy)+g[k+w]*(1-fx)*fy+g[k+w+1]*fx*fy}
 function grid(q){const m=homography(q);if(!m)return null;let a=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(const dy of [-.30,0,.30])for(const dx of [-.30,0,.30]){let p=project(m,(x+.5+dx)/W,(y+.5+dy)/H),v=sample(p.x,p.y);if(v<0)return null;s+=v}a[y*W+x]=s/9}return features(a)}
 function goldScore(q){const m=homography(q);if(!m)return -1;const profile=[];for(let i=0;i<=240;i++){let v=0;for(let j=0;j<15;j++){let p=project(m,.22+j*.56/14,i/240),s=sample(p.x,p.y);if(s<0)return -1;v+=s/15}profile.push(v)}let best=-1;for(const phase of [-1,0,1]){let count=0,sum=0,offset=0;for(let i=0;i<15;i++){const k=Math.round((.185+i*.0474)*240)+phase;let peak=0,at=0;for(let d=-1;d<=1;d++){const j=k+d,v=(profile[j-3]+profile[j+3])/2-profile[j];if(v>peak){peak=v;at=d}}if(peak>=1.25)count++;sum+=Math.min(8,peak);offset+=Math.abs(at)}if(count>=10)best=Math.max(best,.40+count*.026+sum/1200-offset*.002)}return best}
 function featherChroma(q){if(!blue)return -1;const m=homography(q);if(!m)return -1;const a=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=0;for(const dy of [-.24,.24])for(const dx of [-.24,.24]){const p=project(m,(x+.5+dx)/W,(y+.5+dy)/H),ix=Math.round(p.x),iy=Math.round(p.y);if(ix<0||iy<0||ix>=w||iy>=h)return -1;v+=blue[iy*w+ix]}a[y*W+x]=v*.25}return blueSimilarity(a)}
 function skyScore(q){
 if(!blue)return -1;const m=homography(q);if(!m)return -1;
 const chrom=(u,v)=>{const p=project(m,u,v),x=Math.round(p.x),y=Math.round(p.y);return x>=0&&y>=0&&x<w&&y<h?blue[y*w+x]:NaN};
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const top=mean([.18,.35,.65,.82].map(x=>chrom(x,.027))),inside=mean([.18,.35,.65,.82].map(x=>chrom(x,.095))),right=mean([.25,.42,.58].map(y=>chrom(.97,y)-chrom(.84,y)));
 if(!Number.isFinite(top+inside+right)||top-inside<7||right<5)return -1;
 const a=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=0;for(const dy of [-.24,.24])for(const dx of [-.24,.24])v+=chrom((x+.5+dx)/W,(y+.5+dy)/H);if(!Number.isFinite(v))return -1;a[y*W+x]=v*.25}
 const c=skySimilarity(a);if(c<0)return -1;
 const gray=(u,v)=>{const p=project(m,u,v);return sample(p.x,p.y)};
 const bird=mean([.475,.49,.505].map(x=>gray(x,.111))),bg=mean([.40,.60].map(x=>gray(x,.111)));
 if(bg-bird<5)return -1;
 const prof=[];for(let i=0;i<=240;i++){let v=0;for(let j=0;j<13;j++){const s=gray(.23+j*.54/12,i/240);if(s<0)return -1;v+=s/13}prof.push(v)}
 let best=0;for(const phase of [-1,0,1]){let count=0;for(let i=0;i<13;i++){const k=Math.round((.2452+i*.05007)*240)+phase;let peak=0;for(let d=-1;d<=1;d++){const j=k+d;peak=Math.max(peak,(prof[j-3]+prof[j+3])/2-prof[j])}if(peak>=1.25)count++}best=Math.max(best,count)}
 if(best<8)return -1;return .42*c+.35*best/13+.23;
 }
 function quality(q,family){if(family==='sky')return skyScore(q);let b=0;if(family==='feather'&&blue){b=featherChroma(q);if(b<0)return -1}const f=grid(q);if(!f)return -1;const c=Math.max(...models.filter(r=>r.family===family).map(r=>corr(f,r.feat)));if(family==='gold'){const g=goldScore(q);return g<0||c<.26?-1:g+Math.max(0,c)*.1}return blue?.length?(.75*b+.25*Math.max(0,c)):c}
 let best=null,feather=null,sky=null;
 function consider(q,family){if(q.some(p=>p.x<0||p.y<0||p.x>=w-1||p.y>=h-1))return;let z=quality(q,family);const rw=(Math.hypot(q[1].x-q[0].x,q[1].y-q[0].y)+Math.hypot(q[2].x-q[3].x,q[2].y-q[3].y))/2,rh=(Math.hypot(q[3].x-q[0].x,q[3].y-q[0].y)+Math.hypot(q[2].x-q[1].x,q[2].y-q[1].y))/2;z-=.35*Math.abs(Math.log(rh/rw/(family==='sky'?925/720:family==='feather'?490/360:386/300)));if(family==='sky'){if(z>(sky?.score||.58))sky={q,m:homography(q),family,score:z};return}if(family==='feather'&&z>(feather?.score||.60))feather={q,m:homography(q),family,score:z};if(z>(best?.score||.36))best={q,m:homography(q),family,score:z}}
 function lines(vertical){let len=vertical?w:h,span=vertical?h:w,results=[],edges=[];for(let y=2;y<h-2;y+=2)for(let x=2;x<w-2;x+=2){let k=y*w+x,dx=g[k+2]-g[k-2],dy=g[k+2*w]-g[k-2*w],a=vertical?Math.abs(dx):Math.abs(dy),b=vertical?Math.abs(dy):Math.abs(dx);if(a>=3&&a>=b*.8)edges.push([vertical?x:y,vertical?y:x,Math.min(a,45)])}
 for(let angle=-24;angle<=24;angle+=3){let slope=Math.tan(angle*Math.PI/180),pad=Math.ceil(span*.3),acc=new Float32Array(len+2*pad);for(const [u,v,a] of edges){let i=Math.round(u-slope*(v-span/2))+pad;if(i>0&&i<acc.length-1){acc[i]+=a;acc[i-1]+=a*.45;acc[i+1]+=a*.45}}for(let i=2;i<acc.length-2;i++)if(acc[i]>60&&acc[i]>=acc[i-1]&&acc[i]>=acc[i+1])results.push({u:i-pad,s:slope,v:acc[i]})}
 results.sort((a,b)=>b.v-a.v);let selected=[];for(const r of results){if(r.u<-.1*len||r.u>1.1*len||selected.some(z=>Math.abs(z.u-r.u)<len*.035&&Math.abs(z.s-r.s)<.20))continue;selected.push(r);if(selected.length===12)break}return selected}
 function intersection(v,b){let x=(v.u+v.s*(b.u-h/2-b.s*w/2))/(1-v.s*b.s);return{x,y:b.u+b.s*(x-w/2)}}
 function refineResult(r){if(!r)return null;const q=refineFrame(g,w,h,r.q,r.family,blue);if(!q)return r;const z=quality(q,r.family);if(z<Math.max(r.family==='gold'?.60:.62,r.score-(r.family==='feather'?.035:.12)))return r;return {...r,q,m:homography(q),refined:true}}
 // Revalidate a small neighborhood of the last pose before expensive full-frame search.
 if(prior&&prior.length===4&&priorFamily){
  const fitted=refineFrame(g,w,h,prior,priorFamily,blue);
  if(fitted){consider(fitted,priorFamily);const p=priorFamily==='sky'?sky:priorFamily==='feather'?feather:best;if(p&&p.score>=(priorFamily==='feather'?.68:.67)&&p.score>=quality(prior,priorFamily)-.025)return {...p,refined:true}}
  const center={x:prior.reduce((s,p)=>s+p.x,0)/4,y:prior.reduce((s,p)=>s+p.y,0)/4};
  const step=Math.max(2,Math.round(Math.min(w,h)*.009));
  for(const scale of [1,.98,1.02])for(const dy of [-step,0,step])for(const dx of [-step,0,step]){
   if(scale!==1&&dx!==0&&dy!==0)continue;
   consider(prior.map(p=>({x:center.x+(p.x-center.x)*scale+dx,y:center.y+(p.y-center.y)*scale+dy})),priorFamily);
  }
  const local=priorFamily==='sky'?sky:priorFamily==='feather'?feather:best;
  if(local&&local.family===priorFamily&&local.score>=(priorFamily==='feather'?.64:.67))return refineResult(local);
 }
 if(localOnly)return null;
 const vs=lines(true),hs=lines(false),pairs=(ls,len)=>ls.flatMap((a,i)=>ls.slice(i+1).map(b=>a.u<b.u?[a,b]:[b,a])).filter(([a,b])=>b.u-a.u>len*.22&&Math.abs(a.s-b.s)<.24);
 for(const [l,r] of pairs(vs,w))for(const [t,b] of pairs(hs,h)){let q=[intersection(l,t),intersection(r,t),intersection(r,b),intersection(l,b)];let dx=(Math.hypot(q[1].x-q[0].x,q[1].y-q[0].y)+Math.hypot(q[2].x-q[3].x,q[2].y-q[3].y))/2,dy=(Math.hypot(q[3].x-q[0].x,q[3].y-q[0].y)+Math.hypot(q[2].x-q[1].x,q[2].y-q[1].y))/2;if(dy/dx<.95||dy/dx>1.95||dx*dy<n*.09)continue;let m=homography(q);if(!m)continue;for(const [family,x,y,yy] of [['gold',.08,.06,.94],['feather',.072,.052,.94],['sky',.07,.057,.945]]){let a=-x/(1-2*x),c=(1-x)/(1-2*x),d=-y/(yy-y),e=(1-y)/(yy-y);consider([[a,d],[c,d],[c,e],[a,e]].map(([x,y])=>project(m,x,y)),family);if(family==='gold'||family==='sky')consider(q,family)}}
 if(prior)for(const family of ['gold','feather','sky'])consider(prior,family);if(sky&&sky.score>=.72)return refineResult(sky);
 if(feather&&feather.score>=.66)return refineResult(feather);if(best&&best.score>.66&&best.family==='gold')return refineResult(best);
 const fallback=old.detect(g,w,h,rgba,prior);if(fallback){consider(fallback.q,'gold');consider(fallback.q,'feather');consider(fallback.q,'sky')}
 return refineResult(sky&&sky.score>=.67?sky:feather&&feather.score>=.64?feather:best&&best.family==='gold'&&best.score>.66?best:null);
}
window.XRPaper={...old,detect,refineFrame,blueSimilarity,skySimilarity};})();