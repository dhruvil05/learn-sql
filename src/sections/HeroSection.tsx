import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ArrowDown, Play } from 'lucide-react';

const vertexShader = `
precision highp float;
uniform float uTime;
uniform float uScale;
uniform float uWidth;
attribute float aPosition;
varying vec3 vColor;
varying float vAlpha;

#define PI 3.141592653589793
vec3 color1 = vec3(0.086, 0.243, 0.227);

void main() {
  vec3 newPosition = position;
  float x = position.x + uTime;
  float progress = fract(x / uScale);
  progress = smoothstep(0.0, 0.1, progress) - smoothstep(0.9, 1.0, progress);
  float line = smoothstep(1.0 - uWidth, 1.0, sin(progress * PI));
  newPosition.z += (position.z + (sin(uTime * 0.5) * 0.5 + 0.5) * 2.0) * line;
  vColor = color1;
  vAlpha = line;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
  gl_PointSize = 2.0;
}
`;

const fragmentShader = `
precision highp float;
uniform vec3 uPrimaryColor;
uniform vec3 uBackgroundColor;
uniform float uLineDensity;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 finalColor = mix(uBackgroundColor, vColor, vAlpha);
  float alpha = smoothstep(0.0, 1.0, vAlpha);
  gl_FragColor = vec4(finalColor, alpha * uLineDensity);
}
`;

function getWrappedX(x: number, width: number): number {
  return ((x % width) + width) % width;
}

interface HeroSectionProps {
  onStartLearning: () => void;
  onOpenPlayground: () => void;
}

