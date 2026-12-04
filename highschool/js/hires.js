'use strict';
/* =====================================================================
   HIGHSCHOOL — HI-RES CANVAS (the remaster's foundation)
   The screen is drawn at 640x360 while the game still thinks in 320x180:
   every transform on the main canvas is scaled by 2, so characters and
   old art look exactly the same (each pixel is 2x2), but room paintings
   can now use half-pixels for twice the detail (see `r2` and repaint.js).
   Reading the screen back (getImageData) returns the 320x180 picture.
   ===================================================================== */
(function(){
const SC=2;window.HIRES=SC;
const LO=document.createElement('canvas');LO.width=W;LO.height=H;const lo=LO.getContext('2d',{willReadFrequently:true});lo.imageSmoothingEnabled=false;
function hi(ctx){
 if(ctx.__hi)return ctx;ctx.__hi=1;
 const st=ctx.setTransform.bind(ctx);
 ctx.setTransform=function(a,b,c,d,e,f){if(typeof a==='object'&&a)return st(a);return st(a*SC,b*SC,c*SC,d*SC,e*SC,f*SC)};
 ctx.resetTransform=function(){st(SC,0,0,SC,0,0)};
 ctx.getImageData=function(x,y,w,h,o){lo.clearRect(0,0,W,H);lo.drawImage(ctx.canvas,0,0,W,H);return lo.getImageData(x,y,w,h,o)};
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;return ctx}
window.hiCtx=hi;
cv.width=W*SC;cv.height=H*SC;g=cv.getContext('2d');hi(g);
/* half-pixel rect for hi-res painting */
window.r2=function(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,Math.max(.5,Math.round(w*2)/2),Math.max(.5,Math.round(h*2)/2))};
})();
