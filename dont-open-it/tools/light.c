// Bakes soft light into the house, per vertex: lamp light, night light, day light. usage: light in.bin out.bin
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef float F;typedef struct{F x,y,z;}V;
#define VV(a,b,c) ((V){a,b,c})
static inline V sub(V a,V b){return VV(a.x-b.x,a.y-b.y,a.z-b.z);}static inline V add(V a,V b){return VV(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V mul(V a,F s){return VV(a.x*s,a.y*s,a.z*s);}
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cr(V a,V b){return VV(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}static inline V nr(V a){F l=sqrtf(dot(a,a))+1e-9f;return mul(a,1/l);}
static int n,nl,nw,nt;static V*P,*N;static unsigned char*T;/*0 opaque 1 skip 2 half*/static F*LP,*WN;
typedef struct{V a,e,f,n;unsigned char t;}Tr;static Tr*tr;typedef struct{V lo,hi;int l,r,s,c;}Nd;static Nd*nd;static int nn;static V*ce;static int*ix;
static int cmpax;static int cmp(const void*a,const void*b){F x=((F*)&ce[*(int*)a])[cmpax],y=((F*)&ce[*(int*)b])[cmpax];return x<y?-1:x>y;}
static int bld(int s,int c){int k=nn++;V lo=VV(1e9,1e9,1e9),hi=VV(-1e9,-1e9,-1e9);for(int i=s;i<s+c;i++){Tr*t=&tr[ix[i]];V q[3]={t->a,add(t->a,t->e),add(t->a,t->f)};for(int j=0;j<3;j++){lo.x=fminf(lo.x,q[j].x);lo.y=fminf(lo.y,q[j].y);lo.z=fminf(lo.z,q[j].z);hi.x=fmaxf(hi.x,q[j].x);hi.y=fmaxf(hi.y,q[j].y);hi.z=fmaxf(hi.z,q[j].z);}}
 nd[k].lo=lo;nd[k].hi=hi;nd[k].s=s;nd[k].c=c;nd[k].l=-1;if(c>4){V d=sub(hi,lo);cmpax=d.x>d.y?(d.x>d.z?0:2):(d.y>d.z?1:2);qsort(ix+s,c,sizeof(int),cmp);int m=c/2;int l=bld(s,m);int r=bld(s+m,c-m);nd[k].l=l;nd[k].r=r;nd[k].c=0;}return k;}
static __thread unsigned rs=1;static inline F rn(){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return (rs&0xffffff)/16777216.f;}
static F hit(V o,V d,F mx,V*hn){F best=mx;int st[64],sp=0;st[sp++]=0;V iv=VV(1/d.x,1/d.y,1/d.z);int any=!hn;while(sp){Nd*q=&nd[st[--sp]];F a=(q->lo.x-o.x)*iv.x,b=(q->hi.x-o.x)*iv.x;F t0=fminf(a,b),t1=fmaxf(a,b);a=(q->lo.y-o.y)*iv.y;b=(q->hi.y-o.y)*iv.y;t0=fmaxf(t0,fminf(a,b));t1=fminf(t1,fmaxf(a,b));a=(q->lo.z-o.z)*iv.z;b=(q->hi.z-o.z)*iv.z;t0=fmaxf(t0,fminf(a,b));t1=fminf(t1,fmaxf(a,b));if(t1<0||t0>t1||t0>best)continue;
  if(q->l<0){for(int i=q->s;i<q->s+q->c;i++){Tr*t=&tr[ix[i]];V p=cr(d,t->f);F dt=dot(t->e,p);if(fabsf(dt)<1e-9f)continue;F id=1/dt;V s=sub(o,t->a);F u=dot(s,p)*id;if(u<0||u>1)continue;V w=cr(s,t->e);F v=dot(d,w)*id;if(v<0||u+v>1)continue;F k=dot(t->f,w)*id;if(k<.0015f||k>=best)continue;if(t->t==1)continue;if(t->t==2&&rn()<.55f)continue;best=k;if(any)return k;*hn=t->n;}}else{st[sp++]=q->l;st[sp++]=q->r;}}return best<mx?best:-1;}
static inline F vis(V a,V b){V d=sub(b,a);F l=sqrtf(dot(d,d));return hit(a,mul(d,1/l),l-.01f,0)<0;}
static void direct(V p,V nm,int ns,F*o){o[0]=o[1]=o[2]=0;V q=add(p,mul(nm,.006f));
 for(int i=0;i<nl;i++){V c=VV(LP[i*4],LP[i*4+1],LP[i*4+2]);V d=sub(c,q);F r2=dot(d,d);if(r2>60)continue;for(int k=0;k<ns;k++){V s=add(c,VV((rn()-.5f)*.26f,(rn()-.5f)*.12f-.05f,(rn()-.5f)*.26f));V e=sub(s,q);F l=sqrtf(dot(e,e));F co=dot(e,nm)/l;if(co<=0)continue;if(vis(q,s))o[0]+=LP[i*4+3]*co/(l*l+.12f)/ns;}}
 V sun=nr(VV(-.45f,.62f,1.f)),sun2=nr(VV(1.f,.55f,.35f)),moon=nr(VV(.35f,.55f,1.f)),moon2=nr(VV(1,.7f,-.3f)),moon3=nr(VV(-1,.6f,-.2f)),sun3=nr(VV(-1.f,.5f,.3f));
 for(int i=0;i<nw;i++){F*w=WN+i*10;V a=VV(w[0],w[1],w[2]),e=VV(w[3],w[4],w[5]),h=VV(0,w[6],0),wn=VV(w[7],w[8],w[9]);V c=add(a,mul(add(e,h),.5f));V d0=sub(c,q);if(dot(d0,d0)>70)continue;if(dot(d0,wn)>-.0f)continue;F ar=sqrtf(dot(e,e))*w[6];
  for(int k=0;k<ns;k++){V s=add(a,add(mul(e,.05f+.9f*rn()),mul(h,.05f+.9f*rn())));s=add(s,mul(wn,.03f));V g=sub(s,q);F l=sqrtf(dot(g,g));F co=dot(g,nm)/l,cw=-dot(g,wn)/l;if(co<=0||cw<=0)continue;if(vis(q,s)){F E=co*cw*ar/(l*l+.1f)/ns;o[1]+=E*.5f;o[2]+=E*1.1f;}}
  // beams
  V dd[2][3]={{moon,moon2,moon3},{sun,sun2,sun3}};for(int m=0;m<2;m++){V b=wn.z<-.5f?dd[m][0]:wn.x<-.5f?dd[m][1]:wn.x>.5f?dd[m][2]:nr(VV(.2f,.6f,-1));F co=dot(nm,b);if(co<=0)continue;F dn=dot(b,wn);if(dn>=-.05f)continue;F t=dot(sub(a,q),wn)/dn;if(t<=0)continue;V x=add(q,mul(b,t));V r=sub(x,a);F u=dot(r,e)/dot(e,e),v=r.y/w[6];if(u<.03f||u>.97f||v<.04f||v>.96f)continue;if(fabsf(u-.5f)<.018f||fabsf(v-.63f)<.018f)continue;if(vis(q,x))o[1+m]+=co*(m?1.7f:.9f);}}}
int main(int c,char**a){FILE*f=fopen(a[1],"rb");int hd[3];fread(hd,4,3,f);n=hd[0];nl=hd[1];nw=hd[2];P=malloc(n*12);N=malloc(n*12);T=malloc(n/3);LP=malloc(nl*16);WN=malloc(nw*40);fread(P,12,n,f);fread(N,12,n,f);fread(T,1,n/3,f);fread(LP,16,nl,f);fread(WN,40,nw,f);fclose(f);
 nt=n/3;tr=malloc(nt*sizeof(Tr));ce=malloc(nt*12);ix=malloc(nt*4);nd=malloc(nt*2*sizeof(Nd));for(int i=0;i<nt;i++){tr[i].a=P[i*3];tr[i].e=sub(P[i*3+1],P[i*3]);tr[i].f=sub(P[i*3+2],P[i*3]);tr[i].n=nr(N[i*3]);tr[i].t=T[i];ce[i]=mul(add(add(P[i*3],P[i*3+1]),P[i*3+2]),1/3.f);ix[i]=i;}bld(0,nt);
 // unique vertices
 int hs=1<<20;int*tb=malloc(hs*4);memset(tb,-1,hs*4);int*id=malloc(n*4),*un=malloc(n*4);int nu=0;for(int i=0;i<n;i++){int k[6]={lrintf(P[i].x*500),lrintf(P[i].y*500),lrintf(P[i].z*500),lrintf(N[i].x*12),lrintf(N[i].y*12),lrintf(N[i].z*12)};unsigned h=2166136261u;for(int j=0;j<6;j++)h=(h^(unsigned)k[j])*16777619u,h^=h>>15;h&=hs-1;for(;;){int t=tb[h];if(t<0){tb[h]=nu;un[nu]=i;id[i]=nu++;break;}int q=un[t];if(fabsf(P[q].x-P[i].x)<.002f&&fabsf(P[q].y-P[i].y)<.002f&&fabsf(P[q].z-P[i].z)<.002f&&dot(N[q],N[i])>.97f){id[i]=t;break;}h=(h+1)&(hs-1);}}
 fprintf(stderr,"%d unique\n",nu);unsigned char*o=malloc(nu*3);
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<nu;i++){rs=i*7919u+12345;V p=P[un[i]],m=nr(N[un[i]]);F d[3],g[3]={0,0,0};direct(p,m,10,d);V q=add(p,mul(m,.008f));V t=fabsf(m.y)<.9f?VV(0,1,0):VV(1,0,0);V bx=nr(cr(t,m)),by=cr(m,bx);int R=56;F ao=0;for(int k=0;k<R;k++){F u=(k+rn())/R,ph=6.28319f*rn();F s=sqrtf(u);V w=add(add(mul(bx,s*cosf(ph)),mul(by,s*sinf(ph))),mul(m,sqrtf(1-u)));V hn;F h=hit(q,w,30,&hn);if(h<0)continue;ao+=fminf(1,h/1.4f);if(dot(hn,w)>0){hn=mul(hn,-1);}F e[3];direct(add(q,mul(w,h)),hn,1,e);for(int j=0;j<3;j++)g[j]+=fminf(e[j],6);}
  ao/=R;for(int j=0;j<3;j++){F v=d[j]+g[j]/R*.85f;v+=(j==0?.10f:j==1?.045f:.16f)*ao;v=v/(1+v*.28f);o[i*3+j]=255*fminf(1,sqrtf(v/2.2f));}}
 f=fopen(a[2],"wb");unsigned char*w=malloc(n);for(int j=0;j<3;j++){for(int i=0;i<n;i++)w[i]=o[id[i]*3+j];fwrite(w,1,n,f);}fclose(f);return 0;}
