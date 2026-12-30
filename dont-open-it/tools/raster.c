// Underdrawing: turns the posed mannequin into flat maps (depth, facing, where on the face, what it is). Nobody ever sees these.
// in: int w,h,nt,K  then nt*3*(3+K) floats (x,y pixels, z bigger=nearer, K attributes). out: h*w*(1+K) floats, z=-1e9 where empty
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
int main(int c,char**v){FILE*f=fopen(v[1],"rb");int H[4];fread(H,4,4,f);int w=H[0],h=H[1],n=H[2],K=H[3],S=3+K;float*t=malloc(4L*n*3*S);fread(t,4,3L*n*S,f);fclose(f);int D=1+K;float*o=calloc((long)w*h*D,4);for(long i=0;i<(long)w*h;i++)o[i*D]=-1e9;
 for(int i=0;i<n;i++){float*a=t+(long)i*3*S,*b=a+S,*d=b+S;float A=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);if(fabsf(A)<1e-9)continue;int x0=fmaxf(0,floorf(fminf(a[0],fminf(b[0],d[0])))),x1=fminf(w-1,ceilf(fmaxf(a[0],fmaxf(b[0],d[0])))),y0=fmaxf(0,floorf(fminf(a[1],fminf(b[1],d[1])))),y1=fminf(h-1,ceilf(fmaxf(a[1],fmaxf(b[1],d[1]))));
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float X=x+.5f,Y=y+.5f;float q=((X-a[0])*(d[1]-a[1])-(d[0]-a[0])*(Y-a[1]))/A,r=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/A,p=1-q-r;if(p<-1e-4||q<-1e-4||r<-1e-4)continue;float z=p*a[2]+q*b[2]+r*d[2];float*O=o+((long)y*w+x)*D;if(z<=O[0])continue;O[0]=z;for(int k=0;k<K;k++)O[1+k]=p*a[3+k]+q*b[3+k]+r*d[3+k];}}
 f=fopen(v[2],"wb");fwrite(o,4,(long)w*h*D,f);fclose(f);return 0;}
