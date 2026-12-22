import * as THREE from 'three';

export interface ClothUniforms {
  uTime: { value: number };
  uWindIntensity: { value: number };
  uScrollVelocity: { value: number };
  uZeroGravity: { value: number };
  uReflectColorA: { value: THREE.Color };
  uReflectColorB: { value: THREE.Color };
  uReflectStrength: { value: number };
}

export class CharacterRig {
  public readonly root = new THREE.Group();

  private readonly bodyGroup = new THREE.Group();
  private readonly torsoGroup = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly beretGroup = new THREE.Group();
  private readonly leftUpperArm = new THREE.Group();
  private readonly leftForearm = new THREE.Group();
  private readonly rightUpperArm = new THREE.Group();
  private readonly rightForearm = new THREE.Group();
  private readonly leftThigh = new THREE.Group();
  private readonly leftCalf = new THREE.Group();
  private readonly rightThigh = new THREE.Group();
  private readonly rightCalf = new THREE.Group();
  private readonly drawstringLeft = new THREE.Mesh();
  private readonly drawstringRight = new THREE.Mesh();

  private readonly clothMat: THREE.MeshStandardMaterial;
  private readonly accentClothMat: THREE.MeshStandardMaterial;
  private readonly sneakerMat: THREE.MeshStandardMaterial;
  private readonly soleMat: THREE.MeshStandardMaterial;
  private readonly skinMat: THREE.MeshStandardMaterial;
  private readonly glassesMat: THREE.MeshPhysicalMaterial;

  private readonly clothUniforms: ClothUniforms = {
    uTime: { value: 0 },
    uWindIntensity: { value: 1.0 },
    uScrollVelocity: { value: 0 },
    uZeroGravity: { value: 0 },
    uReflectColorA: { value: new THREE.Color('#ff295e') },
    uReflectColorB: { value: new THREE.Color('#00a2ff') },
    uReflectStrength: { value: 0.45 },
  };

  private targetZeroGravity = 0;
  private currentZeroGravity = 0;
  private readonly darkSuitColor = new THREE.Color('#14151a');
  private readonly lightSuitColor = new THREE.Color('#eef1f6');
  private readonly darkTrimColor = new THREE.Color('#1f2128');
  private readonly lightTrimColor = new THREE.Color('#dfe4ec');
  private readonly pinkSneakerColor = new THREE.Color('#ff1e5a');
  private readonly cyanSneakerColor = new THREE.Color('#00e6ae');

  constructor() {
    this.clothMat = this.createClothMaterial('#14151a', 0.62, 0.14);
    this.accentClothMat = this.createClothMaterial('#1f2128', 0.52, 0.22);

    this.sneakerMat = new THREE.MeshStandardMaterial({
      color: this.pinkSneakerColor.clone(),
      roughness: 0.34,
      metalness: 0.08,
      emissive: new THREE.Color('#ff1e5a'),
      emissiveIntensity: 0.14,
    });

    this.soleMat = new THREE.MeshStandardMaterial({
      color: '#ff4f7d',
      roughness: 0.42,
      metalness: 0.05,
    });

    this.skinMat = new THREE.MeshStandardMaterial({
      color: '#e2baa0',
      roughness: 0.58,
      metalness: 0.02,
    });

    this.glassesMat = new THREE.MeshPhysicalMaterial({
      color: '#08090c',
      roughness: 0.08,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 1.0,
    });

    this.buildFigure();
    this.root.add(this.bodyGroup);
    this.root.scale.setScalar(1.08);
  }

