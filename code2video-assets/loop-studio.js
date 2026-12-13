function loopStudio({T,scene,camera,mesh,put,group,texture,ring,tube,random},refined) {
  const {sin,cos,PI}=Math, tau=2*PI;
  const distance=8.65, focus=.695;
  camera.fov=23;
  camera.updateProjectionMatrix();
  const set=group(scene,-.12,0,0);
  const piece=group(set);
  function turntable(time,angle) {
    const phase=time*tau/10;
    const tilt=.45+.056*sin(phase);
    camera.position.set(0,focus+distance*sin(tilt),distance*cos(tilt));
    camera.lookAt(0,focus,0);
    piece.rotation.y=angle-.16+.57*sin(phase);
  }
  const standard=(color,opts)=>new T.MeshStandardMaterial({color,...opts});
  function lathe(parent,profile,material,segments=128) {
    return mesh(parent,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),segments,PI),material);
  }
  function horizontal(parent,w,h,y,material,x=0,z=0) {
    const o=mesh(parent,new T.PlaneGeometry(w,h),material,x,y,z);
    o.rotation.x=-PI/2;
    return o;
  }
  function dot(c,x,y,r,color) {
    c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle=color; c.fill();
  }
  function gradient(c,stops) {
    for(const [p,v] of stops) c.addColorStop(p,v);
    return c;
  }

  // Long growth rings, fine pores and a diagonal band of window light.
  const walnut=texture(1536,1536,(c,w,h)=>{
    const pixels=c.createImageData(w,h), data=pixels.data;
    const rows=Array.from({length:h*2},()=>random()-.5);
    for(let x=0;x<w;x++) {
      const shift=5*sin(.012*x)+2*sin(.026*x)+.35*sin(.16*x);
      for(let y=0;y<h;y++) {
        const b=y+shift+5*sin(.021*y+.015*x)+1.7*cos(.055*y-.009*x);
        const grain=b+1.9*sin(.16*b)+.33*sin(.7*b);
        const cut=sin(.56*grain);
        const pores=rows[Math.floor(grain)+500];
        const k=1+.055*sin(.054*b)+.036*cos(.2*b)+.052*cut-.091*cut**8+
          .112*pores+.052*(random()-.5);
        const i=4*(y*w+x);
        data[i]=173*k; data[i+1]=103*k; data[i+2]=56*k; data[i+3]=255;
      }
    }
    c.putImageData(pixels,0,0);
    c.fillStyle=gradient(c.createLinearGradient(450,650,1020,905),
      [[0,'#27102088'],[.16,'#41242044'],[.24,'#ffd28315'],[.63,'#ffbd6808'],[.71,'#411c1840'],[.78,'#ffc97422'],[1,'#25141d85']]);
    c.fillRect(0,0,w,h);
    c.fillStyle=gradient(c.createLinearGradient(0,400,0,900),
      [[0,'#241320ae'],[.65,'#47211700'],[1,'#120a0600']]);
    c.fillRect(0,0,w,h);
  });
  walnut.wrapS=walnut.wrapT=T.RepeatWrapping;
  walnut.repeat.set(3,3);
  walnut.center.set(.5,.5);
  walnut.rotation=-.23;
  horizontal(scene,34,34,0,standard(0xffffff,{map:walnut,roughness:.52}));
  scene.add(new T.HemisphereLight(0xfff9f4,0xe9ad7f,refined?.34:1.9));
  put(scene,new T.DirectionalLight(0xffebce,refined?1.68:1.32),-4,6,2);
  if (!refined) {
    lathe(piece,[[0,.28],[1.04,.28],[1.04,1.84],[.94,1.84],[.94,.41],[0,.41]],
      standard(0xece8e2,{roughness:1,flatShading:true}),24);
    return turntable;
  }

  // Linear HDR panorama of two strip boxes, a large divided window and bounce cards.
  const w=256,h=128, hdr=new Uint16Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const u=x/w,v=y/h;
    const box=(l,r,b,t)=>u>l && u<r && v>b && v<t;
    let k=v<.5?.095:.28;
    if (box(.793,.934,.48,.815) && Math.abs(u-.862)>.005 && Math.abs(v-.67)>.008) k=5.8;
    if (box(.556,.578,.51,.735) || box(.115,.164,.55,.71)) k=4.4;
    if (box(.27,.43,.72,.775)) k=2.8;
    if (box(.68,.767,.45,.68)) k=.035;
    const i=(y*w+x)*4;
    hdr[i]=T.DataUtils.toHalfFloat(k);
    hdr[i+1]=T.DataUtils.toHalfFloat(k*(v<.5?.61:.965));
    hdr[i+2]=T.DataUtils.toHalfFloat(k*(v<.5?.42:.91));
    hdr[i+3]=T.DataUtils.toHalfFloat(1);
  }
  const room=new T.DataTexture(hdr,w,h,T.RGBAFormat,T.HalfFloatType);
  room.mapping=T.EquirectangularReflectionMapping;
  room.needsUpdate=true;
  scene.environment=room;
  put(scene,new T.DirectionalLight(0xd7ecff,.67),3,2,-4);

  const shade=texture(256,256,c=>{
    c.fillStyle=gradient(c.createRadialGradient(128,128,0,128,128,128),
      [[0,'#1a0905'],[.47,'#230e0bd9'],[.73,'#2d120e5c'],[1,'#2d140c00']]);
    c.fillRect(0,0,256,256);
  });
  function contactShadow(parent,x,z,y,rx,rz,opacity) {
    return horizontal(parent,rx*2,rz*2,y,new T.MeshBasicMaterial({
      map:shade,transparent:true,depthWrite:false,opacity
    }),x,z);
  }
  contactShadow(set,.32,-.24,.003,2.45,2.14,.78);
  contactShadow(set,0,0,.006,1.82,1.82,.96);
  const glaze={roughness:.245,clearcoat:.83,clearcoatRoughness:.145};
  const porcelain=new T.MeshPhysicalMaterial({color:0xfff6df,...glaze});
  const cobalt=new T.MeshPhysicalMaterial({color:0x103d72,...glaze});
  const gilding=standard(0xf2b653,{metalness:.79,roughness:.23});
  const plate=lathe(set,[[0,.045],[1.12,.045],[1.16,.003],[1.21,.003],[1.23,.037],
    [1.48,.071],[1.78,.137],[1.923,.206],[1.946,.244],[1.933,.272],[1.905,.278],
    [1.87,.266],[1.73,.224],[1.54,.194],[1.23,.168],[.87,.164],[.78,.143],[0,.143]],porcelain);
  ring(plate,1.922,.276,.012,gilding,144);
  ring(plate,1.845,.261,.027,cobalt,144);
  ring(plate,1.755,.235,.009,cobalt,144);
  ring(plate,.856,.166,.009,gilding);
  contactShadow(set,.115,-.04,.196,1.38,1.27,.52);
  contactShadow(set,0,0,.174,.94,.94,.94);
  contactShadow(piece,1.37,-.12,.219,.72,.37,.26);

  // Paint around the unwrapped bowl. A half-turn keeps the UV seam at the back.
  const faience=texture(2048,512,(c,w,h)=>{
    c.fillStyle='#fff6df'; c.fillRect(0,0,w,h);
    const blue='#103963', teal='#14758b';
    for(const [y,d,color] of [[24,6,blue],[39,13,blue],[60,3,teal],[384,5,teal],[398,29,blue],[436,5,blue]]) {
      c.fillStyle=color; c.fillRect(0,y,w,d);
    }
    function leaf(x,y,a,length,width,color) {
      c.save(); c.translate(x,y); c.rotate(a);
      c.fillStyle=color; c.beginPath(); c.moveTo(0,0);
      c.bezierCurveTo(-width,-length*.46,-width*.32,-length*.74,0,-length);
      c.bezierCurveTo(width*.8,-length*.66,width,-length*.17,0,0);
      c.fill();
      c.strokeStyle='#fffbdf88'; c.lineWidth=2; c.beginPath();
      c.moveTo(0,-4); c.lineTo(0,-length*.79); c.stroke();
      c.restore();
    }
    for(let i=0;i<=8;i++) {
      c.save(); c.translate(i*256,198);
      c.lineWidth=7; c.strokeStyle=blue; c.beginPath(); c.moveTo(0,0);
      c.bezierCurveTo(-41,108,137,192,146,82);
      c.bezierCurveTo(151,22,86,37,105,80); c.stroke();
      for(let j=0;j<9;j++) leaf(0,0,j*tau/9,88+random()*18,27,j%3?blue:teal);
      dot(c,0,0,33,'#fff1c6'); dot(c,0,0,23,'#c98433'); dot(c,-2,0,11,blue);
      leaf(29,103,-1.85,113,38,teal); leaf(48,119,-2.61,72,28,blue);
      leaf(104,-92,2.17,62,23,teal);
      for(let j=0;j<3;j++) dot(c,99+j*22,-107+7*cos(j*3),7,'#b67829');
      for(let j=0;j<8;j++) dot(c,j*32,214,4.7,'#ffcb6b');
      c.restore();
    }
    for(let i=0;i<2400;i++) dot(c,random()*w,random()*h,random()*1.4,'#59300c29');
  });
  const outer=[[0,.178],[.51,.178],[.54,.145],[.637,.145],[.656,.177],[.655,.238],
    [.682,.264],[.76,.305],[.85,.38],[.94,.49],[1.012,.628],[1.073,.801],
    [1.115,.99],[1.148,1.22],[1.164,1.49],[1.175,1.745],[1.19,1.805],[1.185,1.835]];
  const profile=outer.concat([[1.166,1.851],[1.14,1.851],[1.12,1.836],[1.114,1.79],
    [1.095,1.49],[1.076,1.22],[1.045,1],[.98,.73],[.86,.51],[.68,.385],[.54,.33],[0,.33]]);
  const body=lathe(piece,profile,new T.MeshPhysicalMaterial({map:faience,...glaze}));
  const uv=body.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) {
    const row=i%profile.length;
    uv.setY(i,row<outer.length ? Math.max(.01,(profile[row][1]-.22)/1.63) : .996);
  }
  ring(piece,1.155,1.849,.012,gilding,144);
  ring(piece,.647,.23,.014,cobalt);
  const handlePath=[[1.106,1.452,0],[1.305,1.493,0],[1.617,1.593,0],
    [1.875,1.512,0],[1.975,1.307,0],[1.9,1.027,0],[1.676,.794,0],[1.31,.65,0],[.967,.61,0]];
  tube(piece,handlePath,.111,porcelain,84,24);
  tube(piece,handlePath.map(([x,y])=>[x,y,.109]),.014,cobalt,84);
  for(const [x,y] of [[1.16,1.45],[1.04,.626]]) {
    const join=mesh(piece,new T.SphereGeometry(1,32,18),porcelain,x,y,0);
    join.scale.set(.158,.161,.146);
  }

  const crema=texture(768,768,c=>{
    c.fillStyle=gradient(c.createRadialGradient(352,365,40,384,384,384),
      [[0,'#8a390d'],[.7,'#a44710'],[.83,'#ba5b1e'],[.934,'#de8c3a'],[.972,'#f1b868'],[1,'#5a220b']]);
    c.fillRect(0,0,768,768);
    for(let i=0;i<4600;i++) {
      const a=random()*tau, r=374-147*random()**3;
      dot(c,384+r*cos(a),384+r*sin(a),.4+random()**4*3.8,i%3?'#71270b59':'#fff5b87d');
    }
    c.translate(384,383); c.rotate(-.44);
    // Stacked lobes of a poured rosetta, finished with a single pull-through.
    for(let i=0;i<8;i++) {
      const y=227-i*45, span=221-5.7*(i-2)**2;
      for(const side of [-1,1]) {
        c.save(); c.translate(0,y); c.scale(side,1);
        c.fillStyle=i%2?'#fff5d8':'#ffebbd';
        c.beginPath(); c.moveTo(0,0);
        c.bezierCurveTo(.5*span,-5,span*1.14,-71,span,-163+i*9);
        c.bezierCurveTo(.75*span,-55,.44*span,-131,0,-20); c.fill();
        c.restore();
      }
    }
    c.fillStyle='#fff8df'; c.beginPath(); c.moveTo(0,-87);
    c.bezierCurveTo(-179,-210,-60,-270,0,-212);
    c.bezierCurveTo(72,-276,151,-204,0,-87); c.fill();
    c.beginPath(); c.moveTo(-12,-160); c.quadraticCurveTo(-18,42,2,285);
    c.quadraticCurveTo(17,26,12,-160); c.fill();
  });
  const coffee=mesh(piece,new T.CircleGeometry(1.115,128),
    new T.MeshPhysicalMaterial({map:crema,roughness:.24,clearcoat:.37,clearcoatRoughness:.21}),0,1.706,0);
  coffee.rotation.x=-PI/2;
  ring(piece,1.099,1.707,.012,standard(0x8e451a,{roughness:.18}),128);

  const roast=standard(0x4b2010,{roughness:.42}), groove=standard(0x190a06);
  for (const [x,z,a] of [[2.26,1.1,.8],[2.54,.85,-.27],[2.28,.57,1.8],
    [-2.58,-.98,.62],[-2.32,-1.39,2.52],[-2.79,-1.3,1.52]]) {
    const bean=group(scene,x,.086,z);
    bean.rotation.y=a;
    contactShadow(bean,.044,-.02,-.078,.252,.153,.94);
    for(const sign of [-1,1]){
      const half=mesh(bean,new T.SphereGeometry(1,22,12),roast,0,0,.042*sign);
      half.scale.set(.157,.086,.069);
      half.rotation.z=.11*sign;
    }
    tube(bean,[[-.14,.033,0],[-.06,.071,-.01],[.064,.073,.01],[.14,.033,0]],.012,groove,16);
  }
  return turntable;
}
