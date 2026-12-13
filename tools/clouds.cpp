// Offline optical depth integration for the cotton clouds. Stores the light,
// elevation and depth of each sample, so the sky can change at runtime.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <thread>
#include <vector>
#include <atomic>
using namespace std;
const int S=512;
const int W=S*2;
unsigned char img[W*W*4]={};
struct v{
    float x,y,z;
    v operator+(v b)const{return {x+b.x,y+b.y,z+b.z};}
    v operator-(v b)const{return {x-b.x,y-b.y,z-b.z};}
    v operator*(float w)const{return {x*w,y*w,z*w};}
    float len()const{return sqrtf(x*x+y*y+z*z);}
};
float clamp1(float a){return max(0.f,min(1.f,a));}
float lerp1(float x,float y,float t){return x+t*(y-x);}
float smoothing(float x){return x*x*(3-2*x);}
float tab[128*128*128];
float noise(v a){
    int ix=floorf(a.x), iy=floorf(a.y), iz=floorf(a.z);
    float x=smoothing(a.x-ix),y=smoothing(a.y-iy),z=smoothing(a.z-iz);
    auto line=[&](int j,int k){int off=(j&127)*128+(k&127)*128*128;return lerp1(tab[off+(ix&127)],tab[off+((ix+1)&127)],x);};
    return lerp1(lerp1(line(iy,iz),line(iy+1,iz),y),lerp1(line(iy,iz+1),line(iy+1,iz+1),y),z);
}
struct Puff{v c;float r;};
vector<Puff> sets[4];
float field(v p,int style,int detail){
    float d=-10;
    for(auto &a:sets[style]){
        v q=p-a.c; float dd=a.r-q.len();
        float h=max(0.f,1-abs(d-dd)*7);d=max(d,dd)+h*h*.036f;
    }
    if(d<-.27f||d>.25f)return d;
    v q=p*3.65f+v{7.1f+style*8.42f,23,81};
    float n=0.f,amp=.155f;
    for(int k=0;k<detail;k++){
        float f=noise(q);
        n+=amp*(.285f-abs(f));
        q=v{q.y*.8f+q.z*.6f,q.z*.8f-q.y*.6f,q.x}*2.14f+v{4.1f,6.9f,8.2f};
        amp*=.602f;
    }
    return d+n+noise(p*3.85f+v{3,7,8})*.063f;
}
void render(int i){
    int style=i/(W*S)*2+(i%W)/S;
    float x=((i%S)+.5f)*2/S-1.f,y=1-((i/W)%S+.5f)*2/S;
    float tau=0,lit=0,high=0,depth=0;
    const v sun={-.628f,.742f,.235f};
    float z=.985f;
    while(z>-.94f&&tau<.997f){
        v p={x,y,z};float m=field(p,style,7);
        if(m<-.068f){z-=max(.009f,(-m-.055f)*.4f);continue;}
        float rho=smoothing(clamp1((m+.039f)*7.6f))*.392f;
        if(rho>.0001f){
            float sh=0,step=.016f;
            for(int k=0;k<13;k++){
                float v=field(p+sun*step,style,6-k/4);
                sh+=clamp1((v+.032f)*7.f)*(.21f+step*1.94f);
                step=step*1.278f+.016f;
            }
            float light=.72f*expf(-sh*1.18f)+.28f*expf(-sh*.22f);
            float alpha=(1-tau)*rho;
            lit+=alpha*light;
            high+=alpha*(.5f+y*.58f);
            depth+=alpha*(.5f+z*.5f);
            tau+=alpha;
        }
        z-=.009f;
    }
    if(tau>.0005f){
        img[i*4]=clamp1(lit/tau)*255.f;
        img[i*4+1]=clamp1(high/tau)*255.f;
        img[i*4+2]=clamp1(depth/tau)*255.f;
        img[i*4+3]=clamp1(tau*1.006f)*255.f;
    }
}
int main(){
    uint32_t seed=15828;
    auto rand1=[&](){seed=1664525u*seed+1013904223u;return float(seed>>8)/16777216;};
    for(auto &n:tab)n=rand1()*2-1;
    for(int i=0;i<4;i++){
        auto &t=sets[i];t.push_back({{0,0,0},.596f});
        for(int j=0;j<20;j++){
            float y=rand1()*2-1,a=rand1()*6.28318f,r=sqrtf(1-y*y);
            v p={r*cosf(a),y,r*sinf(a)};
            t.push_back({p*(.38f+rand1()*.16f),.227f+rand1()*.152f});
        }
        for(int j=0;j<24;j++){
            float a=j*.204f;
            v p={cosf(a),sinf(a),.52f};
            t.push_back({p*(.44f+rand1()*.18f),.098f+rand1()*.109f});
        }
    }
    atomic<int> row(0);
    vector<thread> threads;
    for(int i=0;i<8;i++)threads.emplace_back([&](){int j;while((j=row++)<W)for(int x=0;x<W;x++)render(j*W+x);});
    for(auto &th:threads)th.join();
    printf("P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n",W,W);fwrite(img,4,W*W,stdout);
}
