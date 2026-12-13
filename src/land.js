import * as T from 'three'
import { seeded } from './sky.js'

export function buildLand(scene){
  const rand=seeded(16354), tau=Math.PI*2
  // Painted grass and soft ambient occlusion at the foot of the two walls.
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=1152
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#b6c576'
  ctx.fillRect(0,0,1536,1152)
  for(const [n,r,a] of [[505,108,.18],[6100,20,.24],[115000,3,.45]]){
    ctx.globalAlpha=a
    for(let i=0;i<n;i++){
      ctx.fillStyle=['#8aaf62','#e8dc81','#f4eeac','#a19c52','#98b067','#ccd687'][Math.floor(rand()*6)]
      ctx.beginPath()
      ctx.ellipse(rand()*1536,rand()*1152,r*(.3+rand()),r*(.18+rand()*.63),rand()*tau,0,tau)
      ctx.fill()
    }
  }
  ctx.globalAlpha=1
  for(const [x,z,r] of [[2.22,-1.35,3],[-2.75,-1,2.7]]){
    const px=(x+7.5)*102.4,py=(5.7-z)*101.05
    const sh=ctx.createRadialGradient(px,py,r*98,px,py,r*130)
    sh.addColorStop(0,'#624d35ca'); sh.addColorStop(.33,'#84612c80');sh.addColorStop(1,'#91713700')
    ctx.fillStyle=sh
    ctx.fillRect(0,0,1536,1152)
  }
  const grass=new T.CanvasTexture(canvas)
  grass.colorSpace=T.SRGBColorSpace
  grass.anisotropy=4
  const ground=new T.Mesh(new T.CylinderGeometry(1,.96,.109,112),
    [new T.MeshLambertMaterial({color:0xfed6d1}),new T.MeshLambertMaterial({map:grass}),new T.MeshLambertMaterial({color:0xf6bfce})])
  ground.scale.set(7.5,1,5.7);ground.position.y=-.056;
  const uv=ground.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i))
  ground.receiveShadow=true
  scene.add(ground)
  const path=new T.CatmullRomCurve3([[-3.64,0,4.63],[-2.34,0,3.84],[-1.33,0,2.54],[-1.61,0,1.39]].map(a=>new T.Vector3(...a)))
  const tile=new T.CylinderGeometry(1,.93,1,18,2)
  const stones=new T.InstancedMesh(tile,new T.MeshStandardMaterial({roughness:.69}),70)
  let index=0
  const obj=new T.Object3D()
  function stone(p,r,d,a,h=0.031){
    obj.position.copy(p)
    obj.scale.set(r,.064,d)
    obj.position.y=h-.032
    obj.rotation.y=a
    obj.updateMatrix()
    stones.setMatrixAt(index,obj.matrix)
    stones.setColorAt(index,new T.Color([0xf8ccad,0xffead7,0xffe1ca,0xeeb8a6,0xf9dbc9][Math.floor(rand()*5)]))
    index++
  }
  for(let i=0;i<8;i++){
    const p=path.getPointAt(i/8),w=path.getTangentAt(i/8)
    const yaw=Math.atan2(w.x,w.z)
    if(i%3===1){
      stone(p.clone().addScaledVector(new T.Vector3(w.z,0,-w.x),.3),.32,.22,yaw)
      stone(p.clone().addScaledVector(new T.Vector3(w.z,0,-w.x),-.3),.31,.21,yaw)
    }else stone(p,.57+rand()*.08,.26,yaw+rand()*.04)
    for(const s of [-1,1]){
      const q=p.clone().addScaledVector(new T.Vector3(w.z,0,-w.x),s*(.64+rand()*.1))
      stone(q,.06+rand()*.041,.066+rand()*.11,yaw+.25)
    }
  }
  for(let i=0;i<10;i++)stone(new T.Vector3(-.77+i*.38,0,2.54-.34*Math.sin(3.14*i/9)),.21,.21+rand()*.15,rand()*.38)
  stones.count=index
  stones.castShadow=stones.receiveShadow=true
  scene.add(stones)
  const verts=[],colors=[]
  const tints=[0xd3e17c,0xffefaa,0x799d4a,0x9fc061,0xcfe596].map(k=>new T.Color(k))
  for(let i=0;i<14800;i++){
    const a=tau*rand(), r=.55+.45*rand(), x=Math.sin(a)*7.48*r,z=Math.cos(a)*5.68*r
    if(Math.hypot(x-2.22,z+1.35)<3||Math.hypot(x+2.75,z+1)<2.7||
      (z>1.82&&x>-4.4&&x<4.9&&r<.934)||
      (z>3&&(Math.abs(x+3.65)<1.13||Math.abs(x-2.6)<1.25))) continue
    const t=tints[Math.floor(rand()*5)]
    for(let j=0;j<3;j++){
      const f=a+j*2, dx=Math.cos(f),dz=Math.sin(f),h=(.035+rand()*.096)
      verts.push(x-.01*dx,0,z-.01*dz,x+.01*dx,0,z+.01*dz,x+h*dx*.71,h,z+h*dz*.71)
      colors.push(t.r*.6,t.g*.65,t.b*.5,t.r*.6,t.g*.65,t.b*.5,t.r,t.g,t.b)
    }
  }
  const blades=new T.BufferGeometry()
  blades.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  blades.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const turf=new T.Mesh(blades,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  blades.computeVertexNormals()
  turf.receiveShadow=true
  scene.add(turf)
  return {ground,path}
}
