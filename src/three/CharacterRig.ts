import * as THREE from 'three';

export interface ClothUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uMap: { value: THREE.Texture | null };
  uHasTexture: { value: number };
  uTime: { value: number };
  uScrollVelocity: { value: number };
  uZeroGravity: { value: number };
  uReflectColorA: { value: THREE.Color };
  uReflectColorB: { value: THREE.Color };
  uMouse: { value: THREE.Vector2 };
}

/**
 * Photorealistic 3D floating designer centerpiece.
 * Loads `./designer-figure.webp` (transparent studio cutout) onto a high-subdivision
 * 64x84 curved 3D cloth mesh with custom GLSL vertex wind/cloth ripples, passing
 * artwork color reflection across the jacket, and Zero Gravity white/cyan inversion.
 */
export class CharacterRig {
  public readonly root = new THREE.Group();

  private readonly figureMesh: THREE.Mesh;
  private readonly shadowMesh: THREE.Mesh;
  private readonly shaderMat: THREE.ShaderMaterial;
  private readonly shadowMat: THREE.MeshBasicMaterial;

  private readonly uniforms: ClothUniforms = {
    uMap: { value: null },
    uHasTexture: { value: 0 },
    uTime: { value: 0 },
    uScrollVelocity: { value: 0 },
    uZeroGravity: { value: 0 },
    uReflectColorA: { value: new THREE.Color('#ff295e') },
    uReflectColorB: { value: new THREE.Color('#00a2ff') },
    uMouse: { value: new THREE.Vector2(0, 0) },
  };

  private targetZeroGravity = 0;
  private currentZeroGravity = 0;
  private smoothScrollVel = 0;

  constructor(imageUrl = './designer-figure.webp') {
    // High-subdivision 3D mesh with subtle organic volume curvature
    const geo = new THREE.PlaneGeometry(3.25, 4.35, 64, 84);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Gentle convex human torso depth so 3D rotation feels volumetric
      const nx = x / 1.625;
      const ny = y / 2.175;
      const depth = Math.max(0, 1.0 - (nx * nx * 0.85 + ny * ny * 0.45)) * 0.34;
      pos.setZ(i, depth);
    }
    geo.computeVertexNormals();

    this.shaderMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        uniform float uScrollVelocity;
        uniform float uZeroGravity;
        uniform vec2 uMouse;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying float vClothWave;

