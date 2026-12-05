import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PdfCategory } from '../types/library';

interface HeroScene3DProps {
  onSelectCategory?: (category: PdfCategory) => void;
  onHoverLabel?: (label: string | null) => void;
}

interface FloatingItem {
  group: THREE.Group;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  floatPhase: number;
  floatAmp: number;
  rotSpeed: number;
  targetScale: number;
  category: PdfCategory;
  label: string;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBookCoverTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  bgTop: string,
  bgBottom: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 680);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 680);

  // Architectural hairline grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 40; x < 512; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 680);
    ctx.stroke();
  }
  for (let y = 40; y < 680; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Spine/cover accent bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(44, 52, 92, 6);

  // Brand tag
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SIDDHARTH STUDIES', 44, 92);

  // Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 40px "Outfit", sans-serif';
  const words = title.split(' ');
  let line = '';
  let y = 210;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > 410) {
      ctx.fillText(line, 44, y);
      line = word;
      y += 50;
    } else {
      line = next;
    }
  }
  if (line) ctx.fillText(line, 44, y);

  // Subtitle
  ctx.fillStyle = 'rgba(191, 219, 254, 0.9)';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 44, y + 54);

  // Geometric crest bottom-right
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(412, 566, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(384, 566);
  ctx.lineTo(440, 566);
  ctx.moveTo(412, 538);
  ctx.lineTo(412, 594);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createPdfPageTexture(
  heading: string,
  badgeText: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 512, 680);

  // Header band
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 512, 118);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 118, 512, 7);

  ctx.fillStyle = '#93C5FD';
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(badgeText, 36, 44);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px "Outfit", sans-serif';
  ctx.fillText(heading, 36, 86);

  // Simulated clean exam paper layout lines & diagram box
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(36, 162, 230, 14);
  ctx.fillStyle = '#94A3B8';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(36, 198 + i * 24, 420 - (i % 2) * 55, 9);
  }

  // Diagram preview panel
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 316, 440, 150);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(70, 434);
  ctx.quadraticCurveTo(185, 338, 300, 396);
  ctx.quadraticCurveTo(380, 436, 444, 344);
  ctx.stroke();

  // Bottom question rows
  ctx.fillStyle = '#334155';
  ctx.fillRect(36, 502, 190, 12);
  ctx.fillStyle = '#94A3B8';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(36, 534 + i * 24, 430 - (i % 3) * 40, 9);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createBookGroup(
  title: string,
  subtitle: string,
  coverColor: number,
  accentHex: string,
  bgTop: string,
  bgBottom: string,
  maxAnisotropy: number,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] }
): THREE.Group {
  const group = new THREE.Group();

  const coverTexture = createBookCoverTexture(title, subtitle, accentHex, bgTop, bgBottom, maxAnisotropy);
  disposables.textures.push(coverTexture);

  const coverMat = new THREE.MeshStandardMaterial({
    color: coverColor,
    roughness: 0.72,
    metalness: 0.08,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: coverTexture,
    roughness: 0.45,
    metalness: 0.08,
  });
  const pagesMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.92,
    metalness: 0.0,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.88,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.65,
    metalness: 0.05,
  });

  disposables.materials.push(coverMat, frontMat, pagesMat, brassMat, ribbonMat);

  // 1. Front cover board
  const boardGeo = new THREE.BoxGeometry(1.48, 2.02, 0.055);
  // 2. Inner page block
  const pageBlockGeo = new THREE.BoxGeometry(1.38, 1.92, 0.24);
  // 3. Spine cylinder half-shell
  const spineGeo = new THREE.CylinderGeometry(0.175, 0.175, 2.02, 20, 1, false, Math.PI * 0.5, Math.PI);
  // 4. Spine decorative bands
  const bandGeo = new THREE.TorusGeometry(0.18, 0.014, 10, 20, Math.PI);
  // 5. Front cover face plate
  const facePlateGeo = new THREE.PlaneGeometry(1.44, 1.98);
  // 6. Bookmark ribbon
  const ribbonGeo = new THREE.BoxGeometry(0.09, 0.42, 0.014);
  // 7. Brass corner clip
  const clipGeo = new THREE.BoxGeometry(0.16, 0.16, 0.075);

  disposables.geometries.push(boardGeo, pageBlockGeo, spineGeo, bandGeo, facePlateGeo, ribbonGeo, clipGeo);

  const frontBoard = new THREE.Mesh(boardGeo, coverMat);
  frontBoard.position.set(0, 0, 0.145);
  frontBoard.castShadow = true;
  frontBoard.receiveShadow = true;

  const backBoard = new THREE.Mesh(boardGeo, coverMat);
  backBoard.position.set(0, 0, -0.145);
  backBoard.castShadow = true;
  backBoard.receiveShadow = true;

  const pages = new THREE.Mesh(pageBlockGeo, pagesMat);
  pages.position.set(0.03, 0, 0);
  pages.castShadow = true;
  pages.receiveShadow = true;

  const spine = new THREE.Mesh(spineGeo, coverMat);
  spine.position.set(-0.72, 0, 0);
  spine.rotation.y = Math.PI;
  spine.castShadow = true;

  const facePlate = new THREE.Mesh(facePlateGeo, frontMat);
  facePlate.position.set(0, 0, 0.174);

  const topBand = new THREE.Mesh(bandGeo, brassMat);
  topBand.position.set(-0.72, 0.66, 0);
  topBand.rotation.set(Math.PI / 2, 0, -Math.PI / 2);

  const bottomBand = new THREE.Mesh(bandGeo, brassMat);
  bottomBand.position.set(-0.72, -0.66, 0);
  bottomBand.rotation.set(Math.PI / 2, 0, -Math.PI / 2);

  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.position.set(0.24, -1.12, 0.02);
  ribbon.rotation.z = 0.06;

  const cornerClip = new THREE.Mesh(clipGeo, brassMat);
  cornerClip.position.set(0.68, 0.95, 0.145);

  group.add(frontBoard, backBoard, pages, spine, facePlate, topBand, bottomBand, ribbon, cornerClip);
  return group;
}

