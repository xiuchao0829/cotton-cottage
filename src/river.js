import * as THREE from 'three';

const V = (x,y,z) => new THREE.Vector3(x,y,z);
const tau = Math.PI * 2;
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max,v));
const smooth = (a,b,x) => { const v = clamp((x-a)/(b-a)); return v*v*(3-2*v); };
const up = V(0,1,0);

// A single indexed mesh for all the porcelain and brass. Connecting the
// balusters in arc length keeps them evenly spaced on the inside of a bend.
function porcelain() {
  const positions = [], colors = [], faces = [];
  const palette = new Map();
  function vertex(p, tint) {
    if (!palette.has(tint)) palette.set(tint,new THREE.Color(tint));
    const c = palette.get(tint);
    positions.push(p.x,p.y,p.z);
    colors.push(c.r,c.g,c.b);
    return positions.length/3-1;
  }
  function quad(a,b,c,d,tint,top=tint) {
    const i = vertex(a,tint);
    vertex(b,tint); vertex(c,top); vertex(d,top);
    faces.push(i,i+1,i+2,i,i+2,i+3);
  }
  function rings(stack,segments) {
    const base=positions.length/3;
    for (let n=0;n<stack.length;n++) {
      const [p,dx,dz,r,tint] = stack[n];
      for (let i=0;i<segments;i++) {
        const angle = tau*i/segments;
        const idx = vertex(p.clone().addScaledVector(dx,r*Math.cos(angle))
          .addScaledVector(dz,r*Math.sin(angle)),tint);
        if (n>0) {
          const next = (i+1)%segments + base + n*segments;
          faces.push(idx-segments,idx,next,next,next-segments,idx-segments);
        }
      }
    }
  }
  function post(p, profile, segments=9) {
    rings(profile.map(([h,r,c])=>[p.clone().addScaledVector(up,h),V(1,0,0),V(0,0,1),r,c]),segments);
  }
  function tube(points,r,tint,segments=8) {
    let axis = V(0,1,0);
    rings(points.map((p,i)=>{
      const tangent = points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize();
      axis = axis.clone().addScaledVector(tangent,-axis.dot(tangent)).normalize();
      return [p,axis,axis.clone().cross(tangent),r,tint];
    }),segments);
  }
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setIndex(faces);
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    return g;
  }
  return {quad,post,tube,geometry};
}

