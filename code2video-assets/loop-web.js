function loopWeb({T,scene,camera,renderer,put,group,mesh,texture,tube,ring,random},refined) {
  const tau=Math.PI*2, {sin,cos}=Math;
  camera.position.set(0,6.05,15.55);
  camera.lookAt(0,1.92,0);
  const island=group(scene);
  const sky=texture(1600,900,c=>{
    const g=c.createLinearGradient(0,0,0,392);
    g.addColorStop(0,'#579ed3'); g.addColorStop(.57,'#a4e0e9'); g.addColorStop(1,'#ffebbd');
    c.fillStyle=g; c.fillRect(0,0,1600,900);
    if (!refined) return;
    function polygon(col,points) {
      c.fillStyle=col; c.beginPath();
      for (const p of points) c.lineTo(...p);
      c.closePath(); c.fill();
    }
    const sun=c.createRadialGradient(286,213,50,286,213,245);
    sun.addColorStop(0,'#fff5bfaa'); sun.addColorStop(1,'#ffeeab00');
    c.fillStyle=sun; c.fillRect(0,0,600,500);
    c.fillStyle='#fff9da'; c.beginPath(); c.arc(286,213,57,0,tau); c.fill();
    function cloud(x,y,s) {
      c.save(); c.translate(x,y); c.scale(s,s);
      polygon('#fffbeb',[[-195,0],[-135,-11],[-100,-32],[-65,-34],[-39,-68],
        [-8,-82],[32,-80],[54,-62],[64,-44],[103,-39],[133,-13],[204,-3],[133,4],[-104,6]]);
      polygon('#f6e1cc',[[-139,3],[-64,-8],[-26,-29],[17,-30],[43,-15],[98,-17],[133,-9],[204,-3],[103,6]]);
      polygon('#fff5e1',[[-54,21],[42,12],[177,19],[70,23]]);
      c.restore();
    }
    cloud(82,252,1.24); cloud(430,283,.42); cloud(1460,178,1.33);
    cloud(1155,242,.61); cloud(913,310,.34);
    polygon('#92b8c1',[[0,309],[112,336],[158,330],[249,358],[346,351],[483,391],
      [1102,393],[1244,347],[1333,348],[1452,294],[1512,303],[1600,277],[1600,455],[0,455]]);
    polygon('#6994a7',[[0,344],[132,363],[221,385],[1500,384],[1600,342],[1600,455],[0,455]]);
  });
  scene.background=sky;
  scene.add(new T.HemisphereLight(0xfffaff,0xa6bacb,1.78));
  const sun=put(scene,new T.DirectionalLight(0xffe3ae,2.35),-5,8,4);
  if (refined) {
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:21});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1024,1024);
    sun.shadow.normalBias=.018;
    sun.shadow.bias=-.0004;
    sun.castShadow=true;
  }

  // Coordinates are in world space. Rotate the shoreline with the model, not the swell.
  const sea=new T.ShaderMaterial({
    uniforms:{clock:{value:0},yaw:{value:0}},
    vertexShader:`
      uniform float clock;
      varying vec3 p;
      void main(){
        p=position;
        float a=sin(4.*p.z+1.2*p.x+clock*2.)+.45*cos(7.1*p.z-2.*p.x+clock*3.);
        p.y+=.033*a*smoothstep(-11.,-7.,p.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p;
      uniform float clock, yaw;
      float hash(vec2 a){return fract(sin(dot(a,vec2(31.1,78.233)))*4375.545);}
      void main(){
        vec2 w=p.xz;
        vec2 q=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*w;
        q.y*=1.44;
        float d=length(q)+.14*cos(q.x*4.+q.y*3.)+.11*sin(5.*q.y-q.x);
        vec3 deep=mix(vec3(.125,.61,.74),vec3(.025,.28,.5),smoothstep(-7.,5.,p.z));
        vec3 col=mix(deep,vec3(.075,.79,.76),1.-smoothstep(3.,5.7,d));
        col*=.56+.44*smoothstep(2.85,3.58,d);
        float wave=sin(13.*w.y+2.3*sin(w.x*2.1+w.y*2.)+clock*2.);
        vec2 cell=vec2(2.4*w.x+.3*clock,11.*w.y+.45*clock+.22*sin(4.*w.x));
        cell.x+=hash(vec2(floor(cell.y),.5))*6.;
        float h=hash(floor(cell));
        float dash=1.-smoothstep(.24,.48,length((fract(cell)-.5)*vec2(1.,1.7)));
        float glint=exp(-.56*pow(abs(w.x+3.65-.21*p.z),2.));
        col+=.06*wave+.05*h;
        col=mix(col,vec3(1.,.91,.69),glint*(.22+.66*dash));
        col=mix(col,vec3(.77,.99,1.),dash*smoothstep(.76,1.,h)*(.62+.32*wave));
        float ripple=fract(d*1.75-clock*.44+.08*wave);
        float foam=(1.-smoothstep(.025,.12,ripple))*(1.-smoothstep(3.35,4.5,d));
        col=mix(col,vec3(.83,1.,.96),foam*smoothstep(.12,.62,h+.23));
        gl_FragColor=vec4(mix(col,vec3(.55,.81,.85),1.-smoothstep(-11.,-8.,p.z)),1.);
      }`
  });
  const water=new T.PlaneGeometry(42,20,refined?112:1,refined?96:1);
  water.rotateX(-Math.PI/2); water.translate(0,0,-1);
  mesh(scene,water,refined?sea:new T.MeshBasicMaterial({color:0x358eae}));
  const cache=new Map();
  function paint(color) {
    if (!cache.has(color)) cache.set(color,new T.MeshStandardMaterial({color,flatShading:true}));
    return cache.get(color);
  }
  const red=paint(0xe33524), ivory=paint(0xfff3d8), ink=paint(0x203449), brass=paint(0xe98e34);
  const box=(o,m,x,y,z,w,h,d)=>mesh(o,new T.BoxGeometry(w,h,d),m,x,y,z);
  const cyl=(o,m,x,y,z,t,b,h,n=16)=>mesh(o,new T.CylinderGeometry(t,b,h,n),m,x,y,z);
  const stone=new T.DodecahedronGeometry(1);
  function chunk(o,m,x,y,z,w,h,d) {
    const a=mesh(o,stone,m,x,y,z);
    a.scale.set(w,h,d); a.rotation.set(random()*.4,random()*tau,random()*.5-.25);
    return a;
  }
  if (!refined) {
    cyl(island,paint(0x877e79),0,.46,0,2.85,3.1,1.35,10);
    cyl(island,paint(0x80ad55),0,1.24,0,2.85,2.85,.29,10);
  } else {
    // Broken cliff strata with a shared grass lip.
    const count=23;
    const rim=Array.from({length:count},(_,i)=>{
      const a=i*tau/count, k=.92+.15*random()+.06*sin(3*a);
      return [cos(a)*2.9*k,sin(a)*1.95*k];
    });
    let lower;
    for (const [y,r,palette] of [
      [-.34,1.22,[]],[.53,1.08,[0x33405a,0x465067,0x55566c]],
      [1.16,1,[0x686476,0x706673,0x867771,0x504c5e]],
      [1.36,1.015,[0x639343,0x82a647,0x497a43]],[1.4,.89,[0xa8bc50,0x96b545]]]) {
      const row=rim.map(([x,z])=>[x*r,y-(y===1.4?0:random()*.18),z*r]);
      if (lower) for (let i=0;i<count;i++) {
        const j=(i+1)%count;
        const g=new T.BufferGeometry();
        const faces=[lower[i],row[i],row[j],lower[i],row[j],lower[j]];
        if(y===1.4) faces.push(row[i],[0,1.4,0],row[j]);
        g.setAttribute('position',new T.Float32BufferAttribute(faces.flat(),3));
        g.computeVertexNormals();
        mesh(island,g,paint(palette[Math.floor(random()*palette.length)]));
      }
      lower=row;
    }
    for (let i=0;i<55;i++) {
      const a=i*2.4, size=.17+.62*random(), r=1.02+random()*.22;
      const x=r*cos(a)*3, z=r*sin(a)*2;
      if (z>1.5 && x>-.12 && x<1.12) continue;
      chunk(island,paint([0x37475c,0x595569,0x776a68,0x474d61][i%4]),
        x,.05,z,size,size*(.65+random()),size*.88);
    }
    for (const [x,z,s] of [[-4,.7,.42],[-4.48,.49,.19],[-3.51,1.52,.23],[3.81,-.4,.54],[4.29,-.1,.23],[3.12,2.35,.34],[2.71,2.53,.19]]) {
      chunk(island,paint(0x465265),x,0,z,s*1.18,s,s);
      ring(group(island,x,.038,z),s*1.12,0,.022,paint(0xc1f1e3),14);
    }
    // Timber landing and steps.
    const wood=paint(0xb46a38);
    for (let i=0;i<12;i++) box(island,wood,.43,1.394-Math.min(i,8)*.133,1.46+i*.16,.76,.09,.163);
    for (const x of [.1,.76]) for (const z of [2.66,3.22]) {
      cyl(island,paint(0x75422c),x,.28,z,.052,.061,.74,8);
      cyl(island,ivory,x,.63,z,.055,.055,.072,8);
    }
    for (let i=0;i<10;i++) {
      const t=i/10;
      cyl(island,paint(0xe5c082),.43-.94*t,1.411,1.48-.79*t,.21,.21,.022,8);
    }
    function cottage(x,z,scale,turn) {
      const home=group(island,x,1.38,z);
      home.rotation.y=turn; home.scale.setScalar(scale);
      box(home,ivory,0,.33,0,1.26,.66,.81);
      for (const side of [-1,1]) {
        box(home,red,0,.84,side*.255,1.46,.088,.7).rotation.x=side*.685;
        box(home,ink,side*.4,.38,.419,.235,.29,.032);
        box(home,brass,side*.4,.38,.44,.145,.21,.012);
        box(home,ivory,side*.4,.38,.45,.028,.225,.012);
        box(home,ink,side*.641,.37,0,.03,.29,.24);
      }
      box(home,paint(0x126074),0,.257,.423,.24,.52,.04);
      cyl(home,ivory,0,.65,0,.41,.41,1.254,4).rotation.z=Math.PI/2;
      box(home,ivory,.38,1.03,-.15,.16,.48,.17);
      box(home,ink,.38,1.29,-.15,.22,.08,.23);
    }
    cottage(1.04,.21,1.09,-.27); cottage(1.87,-.72,.67,-.48);
    for (const [x,z,s] of [[-2.21,-.36,1.25],[-1.74,-.87,1.65],[-1.96,.43,.86],
      [2.28,.25,.99],[2.55,-.2,.68],[.08,-1.31,1.21],[1,-1.19,1.48]]) {
      cyl(island,wood,x,1.5,z,.05,.07,.42,7);
      for (let j=0;j<3;j++) cyl(island,paint([0x105449,0x177254,0x308852][j]),
        x,1.49+s*(.28+j*.207),z,0,s*(.29-.042*j),s*.57,8);
    }
    for (let i=0;i<28;i++) {
      const a=i*2.4,x=2.41*cos(a),z=1.5*sin(a);
      if(z>0 && x>-.2 && x<1.1)continue;
      chunk(island,paint(i%3?0x58933b:0xde9c2e),x,1.4,z,.22,.09+.22*random(),.23);
    }
    for (const [x,z] of [[-1.35,1.1],[1.17,1.25]]) {
      const fence=group(island,x,1.4,z); fence.rotation.y=x>0?.42:-.57;
      for(let i=-2;i<=2;i++) box(fence,ivory,i*.26,.14,0,.045,.28,.045);
      box(fence,ivory,0,.19,0,1.1,.052,.042);
    }
  }
  const tower=group(island,-.72,1.39,0);
  const radius=y=>.558-y*.084;
  for (const [a,b,m] of [[0,.87,ivory],[.87,1.51,red],[1.51,2.34,ivory]])
    cyl(tower,m,0,(a+b)/2,0,radius(b),radius(a),b-a,24);
  let glow,beam;
  if (!refined) {
    cyl(tower,paint(0xffd76c),0,2.58,0,.284,.284,.49);
    cyl(tower,red,0,2.99,0,0,.42,.34);
  } else {
    cyl(tower,ink,0,.07,0,.6,.63,.15);
    cyl(tower,ivory,0,.18,0,.55,.6,.095);
    const door=group(tower); door.rotation.y=.38;
    box(door,ink,0,.384,.537,.265,.56,.074);
    box(door,red,0,.36,.583,.196,.474,.023);
    box(door,ink,0,.683,.57,.35,.055,.16);
    for(let i=0;i<6;i++) {
      const face=group(tower); face.rotation.y=i*tau/6-.24;
      for (const y of [.59,1.92]) {
        if(y<1 && i<2)continue;
        box(face,ink,0,y,radius(y),.118,.262,.042);
        box(face,brass,0,y,radius(y)+.023,.065,.177,.012);
        box(face,ivory,0,y-.142,radius(y),.18,.041,.09);
      }
    }
    cyl(tower,red,0,2.292,0,.45,.36,.123);
    cyl(tower,ink,0,2.413,0,.595,.443,.14);
    cyl(tower,ink,0,2.503,0,.606,.606,.057);
    ring(tower,.559,2.756,.021,ink,32);
    for(let i=0;i<16;i++) cyl(tower,ink,.558*cos(i*tau/16),2.64,.558*sin(i*tau/16),.013,.013,.239,5);
    cyl(tower,red,0,2.598,0,.337,.351,.151);
    cyl(tower,new T.MeshBasicMaterial({color:0xffeb87}),0,2.883,0,.287,.287,.45);
    for(let i=0;i<8;i++) cyl(tower,ink,.31*cos(i*tau/8),2.88,.31*sin(i*tau/8),.022,.022,.49,6);
    cyl(tower,ink,0,3.125,0,.406,.413,.063);
    cyl(tower,red,0,3.266,0,.108,.457,.235);
    cyl(tower,ink,0,3.482,0,.022,.044,.224);
    mesh(tower,new T.SphereGeometry(.071,12,8),brass,0,3.397,0);

    // Batch the fixed, opaque scenery into a single flat-shaded draw.
    const positions=[], colors=[], point=new T.Vector3(), fixed=[];
    island.updateMatrixWorld(true);
    island.traverse(o=>{
      if (!o.isMesh || !o.material.isMeshStandardMaterial) return;
      const {index,attributes}=o.geometry, pos=attributes.position, color=o.material.color;
      for (let i=0;i<(index?index.count:pos.count);i++) {
        point.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(o.matrixWorld);
        positions.push(point.x,point.y,point.z);
        colors.push(color.r,color.g,color.b);
      }
      fixed.push(o);
    });
    for (const obj of fixed) obj.removeFromParent();
    const batch=new T.BufferGeometry();
    batch.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    batch.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    batch.computeVertexNormals();
    const model=mesh(island,batch,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));
    model.castShadow=model.receiveShadow=true;

    function lightSprite(map) {
      return put(tower,new T.Sprite(new T.SpriteMaterial({
        map,blending:T.AdditiveBlending,depthWrite:false,depthTest:false
      })),0,2.88,0);
    }
    glow=lightSprite(texture(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'#fffce1'); g.addColorStop(.28,'#ffb32693'); g.addColorStop(1,'#ff980000');
      c.fillStyle=g; c.fillRect(0,0,128,128);
    }));
    beam=lightSprite(texture(512,128,c=>{
      const g=c.createLinearGradient(0,0,512,0);
      g.addColorStop(0,'#ffe881bf'); g.addColorStop(1,'#ffe1a100');
      c.fillStyle=g; c.beginPath(); c.moveTo(0,55); c.lineTo(512,0);
      c.lineTo(512,128); c.lineTo(0,73); c.fill();
    }));
    beam.center.set(0,.5);
  }
  const birds=[];
  if(refined) for(const [x,y,s] of [[2.37,3.86,.83],[3.08,4.16,1.12],[3.73,3.76,.62],[-3.5,3.24,.66]]) {
    const bird=group(scene,x,y,-1);
    bird.scale.setScalar(s);
    for (const sign of [-1,1])
      tube(bird,[[0,0,0],[sign*.118,.086,0],[sign*.25,.082,0]],.018,ink,8,5);
    birds.push({bird,x,y});
  }
  return (time,angle)=>{
    const yaw=angle+.32*sin(time*tau/12);
    if(island.rotation.y!==yaw || time===0) renderer.shadowMap.needsUpdate=true;
    island.rotation.y=yaw;
    if (!refined) return;
    sea.uniforms.clock.value=time; sea.uniforms.yaw.value=yaw;
    const sweep=cos(time*tau/5+yaw);
    beam.material.rotation=sweep<0?Math.PI+.065:-.065;
    beam.scale.set(4.55*Math.abs(sweep),1.13,1);
    beam.material.opacity=Math.abs(sweep)*.91;
    glow.scale.setScalar(1.46+.38*sin(time*tau/2.5));
    birds.forEach(({bird,x,y},i)=>{
      bird.position.set(x+.39*sin(time*.78+i),y+.12*sin(time*1.6+i),-1);
      for (const wing of bird.children) wing.rotation.x=.87*sin(time*4.6+i);
    });
  };
}
