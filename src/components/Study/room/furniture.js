import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {drawClock} from '../clock/face';
import {poems, initialPoem} from '../clock/poems';
import {createTester} from '../cable/tester';
import {monitor, memo, skyline, texture, walnut} from './paint';

const brass = 0xbe8950,
  oak = 0x81503b,
  ink = 0x182634,
  teal = 0x2e7772;
const ivory = 0xf9e7c2,
  clay = 0xc46942;
const palette = [teal, 0x37455b, 0xb67748, 0x973b30, 0xd2ad75, 0x3c5457];

export async function furnish(scene, model, done) {
  const loader = new GLTFLoader();
  const {scene: clock} = await (typeof model === 'string'
    ? loader.loadAsync(model)
    : loader.parseAsync(model, ''));
  const paint = new Map();
  const solid = (color) => {
    if (color.isMaterial) return color;
    if (!paint.has(color)) paint.set(color, new T.MeshStandardMaterial({color, roughness: 0.68}));
    return paint.get(color);
  };
  const lit = (color) => new T.MeshBasicMaterial({color});
  function place(parent, child, x, y, z, angle = 0) {
    parent.add(child);
    child.position.set(x, y, z);
    child.rotation.y = angle;
    return child;
  }
  const group = (parent, ...xyz) => place(parent, new T.Group(), ...xyz);
  const mesh = (parent, geometry, material, ...xyz) =>
    place(parent, new T.Mesh(geometry, solid(material)), ...xyz);
  function box(p, color, x, y, z, w, h, d, r = 0) {
    const geo = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
    return mesh(p, geo, color, x, y, z);
  }
  function cylinder(p, color, x, y, z, r, h, bottom = r) {
    return mesh(p, new T.CylinderGeometry(r, bottom, h, 32), color, x, y, z);
  }
  function ball(p, color, x, y, z, w, h, d) {
    const b = mesh(p, new T.SphereGeometry(1, 20, 14), color, x, y, z);
    b.scale.set(w, h, d);
    return b;
  }
  function tube(p, color, r, points) {
    const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    return mesh(p, new T.TubeGeometry(path, 40, r, 8, false), color, 0, 0, 0);
  }
  function panel(p, map, x, y, z, w, h, flat = false, unlit = true) {
    const mat = unlit ? new T.MeshBasicMaterial({map}) : new T.MeshStandardMaterial({map});
    const plane = mesh(p, new T.PlaneGeometry(w, h), mat, x, y, z);
    if (flat) plane.rotation.x = -Math.PI / 2;
    return plane;
  }
  // Soft contact shadows complement the static directional shadow map.
  const halo = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#ffffff80');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function contact(p, x, y, z, w, d, opacity = 0.66) {
    const shadow = new T.MeshBasicMaterial({
      color: 0x210e18,
      map: halo,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    mesh(p, new T.PlaneGeometry(w, d), shadow, x, y + 0.004, z).rotation.x = -Math.PI / 2;
  }
  function plant(p, x, y, z, k) {
    const pot = group(p, x, y, z);
    pot.scale.setScalar(k);
    cylinder(pot, clay, 0, 0.31, 0, 0.38, 0.62, 0.28);
    cylinder(pot, 0xe5935b, 0, 0.59, 0, 0.408, 0.115);
    cylinder(pot, 0x2f2420, 0, 0.65, 0, 0.366, 0.01);
    for (let i = 0; i < 17; i++) {
      const branch = group(pot, 0, 0.64, 0, i * 2.4);
      const leaf = ball(
        branch,
        [0x1f6156, 0x5b995c, 0x358563, 0x93b25f][i % 4],
        0.18,
        0.29 + (i % 5) * 0.085,
        0,
        0.14,
        0.45 + (i % 3) * 0.04,
        0.065,
      );
      leaf.rotation.z = 0.2 + (i % 5) * 0.26;
      leaf.position.x = -0.4 * Math.sin(leaf.rotation.z);
    }
  }
  const hour = new Date().getHours();
  const day = done.clock?.today && hour >= 6 && hour < 18;
  const ambient = new T.HemisphereLight(day ? 0xfff9ec : 0xc3dafa, 0x94736f, day ? 1.82 : 1.18);
  place(scene, new T.DirectionalLight(day ? 0xffe8bf : 0x90bbff, day ? 2 : 1.68), -3, 6, -4);
  const key = place(scene, new T.DirectionalLight(0xffddad, 1.41), -2, 7, 2);
  scene.add(ambient);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {left: -7, right: 7, bottom: -6, top: 6, near: 0.5, far: 25});
  key.shadow.radius = 4;
  key.shadow.normalBias = 0.016;
  key.shadow.bias = -0.0003;
  const lampLight = place(scene, new T.PointLight(0xffb151, 12, 5, 2), -3.18, 2.29, 0.33);
  place(scene, new T.PointLight(0x76d4ed, 1.1, 3), 0, 1, -0.65);
  const wall = day ? 0x61827c : 0x264047;
  box(scene, wall, 0, 1, -3.36, 25, 22, 0.32);
  box(scene, wall, -6.1, 1, 0, 0.22, 16, 16);
  box(scene, wall, 6.1, 1, 0, 0.22, 16, 16);
  box(scene, oak, 0, -2.6, 0, 14, 0.22, 22);
  // Recessed city window and woodwork behind the lamp.
  panel(scene, skyline(day), -2.55, 3.02, -3.14, 6.18, 5.6);
  for (const x of [-5.62, -2.36, 0.55]) box(scene, 0x29323e, x, 3, -3.05, 0.13, 5.72, 0.2, 0.02);
  for (const y of [0.25, 3.68, 5.85]) box(scene, 0x29323e, -2.52, y, -3.05, 6.26, 0.11, 0.2, 0.015);
  box(scene, oak, -2.54, 0.23, -2.87, 6.45, 0.18, 0.72, 0.04);
  for (let i = 0; i < 4; i++)
    box(scene, oak, -2.53, 5.4 - i * 0.21, -2.87, 6.32, 0.08, 0.41, 0.025).rotation.x = 0.3;
  for (let i = 0; i < 6; i++) {
    box(scene, i % 2 ? 0x3d6364 : 0x476e6c, -5.75 + i * 0.15, 3, -2.71 + (i % 2) * 0.1, 0.32, 6, 0.39, 0.1);
  }
  plant(scene, -1.8, 0.33, -2.75, 0.67);
  // Bookcase, framed mountain print and brass shelf supports.
  const shelf = group(scene, 3.35, 0, -2.72);
  for (const x of [-2.37, 2.38]) box(shelf, oak, x, 2.7, 0, 0.16, 6.45, 0.93, 0.035);
  for (const y of [0.08, 1.74, 3.53, 5.2]) box(shelf, oak, 0, y, 0, 4.9, 0.14, 0.97, 0.025);
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < (j === 0 ? 9 : 7); i++) {
      const height = 0.94 + Math.sin(i * 1.4 + j) * 0.18 + (i % 2) * 0.21;
      const book = group(shelf, (j ? -0.08 : -2.05) + i * 0.284, j ? 1.82 : 0.16, 0.07);
      box(book, palette[(i + j * 4) % 6], 0, height / 2, 0, 0.26, height, 0.69, 0.018);
      for (const y of [0.14, 0.21, height - 0.16]) box(book, brass, 0, y, 0.35, 0.21, 0.024, 0.01);
      if (i === (j ? 6 : 8)) book.rotation.z = -0.24;
    }
  }
  box(shelf, ivory, -1.16, 2.56, 0.03, 1.42, 1.47, 0.09);
  panel(
    shelf,
    texture(320, 320, (c) => {
      c.fillStyle = '#eacc9a';
      c.fillRect(0, 0, 320, 320);
      c.fillStyle = '#c96044';
      c.beginPath();
      c.arc(205, 112, 68, 0, 2 * Math.PI);
      c.fill();
      for (let i = 0; i < 3; i++) {
        c.fillStyle = ['#476766', '#2b5053', '#17353e'][i];
        c.beginPath();
        c.moveTo(0, 320);
        for (let x = 0; x <= 320; x += 8) c.lineTo(x, 183 + 50 * i + 40 * Math.sin(x * 0.018 + i * 2));
        c.lineTo(320, 320);
        c.fill();
      }
    }),
    -1.16,
    2.56,
    0.08,
    1.25,
    1.3,
    false,
    false,
  );
  plant(shelf, 0.34, 3.6, 0.05, 0.92);
  plant(shelf, 1.45, 0.16, 0.05, 0.86);
  for (let i = 0; i < 4; i++)
    box(shelf, palette[i], -1.32, 3.7 + 0.2 * i, 0.07, 1.35, 0.19, 0.73, 0.025).rotation.y = (i - 1) * 0.08;
  const desk = group(scene, 0, 0, 0);
  box(desk, oak, 0, -0.17, 0, 11.94, 0.33, 5.4, 0.075).receiveShadow = true;
  panel(desk, walnut(), 0, 0, 0, 11.82, 5.28, true, false).receiveShadow = true;
  for (const x of [-4.78, 4.78]) {
    box(desk, oak, x, -1.53, 0, 1.91, 2.42, 4.7, 0.05);
    for (let i = 0; i < 3; i++) {
      box(desk, 0x945839, x, -0.77 - 0.73 * i, 2.4, 1.8, 0.68, 0.08, 0.025);
      box(desk, brass, x, -0.7 - 0.73 * i, 2.48, 0.67, 0.07, 0.12, 0.025);
    }
  }
  const lamp = group(desk, -4.18, 0, -0.72);
  contact(lamp, 0, 0, 0, 1.8, 1.5);
  cylinder(lamp, teal, 0, 0.09, 0, 0.55, 0.17, 0.6);
  cylinder(lamp, brass, 0, 0.195, 0, 0.29, 0.065);
  tube(lamp, brass, 0.064, [
    [0, 0.19, 0],
    [-0.15, 1.9, 0],
    [-0.12, 3.24, 0],
    [0.55, 3.64, 0.04],
    [1.03, 3.35, 0.08],
  ]);
  const shade = group(lamp, 1.03, 3.12, 0.1);
  shade.rotation.z = 0.24;
  shade.rotation.x = -0.33;
  cylinder(shade, teal, 0, 0.27, 0, 0.21, 0.28);
  cylinder(shade, 0x22827e, 0, -0.015, 0, 0.235, 0.42, 0.73);
  cylinder(shade, brass, 0, -0.22, 0, 0.74, 0.053);
  const bulb = lit(0xffefae);
  cylinder(shade, bulb, 0, -0.26, 0, 0.704, 0.034);
  ball(shade, bulb, 0, -0.28, 0, 0.2, 0.13, 0.2);
  const aura = place(
    shade,
    new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color: 0xffae52,
        opacity: 0.48,
      }),
    ),
    0,
    -0.38,
    0.46,
  );
  aura.scale.set(2.6, 2.35, 1);
  function switchLamp(on) {
    lampLight.visible = aura.visible = on;
    key.intensity = on ? 1.41 : 0.45;
    bulb.color.setHex(on ? 0xffefae : 0x8c8670);
  }
  plant(desk, 4.57, 0, -1.8, 1.2);
  contact(desk, 4.57, 0, -1.8, 1.8, 1.55);
  // Glazed coffee cup with a rim and curved handle.
  const cup = group(desk, 2.85, 0, -1.62, -0.34);
  contact(cup, 0, 0, 0, 1.2, 1.2);
  cylinder(cup, ivory, 0, 0.36, 0, 0.39, 0.71, 0.33);
  cylinder(cup, 0x45251f, 0, 0.723, 0, 0.35, 0.015);
  mesh(cup, new T.TorusGeometry(0.38, 0.024, 8, 40), ivory, 0, 0.726, 0).rotation.x = Math.PI / 2;
  mesh(cup, new T.TorusGeometry(0.214, 0.053, 8, 32), ivory, 0.4, 0.4, 0);
  // A second handwritten note is the player's three-part souvenir.
  const paper = group(desk, -3.02, 0.018, 1.76, 0.16);
  contact(paper, 0, 0, 0, 2, 1.4);
  box(paper, 0xf7daa3, 0, 0.007, 0, 1.64, 0.012, 1.06);
  panel(paper, memo(done), 0, 0.018, 0, 1.64, 1.06, true, false);
  box(paper, 0xab8363, 0.13, 0.027, -0.5, 0.61, 0.015, 0.15).rotation.y = 0.06;
  const pencil = group(desk, -2.02, 0.055, 1.83, -0.26);
  cylinder(pencil, 0xf3b436, 0, 0.05, 0, 0.05, 1.28).rotation.x = Math.PI / 2;
  cylinder(pencil, brass, 0, 0.05, 0.62, 0.056, 0.135).rotation.x = Math.PI / 2;
  cylinder(pencil, ivory, 0, 0.05, -0.72, 0.05, 0.177, 0).rotation.x = Math.PI / 2;

  // Acrylic clock on two hardbacks. Reuse the full Blender mesh and LCD painter.
  const books = group(desk, -3.18, 0, 0.115, 0.18);
  contact(books, 0, 0, 0, 3.6, 2.15);
  for (let i = 0; i < 2; i++) {
    const book = group(books, 0, i * 0.21 + 0.01, 0, i ? -0.12 : 0.08);
    box(book, i ? 0x2c6966 : 0xa54832, 0, 0.1, 0, 2.27, 0.21, 1.35, 0.032);
    box(book, 0xe6c995, 0.04, 0.104, 0.015, 2.21, 0.137, 1.34);
  }
  const clockRoot = group(books, 0, 0.46, 0);
  place(clockRoot, clock, 0, 0.6, 0);
  clock.scale.setScalar(0.0177);
  clock.rotation.x = -0.13;
  clock.traverse((obj) => {
    if (obj.material?.transparent) {
      obj.material.depthWrite = false;
      if (obj.material.name === 'Glass') obj.material.opacity = 0.07;
    }
  });
  const face = document.createElement('canvas');
  face.width = 960;
  face.height = 600;
  const faceMap = new T.CanvasTexture(face);
  faceMap.colorSpace = T.SRGBColorSpace;
  const active = new Set(['clock', 'calendar', 'weather', 'newsfeed']);
  const poem = poems[done.clock?.poem] || poems[initialPoem];
  function tick() {
    drawClock(face, active, done.clock?.today, poem, '');
    faceMap.needsUpdate = true;
  }
  tick();
  panel(clock, faceMap, 0, 0, 12.23, 79, 49.375);
  ball(clockRoot, lit(done.clock ? 0x56fca1 : 0xff9945), 0.8, 0.16, 0.35, 0.034, 0.032, 0.03);
  tube(desk, ink, 0.032, [
    [-3, 0.8, 0.19],
    [-3.37, 0.46, -0.42],
    [-3.68, 0.06, -1.11],
    [-2.72, 0.04, -1.6],
    [0, 0.04, -2.64],
  ]);
  // Monitor, cable routing, keycaps and desk mat.
  const display = group(desk, 0, 0, -1.15);
  contact(display, 0, 0, 0, 4.3, 2.2);
  box(display, ink, 0, 0.067, 0, 1.92, 0.13, 1.06, 0.065);
  box(display, ink, 0, 0.66, -0.12, 0.32, 1.24, 0.32, 0.034);
  const frame = group(display, 0, 1.85, 0);
  frame.rotation.x = -0.1;
  box(frame, 0x131e2a, 0, 0, 0, 4.55, 2.52, 0.21, 0.072);
  panel(frame, monitor(done['on-call']), 0, 0.038, 0.111, 4.31, 2.26);
  box(frame, lit(done['on-call'] ? 0x71f7ac : 0xff5735), 1.99, -1.17, 0.115, 0.09, 0.022, 0.016);
  box(frame, 0x697481, 0, -1.17, 0.115, 0.28, 0.03, 0.016);
  box(desk, 0x183638, 0.16, 0.026, 1, 3.96, 0.045, 2.19, 0.022);
  box(desk, 0x2a4b48, 0.16, 0.052, 1, 3.88, 0.012, 2.11, 0.006);
  const board = group(desk, -0.245, 0.06, 0.93);
  contact(board, 0, 0, 0, 3.6, 1.85);
  box(board, 0x26353e, 0, 0.095, 0, 2.93, 0.19, 1.16, 0.06);
  const block = new RoundedBoxGeometry(0.186, 0.098, 0.181, 1, 0.022);
  const keys = new T.InstancedMesh(block, solid(0xffffff), 66);
  let idx = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 14; col++) {
      if (row === 4 && col >= 4 && col < 8) continue;
      const keyColor =
        row === 0 && col === 0
          ? clay
          : col === 13 && row === 2
            ? teal
            : col === 0 || col === 13 || row === 4 || row === 0
              ? 0x8b9da0
              : 0xf2daba;
      keys.setColorAt(idx, new T.Color(keyColor));
      keys.setMatrixAt(idx++, new T.Matrix4().makeTranslation((col - 6.5) * 0.202, 0.223, (row - 2) * 0.21));
    }
  }
  board.add(keys);
  const legends = texture(1024, 400, (c) => {
    c.fillStyle = '#1a2d3a';
    c.textAlign = 'center';
    c.font = 'bold 32px Menlo, monospace';
    [' 1234567890-+ ', ' QWERTYUIOP[] ', ' ASDFGHJKL;   ', ' ZXCVBNM,./   '].forEach((line, y) => {
      Array.from(line).forEach((char, x) => c.fillText(char, ((x + 0.5) * 1024) / 14, (y + 0.61) * 80));
    });
  });
  const labels = panel(board, legends, 0, 0.274, 0, 2.828, 1.05, true, false);
  labels.material.transparent = true;
  labels.material.depthWrite = false;
  box(board, ivory, -0.202, 0.225, 0.42, 0.789, 0.095, 0.18, 0.024);
  const mouse = group(desk, 1.67, 0.067, 1.14, -0.17);
  contact(mouse, 0, 0, 0, 0.87, 1.32);
  ball(mouse, ivory, 0, 0.105, 0, 0.268, 0.185, 0.435);
  box(mouse, 0x3d4746, 0, 0.29, -0.115, 0.052, 0.063, 0.137, 0.02);
  const tester = place(desk, createTester(!!done.cable), 3.25, 0.011, 0.85, -0.29);
  tester.scale.setScalar(1.5);
  contact(desk, 3.24, 0, 0.9, 2.97, 3.19);
  // The instrument is a separate group so the cable, buttons and plug all respond.
  const targets = {clock: books, 'on-call': display, cable: tester, lamp, note: paper};
  for (const [id, object] of Object.entries(targets)) object.userData.activity = id;
  scene.traverse((obj) => {
    if (!obj.isMesh || obj.material?.transparent || obj.material?.isMeshBasicMaterial) return;
    obj.receiveShadow = true;
    if (obj.geometry.type !== 'PlaneGeometry') obj.castShadow = true;
  });
  return {targets, tick, switchLamp, day};
}