function makeStaircase(parent,pearls) {
  const profile = [
    [-3.65,4.7],[-4.42,5.1],[-5.35,5.04],[-5.35,6.00],
    [-5.35,6.6],[-4.98,6.92],[-4.32,6.96],
    [-3.80,6.99],[-3.47,6.96],[-2.94,7.01],
    [-2.38,7.06],[-2,7.42],[-2,7.96],
    [-2,8.5],[-2.4,8.92],[-3.07,8.96],
    [-3.87,9.01],[-4.15,9.38],[-4.15,9.9],
    [-4.15,10.52],[-3.76,10.8],[-2.64,10.96]
  ].map(([x,z])=>V(x,0,z));
  const track = new THREE.CurvePath();
  for(let i=0;i<profile.length-1;i+=3) {
    track.add(new THREE.CubicBezierCurve3(...profile.slice(i,i+4)));
  }
  const stairs = porcelain();
  const count = 46, drop = 8.56;
  const height = t=>0.028-drop*clamp((t*count-1.5)/(count-2));
  const stairPoint = t=>{
    t=clamp(t);
    const p = track.getPoint(t);
    p.y=height(t);
    return p;
  };
  function at(t,w=0,h=0) {
    t=clamp(t);
    const d = track.getPoint(clamp(t+0.00045)).sub(track.getPoint(clamp(t-0.00045))).normalize();
    return stairPoint(t).add(V(d.z*w,h,-d.x*w));
  }
  const cream = 0xffedde, white = 0xfff8f0, pink = 0xffbfc2, peach = 0xf4a8a7;
  const gild = 0xf2b76d, gold = 0xc58756, light = 0xffdd9d;
  const {quad,post,tube} = stairs;
  // Individual curved treads, with an inset line of gilding below the nosing.
  const steps = [
    [-0.255,0.662,0xd78b99],[-0.08,0.662,0xffbabb],
    [-0.061,0.662,gild],[-0.06,0.675,cream],[-0.026,0.675,white],[0,0.664,cream]
  ];
  for (let i=0;i<count;i++) {
    const y = height((i+.5)/count);
    const pt=(u,w,h)=>{
      const t=(i+u)/count;
      // The steps stay horizontal, while the underside follows a continuous slope.
      return at(t,w).setY(h===steps[0][0]?height(t)-.225:y+h);
    };
    for (let j=0;j<3;j++) {
      const a = j/3, b = (j+1)/3;
      quad(pt(a,-.664,0),pt(b,-.664,0),pt(b,.664,0),pt(a,.664,0),i%3===1?0xffe4df:0xffeae5);
      quad(pt(a,.662,-.255),pt(b,.662,-.255),pt(b,-.662,-.255),pt(a,-.662,-.255),peach);
      for (const w of [-1,1]) {
        for(let k=1;k<steps.length;k++){
          const [h0,r0,col0] = steps[k-1], [h1,r1,col1] = steps[k];
          const l = w<0?a:b, r = w<0?b:a;
          quad(pt(l,w*r0,h0),pt(r,w*r0,h0),pt(r,w*r1,h1),pt(l,w*r1,h1),col0,col1);
        }
      }
    }
    for(let k=1;k<steps.length;k++){
      const [h0,r0,col0] = steps[k-1], [h1,r1,col1] = steps[k];
      quad(pt(1,-r0,h0),pt(1,r0,h0),pt(1,r1,h1),pt(1,-r1,h1),col0,col1);
      if(!i) quad(pt(0,r0,h0),pt(0,-r0,h0),pt(0,-r1,h1),pt(0,r1,h1),peach,cream);
    }
  }
  const spindle = [
    [0,.029,peach],[.118,.029,cream],[.135,.033,gild],[.153,.025,light],
    [.205,.015,white],[.525,.014,white],[.58,.021,pink],[.60,.025,gild],
    [.63,.017,light],[.75,.022,white],[.78,.028,cream]
  ];
  const lamp = [
    [-.03,.081,peach],[.118,.081,cream],[.125,.092,gold],[.157,.092,light],
    [.184,.063,cream],[.227,.05,white],[.57,.046,cream],[.645,.054,white],
    [.67,.075,light],[.708,.074,gold],[.73,.07,cream],[.8,.07,white],
    [.812,.094,gold],[.845,.097,light],[.878,.062,gild],[.907,.056,gold],
    [.932,.094,gild],[.946,.092,light],[.95,.01,cream]
  ];
  for (const sign of [-1,1]) {
    const rail=(u,h,w=.631)=>at(u,sign*w,h);
    const nodes = Array.from({length:139},(_,i)=>i/138);
    const curve = new THREE.CatmullRomCurve3(nodes.map(t=>rail(t,0)));
    const jewels = sign===1?[0,.19,.415,.826,1]:[0,.31,.565,.696,1];
    const anchors = jewels.map(t=>rail(t,0));
    const amount = Math.round(curve.getLength()/.317);
    for (let k=1;k<amount;k++) {
      const p=curve.getPointAt(k/amount);
      if(anchors.every(a=>a.distanceTo(p)>.156)) post(p,spindle,7);
    }
    for (const p of anchors) {
      post(p,lamp,14);
      pearls.push({p:p.clone().addScaledVector(up,1.081),r:.166});
    }
    for(const [h,r,c] of [[.771,.041,cream],[.728,.012,gild],[.111,.018,white],[-.221,.016,gild]]){
      tube(nodes.map(u=>rail(u,h)),r,c,r>.025?8:5);
    }
    for(let i=1;i<nodes.length;i++){
      const a=sign>0?nodes[i]:nodes[i-1],b=sign>0?nodes[i-1]:nodes[i];
      // Smooth ribbon beneath the treads. Coordinates are shared with the handrail.
      quad(rail(a,-.238,.679),rail(b,-.238,.679),rail(b,.11,.679),rail(a,.11,.679),pink,cream);
      quad(rail(b,-.238,.584),rail(a,-.238,.584),rail(a,.11,.584),rail(b,.11,.584),peach,cream);
      quad(rail(b,-.238,.679),rail(a,-.238,.679),rail(a,-.238,.584),rail(b,-.238,.584),peach);
      quad(rail(a,.11,.679),rail(b,.11,.679),rail(b,.11,.584),rail(a,.11,.584),cream);
    }
  }
  const stair = new THREE.Mesh(stairs.geometry(),new THREE.MeshStandardMaterial({
    vertexColors:true,side:THREE.DoubleSide,roughness:.48,metalness:.045,
    emissive:0xffbfc0,emissiveIntensity:.072
  }));
  stair.name='绸缎云梯';
  stair.castShadow=stair.receiveShadow=true;
  parent.add(stair);
  return {stair,stairPoint};
}