function createPdfFolioGroup(
  heading: string,
  badgeText: string,
  accentHex: string,
  maxAnisotropy: number,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] }
): THREE.Group {
  const group = new THREE.Group();

  const sheetTexture = createPdfPageTexture(heading, badgeText, accentHex, maxAnisotropy);
  disposables.textures.push(sheetTexture);

  const frontSheetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sheetTexture,
    roughness: 0.38,
    metalness: 0.05,
  });
  const backSheetMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.78,
    metalness: 0.05,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.28,
    metalness: 0.75,
  });
  const glassTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.45,
  });

  disposables.materials.push(frontSheetMat, backSheetMat, frameMat, glassTrimMat);

  const mainSheetGeo = new THREE.BoxGeometry(1.38, 1.84, 0.028);
  const faceGeo = new THREE.PlaneGeometry(1.34, 1.8);
  const backSheetGeo = new THREE.BoxGeometry(1.36, 1.82, 0.022);
  const clipBarGeo = new THREE.BoxGeometry(0.62, 0.1, 0.055);
  const trimGeo = new THREE.BoxGeometry(1.44, 1.9, 0.015);

  disposables.geometries.push(mainSheetGeo, faceGeo, backSheetGeo, clipBarGeo, trimGeo);

  const mainSheet = new THREE.Mesh(mainSheetGeo, backSheetMat);
  mainSheet.castShadow = true;

  const frontFace = new THREE.Mesh(faceGeo, frontSheetMat);
  frontFace.position.z = 0.016;

  const secondarySheet = new THREE.Mesh(backSheetGeo, backSheetMat);
  secondarySheet.position.set(0.11, -0.09, -0.07);
  secondarySheet.rotation.z = -0.08;

  const clipBar = new THREE.Mesh(clipBarGeo, frameMat);
  clipBar.position.set(0, 0.92, 0.015);

  const glassBackplate = new THREE.Mesh(trimGeo, glassTrimMat);
  glassBackplate.position.set(-0.04, 0.04, -0.14);

  group.add(mainSheet, frontFace, secondarySheet, clipBar, glassBackplate);
  return group;
}

