import * as THREE from "three";

const {sin,cos,PI,sqrt,pow} = Math;
const TAU=PI*2, V=(...p)=>new THREE.Vector3(...p);
const up=V(0,1,0);
const radial=(angle,r=1,y=0)=>V(sin(angle)*r,y,cos(angle)*r);
const c=(color)=>new THREE.Color(color);
const rot=(d,a=0)=>new THREE.Quaternion().setFromUnitVectors(up,d.clone().normalize())
    .multiply(new THREE.Quaternion().setFromAxisAngle(up,a));

// Build a single model for each species. Vertex tints give the petals depth even in shade.
function sculpt(draw){
  const points=[], colors=[], indices=[];
  function vert(v,col){
    const i=points.length/3;
    points.push(v.x,v.y,v.z);
    colors.push(col.r,col.g,col.b);
    return i;
  }
  const face=(a,b,c)=>indices.push(a,b,c);
  function patch(cols,rows,sample){
    const base=points.length/3;
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
      const h=vert(...sample(i/cols,j/rows));
      if(i && j){
        const a=h-cols-2;
        face(a,a+1,h); face(h,h-1,a);
      }
    }
  }
  draw(vert,face,patch);
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}
function roseModel(){
  return sculpt((vert,face,patch)=>{
    [[6,.97,.18],[5,.72,.39],[4,.50,.53],[4,.32,.63],[3,.145,.65]].forEach(([n,r,h],ring)=>{
      for(let i=0;i<n;i++){
        const start=i*TAU/n+ring*1.1, phi=i*1.32+ring*2.7;
        patch(ring<2?5:4,3,(t,v)=>{
          const u=2*t-1, curl=pow(v,5);
          const angle=start + (u*(.42+.93*sqrt(v))-.56*v)*PI/n;
          const radius=r*(.14+.73*v + .092*sin(v*PI) + .13*curl + .112*u*v + .046*sin(2.8*u+phi)*curl);
          const y=-.70+(h+.70)*v+.17*sin(PI*v) - (.22*u*u+.055*cos(4*u+phi))*v;
          const tint=c(0x952244).lerp(c(0xffdccd),sqrt(v)).lerp(c(0xffffff),curl).multiplyScalar(.80+.59*curl+.075*sin(phi));
          return [radial(angle,radius,y),tint];
        });
      }
    });
    const a=vert(V(0,.40,0),c(0xab2f39));
    for(let i=0;i<7;i++)vert(radial(i*TAU/7,.128,.52),c(0xea9484));
    for(let i=0;i<7;i++)face(a,a+i+1,a+1+(i+1)%7);
  });
}

function daisyModel(){
  return sculpt((vert,face,patch)=>{
    for(let i=0;i<11;i++){
      const angle=i*TAU/11;
      const height=.18+.09*sin(i*5), r=1-.12*sin(i*4);
      const p=(u,v,w=0)=>radial(angle,v*r,height*v*v+w).add(radial(angle+PI/2,u));
      const k=vert(p(0,.08),c(0xf8b55b));
      vert(p(-.16,.53,.02),c(0xffead3)); vert(p(-.12,.94,.09),c(0xffffff));
      vert(p(.07,1,.07),c(0xfffbf8)); vert(p(.17,.6,.05),c(0xffffff));
      vert(p(0,.54,-.05),c(0xfff9ed));
      for(let j=0;j<5;j++)face(k+5,k+j,k+(j+1)%5);
    }
    patch(10,2,(u,v)=>[radial(u*TAU,.325*Math.cos(v*1.54),.19*sin(v*PI/2)),c(0xef8b18).lerp(c(0xffe258),v)]);
  });
}