const spectral = `
  uniform float clock;
  uniform float night;
  uniform float age;
  uniform vec3 hit;
  vec3 opal(float x) {
    vec3 col = vec3(.63,.51,.86) + vec3(.56,.35,.19)*cos(x+vec3(0.,2.05,3.64));
    col.b -= .63*pow(max(0.,cos(x+1.08)),4.);
    return col;
  }
`;

// The river uses longitudinal texture coordinates measured in world units.
// The same sheet rolls over the lip, so highlights can travel from the pool
// down the entire fall without a seam or a jump at the first bend.
function riverMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms, transparent:true, side:THREE.DoubleSide, forceSinglePass:true, depthWrite:false,
    vertexShader:spectral+`
      attribute float kind;
      varying vec3 world;
      varying vec3 st;
      varying float ripple;
      void main(){
        st=vec3(uv,kind);
        float life=max(0.,age);
        float delta=distance(position,hit)-life*1.6;
        ripple=sin(18.*delta)*exp(-10.*delta*delta)*max(0.,1.-life*.4);
        float amount=mix(.009,.034,smoothstep(.25,1.,-position.y));
        float wave=sin(uv.y*3.6-clock*2.55+uv.x*14.)+.56*sin(uv.y*5.1-clock*5.+uv.x*23.);
        vec3 p=position+normal*(wave*amount+.052*ripple);
        world=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:spectral+`
      varying vec3 world;
      varying vec3 st;
      varying float ripple;
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        vec3 eye=normalize(cameraPosition-world);
        float rim=pow(1.-abs(dot(eye,n)),3.);
        float x=st.x;
        float y=st.y;
        float t=clock;
        float edge=abs(x);
        float ground=1.-smoothstep(.0,.75,-world.y);
        if(st.z>1.5) {
          edge=length(st.xy);
          x=st.x+.14*sin(st.y*5.+t);
          y=st.y+.23*sin(st.x*4.+t*.5);
        }
        float flow=y-t*1.24;
        float q=x+.057*sin(x*3.3+flow*1.3)+.031*cos(x*9.-y*.7-t*.6)
                +.012*sin(flow*4.1+x*7.)+.060*ground*cos(6.*x-4.*y+t*2.1);
        float prism=5.56*q+1.18*sin(4.*q-flow*.96)+1.42*y-.92*t+st.z;
        vec3 base=opal(prism)*.83+.17*opal(15.*q-.71*flow+3.5);
        float wave=sin(14.*q+1.62*sin(4.*q-flow*.85)+.76*y);
        float hair=sin(32.*q-1.5*flow+2.*sin(13.*q+y*.3));
        float silk=pow(.5+.5*wave,6.);
        float thread=pow(.5+.5*hair,10.);
        float light=pow(max(dot(n,normalize(eye+vec3(-.6,.78,.2))),0.),20.);
        float streaks=silk*(.44+.42*sin(6.*q-flow*2.3))+
                      thread*(.19+.18*cos(6.*q-flow*2.5));
        float border=smoothstep(.93,1.,edge);
        float line=smoothstep(.979,1.,edge);
        float sparkle=pow(max(0.,sin(89.*q+4.*flow)*sin(9.*q-21.*flow)),11.);
        // A cooler central core and a warm edge on each fold of the water.
        vec3 water=mix(vec3(.14,.46,.86),base,.71+.19*wave);
        water*=1.-.28*night;
        water+=opal(prism+2.)*(.057*hair+.078*wave);
        water+=vec3(1.,.88,.68)*(streaks+light*.37+max(ripple,0.)*.8);
        water+=vec3(1.,.89,.93)*(.19*rim+.35*border+.49*line+1.4*sparkle);
        float alpha=.58+.24*streaks+.18*border+.12*line+.1*rim+.15*ground+.12*night;
        if(st.z>.5 && st.z<1.5){
          water+=base*.21;
          alpha=(.15+streaks*.3+line*.48+border*.23)*smoothstep(4.4,5.6,y);
        }
        gl_FragColor=vec4(water,alpha);
        #include <colorspace_fragment>
      }`
  });
}

function makeWater(parent,uniforms,pearls,stars,random) {
  const spine = new THREE.CatmullRomCurve3([
    [4.2,.049,1.62],[4.2,.049,2.55],[3.89,.049,3.28],[3.08,.049,4.14],
    [2.60,.05,4.94],[2.62,.043,5.32],[2.81,-.08,5.85],
    [3.08,-.57,6.35],[3.18,-1.38,6.59],[2.84,-2.27,6.73],
    [1.62,-3.29,6.94],[.35,-4.28,7.21],[.14,-5.06,7.51],
    [.96,-5.85,7.81],[2.97,-6.64,8.06],[3.64,-7.30,8.37],
    [3.23,-7.98,8.66],[1.06,-8.91,9.05],[.39,-9.58,9.53],[2.59,-10.04,10.7]
  ].map(p=>V(...p)));
  spine.arcLengthDivisions=700;
  const length=spine.getLength();
  function frame(t) {
    const p=spine.getPointAt(t), tangent=spine.getTangentAt(t);
    const s=t*length;
    const fall=smooth(3.48,5.5,s);
    const side=V(tangent.z,0,-tangent.x).normalize();
    side.lerp(V(.98,tangent.x*.53+.26*Math.sin(s*1.32),.42*Math.sin(s*.88)),fall).normalize();
    const width=(.96+.10*Math.sin(3.7*s)+.09*Math.sin(1.7*s)+fall*.15)
      *Math.sqrt(Math.max(.0001,1-Math.pow(1-clamp(s/.91),2)));
    const n=tangent.clone().cross(side).normalize();
    function point(x,offset=0) {
      const wobble = (.007+fall*.067)*Math.sin(x*10+s*1.8)
                     +.15*fall*(.5-x*x)+.04*fall*Math.sin(23*x-2.4*s);
      return p.clone().addScaledVector(side,x*width).addScaledVector(n,offset+wobble);
    }
    return {point,s,fall};
  }
  const verts=[],uv=[],kind=[],idx=[];
  const add=(p,x,y,k)=>{
    verts.push(p.x,p.y,p.z);uv.push(x,y);kind.push(k);
  };
  const grid=(nx,ny,k,sample)=>{
    for(let i=0;i<=ny;i++) {
      for(let j=0;j<=nx;j++) {
        const a=verts.length/3,b=a+nx+1;
        sample(j/nx*2-1,i/ny,k);
        if(j<nx && i<ny)idx.push(a,b,a+1,b,b+1,a+1);
      }
    }
  };
  let last=-1,section;
  function cut(t) {
    if(t!==last){last=t;section=frame(t);}
    return section;
  }
  grid(46,216,0,(x,t,k)=>{
    const f=cut(t);
    add(f.point(x),x,f.s,k);
  });
  for (const d of [-1,1]) {
    grid(7,162,1,(x,t,k)=>{
      const f=cut(.185+.815*t);
      const drift=Math.sin(f.s*.89+d)*.34;
      const width=.155+.115*Math.cos(f.s*1.25);
      add(f.point(d*.64+drift+x*width,.22+.17*Math.cos(f.s*1.38+d)),x,f.s,k);
    });
  }
  function pond(x,z){
    const r=1+.04*Math.sin(8*x+2*z)+.044*Math.cos(4*z-3*x);
    return V(-.80+.97*x*r,.064+.012*(1-x*x-z*z),3.8+.75*z*r);
  }
  grid(48,16,2,(a,v,k)=>{
    const x=v*Math.cos(a*Math.PI), z=v*Math.sin(a*Math.PI);
    add(pond(x,z),x,z,k);
  });
  const geom = new THREE.BufferGeometry();
  geom.setIndex(idx);
  geom.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geom.setAttribute('kind',new THREE.Float32BufferAttribute(kind,1));
  geom.computeVertexNormals();
  const water=new THREE.Mesh(geom,riverMaterial(uniforms));
  water.name='流光瀑布';
  water.renderOrder=4;
  parent.add(water);

  const drops=porcelain();
  for(let j=0;j<34;j++){
    const f=frame(.22+random()*.60), x=(random()<.5?1:-1)*(.68+.36*random());
    const p=f.point(x,.02);
    const len=.18+random()*.96;
    const q=p.clone().add(V(0,-len,0));
    drops.tube([p,q],.004+.006*random(),j%2?0xfff2dd:0xffe3fa,5);
    pearls.push({p:q,r:.014+.019*random()});
    if(j%3===0) stars.push({p:q,size:.29});
  }
  const threads=new THREE.Mesh(drops.geometry(),new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,opacity:.57,depthWrite:false
  }));
  threads.renderOrder=5;
  parent.add(threads);
  pearls.push({p:V(4.20,.32,2.44),r:.49});
  for(let j=0;j<16;j++) {
    const p=frame(.025+random()*.144).point(Math.sign(random()-.5)*(.89+.11*random()),.036);
    pearls.push({p,r:.03+.097*random()});
  }
  for(let j=0;j<106;j++) {
    const p=j<13?pond(random()*1.4-.7,random()-.5):frame(.03+random()*.88).point(random()*2.18-1.09,.088);
    stars.push({p,size:j%7===0?.52:.09+random()*.21});
  }
  return water;
}

function crystal(uniforms,lanterns) {
  return new THREE.ShaderMaterial({
    defines:lanterns?{LANTERNS:1}:{},uniforms,
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 n;
      varying vec3 ray;
      varying float id;
      void main(){
        vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
        ray=-v.xyz;
        n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
        id=instanceMatrix[3].y;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:spectral+`
      varying vec3 n;
      varying vec3 ray;
      varying float id;
      void main(){
        vec3 normal=normalize(n), viewDir=normalize(ray);
        float v=max(0.,dot(normal,viewDir));
        vec3 refl=reflect(-viewDir,normal);
        float rim=pow(1.-v,2.);
        vec3 hue=opal(11.*v+4.*refl.x+3.7*refl.y+clock*.74+id);
        float sky=smoothstep(-.05,.32,refl.y);
        vec3 col=hue*(.47+.32*rim)+mix(vec3(.35,.15,.12),vec3(.11,.29,.52),sky);
        float alpha=.26+.56*rim;
        float sun=max(0.,dot(refl,normalize(vec3(-.75,.68,.09))));
        float glint=max(0.,dot(refl,normalize(vec3(.82,.74,.31))));
        float light=1.6*pow(sun,82.)+.55*pow(sun,16.)+pow(glint,100.);
        #ifdef LANTERNS
          float fire=pow(max(0.,dot(normal,normalize(viewDir+vec3(-.12,-.3,0.)))),10.);
          col+=vec3(1.,.74,.27)*fire*(.93+.6*night);
          alpha+=.3+fire*.42;
        #endif
        col+=vec3(.68,.59,.55)*rim+light;
        gl_FragColor=vec4(col,min(1.,alpha+light));
        #include <colorspace_fragment>
      }`
  });
}

const matrix=new THREE.Matrix4();
function setSphere(mesh,i,p,r){
  matrix.makeScale(r,r,r).setPosition(p);
  mesh.setMatrixAt(i,matrix);
}

function makeOrbs(parent,uniforms,pearls,lanterns,detail=18) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1,detail,Math.round(detail*.68)),
    crystal(uniforms,lanterns),pearls.length);
  for (let i=0;i<pearls.length;i++) setSphere(mesh,i,pearls[i].p,pearls[i].r);
  mesh.renderOrder=6;
  parent.add(mesh);
  return mesh;
}

function makeStars(parent,uniforms,stars){
  const mat=new THREE.ShaderMaterial({
    uniforms,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 offset;
      varying float phase;
      varying float halo;
      void main(){
        phase=float(gl_InstanceID)*21.494;
        halo=instanceMatrix[2].z;
        offset=uv*2.-1.;
        vec4 p=modelViewMatrix*instanceMatrix[3];
        p.xy+=position.xy*instanceMatrix[0].x;
        p.z+=.008;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float clock;
      uniform float night;
      varying vec2 offset;
      varying float phase;
      varying float halo;
      void main(){
        float r=length(offset);
        float pulse=pow(.5+.5*sin(phase+clock*(1.8+mod(phase,.97))),5.);
        vec2 p=abs(offset);
        float arms=pow(max(0.,1.-min(p.x,p.y)*9.-r*.83),3.);
        float alpha=(.015+pulse)*(.3*exp(-9.*r*r)+arms+1.8*exp(-142.*r*r));
        if(halo>.5) alpha=(.31+.22*night+.06*pulse)*exp(-5.5*r*r);
        gl_FragColor=vec4(vec3(1.,.86,.55),min(1.,alpha));
      }`
  });
  const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),mat,stars.length);
  stars.forEach(({p,size,halo},i)=>{
    matrix.makeScale(size,size,halo?1:.001).setPosition(p);
    mesh.setMatrixAt(i,matrix);
  });
  mesh.renderOrder=7;
  parent.add(mesh);
}

