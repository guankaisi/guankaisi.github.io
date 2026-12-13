(() => {
  'use strict';
  const args = new URLSearchParams(location.search);
  const name = args.get('scene');
  const refined = args.get('v') !== '1';
  const canvas = document.querySelector('canvas');
  const motion = name === 'motion';
  const studio = name === 'studio';
  const description = motion ? 'Tide heights over twelve hours' :
    (studio ? 'Ceramic coffee cup' : 'Island lighthouse') + '. Drag or use arrow keys to rotate.';
  canvas.setAttribute('aria-label', description);
  document.title = description.split('.')[0] + (refined ? ' · Final' : ' · Draft');

  function stage() {
    const T = THREE;
    const renderer = new T.WebGLRenderer({ canvas, antialias:true, alpha:false });
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(26, 16/9, .08, 80);
    function put(parent, obj, x=0, y=0, z=0) {
      obj.position.set(x,y,z);
      parent.add(obj);
      return obj;
    }
    const group = (...p) => put(p[0], new T.Group(), ...p.slice(1));
    function mesh(parent, geo, mat, ...pos) {
      return put(parent, new T.Mesh(geo, mat), ...pos);
    }
    function texture(w,h,paint) {
      const c = document.createElement('canvas');
      c.width=w; c.height=h;
      paint(c.getContext('2d'),w,h);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
      return t;
    }
    function tube(parent,points,r,mat,n=32,sides=10) {
      const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      return mesh(parent, new T.TubeGeometry(path,n,r,sides), mat);
    }
    function ring(parent,r,y,width,mat,segments=72) {
      const obj=mesh(parent,new T.TorusGeometry(r,width,8,segments),mat,0,y,0);
      obj.rotation.x=Math.PI/2;
      return obj;
    }
    let seed=17391;
    const random = () => (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
    return { T, renderer, scene, camera, put, group, mesh, texture, tube, ring, random };
  }

  const ctx = motion ? null : stage();
  const view = motion ? loopMotion(canvas,refined) :
    studio ? loopStudio(ctx,refined) : loopWeb(ctx,refined);
  let playing = parent===window && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let elapsed=0, previous=null, pending=0, angle=0, drag=null;
  function queue() {
    if (!pending && !document.hidden) pending=requestAnimationFrame(draw);
  }
  function draw(now) {
    pending=0;
    if (playing && previous!==null) elapsed += Math.min(.1,(now-previous)/1000);
    previous=playing ? now : null;
    view(elapsed,angle,playing);
    if (ctx) ctx.renderer.render(ctx.scene,ctx.camera);
    if (playing) queue();
  }
  function resize() {
    const width=Math.max(640,Math.min(1920,16*Math.ceil(canvas.clientWidth*devicePixelRatio/16)));
    if (ctx) ctx.renderer.setSize(width,width*9/16,false);
    else { canvas.width=width; canvas.height=width*9/16; }
    queue();
  }
  function play(active) {
    if (playing===active) return;
    playing=active;
    previous=null;
    if (motion) elapsed=0;
    queue();
  }
  addEventListener('message', ({source,data}) => {
    if (source===parent && data?.type==='loop-motion' && typeof data.active==='boolean')
      play(data.active && drag===null);
  });
  if (!motion) {
    function interact() {
      play(false);
      if (parent!==window) parent.postMessage('loop-drag','*');
    }
    canvas.tabIndex=0;
    canvas.addEventListener('pointerdown',e=>{
      if (e.button!==0 || drag) return;
      interact();
      drag={id:e.pointerId,x:e.clientX};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if (e.pointerId!==drag?.id) return;
      angle+=(e.clientX-drag.x)*Math.PI*1.45/canvas.clientWidth;
      drag.x=e.clientX;
      queue();
    });
    canvas.addEventListener('lostpointercapture',e=>{
      if (e.pointerId===drag?.id) drag=null;
    });
    canvas.addEventListener('keydown',e=>{
      if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
      e.preventDefault();
      interact();
      angle+=e.key==='ArrowLeft'?-.18:.18;
      queue();
    });
    canvas.addEventListener('webglcontextrestored', queue);
  }
  document.addEventListener('visibilitychange',()=>{
    previous=null;
    if (document.hidden) { cancelAnimationFrame(pending); pending=0; }
    else queue();
  });
  addEventListener('resize',resize);
  resize();
})();
