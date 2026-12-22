import * as THREE from 'three';
import gsap from 'gsap';
import { PROJECTS, type ProjectItem, type WorkCategory } from '../data/projects';
import { getProjectTexture, type LiveCardTexture } from '../utils/posterTextures';

interface CardEntity {
  project: ProjectItem;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  liveTexture: LiveCardTexture;
  accentColor: THREE.Color;
  zgPos: THREE.Vector3;
  zgVel: THREE.Vector3;
  zgRotVel: THREE.Vector3;
  phase: number;
  visibleInFilter: boolean;
  filterAlpha: number;
  wasHovered: boolean;
}

export class HelixGallery {
  public readonly group = new THREE.Group();
  public readonly cards: CardEntity[] = [];

  private zeroGravity = false;
  private zgBlend = 0;
  private hoveredCard: CardEntity | null = null;

  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpColorA = new THREE.Color('#ff295e');
  private readonly tmpColorB = new THREE.Color('#00a2ff');

  constructor() {
    this.buildCards();
  }

  private buildCards(): void {
    PROJECTS.forEach((project, idx) => {
      const liveTexture = getProjectTexture(project);
      const width = project.aspect === 'landscape' ? 1.82 : project.aspect === 'square' ? 1.38 : 1.18;
      const height = project.aspect === 'landscape' ? 1.06 : project.aspect === 'square' ? 1.38 : 1.62;

      const geo = new THREE.PlaneGeometry(width, height, 14, 10);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const bend = -Math.pow(x / width, 2) * 0.14;
        pos.setZ(i, bend);
      }
      geo.computeVertexNormals();

      const material = new THREE.MeshStandardMaterial({
        map: liveTexture.texture,
        roughness: 0.28,
        metalness: 0.06,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
        emissive: new THREE.Color(project.accentHex),
        emissiveIntensity: 0,
      });

      const mesh = new THREE.Mesh(geo, material);
      mesh.userData.projectId = project.id;

      const angle = (idx / PROJECTS.length) * Math.PI * 4;
      const initPos = new THREE.Vector3(
        Math.cos(angle) * 2.85,
        (idx - PROJECTS.length / 2) * 0.55,
        Math.sin(angle) * 2.2
      );

      mesh.position.copy(initPos);
      this.group.add(mesh);

      this.cards.push({
        project,
        mesh,
        material,
        liveTexture,
        accentColor: new THREE.Color(project.accentHex),
        zgPos: initPos.clone(),
        zgVel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.85,
          (Math.random() - 0.5) * 0.72,
          (Math.random() - 0.5) * 0.65
        ),
        zgRotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.55,
          (Math.random() - 0.5) * 0.7,
          (Math.random() - 0.5) * 0.45
        ),
        phase: idx * 1.17,
        visibleInFilter: true,
        filterAlpha: 1,
        wasHovered: false,
      });
    });
  }

  public setCategory(category: WorkCategory): void {
    this.cards.forEach((card) => {
      const matches = category === 'ALL' || card.project.category === category;
      card.visibleInFilter = matches;
      gsap.to(card, {
        filterAlpha: matches ? 1 : 0.14,
        duration: 0.55,
        ease: 'power3.out',
      });
    });
  }

  public setZeroGravity(enabled: boolean): void {
    this.zeroGravity = enabled;

    if (enabled) {
      this.cards.forEach((card) => {
        card.zgPos.copy(card.mesh.position);
        const outward = card.mesh.position.clone().normalize();
        card.zgVel.set(
          outward.x * (0.65 + Math.random() * 0.75) + (Math.random() - 0.5) * 0.45,
          (Math.random() - 0.5) * 0.9,
          outward.z * (0.4 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.4
        );
      });
    }

    gsap.to(this, {
      zgBlend: enabled ? 1 : 0,
      duration: enabled ? 1.05 : 0.95,
      ease: enabled ? 'power2.out' : 'expo.inOut',
    });
  }

  public blastOutward(): void {
    this.cards.forEach((card) => {
      const dir = card.mesh.position.clone().normalize();
      card.zgVel.addScaledVector(dir, 2.4);
    });
  }

  public setHoveredMesh(mesh: THREE.Object3D | null): ProjectItem | null {
    const found = mesh
      ? this.cards.find((c) => c.mesh === mesh && c.visibleInFilter) ?? null
      : null;
    this.hoveredCard = found;
    return found ? found.project : null;
  }

  public getInteractableMeshes(): THREE.Mesh[] {
    return this.cards.filter((c) => c.visibleInFilter).map((c) => c.mesh);
  }

  public update(
    elapsed: number,
    delta: number,
    scrollProgress: number,
    mouseWorld: THREE.Vector3
  ): { colorA: THREE.Color; colorB: THREE.Color } {
    const dt = Math.min(delta, 0.05);
    const total = this.cards.length;
    const radiusX = 2.95;
    const radiusZ = 2.25;
    const verticalSpan = 7.4;

    let closestFrontDist = Infinity;
    let secondFrontDist = Infinity;
    let closestCard = this.cards[0];
    let secondCard = this.cards[1];

    this.cards.forEach((card, idx) => {
      const isHovered = this.hoveredCard === card;

      // Drive live 60fps animated motion-reel texture while hovered (and reset cleanly when unhovered)
      if (isHovered) {
        card.liveTexture.renderFrame(elapsed, true);
        card.wasHovered = true;
      } else if (card.wasHovered) {
        card.liveTexture.renderFrame(0, false);
        card.wasHovered = false;
      }

      // Subtle bloom-ready emissive lift on hover
      const targetEmissive = isHovered ? (this.zeroGravity ? 0.24 : 0.08) : 0;
      card.material.emissiveIntensity += (targetEmissive - card.material.emissiveIntensity) * Math.min(1, dt * 8);

      const rawT = ((idx / total + scrollProgress * 0.14) % 1 + 1) % 1;
      const centered = rawT - 0.5;
      const theta = centered * Math.PI * 3.6 + elapsed * 0.16;

      const hx = Math.cos(theta) * radiusX;
      const hz = Math.sin(theta) * radiusZ;
      const hy = centered * verticalSpan + Math.sin(elapsed * 1.1 + card.phase) * 0.09;

      if (this.zgBlend > 0.01) {
        card.zgVel.x += Math.sin(elapsed * 0.7 + card.phase) * 0.12 * dt;
        card.zgVel.y += Math.cos(elapsed * 0.65 + card.phase) * 0.12 * dt;

        this.tmpVec.subVectors(card.zgPos, mouseWorld);
        const dist = this.tmpVec.length();
        if (dist < 2.2 && dist > 0.001) {
          const push = (1 - dist / 2.2) * 3.4 * dt;
          this.tmpVec.normalize().multiplyScalar(push);
          card.zgVel.add(this.tmpVec);
        }

        card.zgVel.multiplyScalar(Math.pow(0.96, dt * 60));
        card.zgPos.addScaledVector(card.zgVel, dt);

        const boundX = 4.6;
        const boundY = 2.9;
        const boundZ = 2.6;
        if (Math.abs(card.zgPos.x) > boundX) {
          card.zgPos.x = Math.sign(card.zgPos.x) * boundX;
          card.zgVel.x *= -0.75;
        }
        if (Math.abs(card.zgPos.y) > boundY) {
          card.zgPos.y = Math.sign(card.zgPos.y) * boundY;
          card.zgVel.y *= -0.75;
        }
        if (Math.abs(card.zgPos.z) > boundZ) {
          card.zgPos.z = Math.sign(card.zgPos.z) * boundZ;
          card.zgVel.z *= -0.75;
        }

        const centerDist = Math.hypot(card.zgPos.x, card.zgPos.z);
        if (centerDist < 1.5) {
          const repelAngle = Math.atan2(card.zgPos.z, card.zgPos.x);
          card.zgPos.x = Math.cos(repelAngle) * 1.5;
          card.zgPos.z = Math.sin(repelAngle) * 1.5;
        }
      }

      const finalX = THREE.MathUtils.lerp(hx, card.zgPos.x, this.zgBlend);
      const finalY = THREE.MathUtils.lerp(hy, card.zgPos.y, this.zgBlend);
      const finalZ = THREE.MathUtils.lerp(hz, card.zgPos.z, this.zgBlend);
      card.mesh.position.set(finalX, finalY, finalZ);

      const helixRotY = -theta + Math.PI * 0.5;
      const helixRotZ = Math.sin(theta) * 0.08;
      const helixRotX = centered * 0.18;

      if (this.zgBlend > 0.05) {
        card.mesh.rotation.x = THREE.MathUtils.lerp(
          helixRotX,
          card.mesh.rotation.x + card.zgRotVel.x * dt,
          this.zgBlend
        );
        card.mesh.rotation.y = THREE.MathUtils.lerp(
          helixRotY,
          card.mesh.rotation.y + card.zgRotVel.y * dt,
          this.zgBlend
        );
        card.mesh.rotation.z = THREE.MathUtils.lerp(
          helixRotZ,
          card.mesh.rotation.z + card.zgRotVel.z * dt,
          this.zgBlend
        );
      } else {
        card.mesh.rotation.set(helixRotX, helixRotY, helixRotZ);
      }

      const edgeFade = this.zeroGravity
        ? 1
        : THREE.MathUtils.smoothstep(0.52 - Math.abs(centered), 0.0, 0.16);

      card.material.opacity = THREE.MathUtils.clamp(
        edgeFade * card.filterAlpha * (isHovered ? 1 : 0.96),
        0.04,
        1
      );

      const targetScale = (isHovered ? 1.15 : 1.0) * (0.72 + card.filterAlpha * 0.28);
      card.mesh.scale.lerp(
        this.tmpVec.set(targetScale, targetScale, targetScale),
        Math.min(1, dt * 10)
      );

      if (card.visibleInFilter && finalZ > 0) {
        const d = Math.hypot(finalX, finalY);
        if (d < closestFrontDist) {
          secondFrontDist = closestFrontDist;
          secondCard = closestCard;
          closestFrontDist = d;
          closestCard = card;
        } else if (d < secondFrontDist) {
          secondFrontDist = d;
          secondCard = card;
        }
      }
    });

    this.tmpColorA.copy(closestCard.accentColor);
    this.tmpColorB.copy(secondCard.accentColor);
    return { colorA: this.tmpColorA, colorB: this.tmpColorB };
  }

  public dispose(): void {
    this.cards.forEach((card) => {
      card.mesh.geometry.dispose();
      card.material.dispose();
    });
  }
}
