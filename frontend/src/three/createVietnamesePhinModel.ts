import * as THREE from 'three';

export interface VietnamesePhinModelHandle {
  rootGroup: THREE.Group;
  lidGroup: THREE.Group;
  dropletMesh: THREE.Mesh;
  dispose: () => void;
}

/**
 * Tạo texture kim loại phay xước ngang (256x256) bằng Canvas 2D — không cần tải file ngoài.
 */
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 1) {
      const shade = 186 + Math.round(Math.sin(y * 0.7) * 10 + Math.cos(y * 2.3) * 14);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      ctx.fillRect(0, y, size, 1);
    }

    // Các đường tiện mảnh tạo ánh phay xước chân thực
    for (let i = 0; i < 180; i += 1) {
      const y = (i * 19) % size;
      const alpha = 0.06 + (i % 5) * 0.025;
      ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(80,72,66,${alpha})`;
      ctx.fillRect(0, y, size, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Tạo texture lỗ lọc đồng tâm của đĩa đỡ & lưỡi gài phin Việt Nam (256x256).
 */
function createPerforationTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#c7bfb5';
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;

    // Vòng gờ nhẹ ở tâm đĩa lọc
    ctx.strokeStyle = '#9c9388';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();

    // Các vòng lỗ lọc đồng tâm tinh xảo
    const rings = [
      { radius: 20, count: 8 },
      { radius: 38, count: 16 },
      { radius: 56, count: 24 },
      { radius: 74, count: 32 },
      { radius: 92, count: 40 },
    ];

    ctx.fillStyle = '#241914';
    for (const ring of rings) {
      for (let i = 0; i < ring.count; i += 1) {
        const angle = (i / ring.count) * Math.PI * 2;
        const x = cx + Math.cos(angle) * ring.radius;
        const y = cy + Math.sin(angle) * ring.radius;
        ctx.beginPath();
        ctx.arc(x, y, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Tạo vân gỗ trầm ấm cho đế lót ly (256x256).
 */
function createWalnutWoodTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#33231a';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.09) * 8 + Math.cos(y * 0.24) * 5;
      const r = Math.min(255, Math.max(0, 52 + Math.round(wave)));
      const g = Math.min(255, Math.max(0, 35 + Math.round(wave * 0.72)));
      const b = Math.min(255, Math.max(0, 25 + Math.round(wave * 0.55)));
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(0, y, size, 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Tạo bóng tiếp xúc mềm tỏa tròn đặt dưới đế lót ly (nhẹ hơn shadow map nặng trên mobile).
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = size / 2;
    const gradient = ctx.createRadialGradient(cx, cx, 12, cx, cx, cx);
    gradient.addColorStop(0, 'rgba(6, 4, 3, 0.78)');
    gradient.addColorStop(0.52, 'rgba(10, 6, 4, 0.42)');
    gradient.addColorStop(0.82, 'rgba(14, 9, 6, 0.12)');
    gradient.addColorStop(1, 'rgba(14, 9, 6, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Dựng mô hình hình học 3D Phin cà phê truyền thống Việt Nam nguyên bản bằng Three.js.
 * Gồm đầy đủ 6 bộ phận:
 * 1. Đế lót gỗ trầm & bóng tiếp xúc studio.
 * 2. Ly thủy tinh dày vân khía truyền thống.
 * 3. Cà phê rang mộc nâu đậm, vòng crema mỏng & giọt cà phê rơi chậm.
 * 4. Đĩa đỡ phin có gờ định vị & bề mặt lỗ lọc đồng tâm.
 * 5. Thân phin kim loại phay xước có gờ nổi, lưỡi gài bên trong & tay cầm uốn cong có đinh tán.
 * 6. Nắp phin vòm bậc cùng núm cầm tiện tròn viền Đồng cổ.
 */
export function createVietnamesePhinModel(): VietnamesePhinModelHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'VietnameseCoffeePhin';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  function trackGeometry<T extends THREE.BufferGeometry>(geo: T): T {
    geometries.push(geo);
    return geo;
  }

  function trackMaterial<T extends THREE.Material>(mat: T): T {
    materials.push(mat);
    return mat;
  }

  function trackTexture<T extends THREE.Texture>(tex: T): T {
    textures.push(tex);
    return tex;
  }

  const brushedTex = trackTexture(createBrushedMetalTexture());
  const perforationTex = trackTexture(createPerforationTexture());
  const woodTex = trackTexture(createWalnutWoodTexture());
  const contactShadowTex = trackTexture(createContactShadowTexture());

  // -------------------------------------------------------------------------
  // BẢNG VẬT LIỆU (Dark Cinematic Luxury — Kim loại nhám, Đồng cổ, Thủy tinh, Gỗ trầm)
  // -------------------------------------------------------------------------
  const brushedSteelMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xd0c9bf,
      metalness: 0.88,
      roughness: 0.28,
      roughnessMap: brushedTex,
      bumpMap: brushedTex,
      bumpScale: 0.007,
      envMapIntensity: 1.25,
    }),
  );

  const polishedRimMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xe3dcd2,
      metalness: 0.92,
      roughness: 0.18,
      envMapIntensity: 1.35,
    }),
  );

  const antiqueBrassMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xc4a477,
      metalness: 0.9,
      roughness: 0.24,
      envMapIntensity: 1.35,
    }),
  );

  const perforatedPlateMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      map: perforationTex,
      bumpMap: perforationTex,
      bumpScale: 0.014,
      metalness: 0.8,
      roughness: 0.34,
      envMapIntensity: 1.1,
    }),
  );

  const glassMat = trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xf9f5ee,
      metalness: 0,
      roughness: 0.07,
      transmission: 0.88,
      ior: 1.5,
      thickness: 0.36,
      transparent: true,
      opacity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.3,
    }),
  );

  const coffeeLiquidMat = trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0x1c0d07,
      metalness: 0.02,
      roughness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.25,
    }),
  );

  const coffeeCremaMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x8a5429,
      roughness: 0.48,
      metalness: 0.04,
      transparent: true,
      opacity: 0.78,
    }),
  );

  const coffeeGroundsMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x26160f,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const walnutCoasterMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      map: woodTex,
      color: 0x5c4234,
      roughness: 0.52,
      metalness: 0.08,
      envMapIntensity: 0.85,
    }),
  );

  const contactShadowMat = trackMaterial(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );

  // -------------------------------------------------------------------------
  // 0. BÓNG TIẾP XÚC & ĐẾ LÓT GỖ TRẦM (y: 0 -> 0.12)
  // -------------------------------------------------------------------------
  const shadowPlane = new THREE.Mesh(trackGeometry(new THREE.PlaneGeometry(3.4, 3.4)), contactShadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.004;
  rootGroup.add(shadowPlane);

  const coasterPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.12, 0.0),
    new THREE.Vector2(1.18, 0.04),
    new THREE.Vector2(1.18, 0.1),
    new THREE.Vector2(1.12, 0.125),
    new THREE.Vector2(0.76, 0.125),
    new THREE.Vector2(0.71, 0.1),
    new THREE.Vector2(0.0, 0.1),
  ];
  const coasterMesh = new THREE.Mesh(trackGeometry(new THREE.LatheGeometry(coasterPoints, 64)), walnutCoasterMat);
  coasterMesh.name = 'WoodenCoaster';
  rootGroup.add(coasterMesh);

  // Vòng chỉ Đồng cổ mảnh ôm mép đế gỗ
  const coasterRing = new THREE.Mesh(
    trackGeometry(new THREE.TorusGeometry(1.155, 0.01, 12, 64)),
    antiqueBrassMat,
  );
  coasterRing.rotation.x = Math.PI / 2;
  coasterRing.position.y = 0.11;
  rootGroup.add(coasterRing);

  // -------------------------------------------------------------------------
  // 1. LY THỦY TINH DÀY VÂN KHÍA TRUYỀN THỐNG (y: 0.10 -> 1.72)
  // -------------------------------------------------------------------------
  const glassPoints = [
    new THREE.Vector2(0.0, 0.105),
    new THREE.Vector2(0.56, 0.105),
    new THREE.Vector2(0.605, 0.145),
    new THREE.Vector2(0.625, 0.36),
    new THREE.Vector2(0.675, 1.05),
    new THREE.Vector2(0.735, 1.66),
    new THREE.Vector2(0.742, 1.705),
    new THREE.Vector2(0.715, 1.72),
    new THREE.Vector2(0.688, 1.7),
    new THREE.Vector2(0.635, 1.05),
    new THREE.Vector2(0.578, 0.36),
    new THREE.Vector2(0.53, 0.31),
    new THREE.Vector2(0.0, 0.305),
  ];
  const glassMesh = new THREE.Mesh(trackGeometry(new THREE.LatheGeometry(glassPoints, 64)), glassMat);
  glassMesh.name = 'GlassCup';
  glassMesh.renderOrder = 3;
  rootGroup.add(glassMesh);

  // 14 vân khía dọc tinh tế đặc trưng ly cà phê phin Việt Nam
  const ribGeo = trackGeometry(new THREE.CapsuleGeometry(0.022, 0.62, 4, 8));
  const ribCount = 14;
  for (let i = 0; i < ribCount; i += 1) {
    const angle = (i / ribCount) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, glassMat);
    const radius = 0.635;
    rib.position.set(Math.cos(angle) * radius, 0.62, Math.sin(angle) * radius);
    rib.rotation.y = -angle;
    rib.rotation.z = -0.055;
    rib.scale.set(0.45, 1, 1);
    rib.renderOrder = 3;
    rootGroup.add(rib);
  }

  // -------------------------------------------------------------------------
  // 2. PHẦN CÀ PHÊ NÂU ĐẬM TRONG LY + LỚP CREMA + GIỌT RƠI (y: 0.32 -> 1.15)
  // -------------------------------------------------------------------------
  const coffeePoints = [
    new THREE.Vector2(0.0, 0.32),
    new THREE.Vector2(0.545, 0.325),
    new THREE.Vector2(0.59, 0.72),
    new THREE.Vector2(0.625, 1.11),
    new THREE.Vector2(0.618, 1.135),
    new THREE.Vector2(0.56, 1.118),
    new THREE.Vector2(0.0, 1.114),
  ];
  const coffeeMesh = new THREE.Mesh(
    trackGeometry(new THREE.LatheGeometry(coffeePoints, 56)),
    coffeeLiquidMat,
  );
  coffeeMesh.name = 'CoffeeLiquid';
  coffeeMesh.renderOrder = 1;
  rootGroup.add(coffeeMesh);

  // Vòng crema nâu hổ phách sát thành ly
  const cremaRing = new THREE.Mesh(
    trackGeometry(new THREE.TorusGeometry(0.575, 0.036, 12, 56)),
    coffeeCremaMat,
  );
  cremaRing.rotation.x = Math.PI / 2;
  cremaRing.scale.set(1, 1, 0.25);
  cremaRing.position.y = 1.122;
  cremaRing.renderOrder = 2;
  rootGroup.add(cremaRing);

  // Vòng gợn rất mảnh ngay tâm mặt cà phê
  const rippleRing = new THREE.Mesh(
    trackGeometry(new THREE.TorusGeometry(0.11, 0.008, 8, 36)),
    coffeeCremaMat,
  );
  rippleRing.rotation.x = Math.PI / 2;
  rippleRing.scale.set(1, 1, 0.25);
  rippleRing.position.y = 1.12;
  rippleRing.renderOrder = 2;
  rootGroup.add(rippleRing);

  // Giọt cà phê đang rơi chậm dưới đáy đĩa lọc phin
  const dropletPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.034, 0.012),
    new THREE.Vector2(0.044, 0.044),
    new THREE.Vector2(0.032, 0.088),
    new THREE.Vector2(0.012, 0.132),
    new THREE.Vector2(0.0, 0.155),
  ];
  const dropletMesh = new THREE.Mesh(
    trackGeometry(new THREE.LatheGeometry(dropletPoints, 24)),
    coffeeLiquidMat,
  );
  dropletMesh.name = 'CoffeeDroplet';
  dropletMesh.position.y = 1.38;
  dropletMesh.renderOrder = 2;
  rootGroup.add(dropletMesh);

  // -------------------------------------------------------------------------
  // 3. ĐĨA ĐỠ PHIN (SAUCER FILTER PLATE, y: 1.66 -> 1.79)
  // -------------------------------------------------------------------------
  const saucerPoints = [
    new THREE.Vector2(0.54, 1.715),
    new THREE.Vector2(0.655, 1.715),
    new THREE.Vector2(0.67, 1.675), // Gờ định vị ôm miệng ly
    new THREE.Vector2(0.705, 1.675),
    new THREE.Vector2(0.725, 1.73),
    new THREE.Vector2(0.99, 1.745),
    new THREE.Vector2(1.045, 1.785), // Viền ngoài hơi uốn lên
    new THREE.Vector2(1.015, 1.8),
    new THREE.Vector2(0.96, 1.768),
    new THREE.Vector2(0.61, 1.758),
    new THREE.Vector2(0.54, 1.758),
  ];
  const saucerMesh = new THREE.Mesh(
    trackGeometry(new THREE.LatheGeometry(saucerPoints, 64)),
    brushedSteelMat,
  );
  saucerMesh.name = 'PhinFilterSaucer';
  rootGroup.add(saucerMesh);

  // Mâm lỗ lọc đồng tâm ở mặt trên & mặt dưới đĩa đỡ
  const filterDiscTop = new THREE.Mesh(
    trackGeometry(new THREE.CircleGeometry(0.565, 48)),
    perforatedPlateMat,
  );
  filterDiscTop.rotation.x = -Math.PI / 2;
  filterDiscTop.position.y = 1.758;
  rootGroup.add(filterDiscTop);

  const filterDiscBottom = new THREE.Mesh(
    trackGeometry(new THREE.CircleGeometry(0.565, 48)),
    perforatedPlateMat,
  );
  filterDiscBottom.rotation.x = Math.PI / 2;
  filterDiscBottom.position.y = 1.715;
  rootGroup.add(filterDiscBottom);

  // -------------------------------------------------------------------------
  // 4. THÂN PHIN KIM LOẠI PHAY XƯỚC + LƯỠI GÀI + TAY CẦM UỐN CONG (y: 1.76 -> 2.66)
  // -------------------------------------------------------------------------
  const bodyPoints = [
    new THREE.Vector2(0.575, 1.758),
    new THREE.Vector2(0.615, 1.765),
    new THREE.Vector2(0.595, 1.81),
    new THREE.Vector2(0.618, 2.02),
    new THREE.Vector2(0.635, 2.045), // Gờ dập nổi trang trí dưới
    new THREE.Vector2(0.622, 2.07),
    new THREE.Vector2(0.658, 2.41),
    new THREE.Vector2(0.674, 2.435), // Gờ dập nổi trang trí trên
    new THREE.Vector2(0.662, 2.46),
    new THREE.Vector2(0.688, 2.615),
    new THREE.Vector2(0.735, 2.648), // Miệng phin cuộn tròn
    new THREE.Vector2(0.728, 2.675),
    new THREE.Vector2(0.692, 2.668),
    new THREE.Vector2(0.662, 2.61),
    new THREE.Vector2(0.585, 1.81),
    new THREE.Vector2(0.56, 1.765),
  ];
  const bodyMesh = new THREE.Mesh(
    trackGeometry(new THREE.LatheGeometry(bodyPoints, 64)),
    brushedSteelMat,
  );
  bodyMesh.name = 'PhinChamberBody';
  rootGroup.add(bodyMesh);

  // Lớp bột cà phê rang mộc & lưỡi gài có lỗ lọc bên trong thân phin (thấy rõ khi mở nắp!)
  const groundsMesh = new THREE.Mesh(
    trackGeometry(new THREE.CylinderGeometry(0.585, 0.56, 0.24, 48)),
    coffeeGroundsMat,
  );
  groundsMesh.position.y = 1.91;
  rootGroup.add(groundsMesh);

  const innerPressDisc = new THREE.Mesh(
    trackGeometry(new THREE.CylinderGeometry(0.575, 0.575, 0.025, 48)),
    perforatedPlateMat,
  );
  innerPressDisc.position.y = 2.05;
  rootGroup.add(innerPressDisc);

  const innerPressStem = new THREE.Mesh(
    trackGeometry(new THREE.CylinderGeometry(0.032, 0.042, 0.34, 20)),
    polishedRimMat,
  );
  innerPressStem.position.y = 2.22;
  rootGroup.add(innerPressStem);

  const innerPressTab = new THREE.Mesh(
    trackGeometry(new THREE.TorusGeometry(0.075, 0.018, 10, 28, Math.PI)),
    antiqueBrassMat,
  );
  innerPressTab.position.y = 2.38;
  rootGroup.add(innerPressTab);

  // Tay cầm uốn cong mảnh + 2 pad gắn & đinh tán
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.665, 2.48, 0),
    new THREE.Vector3(0.95, 2.49, 0),
    new THREE.Vector3(1.08, 2.3, 0),
    new THREE.Vector3(1.04, 2.05, 0),
    new THREE.Vector3(0.86, 1.93, 0),
    new THREE.Vector3(0.615, 1.94, 0),
  ]);
  const handleGeo = trackGeometry(new THREE.TubeGeometry(handleCurve, 44, 0.04, 16, false));
  const handleMesh = new THREE.Mesh(handleGeo, polishedRimMat);
  handleMesh.scale.set(1, 1, 0.52); // Bản dẹt kiểu quai kim loại dập thủ công
  handleMesh.name = 'PhinHandle';
  rootGroup.add(handleMesh);

  const mountGeo = trackGeometry(new THREE.CylinderGeometry(0.055, 0.06, 0.03, 20));
  const rivetGeo = trackGeometry(new THREE.SphereGeometry(0.02, 12, 10));

  for (const [x, y] of [
    [0.665, 2.48],
    [0.615, 1.94],
  ]) {
    const pad = new THREE.Mesh(mountGeo, brushedSteelMat);
    pad.rotation.z = Math.PI / 2;
    pad.position.set(x, y, 0);
    rootGroup.add(pad);

    const rivet = new THREE.Mesh(rivetGeo, antiqueBrassMat);
    rivet.position.set(x + 0.02, y, 0);
    rootGroup.add(rivet);
  }

  // -------------------------------------------------------------------------
  // 5. NẮP PHIN VÒM BẬC + NÚM CẦM TIỆN TRÒN VIỀN ĐỒNG CỔ (y: 2.64 -> 3.06)
  // -------------------------------------------------------------------------
  const lidGroup = new THREE.Group();
  lidGroup.name = 'PhinLidGroup';

  const lidPoints = [
    new THREE.Vector2(0.0, 2.755),
    new THREE.Vector2(0.56, 2.752),
    new THREE.Vector2(0.655, 2.662), // Gờ trong chống trượt
    new THREE.Vector2(0.685, 2.662),
    new THREE.Vector2(0.715, 2.69),
    new THREE.Vector2(0.775, 2.68), // Mép nắp ôm tràn miệng phin
    new THREE.Vector2(0.782, 2.705),
    new THREE.Vector2(0.735, 2.735),
    new THREE.Vector2(0.635, 2.768),
    new THREE.Vector2(0.42, 2.805), // Mặt vòm dịu
    new THREE.Vector2(0.14, 2.82),
    new THREE.Vector2(0.0, 2.822),
  ];
  const lidDomeMesh = new THREE.Mesh(
    trackGeometry(new THREE.LatheGeometry(lidPoints, 64)),
    brushedSteelMat,
  );
  lidGroup.add(lidDomeMesh);

  // Vòng cổ Đồng cổ nhận diện thương hiệu TIỆM NGÀY XƯA
  const brassCollar = new THREE.Mesh(
    trackGeometry(new THREE.TorusGeometry(0.112, 0.017, 14, 48)),
    antiqueBrassMat,
  );
  brassCollar.rotation.x = Math.PI / 2;
  brassCollar.position.y = 2.835;
  lidGroup.add(brassCollar);

  // Núm cầm tiện tròn thanh lịch
  const knobPoints = [
    new THREE.Vector2(0.0, 2.82),
    new THREE.Vector2(0.098, 2.82),
    new THREE.Vector2(0.068, 2.875),
    new THREE.Vector2(0.062, 2.93),
    new THREE.Vector2(0.118, 2.978),
    new THREE.Vector2(0.125, 3.015),
    new THREE.Vector2(0.092, 3.048),
    new THREE.Vector2(0.0, 3.058),
  ];
  const knobMesh = new THREE.Mesh(
    trackGeometry(new THREE.LatheGeometry(knobPoints, 48)),
    polishedRimMat,
  );
  lidGroup.add(knobMesh);

  rootGroup.add(lidGroup);

  // Căn tâm dọc của toàn bộ cụm phin để xoay đẹp quanh trục trung tâm
  rootGroup.position.y = -1.48;

  function dispose() {
    for (const geo of geometries) {
      geo.dispose();
    }
    for (const mat of materials) {
      mat.dispose();
    }
    for (const tex of textures) {
      tex.dispose();
    }
  }

  return {
    rootGroup,
    lidGroup,
    dropletMesh,
    dispose,
  };
}
