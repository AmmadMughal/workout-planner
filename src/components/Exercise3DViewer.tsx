'use client';

import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import type { Muscle, Pattern } from '@/data/exercises';
import { hasDefensible3D, motionSpecFor, poseFor, PHASE_END, PHASE_START } from '@/lib/motion3d';

type ThreeModule = typeof import('three');

interface Joints {
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  shoulderL: THREE.Group;
  shoulderR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  hipL: THREE.Group;
  hipR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  handL: THREE.Group;
  handR: THREE.Group;
  bar: THREE.Group | null;
  bell: THREE.Group | null;
}

const SPEEDS = [0.5, 1, 1.5, 2] as const;

function capsule(
  THREE: ThreeModule,
  mat: THREE.Material,
  radius: number,
  length: number,
): THREE.Mesh {
  const geo = new THREE.CapsuleGeometry(radius, length, 6, 12);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/** Limb segment: pivot group at the joint, mesh hanging down -Y from the pivot. */
function limb(
  THREE: ThreeModule,
  mat: THREE.Material,
  radius: number,
  length: number,
): { pivot: THREE.Group; end: THREE.Group } {
  const pivot = new THREE.Group();
  const mesh = capsule(THREE, mat, radius, length);
  mesh.position.y = -length / 2;
  pivot.add(mesh);
  const end = new THREE.Group();
  end.position.y = -length;
  pivot.add(end);
  return { pivot, end };
}

export function Exercise3DViewer({
  slug,
  pattern,
  name,
  startDescription,
  endDescription,
  showControls = true,
  compact = false,
  className = '',
  primaryMuscles = [],
  /** Render one frozen rep phase (0..1) instead of looping — used by the GIF render script. */
  frozenPhase,
}: {
  slug: string;
  pattern: Pattern;
  name: string;
  startDescription: string;
  endDescription: string;
  showControls?: boolean;
  compact?: boolean;
  className?: string;
  primaryMuscles?: Muscle[];
  frozenPhase?: number;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'static'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'static'
      : 'loading',
  );
  const [staticReason, setStaticReason] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'The stylised 3D movement diagram is paused because reduced motion is on. The start and finish positions are below.'
      : '',
  );
  const [playing, setPlaying] = useState(
    () =>
      !(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
  );
  const [speed, setSpeed] = useState<number>(1);
  const [mode, setMode] = useState<'loop' | 'start' | 'end'>('loop');
  const [highlight, setHighlight] = useState(false);
  /** Per-part materials, so the muscle-highlight toggle can tint body parts. */
  const materialsRef = useRef<{
    torso: THREE.MeshStandardMaterial;
    pelvis: THREE.MeshStandardMaterial;
    arms: THREE.MeshStandardMaterial;
    legs: THREE.MeshStandardMaterial;
  } | null>(null);

  const stateRef = useRef({
    playing: true,
    speed: 1,
    mode: 'loop' as 'loop' | 'start' | 'end',
    azimuth: 0.6,
    polar: 1.15,
    distance: compact ? 3.1 : 2.85,
    dragging: false,
    lastDragAt: 0,
  });

  // Keep the animation loop's mutable state in sync after render.
  useEffect(() => {
    stateRef.current.playing = playing;
    stateRef.current.speed = speed;
    stateRef.current.mode = mode;
  }, [playing, speed, mode]);

  /** Tint the body parts that work the primary muscles lime when highlight is on. */
  const applyHighlight = (on: boolean) => {
    const mats = materialsRef.current;
    if (!mats) return;
    const base = 0x133632;
    const lime = 0x8fbf3f;
    const groups: Record<string, THREE.MeshStandardMaterial[]> = {
      torso: [mats.torso, mats.pelvis],
      arms: [mats.arms],
      legs: [mats.legs, mats.pelvis],
      pelvis: [mats.pelvis],
    };
    const forMuscle = (m: Muscle): THREE.MeshStandardMaterial[] => {
      switch (m) {
        case 'Chest':
        case 'Lats':
        case 'Upper back':
        case 'Mid back':
        case 'Lower back':
        case 'Abs':
        case 'Core':
          return groups.torso;
        case 'Glutes':
          return groups.pelvis;
        case 'Quads':
        case 'Hamstrings':
        case 'Calves':
        case 'Hip abductors':
        case 'Hip adductors':
          return groups.legs;
        default:
          return groups.arms;
      }
    };
    const lit = new Set<THREE.MeshStandardMaterial>();
    if (on) {
      for (const m of primaryMuscles) for (const mat of forMuscle(m)) lit.add(mat);
    }
    for (const mat of [mats.torso, mats.pelvis, mats.arms, mats.legs]) {
      const isLit = lit.has(mat);
      mat.color.setHex(isLit ? lime : base);
      mat.emissive.setHex(isLit ? 0x3a5a12 : 0x000000);
      mat.emissiveIntensity = isLit ? 0.55 : 0;
    }
  };

  useEffect(() => {
    applyHighlight(highlight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlight]);

  const spec = motionSpecFor(slug, pattern);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let cancelled = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let joints: Joints | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let resizeObserver: ResizeObserver | null = null;
    const clock = { last: performance.now(), phase: 0 };

    const applyPose = (THREE: ThreeModule, phase: number) => {
      if (!joints) return;
      const pose = poseFor(spec.variant, phase);
      const baseY =
        spec.orientation === 'lying-back' ? 0.42 : spec.orientation === 'prone' ? 0.34 : spec.orientation === 'hanging' ? 1.05 : spec.orientation === 'seated' ? 0.62 : 0.95;
      const baseRotX =
        spec.orientation === 'lying-back' ? -1.45 : spec.orientation === 'prone' ? 1.45 : 0;
      joints.root.position.y = baseY + pose.rootY;
      joints.root.rotation.x = baseRotX + pose.rootPitch;
      joints.torso.rotation.x = pose.torsoPitch;
      joints.torso.rotation.y = pose.torsoTwist;
      joints.shoulderL.rotation.x = -pose.shoulderL;
      joints.shoulderR.rotation.x = -pose.shoulderR;
      joints.shoulderL.rotation.z = pose.spreadL;
      joints.shoulderR.rotation.z = -pose.spreadR;
      joints.elbowL.rotation.x = -pose.elbowL;
      joints.elbowR.rotation.x = -pose.elbowR;
      joints.hipL.rotation.x = -pose.hipL;
      joints.hipR.rotation.x = -pose.hipR;
      joints.kneeL.rotation.x = pose.kneeL;
      joints.kneeR.rotation.x = pose.kneeR;
      // Props that follow the hands (barbell / kettlebell).
      if (joints.bar) {
        if (spec.variant === 'squat' && spec.prop === 'barbell') {
          // Back squat: the bar rests across the shoulders, not in the hands.
          const l = new THREE.Vector3();
          const r = new THREE.Vector3();
          joints.shoulderL.getWorldPosition(l);
          joints.shoulderR.getWorldPosition(r);
          const mid = l.add(r).multiplyScalar(0.5);
          joints.bar.position.set(mid.x, mid.y + 0.03, mid.z - 0.06);
          joints.bar.rotation.set(baseRotX + pose.torsoPitch, 0, 0);
        } else {
          const l = new THREE.Vector3();
          const r = new THREE.Vector3();
          joints.handL.getWorldPosition(l);
          joints.handR.getWorldPosition(r);
          joints.bar.position.copy(l).add(r).multiplyScalar(0.5);
          joints.bar.rotation.z = Math.atan2(r.y - l.y, r.x - l.x);
          joints.bar.rotation.x = baseRotX;
        }
      }
      if (joints.bell) {
        const l = new THREE.Vector3();
        const r = new THREE.Vector3();
        joints.handL.getWorldPosition(l);
        joints.handR.getWorldPosition(r);
        joints.bell.position.copy(l).add(r).multiplyScalar(0.5);
      }
    };

    const init = async () => {
      let THREE: ThreeModule;
      try {
        THREE = await import('three');
      } catch {
        if (!cancelled) {
          setStatus('static');
          setStaticReason('The stylised 3D movement diagram could not load. The start and finish positions are below.');
        }
        return;
      }
      if (cancelled) return;
      let rendererInstance: THREE.WebGLRenderer;
      try {
        rendererInstance = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        if (!cancelled) {
          setStatus('static');
          setStaticReason('WebGL is not available on this device. The start and finish positions are below.');
        }
        return;
      }
      renderer = rendererInstance;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // Cinematic look: filmic tone mapping + soft shadows.
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      const width = mount.clientWidth || 320;
      const height = mount.clientHeight || 288;
      renderer.setSize(width, height);
      mount.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);

      scene.add(new THREE.HemisphereLight(0xffffff, 0x133632, 1.1));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(2.5, 4, 3);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -2;
      key.shadow.camera.right = 2;
      key.shadow.camera.top = 2;
      key.shadow.camera.bottom = -2;
      key.shadow.radius = 4;
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xc9f477, 0.5);
      fill.position.set(-3, 2, -2);
      scene.add(fill);
      // Green rim light from behind — separates the figure from the dark backdrop.
      const rim = new THREE.DirectionalLight(0x9be15d, 1.1);
      rim.position.set(-1.5, 3, -3.5);
      scene.add(rim);

      // Floor: soft disc + grid.
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(1.15, 48),
        new THREE.MeshStandardMaterial({ color: 0xeaf3ec, roughness: 1 }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);
      const grid = new THREE.GridHelper(2.4, 12, 0xcbdad2, 0xdfece2);
      grid.position.y = 0.002;
      const gridMat = grid.material as THREE.Material;
      gridMat.transparent = true;
      gridMat.opacity = 0.55;
      scene.add(grid);
      // Soft contact shadow under the figure (fake ambient occlusion).
      const contact = new THREE.Mesh(
        new THREE.CircleGeometry(0.55, 32),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }),
      );
      contact.rotation.x = -Math.PI / 2;
      contact.position.y = 0.004;
      scene.add(contact);

      const makeBodyMat = () =>
        new THREE.MeshStandardMaterial({ color: 0x133632, roughness: 0.55, metalness: 0.05 });
      const torsoMat = makeBodyMat();
      const pelvisMat = makeBodyMat();
      const armMat = makeBodyMat();
      const legMat = makeBodyMat();
      materialsRef.current = { torso: torsoMat, pelvis: pelvisMat, arms: armMat, legs: legMat };
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0e2a27, roughness: 0.6, metalness: 0.05 });
      const accentMat = new THREE.MeshStandardMaterial({ color: 0xc9f477, roughness: 0.4, metalness: 0.15 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x8fa8a0, roughness: 0.35, metalness: 0.6 });

      const root = new THREE.Group();
      scene.add(root);

      // Hips + torso.
      const hips = new THREE.Group();
      hips.position.y = 0;
      root.add(hips);
      const pelvis = capsule(THREE, pelvisMat, 0.13, 0.1);
      pelvis.rotation.z = Math.PI / 2;
      pelvis.scale.set(1, 1, 0.8);
      hips.add(pelvis);

      const torso = new THREE.Group();
      torso.position.y = 0.06;
      hips.add(torso);
      const chest = capsule(THREE, torsoMat, 0.15, 0.3);
      chest.position.y = 0.26;
      torso.add(chest);
      const head = new THREE.Group();
      head.position.y = 0.52;
      torso.add(head);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18), darkMat);
      skull.castShadow = true;
      head.add(skull);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 24), accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.03;
      head.add(band);

      // Arms: shoulder pivot at torso top, upper arm -> elbow -> forearm -> hand.
      const makeArm = (side: 1 | -1) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(0.19 * side, 0.44, 0);
        torso.add(shoulder);
        const upper = limb(THREE, armMat, 0.055, 0.26);
        shoulder.add(upper.pivot);
        const elbow = new THREE.Group();
        elbow.position.y = -0.26;
        upper.pivot.add(elbow);
        const fore = limb(THREE, armMat, 0.048, 0.24);
        elbow.add(fore.pivot);
        const hand = new THREE.Group();
        hand.position.y = -0.26;
        fore.pivot.add(hand);
        const fist = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), darkMat);
        fist.castShadow = true;
        hand.add(fist);
        return { shoulder, elbow, hand };
      };
      const armL = makeArm(1);
      const armR = makeArm(-1);

      // Legs: hip pivot, thigh -> knee -> shin -> foot.
      const makeLeg = (side: 1 | -1) => {
        const hip = new THREE.Group();
        hip.position.set(0.09 * side, -0.02, 0);
        hips.add(hip);
        const thigh = limb(THREE, legMat, 0.075, 0.4);
        hip.add(thigh.pivot);
        const knee = new THREE.Group();
        knee.position.y = -0.4;
        thigh.pivot.add(knee);
        const shin = limb(THREE, legMat, 0.06, 0.4);
        knee.add(shin.pivot);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.22), darkMat);
        foot.position.set(0, -0.42, 0.05);
        foot.castShadow = true;
        shin.pivot.add(foot);
        return { hip, knee };
      };
      const legL = makeLeg(1);
      const legR = makeLeg(-1);

      // Props.
      let bar: THREE.Group | null = null;
      let bell: THREE.Group | null = null;
      const makeDumbbell = () => {
        const g = new THREE.Group();
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 12), steelMat);
        handle.rotation.z = Math.PI / 2;
        g.add(handle);
        for (const x of [-0.12, 0.12]) {
          const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20), accentMat);
          plate.rotation.z = Math.PI / 2;
          plate.position.x = x;
          plate.castShadow = true;
          g.add(plate);
        }
        return g;
      };
      if (spec.prop === 'dumbbell') {
        const dl = makeDumbbell();
        armL.hand.add(dl);
        const dr = makeDumbbell();
        armR.hand.add(dr);
      }
      if (spec.prop === 'barbell') {
        bar = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 12), steelMat);
        shaft.rotation.z = Math.PI / 2;
        shaft.castShadow = true;
        bar.add(shaft);
        for (const x of [-0.62, 0.62]) {
          const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 24), accentMat);
          plate.rotation.z = Math.PI / 2;
          plate.position.x = x;
          plate.castShadow = true;
          bar.add(plate);
        }
        scene.add(bar);
      }
      if (spec.prop === 'kettlebell') {
        bell = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), accentMat);
        body.castShadow = true;
        bell.add(body);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 20, Math.PI), steelMat);
        handle.position.y = 0.1;
        bell.add(handle);
        scene.add(bell);
      }
      if (spec.prop === 'bar') {
        const pullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 12), steelMat);
        pullBar.rotation.z = Math.PI / 2;
        pullBar.position.y = 2.05;
        pullBar.castShadow = true;
        scene.add(pullBar);
        const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.05, 10), steelMat);
        postL.position.set(-0.78, 1.02, 0);
        scene.add(postL);
        const postR = postL.clone();
        postR.position.x = 0.78;
        scene.add(postR);
      }
      if (spec.variant === 'bench-press') {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 1.4), darkMat);
        bench.position.y = 0.3;
        bench.castShadow = true;
        bench.receiveShadow = true;
        scene.add(bench);
        const legA = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.06), darkMat);
        legA.position.set(0, 0.15, 0.55);
        scene.add(legA);
        const legB = legA.clone();
        legB.position.z = -0.55;
        scene.add(legB);
      }

      joints = {
        root, torso, head,
        shoulderL: armL.shoulder, shoulderR: armR.shoulder,
        elbowL: armL.elbow, elbowR: armR.elbow,
        hipL: legL.hip, hipR: legR.hip,
        kneeL: legL.knee, kneeR: legR.knee,
        handL: armL.hand, handR: armR.hand,
        bar, bell,
      };

      // Orbit: drag to rotate, wheel to zoom.
      const st = stateRef.current;
      let pointerDown = false;
      let lastX = 0;
      let lastY = 0;
      const onPointerDown = (e: PointerEvent) => {
        pointerDown = true;
        lastX = e.clientX;
        lastY = e.clientY;
        st.lastDragAt = performance.now();
        mount.setPointerCapture(e.pointerId);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!pointerDown) return;
        st.azimuth -= (e.clientX - lastX) * 0.006;
        st.polar = Math.max(0.2, Math.min(1.5, st.polar - (e.clientY - lastY) * 0.004));
        lastX = e.clientX;
        lastY = e.clientY;
        st.lastDragAt = performance.now();
      };
      const onPointerUp = () => {
        pointerDown = false;
      };
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        st.distance = Math.max(1.7, Math.min(4.5, st.distance * Math.exp(e.deltaY * 0.001)));
      };
      mount.addEventListener('pointerdown', onPointerDown);
      mount.addEventListener('pointermove', onPointerMove);
      mount.addEventListener('pointerup', onPointerUp);
      mount.addEventListener('wheel', onWheel, { passive: false });

      resizeObserver = new ResizeObserver(() => {
        if (!renderer || !camera) return;
        const w = mount.clientWidth || 320;
        const h = mount.clientHeight || 288;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      });
      resizeObserver.observe(mount);

      const renderFrame = () => {
        if (!renderer || !scene || !camera) return;
        const s = stateRef.current;
        const target = new THREE.Vector3(0, 0.65, 0);
        camera.position.set(
          target.x + s.distance * Math.sin(s.polar) * Math.sin(s.azimuth),
          target.y + s.distance * Math.cos(s.polar),
          target.z + s.distance * Math.sin(s.polar) * Math.cos(s.azimuth),
        );
        camera.lookAt(target);
        renderer.render(scene, camera);
      };
      const tick = (now: number) => {
        if (cancelled || !renderer || !scene || !camera) return;
        const dt = Math.min(0.05, (now - clock.last) / 1000);
        clock.last = now;
        const s = stateRef.current;
        if (s.mode === 'loop' && s.playing) {
          clock.phase = (clock.phase + dt * s.speed / spec.tempoSeconds) % 1;
        } else if (s.mode === 'start') {
          clock.phase = PHASE_START;
        } else if (s.mode === 'end') {
          clock.phase = PHASE_END;
        }
        // Gentle auto-rotate when idle and looping.
        if (s.mode === 'loop' && s.playing && now - s.lastDragAt > 3000) {
          s.azimuth += dt * 0.12;
        }
        applyPose(THREE, clock.phase);
        renderFrame();
        raf = requestAnimationFrame(tick);
      };
      clock.last = performance.now();
      applyPose(THREE, frozenPhase ?? 0);
      setStatus('ready');
      if (frozenPhase !== undefined) {
        // Single frozen frame for the GIF render script — no loop, no auto-rotate.
        renderFrame();
      } else {
        raf = requestAnimationFrame(tick);
      }

      return () => {
        mount.removeEventListener('pointerdown', onPointerDown);
        mount.removeEventListener('pointermove', onPointerMove);
        mount.removeEventListener('pointerup', onPointerUp);
        mount.removeEventListener('wheel', onWheel);
      };
    };

    let cleanupListeners: (() => void) | undefined;
    init().then((fn) => {
      cleanupListeners = fn;
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      cleanupListeners?.();
      resizeObserver?.disconnect();
      if (renderer) {
        renderer.dispose();
        const canvas = renderer.domElement;
        canvas.parentElement?.removeChild(canvas);
      }
      joints = null;
      scene = null;
      camera = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, frozenPhase]);

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(speed as (typeof SPEEDS)[number]);
    setSpeed(SPEEDS[(idx + 1) % SPEEDS.length]);
  };

  const zoom = (dir: 1 | -1) => {
    const st = stateRef.current;
    st.distance = Math.max(1.7, Math.min(4.5, st.distance + dir * 0.3));
  };

  // Allowlist gate (see DEFENSIBLE_3D_SLUGS): callers decide via
  // demoDecisionFor, and the viewer itself refuses every other slug so a
  // wrong movement can never be mounted by mistake.
  if (!hasDefensible3D(slug)) return null;

  if (status === 'static') {
    return (
      <div className={className}>
        <p className="mb-2 rounded-xl bg-amber-50 p-2 text-[13px] font-semibold text-amber-900">{staticReason}</p>
        <dl className="space-y-1 text-sm">
          <div><dt className="inline font-semibold">Start: </dt><dd className="inline text-[#172B29]/80">{startDescription}</dd></div>
          <div><dt className="inline font-semibold">Finish: </dt><dd className="inline text-[#172B29]/80">{endDescription}</dd></div>
        </dl>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="relative overflow-hidden rounded-2xl border border-[#CBDAD2] bg-gradient-to-br from-[#133632] via-[#0e2a27] to-[#1a4a3f]">
        <div
          ref={mountRef}
          className={`w-full touch-none ${compact ? 'h-48' : 'h-72'}`}
          role="img"
          aria-label={`Stylised 3D movement diagram of ${name} — a computer model, not footage. Drag to rotate, scroll to zoom.`}
        />
        {status === 'loading' && (
          <div className="skeleton absolute inset-0" aria-hidden="true" />
        )}
        {frozenPhase === undefined && (
          <span className="absolute left-2 top-2 rounded-full bg-[#C9F477] px-2.5 py-1 text-xs font-bold text-[#133632]">
            3D animation (computer model) · {spec.label}
          </span>
        )}
        {showControls && (
          <div className="absolute bottom-2 left-2 right-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              aria-label={playing ? 'Pause stylised 3D movement diagram' : 'Play stylised 3D movement diagram'}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/90 px-3 text-sm font-bold text-[#133632]"
            >
              {playing ? '❚❚ Pause' : '▶ Play'}
            </button>
            <button
              type="button"
              onClick={cycleSpeed}
              aria-label={`Animation speed ${speed}x. Tap to change speed.`}
              className="flex min-h-[44px] items-center justify-center rounded-xl bg-white/90 px-3 text-sm font-bold text-[#133632]"
            >
              {speed}×
            </button>
            {primaryMuscles.length > 0 && (
              <button
                type="button"
                onClick={() => setHighlight((v) => !v)}
                aria-pressed={highlight}
                aria-label="Highlight the approximate body region this exercise works"
                className={`flex min-h-[44px] items-center justify-center rounded-xl px-3 text-sm font-bold ${
                  highlight ? 'bg-[#C9F477] text-[#133632]' : 'bg-white/90 text-[#133632]'
                }`}
              >
                ◆ Body region
              </button>
            )}
            <div className="flex rounded-xl bg-white/90 p-0.5" role="group" aria-label="Pose">
              {(['loop', 'start', 'end'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={`min-h-[44px] rounded-lg px-2.5 text-sm font-bold capitalize ${
                    mode === m ? 'bg-[#133632] text-white' : 'text-[#133632]'
                  }`}
                >
                  {m === 'loop' ? 'Loop' : m === 'start' ? 'Start' : 'End'}
                </button>
              ))}
            </div>
            <div className="ml-auto flex gap-1.5">
              <button
                type="button"
                onClick={() => zoom(-1)}
                aria-label="Zoom in"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/90 text-lg font-bold text-[#133632]"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => zoom(1)}
                aria-label="Zoom out"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/90 text-lg font-bold text-[#133632]"
              >
                −
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="mt-1.5 text-[13px] text-[#172B29]/60">
        Drag to rotate around the figure · Scroll or use + / − to zoom · {spec.tempoSeconds}s per rep
      </p>
    </div>
  );
}