// A four-lobed floret, repeated across a domed cluster or along a wisteria raceme.
function sprayModel(cluster=false){
  return sculpt((vert,face)=>{
    const count=cluster?27:1;
    for(let j=0;j<count;j++){
      const y=cluster ? 1-1.53*(j+.3)/count : 1;
      const axis=radial(j*2.39996,sqrt(1-y*y),y), q=rot(axis,4.16*j);
      const center=cluster?axis.clone().multiplyScalar(.82):V();
      const r=cluster?.405:1;
      const place=(angle,d,h)=>radial(angle,d*r,h*r).applyQuaternion(q).add(center);
      const shade=.82+.18*sin(j*6.98+1.2);
      const mid=vert(place(0,0,0),c(0xffddc8));
      for(let k=0;k<4;k++){
        const a=k*PI/2;
        const i=vert(place(a-.86,.54,.18),c(0xe1bcf8).multiplyScalar(shade));
        vert(place(a-.28,.95,.32),c(0xffffff).multiplyScalar(shade));
        vert(place(a+.41,.90,.45),c(0xfffafd));
        vert(place(a+.83,.48,.10),c(0xd3bef4).multiplyScalar(shade));
        face(mid,i,i+1);face(mid,i+1,i+2);face(mid,i+2,i+3);
      }
    }
  });
}

function leafModel(){
  return sculpt((vert,face)=>{
    vert(V(0,0,0),c(0x8b8c5b)); vert(V(-.26,.37,-.035),c(0xc4cd94));
    vert(V(-.24,.67,-.01),c(0xf0f4cd)); vert(V(.02,1,-.16),c(0xfffbc7));
    vert(V(.21,.70,-.05),c(0xe5e8b9)); vert(V(.27,.36,-.04),c(0xc8c293));
    vert(V(0,.5,.065),c(0xffffff));
    for(let i=0;i<6;i++)face(6,i,(i+1)%6);
  });
}
function potModel(){
  return sculpt((vert,face,patch)=>{
    const rows=[[.68,0,0xb46866],[.73,.08,0xeab797],[.71,.14,0xf7ceb7],[.91,.94,0xffeee3],
      [.99,1,0xffcb97],[1,1.14,0xffefe4],[.94,1.19,0xffe0aa],[.84,1.16,0xfff7e9],
      [.84,.99,0xb97459],[.78,.98,0x603e2d],[0,.98,0x4a2a27]];
    patch(16,rows.length-1,(u,v)=>{
      const [r,y,color]=rows[Math.round(v*(rows.length-1))];
      return [radial(u*TAU,r,y),c(color)];
    });
  });
}

