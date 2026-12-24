importScripts('geometry.js?v=6');
self.onmessage=({data:d})=>{try{postMessage({id:d.id,result:BetweenGeometry.detect(new Uint8ClampedArray(d.rgba),d.w,d.h,d.mode),w:d.w,h:d.h})}catch(e){postMessage({id:d.id,error:String(e)})}};