function createAstrolabeGroup(
  isSoftwareGl: boolean,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] }
): THREE.Group {
  const group = new THREE.Group();

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x60a5fa,
    roughness: 0.08,
    metalness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.85,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 1,
    ior: 1.55,
    thickness: 1.2,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const outerRingMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    roughness: 0.22,
    metalness: 0.88,
  });
  const innerRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.24,
    metalness: 0.85,
  });
  const coreLightMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.4,
  });

  disposables.materials.push(crystalMat, outerRingMat, innerRingMat, coreLightMat);

  const coreGeo = new THREE.IcosahedronGeometry(0.46, 0);
  const innerCoreGeo = new THREE.OctahedronGeometry(0.24, 0);
  const outerTorusGeo = new THREE.TorusGeometry(0.82, 0.036, 16, 48);
  const midTorusGeo = new THREE.TorusGeometry(0.66, 0.028, 16, 44);
  const finialGeo = new THREE.ConeGeometry(0.055, 0.16, 12);

  disposables.geometries.push(coreGeo, innerCoreGeo, outerTorusGeo, midTorusGeo, finialGeo);

  const crystal = new THREE.Mesh(coreGeo, crystalMat);
  crystal.renderOrder = 2;
  const innerCore = new THREE.Mesh(innerCoreGeo, coreLightMat);

  const ring1 = new THREE.Mesh(outerTorusGeo, outerRingMat);
  ring1.rotation.set(0.42, 0.35, 0);

  const ring2 = new THREE.Mesh(midTorusGeo, innerRingMat);
  ring2.rotation.set(-0.65, 0.9, 0.25);

  const northPin = new THREE.Mesh(finialGeo, outerRingMat);
  northPin.position.set(0, 0.96, 0);
  const southPin = new THREE.Mesh(finialGeo, outerRingMat);
  southPin.position.set(0, -0.96, 0);
  southPin.rotation.z = Math.PI;

  group.add(innerCore, crystal, ring1, ring2, northPin, southPin);
  return group;
}

