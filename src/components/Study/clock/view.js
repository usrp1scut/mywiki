import {
  CanvasTexture, DirectionalLight, Mesh, MeshBasicMaterial, OrthographicCamera,
  PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, WebGLRenderer,
} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export async function createView(canvas, screen, slider, model) {
  const loader = new GLTFLoader();
  const {scene: clock} = await (typeof model === 'string'
    ? loader.loadAsync(model)
    : loader.parseAsync(model, ''));
  const renderer = new WebGLRenderer({canvas, antialias: true, alpha: true});
  renderer.setPixelRatio(2);
  const scene = new Scene();
  const room = new RoomEnvironment();
  const lightMap = new PMREMGenerator(renderer);
  const environment = lightMap.fromScene(room);
  scene.environment = environment.texture;
  scene.environmentIntensity = .67;
  room.dispose();
  lightMap.dispose();
  const lamp = new DirectionalLight(0xfff6e1, 1.2);
  lamp.position.set(2, 4, 5);
  scene.add(clock, lamp);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 620);
  camera.position.z = 300;
  const texture = new CanvasTexture(screen);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const lcd = new Mesh(new PlaneGeometry(79, 49.375), new MeshBasicMaterial({map: texture}));
  lcd.position.z = 12.23;
  lcd.userData.layer = 'Display';
  clock.add(lcd);
  const depth = {Back: -52, Board: -20, Display: 15, Cover: 48};
  clock.traverse(object => {
    if (object.material?.transparent) {
      object.material.depthWrite = false;
      if (object.material.name === 'Glass') object.material.opacity = .06;
    }
  });

  let pitch = 0, yaw = 0, queued = 0;
  function render() {
    queued = 0;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    if (canvas.width !== width * 2 || canvas.height !== height * 2) {
      renderer.setSize(width, height, false);
    }
    const fraction = Number(slider.value)/100;
    const frame = 130 + 70*fraction + (35 + 20*fraction)*Math.abs(Math.sin(pitch));
    camera.left = -frame/2;
    camera.right = frame/2;
    camera.top = frame*height/(2*width);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    clock.rotation.set(.25+pitch, -.38-.66*fraction+yaw, 0, 'XYZ');
    for (const mesh of clock.children) {
      mesh.position.z = (mesh === lcd ? 12.23 : 0) + fraction*depth[mesh.userData.layer];
    }
    renderer.render(scene, camera);
  }
  function request() {
    if (!queued) queued = requestAnimationFrame(render);
  }
  function reset() {
    pitch = yaw = 0;
    slider.value = 0;
    request();
  }
  function rotate(x, y) {
    yaw += x;
    pitch = Math.max(-1.45, Math.min(1, pitch+y));
    request();
  }
  let drag;
  canvas.onpointerdown = e => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {x: e.clientX, y: e.clientY};
  };
  canvas.onpointermove = e => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    rotate((e.clientX-drag.x)*.012, (e.clientY-drag.y)*.012);
    drag = {x: e.clientX, y: e.clientY};
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onkeydown = e => {
    const arrows = {ArrowRight: [.15,0], ArrowLeft: [-.15,0], ArrowUp: [0,-.15], ArrowDown: [0,.15]};
    if (e.key === 'Home') reset();
    else if (Object.hasOwn(arrows, e.key)) rotate(...arrows[e.key]);
    else return;
    e.preventDefault();
  };
  slider.oninput = request;
  const observer = new ResizeObserver(request);
  observer.observe(canvas);
  function dispose() {
    observer.disconnect();
    cancelAnimationFrame(queued);
    canvas.onpointerdown = canvas.onpointermove = canvas.onlostpointercapture = null;
    canvas.onkeydown = slider.oninput = null;
    clock.traverse(obj => {
      obj.geometry?.dispose();
      obj.material?.dispose();
    });
    texture.dispose();
    environment.dispose();
    renderer.dispose();
  }
  return {reset, dispose, update() { texture.needsUpdate = true; request(); }};
}