const HeroSection = ({ onStartLearning, onOpenPlayground }: HeroSectionProps) => {
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(
      -container.offsetWidth / 2,
      container.offsetWidth / 2,
      container.offsetHeight / 2,
      -container.offsetHeight / 2,
      0.1,
      1000
    );
    camera.position.z = 100;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(container.offsetWidth, container.offsetHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const uniforms = {
      uTime: { value: 0 },
      uSpeed: { value: 0.2 },
      uScale: { value: 30.0 },
      uWidth: { value: 0.5 },
      uWaveIntensity: { value: 4.5 },
      uLineDensity: { value: 0.4 },
      uPrimaryColor: { value: new THREE.Color(0.086, 0.243, 0.227) },
      uBackgroundColor: { value: new THREE.Color(0.98, 0.98, 0.98) },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
    });

    // Create grid
    const gap = 12;
    const totalCols = Math.min(80, Math.floor(container.offsetWidth / gap));
    const totalRows = Math.min(36, Math.floor(container.offsetHeight / gap));
    const lineWidth = totalCols * gap;

    const points: THREE.Vector3[] = [];
    const aPositionValues: number[] = [];

    for (let r = 0; r < totalRows; r++) {
      const y = (totalRows / 2 - r) * gap;
      const z = Math.random() * 50 - 150;
      for (let c = 0; c < totalCols; c++) {
        const baseX = (c - totalCols / 2) * gap;
        points.push(new THREE.Vector3(getWrappedX(baseX, lineWidth), y, z));
        aPositionValues.push(c % 2 === 0 ? 1 : -1);
      }
    }

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(points.length * 3);
    for (let i = 0; i < points.length; i++) {
      positions[i * 3] = points[i].x;
      positions[i * 3 + 1] = points[i].y;
      positions[i * 3 + 2] = points[i].z;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aPosition', new THREE.BufferAttribute(new Float32Array(aPositionValues), 1));

    const pointCloud = new THREE.Points(geometry, material);
    scene.add(pointCloud);

    // Create lines
    const lineGeometries: THREE.BufferGeometry[] = [];
    const lineMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color(0.086, 0.243, 0.227),
      transparent: true,
      opacity: 0.3,
    });

    for (let i = 0; i < totalCols - 1; i++) {
      for (let j = 0; j < totalRows; j++) {
        const idx = i * totalRows + j;
        const nextIdx = (i + 1) * totalRows + j;
        const lineGeo = new THREE.BufferGeometry();
        const linePos = new Float32Array(6);
        linePos[0] = positions[idx * 3];
        linePos[1] = positions[idx * 3 + 1];
        linePos[2] = positions[idx * 3 + 2];
        linePos[3] = positions[nextIdx * 3];
        linePos[4] = positions[nextIdx * 3 + 1];
        linePos[5] = positions[nextIdx * 3 + 2];
        lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
        lineGeometries.push(lineGeo);
        const line = new THREE.Line(lineGeo, lineMaterial);
        scene.add(line);
      }
    }

    let time = 0;
    let animationId: number;

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      time += 0.01;
      uniforms.uTime.value = time * uniforms.uSpeed.value;

      // Update line positions with wrapping
      for (let i = 0; i < totalCols - 1; i++) {
        const baseX = (i - totalCols / 2) * gap;
        const nextX = getWrappedX((i + 1 - totalCols / 2) * gap, lineWidth);
        for (let j = 0; j < totalRows; j++) {
          const idx = i * totalRows + j;
          const nextIdx = (i + 1) * totalRows + j;
          const geo = lineGeometries[idx];
          if (geo && geo.attributes.position) {
            const pos = geo.attributes.position as THREE.BufferAttribute;
            pos.setXYZ(0, baseX, positions[idx * 3 + 1], positions[idx * 3 + 2]);
            pos.setXYZ(1, nextX, positions[nextIdx * 3 + 1], positions[nextIdx * 3 + 2]);
            pos.needsUpdate = true;
          }
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    // Handle resize
    const handleResize = () => {
      if (!container) return;
      const w = container.offsetWidth;
      const h = container.offsetHeight;
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      lineGeometries.forEach(g => g.dispose());
      lineMaterial.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section className="relative w-full min-h-[90vh] flex items-center justify-center overflow-hidden">
      {/* Canvas background */}
      <div
        ref={canvasContainerRef}
        className="absolute inset-0 w-full h-full"
        style={{ zIndex: 1 }}
      />

      {/* Content overlay */}
      <div className="relative z-10 text-center px-6 max-w-3xl mx-auto" style={{ zIndex: 2 }}>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 backdrop-blur-sm border border-[#e5e5e5] mb-8 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
          <span className="text-sm font-medium text-[#525252]">Interactive SQL Learning Platform</span>
        </div>

        <h1 className="text-5xl md:text-6xl font-bold text-[#1a1a1a] mb-6 tracking-tight leading-tight">
          Master SQL
          <br />
          <span className="text-[#163e3a]">the Easy Way</span>
        </h1>

        <p className="text-lg md:text-xl text-[#525252] mb-10 max-w-2xl mx-auto leading-relaxed">
          Transform static documentation into interactive, hands-on knowledge.
          From basic queries to advanced window functions — learn by doing.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={onStartLearning}
            className="group px-8 py-3.5 bg-[#163e3a] text-white font-semibold rounded-lg 
                       hover:bg-[#1f4f4a] transition-all duration-200 hover:scale-[1.02]
                       shadow-lg shadow-[#163e3a]/20 flex items-center gap-2"
          >
            Start Learning
            <ArrowDown size={18} className="group-hover:translate-y-0.5 transition-transform" />
          </button>

          <button
            onClick={onOpenPlayground}
            className="px-8 py-3.5 bg-white text-[#163e3a] font-semibold rounded-lg 
                       border border-[#e5e5e5] hover:bg-[#f3f4f6] transition-all duration-200
                       flex items-center gap-2"
          >
            <Play size={18} />
            Open Playground
          </button>
        </div>

        {/* Stats */}
        <div className="mt-16 flex items-center justify-center gap-8 md:gap-12">
          {[
            { value: '6', label: 'Phases' },
            { value: '25+', label: 'Topics' },
            { value: '30+', label: 'Exercises' },
          ].map(stat => (
            <div key={stat.label} className="text-center">
              <div className="text-2xl md:text-3xl font-bold text-[#163e3a]">{stat.value}</div>
              <div className="text-sm text-[#737373] mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
