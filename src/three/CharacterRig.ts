import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import figureUrl from '../assets/designer-figure.webp';

export interface ClothUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uMap: { value: THREE.Texture };
  uHasTexture: { value: number };
  uTime: { value: number };
  uScrollVelocity: { value: number };
  uZeroGravity: { value: number };
  uShockwave: { value: number };
  uReflectColorA: { value: THREE.Color };
  uReflectColorB: { value: THREE.Color };
  uMouse: { value: THREE.Vector2 };
}

function createPlaceholderTexture(): THREE.DataTexture {
  const data = new Uint8Array([0, 0, 0, 0]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Photorealistic 3D floating designer centerpiece with dual-mode support:
 *  1. True 360-degree GLB 3D scan loader (auto-loads ./model.glb if present OR
 *     any .glb file dragged-and-dropped onto the viewport), injecting live
 *     cloth-billow and passing-card reflection uniforms onto its meshes.
 *  2. Default photorealistic Vite-bundled transparent WebP cutout mapped onto
 *     a 64x84 curved volumetric 3D cloth mesh with GLSL wind ripples, breathing,
 *     chromatic scroll rim, click shockwave, and Zero Gravity white/cyan inversion.
 */
export class CharacterRig {
  public readonly root = new THREE.Group();
  public readonly figureMesh: THREE.Mesh;

  private readonly glbContainer = new THREE.Group();
  private readonly shadowMesh: THREE.Mesh;
  private readonly shaderMat: THREE.ShaderMaterial;
  private readonly shadowMat: THREE.MeshBasicMaterial;
  private readonly placeholderTex: THREE.DataTexture;
  private readonly gltfLoader = new GLTFLoader();

  private readonly uniforms: ClothUniforms;
  private hasGlbModel = false;
  private orbitYawOffset = 0;

  private targetZeroGravity = 0;
  private currentZeroGravity = 0;
  private smoothScrollVel = 0;
  private shockwave = 0;

  constructor() {
    this.placeholderTex = createPlaceholderTexture();
    this.uniforms = {
      uMap: { value: this.placeholderTex },
      uHasTexture: { value: 0 },
      uTime: { value: 0 },
      uScrollVelocity: { value: 0 },
      uZeroGravity: { value: 0 },
      uShockwave: { value: 0 },
      uReflectColorA: { value: new THREE.Color('#ff295e') },
      uReflectColorB: { value: new THREE.Color('#00a2ff') },
      uMouse: { value: new THREE.Vector2(0, 0) },
    };

    const geo = new THREE.PlaneGeometry(3.55, 4.75, 64, 84);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const nx = x / 1.775;
      const ny = y / 2.375;
      const depth = Math.max(0, 1.0 - (nx * nx * 0.85 + ny * ny * 0.45)) * 0.38;
      pos.setZ(i, depth);
    }
    geo.computeVertexNormals();

    this.shaderMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: true,
      depthTest: true,
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        uniform float uScrollVelocity;
        uniform float uZeroGravity;
        uniform float uShockwave;
        uniform vec2 uMouse;
        varying vec2 vUv;
        varying float vClothWave;

        void main() {
          vUv = uv;
          vec3 p = position;

          float headDist = length((uv - vec2(0.49, 0.80)) * vec2(1.45, 1.85));
          float clothMask = smoothstep(0.15, 0.40, headDist);

          float edgeFlutter = smoothstep(0.10, 0.52, abs(uv.x - 0.5)) * 0.72 + (1.0 - uv.y) * 0.48;
          float speed = 3.2 + abs(uScrollVelocity) * 4.5 + uZeroGravity * 1.4;
          float amp = (0.052 + abs(uScrollVelocity) * 0.055 + uZeroGravity * 0.028 + uShockwave * 0.14) * clothMask;

          float wave1 = sin(p.y * 5.2 - uTime * speed + p.x * 2.5);
          float wave2 = cos(p.x * 6.8 + p.y * 3.1 - uTime * (speed * 0.78));
          float microRipple = sin(p.y * 13.5 - uTime * (speed * 1.45) + p.x * 5.0) * 0.28;
          float shockRing = sin(length(uv - vec2(0.5)) * 22.0 - uTime * 16.0) * uShockwave * 0.8;

          float waveSum = (wave1 * 0.55 + wave2 * 0.3 + microRipple) * (0.68 + edgeFlutter) + shockRing;
          p.z += waveSum * amp;
          p.x += sin(p.y * 3.4 - uTime * 2.1) * amp * 0.34 * edgeFlutter;
          p.y += cos(p.x * 3.8 + uTime * 2.4) * amp * 0.22;

          float chestMask = exp(-pow(uv.x - 0.5, 2.0) * 14.0 - pow(uv.y - 0.62, 2.0) * 18.0);
          p.z += sin(uTime * 1.8) * 0.045 * chestMask;

          vClothWave = waveSum;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uHasTexture;
        uniform float uTime;
        uniform float uScrollVelocity;
        uniform float uZeroGravity;
        uniform float uShockwave;
        uniform vec3 uReflectColorA;
        uniform vec3 uReflectColorB;
        varying vec2 vUv;
        varying float vClothWave;

        void main() {
          if (uHasTexture < 0.5) discard;

          float chroma = clamp(abs(uScrollVelocity) * 0.0022 + uShockwave * 0.006, 0.0, 0.008);
          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.14) discard;

          vec3 col = tex.rgb;
          if (chroma > 0.0005) {
            float rShift = texture2D(uMap, vUv + vec2(chroma, 0.0)).r;
            float bShift = texture2D(uMap, vUv - vec2(chroma, 0.0)).b;
            col = vec3(mix(col.r, rShift, 0.65), col.g, mix(col.b, bShift, 0.65));
          }

          float lum = dot(col, vec3(0.299, 0.587, 0.114));
          float pinkness = clamp((col.r - max(col.g, col.b) * 0.82) * 2.6, 0.0, 1.0);
          float darkCloth = smoothstep(0.38, 0.08, lum) * (1.0 - pinkness);

          col *= 1.0 + vClothWave * 0.06;

          float sweep = sin(vUv.y * 6.5 - uTime * 1.7 + vUv.x * 3.2) * 0.5 + 0.5;
          vec3 cardReflect = mix(uReflectColorA, uReflectColorB, sweep);
          float torsoBand = smoothstep(0.16, 0.44, vUv.y) * smoothstep(0.84, 0.60, vUv.y);
          col += cardReflect * darkCloth * torsoBand * (0.32 + abs(vClothWave) * 0.16);

          if (uZeroGravity > 0.001) {
            vec3 zgCloth = vec3(0.92, 0.94, 0.98) * (0.76 + (1.0 - lum) * 0.34);
            vec3 zgSneaker = vec3(0.0, 1.15, 0.86) * (0.85 + lum * 0.65);
            vec3 zgCol = mix(col, zgCloth, darkCloth * 0.92);
            zgCol = mix(zgCol, zgSneaker, pinkness * 0.95);
            zgCol += cardReflect * 0.18 * torsoBand;
            col = mix(col, zgCol, uZeroGravity);
          }

          gl_FragColor = vec4(col, tex.a);
        }
      `,
    });

    this.figureMesh = new THREE.Mesh(geo, this.shaderMat);
    this.figureMesh.position.set(0, 0.04, 0);
    this.root.add(this.figureMesh);
    this.root.add(this.glbContainer);

    const shadowGeo = new THREE.CircleGeometry(1.25, 36);
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, this.shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.set(0, -2.55, -0.3);
    this.root.add(this.shadowMesh);

    const loader = new THREE.TextureLoader();
    loader.load(figureUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      texture.needsUpdate = true;
      this.uniforms.uMap.value = texture;
      this.uniforms.uHasTexture.value = 1;
      this.shaderMat.needsUpdate = true;
    });

    // Silently check if the user placed a custom 360-degree scan at public/model.glb
    this.tryLoadOptionalGlb('./model.glb');
  }

  private tryLoadOptionalGlb(url: string): void {
    fetch(url, { method: 'HEAD' })
      .then((r) => {
        const ct = r.headers.get('content-type') || '';
        if (r.ok && !ct.includes('text/html')) {
          this.loadGlbFromUrl(url);
        }
      })
      .catch(() => {
        // No custom public/model.glb present; keep photorealistic figure active
      });
  }

  /**
   * Loads any 360-degree .glb human scan (from public/model.glb or drag-and-drop)
   * and injects real-time cloth ripple + passing card reflection shaders.
   */
  public loadGlbFromUrl(url: string, onLoaded?: () => void): void {
    this.gltfLoader.load(
      url,
      (gltf) => {
        this.glbContainer.clear();
        const model = gltf.scene;

        // Normalize model height to 3.85 world units and center at origin
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.y, 0.001);
        const scale = 3.85 / maxDim;
        model.scale.setScalar(scale);
        model.position.sub(center.multiplyScalar(scale));

        const uniforms = this.uniforms;
        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.onBeforeCompile = (shader) => {
              shader.uniforms.uTime = uniforms.uTime;
              shader.uniforms.uScrollVelocity = uniforms.uScrollVelocity;
              shader.uniforms.uZeroGravity = uniforms.uZeroGravity;
              shader.uniforms.uShockwave = uniforms.uShockwave;
              shader.uniforms.uReflectColorA = uniforms.uReflectColorA;
              shader.uniforms.uReflectColorB = uniforms.uReflectColorB;

              shader.vertexShader = shader.vertexShader
                .replace(
                  '#include <common>',
                  `#include <common>
                  uniform float uTime;
                  uniform float uScrollVelocity;
                  uniform float uZeroGravity;
                  uniform float uShockwave;
                  `
                )
                .replace(
                  '#include <begin_vertex>',
                  `#include <begin_vertex>
                  float spd = 3.2 + abs(uScrollVelocity) * 4.0 + uZeroGravity * 1.4;
                  float amp = 0.012 + abs(uScrollVelocity) * 0.018 + uShockwave * 0.05;
                  float w = sin(position.y * 9.0 - uTime * spd + position.x * 4.0);
                  transformed += normal * w * amp;
                  `
                );

              shader.fragmentShader = shader.fragmentShader
                .replace(
                  '#include <common>',
                  `#include <common>
                  uniform vec3 uReflectColorA;
                  uniform vec3 uReflectColorB;
                  uniform float uTime;
                  uniform float uZeroGravity;
                  `
                )
                .replace(
                  '#include <dithering_fragment>',
                  `
                  float sweep = sin(gl_FragCoord.y * 0.012 - uTime * 1.5) * 0.5 + 0.5;
                  vec3 refl = mix(uReflectColorA, uReflectColorB, sweep);
                  gl_FragColor.rgb += refl * (0.14 + uZeroGravity * 0.14);
                  #include <dithering_fragment>
                  `
                );
            };
            obj.material.needsUpdate = true;
          }
        });

        this.glbContainer.add(model);
        this.figureMesh.visible = false;
        this.hasGlbModel = true;
        onLoaded?.();
      },
      undefined,
      () => {
        // Fallback cleanly to photorealistic cutout if GLB fails
      }
    );
  }

  public addOrbitSpin(deltaRadians: number): void {
    this.orbitYawOffset += deltaRadians;
  }

  public triggerShockwave(): void {
    this.shockwave = 1.0;
  }

  public setZeroGravity(enabled: boolean): void {
    this.targetZeroGravity = enabled ? 1 : 0;
  }

  public setReflectedColors(colorA: THREE.Color, colorB: THREE.Color): void {
    this.uniforms.uReflectColorA.value.lerp(colorA, 0.08);
    this.uniforms.uReflectColorB.value.lerp(colorB, 0.08);
  }

  public update(
    elapsed: number,
    delta: number,
    mouseNdc: THREE.Vector2,
    scrollVelocity: number
  ): void {
    const dt = Math.min(delta, 0.05);

    this.currentZeroGravity += (this.targetZeroGravity - this.currentZeroGravity) * Math.min(1, dt * 4.5);
    this.smoothScrollVel = THREE.MathUtils.lerp(
      this.smoothScrollVel,
      THREE.MathUtils.clamp(scrollVelocity, -2.5, 2.5),
      0.1
    );
    this.shockwave = Math.max(0, this.shockwave - dt * 1.9);

    this.uniforms.uTime.value = elapsed;
    this.uniforms.uZeroGravity.value = this.currentZeroGravity;
    this.uniforms.uScrollVelocity.value = this.smoothScrollVel;
    this.uniforms.uShockwave.value = this.shockwave;
    this.uniforms.uMouse.value.copy(mouseNdc);

    const floatAmp = 0.14 + this.currentZeroGravity * 0.11;
    const activeTarget = this.hasGlbModel ? this.glbContainer : this.figureMesh;

    activeTarget.position.y = 0.04 + Math.sin(elapsed * 1.25) * floatAmp;
    activeTarget.position.x = Math.cos(elapsed * 0.78) * (0.05 + this.currentZeroGravity * 0.06);

    const autoSpin = this.hasGlbModel ? elapsed * 0.35 + this.orbitYawOffset : 0;
    const targetRotY = autoSpin + mouseNdc.x * 0.36 + Math.sin(elapsed * 0.55) * (0.08 + this.currentZeroGravity * 0.14);
    const targetRotX = -mouseNdc.y * 0.18 + this.smoothScrollVel * 0.13;
    const targetRotZ = Math.sin(elapsed * 0.85) * (0.045 + this.currentZeroGravity * 0.08) - mouseNdc.x * 0.055;

    activeTarget.rotation.y += (targetRotY - activeTarget.rotation.y) * Math.min(1, dt * 5.5);
    activeTarget.rotation.x += (targetRotX - activeTarget.rotation.x) * Math.min(1, dt * 5.5);
    activeTarget.rotation.z += (targetRotZ - activeTarget.rotation.z) * Math.min(1, dt * 5.5);

    this.shadowMat.opacity = (1 - this.currentZeroGravity) * (0.065 - Math.sin(elapsed * 1.25) * 0.015);
  }

  public dispose(): void {
    this.figureMesh.geometry.dispose();
    this.shaderMat.dispose();
    this.shadowMesh.geometry.dispose();
    this.shadowMat.dispose();
    this.placeholderTex.dispose();
    if (this.uniforms.uMap.value && this.uniforms.uMap.value !== this.placeholderTex) {
      this.uniforms.uMap.value.dispose();
    }
  }
}
