import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { createVietnamesePhinModel } from '../../three/createVietnamesePhinModel';
import { CoffeeImage } from '../ui/CoffeeImage';

interface Phin3DViewerProps {
  onClose: () => void;
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(3.15, 1.65, 3.65);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.08, 0);
const MIN_DISTANCE = 3.1;
const MAX_DISTANCE = 6.8;

/**
 * Trình xem mô hình Phin cà phê Việt Nam 3D thực sự bằng Three.js (được nạp lazy theo nhu cầu).
 * - Render theo nhu cầu khi đứng yên; dừng hoàn toàn khi khuất viewport hoặc ẩn tab.
 * - Không chiếm quyền cuộn trang (wheel thường dành cho cuộn website; thu phóng qua nút +/-, phím +/-, pinch hoặc Ctrl+cuộn).
 * - Dọn dẹp toàn bộ geometry, material, texture, environment map và WebGL context khi unmount.
 */
export function Phin3DViewer({ onClose }: Phin3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const reducedMotion = prefersReducedMotion();

  const [webglState, setWebglState] = useState<'ready' | 'unsupported' | 'context_lost'>(() =>
    detectWebGLSupport() ? 'ready' : 'unsupported',
  );
  const [autoRotate, setAutoRotate] = useState(!reducedMotion);
  const [lidOpen, setLidOpen] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  const lidOpenRef = useRef(lidOpen);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const wakeRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate && !reducedMotion;
    }
    wakeRenderRef.current?.();
  }, [autoRotate, reducedMotion]);

  useEffect(() => {
    lidOpenRef.current = lidOpen;
    wakeRenderRef.current?.();
  }, [lidOpen]);

  const adjustAzimuth = useCallback((deltaRad: number) => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const offset = camera.position.clone().sub(controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.theta += deltaRad;
    offset.setFromSpherical(spherical);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    wakeRenderRef.current?.();
  }, []);

  const adjustPolar = useCallback((deltaRad: number) => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const offset = camera.position.clone().sub(controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.phi = Math.max(0.26, Math.min(Math.PI * 0.54, spherical.phi + deltaRad));
    offset.setFromSpherical(spherical);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    wakeRenderRef.current?.();
  }, []);

  const adjustZoom = useCallback((factor: number) => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const offset = camera.position.clone().sub(controls.target);
    const nextDist = Math.max(MIN_DISTANCE, Math.min(MAX_DISTANCE, offset.length() * factor));
    offset.setLength(nextDist);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    wakeRenderRef.current?.();
  }, []);

  const handleResetView = useCallback(() => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    camera.position.copy(DEFAULT_CAMERA_POS);
    controls.target.copy(DEFAULT_TARGET);
    controls.update();
    setLidOpen(false);
    wakeRenderRef.current?.();
  }, []);

  const handleCanvasKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          adjustAzimuth(0.28);
          break;
        case 'ArrowRight':
          event.preventDefault();
          adjustAzimuth(-0.28);
          break;
        case 'ArrowUp':
          event.preventDefault();
          adjustPolar(-0.14);
          break;
        case 'ArrowDown':
          event.preventDefault();
          adjustPolar(0.14);
          break;
        case '+':
        case '=':
          event.preventDefault();
          adjustZoom(0.88);
          break;
        case '-':
        case '_':
          event.preventDefault();
          adjustZoom(1.14);
          break;
        case 'r':
        case 'R':
          event.preventDefault();
          handleResetView();
          break;
        case ' ':
          event.preventDefault();
          if (!reducedMotion) {
            setAutoRotate((prev) => !prev);
          }
          break;
        default:
          break;
      }
    },
    [adjustAzimuth, adjustPolar, adjustZoom, handleResetView, reducedMotion],
  );

  useEffect(() => {
    if (webglState !== 'ready') return undefined;

    const mountNode = mountRef.current;
    if (!mountNode) return undefined;
    const container: HTMLDivElement = mountNode;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglState('unsupported');
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Bản đồ phản chiếu studio (PMREM RoomEnvironment) tạo độ bóng thật cho kim loại & thủy tinh
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.copy(DEFAULT_CAMERA_POS);
    cameraRef.current = camera;

    // Ánh sáng studio vàng ấm (Dark Cinematic Luxury)
    const hemiLight = new THREE.HemisphereLight(0xfbeed9, 0x261a14, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe1b5, 2.3);
    keyLight.position.set(4.2, 6.2, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd9ae70, 1.55);
    rimLight.position.set(-4.5, 3.6, -3.5);
    scene.add(rimLight);

    const frontWarmFill = new THREE.PointLight(0xe6c79a, 1.1, 14, 1.6);
    frontWarmFill.position.set(-1.8, 1.4, 3.6);
    scene.add(frontWarmFill);

    const phin = createVietnamesePhinModel();
    scene.add(phin.rootGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    // Không chiếm quyền cuộn chuột thông thường của website (zoom qua nút +/-, phím +/-, pinch hoặc Ctrl+cuộn)
    controls.enableZoom = false;
    controls.minDistance = MIN_DISTANCE;
    controls.maxDistance = MAX_DISTANCE;
    controls.minPolarAngle = 0.24;
    controls.maxPolarAngle = Math.PI * 0.55;
    controls.autoRotate = autoRotateRef.current && !reducedMotion;
    controls.autoRotateSpeed = 0.85;
    controls.update();
    controlsRef.current = controls;

    // Vòng render theo nhu cầu: tự ngắt hoàn toàn khi mô hình nghỉ, khuất viewport hoặc tab bị ẩn
    let rafId = 0;
    let isInViewport = true;
    let isTabVisible = !document.hidden;
    let activeFramesLeft = 45;
    let lidProgress = 0;
    let dropletPhase = 0;

    function stopLoop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function renderStep() {
      rafId = 0;
      if (!isInViewport || !isTabVisible) return;

      const targetLid = lidOpenRef.current ? 1 : 0;
      const lidDelta = targetLid - lidProgress;
      const lidMoving = Math.abs(lidDelta) > 0.002;
      if (lidMoving) {
        lidProgress += lidDelta * 0.12;
      } else {
        lidProgress = targetLid;
      }

      phin.lidGroup.position.set(lidProgress * 0.44, lidProgress * 0.56, 0);
      phin.lidGroup.rotation.z = -lidProgress * 0.26;

      const isAutoSpinning = autoRotateRef.current && !reducedMotion;
      if (isAutoSpinning) {
        dropletPhase = (dropletPhase + 0.012) % 1;
        const dropOffset = Math.pow(dropletPhase, 2.2) * 0.24;
        phin.dropletMesh.position.y = 1.4 - dropOffset;
        const dropScale = dropletPhase < 0.85 ? 0.72 + dropletPhase * 0.35 : 1 - (dropletPhase - 0.85) * 4;
        phin.dropletMesh.scale.setScalar(Math.max(0.25, dropScale));
      } else {
        phin.dropletMesh.position.y = 1.38;
        phin.dropletMesh.scale.setScalar(1);
      }

      controls.update();
      renderer.render(scene, camera);

      if (activeFramesLeft > 0) {
        activeFramesLeft -= 1;
      }

      if (isAutoSpinning || lidMoving || activeFramesLeft > 0) {
        rafId = window.requestAnimationFrame(renderStep);
      }
    }

    function wakeRender(frames = 45) {
      activeFramesLeft = Math.max(activeFramesLeft, frames);
      if (!rafId && isInViewport && isTabVisible) {
        rafId = window.requestAnimationFrame(renderStep);
      }
    }

    wakeRenderRef.current = () => wakeRender(50);

    function onControlsChange() {
      wakeRender(32);
    }

    function onControlsStart() {
      wakeRender(60);
    }

    function onCtrlWheel(event: WheelEvent) {
      if (!event.ctrlKey) return;
      event.preventDefault();
      adjustZoom(event.deltaY > 0 ? 1.09 : 0.91);
    }

    // Hỗ trợ thu phóng hai ngón trên màn hình cảm ứng mà không chặn cuộn dọc 1 ngón
    let lastPinchDist = 0;
    function onTouchMove(event: TouchEvent) {
      if (event.touches.length !== 2) {
        lastPinchDist = 0;
        return;
      }
      const dx = event.touches[0].clientX - event.touches[1].clientX;
      const dy = event.touches[0].clientY - event.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (lastPinchDist > 0 && Math.abs(dist - lastPinchDist) > 3) {
        adjustZoom(dist > lastPinchDist ? 0.96 : 1.04);
      }
      lastPinchDist = dist;
    }

    function onTouchEnd() {
      lastPinchDist = 0;
    }

    function onContextLost(event: Event) {
      event.preventDefault();
      stopLoop();
      setWebglState('context_lost');
    }

    function onContextRestored() {
      setWebglState('ready');
      wakeRender(40);
    }

    function onVisibilityChange() {
      isTabVisible = !document.hidden;
      if (!isTabVisible) {
        stopLoop();
      } else if (isInViewport) {
        wakeRender(20);
      }
    }

    controls.addEventListener('change', onControlsChange);
    controls.addEventListener('start', onControlsStart);
    renderer.domElement.addEventListener('wheel', onCtrlWheel, { passive: false });
    renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: true });
    renderer.domElement.addEventListener('touchend', onTouchEnd, { passive: true });
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
    document.addEventListener('visibilitychange', onVisibilityChange);

    let ro: ResizeObserver | null = null;
    if (typeof window.ResizeObserver === 'function') {
      ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nextW = Math.max(Math.round(entry.contentRect.width), 280);
        const nextH = Math.max(Math.round(entry.contentRect.height), 280);
        camera.aspect = nextW / nextH;
        camera.updateProjectionMatrix();
        renderer.setSize(nextW, nextH, false);
        wakeRender(12);
      });
      ro.observe(container);
    }

    let io: IntersectionObserver | null = null;
    if (typeof window.IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        (entries) => {
          isInViewport = Boolean(entries[0]?.isIntersecting);
          if (!isInViewport) {
            stopLoop();
          } else if (isTabVisible) {
            wakeRender(20);
          }
        },
        { threshold: 0.05 },
      );
      io.observe(container);
    }

    wakeRender(40);

    return () => {
      stopLoop();
      wakeRenderRef.current = null;
      controlsRef.current = null;
      cameraRef.current = null;

      io?.disconnect();
      ro?.disconnect();
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();

      renderer.domElement.removeEventListener('wheel', onCtrlWheel);
      renderer.domElement.removeEventListener('touchmove', onTouchMove);
      renderer.domElement.removeEventListener('touchend', onTouchEnd);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      phin.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Trình duyệt có thể bỏ qua forceContextLoss nếu ngữ cảnh đã giải phóng
      }
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [adjustZoom, reducedMotion, webglState]);

  if (webglState !== 'ready') {
    return (
      <div className="relative flex h-full min-h-[380px] w-full flex-col overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark)] lg:min-h-[480px]">
        <CoffeeImage
          src="/images/hero-phin.webp"
          alt="Ảnh tĩnh dự phòng phin cà phê Việt Nam"
          width={1080}
          height={810}
          className="h-full min-h-[260px] w-full flex-1 object-cover opacity-80"
          fallbackClassName="h-full min-h-[260px] w-full flex-1"
        />
        <div
          role="status"
          className="border-t border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)]/95 p-4 text-[13.5px] text-[var(--color-text-on-dark-muted)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-highlight-on-dark)]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <p>
              {webglState === 'context_lost'
                ? 'Ngữ cảnh đồ họa WebGL tạm thời bị gián đoạn. Hệ thống đã chuyển về ảnh tĩnh dự phòng an toàn.'
                : 'Thiết bị hoặc trình duyệt hiện chưa hỗ trợ WebGL để hiển thị mô hình 3D. Bạn vẫn có thể xem ảnh minh họa phin cà phê tại đây.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border-dark-strong)] bg-[var(--color-surface-dark)]">
      {/* Khung Canvas 3D WebGL có hỗ trợ điều khiển bàn phím */}
      <div
        role="application"
        tabIndex={0}
        onKeyDown={handleCanvasKeyDown}
        aria-label="Mô hình phin cà phê Việt Nam 3D xoay 360 độ. Dùng phím mũi tên để xoay, dấu cộng trừ để thu phóng, phím R đặt lại góc nhìn, phím Space bật hoặc tắt tự xoay."
        className="relative h-[340px] w-full cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-highlight-on-dark)] sm:h-[400px] lg:h-[430px]"
        style={{
          background:
            'radial-gradient(ellipse 68% 68% at 50% 42%, rgb(196 164 119 / 0.16) 0%, rgb(35 26 21 / 0.92) 60%, var(--color-surface-dark-deep) 100%)',
        }}
      >
        <div ref={mountRef} className="h-full w-full" />

        {/* Nhãn chỉ dẫn tinh tế góc trên */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <span className="rounded-[var(--badge-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)]/82 px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-highlight-on-dark)] backdrop-blur-xs">
            Phin 3D · Kéo xoay 360°
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng mô hình 3D và giải phóng bộ nhớ đồ họa"
          className="absolute top-3 right-3 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)]/85 text-[var(--color-text-on-dark-muted)] transition-colors duration-[var(--tnx-duration-fast)] hover:border-[var(--color-highlight-on-dark)] hover:text-[var(--color-text-on-dark)]"
        >
          <X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>

      {/* Thanh công cụ điều khiển trực quan & hỗ trợ bàn phím/mobile */}
      <div
        role="toolbar"
        aria-label="Điều khiển mô hình phin cà phê 3D"
        className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] px-3.5 py-3"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => adjustAzimuth(0.42)}
            aria-label="Xoay mô hình sang trái"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[var(--btn-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark)]/75 text-[var(--color-text-on-dark-muted)] transition-colors hover:border-[var(--color-highlight-on-dark)] hover:text-[var(--color-text-on-dark)] lg:min-h-[36px] lg:min-w-[36px]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => adjustAzimuth(-0.42)}
            aria-label="Xoay mô hình sang phải"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[var(--btn-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark)]/75 text-[var(--color-text-on-dark-muted)] transition-colors hover:border-[var(--color-highlight-on-dark)] hover:text-[var(--color-text-on-dark)] lg:min-h-[36px] lg:min-w-[36px]"
          >
            <RotateCw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => adjustZoom(0.86)}
            aria-label="Phóng to mô hình phin"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[var(--btn-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark)]/75 text-[var(--color-text-on-dark-muted)] transition-colors hover:border-[var(--color-highlight-on-dark)] hover:text-[var(--color-text-on-dark)] lg:min-h-[36px] lg:min-w-[36px]"
          >
            <ZoomIn className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => adjustZoom(1.16)}
            aria-label="Thu nhỏ mô hình phin"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[var(--btn-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark)]/75 text-[var(--color-text-on-dark-muted)] transition-colors hover:border-[var(--color-highlight-on-dark)] hover:text-[var(--color-text-on-dark)] lg:min-h-[36px] lg:min-w-[36px]"
          >
            <ZoomOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLidOpen((prev) => !prev)}
            aria-pressed={lidOpen}
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] border px-3 text-[12.5px] font-medium transition-colors lg:min-h-[36px] ${
              lidOpen
                ? 'border-[var(--color-highlight-on-dark)] bg-[var(--color-highlight-on-dark)]/20 text-[var(--color-highlight-on-dark)]'
                : 'border-[var(--color-border-dark)] bg-[var(--color-surface-dark)]/75 text-[var(--color-text-on-dark-muted)] hover:border-[var(--color-highlight-on-dark)] hover:text-[var(--color-text-on-dark)]'
            }`}
          >
            {lidOpen ? (
              <EyeOff className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{lidOpen ? 'Đậy nắp phin' : 'Mở nắp phin'}</span>
          </button>

          <button
            type="button"
            disabled={reducedMotion}
            onClick={() => setAutoRotate((prev) => !prev)}
            aria-pressed={autoRotate && !reducedMotion}
            title={
              reducedMotion
                ? 'Tự xoay chậm đã tắt theo chế độ giảm chuyển động của thiết bị'
                : undefined
            }
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] border px-3 text-[12.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-[36px] ${
              autoRotate && !reducedMotion
                ? 'border-[var(--color-highlight-on-dark)] bg-[var(--color-highlight-on-dark)]/20 text-[var(--color-highlight-on-dark)]'
                : 'border-[var(--color-border-dark)] bg-[var(--color-surface-dark)]/75 text-[var(--color-text-on-dark-muted)] hover:border-[var(--color-highlight-on-dark)] hover:text-[var(--color-text-on-dark)]'
            }`}
          >
            {autoRotate && !reducedMotion ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{autoRotate && !reducedMotion ? 'Dừng xoay' : 'Tự xoay'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark)]/75 px-3 text-[12.5px] font-medium text-[var(--color-text-on-dark-muted)] transition-colors hover:border-[var(--color-highlight-on-dark)] hover:text-[var(--color-text-on-dark)] lg:min-h-[36px]"
          >
            <span>Đặt lại góc nhìn</span>
          </button>
        </div>
      </div>
    </div>
  );
}
