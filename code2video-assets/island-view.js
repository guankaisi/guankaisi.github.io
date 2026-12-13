// Shared lighting, water and controls for the two versions of the island.
(() => {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0005;
  sun.intensity = 2.8;
  island.traverse(object => {
    if (object.isMesh) object.castShadow = object.receiveShadow = true;
  });

  const sky = document.createElement('canvas');
  sky.width = 2;
  sky.height = 256;
  const context = sky.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, 156);
  gradient.addColorStop(0, '#75bfea');
  gradient.addColorStop(.6, '#d6efef');
  gradient.addColorStop(1, '#fff0cd');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 2, 256);
  scene.background = new THREE.CanvasTexture(sky);
  scene.fog = new THREE.Fog(0xd6efef, 15, 44);

  // Low, faceted waves. Keep the waterline and camera identical to the example.
  const surface = new THREE.PlaneGeometry(64, 44, 96, 88);
  const vertices = surface.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i);
    const angle = x * 39.43 + y * 17.92;
    vertices.setXYZ(i, x + .21 * Math.sin(angle), y + .13 * Math.cos(angle),
      .045 * Math.sin(x * 2 + y * 3) + .035 * Math.sin(angle * 3.2));
  }
  surface.computeVertexNormals();
  sea.geometry.dispose();
  sea.geometry = surface;
  sea.position.z = -10;
  sea.material.color.setHex(0x1197b7);
  sea.material.roughness = .42;
  sea.receiveShadow = true;

  const cloudMaterial = flat(0xc9d6de);
  cloudMaterial.emissive.setHex(0x94acbf);
  const cloudShape = new THREE.DodecahedronGeometry(1);
  for (const [x,y,z] of [[-8,4.9,-9],[10,4.1,-12],[-14,3.2,-17]]) {
    for (const [dx,dy,size] of [[-2,0,.7],[0,.3,1],[1.8,0,.58]]) {
      const cloud = new THREE.Mesh(cloudShape, cloudMaterial);
      cloud.position.set(x + dx, y + dy, z);
      cloud.scale.set(2.2 * size, .78 * size, .86 * size);
      scene.add(cloud);
    }
  }

  const canvas = renderer.domElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let spinning = !reduce && parent === window;
  let dragX = null;
  let previous = 0, request = 0;
  island.rotation.y = .4;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Rotate island by dragging or pressing the left and right arrows');

  function draw(now) {
    if (spinning && previous && dragX === null) {
      island.rotation.y += Math.min(50, now - previous) * .0004;
    }
    previous = now;
    renderer.render(scene, camera);
    request = spinning ? requestAnimationFrame(draw) : 0;
  }

  function refresh() {
    if (!request) request = requestAnimationFrame(draw);
  }

  function interact() {
    if (parent !== window) parent.postMessage('island-drag', '*');
  }
  canvas.addEventListener('pointerdown', event => {
    interact();
    dragX = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (dragX === null) return;
    island.rotation.y += (event.clientX - dragX) * .012;
    dragX = event.clientX;
    refresh();
  });
  canvas.addEventListener('lostpointercapture', () => { dragX = null; });
  canvas.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    interact();
    island.rotation.y += event.key === 'ArrowLeft' ? -.2 : .2;
    refresh();
  });
  addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'island-motion') return;
    spinning = event.data.active && !reduce;
    previous = 0;
    refresh();
  });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    refresh();
  });
  refresh();
})();
