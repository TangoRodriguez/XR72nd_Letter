(function(root){
const U=25,Y=164,rad=a=>a*Math.PI/180,angle=a=>((a%180)+180)%180;
const seg=(x,y,a)=>({x,y,a:angle(a)});
const at=(x,y,a,ox)=>seg(ox+x*U,Y+y*U,a);
const h=(x,y,ox)=>at(x+.5,y,0,ox),v=(x,y,ox)=>at(x,y+.5,90,ox);
const first=34,second=128,third=216;
const cross=(ox)=>[h(0,1,ox),h(1,1,ox),v(1,0,ox),v(1,1,ox)];
const initial=[h(0,0,first),h(1,0,first),...cross(first),...cross(second),
 h(0,0,third),h(0,1,third),h(0,2,third),v(0,0,third),v(0,1,third),v(1,0,third),v(1,1,third),
 h(1.18,0,third),h(1.18,1,third),h(1.18,2,third),v(2.18,0,third),v(2.18,1,third)];
const target=[h(1,2,first),h(2,2,first),...cross(first),...cross(second),
 h(0,0,third),h(1,0,third),h(0,2,third),h(1,2,third),v(0,0,third),v(0,1,third),v(2,0,third),v(2,1,third),
 v(.75,0,third),at(.75-Math.SQRT1_2/2,1+Math.SQRT1_2/2,135,third),v(1.25,0,third),at(1.25+Math.SQRT1_2/2,1+Math.SQRT1_2/2,45,third)];
// Right inner stroke: descending then turning toward the right boundary.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ad=(a,b)=>{const d=Math.abs(angle(a)-angle(b));return Math.min(d,180-d)};
const match=(a,b,eps=1.5)=>dist(a,b)<=eps&&ad(a.a,b.a)<=4;
function solved(p){if(p.length!==target.length)return false;const used=new Set();function visit(i){if(i===p.length)return true;for(let j=0;j<target.length;j++){if(!used.has(j)&&match(p[i],target[j])){used.add(j);if(visit(i+1))return true;used.delete(j)}}return false}return visit(0)}
function snap(p,others){const candidates=[...initial,...target].filter(q=>ad(p.a,q.a)<=12&&!others.some(o=>match(o,q,1.5)));const best=candidates.sort((a,b)=>dist(p,a)-dist(p,b))[0];return best&&dist(p,best)<=4.1?{...best}:{...p,a:angle(p.a)}}
function hit(p,sticks,selected=-1){let best=-1,dmin=Infinity;sticks.forEach((s,i)=>{const a=rad(s.a),dx=p.x-s.x,dy=p.y-s.y,t=Math.max(-U/2,Math.min(U/2,dx*Math.cos(a)+dy*Math.sin(a))),d=Math.hypot(dx-t*Math.cos(a),dy-t*Math.sin(a));if(d<=10&&(d<dmin-.01||(Math.abs(d-dmin)<.01&&i===selected))){best=i;dmin=d}});return best}
function inverse(m,x,y){const a=m[0]-x*m[6],b=m[1]-x*m[7],c=m[3]-y*m[6],d=m[4]-y*m[7],u=x-m[2],v=y-m[5],det=a*d-b*c;if(Math.abs(det)<1e-8)return null;return{x:(u*d-b*v)/det,y:(a*v-u*c)/det}}
root.Matchstick={U,initial,target,solved,snap,hit,inverse,angle,match};
})(typeof window==='undefined'?globalThis:window);