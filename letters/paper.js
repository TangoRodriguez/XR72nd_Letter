/* Daiso 15-rule paper tracking; no external AR engine needed in this mode. */
(function(){
'use strict';
const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
function hull(points){points.sort((a,b)=>a.x-b.x||a.y-b.y);let lo=[],hi=[];for(const p of points){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p)}for(const p of points.slice().reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p)}return lo.slice(0,-1).concat(hi.slice(0,-1))}
function area(p){return Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.y-a.y*b.x},0))/2}
function quad(h){h=h.slice();while(h.length>4){let j=0,best=Infinity;for(let i=0;i<h.length;i++){const a=Math.abs(cross(h[(i+h.length-1)%h.length],h[i],h[(i+1)%h.length]));if(a<best){best=a;j=i}}h.splice(j,1)}return h}
function homography(q){const [a,b,c,d]=q;const dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;const det=dx1*dy2-dx2*dy1;if(Math.abs(det)<1e-6)return null;const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;return [b.x-a.x+g*b.x,d.x-a.x+h*d.x,a.x,b.y-a.y+g*b.y,d.y-a.y+h*d.y,a.y,g,h]}
function project(m,x,y){const z=m[6]*x+m[7]*y+1;return {x:(m[0]*x+m[1]*y+m[2])/z,y:(m[3]*x+m[4]*y+m[5])/z}}
function otsu(hist,n){let total=0;for(let i=0;i<256;i++)total+=i*hist[i];let count=0,sum=0,best=-1,t=110;for(let i=0;i<255;i++){count+=hist[i];sum+=i*hist[i];if(!count||count===n)continue;const v=count*(n-count)*(sum/count-(total-sum)/(n-count))**2;if(v>best){best=v;t=i}}return t}
function detect(gray,w,h){
 const n=w*h,hist=new Uint32Array(256);for(let i=0;i<n;i++)hist[gray[i]]++;
 const threshold=Math.max(35,otsu(hist,n)), seen=new Uint8Array(n), queue=new Int32Array(n);
 let best=null,bestCount=0;const min=new Int32Array(h),max=new Int32Array(h);
 for(let i=0;i<n;i++){if(seen[i]||gray[i]<=threshold)continue;let head=0,tail=1;queue[0]=i;seen[i]=1;min.fill(w);max.fill(-1);let touched=false;
 while(head<tail){const k=queue[head++],x=k%w,y=(k/w)|0;min[y]=Math.min(min[y],x);max[y]=Math.max(max[y],x);if(x<=1||x>=w-2||y<=1||y>=h-2)touched=true;
 if(x>0&& !seen[k-1]&&gray[k-1]>threshold){seen[k-1]=1;queue[tail++]=k-1}
 if(x+1<w&&!seen[k+1]&&gray[k+1]>threshold){seen[k+1]=1;queue[tail++]=k+1}
 if(y>0&&!seen[k-w]&&gray[k-w]>threshold){seen[k-w]=1;queue[tail++]=k-w}
 if(y+1<h&&!seen[k+w]&&gray[k+w]>threshold){seen[k+w]=1;queue[tail++]=k+w}}
 if(touched||tail<Math.max(n*.08,bestCount)||tail>n*.93)continue;const p=[];for(let y=0;y<h;y++)if(max[y]>=0){p.push({x:min[y],y});if(max[y]!==min[y])p.push({x:max[y],y})}const hh=hull(p),q=quad(hh),a=area(q);if(q.length!==4||a<n*.10||a/area(hh)<.95||tail/a<.70)continue;
 best=q;bestCount=tail;
 }
 if(!best)return null;
 function sample(p){const x=Math.max(0,Math.min(w-2,p.x)),y=Math.max(0,Math.min(h-2,p.y)),ix=x|0,iy=y|0,fx=x-ix,fy=y-iy,k=iy*w+ix;return gray[k]*(1-fx)*(1-fy)+gray[k+1]*fx*(1-fy)+gray[k+w]*(1-fx)*fy+gray[k+w+1]*fx*fy}
 function score(q){const m=homography(q);if(!m)return null;const profile=new Float32Array(321);for(let i=0;i<profile.length;i++){let sum=0;for(let j=0;j<40;j++)sum+=sample(project(m,.18+j*.64/39,i/320));profile[i]=sum/40}
 let found=0,strength=0;for(let i=0;i<15;i++){const y=Math.round((.185+i*.0474)*320);let darkest=255;for(let j=-2;j<=2;j++)darkest=Math.min(darkest,profile[y+j]);const bg=(profile[y-5]+profile[y-4]+profile[y+4]+profile[y+5])/4;const v=bg-darkest;if(v>=2.3)found++;strength+=Math.max(0,v)}
 return {q,m,found,strength}}
 let winner=null;for(let i=0;i<4;i++){const q=best.slice(i).concat(best.slice(0,i)),s=score(q);if(s&&(!winner||s.found>winner.found||s.found===winner.found&&s.strength>winner.strength))winner=s}
 if(!winner||winner.found<9||winner.strength<35)return null;
 return winner;
}
function cssMatrix(m,w,h){return 'matrix3d('+[m[0]/w,m[3]/w,0,m[6]/w,m[1]/h,m[4]/h,0,m[7]/h,0,0,1,0,m[2],m[5],0,1].join(',')+')'}
window.XRPaper={detect,homography,project,cssMatrix};
})();