export function buildGarden(scene){
  let seed=14096;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=list=>list[Math.floor(rand()*list.length)];
  const between=(a,b)=>a+(b-a)*rand();
  const garden=new THREE.Group();
  garden.name="花园与阳台"; scene.add(garden);
  const flowerTargets=[];
  const cursor=new THREE.Object3D();
  const batch=geo=>({geo,transforms:[],colors:[]});
  const segments=batch(new THREE.CylinderGeometry(.72,1,1,4,1,true));
  const leaves=batch(leafModel()), roses=batch(roseModel()), daisies=batch(daisyModel());
  const sprays=batch(sprayModel()), hydrangeas=batch(sprayModel(true)), pots=batch(potModel());
  function put(batch,pos,size,color,q){
    cursor.position.copy(pos); cursor.scale.setScalar(size);
    if(q)cursor.quaternion.copy(q);else cursor.quaternion.identity();
    cursor.updateMatrix();
    batch.transforms.push(cursor.matrix.clone()); batch.colors.push(c(color));
  }
  const shadowList=[];
  const targets=new THREE.SphereGeometry(1,8,6), pickMat=new THREE.MeshBasicMaterial({visible:false});
  function target(p,r,yScale=.86){
    const m=new THREE.Mesh(targets,pickMat);
    m.scale.set(r,r*yScale,r); m.position.copy(p);
    m.name="花"; garden.add(m); flowerTargets.push(m);
  }
  const rosePink=[0xff7e97,0xff9cbd,0xffbfce,0xff8ead,0xff7189];
  const cream=[0xffdeb0,0xfff4db,0xffefda,0xffdebb];
  const sky=[0x86caff,0x9ec5fc,0xb5caff,0xc6dcff];
  const mauve=[0xc690ff,0xe7a2ff,0xb8a6ff,0xf2c8ff,0xbc84e7];
  const ivory=[0xffffff,0xfffccf,0xffffff,0xffefb7];
  const foliage=[0x8eb857,0x728e3a,0x9eb359,0x619456,0x789741,0x849f3e,0x9eb753,0x75a96c];
  const direction=(ny=.64)=>radial(rand()*TAU,sqrt(1-ny*ny),ny);
  function stem(a,b,r){
    const d=b.clone().sub(a);
    cursor.position.copy(a).lerp(b,.5);
    cursor.scale.set(r,d.length(),r);
    cursor.quaternion.setFromUnitVectors(up,d.normalize());
    cursor.updateMatrix();
    segments.transforms.push(cursor.matrix.clone());
    segments.colors.push(c(0x778a37));
  }
  function leaf(p,d,s,color=pick(foliage)){
    put(leaves,p,s,color,rot(d,between(-1.55,1.55)));
  }
  function branch(root,end,scale,n=5){
    stem(root,end,.012*scale);
    const a=rand()*TAU;
    for(let j=0;j<n;j++){
      const t=.1+.72*(j+rand()*.52)/n;
      const dir=radial(a+j*2.4,1,between(.05,.95));
      leaf(root.clone().lerp(end,t),dir,between(.18,.35)*scale*(1.16-.55*t));
    }
  }
  function rosette(root,s,count=14){
    for(let j=0;j<count;j++){
      leaf(root,direction(between(.14,.95)),between(.21,.45)*s);
    }
  }
  function flower(type,p,sz,color,d){
    put(type,p,sz,color,rot(d||direction(between(.27,.94)),rand()*TAU));
  }
  function potted(pos,r){
    put(pots,pos,r,pick([0xfff3de,0xffddd9,0xffffff]));
    shadowList.push([pos,r*.98]);
    return pos.clone().add(V(0,r,0));
  }
  function bouquet(p,s,type,palette,n=4,pot=false){
    const root=pot ? potted(p,.247*s) : p;
    const small=type===daisies||type===sprays;
    const w=(small?.31:.36)*s;
    const start=rand()*TAU;
    target(root.clone().add(V(0,.54*s,0)),(small?.59:.665)*s,1.03);
    if(type===hydrangeas&&pot)target(root.clone().add(V(.14*s,.79*s,0)),.628*s,1);
    if(!pot) shadowList.push([p,.64*s]);
    rosette(root,s,12);
    for(let i=0;i<n;i++){
      const a=i*2.399+start, offset=Math.sqrt(i/n);
      const h=.92-.39*offset+between(-.06,.1);
      const base=root.clone().add(radial(a,w*offset*(pot?.36:.57)));
      const end=root.clone().add(radial(a,w*offset*1.25,h*s));
      const size=between(.92,1.14)*(small?.127:type===hydrangeas?.241:.216)*s;
      branch(base,end,s,small?3:6);
      if(i>0&&!small)rosette(base,s*.92,7);
      const dir=radial(a,.6,between(.25,.92)).add(V(0,0,.57)).normalize();
      flower(type,end,size,pick(palette),dir);
    }
    // Baby's breath, interspersed among the taller flowers.
    if(!small)for(let i=0;i<7;i++){
      const d=radial(i*2.4+start,between(.28,.52)*s,between(.19,.48)*s);
      const q=root.clone().add(d);
      branch(root,q,s*.67,2);
      flower(i%3===0?daisies:sprays,q,between(.06,.105)*s,pick(i%3===0?ivory:palette));
    }
  }
  const bed=(x,z,s,type,pal,n=4,pot=false)=>bouquet(V(x,.012,z),s,type,pal,n,pot);
  // Doorway and window border. The taller flowers lean into the gap between towers.
  bed(-.49,1.61,1.04,roses,rosePink,4,true);
  bed(.31,1.86,.89,hydrangeas,sky,5,true);
  bed(.93,2.01,.47,sprays,mauve,14);
  bed(-2.92,1.96,.655,roses,rosePink,4,true);
  bed(-3.47,1.86,.42,daisies,ivory,7,true);
  bed(-4.95,1.07,.70,daisies,ivory,7);
  bed(3.68,1.68,.84,daisies,ivory,10);
  bed(4.26,1.30,1.02,roses,[0xffb1c8,0xff8eab,0xffc5d0]);
  bed(4.97,1.13,.82,hydrangeas,mauve);
  bed(5.27,.57,1.14,daisies,[0xffbdde,0xffffff],8);
  // Crown of the island, with the two gaps for the stairway and stream.
  bed(-4.97,3.45,.81,hydrangeas,sky);
  bed(-5.59,3.15,1.03,roses,[0xffb0cd,0xffc5cd,0xff8eab]);
  bed(-5.91,2.40,1.37,daisies,ivory,9);
  bed(-6.38,2.00,.85,hydrangeas,mauve);
  bed(-5.53,2.12,.72,daisies,[0xffc36a,0xffe9c1],8);
  bed(-2.29,4.65,.565,roses,rosePink);
  bed(-3.48,3.32,.475,daisies,ivory,7);
  bed(-1.66,5.05,.4,sprays,sky,11);
  bed(-.82,5.36,.835,roses,rosePink,5);
  bed(-.23,5.20,.51,daisies,ivory,7);
  bed(.64,5.30,.54,hydrangeas,mauve,3);
  bed(1.18,5.25,.425,daisies,ivory,8);
  bed(4.53,4.05,.88,roses,cream,3);
  bed(4.98,3.83,1.10,roses,rosePink,5);
  bed(5.58,3.35,.69,daisies,ivory,7);
  bed(5.75,2.88,.96,hydrangeas,[0xf3b0d2,0xeec6fa,0xb9adff]);
  bed(6.38,1.75,1.18,daisies,ivory,9);
  // Back of the island is lower and wilder to preserve the rear view of the cottage.
  for(let i=0;i<15;i++){
    const a=1.38+i*.254;
    const pal=[rosePink,sky,ivory,mauve,cream][i%5];
    const type=[roses,hydrangeas,daisies,sprays,roses][i%5];
    const p=V(6.95*sin(a),.012,5.24*cos(a));
    bouquet(p,between(.55,1.05),type,pal,[3,3,6,10,3][i%5]);
  }

  function runners(start,end,steps,scale,flowerColor){
    let v=start;
    for(let i=1;i<=steps;i++){
      const w=start.clone().lerp(end,i/steps);
      const k=sin(i/steps*PI);
      w.x+=sin(i*.89)*.067*k; w.z+=cos(i*1.1)*.066*k;
      stem(v,w,.011*scale);
      leaf(w,radial(i*2.4,1,between(-.55,.39)),between(.111,.23)*scale);
      if(flowerColor&&rand()<.49)flower(sprays,w,.085*scale,pick(flowerColor));
      v=w;
    }
  }
  // Tapered, pendulous flower clusters.
  function raceme(top,length,palette,scale=1){
    const n=Math.max(5,Math.ceil(length*12));
    const bend=between(-.11,.11);
    let last=top;
    for(let i=0;i<=n;i++){
      const f=i/n, size=(1-.68*f)*scale;
      const p=top.clone().add(V(f*bend+.028*sin(7*f),-length*f,.045*sin(5*f)));
      if(i>0)stem(last,p,.008*size);
      last=p;
      const dir=radial(i*2.36,1,-.65);
      flower(sprays,p.clone().addScaledVector(dir,.043*size),between(.077,.126)*size,pick(palette),dir);
      if(i<3)leaf(p,radial(2.14*i,1,-.7),.154*size);
    }
  }
  const tower=(angle,r,y)=>radial(angle,r,y).add(V(2.22,0,-1.35));
  const cottage=(angle,r,y)=>radial(angle,r,y).add(V(-2.75,0,-1));
  for(const [angle,scale,palette] of [[-.68,.73,rosePink],[-.38,.62,mauve],[.27,.96,cream],[.88,.77,rosePink],[1.06,.69,rosePink]]){
    const p=tower(angle,3.785,3.05);
    bouquet(p,scale,angle===-.38?sprays:roses,palette,angle===-.38?10:3,true);
    const start=tower(angle,3.99,3.68);
    const anchor=tower(angle,4.08,3.18);
    runners(p.clone().add(V(0,.28,0)),start,6,1.1,palette);
    runners(start,anchor,7,.98,palette);
    for(let k=-1;k<=1;k++){
      const a=angle+.042*k;
      const end=tower(a,4.12,3.11+.11*k);
      runners(anchor,end,3,1.1);
      raceme(end,between(.46,1.16)*scale*(k===0?1.45:1),angle>.75?rosePink:mauve,.97);
    }
    runners(anchor,tower(angle-.04,4.1,2.10),12,.79);
    target(anchor,.36,2.1);
  }
  for(const [loc,a,r,pal] of [[tower,-.165,3,sky],[tower,.186,3,rosePink],
    [cottage,-.696,2.7,cream],[cottage,-.29,2.7,rosePink],[cottage,2.64,2.7,mauve]]){
    bouquet(loc(a,r+.088,.795),.36,daisies,pal,5,true);
  }
  // Climbing roses and small sprays loosely frame the entrance.
  for(let j=0;j<2;j++){
    let v=cottage(.745,2.85,.12);
    for(let i=1;i<=46;i++){
      const t=i/46;
      const a=.758+.032*sin(i*.33)+.021*sin(i*.56+j*2)+.053*j - (j===0 ? .7*pow(Math.max(0,(t-.61)/.39),1.3) : 0);
      const y= j===0 ? .12+Math.min(1,t/.72)*2.575 +.087*sin(i*.52)-Math.max(0,t-.87)*4.6 : .12+3*t;
      const w=cottage(a,2.847+.047*cos(.37*i),y);
      stem(v,w,.015);
      leaf(w,direction(between(.1,.75)),between(.10,.22));
      if(i%4===0){
        const end=w.clone().add(direction(.66).multiplyScalar(.25));
        branch(w,end,.57,3);
        flower(sprays,end,.09,pick(cream));
      }
      if(i%7===1 && j===1){
        flower(roses,w,.16,pick(rosePink),radial(a,1,.44));
        target(w,.22);
      }
      v=w;
    }
  }
  let last=tower(-.657,3.11,3.06);
  for(let i=1;i<=5;i++){
    const v=tower(-.642+.035*sin(2*i),3.11,3.06+.53*i);
    runners(last,v,6,.87,i%2===1?cream:null);
    runners(v,tower(-.639-.116*cos(i*PI),3.14,v.y+.245),5,.74);
    last=v;
  }
  // The trailing vines pass over the lip of the island, then hang free of the clouds.
  for(const a of [-1.14,-.113,.81,1.96,3.19,4.25]){
    for(let j=-1;j<=1;j++){
      const s=a+.029*j, top=V(7.27*sin(s),.06,5.5*cos(s));
      const mid=V(7.91*sin(s),-.12,6.10*cos(s));
      const end=V(8.20*sin(s),between(-1.14,-.61),6.42*cos(s));
      runners(top,mid,8,1.05,ivory);
      runners(mid,end,9,1.16,j===0?ivory:null);
      raceme(end,between(.58,1.14)*(j===0?1.6:1),a>0?rosePink:mauve,1.26);
    }
  }
  // Ground cover between bouquets, leaving the stair approach and pool unobstructed.
  for(let i=0;i<215;i++){
    const a=between(-PI,PI), r=between(.825,.98);
    const p=V(7.5*r*sin(a),.009,5.7*r*cos(a));
    if((p.z>3.65&&((p.x< -2.49&&p.x>-4.63)||(p.x>1.21&&p.x<4.57)))||
      (p.z>2&&p.x>3&&p.x<5.36)||(p.z>3.04&&p.z<4.67&&p.x> -1.78&&p.x<.09))continue;
    const s=between(.36,.76);
    rosette(p,s,7);
    if(i%3!==0)for(let j=0;j<3;j++){
      const q=p.clone().add(radial(j*2.4,s*.181,s*between(.18,.46)));
      stem(p,q,.006);
      flower(i%4===0?daisies:sprays,q,s*between(.067,.123),pick(i%3===1?ivory:mauve),direction(.73));
    }
  }

  // Lower tier of the border. A few compact clumps on each side of a tall plant
  // keep the beds continuous while leaving the paving clear at ankle height.
  function smallClump(p,s,palette,onSoil=true){
    const a=rand()*TAU;
    if(onSoil)shadowList.push([p,.39*s]);
    for(let i=0;i<7;i++){
      const phi=a+i*2.399;
      const d=radial(phi,s*.29*sqrt(i/7),s*(.46-.04*i+between(-.06,.08)));
      const base=p.clone().add(radial(phi,s*.10));
      const tip=p.clone().add(d);
      stem(base,tip,s*.008);
      leaf(base,radial(phi,1,.72),s*between(.23,.36));
      leaf(base.clone().lerp(tip,.46),radial(phi+1.65,1,.37),s*between(.14,.21));
      leaf(base.clone().lerp(tip,.56),radial(phi-1.64,1,.45),s*between(.11,.18));
      flower(i===0&&rand()>.38?daisies:sprays,tip,s*between(.057,.10),pick(palette),direction(.82));
    }
  }
  const blush=[0xffa9cb,0xffc5e0,0xffecf3,0xffa79a];
  for(const [loc,from,to,r,count] of [[cottage,-1.34,.041,3.06,12],[tower,-.69,1.16,3.23,16]]){
    for(let i=0;i<count;i++){
      const a=from+(to-from)*i/count;
      const p=loc(a,r+rand()*.13,.006);
      smallClump(p,between(.67,1.15),[cream,blush,ivory,mauve,sky][Math.floor(i/2)%5]);
      if(i%3===1)target(p.clone().add(V(0,.18,0)),.51,.50);
    }
  }
  for(const [x,z,s,palette] of [[-4.30,2.18,1.0,mauve],[-4.58,2.45,.92,ivory],
    [-5.19,2.17,1.05,blush],[-4.91,2.61,.84,sky],[-3.38,2.29,.87,ivory],
    [-3.87,2.16,.74,blush],[-.11,2.10,.69,ivory],[.67,1.96,.53,blush],
    [-.4,2.73,.53,mauve],[.31,2.68,.58,ivory],[1.33,2.62,.56,blush],
    [1.63,2.78,.37,cream],[2.21,2.72,.43,ivory],[5.27,1.98,1.17,cream],
    [5.6,2.24,.95,mauve],[5.21,2.39,.86,sky],[5.19,3.03,1.26,ivory],
    [4.62,3.55,.71,blush],[4.18,4.34,.91,mauve],[-2.11,4.84,.84,cream],
    [-1.85,4.96,.72,mauve],[.56,4.75,.7,sky],[1.14,4.91,.57,ivory]]){
    smallClump(V(x,.009,z),s,palette);
  }
  for(let i=0;i<46;i++){
    const a=-1.49+i*.064;
    if((a>-.704&&a<-.35)||(a>.20&&a<.56))continue;
    const p=V(7.35*sin(a),.006,5.56*cos(a));
    smallClump(p,between(.69,1.21),pick([ivory,cream,mauve,blush,sky]));
    if(i%2===1){
      // Curved sprays spill past the edge, but follow the slope of the cloud.
      const end=V(7.94*sin(a+.012),-.24,6.12*cos(a+.012));
      runners(p,end,8,1.03,pick([blush,mauve,cream]));
      flower(daisies,end,.105,pick(ivory),radial(a,1,.52));
    }
  }
  // Scatter some taller stems through the border for a less manicured silhouette.
  bed(-4.27,1.74,.82,daisies,cream,5);
  bed(-4.83,1.52,.69,hydrangeas,blush,3);
  bed(1.40,1.71,.53,daisies,blush,5);
  bed(2.98,1.79,.62,roses,cream,3);
  bed(-1.51,5.38,.57,daisies,ivory,5);
  bed(.06,5.38,.63,daisies,cream,6);

  // A light trellis to either side of the windows. Limit the vines to the
  // outer wall so they don't enter a room when viewed from inside.
  function trellis(loc,r,a,h,sign,palette){
    let p=loc(a,r,.02);
    const steps=Math.ceil(h/.10);
    for(let i=1;i<=steps;i++){
      const f=i/steps;
      const angle=a+sign*(.042*sin(6.78*f)+.018*sin(14*f));
      const q=loc(angle,r+.03*sin(10*f),h*f);
      stem(p,q,.009);
      leaf(q,radial(angle+(i%2?1.19:-1.19),1,.42),between(.09,.17));
      if(i%3===0){
        const end=q.clone().add(radial(angle+(i%2?.77:-.77),.13,.115));
        branch(q,end,.41,3);
        flower(i%9===0?daisies:sprays,end,.084,pick(palette),radial(angle,1,.19));
      }
      p=q;
    }
  }
  trellis(cottage,2.84,-.948,2.21,1,blush);
  trellis(cottage,2.82,-.079,1.62,-1,ivory);
  trellis(tower,3.132,.47,2.24,-1,cream);
  trellis(tower,3.114,-.43,1.19,1,mauve);
  for(const [a,palette] of [[-.67,blush],[-.4,mauve],[.27,ivory],[.9,mauve]]){
    const start=tower(a,3.81,3.27);
    for(const s of [-1,1]){
      const mid=tower(a+.074*s,4.01,3.34);
      const end=tower(a+.096*s,3.94,3.86);
      runners(start,mid,6,.95,palette);
      runners(mid,end,8,.89,palette);
      smallClump(mid,.71,palette,false);
      flower(daisies,end,.105,pick(palette),radial(a,1,.59));
      if(a>0)raceme(mid,.84,mauve,.88);
    }
  }

  for(const [b,name,shade] of [[leaves,"枝叶",false],[roses,"蔷薇",true],[segments,"花茎",false],
    [sprays,"紫藤",false],[hydrangeas,"绣球花",true],[daisies,"雏菊",true],[pots,"花盆",true]]){
    const material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:!!b.geo.attributes.color});
    const mesh=new THREE.InstancedMesh(b.geo,material,b.transforms.length);
    mesh.name=name;
    b.transforms.forEach((m,i)=>{mesh.setMatrixAt(i,m); mesh.setColorAt(i,b.colors[i]);});
    mesh.receiveShadow=true; mesh.castShadow=shade;
    mesh.computeBoundingSphere();
    garden.add(mesh);
  }
  const shadeGeo=new THREE.CircleGeometry(1,20);
  const rgba=new Float32Array(shadeGeo.attributes.position.count*4);
  rgba[3]=.34;
  shadeGeo.setAttribute("color",new THREE.BufferAttribute(rgba,4));
  const shadows=new THREE.InstancedMesh(shadeGeo,new THREE.MeshBasicMaterial({
    transparent:true,depthWrite:false,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1
  }),shadowList.length);
  shadows.name="花丛投影";
  cursor.rotation.set(-PI/2,0,0);
  shadowList.forEach(([p,r],i)=>{
    cursor.position.copy(p);cursor.scale.setScalar(r);cursor.position.y+=.003;
    cursor.updateMatrix();shadows.setMatrixAt(i,cursor.matrix);
  });
  garden.add(shadows);

  return {flowerTargets,...butterflyGarden(garden,rand)};
}

