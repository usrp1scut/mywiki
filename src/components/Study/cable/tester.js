import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * 为测线仪奶白面板生成程序化标识贴图（零外部资源，兼容无 DOM 环境安全降级）
 */
function createFaceplateTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 奶白色温润底色
  ctx.fillStyle = '#e8e6da';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 细微面板分隔线（主/副机对齐参考）
  ctx.strokeStyle = '#d7ccb8';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  // 顶部标题丝印
  ctx.fillStyle = '#2d6e66';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAN TESTER', 180, 74);
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('REMOTE', 410, 74);

  // 1-8 针号刻度丝印
  ctx.fillStyle = '#4a5a58';
  ctx.font = 'bold 24px ui-monospace, monospace';
  ctx.textAlign = 'right';
  for (let i = 0; i < 8; i += 1) {
    const y = 126 + i * 64;
    ctx.fillText(String(i + 1), 132, y + 8);
    ctx.fillText(String(i + 1), 374, y + 8);
  }

  // 底部档位与按键丝印
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px ui-monospace, monospace';
  ctx.fillStyle = '#5e6b68';
  ctx.fillText('ON   S   OFF', 104, 650);
  ctx.fillText('TEST', 210, 650);
  ctx.fillStyle = '#3b9b8f';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('T568B · 1-8', 410, 688);

  ctx.clearRect(297, 0, 35, canvas.height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 创建「Jacob 的书房」右侧书桌测线仪物件（含分体主副机、双列 1-8 灯与盘绕橙色网线）
 * 坐标系：Y 向上，正面朝 +Y 平放桌面，顶部在 -Z，底面 y = 0，主体中心 x = z = 0
 * 尺寸（不含线）：宽 1.05，深 1.50，高约 0.26
 *
 * @param {boolean} done - true 时双列 1–8 全绿，false 时第 8 针暗
 * @returns {THREE.Group}
 */
export function createTester(done = false) {
  const root = new THREE.Group();
  root.name = 'CableTester';

  // 温润微缩手办材质（低绘制调用、复用共享材质）
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x3b9b8f,
    roughness: 0.52,
    metalness: 0.06,
  });

  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xf4ede0,
    roughness: 0.62,
    metalness: 0.03,
  });

  const faceTex = createFaceplateTexture();
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: faceTex || null,
    alphaTest: 0.5,
    roughness: 0.58,
    metalness: 0.02,
  });
  if (!faceTex) faceMat.color.setHex(0xf4ede0);

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2c3638,
    roughness: 0.55,
    metalness: 0.15,
  });

  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0xe68443,
    roughness: 0.45,
    metalness: 0.05,
  });

  const orangeCableMat = new THREE.MeshStandardMaterial({
    color: 0xe87428,
    roughness: 0.5,
    metalness: 0.04,
  });

  const plugCrystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef7fb,
    roughness: 0.12,
    metalness: 0.05,

    transparent: true,
    opacity: 0.32,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe2b13c,
    roughness: 0.25,
    metalness: 0.32,
  });

  // 1. 分体主副机外壳（总宽 1.05: 主机 0.62 + 缝隙 0.02 + 副机 0.41，深 1.50，高 0.245）
  const bodyH = 0.245;
  const mainW = 0.62;
  const remoteW = 0.41;
  const depth = 1.5;

  const mainBody = new THREE.Mesh(new RoundedBoxGeometry(mainW, bodyH, depth, 4, 0.042), tealMat);
  mainBody.name = 'TesterMainBody';
  mainBody.position.set(-0.215, bodyH / 2, 0);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  root.add(mainBody);

  const remoteBody = new THREE.Mesh(new RoundedBoxGeometry(remoteW, bodyH, depth, 4, 0.042), tealMat);
  remoteBody.name = 'TesterRemoteBody';
  remoteBody.position.set(0.32, bodyH / 2, 0);
  remoteBody.castShadow = true;
  remoteBody.receiveShadow = true;
  root.add(remoteBody);

  // 2. 顶部奶白丝印面板（y 最高到 ~0.256，贴合平放桌面正朝 +Y）
  const mainFace = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.018, 1.38, 2, 0.008), creamMat);
  mainFace.position.set(-0.215, bodyH + 0.002, 0);
  mainFace.receiveShadow = true;
  root.add(mainFace);

  const remoteFace = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.018, 1.38, 2, 0.008), creamMat);
  remoteFace.position.set(0.32, bodyH + 0.002, 0);
  remoteFace.receiveShadow = true;
  root.add(remoteFace);

  // 丝印薄片贴在面板正上方（1 draw call 覆盖主副机丝印）
  const labelGeo = new THREE.PlaneGeometry(0.94, 1.34);
  const labelPlane = new THREE.Mesh(labelGeo, faceMat);
  labelPlane.rotation.x = -Math.PI / 2;
  labelPlane.position.set(0.01, bodyH + 0.012, 0);
  root.add(labelPlane);

  // 3. 双列 1-8 指示灯（InstancedMesh 合并，最多 2 次绘制调用）
  const ledGeo = new THREE.CylinderGeometry(0.022, 0.025, 0.016, 12);
  const ledLitMat = new THREE.MeshStandardMaterial({
    color: 0x3ad97b,
    emissive: 0x26b863,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const ledOffMat = new THREE.MeshStandardMaterial({
    color: 0x4b5856,
    emissive: 0x000000,
    roughness: 0.55,
  });

  const litPositions = [];
  const offPositions = [];
  const ledY = bodyH + 0.016;
  const colMainX = -0.14;
  const colRemoteX = 0.35;

  for (let i = 0; i < 8; i += 1) {
    const z = -0.45 + i * 0.112;
    const isPin8Off = !done && i === 7;
    if (isPin8Off) {
      offPositions.push([colMainX, ledY, z], [colRemoteX, ledY, z]);
    } else {
      litPositions.push([colMainX, ledY, z], [colRemoteX, ledY, z]);
    }
  }

  const dummy = new THREE.Object3D();
  if (litPositions.length > 0) {
    const litLeds = new THREE.InstancedMesh(ledGeo, ledLitMat, litPositions.length);
    litLeds.name = 'TesterLedsLit';
    litPositions.forEach((pos, idx) => {
      dummy.position.set(pos[0], pos[1], pos[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      litLeds.setMatrixAt(idx, dummy.matrix);
    });
    litLeds.instanceMatrix.needsUpdate = true;
    root.add(litLeds);
  }

  if (offPositions.length > 0) {
    const offLeds = new THREE.InstancedMesh(ledGeo, ledOffMat, offPositions.length);
    offLeds.name = 'TesterLedsOff';
    offPositions.forEach((pos, idx) => {
      dummy.position.set(pos[0], pos[1], pos[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      offLeds.setMatrixAt(idx, dummy.matrix);
    });
    offLeds.instanceMatrix.needsUpdate = true;
    root.add(offLeds);
  }

  // 4. 按键与拨动开关细节（位于主机下方 +Z 区域，高度总计 <= 0.265）
  const switchTrack = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.014, 0.068, 2, 0.005), darkTrimMat);
  switchTrack.position.set(-0.27, bodyH + 0.014, 0.56);
  root.add(switchTrack);

  const switchKnob = new THREE.Mesh(new RoundedBoxGeometry(0.056, 0.022, 0.052, 2, 0.006), creamMat);
  switchKnob.position.set(-0.31, bodyH + 0.021, 0.56);
  root.add(switchKnob);

  const testBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.02, 16), buttonMat);
  testBtn.position.set(-0.08, bodyH + 0.018, 0.56);
  root.add(testBtn);

  // 5. 顶部（-Z 端面）双 RJ45 接口凹槽（合并为 InstancedMesh）
  const jackGeo = new THREE.BoxGeometry(0.17, 0.125, 0.024);
  const jacks = new THREE.InstancedMesh(jackGeo, darkTrimMat, 2);
  dummy.position.set(-0.215, 0.13, -depth / 2 + 0.004);
  dummy.rotation.set(0, 0, 0);
  dummy.updateMatrix();
  jacks.setMatrixAt(0, dummy.matrix);

  dummy.position.set(0.32, 0.13, -depth / 2 + 0.004);
  dummy.updateMatrix();
  jacks.setMatrixAt(1, dummy.matrix);
  jacks.instanceMatrix.needsUpdate = true;
  root.add(jacks);

  // 6. 从顶部（-Z）伸出并向右（+X）盘绕的橙色网线
  const cableRadius = 0.028;
  const cableY = cableRadius + 0.003; // 确保线缆底面不穿透 y = 0
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.215, 0.125, -0.755),
    new THREE.Vector3(-0.215, 0.095, -0.96),
    new THREE.Vector3(0.02, cableY + 0.01, -1.12),
    new THREE.Vector3(0.46, cableY, -1.14),
    new THREE.Vector3(0.86, cableY, -0.96),
    new THREE.Vector3(1.04, cableY, -0.6),
    new THREE.Vector3(0.96, cableY, -0.22),
    new THREE.Vector3(0.74, cableY, -0.14),
    new THREE.Vector3(0.66, cableY, -0.36),
    new THREE.Vector3(0.82, cableY, -0.62),
    new THREE.Vector3(1.1, cableY, -0.46),
  ]);

  const cableGeo = new THREE.TubeGeometry(curve, 56, cableRadius, 10, false);
  const cableMesh = new THREE.Mesh(cableGeo, orangeCableMat);
  cableMesh.name = 'OrangeEthernetCable';
  cableMesh.castShadow = true;
  cableMesh.receiveShadow = true;
  root.add(cableMesh);

  // 接口处橙色尾套
  const plugInBoot = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.095, 0.11, 2, 0.02), orangeCableMat);
  plugInBoot.position.set(-0.215, 0.128, -0.79);
  root.add(plugInBoot);

  // 7. 网线末端的透明 RJ45 水晶头与金色触点
  const plugGroup = new THREE.Group();
  plugGroup.name = 'RJ45Plug';
  const endPoint = curve.getPoint(1);
  const endTangent = curve.getTangent(1);

  const plugBody = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.078, 0.18, 2, 0.014), plugCrystalMat);
  plugBody.position.set(0, 0.008, 0.11);
  plugGroup.add(plugBody);

  const plugBoot = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.064, 0.08, 2, 0.016), orangeCableMat);
  plugBoot.position.set(0, 0.004, 0.01);
  plugGroup.add(plugBoot);

  // Eight distinct contacts and conductors in T568B order.
  const goldContacts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.008, 0.012, 0.055), goldMat, 8);
  const cores = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.009, 0.015, 0.108),
    new THREE.MeshStandardMaterial(),
    8,
  );
  const colors = [0xffd2ab, 0xef7018, 0xb7f1ca, 0x3367df, 0xbde2ff, 0x28924d, 0xeacab6, 0x84432c];
  colors.forEach((color, i) => {
    const x = (i - 3.5) * 0.012;
    goldContacts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.044, 0.165));
    cores.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.018, 0.1));
    cores.setColorAt(i, new THREE.Color(color));
  });
  plugGroup.add(goldContacts, cores);

  // 透明卡扣小舌片
  const clipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.018, 0.1), plugCrystalMat);
  clipMesh.position.set(0, -0.039, 0.09);
  clipMesh.rotation.x = -0.18;
  plugGroup.add(clipMesh);

  plugGroup.position.set(endPoint.x, 0.058, endPoint.z);
  plugGroup.lookAt(endPoint.x + endTangent.x, 0.058, endPoint.z + endTangent.z);
  root.add(plugGroup);

  return root;
}
