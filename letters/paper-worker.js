'use strict';
self.window=self;
importScripts('paper.js?v=19','dual-paper.js?v=19');
let misses=0,lastFull=-Infinity,prior=null,priorFamily=null,generation=-1;
self.onmessage=({data:d})=>{
 const {seq,epoch,w,h,rgba,force,captured}=d;
 try{
  if(epoch!==generation){generation=epoch;misses=0;lastFull=-Infinity;prior=null;priorFamily=null}
  const pixels=new Uint8ClampedArray(rgba),g=new Uint8Array(w*h);
  for(let i=0;i<g.length;i++)g[i]=(pixels[4*i]*77+pixels[4*i+1]*150+pixels[4*i+2]*29)>>8;
  const now=performance.now();let result=null;
  if(prior&&!force)result=XRPaper.detect(g,w,h,pixels,prior,priorFamily,true);
  if(!result){misses++;if(!prior||force||misses>=2){lastFull=now;result=XRPaper.detect(g,w,h,pixels,null,null,false)}}
  else if(now-lastFull>4000&&result.score<.73){lastFull=now;const full=XRPaper.detect(g,w,h,pixels,null,null,false);if(full&&full.family===result.family&&full.score>result.score+.04)result=full}
  if(result){prior=result.q;priorFamily=result.family;misses=0}
  self.postMessage({seq,epoch,w,h,result,captured});
 }catch(e){self.postMessage({seq,epoch,w,h,error:String(e?.message||e)})}
};