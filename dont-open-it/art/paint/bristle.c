// The slow part of the brush: every bristle of every stroke, laid down in order.
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
static uint64_t S;static inline double U(){S^=S<<13;S^=S>>7;S^=S<<17;return (S>>11)*(1.0/9007199254740992.0);}
static double G(){double a=U()+1e-12,b=U();return sqrt(-2*log(a))*cos(6.283185307*b);}
static void seg(uint8_t*im,int W,int H,float x0,float y0,float x1,float y1,float r,const float*c){
  int ax=(int)floorf(fminf(x0,x1)-r-1),bx=(int)ceilf(fmaxf(x0,x1)+r+1),ay=(int)floorf(fminf(y0,y1)-r-1),by=(int)ceilf(fmaxf(y0,y1)+r+1);if(ax<0)ax=0;if(ay<0)ay=0;if(bx>W-1)bx=W-1;if(by>H-1)by=H-1;
  float dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy+1e-9f;for(int y=ay;y<=by;y++)for(int x=ax;x<=bx;x++){float t=((x-x0)*dx+(y-y0)*dy)/l;t=t<0?0:t>1?1:t;float ex=x-x0-t*dx,ey=y-y0-t*dy,a=r+.5f-sqrtf(ex*ex+ey*ey);if(a<=0)continue;if(a>1)a=1;uint8_t*p=im+3*(y*W+x);for(int k=0;k<3;k++)p[k]=(uint8_t)(p[k]*(1-a)+c[k]*a+.5f);}}
void bristles(uint8_t*im,int W,int H,const float*P,const int*cnt,const float*col,const float*lit,const float*tint,const int*order,int n,int K,int nb,float size,float jit,float dry,int seed){
  S=88172645463325252ULL^((uint64_t)seed*2654435761ULL+1);for(int i=0;i<20;i++)U();float r=size>9?1.f:.5f;
  for(int q=0;q<n;q++){int j=order[q],c=cnt[j];if(c<3){if(size>5)continue;c=2;}const float*p=P+j*K*2;float nx[32],ny[32],wd[32];
    for(int k=0;k<c;k++){int a=k?k-1:0,b=k<c-1?k+1:c-1;float dx=p[b*2]-p[a*2],dy=p[b*2+1]-p[a*2+1],m=sqrtf(dx*dx+dy*dy);if(m<1e-3f)m=1e-3f;nx[k]=-dy/m;ny[k]=dx/m;float t=k/(float)(c-1),w=.45f+t*4;wd[k]=size*.5f*(w<1?w:1)*(1-.35f*t*t*t);}
    for(int b=0;b<nb;b++){float o=-1+2.f*b/(nb-1)+G()*.12f,bl=G()*jit*.7f+o*lit[j]*.5f,cc[3];int e=c;if(U()<=dry){e=(int)(c*(.45+.55*U()));if(e<2)e=2;}for(int k=0;k<3;k++){float v=col[j*3+k]+lit[j]+tint[j*3+k]+bl;cc[k]=v<0?0:v>255?255:v;}
      for(int k=0;k<e-1;k++)seg(im,W,H,p[k*2]+nx[k]*wd[k]*o,p[k*2+1]+ny[k]*wd[k]*o,p[k*2+2]+nx[k+1]*wd[k+1]*o,p[k*2+3]+ny[k+1]*wd[k+1]*o,r,cc);}}}
// hair: tapered lines, colour in rgb, coverage in a. q: x,y per point, seen: 0/1 per point
void hairs(float*im,int W,int H,const float*q,const uint8_t*seen,const float*col,const float*al,const float*wid,const int*order,int n,int K,int flat){
  for(int z=0;z<n;z++){int j=order[z];const float*p=q+j*K*2;for(int i=0;i<K-1;i++){if(!seen[j*K+i]||!seen[j*K+i+1])continue;float t=i/(float)K,r=wid[j]*(flat?1:(1-.75f*t*t))*.5f;if(r<.5f)r=.5f;float x0=p[i*2],y0=p[i*2+1],x1=p[i*2+2],y1=p[i*2+3],f=1-.18f*sinf(t*9+j);
    int ax=(int)floorf(fminf(x0,x1)-r-1),bx=(int)ceilf(fmaxf(x0,x1)+r+1),ay=(int)floorf(fminf(y0,y1)-r-1),by=(int)ceilf(fmaxf(y0,y1)+r+1);if(ax<0)ax=0;if(ay<0)ay=0;if(bx>W-1)bx=W-1;if(by>H-1)by=H-1;float dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy+1e-9f;
    for(int y=ay;y<=by;y++)for(int x=ax;x<=bx;x++){float u=((x-x0)*dx+(y-y0)*dy)/l;u=u<0?0:u>1?1:u;float ex=x-x0-u*dx,ey=y-y0-u*dy,a=r+.5f-sqrtf(ex*ex+ey*ey);if(a<=0)continue;if(a>1)a=1;a*=al[j];float*m=im+4*(y*W+x),A=a+m[3]*(1-a);for(int k=0;k<3;k++)m[k]=(col[j*3+k]*f*a+m[k]*m[3]*(1-a))/(A>1e-6f?A:1);m[3]=A;}}}}
