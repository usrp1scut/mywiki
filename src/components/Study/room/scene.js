import * as T from 'three';
import {furnish} from './furniture';

const centers = {
  clock: [-3.18, 1.08, 0.115],
  'on-call': [0, 1.85, -1.15],
  cable: [3.68, 0.23, 0.7],
};
const anchors = {
  clock: [-2.22, 1.54, 0.38],
  'on-call': [2.24, 2.76, -1.15],
  cable: [2.55, 0.41, 1.64],
};
const homePitch = 0.475;

function release(scene) {
  const resources = new Set();
  scene.traverse((obj) => {
    if (obj.geometry) resources.add(obj.geometry);
    if (obj.isInstancedMesh || obj.isLight) resources.add(obj);
    for (const mat of [obj.material].flat()) {
      if (!mat) continue;
      resources.add(mat);
      for (const v of Object.values(mat)) if (v?.isTexture) resources.add(v);
    }
  });
  for (const resource of resources) resource.dispose?.();
}

export async function createRoom({canvas, model, progress, pins, pick, hover, onView, onApproach}) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.08, 55);
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'low-power'});
  renderer.setClearColor(0x253840);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  let objects;
  try {
    objects = await furnish(scene, model, progress);
  } catch (error) {
    release(scene);
    renderer.dispose();
    throw error;
  }
  const {targets, day, switchLamp, tick} = objects;
  const clickable = Object.values(targets);
  const ray = new T.Raycaster();
  const from = new T.Vector3(0, 1.23, 0);
  const to = new T.Vector3();
  const project = new T.Vector3();
  const pointer = new T.Vector2();
  let pitch = homePitch,
    yaw = 0.045,
    width = 0,
    height = 0,
    focus = null,
    frame = 0;
  let dragging = null,
    disposed = false,
    inspectId = '',
    startTime = null;
  let pendingPick = null;
  const leds = progress.cable && targets.cable.getObjectByName('TesterLedsLit');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function position(t) {
    const id = focus?.id || inspectId;
    const center = from.clone();
    if (id) center.lerp(to, t);
    const angle = T.MathUtils.lerp(homePitch, id === 'cable' ? 1.19 : 0.27, t) + pitch - homePitch;
    const a = T.MathUtils.lerp(0.045, id === 'clock' ? 0.19 : 0, t) + yaw - 0.045;
    // Preserve the entire object on both narrow phones and landscape screens.
    const heightAtTarget =
      id === 'on-call' ? Math.max(3.5, 5.2 / camera.aspect) : id === 'cable' ? 3.63 : 2.34;
    const distance = T.MathUtils.lerp(
      10,
      heightAtTarget / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2))),
      t,
    );
    camera.position.set(Math.sin(a) * Math.cos(angle), Math.sin(angle), Math.cos(a) * Math.cos(angle));
    camera.position.multiplyScalar(distance).add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();
  }
  function render(time) {
    frame = 0;
    if (disposed || !width || !height) return;
    const t = focus ? Math.min(1, Math.max(0, (time - focus.start) / 490)) : Number(!!inspectId);
    if (leds && !reduce.matches) {
      if (startTime === null) startTime = time;
      leds.count = 2 * Math.min(8, 1 + Math.floor((time - startTime) / 115));
      if (leds.count < 16) request();
    }
    position(t * t * (3 - 2 * t));
    renderer.render(scene, camera);
    for (const [id, xyz] of Object.entries(anchors)) {
      const badge = pins[id];
      if (!badge) continue;
      project.fromArray(xyz).project(camera);
      badge.style.left = (project.x + 1) * 50 + '%';
      badge.style.top = (1 - project.y) * 50 + '%';
    }
    if (focus) {
      if (t < 1) request();
      else {
        const {id} = focus;
        focus = null;
        inspect(id);
      }
    }
  }
  function request() {
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75, 2000 / width));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const viewHeight = Math.max(5.65, 10.58 / camera.aspect);
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(viewHeight / 20));
    camera.updateProjectionMatrix();
    request();
  }
  function hit(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    let obj = ray.intersectObjects(clickable, true)[0]?.object;
    while (obj && !obj.userData.activity) obj = obj.parent;
    return obj?.userData.activity;
  }
  function enter(id) {
    if (focus) return;
    if (!centers[id] || inspectId === id) return pick(id);
    if (reduce.matches || document.hidden || inspectId) return inspect(id);
    onApproach(id);
    pitch = homePitch;
    yaw = 0.045;
    to.fromArray(centers[id]);
    focus = {id, start: performance.now()};
    request();
  }
  function rotate(dx, dy) {
    yaw = T.MathUtils.clamp(yaw + dx, -0.4, 0.4);
    pitch = T.MathUtils.clamp(pitch + dy, 0.25, inspectId === 'cable' ? 0.7 : 0.82);
    request();
  }
  function inspect(id) {
    inspectId = id;
    hover(null);
    if (id) to.fromArray(centers[id]);
    pitch = homePitch;
    yaw = 0.045;
    focus = null;
    onView(id);
    request();
  }
  function reset() {
    inspect('');
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0 || focus) return;
    pendingPick = null;
    canvas.setPointerCapture(e.pointerId);
    dragging = {startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, drag: false};
  }
  function move(e) {
    if (focus || !e.isPrimary) return;
    if (!dragging) {
      const id = hit(e);
      canvas.style.cursor = id ? 'pointer' : 'grab';
      hover(id);
      return;
    }
    const d = dragging;
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 5) d.drag = true;
    if (d.drag) {
      canvas.style.cursor = 'grabbing';
      rotate((d.x - e.clientX) * 0.003, (e.clientY - d.y) * 0.003);
      d.x = e.clientX;
      d.y = e.clientY;
    }
  }
  function leave() {
    dragging = null;
    canvas.style.cursor = 'grab';
    hover(null);
  }
  function up(e) {
    if (!dragging || !e.isPrimary) return;
    pendingPick = !dragging.drag && hit(e);
    leave();
  }
  // Touch browsers may deliver a synthetic click after pointerup. Opening
  // the note sooner would let that same click land on its new backdrop.
  function click() {
    const id = pendingPick;
    pendingPick = null;
    if (id) enter(id);
  }
  function key(e) {
    const arrows = {ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, 0.07], ArrowDown: [0, -0.07]};
    if (Object.hasOwn(arrows, e.key)) rotate(...arrows[e.key]);
    else if (e.key === 'Home' || e.key === 'Escape') reset();
    else if (e.key === 'Enter' && inspectId) pick(inspectId);
    else return;
    e.preventDefault();
  }
  const events = {
    click,
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: leave,
    lostpointercapture: leave,
    pointerleave: () => {
      if (!dragging) hover(null);
    },
    keydown: key,
  };
  for (const [type, fn] of Object.entries(events)) canvas.addEventListener(type, fn);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const timer =
    progress.clock?.today &&
    setInterval(() => {
      if (!document.hidden) {
        tick();
        request();
      }
    }, 1000);
  function dispose() {
    disposed = true;
    observer.disconnect();
    clearInterval(timer);
    cancelAnimationFrame(frame);
    for (const [type, fn] of Object.entries(events)) canvas.removeEventListener(type, fn);
    release(scene);
    renderer.dispose();
  }
  try {
    resize();
  } catch (e) {
    dispose();
    throw e;
  }
  return {
    reset,
    enter,
    inspect,
    dispose,
    day,
    setLamp(on) {
      switchLamp(on);
      request();
    },
  };
}