  private createClothMaterial(
    hex: string,
    roughness: number,
    metalness: number
  ): THREE.MeshStandardMaterial {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      roughness,
      metalness,
    });

    const uniforms = this.clothUniforms;

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uWindIntensity = uniforms.uWindIntensity;
      shader.uniforms.uScrollVelocity = uniforms.uScrollVelocity;
      shader.uniforms.uZeroGravity = uniforms.uZeroGravity;
      shader.uniforms.uReflectColorA = uniforms.uReflectColorA;
      shader.uniforms.uReflectColorB = uniforms.uReflectColorB;
      shader.uniforms.uReflectStrength = uniforms.uReflectStrength;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform float uWindIntensity;
          uniform float uScrollVelocity;
          uniform float uZeroGravity;
          varying vec3 vWorldPos;
          varying vec3 vViewNorm;
          `
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float speed = 3.2 + abs(uScrollVelocity) * 4.5 + uZeroGravity * 1.4;
          float amp = (0.018 + abs(uScrollVelocity) * 0.022 + uZeroGravity * 0.012) * uWindIntensity;

          float wave1 = sin(position.y * 10.5 - uTime * speed + position.x * 4.0);
          float wave2 = cos(position.x * 13.0 + position.z * 9.0 - uTime * (speed * 0.78));
          float microFold = sin((position.y + position.z) * 22.0 - uTime * (speed * 1.35)) * 0.35;

          float clothOffset = (wave1 * 0.55 + wave2 * 0.3 + microFold) * amp;
          transformed += normal * clothOffset;
          transformed.y += sin(position.x * 7.0 + uTime * 2.6) * amp * 0.45;
          `
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 wp = modelMatrix * vec4(transformed, 1.0);
          vWorldPos = wp.xyz;
          vViewNorm = normalize(normalMatrix * normal);
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uReflectColorA;
          uniform vec3 uReflectColorB;
          uniform float uReflectStrength;
          uniform float uTime;
          uniform float uZeroGravity;
          varying vec3 vWorldPos;
          varying vec3 vViewNorm;
          `
        )
        .replace(
          '#include <dithering_fragment>',
          `
          vec3 nView = normalize(vViewNorm);
          float frontFacing = clamp(dot(nView, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
          float fresnel = pow(1.0 - frontFacing, 2.2);

          float sweep = sin(vWorldPos.y * 2.4 - uTime * 1.6 + nView.x * 2.2) * 0.5 + 0.5;
          vec3 reflectedCard = mix(uReflectColorA, uReflectColorB, sweep);

          float jacketMask = smoothstep(-0.55, 0.55, vWorldPos.y);
          float reflectMask = (frontFacing * 0.42 + fresnel * 0.85) * jacketMask * uReflectStrength;
          gl_FragColor.rgb += reflectedCard * reflectMask * (0.65 + uZeroGravity * 0.35);

          #include <dithering_fragment>
          `
        );
    };

    return mat;
  }

  private buildFigure(): void {
    this.torsoGroup.position.set(0, 0.15, 0);
    this.bodyGroup.add(this.torsoGroup);

    const baffleSpecs = [
      { y: 0.42, rx: 0.36, ry: 0.16, rz: 0.25 },
      { y: 0.22, rx: 0.40, ry: 0.17, rz: 0.28 },
      { y: 0.0, rx: 0.39, ry: 0.17, rz: 0.27 },
      { y: -0.22, rx: 0.38, ry: 0.16, rz: 0.26 },
      { y: -0.42, rx: 0.41, ry: 0.14, rz: 0.27 },
    ];

    baffleSpecs.forEach((b, idx) => {
      const geo = new THREE.SphereGeometry(1, 36, 24);
      geo.scale(b.rx, b.ry, b.rz);
      const mesh = new THREE.Mesh(geo, idx === 4 ? this.accentClothMat : this.clothMat);
      mesh.position.set(0, b.y, idx === 0 ? -0.02 : 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.torsoGroup.add(mesh);
    });

    const collarGeo = new THREE.TorusGeometry(0.19, 0.085, 20, 36);
    const collar = new THREE.Mesh(collarGeo, this.accentClothMat);
    collar.rotation.x = Math.PI / 2 - 0.18;
    collar.position.set(0, 0.56, 0.0);
    this.torsoGroup.add(collar);

    const zipperGeo = new THREE.BoxGeometry(0.022, 0.88, 0.02);
    const zipperMat = new THREE.MeshStandardMaterial({
      color: '#525663',
      metalness: 0.85,
      roughness: 0.25,
    });
    const zipper = new THREE.Mesh(zipperGeo, zipperMat);
    zipper.position.set(0, 0.04, 0.265);
    this.torsoGroup.add(zipper);

    const cordGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.28, 10, 8);
    cordGeo.translate(0, -0.14, 0);
    this.drawstringLeft.geometry = cordGeo;
    this.drawstringLeft.material = this.accentClothMat;
    this.drawstringLeft.position.set(-0.08, 0.52, 0.21);
    this.torsoGroup.add(this.drawstringLeft);

    this.drawstringRight.geometry = cordGeo.clone();
    this.drawstringRight.material = this.accentClothMat;
    this.drawstringRight.position.set(0.08, 0.52, 0.21);
    this.torsoGroup.add(this.drawstringRight);

    this.headGroup.position.set(0, 0.72, 0.03);
    this.torsoGroup.add(this.headGroup);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.1, 0.14, 20),
      this.skinMat
    );
    neck.position.y = -0.04;
    this.headGroup.add(neck);

    const headGeo = new THREE.SphereGeometry(0.185, 32, 28);
    headGeo.scale(0.92, 1.08, 0.96);
    const head = new THREE.Mesh(headGeo, this.skinMat);
    head.position.y = 0.14;
    this.headGroup.add(head);

    const shadesGeo = new THREE.BoxGeometry(0.27, 0.068, 0.1);
    const shades = new THREE.Mesh(shadesGeo, this.glassesMat);
    shades.position.set(0, 0.16, 0.135);
    this.headGroup.add(shades);

    this.beretGroup.position.set(-0.02, 0.29, -0.01);
    this.beretGroup.rotation.set(-0.14, 0, 0.24);
    this.headGroup.add(this.beretGroup);

    const beretBodyGeo = new THREE.SphereGeometry(0.24, 32, 20);
    beretBodyGeo.scale(1.18, 0.42, 1.12);
    const beret = new THREE.Mesh(beretBodyGeo, this.clothMat);
    this.beretGroup.add(beret);

    const beretStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.015, 0.06, 10),
      this.clothMat
    );
    beretStem.position.set(0, 0.11, 0);
    this.beretGroup.add(beretStem);

    this.leftUpperArm.position.set(-0.42, 0.4, 0.0);
    this.torsoGroup.add(this.leftUpperArm);
    this.buildPuffyLimb(this.leftUpperArm, 0.46, 0.145, 3);

    this.leftForearm.position.set(0, -0.45, 0);
    this.leftUpperArm.add(this.leftForearm);
    this.buildPuffyLimb(this.leftForearm, 0.42, 0.125, 3);
    this.addHand(this.leftForearm, -0.46);

    this.rightUpperArm.position.set(0.42, 0.4, 0.0);
    this.torsoGroup.add(this.rightUpperArm);
    this.buildPuffyLimb(this.rightUpperArm, 0.46, 0.145, 3);

    this.rightForearm.position.set(0, -0.45, 0);
    this.rightUpperArm.add(this.rightForearm);
    this.buildPuffyLimb(this.rightForearm, 0.42, 0.125, 3);
    this.addHand(this.rightForearm, -0.46);

    const pelvisGeo = new THREE.SphereGeometry(0.36, 32, 24);
    pelvisGeo.scale(1.05, 0.68, 0.78);
    const pelvis = new THREE.Mesh(pelvisGeo, this.clothMat);
    pelvis.position.set(0, -0.56, 0);
    this.torsoGroup.add(pelvis);

    this.leftThigh.position.set(-0.2, -0.62, 0.04);
    this.torsoGroup.add(this.leftThigh);
    this.buildPuffyLimb(this.leftThigh, 0.56, 0.185, 3);

    this.leftCalf.position.set(0, -0.54, 0);
    this.leftThigh.add(this.leftCalf);
    this.buildPuffyLimb(this.leftCalf, 0.54, 0.165, 3);
    this.addChunkySneaker(this.leftCalf, -0.58, -1);

    this.rightThigh.position.set(0.2, -0.62, -0.02);
    this.torsoGroup.add(this.rightThigh);
    this.buildPuffyLimb(this.rightThigh, 0.56, 0.185, 3);

    this.rightCalf.position.set(0, -0.54, 0);
    this.rightThigh.add(this.rightCalf);
    this.buildPuffyLimb(this.rightCalf, 0.54, 0.165, 3);
    this.addChunkySneaker(this.rightCalf, -0.58, 1);

    this.applyBasePose();
  }

  private buildPuffyLimb(
    parent: THREE.Group,
    length: number,
    radius: number,
    segments: number
  ): void {
    const step = length / segments;
    for (let i = 0; i < segments; i++) {
      const puffGeo = new THREE.SphereGeometry(radius, 28, 20);
      puffGeo.scale(1.0, (step * 0.72) / radius, 1.0);
      const puff = new THREE.Mesh(puffGeo, i % 2 === 0 ? this.clothMat : this.accentClothMat);
      puff.position.y = -step * (i + 0.5);
      puff.castShadow = true;
      parent.add(puff);
    }
  }

  private addHand(parent: THREE.Group, yOffset: number): void {
    const palm = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 18, 14),
      this.skinMat
    );
    palm.scale.set(0.9, 1.15, 0.55);
    palm.position.y = yOffset;
    parent.add(palm);
  }

  private addChunkySneaker(parent: THREE.Group, yOffset: number, side: number): void {
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, yOffset, 0.08);
    shoeGroup.rotation.x = 0.25;
    shoeGroup.rotation.y = side * 0.18;

    const upperGeo = new THREE.CapsuleGeometry(0.115, 0.22, 12, 20);
    upperGeo.rotateX(Math.PI / 2);
    const upper = new THREE.Mesh(upperGeo, this.sneakerMat);
    upper.scale.set(1.0, 0.82, 1.08);
    shoeGroup.add(upper);

    const soleGeo = new THREE.BoxGeometry(0.24, 0.085, 0.46);
    const sole = new THREE.Mesh(soleGeo, this.soleMat);
    sole.position.set(0, -0.075, 0.01);
    shoeGroup.add(sole);

    const heel = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.14, 0.14),
      this.sneakerMat
    );
    heel.position.set(0, 0.05, -0.13);
    shoeGroup.add(heel);

    parent.add(shoeGroup);
  }

  private applyBasePose(): void {
    this.leftUpperArm.rotation.set(-0.35, 0.25, -2.25);
    this.leftForearm.rotation.set(-0.65, 0, -0.45);

    this.rightUpperArm.rotation.set(-0.2, -0.25, 2.35);
    this.rightForearm.rotation.set(-0.55, 0, 0.42);

    this.leftThigh.rotation.set(-0.85, 0.18, -0.28);
    this.leftCalf.rotation.set(1.25, 0, 0.1);

    this.rightThigh.rotation.set(0.32, -0.15, 0.42);
    this.rightCalf.rotation.set(0.95, 0, -0.12);
  }

  public setZeroGravity(enabled: boolean): void {
    this.targetZeroGravity = enabled ? 1 : 0;
  }

  public setReflectedColors(colorA: THREE.Color, colorB: THREE.Color): void {
    this.clothUniforms.uReflectColorA.value.lerp(colorA, 0.08);
    this.clothUniforms.uReflectColorB.value.lerp(colorB, 0.08);
  }

  public update(
    elapsed: number,
    delta: number,
    mouseNdc: THREE.Vector2,
    scrollVelocity: number
  ): void {
    const dt = Math.min(delta, 0.05);

    this.currentZeroGravity += (this.targetZeroGravity - this.currentZeroGravity) * Math.min(1, dt * 4.5);
    this.clothUniforms.uTime.value = elapsed;
    this.clothUniforms.uZeroGravity.value = this.currentZeroGravity;
    this.clothUniforms.uScrollVelocity.value = THREE.MathUtils.lerp(
      this.clothUniforms.uScrollVelocity.value,
      THREE.MathUtils.clamp(scrollVelocity, -2.5, 2.5),
      0.1
    );

    this.clothMat.color.lerpColors(this.darkSuitColor, this.lightSuitColor, this.currentZeroGravity);
    this.accentClothMat.color.lerpColors(this.darkTrimColor, this.lightTrimColor, this.currentZeroGravity);
    this.sneakerMat.color.lerpColors(this.pinkSneakerColor, this.cyanSneakerColor, this.currentZeroGravity);
    this.sneakerMat.emissive.lerpColors(this.pinkSneakerColor, this.cyanSneakerColor, this.currentZeroGravity);
    this.sneakerMat.emissiveIntensity = 0.14 + this.currentZeroGravity * 0.26;
    this.soleMat.color.copy(this.sneakerMat.color);

    const floatAmp = 0.12 + this.currentZeroGravity * 0.11;
    this.bodyGroup.position.y = Math.sin(elapsed * 1.35) * floatAmp;
    this.bodyGroup.position.x = Math.cos(elapsed * 0.82) * (0.05 + this.currentZeroGravity * 0.06);

    const targetRotY = mouseNdc.x * 0.42 + Math.sin(elapsed * 0.55) * (0.14 + this.currentZeroGravity * 0.25);
    const targetRotX = -mouseNdc.y * 0.24 + this.clothUniforms.uScrollVelocity.value * 0.16;
    const targetRotZ = Math.sin(elapsed * 0.9) * (0.06 + this.currentZeroGravity * 0.12) - mouseNdc.x * 0.08;

    this.bodyGroup.rotation.y += (targetRotY - this.bodyGroup.rotation.y) * Math.min(1, dt * 5);
    this.bodyGroup.rotation.x += (targetRotX - this.bodyGroup.rotation.x) * Math.min(1, dt * 5);
    this.bodyGroup.rotation.z += (targetRotZ - this.bodyGroup.rotation.z) * Math.min(1, dt * 5);

    this.headGroup.rotation.y = mouseNdc.x * 0.28 + Math.sin(elapsed * 1.1) * 0.08;
    this.headGroup.rotation.x = -mouseNdc.y * 0.16 + Math.cos(elapsed * 1.6) * 0.05;
    this.beretGroup.rotation.z = 0.24 + Math.sin(elapsed * 3.8) * 0.025;

    const windBoost = 1 + Math.abs(this.clothUniforms.uScrollVelocity.value) * 0.8 + this.currentZeroGravity * 0.6;

    this.leftUpperArm.rotation.z = -2.25 + Math.sin(elapsed * 1.8) * 0.12 * windBoost;
    this.leftForearm.rotation.z = -0.45 + Math.sin(elapsed * 2.4 - 0.8) * 0.15 * windBoost;

    this.rightUpperArm.rotation.z = 2.35 + Math.cos(elapsed * 1.7) * 0.12 * windBoost;
    this.rightForearm.rotation.z = 0.42 + Math.cos(elapsed * 2.3 - 0.6) * 0.15 * windBoost;

    this.leftThigh.rotation.x = -0.85 + Math.sin(elapsed * 1.5 + 0.4) * 0.11 * windBoost;
    this.leftCalf.rotation.x = 1.25 + Math.sin(elapsed * 2.1 - 0.5) * 0.14 * windBoost;

    this.rightThigh.rotation.x = 0.32 + Math.cos(elapsed * 1.45) * 0.11 * windBoost;
    this.rightCalf.rotation.x = 0.95 + Math.cos(elapsed * 2.0 - 0.7) * 0.14 * windBoost;

    this.drawstringLeft.rotation.x = -0.35 + Math.sin(elapsed * 6.2) * 0.28 * windBoost;
    this.drawstringLeft.rotation.z = -0.18 + Math.cos(elapsed * 5.4) * 0.22 * windBoost;
    this.drawstringRight.rotation.x = -0.35 + Math.cos(elapsed * 6.5) * 0.28 * windBoost;
    this.drawstringRight.rotation.z = 0.18 + Math.sin(elapsed * 5.1) * 0.22 * windBoost;
  }

  public dispose(): void {
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    this.clothMat.dispose();
    this.accentClothMat.dispose();
    this.sneakerMat.dispose();
    this.soleMat.dispose();
    this.skinMat.dispose();
    this.glassesMat.dispose();
  }
}
