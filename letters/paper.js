(function(){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
function hull(p){p.sort((a,b)=>a.x-b.x||a.y-b.y);let l=[],r=[];for(const a of p){while(l.length>1&&cross(l.at(-2),l.at(-1),a)<=0)l.pop();l.push(a)}for(const a of p.slice().reverse()){while(r.length>1&&cross(r.at(-2),r.at(-1),a)<=0)r.pop();r.push(a)}return l.slice(0,-1).concat(r.slice(0,-1))}
function area(q){return Math.abs(q.reduce((s,a,i)=>{let b=q[(i+1)%q.length];return s+a.x*b.y-a.y*b.x},0))/2}
function quad(q){q=q.slice();while(q.length>4){let j=0,best=Infinity;for(let i=0;i<q.length;i++){let v=Math.abs(cross(q[(i+q.length-1)%q.length],q[i],q[(i+1)%q.length]));if(v<best){j=i;best=v}}q.splice(j,1)}return q}
function homography(q){const[a,b,c,d]=q,dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y,det=dx1*dy2-dx2*dy1;if(Math.abs(det)<1e-6)return null;const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;return[b.x-a.x+g*b.x,d.x-a.x+h*d.x,a.x,b.y-a.y+g*b.y,d.y-a.y+h*d.y,a.y,g,h]}
function project(m,x,y){let z=m[6]*x+m[7]*y+1;return{x:(m[0]*x+m[1]*y+m[2])/z,y:(m[3]*x+m[4]*y+m[5])/z}}
function otsu(g){let h=new Uint32Array(256),s=0;for(const v of g){h[v]++;s+=v}let c=0,p=0,best=-1,t=100;for(let i=0;i<255;i++){c+=h[i];p+=i*h[i];if(!c||c===g.length)continue;const v=c*(g.length-c)*(p/c-(s-p)/(g.length-c))**2;if(v>best){best=v;t=i}}return t}
function detect(g,w,h,rgba,prior){const n=w*h;if(n<100)return null;let best=null;const threshold=otsu(g),queue=new Int32Array(n),seen=new Uint8Array(n),mins=new Int32Array(h),maxs=new Int32Array(h);
 function sample(p){let x=clamp(p.x,0,w-2),y=clamp(p.y,0,h-2),ix=x|0,iy=y|0,fx=x-ix,fy=y-iy,k=iy*w+ix;return g[k]*(1-fx)*(1-fy)+g[k+1]*fx*(1-fy)+g[k+w]*(1-fx)*fy+g[k+w+1]*fx*fy}
 function score(q){if(q.length!==4||area(q)<n*.075)return null;const m=homography(q);if(!m)return null;let found=0,strength=0;const width=320,profile=new Float32Array(width+1);
 for(let i=0;i<=width;i++){let sum=0;for(let j=0;j<35;j++)sum+=sample(project(m,.19+j*.62/34,i/width));profile[i]=sum/35}
 for(let i=0;i<15;i++){let y=Math.round((.185+i*.0474)*width),v=0;for(let j=-2;j<=2;j++){const k=y+j,bg=(profile[k-3]+profile[k-4]+profile[k+3]+profile[k+4])/4;v=Math.max(v,(bg-profile[k])*180/Math.max(60,bg))}if(v>=1.6)found++;strength+=Math.min(12,v)}
 return {q,m,found,strength,value:found*5+strength};}
 function consider(q){if(q.length!==4)return;for(let i=0;i<4;i++){const s=score(q.slice(i).concat(q.slice(0,i)));if(s&&s.found>=8&&s.strength>=20&&(!best||s.value>best.value))best=s}}
 if(prior&&prior.every(p=>p.x>=0&&p.x<w&&p.y>=0&&p.y<h)){let s=score(prior);if(s&&s.found>=11&&s.strength>=32){s.value-=6;best=s}}
 function scan(mask){seen.fill(0);for(let i=0;i<n;i++){if(seen[i]||!mask[i])continue;let a=0,b=1;queue[0]=i;seen[i]=1;mins.fill(w);maxs.fill(-1);let minx=w,maxx=0,miny=h,maxy=0;
 while(a<b){const k=queue[a++],x=k%w,y=k/w|0;mins[y]=Math.min(mins[y],x);maxs[y]=Math.max(maxs[y],x);minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y);if(x&&mask[k-1]&&!seen[k-1]){seen[k-1]=1;queue[b++]=k-1}if(x<w-1&&mask[k+1]&&!seen[k+1]){seen[k+1]=1;queue[b++]=k+1}if(y&&mask[k-w]&&!seen[k-w]){seen[k-w]=1;queue[b++]=k-w}if(y<h-1&&mask[k+w]&&!seen[k+w]){seen[k+w]=1;queue[b++]=k+w}}
 if(b<n*.07||b>n*.96||minx===0&&maxx===w-1||miny===0&&maxy===h-1)continue;const pts=[];for(let y=miny;y<=maxy;y++)if(maxs[y]>=0){pts.push({x:mins[y],y});if(maxs[y]!==mins[y])pts.push({x:maxs[y],y})}const hh=hull(pts),q=quad(hh);if(q.length!==4)continue;const ar=area(q);if(ar<n*.075||ar/area(hh)<.90||b/ar<.50)continue;consider(q)}}
 const mask=new Uint8Array(n);if(rgba&&rgba.length===4*n){for(const sat of [.16,.24,.32,.40]){for(let i=0;i<n;i++){const r=rgba[4*i],g0=rgba[4*i+1],b=rgba[4*i+2],hi=Math.max(r,g0,b),lo=Math.min(r,g0,b);mask[i]=hi>=30&&(hi-lo)/Math.max(hi,1)<sat?1:0}scan(mask);if(best&&best.found>=13)break}}
 if(best&&best.found>=13)return best;
 for(const t of [...new Set([threshold,Math.max(32,threshold*.74|0),Math.max(28,threshold*.52|0),Math.min(210,threshold+20)])]){for(let i=0;i<n;i++)mask[i]=g[i]>t?1:0;scan(mask);if(best&&best.found>=13)break}
 return best;
}
function cssMatrix(m,w,h){return 'matrix3d('+[m[0]/w,m[3]/w,0,m[6]/w,m[1]/h,m[4]/h,0,m[7]/h,0,0,1,0,m[2],m[5],0,1].join(',')+')'}
window.XRPaper={detect,homography,project,cssMatrix};})();