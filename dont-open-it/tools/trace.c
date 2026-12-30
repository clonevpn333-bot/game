// Path tracer for the photographed people. in: scene.bin (see art/human.py)  out: float RGBA + id
// gcc -O3 -march=native -ffast-math -fopenmp -o trace trace.c -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
typedef struct{float x,y,z;}V;
static inline V v(float x,float y,float z){V r={x,y,z};return r;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}static inline V mv(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cr(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V nrm(V a){float l=sqrtf(dot(a,a));return mul(a,1/(l+1e-12f));}
typedef struct{int type,tex,w,h;float r,g,b,bump,spec,rough,cut,pad;}Mat; // type 0 skin 1 cloth 2 hair 3 eye 4 teeth 5 lash 6 holdout
typedef struct{V p[3],n[3];float u[3][2];int m;}Tri;
typedef struct{float lo[3],hi[3];int l,r;}Node;
int nt,nm;Tri*T;Mat*M;unsigned char**TX;Node*N;int nn;int*ix;
static float cen(int t,int a){float*p=(float*)&T[t].p[0],*q=(float*)&T[t].p[1],*r=(float*)&T[t].p[2];return p[a]+q[a]+r[a];}
static int build(int s,int e){int k=nn++;Node n;for(int a=0;a<3;a++){n.lo[a]=1e9;n.hi[a]=-1e9;}float cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};
 for(int i=s;i<e;i++){for(int j=0;j<3;j++){float*p=(float*)&T[ix[i]].p[j];for(int a=0;a<3;a++){if(p[a]<n.lo[a])n.lo[a]=p[a];if(p[a]>n.hi[a])n.hi[a]=p[a];}}for(int a=0;a<3;a++){float c=cen(ix[i],a);if(c<cl[a])cl[a]=c;if(c>ch[a])ch[a]=c;}}
 if(e-s<=4){n.l=-s-1;n.r=e-s;N[k]=n;return k;}
 // binned surface-area split
 int ba=-1,bb=0;float best=1e30f;for(int a=0;a<3;a++){float w=ch[a]-cl[a];if(w<1e-6f)continue;enum{B=16};float lo[B][3],hi[B][3];int c[B]={0};for(int i=0;i<B;i++)for(int k=0;k<3;k++){lo[i][k]=1e9;hi[i][k]=-1e9;}
  for(int i=s;i<e;i++){int q=(cen(ix[i],a)-cl[a])/w*B;if(q>B-1)q=B-1;c[q]++;for(int j=0;j<3;j++){float*p=(float*)&T[ix[i]].p[j];for(int k=0;k<3;k++){if(p[k]<lo[q][k])lo[q][k]=p[k];if(p[k]>hi[q][k])hi[q][k]=p[k];}}}
  float ra[B];int rc[B];float l[3]={1e9,1e9,1e9},h[3]={-1e9,-1e9,-1e9};int n=0;for(int i=B-1;i>0;i--){n+=c[i];for(int k=0;k<3;k++){l[k]=fminf(l[k],lo[i][k]);h[k]=fmaxf(h[k],hi[i][k]);}float x=h[0]-l[0],y=h[1]-l[1],z=h[2]-l[2];ra[i]=n?x*y+y*z+z*x:0;rc[i]=n;}
  for(int k=0;k<3;k++){l[k]=1e9;h[k]=-1e9;}n=0;for(int i=0;i<B-1;i++){n+=c[i];for(int k=0;k<3;k++){l[k]=fminf(l[k],lo[i][k]);h[k]=fmaxf(h[k],hi[i][k]);}if(!n||!rc[i+1])continue;float x=h[0]-l[0],y=h[1]-l[1],z=h[2]-l[2];float q=(x*y+y*z+z*x)*n+ra[i+1]*rc[i+1];if(q<best){best=q;ba=a;bb=i;}}}
 int m=(s+e)/2;if(ba>=0){float w=ch[ba]-cl[ba];int i=s,j=e-1;while(i<=j){int q=(cen(ix[i],ba)-cl[ba])/w*16;if(q>15)q=15;if(q<=bb)i++;else{int t=ix[i];ix[i]=ix[j];ix[j]=t;j--;}}if(i>s&&i<e)m=i;}
 n.l=build(s,m);n.r=build(m,e);N[k]=n;return k;}
static inline unsigned rnd(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return*s;}static inline float rf(unsigned*s){return(rnd(s)>>8)*(1.f/16777216.f);}
static void tex(const Mat*m,float u,float w,float*o){if(m->tex<0){o[0]=m->r;o[1]=m->g;o[2]=m->b;o[3]=1;return;}
 u-=floorf(u);w-=floorf(w);float x=u*m->w-.5f,y=(1-w)*m->h-.5f;int ix=floorf(x),iy=floorf(y);float fx=x-ix,fy=y-iy;unsigned char*d=TX[m->tex];float c[4]={0};
 for(int j=0;j<2;j++)for(int i=0;i<2;i++){int a=(ix+i+m->w)%m->w,b=(iy+j+m->h)%m->h;unsigned char*q=d+4*((size_t)b*m->w+a);float k=(i?fx:1-fx)*(j?fy:1-fy);for(int t=0;t<4;t++)c[t]+=q[t]*k;}
 for(int t=0;t<3;t++){float s=c[t]/255.f;o[t]=s*s*(&m->r)[t];}o[3]=c[3]/255.f;}
typedef struct{float t,b,c;int id;}Hit;
static int trace(V o,V d,float tmax,Hit*h,int any,unsigned*s,int skiplash){float id[3]={1/d.x,1/d.y,1/d.z};float*oo=(float*)&o;int st[128],sp=0;st[sp++]=0;h->t=tmax;h->id=-1;
 while(sp){Node*n=N+st[--sp];float a=1e-4f,b=h->t;for(int k=0;k<3;k++){float t0=(n->lo[k]-oo[k])*id[k],t1=(n->hi[k]-oo[k])*id[k];if(t0>t1){float q=t0;t0=t1;t1=q;}if(t0>a)a=t0;if(t1<b)b=t1;}if(a>b)continue;
  if(n->l>=0){Node*L=N+n->l,*R=N+n->r;int ax=0;float md=0;for(int k=0;k<3;k++){float q=fabsf(L->lo[k]+L->hi[k]-R->lo[k]-R->hi[k]);if(q>md){md=q;ax=k;}}int lf=((L->lo[ax]+L->hi[ax]<R->lo[ax]+R->hi[ax])==(((float*)&d)[ax]>0));if(lf){st[sp++]=n->r;st[sp++]=n->l;}else{st[sp++]=n->l;st[sp++]=n->r;}continue;}
  int s0=-n->l-1;for(int i=s0;i<s0+n->r;i++){Tri*t=T+ix[i];V e1=sub(t->p[1],t->p[0]),e2=sub(t->p[2],t->p[0]),p=cr(d,e2);float det=dot(e1,p);if(fabsf(det)<1e-14f)continue;float iv=1/det;V q=sub(o,t->p[0]);float u=dot(q,p)*iv;if(u<0||u>1)continue;V r=cr(q,e1);float w=dot(d,r)*iv;if(w<0||u+w>1)continue;float tt=dot(e2,r)*iv;if(tt<1e-4f||tt>=h->t)continue;
   Mat*m=M+t->m;if(skiplash&&(m->type==5||m->type==3))continue;if(m->cut>0){float c[4];tex(m,t->u[0][0]*(1-u-w)+t->u[1][0]*u+t->u[2][0]*w,t->u[0][1]*(1-u-w)+t->u[1][1]*u+t->u[2][1]*w,c);float al=c[3];if(m->type==2){al=(al-m->cut)*2.2f+.35f;}if(m->type==1?al<.6f:al<rf(s)*.96f+.02f)continue;}
   h->t=tt;h->b=u;h->c=w;h->id=ix[i];if(any)return 1;}}
 return h->id>=0;}
int nl;struct{V d,c;float s;}L[8];V amb0,amb1;
static V hemi(V n,unsigned*s){float a=6.2831853f*rf(s),r=rf(s),q=sqrtf(r);V t=fabsf(n.x)>.5f?v(0,1,0):v(1,0,0),b=nrm(cr(n,t));t=cr(b,n);return add(add(mul(t,cosf(a)*q),mul(b,sinf(a)*q)),mul(n,sqrtf(1-r)));}
static V shade(V o,V d,Hit*h,int dep,unsigned*s,int*mt){Tri*t=T+h->id;Mat*m=M+t->m;*mt=m->type;float a=1-h->b-h->c;float U=t->u[0][0]*a+t->u[1][0]*h->b+t->u[2][0]*h->c,W=t->u[0][1]*a+t->u[1][1]*h->b+t->u[2][1]*h->c;float c[4];tex(m,U,W,c);V al=v(c[0],c[1],c[2]);
 V n=nrm(add(add(mul(t->n[0],a),mul(t->n[1],h->b)),mul(t->n[2],h->c)));V e1=sub(t->p[1],t->p[0]),e2=sub(t->p[2],t->p[0]),g=nrm(cr(e1,e2));if(dot(g,d)>0)g=mul(g,-1);if(dot(n,g)<0)n=mul(n,-1);V p=add(o,mul(d,h->t));
 if(m->bump>0&&m->tex>=0){float du=1.2f/m->w;float a1[4],a2[4],b1[4],b2[4];tex(m,U+du,W,a1);tex(m,U-du,W,a2);tex(m,U,W+du,b1);tex(m,U,W-du,b2);float gu=(sqrtf(a1[1]+.002f)-sqrtf(a2[1]+.002f)),gv=(sqrtf(b1[1]+.002f)-sqrtf(b2[1]+.002f));
  float x1=t->u[1][0]-t->u[0][0],y1=t->u[1][1]-t->u[0][1],x2=t->u[2][0]-t->u[0][0],y2=t->u[2][1]-t->u[0][1],q=x1*y2-x2*y1;if(fabsf(q)>1e-12f){V tu=nrm(mul(sub(mul(e1,y2),mul(e2,y1)),1/q)),tv=nrm(mul(sub(mul(e2,x1),mul(e1,x2)),1/q));n=nrm(sub(n,mul(add(mul(tu,gu),mul(tv,gv)),m->bump)));}}
 V of=add(p,mul(g,2e-3f));V out=v(0,0,0);V vv=mul(d,-1);
 for(int i=0;i<nl;i++){V ld=nrm(add(L[i].d,v((rf(s)-.5f)*L[i].s,(rf(s)-.5f)*L[i].s,(rf(s)-.5f)*L[i].s)));float nl_=dot(n,ld);V k;
  if(m->type==0){float w=(nl_+.28f)/1.28f;float r=w>0?w:0,gg=nl_>-.08f?(nl_+.08f)/1.08f:0,b=nl_>0?nl_:0;k=v(r*r*.25f+r*.72f*(nl_>-.05f?1:.6f),gg,b);}
  else if(m->type==2){float q=nl_*.6f+.4f;if(q<0)q=0;k=v(q,q,q);}else{float q=nl_>0?nl_:0;k=v(q,q,q);}
  if(k.x+k.y+k.z<=0)continue;Hit sh;if(trace(of,ld,1e3,&sh,1,s,m->type==3||m->type==0))continue;
  out=add(out,mv(mv(al,k),L[i].c));V hv=nrm(add(ld,vv));float nh=dot(n,hv);if(nh>0&&nl_>0){float fr=.04f+.96f*powf(1-fmaxf(0,dot(hv,vv)),5);float e=2/(m->rough*m->rough)-2;float sp=powf(nh,e)*(e+2)*.125f*fr*m->spec*nl_;if(sp>6)sp=6;out=add(out,mul(L[i].c,sp));}}
 if(dep<1){V rd=hemi(n,s);Hit q;int mm;V in;if(trace(of,rd,1e3,&q,0,s,m->type==3)){in=shade(of,rd,&q,dep+1,s,&mm);}else in=add(mul(amb0,.5f-.5f*rd.y),mul(amb1,.5f+.5f*rd.y));V b=mv(al,in);if(m->type==0)b=v(b.x*1.12f,b.y,b.z*.95f);out=add(out,b);}
 if(dep>=1)out=add(out,mul(mv(al,add(amb0,amb1)),.32f));return out;}
int main(int c,char**a){FILE*f=fopen(a[1],"rb");int W=atoi(a[3]),H=atoi(a[4]),spp=atoi(a[5]);float cam[12];fread(cam,4,12,f);// cx cy span dist yaw pitch cutlo cuthi ...
 fread(&nl,4,1,f);for(int i=0;i<nl;i++){fread(&L[i].d,4,3,f);fread(&L[i].c,4,3,f);fread(&L[i].s,4,1,f);L[i].d=nrm(L[i].d);}fread(&amb0,4,3,f);fread(&amb1,4,3,f);
 fread(&nm,4,1,f);M=malloc(nm*sizeof(Mat));TX=calloc(nm+1,8);for(int i=0;i<nm;i++){fread(M+i,sizeof(Mat),1,f);int l;fread(&l,4,1,f);char p[1024];fread(p,1,l,f);p[l]=0;if(l){int d=open(p,O_RDONLY);if(d<0){fprintf(stderr,"no %s\n",p);return 1;}TX[i]=mmap(0,(size_t)M[i].w*M[i].h*4,PROT_READ,MAP_SHARED,d,0);M[i].tex=i;}else M[i].tex=-1;}
 fread(&nt,4,1,f);T=malloc(nt*sizeof(Tri));for(int i=0;i<nt;i++)fread(T+i,sizeof(Tri),1,f);fclose(f);
 ix=malloc(nt*4);for(int i=0;i<nt;i++)ix[i]=i;N=malloc(sizeof(Node)*(nt*2+2));build(0,nt);
 float*o=calloc((size_t)W*H*4,4);float cy=cosf(cam[4]),sy=sinf(cam[4]),cp=cosf(cam[5]),sp=sinf(cam[5]);V fw=v(-sy*cp,-sp,-cy*cp),rt=v(cy,0,-sy),up=cr(rt,fw);V ta=v(cam[0],cam[1],cam[7]);V e=sub(ta,mul(fw,cam[3]));int sq=sqrtf(spp)+.5f;if(sq<1)sq=1;
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){unsigned s=(y*W+x)*2654435761u+977;s|=1;for(int i=0;i<4;i++)rnd(&s);V k=v(0,0,0);float al=0;for(int i=0;i<sq*sq;i++){float px=((x+(i%sq+rf(&s))/sq)/W-.5f)*cam[2],py=-((y+(i/sq+rf(&s))/sq)/H-.5f)*cam[2]*H/W;V q=add(ta,add(mul(rt,px),mul(up,py)));V d=nrm(sub(q,e));Hit h;if(trace(e,d,1e4,&h,0,&s,0)){int m;Mat*mm=M+T[h.id].m;if(mm->type==6)continue;V r=shade(e,d,&h,0,&s,&m);float l=fmaxf(r.x,fmaxf(r.y,r.z));if(l>4)r=mul(r,4/l);k=add(k,r);al++;}}
  float n=sq*sq;float*q=o+4*((size_t)y*W+x);if(al>0){q[0]=k.x/al;q[1]=k.y/al;q[2]=k.z/al;}q[3]=al/n;}
 f=fopen(a[2],"wb");fwrite(o,16,(size_t)W*H,f);fclose(f);return 0;}
