import * as T from 'three'

const v=(...a)=>new T.Vector3(...a)
const {sin,cos,atan2,hypot,PI}=Math
const {lerp,clamp,smoothstep}=T.MathUtils
const ease=t=>t*t*(3-2*t)
const wrap=a=>atan2(sin(a),cos(a))
const mixAngle=(a,b,t)=>a+wrap(b-a)*t
const door=v(-1.636,0,1.37)
const entry=v(-1.65,1.41,4.52)
const foyer=v(-1.86,1.65,.22)
const indoor=p=>hypot(p.x+2.75,p.z+1)<2.68||hypot(p.x-2.22,p.z+1.35)<2.97
const nearDoor=p=>hypot(p.x-door.x,p.z-door.z)

export function journey(camera,river,api){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const veil=document.querySelector('#veil')
  const keys=new Set(),stick=new T.Vector2()
  let glide=null,goTo=null,current,mode='orbit',place='home',auto=false,progress=0
  let baseHeading=0,yawOffset=0,zoom=1,descending=false
  const dir=v(),eye=v(), foot=v(),way=v()
  function pose(p,aim,fov){
    const d=aim.clone().sub(p)
    return {p,heading:atan2(d.x,-d.z),pitch:atan2(d.y,hypot(d.x,d.z)),fov}
  }
  function adjustFov(fov,minAspect){
    return 360/PI*Math.atan(Math.tan(fov*PI/360)*Math.max(1,minAspect/camera.aspect))
  }
  function preset(id){
    const aspect=camera.aspect
    const portrait=smoothstep(aspect,.57,.71)*(1-smoothstep(aspect,.80,1.02))
    const distance=34.85+portrait*15
    const tilt=smoothstep(aspect,.8,1.05)
    const centre=lerp(.18,.62,tilt)-.98*portrait-1.33*(1-smoothstep(aspect,.46,.564))
    const homeEye=v(-1.1,lerp(5.13,6.85,tilt)+1.95*portrait,distance)
    const homeFov=2*Math.atan(Math.max(10.67+portrait*1.16,9/aspect)/distance)*180/PI
    switch(id){
      case 'garden':return [v(-2.48,2.1,8.45),v(-.81,1.84,.69),adjustFov(51,.67),5.2]
      case 'balcony':return [v(5.23,4.48,7.4),v(2.37,4.18,1.49),adjustFov(43,.58),3.97]
      case 'river':return [v(6.05,.7,16.25),v(2,-2.3,6.13),adjustFov(53,.68),5.78]
      default:return [homeEye,v(0,centre,0),homeFov,10.2]
    }
  }
  function orbit(id){
    const [p,aim,fov,min]=preset(id),s=pose(p,aim,fov)
    return {...s,aim,min,r:p.distanceTo(aim)}
  }
  function updateOrbit(){
    const s=current,c=cos(s.pitch)
    s.p.copy(s.aim).addScaledVector(dir.set(sin(s.heading)*c,sin(s.pitch),-cos(s.heading)*c),-s.r)
  }
  function height(p){
    const dx=p.x+2.75,dz=p.z+1, r=hypot(dx,dz)
    return 1.385+.24*(indoor(p)?1: Math.abs(wrap(atan2(dx,dz)-.44))<.36?1-smoothstep(r,2.80,3.36):0)
  }
  function stairPose(f){
    const p=river.stairPoint(f)
    const delta=river.stairPoint(Math.max(0,f-.068)).sub(river.stairPoint(Math.min(1,f+.068)))
    const a=atan2(delta.x,-delta.z)
    const bearing=mixAngle(.47,a,smoothstep(f,0,.10))
    p.y+=1.27
    return {p,heading:bearing,pitch:.014+.065*sin(f*PI),fov:adjustFov(69,.59)}
  }
  function go(id,direct=false){
    goTo=null
    let next='orbit',target,route=null,duration=.96,fade=false
    auto=false
    const old=current,inside=old&&indoor(old.p)&&old.p.y<3
    const fov=adjustFov(68,.65)
    const wasWalking=mode!=='orbit'
    if(id==='stairs'){
      next='stairs'
      progress=.972
      yawOffset=0
      auto=!reduced;descending=false
      target=stairPose(progress)
      baseHeading=target.heading
      fade=true
    }else if(id==='walk'){
      next='walk'
      target=pose(entry.clone(),v(-1.63,1.22,1.39),fov)
      fade=inside||old.p.z<3
      duration=1.18
    }else if(id==='house'){
      next='walk'
      api.door(true)
      target=pose(foyer.clone(),v(-2.53,1.24,-2.86),fov)
      const fromGarden=!inside&&old.p.z>2.5&&Math.abs(old.p.x)<5.5
      if(fromGarden){
        route=[{at:0,s:old},
          {at:.45,s:pose(v(-1.33,1.56,3.2),v(-1.72,1.436,.82),64)},
          {at:.77,s:pose(v(-1.65,1.624,1.325),v(-2.12,1.38,-1.26),fov)},
          {at:1,s:target}]
        duration=old.p.z>15?2.35:1.69
      }else fade=true
    }else if(id==='piano'){
      next='walk'
      target=pose(v(2.14,1.63,.86),v(2.22,1.07,-1.68),fov)
      if(inside){
        route=[{at:0,s:old},{at:.5,s:pose(v(-.29,1.63,-.77),v(2.12,1.19,-1.72),fov)},{at:1,s:target}]
        duration=1.78
      }else fade=true
    }else if(id==='deck'){
      next='deck'
      target=pose(v(1.21,4.37,1.98),v(-1,2.5,6.75),fov)
      fade=true
    }else{
      target=orbit(id)
      if(old&&(inside||mode==='deck'||mode==='stairs'||(old.p.z<1&&id!=='home')))fade=true
      if(old&&mode==='orbit'&&Math.abs(wrap(old.heading-target.heading))>1.7)fade=true
      if(id==='river'&&wasWalking)fade=true
    }
    if(reduced||direct||!old)duration=0
    else if(fade)duration=.58
    zoom=1
    mode=next;place=id
    api.mode(place,mode)
    glide=duration?{start:old,target,age:0,duration,fade,route}:null
    current=target
    veil.style.opacity=0
    if(!glide)paint(target)
  }
  function drag(dx,dy){
    goTo=null
    if(glide)return
    const k=1.77*current.fov/70/Math.min(innerWidth,innerHeight)
    if(mode==='orbit'){
      const x=place==='home'?PI:place==='river'?1.3:place==='balcony'?.8:.96
      current.heading=clamp(wrap(current.heading+dx*k*2),-x,x)
      current.pitch=clamp(current.pitch-dy*k*1.77,place==='home'?-1.39:-.79,place==='home'?.166:.24)
      if(place==='garden')current.pitch=clamp(current.pitch,-.57,.10)
      updateOrbit()
    }else{
      if(mode==='stairs')yawOffset=wrap(yawOffset-dx*k)
      current.heading=wrap(current.heading-dx*k)
      current.pitch=clamp(current.pitch+dy*k,-1.43,1.43)
    }
  }
  function scroll(delta,pinch=false){
    if(glide)return
    if(mode==='orbit'){
      current.r=clamp(current.r*Math.exp(delta),current.min,place==='home'?Math.max(47,preset('home')[0].z*1.24):23)
      updateOrbit()
    }else if(!pinch&&mode==='walk'){
      move(0,-clamp(delta*4,-.31,.31))
    }else if(!pinch&&mode==='stairs'){
      auto=false;advanceStairs(-delta*.07)
    }else{
      zoom=clamp(zoom*Math.exp(delta),.58,1.15)
    }
  }
  function allowed(x,z){
    const r=hypot(x+2.75,z+1),r2=hypot(x-2.22,z+1.35)
    if(hypot(x/7.18,z/5.43)>=1)return false
    const dx=x-door.x,dz=z-door.z
    const pass=Math.abs(cos(.44)*dx-sin(.44)*dz)<.502&&Math.abs(sin(.44)*dx+cos(.44)*dz)<.86
    const passage=x> -1.31 && x<.37 && z< -.27 && z> -2.04
    if(!pass&&!passage&&r>=2.28&&r2>=2.57&&(r<2.94||r2<3.24))return false
    if(x>1.16&&x<3.28&&z<-.49&&z>-3.21)return false
    if(hypot(x+3,z+1.78)<.63||(x< -1.48&&x> -3.99&&z< -2.15&&z> -3.53))return false
    if(hypot(x+4.55,z+2.17)<.62||hypot(x-3.99,z+2.88)<.61)return false
    return true
  }
  function move(side,front){
    const {p,heading:a}=current
    let dx=sin(a)*front+cos(a)*side,dz=-cos(a)*front+sin(a)*side
    if(mode==='deck'){
      const angle=clamp(atan2(p.x+dx-2.22,p.z+dz+1.35),-.719,1.026)
      const r=clamp(hypot(p.x+dx-2.22,p.z+dz+1.35),3.31,3.67)
      p.set(2.22+r*sin(angle),4.37,-1.35+r*cos(angle))
      return
    }
    const distance=hypot(dx,dz),steps=Math.ceil(distance/.06)
    for(let j=0;j<steps;j++){
      const nx=p.x+dx/steps,nz=p.z+dz/steps
      if(allowed(nx,p.z))p.x=nx
      if(allowed(p.x,nz))p.z=nz
    }
    if(nearDoor(p)<1.05)api.door(true)
    p.y=height(p)
    if((place==='walk'&&indoor(p))||((place==='house'||place==='piano')&&!indoor(p))){
      place=indoor(p)?'house':'walk';api.mode(place,mode)
    }
  }
  function advanceStairs(change){
    progress=clamp(progress-change,0,1)
    const s=stairPose(progress)
    current.p.copy(s.p)
    baseHeading=s.heading
    current.heading=baseHeading+yawOffset
    if(progress===1&&change<0){
      auto=false
      descending=false
    }
    if(!progress&&change>0){
      auto=false;place='walk';mode='walk'
      current.heading=.47
      current.pitch=-.053
      current.p.y=height(current.p)
      api.mode(place,mode)
      api.tell('已到花园，可以自由走动了')
    }
  }
  function context(){
    if(glide)return null
    if(mode==='stairs'){
      if(progress===1)return ['转身登岛',()=>{
        yawOffset=0
        current.pitch=.045
        progress=.998
        descending=false;auto=true
      }]
      return [auto?'暂停漫步':descending?'继续下行':'继续登梯',()=>{auto=!auto}]
    }
    if(mode==='deck')return ['回到花园',()=>go('walk')]
    if(place==='balcony')return ['走上露台',()=>go('deck')]
    if(mode!=='walk')return null
    const p=current.p
    if(indoor(p)){
      if(p.x>.82)return [api.playing()?'暂停琴声':'弹奏钢琴',api.music]
      return ['去琴房',()=>go('piano')]
    }
    if(hypot(p.x+3.65,p.z-4.7)<1.22)return ['走下云梯',()=>{
      go('stairs',true)
      progress=.001;auto=!reduced;descending=true;yawOffset=PI
      advanceStairs(0);current.pitch=-.47
    }]
    if(nearDoor(p)<4.4)return ['走进小屋',()=>go('house')]
    return ['回到门前',()=>go('walk')]
  }
  function focusGround(ray){
    if(glide||mode!=='walk')return
    const h=indoor(current.p)?.24:0
    const target=ray.intersectPlane(new T.Plane(v(0,1,0),-h),foot)
    if(target&&hypot(target.x/7.55,target.z/5.77)<=1){
      goTo=target.clone()
    }
  }
  function paint(s){
    const a=s.heading,b=s.pitch
    camera.position.copy(s.p)
    camera.rotation.set(b,-a,0,'YXZ')
    const fov=s.fov*zoom
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld()
  }
  function update(dt){
    if(glide){
      const g=glide
      g.age+=dt
      const u=clamp(g.age/g.duration,0,1)
      if(g.fade){
        veil.style.opacity=ease(1-Math.abs(2*u-1))+''
        paint(u<.5?g.start:g.target)
      }else{
        let a=g.start,b=g.target,m=ease(u)
        if(g.route){
          const j=g.route.findIndex(q=>q.at>=u&&q.at>0)
          const from=g.route[j-1],to=g.route[j]
          a=from.s;b=to.s
          m=(u-from.at)/(to.at-from.at)
          if(j===1)m=1-Math.pow(1-m,2.15)
          if(j===g.route.length-1)m=1-(1-m)**1.65
        }
        paint({p:eye.lerpVectors(a.p,b.p,m),pitch:lerp(a.pitch,b.pitch,m),heading:mixAngle(a.heading,b.heading,m),fov:lerp(a.fov,b.fov,m)})
      }
      if(u>=1){glide=null;veil.style.opacity=0;paint(current)}
      return
    }
    const pressed=(x,y)=>Number(keys.has(x)||keys.has(y))
    let side=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+stick.x
    let front=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')-stick.y
    if(side||front)goTo=null
    if(mode==='stairs'){
      if(front)auto=false
      yawOffset+=side*dt*1.79
      const sign=cos(yawOffset)<-.25?-1:1
      advanceStairs((auto?(descending?-.071:.071):front*sign*.104)*dt)
    }else if(mode!=='orbit'){
      const step=dt*(keys.has('ShiftLeft')?3.4:1.89)
      if(goTo){
        way.copy(goTo).sub(current.p);way.y=0
        const d=way.length()
        if(d<.09)goTo=null
        else{
          const b=atan2(way.x,-way.z)-current.heading
          const x=current.p.x,z=current.p.z
          move(sin(b)*Math.min(d,step),cos(b)*Math.min(d,step))
          if(hypot(x-current.p.x,z-current.p.z)<.0001)goTo=null
        }
      }else if(side||front){
        const len=Math.max(1,hypot(side,front))
        move(step*side/len,step*front/len)
      }
    }
    paint(current)
  }
  function resize(){
    const previous=mode==='orbit'?orbit(place):null
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
    if(previous){
      // Preserve drag and zoom offsets when the user turns their device.
      const next=orbit(place)
      current.r=clamp(current.r*next.r/previous.r,next.min,place==='home'?Math.max(47,next.r*1.24):23)
      current.heading+=next.heading-previous.heading
      current.pitch+=next.pitch-previous.pitch
      current.aim.copy(next.aim)
      current.fov=next.fov
      updateOrbit()
    }else current.fov=adjustFov(68,.65)
  }
  go('home',true)
  return {go,update,resize,keys,stick,drag,scroll,context,focusGround,
    get mode(){return mode},get place(){return place},get busy(){return !!glide},get inside(){return indoor(current.p)&&current.p.y<3},
    reset(){go('home')},
    keyDown(code){
      if(mode==='orbit'&&!code.startsWith('Shift'))go(place==='balcony'?'deck':'walk')
      keys.add(code)
    },
    clear(){keys.clear();stick.set(0,0);goTo=null}
  }
}
