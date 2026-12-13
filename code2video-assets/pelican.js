// The long way home. Coordinates are in metres, time in seconds.
// Local Three.js is the only dependency. All geometry and shading are procedural.
function makeRide(canvas, width, height) {
  const T=THREE, PI=Math.PI, tau=2*PI, {sin,cos,sqrt,pow,abs}=Math;
  const v=(...a)=>new T.Vector3(...a), color=c=>new T.Color(c);
  let seed=9183;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(width,height,false);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,width/height,.05,480);
  function place(parent,o,x=0,y=0,z=0){
    parent.add(o);o.position.set(x,y,z);return o;
  }
  const group=(p,...a)=>place(p,new T.Group(),...a);
  const matte=(c,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color:c,roughness,metalness,side:T.DoubleSide});
  const glow=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
  const unit=new T.SphereGeometry(1,32,20),small=new T.SphereGeometry(1,12,8);
  const up=v(0,1,0);
  function mesh(p,g,m,...a){
    const o=place(p,new T.Mesh(g,m),...a);
    o.castShadow=o.receiveShadow=true;
    return o;
  }
  function oval(p,m,x,y,z,a,b,c,tilt=0,geo=unit){
    const o=mesh(p,geo,m,x,y,z);
    o.scale.set(a,b,c);o.rotation.z=tilt;return o;
  }
  function align(o,a,b){
    const d=v().subVectors(b,a);
    o.scale.y=d.length();
    o.position.lerpVectors(a,b,.5);
    o.quaternion.setFromUnitVectors(up,d.normalize());return o;
  }
  const rod=(p,m,a,b,r,s=r,n=14)=>align(mesh(p,new T.CylinderGeometry(s,r,1,n),m),v(...a),v(...b));
  function bent(p,m,points,r,n=30){
    const curve=new T.CatmullRomCurve3(points.map(a=>v(...a)));
    return mesh(p,new T.TubeGeometry(curve,n,r,9,false),m);
  }
  const ring=(p,m,x,y,z,R,r,n=72)=>mesh(p,new T.TorusGeometry(R,r,10,n),m,x,y,z);
  const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
  // Interpolate an anatomical cross-section along x or y. Duplicate the
  // longitude seam only for UVs, and compute smooth normals across it.
  function loft(p,m,sections,vertical=false,detail=4){
    const pts=[],idx=[],N=36,L=(sections.length-1)*detail;
    const curves=[0,1,2,3].map(k=>new T.CatmullRomCurve3(sections.map((a,i)=>v(i,a[k],0)),false,'catmullrom',.32));
    for(let i=0;i<=L;i++){
      const [x,y,r,w]=curves.map(c=>c.getPoint(i/L).y);
      for(let j=0;j<N;j++){
        const q=tau*j/N,d=cos(q)*r;
        pts.push(x+(vertical?d:0),y+(vertical?0:d),w*sin(q));
        if(i===L)continue;
        const a=i*N+j,b=i*N+(j+1)%N;
        idx.push(a,b,a+N,b,b+N,a+N);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setIndex(idx);g.computeVertexNormals();
    return mesh(p,g,m);
  }
  const rider=group(scene),body=group(rider,-.32,1.45,0);
  const ivory=matte(0xeee9da),white=matte(0xfff9e9),down=matte(0xe5ded0);
  const shadow=matte(0xbabac0),wingTip=matte(0x242933),bill=matte(0xf8a72e,.42);
  const pouch=matte(0xef8d2c),edge=matte(0xffc44d),skin=matte(0xe88634),umber=matte(0x854023);
  // Fine directional grain follows the curvature of the neck and pouch.
  function grain(material,strength,frequency){
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 objectPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nobjectPos=position;');
      shader.fragmentShader='varying vec3 objectPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\nfloat fiber = sin(dot(objectPos,vec3('+frequency+'))+sin(objectPos.x*34.)*1.7+sin(objectPos.z*61.));diffuseColor.rgb *= 1.+fiber*'+strength+';');
    };
    material.customProgramCacheKey=()=>frequency;
  }
  grain(ivory,'.026','96.,42.,108.');
  grain(pouch,'.067','21.,196.,40.');
  loft(body,ivory,[[-.88,.46,.008,.008],[-.63,.40,.15,.16],[-.32,.33,.27,.30],[.04,.31,.31,.36],[.34,.34,.29,.30],[.56,.38,.20,.21],[.65,.43,.03,.04]]);
  loft(body,white,[[.35,.32,.24,.22],[.39,.54,.238,.21],[.29,.70,.21,.185],[.20,.88,.165,.156],[.24,1.09,.144,.13],[.40,1.24,.154,.157],[.54,1.30,.12,.12]],true);
  for(let i=-6;i<=6;i++){
    const feather=oval(body,i%3===0?down:white,-.68,.46,i*.027,.31,.034,.048,-.22,small);
    feather.rotation.y=i*.046;
  }
  const face=group(body,.49,1.245,0);
  oval(face,ivory,0,0,0,.258,.21,.18,.13);
  oval(face,white,.079,.04,0,.187,.144,.169,.03);
  for(let i=0;i<30;i++){
    const z=(rand()-.5)*.21;
    oval(face,i%4===0?down:white,-.16-rand()*.04,.135-3*z*z+rand()*.035,z,.09+rand()*.058,.012,.021,rand()*.36-.13,small);
  }
  // The culmen and the flexible lower mandible have different silhouettes.
  loft(face,pouch,[[.04,-.093,.018,.078],[.18,-.146,.096,.14],[.37,-.202,.123,.145],[.59,-.229,.109,.119],[.86,-.24,.065,.085],[1.06,-.231,.023,.044],[1.14,-.226,.002,.006]]);
  loft(face,bill,[[.115,-.02,.04,.07],[.23,-.04,.063,.119],[.65,-.127,.047,.096],[1.025,-.19,.031,.062],[1.12,-.208,.026,.038],[1.144,-.228,.008,.012]]);
  bent(face,edge,[[.19,.017,0],[.42,-.023,0],[.84,-.131,0],[1.093,-.179,0]],.009);
  bent(face,skin,[[1.07,-.193,0],[1.126,-.20,0],[1.143,-.242,0],[1.123,-.256,0]],.019);
  const pupil=matte(0x111723,.13),iris=matte(0x96bdc3,.26);
  const eyes=[];
  for(const s of [-1,1]){
    const eye=group(face,.12,.046,s*.154); eyes.push(eye);
    eye.scale.set(.84,.82,1);
    oval(eye,skin,.017,-.007,0,.096,.059,.019,-.27);
    oval(eye,umber,0,0,s*.012,.045,.045,.016);
    oval(eye,iris,0,0,s*.021,.035,.035,.013);
    oval(eye,pupil,.005,0,s*.03,.024,.026,.012);
    oval(eye,glow(0xfffeec),.013,.013,s*.042,.006,.006,.003);
    oval(face,umber,.285,-.025,s*.099,.029,.006,.005,-.17);
    bent(face,umber,[[.18,-.086,s*.122],[.36,-.135,s*.138],[.65,-.183,s*.109],[.95,-.218,s*.069],[1.111,-.224,s*.034]],.0055);
    bent(face,edge,[[.18,-.095,s*.124],[.37,-.143,s*.141],[.65,-.192,s*.108],[.95,-.226,s*.069],[1.1,-.232,s*.035]],.006);
    // Layered primaries, coverts, and the wrist resting on the grip.
    oval(body,down,-.06,.409,s*.259,.59,.216,.116,.047);
    for(let row=0;row<4;row++)for(let i=0;i<10;i++){
      const f=i/9, x=-.53+.142*row+.27*f, y=.30+f*.25+.011*row;
      const z=.254+.044*row-.078*(f-.47)**2*4;
      const m=row===0?wingTip:[shadow,ivory,white,down][row===1?0:(i%3+1)];
      oval(body,m,x,y,s*z,.365-.043*row,.044+.006*row,.022,(.52-f)*.50-.13,small);
    }
    oval(body,ivory,.29,.445,s*.331,.283,.145,.076,-.25);
    oval(body,white,.576,.43,s*.315,.30,.093,.071,.14);
    for(let i=0;i<6;i++)oval(body,i%2?down:ivory,.75,.457-i*.015,s*(.30+i*.012),.156-i*.01,.032,.026,-.22,small);
  }
  // Each covert is rooted on the ellipsoid of the folded wing. Small changes
  // in feather tone and pitch break up the smooth contour under grazing light.
  const vane=new T.InstancedMesh(small,matte(0xffffff,.88),720);
  body.add(vane);
  const matrix=new T.Object3D();
  let vi=0;
  for(const s of [-1,1])for(let j=0;j<14;j++)for(let k=0;k<24;k++){
    const f=j/13, u=k/24+.018*rand();
    const a=(f-.49)*2.52, r=sqrt(1-((u-.5)*1.86)**2);
    const x=-.638+.98*u, y=.402+.228*sin(a)*r+.065*x;
    const z=.264+(.117+.079*u)*cos(a)*r;
    matrix.position.set(x,y,s*z);
    matrix.rotation.set(-s*a*.64,s*(.06-.43*u),.16-.3*f+.09*rand());
    matrix.scale.set(.079+.057*(1-u)+.017*rand(),.017+.013*rand(),.009);
    matrix.updateMatrix();
    vane.setMatrixAt(vi,matrix.matrix);
    vane.setColorAt(vi++,color(u<.075?0x36383c:0xfff9e9).multiplyScalar(.67+.23*rand()+.14*f));
  }
  vane.count=vi;vane.receiveShadow=true;
  const teal=matte(0x0d9796,.29,.32),gold=matte(0xd99a4a,.31,.50);
  const steel=matte(0xa5bac4,.26,.57),rubber=matte(0x1b2023,.85),rim=matte(0xe3d2aa,.61),leather=matte(0x7d3b1e,.56);
  const R=.515, wheels=[];
  for(const x of [-.94,.94]){
    const w=group(rider,x,R,0);wheels.push(w);
    ring(w,rubber,0,0,0,.477,.038,96);
    ring(w,rim,0,0,0,.467,.035);
    ring(w,steel,0,0,0,.439,.014);
    ring(w,rubber,0,0,0,.454,.005);
    for(let j=0;j<32;j++){
      const a=j*PI/16,b=a+(j%2?1:-1)*.20;
      rod(w,steel,[.038*cos(b),.038*sin(b),j%2?.038:-.038],[.438*cos(a),.438*sin(a),0],.0026,.0026,5).castShadow=false;
    }
    rod(w,steel,[0,0,-.068],[0,0,.068],.035);
    for(const side of [-1,1])oval(w,gold,0,0,.068*side,.024,.024,.014);
    const fender=mesh(rider,new T.TorusGeometry(.551,.014,8,36,2.03),teal,x,R,0);
    fender.rotation.z=x<0?.74:.48;
    fender.scale.z=3.35;
  }
  const hub=[-.10,.603,0],seat=[-.30,1.355,0],head=[.679,1.345,0],fork=[.749,1.09,0];
  rod(rider,teal,hub,seat,.037);
  rod(rider,teal,seat,head,.032);
  rod(rider,teal,fork,hub,.043);
  rod(rider,teal,head,fork,.046);
  for(const s of [-1,1]){
    const rear=[-.94,R,.062*s];
    rod(rider,teal,rear,seat,.017);
    rod(rider,teal,rear,hub,.019);
    bent(rider,teal,[[.94,R,.061*s],[.85,.625,.073*s],[.797,.84,.069*s],[.749,1.095,.024*s]],.021);
    for(const b of [head,fork])oval(rider,gold,b[0],b[1],0,.049,.017,.049);
  }
  rod(rider,steel,seat,[-.325,1.453,0],.024);
  oval(rider,leather,-.32,1.47,0,.249,.06,.145,.025);
  for(const x of [-.49,-.41,-.28])oval(rider,gold,x,1.46,.138,.008,.008,.006,0,small);
  rod(rider,steel,head,[.597,1.65,0],.024);
  bent(rider,steel,[[.52,1.82,-.371],[.61,1.84,-.175],[.672,1.744,0],[.61,1.84,.175],[.52,1.82,.371]],.015);
  bent(rider,steel,[[.60,1.65,0],[.662,1.674,0],[.672,1.744,0]],.021);
  for(const s of [-1,1]){
    rod(rider,leather,[.574,1.83,s*.24],[.511,1.82,s*.395],.028);
    bent(rider,rubber,[[.553,1.819,s*.235],[.828,1.636,s*.13],[.91,1.297,s*.1],[.743,1.135,s*.045]],.005);
  }
  // Chain pitch circles, cranks and two-link leg rigs.
  ring(rider,rubber,-.10,.603,.103,.154,.011);
  ring(rider,steel,-.94,R,.103,.065,.012);
  rod(rider,rubber,[-.94,R+.065,.103],[-.10,.603+.154,.103],.009);
  rod(rider,rubber,[-.94,R-.065,.103],[-.10,.603-.154,.103],.009);
  const legs=[], crank=group(rider,-.10,.603,0);
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    rod(crank,steel,[0,0,.098],[.149*cos(a),.149*sin(a),.098],.013);
  }
  ring(crank,steel,0,0,.098,.137,.009);
  for(const s of [-1,1]){
    rod(crank,steel,[0,0,.126*s],[s*.267,0,.126*s],.021,.015);
    const shoe=group(rider);
    box(shoe,rubber,0,0,0,.158,.034,.164);
    box(shoe,gold,0,0,s*.08,.119,.014,.008);
    oval(shoe,skin,.006,.055,0,.172,.036,.092,-.065);
    for(let i=-1;i<=1;i++)rod(shoe,bill,[-.085,.076,0],[.158,.032,i*.088],.023,.017);
    const thigh=rod(rider,down,[0,0,0],[0,1,0],.117,.042);
    const haunch=oval(rider,ivory,0,0,0,.125,.33,.107);
    const shin=rod(rider,skin,[0,0,0],[0,1,0],.052,.032);
    const joint=oval(rider,skin,0,0,0,.057,.057,.057);
    legs.push({s,shoe,thigh,shin,joint,haunch});
  }
  const lamp=glow(0xffe9ac);
  rod(rider,steel,[.668,1.361,0],[.826,1.405,0],.016);
  rod(rider,rubber,[.752,1.445,0],[.913,1.445,0],.048,.083);
  oval(rider,lamp,.912,1.445,0,.024,.072,.072);
  oval(rider,glow(0xec4621),-1.439,.778,0,.027,.052,.036);
  const beam=place(rider,new T.SpotLight(0xffe4a8,2.5,5,.52,.7),.964,1.44,0);
  beam.target=group(rider,2.51,0,.18);
  // A sky and an ocean in world space. Ripple normals break up the reflection
  // of the sun, which follows a continuous arc from east to west.
  const uniforms={t:{value:0},sun:{value:v()},day:{value:0},dusk:{value:0},distanceM:{value:0}};
  const dome=new T.Mesh(new T.SphereGeometry(230,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
    uniform float t,day,dusk,distanceM;
    uniform vec3 sun;
    float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
    float noise(vec2 p){
      vec2 f=fract(p),k=f*f*(3.-2.*f),i=floor(p);
      return mix(mix(hash(i),hash(i+vec2(1,0)),k.x),mix(hash(i+vec2(0,1)),hash(i+1.),k.x),k.y);
    }
    float fbm(vec2 p){
      return .53*noise(p)+.28*noise(p*2.13)+.13*noise(p*4.6)+.06*noise(p*9.5);
    }
    void main(){
      vec3 d=normalize(ray);
      float x=d.x/max(.5,-d.z),h=d.y;
      vec3 horizon=mix(vec3(.18,.25,.395),vec3(.81,.92,.955),day);
      vec3 top=mix(vec3(.015,.043,.119),vec3(.135,.48,.75),day);
      horizon=mix(horizon,vec3(1.,.60,.304),dusk);
      top=mix(top,vec3(.30,.247,.452),dusk*.77);
      vec3 sky=mix(horizon,top,smoothstep(-.06,.34,h));
      vec2 p=vec2(x,h);
      vec2 star=p*148.;
      sky+=vec3(.84,.91,1.)*(1.-day)*(1.-dusk)*smoothstep(.025,.18,h)*step(.98,hash(floor(star)))*(1.-smoothstep(.03,.18,length(fract(star)-.5)));
      float sd=length(d-sun), nearSun=exp(-sd*5.);
      float cloud=fbm(vec2(x*3.5+t*.041,h*19.)+fbm(p*7.)*.85);
      vec3 cloudColor=mix(vec3(.17,.196,.30),vec3(.99,.984,.94),day);
      cloudColor=mix(cloudColor,vec3(1.,.67,.49),dusk);
      sky=mix(sky,cloudColor,smoothstep(.48,.77,cloud)*smoothstep(.0,.11,h)*.82);
      sky+=vec3(1.,.68,.29)*nearSun*(.52*dusk+.22*day);
      sky+=vec3(1.,.84,.56)*exp(-sd*38.)*.55;
      sky=mix(sky,vec3(1.,.985,.81),1.-smoothstep(.019,.021,sd));
      float land=.004+.082*pow(fbm(vec2(x*6.+distanceM*.009,12.)),2.)-.026*cos(x*7.+t*.05);
      float shore=.002+.029*fbm(vec2(x*11.+distanceM*.012,1.3))-.017*cos(x*12.+t*.22);
      if(h<land)sky=mix(horizon,top,.44)*.82;
      if(h<shore)sky=mix(top,vec3(.08,.126,.16),.55)*.9;
      if(h<max(shore,land)&&h>-.004){
        vec2 q=vec2(x+distanceM*.002,h)*310.;
        sky+=vec3(1.,.65,.26)*(1.-day)*step(.94,hash(floor(q)))*(1.-smoothstep(.07,.42,length(fract(q)-.5)));
      }
      if(h<-.004){
        vec2 pos=vec2(distanceM,0.)+d.xz*(cameraPosition.y+1.45)/(-h);
        vec2 w=pos*vec2(.87,6.)+vec2(t*.45,t*1.3);
        float n=fbm(w)+.18*noise(w*2.5);
        float glint=exp(-abs(d.x-sun.x)*13./(1.+abs(h)*6.))*smoothstep(-.18,-.018,-sun.y*.22);
        vec3 sea=mix(vec3(.013,.065,.137),vec3(.014,.365,.485),day);
        sea=mix(sea,vec3(.34,.244,.315),dusk*.68);
        sea=mix(sea,horizon,.42*exp(h*18.));
        sea+=(n-.5)*vec3(.29,.42,.465)*(.45+day*.55);
        sea+=vec3(1.,.76,.45)*glint*(.17+1.2*smoothstep(.59,.86,n))*smoothstep(-.11,.02,sun.y);
        sky=sea+vec3(.66,.88,.96)*day*smoothstep(.82,.94,n);
      }
      gl_FragColor=vec4(sky,1.);
    }`
  }));
  dome.renderOrder=-10;scene.add(dome);
  // Textured asphalt, white edge line and flecks in the shoulder.
  const surface=document.createElement('canvas');surface.width=surface.height=768;
  const ctx=surface.getContext('2d');
  ctx.fillStyle='#858480';ctx.fillRect(0,0,768,768);
  for(let i=0;i<102000;i++){
    const c=rand()>.55?'255,245,222':'20,24,34';
    ctx.fillStyle='rgba('+c+','+rand()*.46+')';
    ctx.fillRect(rand()*768,rand()*768,rand()*3,rand()*2);
  }
  const asphaltMap=new T.CanvasTexture(surface);
  asphaltMap.colorSpace=T.SRGBColorSpace;
  asphaltMap.wrapS=asphaltMap.wrapT=T.RepeatWrapping;
  asphaltMap.repeat.set(9,3);asphaltMap.anisotropy=4;
  const asphalt=matte(0xc3c1c1,.9);asphalt.map=asphaltMap;
  const road=mesh(scene,new T.PlaneGeometry(36,12),asphalt,0,0,3.84);
  road.rotation.x=-PI/2;road.castShadow=false;
  const stripe=matte(0xe5dcc1);
  box(scene,stripe,0,.001,-1.29,36,.002,.056).castShadow=false;
  const wood=matte(0x8b6748),woodTop=matte(0xbe9c75);
  const rail=group(scene);
  for(let j=-6;j<=6;j++){
    box(rail,wood,j*2.6,.317,-2.11,.105,.68,.118);
    box(rail,woodTop,j*2.6,.65,-2.11,.11,.025,.121);
    oval(rail,steel,j*2.6,.49,-2.036,.018,.018,.011,0,small);
  }
  for(const y of [.25,.496])box(scene,wood,0,y,-2.172,34,.066,.041);
  box(scene,woodTop,0,.533,-2.171,34,.011,.05);
  // A strip of wind-bent dune grass, built in one draw call.
  const vertices=[],tints=[];
  for(let i=0;i<2600;i++){
    const x=rand()*8-4,z=-1.57-rand()*.55,h=(.045+pow(rand(),3)*.36)*(.81+.35*sin(x*3.8)),w=.005+rand()*.014;
    const c=color([0x948341,0x8c9b50,0x797542,0xdaba6a,0x9ba356][i%5]);
    vertices.push(x-w,0,z,x+w,0,z,x+h*(rand()-.38),h,z+.03);
    for(const f of [.47,.67,1.38])tints.push(c.r*f,c.g*f,c.b*f);
  }
  const blades=new T.BufferGeometry();
  blades.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  blades.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  blades.computeVertexNormals();
  const grass=group(scene),grassMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(let j=-1;j<=2;j++)mesh(grass,blades,grassMat,j*8,0,0).castShadow=false;
  // Pools of contact shadow keep the tires grounded even under diffuse skies.
  function featheredTexture(){
    const c=document.createElement('canvas');c.width=c.height=128;
    const a=c.getContext('2d'),g=a.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'white');g.addColorStop(.45,'rgba(255,255,255,.39)');g.addColorStop(1,'rgba(255,255,255,0)');
    a.fillStyle=g;a.fillRect(0,0,128,128);return new T.CanvasTexture(c);
  }
  const bloom=featheredTexture();
  for(const x of [-.94,0,.94]){
    const m=new T.MeshBasicMaterial({color:0x070914,transparent:true,opacity:x?.85:.29,map:bloom,depthWrite:false});
    const o=mesh(rider,new T.PlaneGeometry(x?.42:3.1,x?.19:1.05),m,x,.004,0);
    o.rotation.x=-PI/2;o.castShadow=false;
  }
  const halo=place(rider,new T.Sprite(new T.SpriteMaterial({map:bloom,color:0xffce73,transparent:true,blending:T.AdditiveBlending,depthWrite:false})),.939,1.445,.035);
  halo.scale.setScalar(.58);
  const hemi=place(scene,new T.HemisphereLight(0xc5e1ff,0x73533c,1.3));
  const key=place(scene,new T.DirectionalLight(0xfff1d2,2.5),4,5,4);
  key.castShadow=true;key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-3.4,right:3.4,bottom:-3,top:3.4,near:.2,far:17});
  key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.006;key.shadow.bias=-.00018;
  const rimLight=place(scene,new T.DirectionalLight(0xffcf88,2),-2,3,-4);
  const nightFill=place(scene,new T.DirectionalLight(0x81b2ff,1.2),-2,4,4);
  const smooth=(a,b,x)=>{const u=T.MathUtils.clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
  return function draw(t){
    const u=t/20,phase=tau*(.82*t+.045*sin(t*1.75));
    const d=phase*R*1.775, bob=.018*sin(2*phase+.4);
    const day=smooth(.05,.43,u)*(1-smooth(.6,.932,u));
    const dusk=Math.exp(-(((u-.232)/.103)**2))+Math.exp(-(((u-.77)/.106)**2));
    uniforms.day.value=day;uniforms.dusk.value=dusk;
    uniforms.t.value=t;uniforms.distanceM.value=d;
    const sunY=.286*cos((u-.5)*5.87);
    uniforms.sun.value.set(.365*sin((u-.5)*4.2),sunY,-1).normalize();
    key.position.set((u-.5)*12,1.4+day*5,2.75);
    key.color.copy(color(0xfff1cf)).lerp(color(0xff9752),dusk);
    key.intensity=day*2.15+dusk*1.52;
    hemi.color.copy(color(0x7996dc)).lerp(color(0xe3f1ff),day);
    hemi.intensity=.48+day*1.42+dusk*.35;
    rimLight.color.copy(color(0x83b9ff)).lerp(color(0xffe5a4),day).lerp(color(0xff8c38),dusk);
    rimLight.position.set((u-.5)*6,1.75+day*2,-4);
    rimLight.intensity=1.6+3.1*dusk;
    nightFill.intensity=.93*(1-day);
    beam.intensity=9*(1-day);halo.material.opacity=.84*(1-day);
    lamp.color.copy(color(0xffefa4)).lerp(color(0xa9b6b9),day);
    asphaltMap.offset.x=d/4;
    grass.position.x=-(d%8);rail.position.x=-(d%2.6);
    for(const w of wheels)w.rotation.z=-d/R;
    crank.rotation.z=-phase;
    body.position.y=1.45+bob;body.rotation.z=.019*sin(phase);
    body.rotation.x=.044*sin(phase+.31);
    face.rotation.z=-.015+.034*sin(phase+.45)+.05*sin(t*1.21);
    face.rotation.y=.06*sin(t*1.6)-.17*Math.exp(-(((t-9.5)/.83)**2));
    for(const eye of eyes)eye.scale.y=.82-.75*pow(Math.max(0,cos(t*1.67-1.7)),146);
    for(const {s,shoe,thigh,shin,joint,haunch} of legs){
      shoe.position.set(hub[0]+s*.267*cos(phase),hub[1]-s*.267*sin(phase),s*.224);
      shoe.rotation.z=s*.14*sin(phase+.83);
      const hip=v(-.26,1.587+bob,s*.216);
      const ankle=v(-.093,.069,0).applyQuaternion(shoe.quaternion).add(shoe.position);
      const mid=hip.clone().lerp(ankle,.49),delta=ankle.clone().sub(hip);
      const l=sqrt(Math.max(.001,.634**2-delta.lengthSq()/4));
      const hock=mid.addScaledVector(v(delta.y,-delta.x,0).normalize(),l);
      align(thigh,hip,hock);align(shin,hock,ankle);joint.position.copy(hock);
      haunch.position.lerpVectors(hip,hock,.31);
      haunch.quaternion.copy(thigh.quaternion);
    }
    const angle=.146*sin(t*.34-.6)+.105,dist=7.19+.22*cos(.63*t);
    camera.position.set(sin(angle)*dist,1.22+.18*sin(.48*t),cos(angle)*dist);
    camera.lookAt(.13,1.454,.0);
    dome.position.copy(camera.position);
    renderer.render(scene,camera);
  };
}
