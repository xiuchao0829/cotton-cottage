import * as T from 'three'
import clouds from '../assets/volume.webp'

const tau = Math.PI * 2
export function seeded(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
}

export async function buildSky(scene) {
  const random = seeded(4410)
  const tex = await new T.TextureLoader().loadAsync(clouds)
  tex.anisotropy = 2
  const night = {value:0}, time = {value:0}
  const sky = new T.Mesh(new T.SphereGeometry(145,48,32), new T.ShaderMaterial({
    uniforms: {night, time}, side:T.BackSide, depthWrite:false,
    vertexShader:`
      varying vec3 pos;
      void main(){
        pos=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
      }`,
    fragmentShader:`
      uniform float night,time;
      varying vec3 pos;
      float hash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 p){
        vec2 k=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(k),hash(k+vec2(1.,0.)),f.x),
                   mix(hash(k+vec2(0.,1.)),hash(k+vec2(1.)),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(pos);
        float h=smoothstep(-.48,.36,d.y);
        vec3 day=mix(vec3(.716,.815,1.),vec3(.227,.566,.918),h);
        day=mix(day,vec3(1.,.864,.931),smoothstep( .42,.75,-d.y));
        float sun=pow(max(dot(d,normalize(vec3(-.65,.34,-.68))),0.),6.);
        day+=sun*vec3(.16,.1,.043);
        vec3 dusk=mix(vec3(.52,.365,.661),vec3(.053,.102,.30),smoothstep(-.51,.23,d.y));
        dusk+=vec3(.032,.061,.106)*sun;
        vec2 st=vec2(4.6*d.x+2.3*d.z,14.*d.y-1.05*d.z)+vec2(.007*time,0.);
        float g=noise(st)+.52*noise(st*2.12)+.29*noise(4.3*st)+.18*noise(st*9.)+.085*noise(st*18.);
        float wisps=smoothstep(1.15,1.77,g);
        vec3 col=mix(day,dusk,night);
        col=mix(col,vec3(1.,.934,1.),wisps*(.315-night*.19));
        col+=(hash(gl_FragCoord.xy)-.5)/255.;
        gl_FragColor=vec4(col,1.);
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=-200
  scene.add(sky)

  // The visible cloud skin uses the optical depth integrated in tools/clouds.cpp.
  // Each clump has a 3D centre and writes its curved surface to the depth buffer.
  const blocks = {far:[], body:[], steam:[]}
  function puff(target,x,y,z,r,h,pink,shade=0,motion=0) {
    target.push([x,y,z,2*r,h,pink,shade,motion,Math.floor(random()*4),random()*tau])
  }
  function roof(x,y,z,r,height,phase) {
    const volume = (x1,y1,z1,w,h,p=.5,sh=0) => puff(blocks.body,x+x1,y+y1,z+z1,w,h,p,sh)
    // A small inner dome seals the ceiling when viewed from below.
    const core=new T.Mesh(new T.SphereGeometry(1,36,20),new T.MeshLambertMaterial({color:0xffc7c9}))
    core.scale.set(r*1.035,.48,r*1.035)
    core.position.set(x,y+.15,z)
    core.castShadow=true
    scene.add(core)
    volume(-.28,height*.6,.1,r*.70,.65,.36,.16)
    for (let layer=0;layer<3;layer++){
      const count=[21,14,7][layer], rad=[.965,.695,.34][layer]*r
      for(let i=0;i<count;i++){
        const a=tau*(i+.13*layer)/count+phase
        const dx=Math.sin(a)*rad,dz=Math.cos(a)*rad
        if (x<0 && dx+x>-.68) continue
        const w=(.33+.155*random())*r
        const u=(.139+.231*layer)*height+.12*Math.sin(4*a)+.1*random()
        const tint=.36+.33*Math.sin(3*a+2.2*phase+layer)+.45*random()
        volume(dx,u,dz,w,.73+random()*.21,T.MathUtils.clamp(tint,.03,1),.09-.052*layer)
        if(layer===0 && random()<.67) volume(dx*1.17,u+.025,dz*1.17,w*.54,1,tint*.84,0)
      }
    }
    volume(-.33,height*.72,-.05,r*.53,.84,.4,-.1)
  }
  roof(-2.75,3.12,-1,2.7,2.02,.32)
  roof(2.22,5.95,-1.35,3,2.67,0)
  for(const [x,y,z] of [[3.83,8.77,-1.76],[-4.57,5.06,-1.18]]){
    for(let i=0;i<12;i++) puff(blocks.steam,x,y,z,1,1,0,0,(i+.05)/12)
  }

  // A sloping pillow of peach and pink beneath the garden.
  for(let layer=0;layer<4;layer++){
    const size=[36,26,16,6][layer]
    for(let i=0;i<size;i++){
      const a=tau*(i+.33*layer)/size
      const w=(1.23+random()*.63)*[1,1.16,1.24,1.04][layer]
      const x=Math.sin(a)*[6.61,5.71,3.82,1.65][layer]
      const z=Math.cos(a)*[4.9,4.06,2.77,1.15][layer]
      const y=[-1.04,-1.88,-2.61,-3.1][layer]+.32*(random()-.5)
      const pink=.52-.31*Math.cos(a*2.95+layer*2.5)+.36*(random()-.5)
      puff(blocks.body,x,y,z,w,.662+random()*.135,pink,.12+.026*layer)
      if(layer===0){
        const edge= Math.abs(x+3.65)<1.15&&z>2.8 || Math.abs(x-2.6)<1.12&&z>2.8
        puff(blocks.body,x*1.093,edge?-.63:-.489,z*1.112,w*.65,.71,.03+.36*random(),.012)
        const a2=a+tau/72
        puff(blocks.body,7.31*Math.sin(a2),edge?-.48:-.314,5.6*Math.cos(a2),.69,.64,.17+.44*random(),.066)
      }
    }
  }
  puff(blocks.body,0,-3.12,0,2.5,.6,.07,.09)
  function cumulus(x,y,z,s,sz=.9,haze=.26){
    const a=Math.atan2(-x,-z)
    const step=(dx,dy,dz,r,ht,pink)=>puff(blocks.far,x+s*(dx*Math.cos(a)+dz*Math.sin(a)),y+dy*s,z+s*(-dx*Math.sin(a)+dz*Math.cos(a)),r*s,ht,pink,haze,.4)
    const n=4+Math.floor(random()*4)
    step(-.1,0,0,1.22,.52,.05)
    for(let j=0;j<n;j++){
      const f=(j+.25*random())/n*2-1, q=1-f*f
      step(f*1.43,(random()*.35+.33)*sz*q-.24,random()*.54,.45+q*random()*.51,.72+random()*.26,random()*.29)
    }
    step(.27,sz*.57,-.26,.89,sz,.08)
    step(-.4,sz*.43,.15,.79,sz*.84,.01)
  }
  // Clear patches of blue between the distinct banks, also visible from inside.
  cumulus(-13.5,5.57,-13.5,3.38,.78,.12)
  cumulus(22,3.48,-20,3.92,.96,.12)
  cumulus(12.8,7.4,-12,1.47,.88,.24)
  cumulus(-11.52,1.27,-19,1.44,.93,.23)
  cumulus(-24.5,2,-22,2.85,.79,.18)
  for(let j=0;j<26;j++){
    const a=tau*j/26
    if(Math.cos(a)<-.5)continue
    const d=35+random()*25
    cumulus(d*Math.sin(a),2+random()*17,d*Math.cos(a),2+random()*6,.63+random()*.75,.12+random()*.28)
  }
  for(let i=0;i<25;i++){
    const a=tau*i/25, d=39+random()*33
    cumulus(d*Math.sin(a),-15.75+random()*8,d*Math.cos(a),4.2+random()*4,.64+random()*.5,.35+random()*.21)
  }
  for(let i=0;i<19;i++){
    const a=tau*i/19, d=19+random()*16
    cumulus(d*Math.sin(a),-12.2+random()*4,d*Math.cos(a),2.4+random()*3,.63+random()*.42,.19+random()*.25)
  }
  // Layered sea. Keep the last landing of the stairs above the cloud line.
  for(let i=0;i<155;i++){
    const a=tau*random(), d=Math.sqrt(random())*20
    const x=Math.sin(a)*d, z=Math.cos(a)*d
    const y=-12.95-.24*random()+Math.min(2.22,Math.abs(x)*.127)
    puff(blocks.far,x,y,z,2.21+random()*3.65,.62+random()*.2,random()*.53,.065+random()*.12,.1)
  }
  for(let i=0;i<48;i++){
    const a=tau*i/48
    puff(blocks.far,Math.sin(a)*14,-10.37-(1-Math.cos(a))*.87,Math.cos(a)*13,2.36+random()*2.21,.81,random()*.43,.12,.135)
  }
  for(let i=0;i<16;i++){
    const a=i*tau/16
    puff(blocks.far,Math.sin(a)*9,-10.27+.32*random(),Math.cos(a)*10,2.02+1.04*random(),.69,.08+.26*random(),.025,.14)
  }

  cumulus(-7.52,7.43,-15.3,2.18,.8,.155)

  function batch(data,kind){
    const quad=new T.PlaneGeometry(1,1),geo=new T.InstancedBufferGeometry()
    geo.index=quad.index
    geo.attributes={...quad.attributes}
    for(const [name,offset,size] of [['center',0,3],['style',3,4],['params',7,3]]){
      geo.setAttribute(name,new T.InstancedBufferAttribute(Float32Array.from(data.flatMap(p=>p.slice(offset,offset+size))),size))
    }
    geo.instanceCount=data.length
    const mat=new T.ShaderMaterial({
      transparent:true,alphaToCoverage:kind!=='steam',depthWrite:kind!=='steam',uniforms:{atlas:{value:tex},time,night},
      defines:{[kind.toUpperCase()]:1},
      vertexShader:`
        attribute vec3 center,params;
        attribute vec4 style;
        uniform float time;
        varying vec2 vUv;
        varying vec4 spec;
        varying vec3 info;
        varying vec3 rayDir;
        void main(){
          vec3 p=center;
          float size=style.x;
          float alpha=1.;
          #ifdef STEAM
            float f=fract(params.x+time*.137);
            p+=vec3(2.22*f*f+.065*sin(11.*f+time),1.06*(1.-pow(1.-f,3.))+.119*sin(f*9.+time)+.11*sin(params.z)*f,.12*sin(f*8.));
            size=.42+f*1.37+.13*sin(params.z);
            alpha=(1.-smoothstep(.61,1.,f))*.69;
          #endif
          #ifdef FAR
            p.x+=params.x*2.6*sin(.053*time+.075*center.z);
            p.y+=params.x*.29*sin(.16*time+.15*center.x);
          #endif
          vec4 view=viewMatrix*vec4(p,1.);
          float rise=abs(viewMatrix[1][2]);
          float ht=mix(style.y,1.,rise*rise);
          view.xy+=size*position.xy*vec2(1.,ht);
          gl_Position=projectionMatrix*view;
          vUv=(uv+vec2(mod(params.y,2.),floor(params.y*.5)))*.5;
          spec=vec4(size,style.z,style.w,alpha);
          info=vec3(-view.z,p.x,p.y);
          rayDir=vec3(view.xy / max(.055,-view.z),-1.)*mat3(viewMatrix);
        }`,
      fragmentShader:`
        varying vec2 vUv;
        varying vec4 spec;
        varying vec3 info;
        varying vec3 rayDir;
        uniform sampler2D atlas;
        uniform float night;
        uniform mat4 projectionMatrix;
        void main(){
          vec4 v=texture2D(atlas,vUv);
          if(v.a<.17) discard;
          float depth=info.x-(v.b-.5)*spec.x*.9;
          if(depth<.055) discard;
          #ifdef BODY
            vec3 pos=cameraPosition+rayDir*depth;
            if(info.z>2.8 && pos.y<3.075 && distance(pos.xz,vec2(-2.75,-1.))<2.65)discard;
            if(info.z>5.6 && pos.y<5.9 && distance(pos.xz,vec2(2.22,-1.35))<2.95)discard;
            if(info.z<0. && pos.y>-.04 && length(pos.xz/vec2(7.5,5.7))<.963)discard;
          #endif
          gl_FragDepth=.5+.5*(projectionMatrix[3][2]/depth-projectionMatrix[2][2]);
          float pink=spec.y,occlusion=0.;
          #ifdef BODY
            occlusion=spec.z;
          #endif
          float lt=v.x*.69+v.y*.29+v.b*.117+.046-occlusion;
          #ifdef STEAM
            lt+=.013;
          #endif
          #ifdef FAR
            lt-=.098;
          #endif
          #ifdef BODY
            lt-=clamp(info.z<0.?-.005*info.z:.023*(info.z<5.?(info.z>3.?info.z-3.:0.):(8.1-info.z)),0.,.07);
            lt-=.061*clamp(info.z>0.?info.z>5.?(info.z-6.65)*-.94:(info.z-3.58)*-1.:1.,0.,1.);
            lt+=clamp(-info.y*.013,-.066,.078);
          #endif
          vec3 low=mix(vec3(.715,.657,.816),vec3(.836,.387,.584),pink);
          vec3 mid=mix(vec3(1.,.868,.855),vec3(1.,.644,.746),pink);
          vec3 high=mix(vec3(1.035,1.022,.986),vec3(1.04,.881,.907),pink);
          #ifdef FAR
            low=mix(vec3(.621,.632,.849),vec3(.774,.451,.679),pink);
            mid=mix(vec3(.994,.852,.89),vec3(1.,.671,.822),pink);
          #endif
          vec3 c=mix(low,mid,smoothstep(-.065,.47,lt));
          c=mix(c,high,smoothstep(.36,1.,lt));
          vec3 dusk=mix(vec3(.178,.144,.376),vec3(.5,.418,.73),smoothstep(-.04,.62,lt));
          dusk=mix(dusk,vec3(.943,.821,1.),smoothstep(.53,1.15,lt));
          dusk+=pink*vec3(.176,.007,.021);
          #ifdef BODY
            dusk+=vec3(.19,.055,.012)*(1.-smoothstep(.1,1.8,abs(info.z+.22)));
          #endif
          c=mix(c,dusk,night);
          #ifdef FAR
            vec3 fog=mix(vec3(.494,.711,.979),vec3(.185,.203,.461),night);
            c=mix(c,fog,min(.77,spec.z+smoothstep(27.,100.,info.x)*.134));
          #endif
          gl_FragColor=vec4(c,smoothstep(.15,.41,v.a)*spec.w);
          #ifdef STEAM
            gl_FragColor.a=spec.w*v.a;
          #endif
        }`
    })
    const obj=new T.Mesh(geo,mat)
    obj.renderOrder=kind==='far'?-105:kind==='body'?-100:-80
    obj.frustumCulled=false
    scene.add(obj)
  }
  for(const kind in blocks)batch(blocks[kind],kind)
  const stars=makeStars(scene,random,night,time)
  motes(scene,random,night,time)
  return {update(t,n){time.value=t;night.value=n;stars.visible=n>.005}}
}

function makeStars(scene,random,night,time){
  const geo=new T.BufferGeometry(),pos=[],seeds=[]
  for(let i=0;i<6100;i++){
    const a=random()*tau, y=random()*1.2-.2, r=Math.sqrt(1-y*y)
    pos.push(r*Math.cos(a)*93,y*93,r*Math.sin(a)*93)
    seeds.push(random())
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
  const mat=new T.ShaderMaterial({uniforms:{night,time},transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`attribute float seed; uniform float time; varying float glow;
      void main(){
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
        glow=.65+.35*sin(time*1.7+seed*313.);
        gl_PointSize=1.6+seed*3.7+12.*step(.938,seed)*glow;
      }`,
    fragmentShader:`varying float glow;uniform float night;
      void main(){
        vec2 q=abs(gl_PointCoord-.5)*2.;
        float a=exp(-6.*length(q))+.74*pow(max(0.,1.-q.x-q.y),2.);
        a+=.41*exp(-27.*min(q.x,q.y)-2.*max(q.x,q.y));
        gl_FragColor=vec4(1.,.92,.75,glow*night*a*1.43);
      }`})
  const stars=new T.Points(geo,mat)
  stars.frustumCulled=false
  stars.renderOrder=-110
  scene.add(stars)
  return stars
}

function motes(scene,random,night,time){
  const geo=new T.BufferGeometry(),positions=[],seeds=[]
  for(let j=0;j<244;j++){
    const a=random()*tau,r=5.15+random()*5.33
    const y=random()<.7?random()*3.83-.74:random()*14-6
    positions.push(Math.sin(a)*r,y,Math.cos(a)*r*.78)
    seeds.push(random())
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
  const mat=new T.ShaderMaterial({uniforms:{night,time},transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`attribute float seed;
      varying float power;
      uniform float night,time;
      void main(){
        float t=time*(.43+.28*seed)+seed*76.;
        vec3 p=position+vec3(.49*sin(t),.62*cos(t*.6),.64*cos(t));
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        power=pow(.5+.5*sin(t*2.33),3.)*(.77+.55*night)*smoothstep(.45,2.,-mv.z);
        gl_PointSize=clamp(264./max(.1,-mv.z),5.,27.)*(.63+power);
      }`,
    fragmentShader:`varying float power;
      void main(){
        vec2 q=abs(gl_PointCoord-.5)*2.;
        float r=length(q);
        float a=1.5*exp(-61.*r*r)+.44*exp(-4.6*r);
        a+=.53*exp(-22.*min(q.x,q.y)-3.*r);
        gl_FragColor=vec4(1.,.812,.415,power*a);
      }`})
  const points=new T.Points(geo,mat)
  points.renderOrder=11
  scene.add(points)
}