export function HeroScene3D({ onSelectCategory, onHoverLabel }: HeroScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const onSelectRef = useRef(onSelectCategory);
  onSelectRef.current = onSelectCategory;

  const onHoverRef = useRef(onHoverLabel);
  onHoverRef.current = onHoverLabel;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060913, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 0.25, 8.6);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // Warm/Cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e6, 2.2);
    keyLight.position.set(4.5, 6.5, 6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const electricFill = new THREE.PointLight(0x3b82f6, 7.5, 18);
    electricFill.position.set(-2.5, 0.2, 5.5);
    scene.add(electricFill);

    const purpleRim = new THREE.PointLight(0x8b5cf6, 7.5, 18);
    purpleRim.position.set(4.8, 2.5, -2.0);
    scene.add(purpleRim);

    const disposables = {
      geometries: [] as THREE.BufferGeometry[],
      materials: [] as THREE.Material[],
      textures: [] as THREE.Texture[],
    };
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // World cluster positioned cleanly in the right showcase half on desktop
    const worldRoot = new THREE.Group();
    scene.add(worldRoot);

    const items: FloatingItem[] = [];
    const interactables: THREE.Object3D[] = [];

    const registerItem = (
      group: THREE.Group,
      pos: THREE.Vector3,
      rot: THREE.Euler,
      phase: number,
      amp: number,
      rotSpeed: number,
      category: PdfCategory,
      label: string
    ) => {
      group.position.copy(pos);
      group.rotation.copy(rot);
      group.userData = { category, label };
      group.traverse((child) => {
        child.userData = { category, label, rootGroup: group };
        if ((child as THREE.Mesh).isMesh) {
          interactables.push(child);
        }
      });
      worldRoot.add(group);
      items.push({
        group,
        basePos: pos.clone(),
        baseRot: rot.clone(),
        floatPhase: phase,
        floatAmp: amp,
        rotSpeed,
        targetScale: 1,
        category,
        label,
      });
    };

    // 1. Primary Hero Book: Next Toppers Papers
    const book1 = createBookGroup(
      'NEXT TOPPERS',
      'Class 10 Sample Papers',
      0x1d4ed8,
      '#60A5FA',
      '#0F172A',
      '#1E3A8A',
      maxAnisotropy,
      disposables
    );
    registerItem(
      book1,
      new THREE.Vector3(1.15, 0.3, 0.7),
      new THREE.Euler(0.14, -0.45, -0.06),
      0.0,
      0.16,
      0.18,
      'Next Toppers Papers',
      'Next Toppers Papers — Click to explore'
    );

    // 2. Floating PDF Folio: CBSE Sample Papers
    const pdf1 = createPdfFolioGroup(
      'CBSE SAMPLE PAPER',
      'CLASS 10 · SCIENCE',
      '#3B82F6',
      maxAnisotropy,
      disposables
    );
    registerItem(
      pdf1,
      new THREE.Vector3(3.1, -0.35, -0.4),
      new THREE.Euler(-0.08, -0.55, 0.08),
      1.7,
      0.14,
      -0.16,
      'CBSE Sample Papers',
      'CBSE Sample Papers — Click to explore'
    );

    // 3. Secondary Hardcover Book: Physics Wallah Papers
    const book2 = createBookGroup(
      'PHYSICS WALLAH',
      'Udaan & Arjuna Papers',
      0x5b21b6,
      '#A78BFA',
      '#1E1B4B',
      '#4C1D95',
      maxAnisotropy,
      disposables
    );
    registerItem(
      book2,
      new THREE.Vector3(0.28, -1.05, -0.75),
      new THREE.Euler(-0.16, 0.34, 0.12),
      3.1,
      0.13,
      0.14,
      'Physics Wallah Papers',
      'Physics Wallah Papers — Click to explore'
    );

    // 4. Floating PDF Notes Sheet: Notes & Study Materials
    const pdf2 = createPdfFolioGroup(
      'CHAPTER NOTES',
      'FORMULAS & CONCEPTS',
      '#8B5CF6',
      maxAnisotropy,
      disposables
    );
    pdf2.scale.setScalar(0.84);
    registerItem(
      pdf2,
      new THREE.Vector3(2.45, 1.55, -1.2),
      new THREE.Euler(0.18, -0.35, -0.14),
      4.4,
      0.12,
      -0.14,
      'Notes & Study Materials',
      'Notes & Study Materials — Click to explore'
    );

    // 5. Central Academic Instrument (Astrolabe / Polyhedron)
    const astrolabe = createAstrolabeGroup(isSoftwareGl, disposables);
    registerItem(
      astrolabe,
      new THREE.Vector3(1.95, -1.2, 0.5),
      new THREE.Euler(0.25, 0.2, 0.1),
      2.2,
      0.11,
      0.34,
      'Previous Year Papers',
      'Previous Year Papers — Click to explore'
    );

    // Instanced subtle star/knowledge particle nodes in background
    const nodeCount = 56;
    const nodeGeo = new THREE.OctahedronGeometry(0.036, 0);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.6,
    });
    disposables.geometries.push(nodeGeo);
    disposables.materials.push(nodeMat);

    const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < nodeCount; i += 1) {
      const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const ry = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const rz = (Math.sin(i * 39.425) * 43758.5453) % 1;
      dummy.position.set(
        (Math.abs(rx) - 0.32) * 11.5,
        (Math.abs(ry) - 0.5) * 6.8,
        -1.5 - Math.abs(rz) * 6.5
      );
      const scale = 0.65 + Math.abs((rx + ry) * 0.5) * 0.9;
      dummy.scale.setScalar(scale);
      dummy.rotation.set(i * 0.4, i * 0.7, 0);
      dummy.updateMatrix();
      nodesMesh.setMatrixAt(i, dummy.matrix);
    }
    nodesMesh.instanceMatrix.needsUpdate = true;
    nodesMesh.computeBoundingSphere();
    worldRoot.add(nodesMesh);

    const applyResponsiveOffset = (vw: number) => {
      if (vw < 768) {
        worldRoot.position.set(-1.35, -0.35, -1.6);
        worldRoot.scale.setScalar(0.74);
      } else if (vw < 1100) {
        worldRoot.position.set(0.15, 0, -0.5);
        worldRoot.scale.setScalar(0.88);
      } else {
        worldRoot.position.set(0.75, 0.05, 0);
        worldRoot.scale.setScalar(0.96);
      }
    };
    applyResponsiveOffset(width);

    // Pre-allocated raycasting & parallax state (zero GC in loop)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(0, 0);
    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let currentParallaxX = 0;
    let currentParallaxY = 0;
    let hoveredRoot: THREE.Group | null = null;
    let lastRaycastTime = 0;
    let disposed = false;
    let frameId = 0;
    let clockTime = 0;
    let lastTimestamp = performance.now();

    const updatePointerFromEvent = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      targetParallaxX = THREE.MathUtils.clamp(pointerNdc.x * 0.42, -0.45, 0.45);
      targetParallaxY = THREE.MathUtils.clamp(pointerNdc.y * 0.28, -0.32, 0.32);
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointerFromEvent(e);
      const now = performance.now();
      if (now - lastRaycastTime < 55) return;
      lastRaycastTime = now;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      const hitRoot = (hits[0]?.object?.userData?.rootGroup as THREE.Group | undefined) ?? null;

      if (hitRoot !== hoveredRoot) {
        hoveredRoot = hitRoot;
        renderer.domElement.style.cursor = hitRoot ? 'pointer' : 'default';
        const label = hitRoot ? (hitRoot.userData.label as string) : null;
        onHoverRef.current?.(label);
      }
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      const hitRoot = hits[0]?.object?.userData?.rootGroup as THREE.Group | undefined;
      if (hitRoot && hitRoot.userData?.category) {
        onSelectRef.current?.(hitRoot.userData.category as PdfCategory);
      }
    };

    const handlePointerLeave = () => {
      targetParallaxX = 0;
      targetParallaxY = 0;
      if (hoveredRoot) {
        hoveredRoot = null;
        renderer.domElement.style.cursor = 'default';
        onHoverRef.current?.(null);
      }
    };

    const handleResize = () => {
      if (!container || disposed) return;
      const nextW = container.clientWidth || window.innerWidth;
      const nextH = container.clientHeight || 560;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
      applyResponsiveOffset(nextW);
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      }
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
    };

    const handleContextRestored = () => {
      if (!disposed) {
        lastTimestamp = performance.now();
        tick();
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    renderer.domElement.addEventListener('click', handleClick);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepScene(delta: number) {
      clockTime += delta;
      currentParallaxX = THREE.MathUtils.damp(currentParallaxX, targetParallaxX, 4.5, delta);
      currentParallaxY = THREE.MathUtils.damp(currentParallaxY, targetParallaxY, 4.5, delta);

      camera.position.x = currentParallaxX;
      camera.position.y = 0.25 + currentParallaxY;
      camera.lookAt(0.4, 0, 0);

      for (const item of items) {
        const isHovered = hoveredRoot === item.group;
        const desiredScale = item.group === pdf2 ? (isHovered ? 0.92 : 0.84) : isHovered ? 1.07 : 1.0;
        item.targetScale = THREE.MathUtils.damp(item.targetScale, desiredScale, 7.5, delta);
        item.group.scale.setScalar(item.targetScale);

        const floatY = Math.sin(clockTime * 1.15 + item.floatPhase) * item.floatAmp;
        item.group.position.y = item.basePos.y + floatY;
        item.group.rotation.y =
          item.baseRot.y + Math.sin(clockTime * 0.65 + item.floatPhase) * item.rotSpeed;
        item.group.rotation.x =
          item.baseRot.x + Math.cos(clockTime * 0.55 + item.floatPhase) * 0.05;
      }

      nodesMesh.rotation.y = clockTime * 0.04;
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min((now - lastTimestamp) / 1000, 0.1);
      lastTimestamp = now;

      if (!prefersReducedMotion) {
        stepScene(delta);
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);

      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('click', handleClick);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('resize', handleResize);

      for (const geo of disposables.geometries) geo.dispose();
      for (const mat of disposables.materials) mat.dispose();
      for (const tex of disposables.textures) tex.dispose();
      envTexture.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div
        data-testid="hero-3d-fallback"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_35%,rgba(59,130,246,0.22),transparent_55%),radial-gradient(ellipse_at_85%_70%,rgba(139,92,246,0.18),transparent_50%)]"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="hero-3d-canvas-mount"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
