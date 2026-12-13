import * as T from 'three'
import { buildLand } from './land.js'
import { buildSky } from './sky.js'
import { buildCottage } from './cottage.js'
import { buildGarden } from './garden.js'
import { buildRiver } from './river.js'

export async function makeScene(canvas){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(34,innerWidth/innerHeight,.043,180)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
  renderer.setSize(innerWidth,innerHeight,false)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  const skyLoading=buildSky(scene)
  const sun=new T.DirectionalLight(0xfff1d9,2.08)
  sun.position.set(-10,13,7)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-10.2,right:10.2,top:10.5,bottom:-12,near:1,far:38})
  sun.shadow.normalBias=.012
  sun.shadow.bias=-.00019
  sun.shadow.intensity=.84
  const ambient=new T.HemisphereLight(0xf2faff,0xefd9fe,2.16)
  const fill=new T.DirectionalLight(0xe4edff,.45)
  fill.position.set(5,4,-6)
  scene.add(sun,ambient,fill)
  scene.fog=new T.FogExp2(0xf4dff8,.0057)
  const land=buildLand(scene)
  const river=buildRiver(scene), cottage=buildCottage(scene),garden=buildGarden(scene)
  const sky=await skyLoading
  const day=[0xf2faff,0xefd9fe,0xfff1d9,0xe4edff,0xf4dff8].map(c=>new T.Color(c))
  const night=[0xb8bdfb,0xbd79b1,0xb6d6ff,0xcf9cea,0x9990da].map(c=>new T.Color(c))
  const palette=[ambient.color,ambient.groundColor,sun.color,fill.color,scene.fog.color]
  function update(t,n,lit,playing){
    sky.update(t,n)
    palette.forEach((c,i)=>c.lerpColors(day[i],night[i],n))
    sun.intensity=2.08-1.25*n
    ambient.intensity=1.98-1.09*n
    fill.intensity=.45+.11*n
    river.update(t,n)
    cottage.update(t,n,lit,playing)
    garden.update(t,n)
  }
  return {renderer,scene,camera,land,river,cottage,garden,update}
}
