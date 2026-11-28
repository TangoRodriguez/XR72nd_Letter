(function(){'use strict';
const old=window.XRPaper,W=16,H=22,alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const refs=[
['gold','vrS2urm2sriyubGyrbCspre1qa6tqqmoqqippaajpqW4qLe5trSxsbGxsLCurZ2ir6y0trKxrq2trq+trKucorCnsbKvr6yqrK2sq6usoaenpa2wr6+sq6+vr62vsKSsp6CqrKysrbCzs7O0tLeutKGdp6ipqauvs7W4urzBucWhm6Wmpqipra+ytri8w73Hnpmho6OlqKuusbO1u8K4xJ2VnJ6go6apra+wtLzBtsWXkZmbnqCkqKutrrS7v7fGlo+YmZ2fo6aqra+2u8C9ypKOl5ebnaGkp6ywt7vCv8uRjZaXmZqfo6ersLi7xMPPjouUlZeZnaGlqrC4vcbDz4yJkpSWmJygpaiwub7HxM+KiZKUl5mcoKSpsLnAx8POiYeQlJaZnKCkqK65wcfBzYaCj5KWmZygpKiuucHGvs2Eg4GHi46RlZmdo6uzt8PPfoKFiY6SlZidoKawuL7Fyw=='],
['feather','tri5t7i0qpmjqaqmna2Zlbu2s6Wtp5mmp5aVkpiKjqa4tayssrOzs7OvnqWrqK6ws5SZpKmxsLCvra2tqZGKrJiPq62wrq2sq6mpnaqroaanq6+trKqpqKempqCpqaanrqqrqqmnp6alpKSlpqajpa2mqKalpKSjo6KhoqGjn6Kql6ekpKOjoqGhoKCfoJ2gpZekoqKhoJ+fnp2dnZ2YnqOfoqGgoKCfn56dnJydkp2hnaCgn5+fn56dnJucnJaboZ2fnp6enp2dnJubm5uZm6Cbn56dnZ2cnJybmpqamJqgnJ2bmpqampqamZmYmJWZnpubmZiXlpaVlpeYmJiVmZ6ZlpSSkZCPj5CWmJeYlZmblZCNi4qKiYmKk5aWl5WWm5CKiIaFhYSEgY+VlpaUl5qPhYKBgYGBgXiIjJaUk5aajoB+e2x0aGxxdYiSkpOYmI5+e3l4dXV4eYKUkpSUkg=='],
['feather','qrvFv8fIv627wLm5rMGmjsjLyb3DwbK9vq+vr7ivsrjAy8LEycrKycrHucHHxMu5w7KxvMHJycrKysrKxLGvvKeuxcfLysrJysnJvMrKw7K4xsrKysnKycnJycPKy8i2tsfKysrKysrKycnKysvHsbzGycnJycnJycjIyMjIxbGyusnIycnJycjIyMjHx8WutbrJyMjIx8bHx8fGxsbBrK7DycnIyMjHx8fHxsbHvK6yw8jJyMjIx8fHxsXGx8CossbHyMjIx8bHx8bFxcXDrrHDx8jIx8fHxsbFxMTEwqWyxMbGx8bGx8bGxcXEw8CvrsPExMTExMTDw8LCwsLApLLBw8PEw8PDw8LCwsPCwLKswMLBwsLCwsHBwMDAwL+ks77BwcHBwcLBu8C/wMC+tK6+wMHBv8HBvrm6tsHAv6a2vr/Av661qK+0rbi/v8C2lq26qLekrKKkp5uolaaUeQ=='],
['feather','iqC0o7amn5Cgrqewobickrq9va65tqm0t6WpqrKmprSuvba4v8DBwcK/srq+ub29tqGjsLW/v8DAwcPDvKijvpectbq/vr+/wcHCtcHBubysuL2+vr6/v8DBwrvCwr+4p7q+vr++v8DAwMDAwcO/trC6vr6/v7/AwMDAwMHDv7Olrr29vr+/v8DBwcHBw8Gzqq6+vr6/v7+/wcHBwsS/rpq3v76/v7+/wMHBwcPFurOctL6/v7+/wMHBwcHCxb+rlrK7vr/AwL/BwcHBw8TDtJmstr3AwMDAwMHBwcLEw6qWrLC4vb/AwcHCwsLCxMG2l6utsLa5vcDAwcHBw8TDqpirrK2vsLa+wMDAwcTFwrqWqqysrq6wuL/AwMHDxMOsmqqtrK6trrO7usHBw8TDvpmrrK2ura+ws7a8uMXGxLGdq6ysrZ6lmaGsrrrDxcXBiKKunKuZoZWYnZysm62fjw==']];
function decode(s){let out=[],n=0,b=0;for(const c of s.replace(/=+$/,'')){b=b<<6|alphabet.indexOf(c);n+=6;if(n>=8){n-=8;out.push(b>>n&255)}}if(out.length!==W*H)throw Error('Reference length '+out.length);return out}
const models=refs.map(([family,s])=>({family,feat:features(decode(s))}));
function features(a){let out=[];for(let y=0;y<H;y++)for(let x=0;x<W-1;x++)out.push(a[y*W+x+1]-a[y*W+x]);for(let y=0;y<H-1;y++)for(let x=0;x<W;x++)out.push(a[(y+1)*W+x]-a[y*W+x]);return out}
function corr(a,b){let ab=0,aa=0,bb=0;for(let i=0;i<a.length;i++){const v=Math.max(-18,Math.min(18,a[i])),u=Math.max(-18,Math.min(18,b[i]));if(Math.abs(u)<3)continue;ab+=v*u;aa+=v*v;bb+=u*u}return ab/Math.sqrt(Math.max(1,aa*bb))}
function detect(g,w,h,rgba,prior,priorFamily,localOnly=false){
 const {homography,project}=old,n=w*h;if(n<100)return null;const hist=new Uint32Array(256);for(const v of g)hist[v]++;let lo=0,hi=255,c=0;while(lo<255&&(c+=hist[lo])<n*.025)lo++;c=0;while(hi>0&&(c+=hist[hi])<n*.025)hi--;if(hi-lo>=12&&hi<140)g=Uint8Array.from(g,v=>Math.max(0,Math.min(255,v*210/hi)));
 function sample(x,y){if(x<0||y<0||x>=w-1||y>=h-1)return -1;let ix=x|0,iy=y|0,fx=x-ix,fy=y-iy,k=iy*w+ix;return g[k]*(1-fx)*(1-fy)+g[k+1]*fx*(1-fy)+g[k+w]*(1-fx)*fy+g[k+w+1]*fx*fy}
 function grid(q){const m=homography(q);if(!m)return null;let a=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(const dy of [-.30,0,.30])for(const dx of [-.30,0,.30]){let p=project(m,(x+.5+dx)/W,(y+.5+dy)/H),v=sample(p.x,p.y);if(v<0)return null;s+=v}a[y*W+x]=s/9}return features(a)}
 function goldScore(q){const m=homography(q);if(!m)return -1;const profile=[];for(let i=0;i<=240;i++){let v=0;for(let j=0;j<15;j++){let p=project(m,.22+j*.56/14,i/240),s=sample(p.x,p.y);if(s<0)return -1;v+=s/15}profile.push(v)}let best=-1;for(const phase of [-1,0,1]){let count=0,sum=0,offset=0;for(let i=0;i<15;i++){const k=Math.round((.185+i*.0474)*240)+phase;let peak=0,at=0;for(let d=-1;d<=1;d++){const j=k+d,v=(profile[j-3]+profile[j+3])/2-profile[j];if(v>peak){peak=v;at=d}}if(peak>=1.25)count++;sum+=Math.min(8,peak);offset+=Math.abs(at)}if(count>=10)best=Math.max(best,.40+count*.026+sum/1200-offset*.002)}return best}
 function quality(q,family){const f=grid(q);if(!f)return -1;const c=Math.max(...models.filter(r=>r.family===family).map(r=>corr(f,r.feat)));if(family==='gold'){const g=goldScore(q);return g<0||c<.26?-1:g+Math.max(0,c)*.1}return c}
 let best=null,feather=null;
 function consider(q,family){if(q.some(p=>p.x<0||p.y<0||p.x>=w-1||p.y>=h-1))return;let z=quality(q,family);const rw=(Math.hypot(q[1].x-q[0].x,q[1].y-q[0].y)+Math.hypot(q[2].x-q[3].x,q[2].y-q[3].y))/2,rh=(Math.hypot(q[3].x-q[0].x,q[3].y-q[0].y)+Math.hypot(q[2].x-q[1].x,q[2].y-q[1].y))/2;z-=.35*Math.abs(Math.log(rh/rw/(family==='feather'?490/360:386/300)));if(family==='feather'&&z>(feather?.score||.60))feather={q,m:homography(q),family,score:z};if(z>(best?.score||.36))best={q,m:homography(q),family,score:z}}
 function lines(vertical){let len=vertical?w:h,span=vertical?h:w,results=[],edges=[];for(let y=2;y<h-2;y+=2)for(let x=2;x<w-2;x+=2){let k=y*w+x,dx=g[k+2]-g[k-2],dy=g[k+2*w]-g[k-2*w],a=vertical?Math.abs(dx):Math.abs(dy),b=vertical?Math.abs(dy):Math.abs(dx);if(a>=3&&a>=b*.8)edges.push([vertical?x:y,vertical?y:x,Math.min(a,45)])}
 for(let angle=-24;angle<=24;angle+=3){let slope=Math.tan(angle*Math.PI/180),pad=Math.ceil(span*.3),acc=new Float32Array(len+2*pad);for(const [u,v,a] of edges){let i=Math.round(u-slope*(v-span/2))+pad;if(i>0&&i<acc.length-1){acc[i]+=a;acc[i-1]+=a*.45;acc[i+1]+=a*.45}}for(let i=2;i<acc.length-2;i++)if(acc[i]>60&&acc[i]>=acc[i-1]&&acc[i]>=acc[i+1])results.push({u:i-pad,s:slope,v:acc[i]})}
 results.sort((a,b)=>b.v-a.v);let selected=[];for(const r of results){if(r.u<-.1*len||r.u>1.1*len||selected.some(z=>Math.abs(z.u-r.u)<len*.035&&Math.abs(z.s-r.s)<.20))continue;selected.push(r);if(selected.length===12)break}return selected}
 function intersection(v,b){let x=(v.u+v.s*(b.u-h/2-b.s*w/2))/(1-v.s*b.s);return{x,y:b.u+b.s*(x-w/2)}}
 // Revalidate a small neighborhood of the last pose before expensive full-frame search.
 if(prior&&prior.length===4&&priorFamily){
  const center={x:prior.reduce((s,p)=>s+p.x,0)/4,y:prior.reduce((s,p)=>s+p.y,0)/4};
  const step=Math.max(2,Math.round(Math.min(w,h)*.009));
  for(const scale of [1,.98,1.02])for(const dy of [-step,0,step])for(const dx of [-step,0,step]){
   if(scale!==1&&dx!==0&&dy!==0)continue;
   consider(prior.map(p=>({x:center.x+(p.x-center.x)*scale+dx,y:center.y+(p.y-center.y)*scale+dy})),priorFamily);
  }
  const local=priorFamily==='feather'?feather:best;
  if(local&&local.family===priorFamily&&local.score>=(priorFamily==='feather'?.64:.67))return local;
 }
 if(localOnly)return null;
 const vs=lines(true),hs=lines(false),pairs=(ls,len)=>ls.flatMap((a,i)=>ls.slice(i+1).map(b=>a.u<b.u?[a,b]:[b,a])).filter(([a,b])=>b.u-a.u>len*.22&&Math.abs(a.s-b.s)<.24);
 for(const [l,r] of pairs(vs,w))for(const [t,b] of pairs(hs,h)){let q=[intersection(l,t),intersection(r,t),intersection(r,b),intersection(l,b)];let dx=(Math.hypot(q[1].x-q[0].x,q[1].y-q[0].y)+Math.hypot(q[2].x-q[3].x,q[2].y-q[3].y))/2,dy=(Math.hypot(q[3].x-q[0].x,q[3].y-q[0].y)+Math.hypot(q[2].x-q[1].x,q[2].y-q[1].y))/2;if(dy/dx<.95||dy/dx>1.95||dx*dy<n*.09)continue;let m=homography(q);if(!m)continue;for(const [family,x,y,yy] of [['gold',.08,.06,.94],['feather',.072,.052,.94]]){let a=-x/(1-2*x),c=(1-x)/(1-2*x),d=-y/(yy-y),e=(1-y)/(yy-y);consider([[a,d],[c,d],[c,e],[a,e]].map(([x,y])=>project(m,x,y)),family);if(family==='gold')consider(q,family)}}
 if(prior)for(const family of ['gold','feather'])consider(prior,family);
 if(feather&&feather.score>=.64)return feather;if(best&&best.score>.66&&best.family==='gold')return best;
 const fallback=old.detect(g,w,h,rgba,prior);if(fallback){consider(fallback.q,'gold');consider(fallback.q,'feather')}
 return feather&&feather.score>=.64?feather:best&&best.family==='gold'&&best.score>.66?best:null;
}
window.XRPaper={...old,detect};})();