        void main() {
          vUv = uv;
          vec3 p = position;

          // Keep head/face region (top center) stable while clothes, sleeves & legs ripple naturally
          float headDist = length((uv - vec2(0.49, 0.80)) * vec2(1.4, 1.8));
          float clothMask = smoothstep(0.16, 0.42, headDist);

          // Stronger airflow flutter on outer sleeves, jacket hem, and baggy pants
          float edgeFlutter = smoothstep(0.12, 0.52, abs(uv.x - 0.5)) * 0.65 + (1.0 - uv.y) * 0.45;
          float speed = 3.1 + abs(uScrollVelocity) * 4.2 + uZeroGravity * 1.3;
          float amp = (0.045 + abs(uScrollVelocity) * 0.045 + uZeroGravity * 0.025) * clothMask;

          float wave1 = sin(p.y * 5.2 - uTime * speed + p.x * 2.4);
          float wave2 = cos(p.x * 6.8 + p.y * 3.1 - uTime * (speed * 0.78));
          float microRipple = sin(p.y * 13.0 - uTime * (speed * 1.45) + p.x * 5.0) * 0.28;

          float waveSum = (wave1 * 0.55 + wave2 * 0.3 + microRipple) * (0.65 + edgeFlutter);
          p.z += waveSum * amp;
          p.x += sin(p.y * 3.4 - uTime * 2.1) * amp * 0.32 * edgeFlutter;
          p.y += cos(p.x * 3.8 + uTime * 2.4) * amp * 0.22;

          // Subtle chest breathing expansion
          float chestMask = exp(-pow(uv.x - 0.5, 2.0) * 14.0 - pow(uv.y - 0.62, 2.0) * 18.0);
          p.z += sin(uTime * 1.8) * 0.04 * chestMask;

          vClothWave = waveSum;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uHasTexture;
        uniform float uTime;
        uniform float uZeroGravity;
        uniform vec3 uReflectColorA;
        uniform vec3 uReflectColorB;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying float vClothWave;

        void main() {
          if (uHasTexture < 0.5) {
            discard;
          }

          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.05) discard;

          vec3 col = tex.rgb;
          float lum = dot(col, vec3(0.299, 0.587, 0.114));

          // Detect hot-pink sneakers vs dark jacket/pants
          float pinkness = clamp((col.r - max(col.g, col.b) * 0.82) * 2.6, 0.0, 1.0);
          float darkCloth = smoothstep(0.36, 0.08, lum) * (1.0 - pinkness);

          // Subtle dynamic lighting modulation from cloth folds
          col *= 1.0 + vClothWave * 0.055;

          // Passing artwork reflection sheen across the jacket & cargo fabric
          float sweep = sin(vUv.y * 6.5 - uTime * 1.7 + vUv.x * 3.2) * 0.5 + 0.5;
          vec3 cardReflect = mix(uReflectColorA, uReflectColorB, sweep);
          float torsoBand = smoothstep(0.18, 0.45, vUv.y) * smoothstep(0.84, 0.62, vUv.y);
          col += cardReflect * darkCloth * torsoBand * (0.28 + abs(vClothWave) * 0.14);

          // Zero Gravity inverted studio look: dark puffer & pants shift to luminous white,
          // hot-pink sneakers shift to glowing #00f0b5 cyan-emerald
          if (uZeroGravity > 0.001) {
            vec3 zgCloth = vec3(0.90, 0.92, 0.96) * (0.72 + (1.0 - lum) * 0.35);
            vec3 zgSneaker = vec3(0.0, 0.94, 0.71) * (0.75 + lum * 0.65);
            vec3 zgCol = mix(col, zgCloth, darkCloth * 0.92);
            zgCol = mix(zgCol, zgSneaker, pinkness * 0.95);
            zgCol += cardReflect * 0.14 * torsoBand;
            col = mix(col, zgCol, uZeroGravity);
          }

          gl_FragColor = vec4(col, tex.a);
        }
      `,
    });

    this.figureMesh = new THREE.Mesh(geo, this.shaderMat);
    this.root.add(this.figureMesh);

    // Subtle soft ambient drop shadow floating beneath figure in light mode
    const shadowGeo = new THREE.CircleGeometry(1.15, 32);
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, this.shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.set(0, -2.35, -0.3);
    this.root.add(this.shadowMesh);

    // Load photorealistic transparent studio figure
    const loader = new THREE.TextureLoader();
    loader.load(
      imageUrl,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        this.uniforms.uMap.value = texture;
        this.uniforms.uHasTexture.value = 1;
      },
      undefined,
      () => {
        this.uniforms.uHasTexture.value = 0;
      }
    );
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

    this.uniforms.uTime.value = elapsed;
    this.uniforms.uZeroGravity.value = this.currentZeroGravity;
    this.uniforms.uScrollVelocity.value = this.smoothScrollVel;
    this.uniforms.uMouse.value.copy(mouseNdc);

    // Weightless free-fall float & gentle horizontal drift
    const floatAmp = 0.13 + this.currentZeroGravity * 0.1;
    this.figureMesh.position.y = Math.sin(elapsed * 1.25) * floatAmp;
    this.figureMesh.position.x = Math.cos(elapsed * 0.78) * (0.05 + this.currentZeroGravity * 0.06);

    // Responsive 3D tilt following cursor + scroll inertia
    const targetRotY = mouseNdc.x * 0.34 + Math.sin(elapsed * 0.55) * (0.08 + this.currentZeroGravity * 0.14);
    const targetRotX = -mouseNdc.y * 0.18 + this.smoothScrollVel * 0.12;
    const targetRotZ = Math.sin(elapsed * 0.85) * (0.045 + this.currentZeroGravity * 0.08) - mouseNdc.x * 0.05;

    this.figureMesh.rotation.y += (targetRotY - this.figureMesh.rotation.y) * Math.min(1, dt * 5.5);
    this.figureMesh.rotation.x += (targetRotX - this.figureMesh.rotation.x) * Math.min(1, dt * 5.5);
    this.figureMesh.rotation.z += (targetRotZ - this.figureMesh.rotation.z) * Math.min(1, dt * 5.5);

    // Fade floor shadow out in Zero Gravity dark mode
    this.shadowMat.opacity = (1 - this.currentZeroGravity) * (0.065 - Math.sin(elapsed * 1.25) * 0.015);
  }

  public dispose(): void {
    this.figureMesh.geometry.dispose();
    this.shaderMat.dispose();
    this.shadowMesh.geometry.dispose();
    this.shadowMat.dispose();
    if (this.uniforms.uMap.value) {
      this.uniforms.uMap.value.dispose();
    }
  }
}