export function buildRiver(scene) {
  const root=new THREE.Group();
  root.name='虹溪与云梯';
  scene.add(root);
  let seed=1859;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const uniforms={
    clock:{value:0},night:{value:0},hit:{value:V(0,0,0)},age:{value:100}
  };
  const pearls=[],lanterns=[],stars=[];
  const {stair,stairPoint}=makeStaircase(root,lanterns);
  const water=makeWater(root,uniforms,pearls,stars,random);
  const pearlMesh=makeOrbs(root,uniforms,pearls.filter(p=>p.r>.14),false,32);
  const dew=makeOrbs(root,uniforms,pearls.filter(p=>p.r<=.14),false,10);
  const lampMesh=makeOrbs(root,uniforms,lanterns,true);
  for(const lamp of lanterns) {
    stars.push({p:lamp.p,size:1.25,halo:true});
    stars.push({p:lamp.p.clone().add(V(-.05,.06,.12)),size:.4});
  }
  makeStars(root,uniforms,stars);

  // A tap anywhere on the stream sends a small fountain of bubbles skywards.
  const particleCount=45;
  const bubbles=new THREE.InstancedMesh(new THREE.SphereGeometry(1,16,10),
    pearlMesh.material,particleCount);
  bubbles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bubbles.renderOrder=8;
  bubbles.visible=false;
  bubbles.frustumCulled=false;
  root.add(bubbles);
  const particles=[];
  let born=-100;
  function splash(x,y,z) {
    born=uniforms.clock.value;
    uniforms.hit.value.set(x,y,z);
    particles.length=0;
    for(let i=0;i<particleCount;i++){
      const angle=i*2.39996, speed=.32+random()*1.4;
      particles.push({
        v:V(speed*Math.cos(angle),1.3+random()*2.35,speed*Math.sin(angle)),
        r:.029+Math.pow(random(),2)*.155,
        delay:random()*.33, lift:random()<.28
      });
    }
  }
  const p=V(0,0,0);
  function update(t,night=0) {
    uniforms.clock.value=t;
    uniforms.night.value=night;
    const age=t-born;
    uniforms.age.value=age;
    stair.material.emissiveIntensity=.042+.115*night;
    bubbles.visible=age<3.2 && age>=0;
    if(!bubbles.visible)return;
    for(let i=0;i<particles.length;i++){
      const {v,r,delay,lift}=particles[i];
      const a=Math.max(0,age-delay);
      const duration=lift?2.77:v.y*.46;
      p.copy(uniforms.hit.value).addScaledVector(v,lift?Math.log(1+a):a);
      p.y+=lift?.2*Math.sin(a*2):-2.32*a*a;
      const radius=r*smooth(0,.16,a)*(1-smooth(duration*.65,duration,a));
      setSphere(bubbles,i,p,Math.max(.0001,radius));
    }
    bubbles.instanceMatrix.needsUpdate=true;
  }
  return {
    stairTargets:[stair,lampMesh],waterTargets:[water,pearlMesh,dew],
    stairPoint,splash,update
  };
}
