import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// The rooms are two intersecting cylinders. Their floors share the same chord,
// so the passage between the two remains open all the way up to the ceiling.
export function buildCottage(scene) {
  const { sin,cos,sqrt,PI,acos,atan2 } = Math
  const tau=PI*2, V=THREE.Vector3, M=THREE.Matrix4
  const chalk=0xffeedc, ivory=0xfff8e9, plaster=0xffebde, blush=0xffc8bd, rose=0xe9948b,
    peach=0xecab93, gold=0xf4bb67, darkGold=0xb87238, oak=0xb96854, wine=0x953e49, blue=0x8cacd7
  const asColor = new Map()
  const room=new THREE.Group()
  room.name='云屋'
  scene.add(room)
  const basic=()=>new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.83})
  const gilt=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.26,metalness:.27})
  // Glass keeps its transparency from indoors. From the outside the bright
  // sky catches the edges, while the lamps are reflected in the centre.
  const lights={dusk:{value:0},power:{value:1},tick:{value:0}}
  const glass=new THREE.ShaderMaterial({uniforms:lights,side:THREE.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 pane;
      varying vec3 eye;
      varying vec3 direction;
      void main(){
        pane=uv;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;
        direction=normalMatrix*normal;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 pane;
      varying vec3 eye;
      varying vec3 direction;
      uniform float dusk,power;
      void main(){
        vec3 v=normalize(eye),n=normalize(direction);
        float f=dot(n,v), facing=smoothstep(-.12,.03,f);
        float fresnel=pow(1.-abs(f),3.);
        float center=max(0.,1.-length((pane-vec2(.5,.49))*vec2(1.73,1.47)));
        float diagonal=fract(.87*pane.x-.49*pane.y+.22*v.x-.11*v.y);
        float reflection=.27*exp(-100.*pow(abs(diagonal-.72),2.))
                         +.25*exp(-1650.*pow(abs(diagonal-.6),2.));
        vec3 sky=mix(vec3(.19,.24,.69),vec3(.064,.047,.235),dusk);
        sky+=vec3(.26,.39,.5)*fresnel+vec3(reflection)*(.85-.66*dusk);
        vec3 amber=mix(vec3(.7,.135,.038),vec3(1.46,.93,.36),center);
        vec3 tint=mix(sky,amber,power*(.24+.7*dusk)*facing);
        float alpha=mix(.087,.305+.265*fresnel+.28*dusk*power,facing);
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }`})
  glass.forceSinglePass=true
  const lum=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0xffb44e})
  const shell=basic(), parts=new Map(), dims=new V(), orient=new THREE.Quaternion()
  let frame=new M(), group=room, bend=0
  const dir=new V(0,1,0), tmp=new V(), m3=new THREE.Matrix3()
  function transform(x,y,z,ry=0,rz=0,rx=0){
    return new M().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z)
  }
  function local(x,y,z,a,fn,rz=0,rx=0){
    const save=frame
    frame=frame.clone().multiply(transform(x,y,z,a,rz,rx))
    fn()
    frame=save
  }
  function layer(name){
    const g=new THREE.Group()
    g.name=name
    room.add(g)
    return g
  }
  const entry=layer('奶油木门'), portal=layer('门框'), lamps=layer('琥珀灯盏'), piano=layer('云中三角琴')
  const unitCube=new THREE.BoxGeometry(), oval=new THREE.SphereGeometry(1,12,8), bead=new THREE.SphereGeometry(1,7,5)
  const rods=new Map(), rounds = new Map()
  function barrel(n,ratio=1){
    const key=n+'_'+ratio
    if(!rods.has(key)) rods.set(key,new THREE.CylinderGeometry(ratio,1,1,n))
    return rods.get(key)
  }
  function bendPoint(p){
    if(!bend)return p
    const a=p.x/bend, r=bend+p.z
    p.set(sin(a)*r,p.y,cos(a)*r-bend)
    return p
  }
  function geometry(g,mat,color,m=new M()){
    if(!parts.has(group))parts.set(group,new Map())
    const batches=parts.get(group)
    if(!batches.has(mat))batches.set(mat,{p:[],n:[],c:[],idx:[],uv:[]})
    const b=batches.get(mat), offset=b.p.length/3, pos=g.attributes.position, norm=g.attributes.normal, shade=g.attributes.shade
    if(!asColor.has(color))asColor.set(color,new THREE.Color(color))
    const tint=asColor.get(color)
    const trans=bend?m:frame.clone().multiply(m)
    if(mat===glass){
      g.computeBoundingBox()
      const {max,min}=g.boundingBox
      for(let i=0;i<pos.count;i++)
        b.uv.push((pos.getX(i)-min.x)/(max.x-min.x),(pos.getY(i)-min.y)/(max.y-min.y))
    }
    m3.getNormalMatrix(trans)
    for(let i=0;i<pos.count;i++){
      tmp.fromBufferAttribute(pos,i).applyMatrix4(trans)
      const a=bend?tmp.x/bend:0
      if(bend)bendPoint(tmp).applyMatrix4(frame)
      b.p.push(tmp.x,tmp.y,tmp.z)
      tmp.fromBufferAttribute(norm,i).applyNormalMatrix(m3)
      if(bend)tmp.applyAxisAngle(dir,a).transformDirection(frame)
      b.n.push(tmp.x,tmp.y,tmp.z)
      const occlusion=shade?shade.getX(i):0
      b.c.push(tint.r*(1-.74*occlusion),tint.g*(1-occlusion),tint.b*(1-.94*occlusion))
    }
    if(g.index)for(const n of g.index.array)b.idx.push(n+offset)
    else for(let i=0;i<pos.count;i++)b.idx.push(offset+i)
  }
  const shape=(g,x,y,z,w,h,d,c,mat,ry=0,rz=0,rx=0)=>geometry(g,mat,c,transform(x,y,z,ry,rz,rx).scale(dims.set(w,h,d)))
  function box(x,y,z,w,h,d,c,mat=shell,ry=0,rz=0,rx=0){
    shape(unitCube,x,y,z,w,h,d,c,mat,ry,rz,rx)
  }
  function soft(x,y,z,w,h,d,r,c,ry=0,rz=0,rx=0){
    const key=[w,h,d,r].join()
    if(!rounds.has(key))rounds.set(key,new RoundedBoxGeometry(w,h,d,2,r))
    shape(rounds.get(key),x,y,z,1,1,1,c,shell,ry,rz,rx)
  }
  function ball(x,y,z,w,h,d,c,mat=shell,rz=0){
    shape(Math.max(w,h,d)<.09?bead:oval,x,y,z,w,h,d,c,mat,0,rz)
  }
  function cyl(x,y,z,r,h,c,mat=shell,top=r,n=20){
    shape(barrel(n,top/r),x,y,z,r,h,r,c,mat)
  }
  function stick(a,b,r,c,mat=shell,n=7){
    const d=new V().subVectors(b,a), l=d.length()
    if(l<1e-6)return
    orient.setFromUnitVectors(dir,d.normalize())
    geometry(barrel(n),mat,c,new M().compose(a.clone().lerp(b,.5),orient,dims.set(r,l,r)))
  }
  function tube(list,r,c,mat=shell,n=6,closed=false){
    const pts=list.map(a=>Array.isArray(a)?new V(...a):a)
    const ptsPerTurn=pts.length<7?Math.max(8,pts.length*3):pts.length
    geometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,closed),ptsPerTurn,r,n,closed),mat,c)
  }
  const arc=(n,fn,a=0,b=1)=>Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n,i))
  // Smooth strips allow the wall, reveal, and carved trim to follow the same arch.
  function strip(points,c,mat=shell,ao){
    const g=new THREE.BufferGeometry(), pos=[], ids=[]
    for(let i=0;i<points.length;i++){
      pos.push(...points[i][0], ...points[i][1])
      const k=i*2
      if(i)ids.push(k-2,k,k-1,k,k+1,k-1)
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    if(ao)g.setAttribute('shade',new THREE.Float32BufferAttribute(points.flatMap(pair=>pair.map(p=>ao(p[1]))),1))
    g.setIndex(ids)
    g.computeVertexNormals()
    geometry(g,mat,c)
  }
  function extrude(path,z,depth,c,mat=shell,edge=.008){
    const geo=new THREE.ExtrudeGeometry(path,{depth,steps:1,curveSegments:16,bevelSegments:2,
      bevelEnabled:edge>0,bevelSize:edge,bevelThickness:edge})
    geometry(geo,mat,c,new M().makeTranslation(0,0,z))
  }
  function archPath(w,bottom,shoulder){
    const p=new THREE.Shape()
    p.moveTo(-w,bottom)
    p.lineTo(w,bottom)
    p.lineTo(w,shoulder)
    p.absarc(0,shoulder,w,0,PI,false)
    p.closePath()
    return p
  }
  const glowPoints=[], glowStyle=[]
  function glow(x,y,z,size=.96,weight=.88,pulse=0){
    glowPoints.push(...bendPoint(new V(x,y,z)).applyMatrix4(frame).toArray())
    glowStyle.push(size,weight,pulse)
  }
  function atAngle(a,r,fn){local(r*sin(a),0,r*cos(a),a,fn)}
  function carvedArch(w,b,s,cross,d0,d1,c,mat=shell){
    const path=q=>[[-q,b],...arc(18,a=>[q*sin(a),s+q*cos(a)],-PI/2,PI/2),[q,b]]
    const a=path(w),o=path(w+cross)
    for(const d of [d0,d1])strip(a.map((v,i)=>[[...v,d],[...o[i],d]]),c,mat)
    for(const p of [a,o])strip(p.map(v=>[[...v,d0],[...v,d1]]),c,mat)
  }
  function archTrim(w,b,s){
    carvedArch(w-.014,b,s,.143,-.01,.033,peach)
    carvedArch(w-.008,b,s,.112,.03,.055,chalk)
    carvedArch(w+.085,b,s,.021,.054,.067,gold,gilt)
    carvedArch(w-.035,b,s,.066,-.183,.074,blush)
    carvedArch(w-.049,b,s,.038,-.19,.035,ivory)
    carvedArch(w+.016,b,s,.048,-.183,-.142,chalk)
  }
  function window(w,b,s){
    archTrim(w,b,s)
    const ledge=(from,to,y,depth,c)=>{
      const p=arc(10,x=>[[x,y,from],[x,y,to]],-w-.135,w+.135)
      strip(p,c)
      strip(p.map(([a])=>[a,[a[0],y-depth,a[2]]]),c)
      strip(p.map(([a,q])=>[q,[a[0],y-depth,q[2]]]),c)
      strip(p.map(([a,q])=>[[a[0],y-depth,from],[q[0],y-depth,to]]),c)
      for(const i of [0,p.length-1]){
        const x=p[i][0][0]
        strip([[[x,y,from],[x,y,to]],[[x,y-depth,from],[x,y-depth,to]]],c)
      }
    }
    ledge(-.245,.196,b,.074,ivory)
    ledge(-.208,.145,b-.073,.047,blush)
    ledge(-.186,.165,b-.087,.018,gold)
    const former=group
    group=lamps
    // A small pendant in the window recess, fully visible from the garden.
    if(w>.52){
      const height=s+w-.325
      const x=w>.68?-.22*w:.18*w
      cyl(x,height+.276,-.529,.009,.536,gold,gilt,.009,7)
      cyl(x,height+.09,-.529,.112,.108,gold,gilt,.024,10)
      ball(x,height,-.529,.078,.096,.078,0xffe8ab,lum)
      glow(x,height,-.518,1.22,1.62)
      glow(x,height,-.092,1.96,.26)
    }
    glow(0,(b+s+w)*.5,.023,w*3.35,.19)
    group=former
    for(const x of [-w-.044,w+.044]){
      box(x,s,.043,.151,.056,.091,chalk)
      box(x,s+.036,.055,.14,.016,.062,gold,gilt)
    }
    const pane=(x)=>s+sqrt(Math.max(w*w-x*x,0))
    strip(arc(22,a=>{
      const x=w*sin(a)
      return [[x,b,-.08],[x,pane(x),-.08]]
    },-PI/2,PI/2),0x89a2ee,glass)
    const railY=Math.min(s+.09,b+(s+w-b)*.59)
    strip(arc(12,x=>[[x,railY-.022,-.03],[x,railY+.022,-.03]],-w,w),ivory)
    strip(arc(12,x=>[[x,railY-.022,-.118],[x,railY+.022,-.118]],-w,w),ivory)
    for(const x of w>.68?[-.5*w,0,.5*w]:[0]){
      const top=pane(x)
      box(x,(b+top)/2,-.07,.039,top-b,.094,ivory)
      box(x,railY,-.014,.058,.058,.02,0xffca7f,gilt,0,PI/4)
    }
    if(w<.68)for(const dir of [-1,1]){
      const x=w*.65*dir
      stick(new V(0,railY,-.065),new V(x,pane(x),-.065),.014,chalk)
    }
    // Gathered curtains with fluted fabric and brass ties, visible from either side.
    if(w>.55)for(const d of [-1,1]){
      const tie=b+(s-b)*.45
      for(let i=0;i<12;i++){
        const edge=(k,t)=>{
          const q=k/12, spread=.206+.15*t*t+.446*Math.pow(Math.max(t,0),3)
          const x=d*w*(1-q*spread), z=-.245+.057*cos(q*PI*6)*(.58+.42*Math.abs(t))
          const y=t<0?tie+(tie-b-.018-.024*cos(q*PI*4))*t:tie+t*(pane(x)-tie+.11)
          return [x,y,z]
        }
        strip(arc(11,t=>[edge(i,t),edge(i+1,t)],-1,1),[0xffdfd3,0xfaa9ac,0xdb858f,0xffb6a8][i%4])
        if(i===11)tube(arc(16,t=>edge(12,t),-1,1),.014,gold,gilt)
      }
      box(.889*w*d,tie,-.245,.258*w,.077,.118,gold,gilt)
      ball(.778*w*d,tie-.089,-.272,.026,.068,.026,gold,gilt)
    }
  }
  const L={x:-2.75,z:-1,r:2.7,top:3.12}, R={x:2.22,z:-1.35,r:3,top:5.95}
  const gap=Math.hypot(R.x-L.x,R.z-L.z)
  function join(a,b){
    const phi=atan2(b.x-a.x,b.z-a.z)
    const half=acos((gap*gap+a.r*a.r-b.r*b.r)/(2*gap*a.r))
    return [phi-half,phi+half]
  }
  const lDoor=.44, doorW=.70, doorAngle=Math.asin(doorW/L.r), doorZ=L.r*cos(doorAngle)
  const floor=.24
  function tower(t,other,upper,openings){
    const {r}=t, base=upper?3.05:-.055, height=upper?t.top:(t===L?t.top:3.05)
    const [start,end]=upper?[PI,PI]:join(t,other)
    local(t.x,0,t.z,0,()=>{
      // Modulate the plaster near the cornice and base to retain soft contact
      // shadows under the roof, even when the main sunlight is dimmed.
      function outside(points){
        const ao=y=>.41*Math.exp(-Math.max(0,height-y-.13)*2.9)
          +.31*Math.exp(-Math.max(0,y-base-.19)*5.8)
        const slice=t=>points.map(([p,q])=>[p[0],p[1]+(q[1]-p[1])*t,p[2]])
        let previous=slice(0)
        for(const t of [.1,.21,.39,.58,.74,.86,.94,1]){
          const next=slice(t)
          strip(previous.map((v,i)=>[v,next[i]]),plaster,shell,ao)
          previous=next
        }
      }
      function span(a,b,y0,y1){
        if(a>=b)return
        const path=(d,y,q)=>[(r+d)*sin(q),y,(r+d)*cos(q)]
        const n=Math.max(1,Math.ceil((b-a)*r/.154))
        outside(arc(n,q=>[path(0,y0,q),path(0,y1,q)],a,b))
        strip(arc(n,q=>[path(-.16,y0,q),path(-.16,y1,q)],a,b),0xffe4d4)
      }
      function trim(rad,depth,lo,hi,c,mat=shell){
        const coord=(s,y,q)=>[s*sin(q),y,s*cos(q)]
        for(const [dr,dy] of [[0,hi],[0,lo],[1,0]]){
          strip(arc(104,a=>dr?[coord(rad,lo,a),coord(rad,hi,a)]:[coord(rad,dy,a),coord(rad-depth,dy,a)],end,start+tau),c,mat)
        }
      }
      let prev=end
      const entries=openings.map(([theta,w,b,s,door])=>({theta:theta<end?theta+tau:theta,w,b,s,door})).sort((a,b)=>a.theta-b.theta)
      for(const {theta,w,b,s,door} of entries){
        const half=door?doorAngle:w/r
        span(prev,theta-half,base,height)
        span(theta-half,theta+half,base,b)
        atAngle(theta,r,()=>{
          bend=r
          const halfW=half*r
          const arch=arc(24,a=>[halfW*sin(a),s+w*cos(a)],-PI/2,PI/2)
          outside(arch.map(([x,y])=>[[x,y,0],[x,height,0]]))
          strip(arch.map(([x,y])=>[[x,y,-.16],[x,height,-.16]]),0xffe4d4)
          strip(arch.map(([x,y])=>[[x,y,0],[x,y,-.16]]),chalk)
          if(door){
            group=portal
            archTrim(halfW,b,s)
            group=room
          }else window(w,b,s)
          bend=0
        })
        prev=theta+half
      }
      span(prev,start+tau,base,height)
      if(!upper){
        trim(r+.04,.28,.009,.209,blush)
        trim(r+.067,.095,.184,.229,ivory)
        trim(r+.053,.083,.05,.074,peach)
      }
      trim(r+.051,.24,height-.24,height-.174,blush)
      trim(r+.109,.35,height-.174,height-.086,chalk)
      trim(r+.122,.3,height-.1,height-.083,0xffcf9c,gilt)
      trim(r+.179,.41,height-.082,height,blush)
      if(t===R&&!upper){
        // The shared edge of the two floors stays free of intersecting surfaces.
        cyl(0,3.006,0,r-.06,.088,0xffe4d7,shell,r-.06,84)
      } else cyl(0,height-.029,0,r+.01,.058,0xffdece,shell,r+.01,84)
      if(!upper){
        const points=arc(100,a=>[r*sin(a),floor,r*cos(a)],end,start+tau)
        points.push(points[0])
        strip(points.map(v=>[v,[0,floor,0]]),0xf2b899)
        const planks=arc(25,k=>k,-r+.16,r-.16)
        const dx=other.x-t.x,dz=other.z-t.z
        for(const z of planks){
          const mx=sqrt(r*r-z*z)-.09
          const joint=((gap*gap+r*r-other.r*other.r)/2-z*dz)/dx
          const x0=t===L?-mx:Math.max(-mx,joint),x1=t===L?Math.min(mx,joint):mx
          if(x1>x0)box((x0+x1)/2,floor+.001,z,x1-x0,.002,.005,0xd38a70)
        }
      }
    })
  }
  tower(L,R,false,[[-2.48,.63,.76,1.87],[-1.44,.43,.76,1.97],[-.49,.86,.76,1.73],
    [lDoor,doorW,floor,1.84,true],[2.61,.59,.76,1.88]])
  const rightWindows=[[-.78,.4,.76,1.91],[.02,.775,.76,1.801],[.78,.4,.76,1.91],
    [1.65,.72,.76,1.81],[2.62,.59,.76,1.86],[-2.54,.56,.76,1.89]]
  tower(R,L,false,rightWindows)
  tower(R,L,true,[...rightWindows.map(([a,w])=>[a,w>.75?.875:w,w>.75?3.085:3.53,w>.75?4.582:4.77]),[-1.65,.56,3.53,4.77]])

  // Balcony and marble threshold. Every rail is radial to the tower.
  function arcStep(a,b,r0,r1,y,h,color,mat=shell){
    const n=Math.ceil((b-a)*r1*9)
    const edge=(r,t,u)=>[r*sin(u),t,r*cos(u)]
    for(const r of [r0,r1])strip(arc(n,u=>[edge(r,y,u),edge(r,y-h,u)],a,b),color,mat)
    for(const t of [y,y-h])strip(arc(n,u=>[edge(r0,t,u),edge(r1,t,u)],a,b),color,mat)
    for(const u of [a,b])strip([[edge(r0,y,u),edge(r1,y,u)],[edge(r0,y-h,u),edge(r1,y-h,u)]],color,mat)
  }
  local(R.x,0,R.z,0,()=>{
    const a=-.82, b=1.12
    arcStep(a,b,2.982,3.96,3.012,.223,blush)
    arcStep(a,b,2.99,3.99,3.05,.062,ivory)
    arcStep(a,b,3.925,3.973,2.85,.025,0xffce8c,gilt)
    arcStep(a,b,3.81,3.88,2.798,.056,chalk)
    const rail=3.92
    for(let i=0;i<=32;i++){
      const q=a+(b-a)*i/32
      atAngle(q,rail,()=>{
        const huge=i%8===0
        const r=huge?.049:.023
        cyl(0,3.435,0,r,.752,ivory,shell,r,12)
        cyl(0,3.105,0,r*1.69,.105,blush,shell,r*1.36,12)
        cyl(0,3.737,0,r*1.2,.075,chalk,shell,r*1.63,12)
        ball(0,3.54,0,r*1.29,r*1.55,r*1.29,gold,gilt)
        if(huge){
          ball(0,3.881,0,.063,.086,.063,gold,gilt)
          tube([[0,2.762,-.113],[0,2.72,-.21],[0,2.535,-.652],[0,2.29,-.88]],.05,blush)
          tube([[0,2.707,-.443],[0,2.723,-.562],[0,2.61,-.652],[0,2.462,-.642]],.018,gold,gilt)
        }
      })
    }
    const p=q=>[rail*sin(q),3.82,rail*cos(q)]
    tube(arc(68,p,a,b),.046,ivory,shell,10)
    for(const angle of [a,b]){
      atAngle(angle,rail,()=>{
        stick(new V(0,3.82,0),new V(0,3.82,-.923),.043,ivory)
        for(let j=1;j<4;j++)cyl(0,3.42,-j*.23,.026,.75,ivory)
      })
    }
  })
  local(L.x,0,L.z,lDoor,()=>{
    arcStep(-.33,.33,2.608,2.85,.24,.245,blush)
    arcStep(-.339,.339,2.719,2.884,.244,.037,ivory)
    arcStep(-.336,.336,2.82,3.079,.165,.167,blush)
    arcStep(-.339,.339,2.853,3.1,.173,.035,ivory)
    arcStep(-.339,.339,3.05,3.282,.089,.095,blush)
    arcStep(-.341,.341,3.079,3.312,.092,.033,ivory)
    box(0,.219,doorZ,1.395,.042,.39,0xffdcca)
    entry.position.copy(new V(-.7,0,doorZ).applyMatrix4(frame))
  })
  entry.rotation.y=lDoor
  group=entry
  local(.70,0,0,0,()=>{
    const p=archPath(.682,.25,1.84)
    for(const d of [-1,1]){
      const aperture=new THREE.Path()
      aperture.moveTo(.039*d,1.231)
      aperture.lineTo(.039*d,2.271)
      aperture.quadraticCurveTo(.472*d,2.243,.486*d,1.8)
      aperture.lineTo(.486*d,1.231)
      aperture.closePath()
      p.holes.push(aperture)
    }
    extrude(p,-.055,.112,0xf7b2aa,shell,.009)
    for(const side of [-1,1]){
      const front=.056*side
      carvedArch(.536,.26,1.81,.03,front,.073*side,blush)
      carvedArch(.603,.26,1.82,.01,front,.061*side,gold,gilt)
      for(const d of [-1,1]){
        const x=.262*d
        box(x,.688,front,.453,.717,.041,blush)
        box(x,.688,.073*side,.401,.653,.04,0xe99696)
        box(x,.688,.092*side,.366,.61,.043,0xffbeb0)
        box(x,1.222,front,.478,.054,.05,chalk)
        box(x,1.825,front,.471,.051,.05,0xffdfc0)
        stick(new V(0,1.825,front),new V(.34*d,2.116,front),.024,0xffe3c2)
      }
      ball(0,1.822,.08*side,.047,.047,.022,gold,gilt)
      box(0,1.115,front,.158,.065,.03,gold,gilt)
      box(.518,.987,front,.058,.204,.033,darkGold,gilt)
      ball(.518,1.023,.125*side,.069,.07,.072,gold,gilt)
      ball(.518,.924,.077*side,.012,.022,.011,0x663541)
    }
    for(const y of [.48,1.22,1.8])cyl(-.673,y,-.045,.024,.127,gold,gilt)
    geometry(new THREE.ShapeGeometry(archPath(.505,1.222,1.8)),glass,0x8fbaee)
  })
  group=lamps
  function lantern(){
    box(0,1.779,.013,.13,.348,.089,darkGold,gilt,0,.08)
    tube([[0,1.824,.04],[0,2.032,.2],[0,2.093,.378],[0,1.99,.38]],.021,darkGold,gilt)
    cyl(0,2.024,.38,.027,.099,gold,gilt)
    cyl(0,1.971,.38,.192,.143,darkGold,gilt,.036,8)
    cyl(0,1.911,.38,.21,.051,gold,gilt,.193,8)
    cyl(0,1.74,.38,.121,.325,0xffdf89,lum,.16,8)
    cyl(0,1.595,.38,.098,.084,gold,gilt,.149,8)
    ball(0,1.537,.38,.046,.073,.046,darkGold,gilt)
    for(let i=0;i<8;i++){
      const a=tau*i/8
      stick(new V(.125*sin(a),1.61,.38+.125*cos(a)),new V(.166*sin(a),1.911,.38+.166*cos(a)),.011,darkGold,gilt)
    }
    glow(0,1.753,.492,2.01,1.8)
    glow(0,1.74,.085,2.17,.62)
  }
  local(L.x,0,L.z,0,()=>{
    for(const a of [.024,.86,-2.018])atAngle(a,L.r,lantern)
  })
  local(R.x,0,R.z,0,()=>{
    for(const a of [1.212,2.133,-3.085])atAngle(a,R.r,lantern)
  })
  function garland(a,b,r,y,count,drop){
    const point=t=>[r*sin(a+t*(b-a)),y-drop*sin(t*PI),r*cos(a+t*(b-a))]
    tube(arc(25,point),.007,gold,gilt,5)
    for(let i=0;i<=count;i++){
      const [x,h,z]=point(i/count)
      const extra=.041+.074*(.5+.5*sin(i*8.81+a))
      cyl(x,h-extra*.5,z,.007,extra,gold,gilt,.007,5)
      ball(x,h-extra,z,.024,.032,.024,0xffeca2,lum)
      glow(x,h-extra,z,.48,1.1,1+i)
    }
  }
  function tassel(angle,r,y){
    atAngle(angle,r,()=>{
      for(let i=-1;i<=1;i++){
        const dx=i*.098,h=.54-.196*Math.abs(i)+.059*cos(i*5+angle*16)
        cyl(dx,y-h/2,0,.006,h,gold,gilt,.006,5)
        for(let j=1;j<=3;j++){
          const yy=y-h*j/3
          ball(dx,yy,0,.019,j===3?.051:.021,.019,0xffdf93,lum)
          glow(dx,yy,0,.36,.8,j+i+2)
        }
      }
    })
  }
  local(L.x,0,L.z,0,()=>{
    for(const a of [-2.97,-1.953,-.981,-.068,.862,2.209])tassel(a,L.r+.114,2.968)
  })
  local(R.x,0,R.z,0,()=>{
    for(const a of [-2.98,-2.105,-1.224,-.452,.465,1.229,2.162]){
      tassel(a,R.r+.122,5.815)
      if(a>1||a<-2)tassel(a,R.r+.12,2.962)
    }
    for(let i=0;i<4;i++)garland(-.82+i*.485,-.82+(i+1)*.485,3.938,2.83,7,.129)
    for(let i=0;i<5;i++){
      const a=-.82+i*.485
      glow(sin(a)*3.92,3.88,cos(a)*3.92,.462,.61,1+i)
    }
  })
  function chandelier(x,y,z,r){
    local(x,y,z,0,()=>{
      cyl(0,-.033,0,.108,.091,gold,gilt,.155)
      cyl(0,-.25,0,.015,.377,gold,gilt)
      ball(0,-.454,0,.094,.113,.094,gold,gilt)
      ball(0,-.614,0,.082,.147,.082,0xffdd96,lum)
      for(let j=0;j<7;j++)local(0,0,0,j*tau/7,()=>{
        tube([[0,-.49,0],[0,-.537,r*.325],[0,-.583,r*.79],[0,-.446,r]],.016,gold,gilt)
        cyl(0,-.452,r,.034,.065,gold,gilt,.072)
        ball(0,-.35,r,.048,.086,.048,0xffe198,lum)
        ball(0,-.63,r*.8,.023,.046,.023,ivory)
        if(j%2===0)glow(0,-.379,r,.86,.99)
      })
      glow(0,-.529,0)
    })
  }
  chandelier(L.x,3.026,L.z,.373)
  chandelier(R.x,2.95,-1,.52)
  chandelier(R.x,5.68,.33,.51)
  cyl(R.x,5.79,.33,.019,.25,gold,gilt)
  group=room
  function chimney(x,y,z,h,r){
    local(x,y,z,0,()=>{
      cyl(0,-h/2,0,r,h-.041,blush,shell,r,32)
      for(let i=0;i<14;i++)atAngle(tau*i/14,r,()=>cyl(0,-h/2,0,.018,h-.13,chalk))
      for(const k of [0,.54]){
        cyl(0,-.105-k,0,r+.088,.171,chalk,shell,r+.074,36)
        cyl(0,-.21-k,0,r+.052,.049,gold,gilt,r+.065,36)
      }
      cyl(0,-.03,0,r*.88,.038,0x744a57,shell,r*.9,32)
    })
  }
  chimney(3.83,8.77,-1.76,2.85,.237)
  chimney(-4.57,5.06,-1.18,2.013,.191)

  // Drawing room. The clear path goes behind the swinging door into the music room.
  function rug(x,y,z,r,c){
    local(x,y,z,0,()=>{
      cyl(0,.009,0,r,.014,c,shell,r,64)
      for(const f of [.95,.85,.48])cyl(0,.016+(1-f)*.014,0,r*f,.006,f===.85?c:chalk,shell,r*f,64)
      for(let j=0;j<28;j++)atAngle(tau*j/28,r*.72,()=>{
        ball(0,.022,0,r*.039,.005,r*.065,chalk)
        box(0,.015,r*.263,.045,.01,.13,ivory)
      })
    })
  }
  function sofa(){
    soft(0,.242,0,1.84,.302,.683,.094,rose)
    soft(0,.558,-.269,1.932,.78,.218,.099,0xffb0ad)
    for(let i=-1;i<=1;i++){
      soft(i*.525,.435,.038,.54,.201,.561,.079,0xffd1bd)
      soft(i*.526,.703,-.135,.555,.5,.252,.082,0xffbfb5,0,0,-.12)
      ball(i*.525,.7,.005,.026,.024,.016,rose)
    }
    for(const d of [-1,1]){
      soft(.895*d,.489,0,.195,.501,.74,.088,0xffbeba)
      soft(.588*d,.718,.165,.398,.381,.161,.08,d<0?blue:0xffd68b,-d*.41,-d*.176,-.31)
      for(const f of [-.257,.256])cyl(d*.85,.081,f,.055,.16,gold,gilt,.084)
    }
  }
  function table(r){
    cyl(0,.485,0,r,.069,chalk,shell,r,40)
    cyl(0,.447,0,r-.026,.025,gold,gilt,r-.026,40)
    cyl(0,.234,0,.081,.4,peach,shell,.041)
    cyl(0,.09,0,r*.5,.116,peach,shell,.074)
    cyl(0,.028,0,r*.5,.035,gold,gilt)
    ball(0,.594,-.104,.112,.105,.121,ivory)
    cyl(0,.699,-.105,.077,.023,gold,gilt,.061)
    ball(0,.726,-.105,.019,.022,.019,rose)
    tube([[.068,.553,-.111],[.145,.582,-.111],[.184,.651,-.102]],.023,ivory)
    tube([[-.069,.541,-.104],[-.166,.594,-.104],[-.137,.658,-.105],[-.069,.65,-.105]],.012,gold,gilt)
    for(const d of [-1,1]){
      cyl(.15*d,.531,.13,.091,.014,ivory)
      cyl(.15*d,.568,.13,.036,.062,blush,shell,.064)
      cyl(.15*d,.6,.13,.065,.009,gold,gilt)
      cyl(.15*d,.606,.13,.056,.005,0xa15747)
      tube([[.15*d,.552,.17],[.15*d,.576,.218],[.15*d,.59,.192]],.008,gold,gilt)
    }
  }
  function bookshelf(){
    for(const d of [-1,1])box(.506*d,.785,0,.061,1.564,.299,peach)
    box(0,.771,-.135,.986,1.531,.036,oak)
    const bookColors=[0x9ab7c9,blush,0xe19b85,0xdf9357,0xd06a6d,0x98bba2,0x9490b7,chalk]
    for(let i=0;i<=4;i++){
      const y=.073+i*.354
      box(0,y,0,1.1,.062,.327,chalk)
      if(i===4)break
      for(let j=0;j<12;j++){
        const x=-.412+.074*j
        const h=.174+.081*(.5+.5*cos(j*15+i*2))
        box(x,y+.029+h/2,.021,.069,h,.182,bookColors[(i*7+j*3)%bookColors.length])
        box(x,y+.08,.114,.057,.014,.008,gold,gilt)
      }
    }
    box(0,1.561,0,1.115,.041,.358,peach)
    for(const d of [-1,1])ball(.495*d,1.603,0,.058,.058,.058,gold,gilt)
  }
  function floorLamp(){
    cyl(0,.026,0,.178,.041,gold,gilt,.154)
    cyl(0,.688,0,.021,1.322,gold,gilt)
    cyl(0,1.312,0,.272,.341,0xffd7b4,lum,.15,18)
    cyl(0,1.154,0,.284,.033,gold,gilt,.267)
    ball(0,1.493,0,.057,.061,.057,gold,gilt)
    glow(0,1.141,0)
  }
  rug(-2.746,.24,-1.24,1.578,0xca8792)
  local(-2.71,.24,-2.831,.065,sofa)
  local(-3.001,.271,-1.753,.05,()=>table(.432))
  local(-4.552,.24,-2.169,1.001,bookshelf)
  local(3.991,.24,-2.884,-.846,bookshelf)
  rug(2.21,3.05,-1.443,1.886,0xa996bc)
  local(2.173,3.05,-3.558,0,sofa)
  local(2.211,3.078,-2.499,0,()=>table(.449))
  local(3.948,3.05,-3.178,-.739,bookshelf)
  group=lamps
  local(-4.603,.24,.111,1.91,floorLamp)
  local(-1.307,.24,-2.57,-.5,floorLamp)
  local(3.997,.24,.35,-2,floorLamp)
  local(.578,.24,-3.145,.53,floorLamp)
  local(.312,3.05,-2.57,.334,floorLamp)
  local(4.244,3.05,-.416,-2.1,floorLamp)
  group=room

  // The two end pillars finish the inside edge of the joined cylinders.
  for(const [x,z] of [[-.339,.094],[-.533,-2.409]]){
    cyl(x,1.6,z,.162,2.75,chalk,shell,.162,26)
    for(const y of [.32,2.843]){
      cyl(x,y,z,.21,.154,blush,shell,.21,26)
      cyl(x,y+.08,z,.221,.032,gold,gilt,.221,26)
      cyl(x,y-.08,z,.221,.025,ivory,shell,.221,26)
    }
    for(let i=0;i<12;i++){
      const a=i*PI/6
      cyl(x+.163*cos(a),1.6,z+.163*sin(a),.008,2.39,blush,shell,.008,5)
    }
  }
  // Brass clock above the sofa, driven by the user's local time.
  const clockPosition=new V(-2.71,1.997,-3.414)
  local(clockPosition.x,clockPosition.y,clockPosition.z,0,()=>{
    for(const [z,r,c] of [[-.046,.418,gold],[-.01,.387,rose],[.002,.367,ivory]]){
      shape(barrel(52),0,0,z,r,.052,r,c,c===gold?gilt:shell,0,0,PI*.5)
    }
    for(let i=0;i<60;i++){
      const a=tau*i/60,major=i%5===0
      box(.319*sin(a),.319*cos(a),.033,major?.017:.007,major?.051:.018,.008,major?darkGold:peach,gilt,0,-a)
    }
    ball(0,0,.079,.032,.032,.02,darkGold,gilt)
    for(let i=0;i<3;i++){
      const d=i-1
      ball(.17*d,.47-.067*Math.abs(d),-.08,.053,.082,.021,gold,gilt,-d*.54)
    }
  })
  const hands=[.184,.276,.30].map((length,i)=>{
    const g=new THREE.BoxGeometry(i===2?.006:.023,length,.011)
    g.translate(0,length*.4,.046+.009*i)
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:i===2?0xdb6c71:0x674460}))
    mesh.position.copy(clockPosition);room.add(mesh)
    return mesh
  })
  function tick(){
    const date=new Date()
    const minutes=date.getMinutes()+date.getSeconds()/60
    hands[0].rotation.z=-(date.getHours()+minutes/60)*PI/6
    hands[1].rotation.z=-minutes*PI/30
    hands[2].rotation.z=-date.getSeconds()*PI/30
  }

  // Soft pools of shade under furniture anchor the room in both light settings.
  const patches=[
    [-2.71,-2.85,1.35,.59,.46],[-3,-1.75,.56,.46,.49],
    [-4.552,-2.169,.57,.56,.29],[3.991,-2.884,.57,.56,.3],
    [-4.603,.111,.39,.32,.43],[-1.307,-2.57,.36,.29,.4],
    [3.997,.35,.36,.31,.41],[.578,-3.145,.39,.32,.44],
    [2.22,-2.085,1.23,1.35,.37],[2.22,-.91,.49,.35,.38],
    [1.57,-1.46,.26,.22,.53],[2.86,-1.46,.26,.22,.53],
    [1.794,-2.88,.26,.23,.5]
  ]
  const shPos=[],shColor=[],shFaces=[]
  for(const [x,z,w,h,a] of patches){
    for(const r of [0,.44,.77,1]){
      for(let j=0;j<26;j++){
        const th=tau*j/26
        shPos.push(x+r*w*cos(th),.277,z+r*h*sin(th))
        shColor.push(.097,.016,.02,a*(1-r*r)**2)
        if(r){
          const i=shPos.length/3-1,n=j===25?i-25:i+1
          shFaces.push(i,n,n-26,n-26,i-26,i)
        }
      }
    }
  }
  const sh=new THREE.BufferGeometry()
  sh.setAttribute('position',new THREE.Float32BufferAttribute(shPos,3))
  sh.setAttribute('color',new THREE.Float32BufferAttribute(shColor,4))
  sh.setIndex(shFaces)
  const softness=new THREE.Mesh(sh,new THREE.MeshBasicMaterial({
    vertexColors:true,side:THREE.DoubleSide,depthWrite:false,transparent:true
  }))
  softness.material.forceSinglePass=true
  room.add(softness)

  // Grand piano. The lid, bent rim and soundboard share a single Bézier outline.
  rug(2.079,.24,-1.755,1.76,0x9b7698)
  group=piano
  const px=2.22, py=.275, pz=-1.506
  const keyColors=[], keyX=[]
  local(px,py,pz,0,()=>{
    const outline=new THREE.Shape()
    outline.moveTo(-.774,0)
    outline.lineTo(.774,0)
    outline.lineTo(.774,-.528)
    outline.bezierCurveTo(.774,-.942,.179,-.934,.173,-1.385)
    outline.bezierCurveTo(.167,-1.915,-.774,-1.844,-.774,-1.485)
    outline.closePath()
    const trace=outline.getPoints(14)
    for(const v of [[-.643,.041],[.643,.041],[-.426,-1.373]]){
      const [x,z]=v
      cyl(x,.302,z,.052,.592,ivory,shell,.072)
      for(const y of [.04,.478,.559])cyl(x,y,z,.073,.04,gold,gilt,.076)
      ball(x,.042,z,.06,.042,.06,oak)
    }
    local(0,.829,0,0,()=>extrude(outline,0,.262,ivory),0,PI/2)
    tube(trace.map(q=>[q.x,.798,q.y]),.015,gold,gilt)
    tube(trace.map(q=>[q.x,.58,q.y]),.018,peach)
    local(-.77,.849,-.117,0,()=>{
      local(.77,0,0,0,()=>extrude(outline,0,.047,0xffe6c4),0,PI/2)
      stick(new V(0,-.038,0),new V(1.545,-.038,0),.014,gold,gilt)
      tube(trace.slice(1,-1).map(q=>[q.x+.77,-.038,q.y]),.013,gold,gilt)
    },.368)
    stick(new V(.69,.814,-.523),new V(.598,1.344,-.519),.014,darkGold,gilt)
    for(let i=0;i<38;i++){
      const x=-.67+1.35*i/38
      const h=.565+1.093/(1+Math.exp((x-.191)*9))
      box(x,.843,-.104-h/2,.006,.004,h,i%3?gold:darkGold,gilt)
    }
    box(0,.581,.1,1.554,.059,.245,ivory)
    for(const d of [-1,1])soft(.728*d,.677,.096,.086,.181,.23,.021,chalk)
    box(0,.711,.012,1.412,.097,.051,blush)
    box(0,.739,.044,1.368,.008,.01,gold,gilt)
    const scale=[0,2,3,5,6] // dark keys after A, C, D, F, G
    for(let i=0;i<52;i++){
      const x=(i-25.5)*.026
      keyX.push(x)
      keyColors.push(false)
      if(i<51&&scale.includes(i%7)){
        keyX.push(x+.013)
        keyColors.push(true)
      }
    }
    box(0,.825,.048,.506,.156,.032,peach)
    local(0,1.035,.065,0,()=>{
      box(0,0,0,.631,.341,.024,chalk)
      box(0,-.156,.014,.66,.034,.074,gold,gilt)
      for(const d of [-1,1]){
        const cx=d*.141
        box(cx,0,.014,.268,.303,.011,0xfff7e2,shell,0,d*-.016)
        for(let i=0;i<3;i++){
          const y=.096-i*.097
          for(let j=0;j<5;j++)box(cx,y-.009*j,.021,.222,.0018,.002,oak)
          for(let j=0;j<8;j++){
            const x=cx-.092+j*.026, yy=y-.016+.021*sin(3*i+j*2+d)
            ball(x,yy,.023,.007,.004,.003,wine)
            box(x+.006,yy+.013,.023,.0017,.026,.002,wine)
          }
        }
      }
    },0,-.244)
    for(const x of [-.061,.061])box(x,.345,.028,.023,.442,.026,peach)
    box(0,.115,.028,.194,.04,.075,peach)
    for(const x of [-.058,0,.058])box(x,.091,.079,.021,.021,.096,gold,gilt)
    for(const d of [-1,1])for(const k of [-1,1]){
      cyl(d*.215,.161,.593+k*.136,.023,.315,gold,gilt,.041,10)
    }
    soft(0,.352,.593,.596,.103,.378,.043,rose)
    for(const x of [-.148,0,.148])ball(x,.402,.593,.014,.008,.014,peach)
  })
  group=room

  const keys=new THREE.InstancedMesh(unitCube,new THREE.MeshStandardMaterial({roughness:.35}),keyX.length)
  keys.position.set(px,py,pz)
  keys.name='八十八键'
  piano.add(keys)
  const keyMatrix=new M(), zero=new THREE.Quaternion()
  const activeKeys=new Map()
  const keyTint=new THREE.Color(),accent=new THREE.Color(0xff806f)
  function press(t,intensity){
    const beat=t*3.2, playing=30+((Math.floor(beat)*5)%34)
    const amount=intensity*Math.sin(PI*(beat-Math.floor(beat)))
    for(let i=0;i<keyX.length;i++){
      const black=keyColors[i]
      const delta=i-playing
      const remaining=activeKeys.get(i)||0
      const hit=Math.min(1,Math.max(0,(remaining-t)*5))
      if(remaining>0){
        keys.setColorAt(i,keyTint.set(black?0x582b45:ivory).lerp(accent,hit))
        keys.instanceColor.needsUpdate=true
        if(!hit)activeKeys.delete(i)
      }
      const offset=.021*Math.max(hit,(delta===0||delta===-12||delta===7)?amount:0)
      tmp.set(keyX[i],(black?.654:.629)-offset,black?.082:.125)
      dims.set(black?.014:.0244,black?.042:.039,black?.116:.204)
      keys.setMatrixAt(i,keyMatrix.compose(tmp,zero,dims))
    }
    keys.instanceMatrix.needsUpdate=true
  }
  for(let i=0;i<keyX.length;i++)keys.setColorAt(i,new THREE.Color(keyColors[i]?0x582b45:ivory))
  press(0,0)
  for(const [parent,map] of parts){
    for(const [material,b] of map){
      const g=new THREE.BufferGeometry()
      g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3))
      g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3))
      g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3))
      if(b.uv.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2))
      g.setIndex(b.idx)
      const obj=new THREE.Mesh(g,material)
      obj.castShadow=material!==glass&&material!==lum
      obj.receiveShadow=material!==glass&&material!==lum
      obj.name=parent.name
      parent.add(obj)
    }
  }
  parts.clear()
  // One instanced draw for the candle halos. Quads avoid the hardware point
  // size limit when approaching a wall lantern or looking through a window.
  const halos=new THREE.InstancedBufferGeometry()
  const square=new THREE.PlaneGeometry()
  halos.setAttribute('position',square.attributes.position)
  halos.setIndex(square.index)
  halos.setAttribute('center',new THREE.InstancedBufferAttribute(new Float32Array(glowPoints),3))
  halos.setAttribute('style',new THREE.InstancedBufferAttribute(new Float32Array(glowStyle),3))
  halos.instanceCount=glowPoints.length/3
  const flare=new THREE.ShaderMaterial({uniforms:lights,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec3 center,style;
      uniform float tick;
      varying vec2 coord;
      varying float intensity;
      void main(){
        vec4 mv=modelViewMatrix*vec4(center,1.);
        float twinkle=style.z>0.?.8+.2*sin(style.z*5.+center.y+tick*1.9):1.;
        intensity=style.y*twinkle*smoothstep(.24,1.62,-mv.z);
        mv.z+=min(.144,.19*style.x);
        mv.xy+=position.xy*style.x;
        coord=2.*position.xy;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float dusk,power;
      varying vec2 coord;
      varying float intensity;
      void main(){
        float r=length(coord);
        float halo=pow(max(0.,1.-r),3.7);
        float core=pow(max(0.,1.-r*3.),4.);
        float a=power*intensity*(.65+.57*dusk);
        gl_FragColor=vec4(vec3(1.,.57,.19)*halo+vec3(1.,.94,.63)*core,a);
      }`})
  const glows=new THREE.Mesh(halos,flare)
  glows.frustumCulled=false
  glows.renderOrder=7
  glows.raycast=()=>{}
  room.add(glows)
  // Local sources keep the windows warm at dusk without extra shadow maps.
  const west=new THREE.PointLight(0xffb173,1,4.9,1.4)
  west.position.set(L.x,1.945,L.z)
  const east=west.clone()
  east.position.set(R.x,1.935,-.637)
  const top=west.clone()
  top.position.set(R.x,4.76,-.125)
  room.add(west,east,top)
  let open=false, slide=0, previous=0, lastPlaying=0
  return {
    keys, strike(i){activeKeys.set(i,previous+.28)},
    doorTargets:[entry,portal], lightTargets:[lamps], musicTargets:[piano],
    occluders:room.children.filter(o=>o.isMesh&&(o.material===shell||o.material===gilt)),
    setOpen(v){open=!!v},
    update(t,night=0,lit=1,playing=0){
      const dt=Math.min(.096,Math.max(0,t-previous))
      previous=t
      slide+=((open?1:0)-slide)*(1-Math.exp(-6.3*dt))
      entry.rotation.y=lDoor+slide*1.37
      lum.emissiveIntensity=lit*(1.51+.6*night)
      tick()
      lights.tick.value=t
      lights.power.value=lit
      lights.dusk.value=night
      west.intensity=east.intensity=top.intensity=(1.74+3.81*night)*lit+.085
      if(activeKeys.size||playing>.001||lastPlaying>.001)press(t,playing)
      lastPlaying=playing
    }
  }
}