function butterflyGarden(parent,rand){
  const wingModel=sculpt((vert,face,patch)=>{
    function lobe(outline,origin,tint){
      const v=vert(V(origin[0],0,origin[1]),c(tint));
      const n=outline.length;
      for(let i=0;i<n;i++){
        const [x,z]=outline[i];
        vert(V(x*.86,.024,z*.86),c(0xfff4ed));
        vert(V(x,.04,z),c(0x8f5774));
      }
      for(let i=0;i<n;i++){
        const a=v+1+2*i,b=v+1+2*((i+1)%n);
        face(v,a,b);face(a,b,b+1);face(b+1,a+1,a);
      }
    }
    lobe([[.014,-.14],[.2,-.52],[.34,-.68],[.48,-.55],[.6,-.54],[.73,-.4],[.72,-.20],[.51,.09],[.1,.19]],[.25,-.2],0xd784ee);
    lobe([[.02,-.12],[.45,-.22],[.83,-.1],[.99,.22],[.95,.47],[.74,.45],[.37,.3],[.04,.14]],[.52,.12],0xffda8f);
    patch(5,2,(u,v)=>[V(.03*cos(TAU*u),.03*sin(TAU*u),v*.61-.32),c(0x633858)]);
  });
  const petalModel=sculpt((vert,face,patch)=>{
    patch(3,3,(u,v)=>[V((u-.5)*(.42+.73*sin(2.68*v)),.16*(1-v)+.12*cos(TAU*u),v-.55),c(0xff779a).lerp(c(0xfffaf1),v)]);
  });
  const wingMat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true,emissive:0xffc289,emissiveIntensity:.17});
  const petalMat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true,emissive:0xffad9c,emissiveIntensity:.13});
  const wings=new THREE.InstancedMesh(wingModel,wingMat,32);
  const petals=new THREE.InstancedMesh(petalModel,petalMat,68);
  petals.name="落英"; wings.name="蝴蝶";
  for(const m of [wings,petals]){
    m.frustumCulled=false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    parent.add(m);
  }
  const colors=[0x89cfff,0xffb3d9,0xffdb76,0xc9afff,0xffedbd];
  for(let i=0;i<wings.count;i++)wings.setColorAt(i,c(colors[Math.floor(i/2)%colors.length]));
  for(let i=0;i<petals.count;i++)petals.setColorAt(i,c([0xffffff,0xffcacc,0xffacd6,0xffddae,0xffeaff][i%5]));
  const resting=[[-5.46,1.62,2.8],[.31,1.45,2.28],[4.1,1.47,3.37],[2.81,4.2,2.94],[-.96,1.02,5.32],[-6.7,1.21,-1.69],[3.66,1.44,-4.87]];
  const burst=Array.from({length:petals.count},(_,i)=>({
    a:i*2.4,r:.53+rand()*1.95,h:1.18+rand()*2.35,s:.54+rand()*.54,l:2.04+rand()*1.63
  }));
  let now=0,start=-100;
  const center=V(), body=new THREE.Object3D(), local=new THREE.Matrix4(), out=new THREE.Matrix4();
  function bloom(x,y,z){
    center.set(x,y,z); start=now;
  }
  function update(t,night){
    now=t;
    wingMat.emissiveIntensity=.12+.26*night;
    petalMat.emissiveIntensity=.06+.30*night;
    const time=now-start;
    wings.count=time<4.6?32:resting.length*2;
    petals.count=time<3.72?burst.length:0;
    for(let i=0;i<wings.count/2;i++){
      const theta=t*(.66+.072*i)+i*2.37;
      let turn=theta+PI/2,s=.085+.021*cos(i*4.52);
      if(i<resting.length){
        const [x,y,z]=resting[i];
        body.position.set(x+.68*sin(theta),y+.211*sin(3.7*theta)+.114*cos(theta*2.47),z+.41*cos(theta));
      }else{
        const f=time/4.6,a=i*2.4+1.33*sin(f*2.51);
        turn=a+.35;
        const d=.085+f*5*burst[i].s;
        body.position.set(center.x+sin(a)*d,center.y+f*4.4*burst[i].s+.187*sin(11*f+i),center.z+cos(a)*d);
        s*=1.65*Math.min(1,f*9,(1-f)*3.5);
      }
      body.rotation.set(-.38+.16*sin(theta*3),turn,.27*sin(theta*2),"YXZ");
      body.scale.setScalar(s);
      body.updateMatrix();
      const flap=.54+.61*sin(t*(26.2+i*.42)+i*3.1);
      wings.setMatrixAt(2*i,out.multiplyMatrices(body.matrix,local.makeRotationZ(flap)));
      wings.setMatrixAt(2*i+1,out.multiplyMatrices(body.matrix,local.makeRotationZ(PI-flap)));
    }
    wings.instanceMatrix.needsUpdate=true;
    for(let i=0;i<petals.count;i++){
      const p=burst[i], f=Math.min(1,time/p.l);
      const a=p.a+f*2.97, w=p.r*(1-pow(1-f,2));
      body.position.set(center.x+sin(a)*w,center.y+4*f*(1-f)*p.h-.34*f,center.z+cos(a)*w);
      body.scale.setScalar(.154*p.s*Math.min(1,11*f,(1-f)*3));
      body.rotation.set(p.a+11*f,a*2,sin(a*1.4)*PI);
      body.updateMatrix();
      petals.setMatrixAt(i,body.matrix);
    }
    if(petals.count)petals.instanceMatrix.needsUpdate=true;
  }
  update(0,0);
  return {bloom,update};
}
