import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Play, Pause, RotateCcw, Box, AlertCircle, Loader2, Sparkles, Eye, X } from "lucide-react";

interface ThreeDViewerProps {
  modelUrl: string;
  title?: string;
  onClose?: () => void;
  height?: string;
}

export const ThreeDViewer: React.FC<ThreeDViewerProps> = ({
  modelUrl,
  title = "3D Model Viewer",
  onClose,
  height = "h-80 sm:h-96"
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAutoRotate, setIsAutoRotate] = useState(true);
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    if (!containerRef.current || !modelUrl) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const heightPx = container.clientHeight;

    setLoading(true);
    setError(null);

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0d1117");

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / heightPx, 0.1, 1000);
    camera.position.set(0, 1.5, 3.5);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, heightPx);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Clear previous canvas if any
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 2.0;
    controlsRef.current = controls;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.8);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 2.5);
    dirLight1.position.set(5, 10, 7);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x0066ff, 1.2);
    dirLight2.position.set(-5, -5, -5);
    scene.add(dirLight2);

    // Grid Floor Helper
    const gridHelper = new THREE.GridHelper(10, 20, 0x0066ff, 0x30363d);
    gridHelper.position.y = 0;
    scene.add(gridHelper);

    // GLTF Loader
    const loader = new GLTFLoader();
    let loadedObject: THREE.Object3D | null = null;

    loader.load(
      modelUrl,
      (gltf) => {
        loadedObject = gltf.scene;

        // Compute bounding box to center & scale
        const box = new THREE.Box3().setFromObject(loadedObject);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        // Adjust position so bottom sits on grid
        loadedObject.position.x += (loadedObject.position.x - center.x);
        loadedObject.position.y += (loadedObject.position.y - box.min.y);
        loadedObject.position.z += (loadedObject.position.z - center.z);

        // Adjust camera position based on size
        const maxDim = Math.max(size.x, size.y, size.z);
        const fov = camera.fov * (Math.PI / 180);
        let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 2.2;
        cameraZ = Math.max(cameraZ, 2.5);

        camera.position.set(0, maxDim * 0.6, cameraZ);
        controls.target.set(0, maxDim * 0.4, 0);
        controls.update();

        scene.add(loadedObject);
        setLoading(false);
      },
      undefined,
      (err) => {
        console.error("3D Model load error:", err);
        setError("تعذر تحميل نموذج الـ 3D. تأكد من أن الرابط مباشر لصيغة .glb أو .gltf");
        setLoading(false);
      }
    );

    // Animation Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current) return;
      const newW = containerRef.current.clientWidth;
      const newH = containerRef.current.clientHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      renderer.dispose();
      controls.dispose();
      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelUrl]);

  const toggleAutoRotate = () => {
    if (controlsRef.current) {
      const nextState = !isAutoRotate;
      controlsRef.current.autoRotate = nextState;
      setIsAutoRotate(nextState);
    }
  };

  const resetCamera = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  return (
    <div className={`relative w-full ${height} bg-[#0d1117] rounded-2xl overflow-hidden border border-slate-800 shadow-2xl group`}>
      {/* Top Overlay Controls */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-700/60 shadow-lg pointer-events-auto">
          <Box className="w-4 h-4 text-blue-400 animate-pulse" />
          <span className="text-xs font-semibold text-slate-200 truncate max-w-[150px] sm:max-w-[200px]">
            {title}
          </span>
          <span className="bg-blue-600/30 text-blue-400 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold">
            3D GLB
          </span>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={toggleAutoRotate}
            title={isAutoRotate ? "إيقاف الدوران" : "تشغيل الدوران"}
            className="p-2 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white rounded-full border border-slate-700/60 backdrop-blur-md transition-all shadow-md"
          >
            {isAutoRotate ? <Pause className="w-4 h-4 text-amber-400" /> : <Play className="w-4 h-4 text-emerald-400" />}
          </button>

          <button
            type="button"
            onClick={resetCamera}
            title="إعادة ضبط الكاميرا"
            className="p-2 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white rounded-full border border-slate-700/60 backdrop-blur-md transition-all shadow-md"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-red-600/90 hover:bg-red-600 text-white text-xs font-bold rounded-full backdrop-blur-md transition-all flex items-center gap-1 shadow-lg"
            >
              <X className="w-4 h-4" />
              <span>إغلاق العارض</span>
            </button>
          )}
        </div>
      </div>

      {/* Canvas Container */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm text-slate-300 gap-3">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <p className="text-xs font-medium text-slate-300">جاري تحميل المجسم الـ 3D...</p>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/90 text-red-400 p-6 text-center gap-3">
          <AlertCircle className="w-10 h-10 text-red-500" />
          <p className="text-sm font-semibold">{error}</p>
          <a
            href={modelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg border border-slate-700 transition"
          >
            فتح رابط المجسم المباشر
          </a>
        </div>
      )}

      {/* Bottom Hint */}
      {!loading && !error && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
          <div className="bg-slate-900/70 backdrop-blur-md px-3 py-1 rounded-full border border-slate-800 text-[11px] text-slate-400 shadow-md flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-blue-400" />
            <span>اسحب للتدوير | استخدم العجلة للتكبير</span>
          </div>
        </div>
      )}
    </div>
  );
};
