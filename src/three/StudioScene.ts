import * as THREE from 'three';
import type { ProjectItem, WorkCategory } from '../data/projects';
import { CharacterRig } from './CharacterRig';
import { HelixGallery } from './HelixGallery';

export interface SceneCallbacks {
  onHoverProject: (project: ProjectItem | null, clientX: number, clientY: number) => void;
  onSelectProject: (project: ProjectItem) => void;
  onScrollChange: (hasScrolled: boolean) => void;
}

export class StudioScene {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly character: CharacterRig;
  private readonly gallery: HelixGallery;
  private readonly particles: THREE.Points;

  private readonly bounceLightA: THREE.PointLight;
  private readonly bounceLightB: THREE.PointLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly ambientLight: THREE.AmbientLight;

  private readonly raycaster = new THREE.Raycaster();
  private readonly mouseNdc = new THREE.Vector2(0, 0);
  private readonly smoothMouse = new THREE.Vector2(0, 0);
  private readonly mouseWorld = new THREE.Vector3(0, 0, 0);
  private pointerClientX = 0;
  private pointerClientY = 0;

  private scrollTarget = 0;
  private scrollCurrent = 0;
  private scrollVelocity = 0;
  private hasScrolledOnce = false;

  private isDragging = false;
  private dragStartY = 0;
  private dragMoved = false;

  private zeroGravity = false;
  private animFrameId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private lastHoveredId: string | null = null;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    this.camera.position.set(0, 0.15, 7.6);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.ambientLight = new THREE.AmbientLight('#ffffff', 1.25);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight('#ffffff', 1.8);
    this.keyLight.position.set(3.5, 5.5, 6.0);
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight('#dfe8ff', 0.9);
    rimLight.position.set(-4.5, 2.5, -5.0);
    this.scene.add(rimLight);

    this.bounceLightA = new THREE.PointLight('#ff295e', 2.4, 9);
    this.bounceLightA.position.set(2.2, 0.8, 2.6);
    this.scene.add(this.bounceLightA);

    this.bounceLightB = new THREE.PointLight('#00a2ff', 2.0, 9);
    this.bounceLightB.position.set(-2.2, -0.6, 2.4);
    this.scene.add(this.bounceLightB);

    this.character = new CharacterRig();
    this.scene.add(this.character.root);

    this.gallery = new HelixGallery();
    this.scene.add(this.gallery.group);

    this.particles = this.createAirParticles();
    this.scene.add(this.particles);

    this.bindEvents();
    this.animate();
  }

  private createAirParticles(): THREE.Points {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#888b96',
      size: 0.032,
      transparent: true,
      opacity: 0.35,
    });
    return new THREE.Points(geo, mat);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('wheel', this.handleWheel, { passive: false });
    this.container.addEventListener('pointermove', this.handlePointerMove);
    this.container.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.container.addEventListener('click', this.handleClick);
  }

  private handleResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const delta = e.deltaY * 0.0022;
    this.scrollTarget += delta;
    if (!this.hasScrolledOnce && Math.abs(delta) > 0.02) {
      this.hasScrolledOnce = true;
      this.callbacks.onScrollChange(true);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.container.getBoundingClientRect();
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
    this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (this.isDragging) {
      const dy = e.clientY - this.dragStartY;
      if (Math.abs(dy) > 4) this.dragMoved = true;
      this.scrollTarget -= dy * 0.0055;
      this.dragStartY = e.clientY;
      if (!this.hasScrolledOnce) {
        this.hasScrolledOnce = true;
        this.callbacks.onScrollChange(true);
      }
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.isDragging = true;
    this.dragMoved = false;
    this.dragStartY = e.clientY;
  };

  private handlePointerUp = (): void => {
    this.isDragging = false;
  };

  private handleClick = (): void => {
    if (this.dragMoved) return;
    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.gallery.getInteractableMeshes(), false);
    if (hits.length > 0) {
      const hovered = this.gallery.setHoveredMesh(hits[0].object);
      if (hovered) {
        this.callbacks.onSelectProject(hovered);
      }
      return;
    }
    const figHits = this.raycaster.intersectObject(this.character.figureMesh, false);
    if (figHits.length > 0) {
      this.character.triggerShockwave();
    }
  };

  public setCategory(category: WorkCategory): void {
    this.gallery.setCategory(category);
  }

  public setZeroGravity(enabled: boolean): void {
    this.zeroGravity = enabled;
    this.character.setZeroGravity(enabled);
    this.gallery.setZeroGravity(enabled);

    const pMat = this.particles.material as THREE.PointsMaterial;
    pMat.color.set(enabled ? '#00f0b5' : '#888b96');
    pMat.opacity = enabled ? 0.6 : 0.32;
  }

  private animate = (): void => {
    this.animFrameId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const delta = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += delta;

    const prevScroll = this.scrollCurrent;
    this.scrollCurrent += (this.scrollTarget - this.scrollCurrent) * Math.min(1, delta * 6.5);
    this.scrollVelocity = (this.scrollCurrent - prevScroll) / Math.max(delta, 0.001);

    this.smoothMouse.lerp(this.mouseNdc, Math.min(1, delta * 7));
    this.mouseWorld.set(this.smoothMouse.x * 4.2, this.smoothMouse.y * 2.6, 1.2);

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.smoothMouse.x * 0.55, delta * 3.5);
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 0.15 + this.smoothMouse.y * 0.35, delta * 3.5);
    this.camera.lookAt(0, 0.05, 0);

    const { colorA, colorB } = this.gallery.update(
      this.elapsed,
      delta,
      this.scrollCurrent,
      this.mouseWorld
    );
    this.character.setReflectedColors(colorA, colorB);
    this.bounceLightA.color.lerp(colorA, 0.08);
    this.bounceLightB.color.lerp(colorB, 0.08);

    this.character.update(this.elapsed, delta, this.smoothMouse, this.scrollVelocity);

    const posAttr = this.particles.geometry.attributes.position as THREE.BufferAttribute;
    const airSpeed = (this.zeroGravity ? 0.35 : 1.15) + Math.abs(this.scrollVelocity) * 0.6;
    for (let i = 0; i < posAttr.count; i++) {
      let y = posAttr.getY(i) + airSpeed * delta;
      if (y > 4.5) y = -4.5;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;

    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.gallery.getInteractableMeshes(), false);
    const hoveredProject = this.gallery.setHoveredMesh(hits.length > 0 ? hits[0].object : null);
    const hoveredId = hoveredProject?.id ?? null;

    if (hoveredId !== this.lastHoveredId || hoveredProject) {
      this.lastHoveredId = hoveredId;
      this.callbacks.onHoverProject(hoveredProject, this.pointerClientX, this.pointerClientY);
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('wheel', this.handleWheel);
    this.container.removeEventListener('pointermove', this.handlePointerMove);
    this.container.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.container.removeEventListener('click', this.handleClick);

    this.character.dispose();
    this.gallery.dispose();
    this.particles.geometry.dispose();
    (this.particles.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
