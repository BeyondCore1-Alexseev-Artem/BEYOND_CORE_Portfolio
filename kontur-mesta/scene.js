import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

function stoneTexture() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const ctx = tile.getContext('2d');
  const pixels = ctx.createImageData(256, 256);
  let seed = 25;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      seed = (1664525 * seed + 1013904223) >>> 0;
      const grain = seed / 4294967296;
      const ripples = Math.sin(y * .39 + Math.sin(x * .042) * 1.4) * 7
        + Math.sin(y * .13 + x * .027) * 8 + Math.cos(y * .91 + x * .015) * 3;
      const shade = Math.round(ripples + grain * 17 - (grain > .985 ? 45 : 0));
      const i = (y * 256 + x) * 4;
      pixels.data.set([208 + shade, 190 + shade, 158 + shade, 255], i);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(tile);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function mountVilla() {
  const container = document.querySelector('#scene');
  const frame = container.closest('.scene-wrap');
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.replaceChildren(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, .2, 160);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 2.4, 1.6);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * .24;
  controls.maxPolarAngle = Math.PI * .49;
  controls.autoRotateSpeed = .36;
  renderer.domElement.style.touchAction = 'pan-y';

  const hemisphere = new THREE.HemisphereLight('#d5e5f4', '#81885e', 2.15);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight('#fff0ce', 3.35);
  sun.position.set(-15, 23, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {left: -23, right: 23, top: 23, bottom: -23});
  sun.shadow.normalBias = .045;
  sun.shadow.bias = -.00012;
  scene.add(sun);

  const stoneMap = stoneTexture();
  const material = (color, roughness = .78, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, ...extra});
  const stone = material('#fff9ec', .83, {map: stoneMap});
  const trim = material('#b4a28a', .8, {map: stoneMap});
  const bronze = material('#42392b', .53, {metalness: .36});
  const oak = material('#715437');
  const linen = material('#ece0c8');
  const gravel = material('#6b6d59');
  const interior = material('#9e8062');
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#b7d9de', roughness: .16, metalness: .48,
    transparent: true, opacity: .31, depthWrite: false, clearcoat: 1
  });
  const lampMaterial = material('#f7d39a', .6, {emissive: '#ffb66d', emissiveIntensity: .22});
  const water = new THREE.MeshPhongMaterial({
    color: '#298e83', specular: '#b8e3f0', shininess: 110, transparent: true, opacity: .91
  });
  const unit = new THREE.BoxGeometry(1, 1, 1);

  function box(width, height, depth, x, y, z, surface, casts = true) {
    const mesh = new THREE.Mesh(unit, surface);
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    mesh.castShadow = casts;
    mesh.receiveShadow = !surface.transparent;
    scene.add(mesh);
    return mesh;
  }

  function slab(width, depth, x, y, z, height = .46) {
    box(width, height, depth, x, y, z, stone);
    box(width - .05, .06, depth - .05, x, y - height / 2 - .03, z, trim);
  }

  function glazing(x, z, width, deep, y, height, divisions) {
    const front = z + deep / 2;
    const back = z - deep / 2;
    const right = x + width / 2;
    const left = x - width / 2;
    const center = y + height / 2;
    for (const edge of [front, back]) {
      box(width, height - .04, .035, x, center, edge, glass, false);
      for (let index = 0; index <= divisions; index++) {
        box(.057, height, .075, left + width * index / divisions, center, edge, bronze);
      }
      for (const sill of [y, y + height]) box(width, .068, .09, x, sill, edge, bronze);
    }
    for (const edge of [left, right]) {
      box(.035, height - .04, deep, edge, center, z, glass, false);
      for (let index = 0; index <= 3; index++) {
        box(.076, height, .06, edge, center, back + deep * index / 3, bronze);
      }
      for (const sill of [y, y + height]) box(.09, .068, deep, edge, sill, z, bronze);
    }
  }

  function facade(width, deep, x, y, z, height) {
    glazing(x, z, width, deep, y, height, 7);
    box(width * .32, height, .34, x - width * .27, y + height / 2, z - deep / 2 + .34, stone);
    box(.32, height, deep * .58, x - width / 2 + .22, y + height / 2, z, stone);
    box(.31, height, deep * .53, x + width / 2 - .35, y + height / 2, z - deep * .1, stone);
    box(width - .3, .075, deep - .3, x, y + .044, z, oak);
    box(width * .54, .09, .09, x, y + height - .13, z + deep / 2 - .36, lampMaterial);
  }

  // Fade the edge of the hillside into the distant landscape.
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = groundCanvas.height = 256;
  const groundContext = groundCanvas.getContext('2d');
  const edge = groundContext.createRadialGradient(128, 128, 65, 128, 128, 128);
  edge.addColorStop(0, '#586341');
  edge.addColorStop(.58, '#505b3a');
  edge.addColorStop(1, '#505b3a00');
  groundContext.fillStyle = edge;
  groundContext.fillRect(0, 0, 256, 256);
  const groundTexture = new THREE.CanvasTexture(groundCanvas);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(45, 37), material('#ffffff', 1, {
    map: groundTexture, transparent: true, depthWrite: false
  }));
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(0, -.14, .2);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);
  box(25, .23, 16, .2, -.09, 1.2, gravel);
  slab(23, 15, .55, .28, 1.45, .55);
  slab(19.2, 9.3, .15, .64, -.75, .43);
  facade(15.8, 6.2, .30, .87, -.9, 3.1);
  slab(19.5, 9.0, .8, 4.12, -.87, .43);
  facade(12.1, 5.85, 1.75, 4.35, -1.52, 2.7);
  slab(16.15, 8.15, 1.75, 7.24, -1.54, .46);
  box(4.1, .24, 2.4, -.7, 7.57, -1.9, trim);
  box(.63, 3.15, .61, 8.35, 2.42, 2.6, stone);

  for (let step = 0; step < 3; step++) {
    box(6.7, .17 + step * .14, .43, -.5, .47 + step * .068, 4.46 - step * .42, stone);
  }
  box(12.8, .26, 4.14, -.95, .59, 7.01, trim);
  box(12.24, .12, 3.59, -.95, .745, 7.01, water, false);
  for (const edge of [5.06, 8.96]) box(13.14, .14, .2, -.95, .77, edge, stone);
  for (const edge of [-7.47, 5.57]) box(.2, .14, 3.87, edge, .77, 7.01, stone);
  const waves = new THREE.PlaneGeometry(12.16, 3.53, 38, 13);
  const rippleWater = new THREE.Mesh(waves, water);
  rippleWater.rotation.x = -Math.PI / 2;
  rippleWater.position.set(-.95, .823, 7.01);
  scene.add(rippleWater);

  for (const x of [6.9, 8.25]) {
    box(.95, .13, 2.0, x, .82, 6.9, oak);
    box(.86, .17, 1.82, x, .96, 6.9, linen);
    box(.86, .15, .61, x, 1.10, 6.31, linen).rotation.x = .27;
  }
  box(.83, .4, .58, 7.6, .79, 7.88, oak);
  for (const x of [-4.6, 2.45]) {
    box(2.4, .47, .88, x, 1.06, .52, interior);
    box(2.38, .56, .19, x, 1.34, .18, linen);
    box(1.16, .39, .53, x, 1.01, 1.90, oak);
  }

  function plant(x, z, scale, height) {
    const trunk = material('#554536');
    const bark = new THREE.Mesh(new THREE.CylinderGeometry(.065 * scale, .14 * scale, height * .74, 7), trunk);
    bark.position.set(x, height * .34, z);
    bark.castShadow = true;
    scene.add(bark);
    for (let index = 0; index < 6; index++) {
      const foliage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(scale * (index < 3 ? 1 : .73), 1),
        material(index % 2 ? '#414c2c' : '#526039')
      );
      foliage.position.set(x + Math.sin(index * 2.4) * scale * .47, height * (.40 + index * .095), z + Math.cos(index * 2.4) * scale * .44);
      foliage.scale.y = height / (2.9 * scale);
      foliage.rotation.y = index * .8;
      foliage.castShadow = true;
      foliage.receiveShadow = true;
      scene.add(foliage);
    }
  }
  plant(-11.6, 3.2, .94, 6.5);
  plant(-13.2, -3.2, 1.13, 7.8);
  plant(11.9, -4.7, 1.06, 7.0);
  plant(11.2, 5.4, .8, 4.4);
  plant(-9.8, -6.0, .9, 4.8);
  plant(6.8, -6.5, .8, 4.1);
  const shrubs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.42, 1), material('#657047'), 105);
  const transform = new THREE.Object3D();
  for (let index = 0; index < shrubs.count; index++) {
    const angle = index * 2.3999;
    const distance = 1 + .21 * (index % 10);
    const center = index % 3;
    transform.position.set([-10.2, 10.1, -8.7][center] + Math.cos(angle) * distance, .27 + (index % 4) * .075, [.6, 6.1, 8.2][center] + Math.sin(angle) * distance * .84);
    transform.scale.setScalar(.52 + .07 * (index % 9));
    transform.updateMatrix();
    shrubs.setMatrixAt(index, transform.matrix);
  }
  shrubs.castShadow = true;
  shrubs.receiveShadow = true;
  scene.add(shrubs);

  const interiorLights = [[-4, 2.4, .4], [3.7, 2.4, .1], [1.5, 5.5, -.8]].map(([x,y,z]) => {
    const light = new THREE.PointLight('#ffbb78', 0, 12);
    light.position.set(x, y, z);
    scene.add(light);
    return light;
  });
  function lightAtNight(isNight) {
    frame.classList.toggle('is-night', isNight);
    sun.intensity = isNight ? .65 : 3.35;
    sun.color.set(isNight ? '#9eb6e8' : '#fff0ce');
    hemisphere.intensity = isNight ? 1.05 : 2.15;
    lampMaterial.emissiveIntensity = isNight ? 2.6 : .22;
    interiorLights.forEach(light => { light.intensity = isNight ? 54 : 0; });
    for (const [id, active] of [['day', !isNight], ['night', isNight]]) {
      const button = document.getElementById(id);
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }
  document.getElementById('day').onclick = () => lightAtNight(false);
  document.getElementById('night').onclick = () => lightAtNight(true);
  document.getElementById('orbit').onclick = (event) => {
    controls.autoRotate = !controls.autoRotate;
    event.currentTarget.classList.toggle('active', controls.autoRotate);
    event.currentTarget.setAttribute('aria-pressed', String(controls.autoRotate));
  };

  let lastAspect = 0;
  let visible = true;
  function size() {
    const {width, height} = container.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    if (!lastAspect || (lastAspect < 1) !== (aspect < 1)) {
      camera.position.set(aspect < 1 ? 24 : 21, aspect < 1 ? 16 : 12, aspect < 1 ? 43 : 32);
      controls.update();
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    lastAspect = aspect;
  }
  size();
  new ResizeObserver(size).observe(container);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(container);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const positions = waves.attributes.position;
  function draw(time) {
    requestAnimationFrame(draw);
    if (!visible || document.hidden || frame.dataset.mode !== 'model') return;
    if (!reducedMotion) {
      for (let i = 0; i < positions.count; i++) {
        const height = Math.sin(positions.getX(i) * 3.3 + time * .002) * .025
          + Math.cos(positions.getY(i) * 4.8 + time * .0016) * .019;
        positions.setZ(i, height);
      }
      positions.needsUpdate = true;
      waves.computeVertexNormals();
    }
    controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(draw);
}
