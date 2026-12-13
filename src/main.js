import * as T from 'three'
import {makeScene} from './scene.js'
import {journey} from './journey.js'
import {createSound} from './sound.js'

const $=id=>document.getElementById(id)
const canvas=$('world'),desk=$('instructions'),controls=[...document.querySelectorAll('[data-place]')]
const prefersTouch=matchMedia('(pointer:coarse)').matches
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const clamp=T.MathUtils.clamp
function flag(el,on,label){
  el.setAttribute('aria-pressed',String(on))
  if(label)el.setAttribute('aria-label',label)
}
let timer
function tell(message){
  const out=$('toast')
  out.textContent=message
  out.classList.add('visible')
  clearTimeout(timer)
  timer=setTimeout(()=>out.classList.remove('visible'),2100)
}

async function start(){
  const {renderer,scene,camera,cottage,garden,river,update,land}=await makeScene(canvas)
  let time=0,dark=false,night=0,lamps=true,light=1,playing=0,isOpen=false,shadowAge=1
  const song=createSound(on=>{
    flag($('sound'),on,on?'关闭音乐':'开启音乐')
    tell(on?'钢琴正在演奏':'音乐已暂停')
  })
  function music(){
    try{song.toggle()}catch(e){tell('浏览器无法播放音频');console.error(e)}
  }
  function door(on){
    if(isOpen===on)return
    cottage.setOpen(on);isOpen=on
    shadowAge=0
    song.chime(on?[71,76]:[67,62])
  }
  function mode(place,type){
    const walking=type!=='orbit'
    const active=({piano:'house',deck:'balcony',walk:'garden'})[place]||place
    document.body.classList.toggle('walking',walking)
    document.body.dataset.mode=type
    for(const button of controls)flag(button,button.dataset.place===active)
    $('walk').querySelector('span').textContent=walking?'返回全景':'自由漫游'
    $('hint').querySelector('span').textContent=walking?(type==='stairs'?'W / S 行走  ·  拖动环视':'WASD 移动  ·  拖动环视'):
      (prefersTouch?'滑动旋转  ·  双指缩放':'拖动旋转  ·  滚轮缩放')
    $('hint').querySelector('svg').style.display=walking||prefersTouch?'none':''
    $('act').hidden=true
    hideHover()
    song.chime([76,83])
  }
  const trip=journey(camera,river,{door,music,playing:()=>song.playing,tell,mode})
  for(const button of controls)button.onclick=()=>trip.go(button.dataset.place)
  $('walk').onclick=()=>trip.go(trip.mode==='orbit'?(trip.place==='balcony'?'deck':'walk'):'home')
  $('act').onclick=()=>trip.context()?.[1]()
  $('day').onclick=()=>{
    dark=!dark
    flag($('day'),dark,dark?'切换日景':'切换夜景')
    document.body.classList.toggle('night',dark)
    song.chime(dark?[79,74,71]:[71,74,79])
  }
  $('help').onclick=()=>{trip.clear();desk.showModal()}
  desk.addEventListener('click',e=>{
    const b=desk.getBoundingClientRect()
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)desk.close()
  })
  $('sound').onclick=music
  $('full').hidden=!document.fullscreenEnabled
  $('full').onclick=async()=>{
    try{
      if(!document.fullscreenElement)await document.documentElement.requestFullscreen()
      else await document.exitFullscreen()
    }catch{tell('浏览器暂不支持全屏')}
  }
  document.addEventListener('fullscreenchange',()=>{
    const enabled=!!document.fullscreenElement
    flag($('full'),enabled,enabled?'退出全屏':'进入全屏')
  })
  $('photo').onclick=()=>{
    renderer.render(scene,camera)
    canvas.toBlob(blob=>{
      if(!blob){tell('照片生成失败，请再试一次');return}
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='云绒小筑-'+(dark?'星夜':'晴日')+'-'+Date.now()+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),9000)
      tell('已生成云岛照片')
    },'image/png')
  }

  const hud=document.querySelector('.hud')
  const toggleHud=()=>hud.classList.toggle('hidden')
  const motions=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'])
  addEventListener('keydown',e=>{
    if(desk.open||e.metaKey||e.altKey||e.ctrlKey)return
    if(motions.has(e.code)){
      e.preventDefault()
      if(!e.repeat)trip.keyDown(e.code)
    }
    if(e.repeat)return
    if(e.code==='Escape'){
      if(hud.classList.contains('hidden'))toggleHud()
      else trip.reset()
    }
    if(e.code==='KeyH')toggleHud()
    if(e.code==='KeyE')trip.context()?.[1]()
    if(e.code==='KeyM')music()
    if(e.code==='KeyN')$('day').click()
    if(e.code.startsWith('Digit')&&controls[e.key-1])controls[e.key-1].click()
  })
  addEventListener('keyup',e=>trip.keys.delete(e.code))
  addEventListener('blur',()=>{trip.clear();pointers.clear();resetStick()})
  const stick=$('joystick'),knob=stick.firstElementChild
  function resetStick(){
    knob.style.transform='none'
    trip.stick.set(0,0)
  }
  function steer(e){
    const b=stick.getBoundingClientRect(),r=b.width*.31
    trip.stick.set((e.clientX-b.x-b.width/2)/r,(e.clientY-b.y-b.height/2)/r).clampLength(0,1)
    knob.style.transform='translate('+trip.stick.x*r+'px,'+trip.stick.y*r+'px)'
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
  stick.onlostpointercapture=resetStick

  const ray=new T.Raycaster(),uv=new T.Vector2()
  const noteName=i=>['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][(i+21)%12]+(Math.floor((i+21)/12)-1)
  const hits=[
    [cottage.doorTargets,()=>isOpen?'关上木门':'推开木门',()=>door(!isOpen)],
    [cottage.lightTargets,()=>lamps?'熄灭灯光':'点亮灯光',()=>{
      lamps=!lamps;song.chime([74,81])
      tell(lamps?'小屋亮灯了':'小屋的灯熄灭了')
    }],
    [cottage.musicTargets,()=>song.playing?'暂停琴声':'弹奏钢琴',music],
    [garden.flowerTargets,()=>'唤醒蝴蝶',p=>{garden.bloom(p.x,p.y,p.z);song.chime([79,83,86,91])}],
    [river.waterTargets,()=>'轻触虹流',p=>{river.splash(p.x,p.y,p.z);song.chime([74,78,81,86])}],
    [river.stairTargets,()=>trip.mode==='stairs'?'沿阶漫步':'登上云梯',()=>trip.mode==='stairs'?trip.context()?.[1]():trip.go('stairs')]
  ]
  function pick(x,y){
    uv.set(x/innerWidth*2-1,1-y/innerHeight*2)
    ray.setFromCamera(uv,camera)
    let best=null
    for(const [group,text,action] of hits){
      const target=ray.intersectObjects(group,true)[0]
      if(target&&(!best||target.distance<best.hit.distance))best={hit:target,text,action}
    }
    if(!best)return null
    const wall=ray.intersectObjects(cottage.occluders,false)[0]
    if(wall&&wall.distance+.022<best.hit.distance)return null
    if(best.hit.object===cottage.keys&&best.hit.distance<4){
      const i=best.hit.instanceId
      best.text=()=>'弹奏 '+noteName(i)
      best.action=()=>{
        cottage.strike(i)
        try{song.key(i)}catch{tell('浏览器无法播放音频')}
      }
    }
    return best
  }
  const tip=$('tip')
  function hideHover(){ $('tip').hidden=true;canvas.classList.remove('over') }
  function hover(x,y){
    if(trip.busy||hud.classList.contains('hidden'))return hideHover()
    const item=pick(x,y)
    if(!item)return hideHover()
    canvas.classList.add('over')
    tip.textContent=item.text()
    tip.style.left=Math.min(x+15,innerWidth-123)+'px'
    tip.style.top=clamp(y-43,6,innerHeight-53)+'px'
    tip.hidden=false
  }
  function click(x,y){
    if(trip.busy)return
    hideHover()
    const item=pick(x,y)
    if(item)item.action(item.hit.point)
    else if(trip.mode==='walk')trip.focusGround(ray.ray)
    else if(hud.classList.contains('hidden'))toggleHud()
  }
  let lastHover=-100,pinch=0,dragged=false
  const pointers=new Map()
  function span(){
    const [a,b]=[...pointers.values()]
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    hideHover()
    canvas.setPointerCapture(e.pointerId)
    dragged=pointers.size>0
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY})
    if(pointers.size===2)pinch=span()
  }
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId), x=e.clientX, y=e.clientY
    if(!p){
      if(e.pointerType==='mouse'&&e.timeStamp-lastHover>43){
        lastHover=e.timeStamp;hover(x,y)
      }
      return
    }
    const dx=x-p.x,dy=y-p.y
    p.x=x;p.y=y
    if(pointers.size>1){
      const r=span()
      trip.scroll(Math.log(pinch/r),true)
      pinch=r
    }else{
      if(Math.hypot(x-p.ox,y-p.oy)>4)dragged=true
      if(dragged)trip.drag(dx,dy)
    }
  }
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return
    if(!dragged)click(e.clientX,e.clientY)
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
  canvas.onpointerleave=hideHover
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    hideHover()
    trip.scroll(clamp(e.deltaY*(e.deltaMode===1?16:1)*(e.ctrlKey?.009:.00135),-.27,.27))
  },{passive:false})
  const resize=()=>{
    trip.resize()
    renderer.setPixelRatio(Math.min(devicePixelRatio,Math.max(.85,Math.sqrt(3100000/(innerWidth*innerHeight))),1.8))
    renderer.setSize(innerWidth,innerHeight,false)
  }
  addEventListener('resize',resize)
  resize()
  let last=performance.now(),ready=false,lastAction=null
  const act=$('act'),actLabel=act.querySelector('span')
  function animate(now){
    const dt=clamp((now-last)/1000,0,.0833)
    last=now
    if(!desk.open){
      time+=dt
      trip.update(dt)
      const label=trip.context()?.[0]
      if(label!==lastAction){
        lastAction=label
        act.hidden=!label
        if(label)actLabel.textContent=label
      }
      const smooth=1-Math.exp(-dt*(reduced?40:3.2))
      night+=(Number(dark)-night)*smooth
      light+=(Number(lamps)-light)*Math.min(1,smooth*1.85)
      playing+=(Number(song.playing)-playing)*Math.min(1,smooth*2.3)
      if(shadowAge<.85){
        shadowAge+=dt
        renderer.shadowMap.needsUpdate=true
      }
      update(time,night,light,playing)
      renderer.render(scene,camera)
      if(!ready){document.body.classList.add('ready');ready=true}
    }
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}
start().catch(e=>{
  $('loading').textContent='场景未能加载。请使用开启硬件加速、支持 WebGL 2 的浏览器。'
  console.error(e)
})
