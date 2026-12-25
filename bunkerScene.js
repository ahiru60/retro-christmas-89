// Photorealistic 3D Retro 80s/90s Christmas Bunker Scene
// Uses real downloaded CC0 PBR textures + GLTF models from Poly Haven + Realistic Pine Foliage + UnrealBloomPass
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  loadPBRMaterial,
  createPineBranchTexture,
  createCurtainTexture,
  createBlindsWindowTexture,
  createGlowSpriteTexture
} from './textures.js';

export const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(0.05, 1.48, 4.95),  target: new THREE.Vector3(0.0, 1.35, -2.2) },
  tree:     { pos: new THREE.Vector3(0.0, 1.62, 1.15),   target: new THREE.Vector3(0.0, 1.58, -2.75) },
  tv:       { pos: new THREE.Vector3(0.65, 1.18, 0.38),  target: new THREE.Vector3(3.15, 1.02, 0.22) },
  couch:    { pos: new THREE.Vector3(0.35, 1.38, 2.35),  target: new THREE.Vector3(-2.4, 0.88, 0.45) },
  door:     { pos: new THREE.Vector3(-0.35, 1.58, -0.2), target: new THREE.Vector3(2.85, 1.35, -2.6) }
};

export class BunkerScene {
  constructor(container, crtScreen) {
    this.container = container;
    this.crtScreen = crtScreen;
    this.lightMode = 'warm';

    this.twinkleBulbs = [];
    this.glowSprites = [];
    this.interactiveMeshes = [];
    this.dustParticles = null;

    this.targetCamPos = null;
    this.targetControlsLook = null;
    this.gltfLoader = new GLTFLoader();

    this.initRenderer();
    this.initSceneAndCamera();
    this.initPostProcessing();
    this.buildBunkerRoom();
    this.buildBackWindowAndCurtains();
    this.buildPhotorealisticChristmasTree();
    this.loadRealFurnitureAndProps();
    this.buildAtmosphereSpecks();
    this.setupLighting();

    window.addEventListener('resize', () => this.onResize());
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.container.appendChild(this.renderer.domElement);
  }

  getResponsiveFov(aspect) {
    // Widen vertical FOV on portrait mobile screens so sofa, tree, and CRT TV stay framed
    if (aspect < 0.75) return 80;
    if (aspect < 1.0) return 70;
    return 56;
  }

  initSceneAndCamera() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070d11);
    this.scene.fog = new THREE.FogExp2(0x0b161b, 0.044);

    // Subtle PBR environment map for realistic reflections on glass, polished wood & ornaments
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.22;
    pmrem.dispose();

    const aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(this.getResponsiveFov(aspect), aspect, 0.1, 40);
    this.camera.position.copy(CAMERA_PRESETS.overview.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(CAMERA_PRESETS.overview.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxDistance = 6.8;
    this.controls.minDistance = 1.0;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.minPolarAngle = 0.3;

    this.controls.addEventListener('start', () => {
      this.targetCamPos = null;
      this.targetControlsLook = null;
    });
  }

  initPostProcessing() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Authentic 80s film halation & soft warm/cyan bloom
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      0.78, // strength
      0.62, // radius
      0.58  // threshold
    );
    this.composer.addPass(this.bloomPass);
  }

  setCameraPreset(name) {
    const preset = CAMERA_PRESETS[name];
    if (!preset) return;
    this.targetCamPos = preset.pos.clone();
    this.targetControlsLook = preset.target.clone();
  }

  cycleLightMode() {
    const modes = ['warm', 'party', 'chill'];
    this.lightMode = modes[(modes.indexOf(this.lightMode) + 1) % modes.length];
    return this.lightMode;
  }

  // Helper: Load a real CC0 GLTF model, auto-normalize height, center XZ, ground at y = 0
  loadModelNormalized(path, { targetHeight, position, rotationY = 0, onLoaded = null }) {
    this.gltfLoader.load(
      path,
      (gltf) => {
        const model = gltf.scene;
        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if (child.material && child.material.map) {
              child.material.map.anisotropy = 8;
            }
          }
        });

        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const scale = targetHeight / Math.max(size.y, 0.001);
        model.scale.setScalar(scale);

        // Wrap in container so rotation & grounding are clean
        const wrapper = new THREE.Group();
        model.position.set(
          -center.x * scale,
          -box.min.y * scale,
          -center.z * scale
        );
        wrapper.add(model);
        wrapper.position.copy(position);
        wrapper.rotation.y = rotationY;
        this.scene.add(wrapper);

        if (onLoaded) onLoaded(wrapper, size.clone().multiplyScalar(scale));
      },
      undefined,
      (err) => console.warn(`Could not load model ${path}:`, err)
    );
  }

  buildBunkerRoom() {
    const W = 7.4;
    const H = 3.65;
    const D = 9.8;

    // Real CC0 PBR Textures from Poly Haven (Diffuse + Normal + Roughness)
    const ceilingMat = loadPBRMaterial('concrete', {
      repeat: [3, 3.5],
      roughness: 0.92,
      color: 0xb8b0a6,
      normalScale: 1.2
    });

    const woodWallMat = loadPBRMaterial('wood_wall', {
      repeat: [3.2, 1.4],
      roughness: 0.85,
      color: 0x8f7e72,
      normalScale: 1.35
    });

    const carpetMat = loadPBRMaterial('carpet', {
      repeat: [4.2, 5.2],
      roughness: 0.98,
      color: 0xc2aa94,
      normalScale: 1.5
    });

    const backWallMat = loadPBRMaterial('concrete', {
      repeat: [2.5, 1.4],
      roughness: 0.92,
      color: 0x2c5c64,
      normalScale: 0.8
    });

    // Real PBR Carpet Floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), carpetMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Real PBR Concrete Bunker Ceiling
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = H;
    ceiling.receiveShadow = true;
    this.scene.add(ceiling);

    // Subtle concrete ceiling panel groove lines matching reference
    const seamMat = new THREE.MeshStandardMaterial({ color: 0x262320, roughness: 0.95 });
    for (let z = -3.4; z <= 3.4; z += 1.7) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(W, 0.015, 0.025), seamMat);
      seam.position.set(0, H - 0.008, z);
      this.scene.add(seam);
    }

    // Back Wall
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), backWallMat);
    backWall.position.set(0, H / 2, -4.2);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Front Wall behind camera
    const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), woodWallMat);
    frontWall.rotation.y = Math.PI;
    frontWall.position.set(0, H / 2, 5.6);
    this.scene.add(frontWall);

    // Left Wood-Paneled Wall
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), woodWallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-W / 2, H / 2, 0.7);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    // Right Wood-Paneled Wall
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), woodWallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(W / 2, H / 2, 0.7);
    rightWall.receiveShadow = true;
    this.scene.add(rightWall);

    // Baseboards
    const trimMat = loadPBRMaterial('dark_wood', { repeat: [4, 0.2], roughness: 0.55 });
    [-W / 2 + 0.03, W / 2 - 0.03].forEach((x) => {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, D), trimMat);
      trim.position.set(x, 0.07, 0.7);
      this.scene.add(trim);
    });
  }

  buildBackWindowAndCurtains() {
    // Glowing frosted blinds window behind the tree (signature teal winter backlight)
    const winMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.75, 2.45),
      new THREE.MeshBasicMaterial({ map: createBlindsWindowTexture(), color: 0x9ef0ec })
    );
    winMesh.position.set(0, 1.95, -4.16);
    this.scene.add(winMesh);

    // Sheer pleated curtains flanking both sides
    const curtainMat = new THREE.MeshStandardMaterial({
      map: createCurtainTexture(),
      roughness: 0.92,
      transparent: true,
      opacity: 0.86
    });
    [-1.82, 1.82].forEach((cx) => {
      const curtain = new THREE.Mesh(new THREE.BoxGeometry(1.18, 3.4, 0.07), curtainMat);
      curtain.position.set(cx, 1.72, -4.08);
      curtain.receiveShadow = true;
      this.scene.add(curtain);
    });

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 5.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x26201c, metalness: 0.7, roughness: 0.35 })
    );
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 3.44, -4.03);
    this.scene.add(rod);
  }

  buildPhotorealisticChristmasTree() {
    const treeGroup = new THREE.Group();
    treeGroup.position.set(0, 0, -2.72);

    // Dark pine trunk + inner shadow core so the tree has deep realistic volume
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.2, 2.7, 10),
      new THREE.MeshStandardMaterial({ color: 0x2b190e, roughness: 0.95 })
    );
    trunk.position.y = 1.35;
    treeGroup.add(trunk);

    const innerCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.52, 2.4, 12),
      new THREE.MeshStandardMaterial({ color: 0x0b1f14, roughness: 0.96 })
    );
    innerCore.position.y = 1.68;
    innerCore.castShadow = true;
    treeGroup.add(innerCore);

    // Hundreds of layered alpha-cutout pine needle bough cards for lush photorealistic foliage!
    const pineTex = createPineBranchTexture();
    const boughMat = new THREE.MeshStandardMaterial({
      map: pineTex,
      alphaTest: 0.25,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.04
    });

    const boughGeo = new THREE.PlaneGeometry(0.95, 0.95);
    boughGeo.translate(0, 0.36, 0); // pivot near branch base

    const tiers = 22;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const y = 0.52 + frac * 2.66;
      const tierRadius = 1.55 * (1 - frac * 0.86) + 0.1;
      const count = Math.max(7, Math.floor(22 - frac * 13));

      for (let b = 0; b < count; b++) {
        const ang = (b / count) * Math.PI * 2 + t * 0.52 + (Math.random() - 0.5) * 0.22;
        const card = new THREE.Mesh(boughGeo, boughMat);
        const s = (0.85 + Math.random() * 0.42) * (1 - frac * 0.48);
        card.scale.set(s * 1.22, s * 1.42, s);
        card.position.set(
          Math.cos(ang) * (tierRadius * 0.22),
          y + (Math.random() - 0.5) * 0.08,
          Math.sin(ang) * (tierRadius * 0.22)
        );
        // Orient radially outward with realistic pine droop!
        card.rotation.order = 'YXZ';
        card.rotation.y = -ang + Math.PI / 2;
        card.rotation.x = 1.15 + (Math.random() - 0.5) * 0.32 - frac * 0.22;
        card.rotation.z = (Math.random() - 0.5) * 0.35;
        card.castShadow = true;
        card.receiveShadow = true;
        treeGroup.add(card);
      }
    }

    // Bright Glowing Star Topper
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xfffaf0 })
    );
    star.position.y = 3.38;
    star.scale.set(1.0, 1.4, 0.4);
    treeGroup.add(star);
    this.treeStar = star;

    const starHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowSpriteTexture('#ffffff', '#ffd894'),
        color: 0xfff2d6,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    starHalo.position.set(0, 3.38, 0.05);
    starHalo.scale.set(0.92, 0.92, 1);
    treeGroup.add(starHalo);

    // 95 Warm Glowing Incandescent Fairy Lights + Soft Bokeh Halation Sprites + Glossy Glass Baubles
    const warmHaloTex = createGlowSpriteTexture('#fff7e0', '#ff8e42');
    const bulbGeo = new THREE.SphereGeometry(0.026, 8, 8);
    const orbGeo = new THREE.SphereGeometry(0.058, 16, 16);
    const warmPalette = [0xffdca8, 0xffaa59, 0xff8040, 0xfff0cc, 0xff9b54];
    const partyPalette = [0xff5c77, 0xffd166, 0x39e5ff, 0xff7be5, 0x4ef2a1];

    for (let i = 0; i < 95; i++) {
      const frac = Math.pow(i / 94, 0.88);
      const angle = i * 2.39996;
      const y = 0.58 + frac * 2.62;
      const r = (1.38 * (1 - frac * 0.85)) + 0.06;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      const warmHex = warmPalette[i % warmPalette.length];
      const partyHex = partyPalette[i % partyPalette.length];

      const bulb = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: warmHex }));
      bulb.position.set(x, y, z);
      treeGroup.add(bulb);
      this.twinkleBulbs.push({
        mesh: bulb,
        warmColor: new THREE.Color(warmHex),
        partyColor: new THREE.Color(partyHex),
        phase: i * 0.58
      });

      // Soft warm bokeh halation on front-facing lights
      if (z > -0.2 && i % 2 === 0) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: warmHaloTex,
            color: warmHex,
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        sp.position.set(x * 1.03, y, z * 1.03);
        const sc = 0.28 + Math.random() * 0.22;
        sp.scale.set(sc, sc, 1);
        treeGroup.add(sp);
        this.glowSprites.push({
          sprite: sp,
          baseScale: sc,
          warmColor: new THREE.Color(warmHex),
          partyColor: new THREE.Color(partyHex),
          phase: i * 0.58
        });
      }

      // Mirror-glossy glass ornaments reflecting the room environment!
      if (i % 5 === 0) {
        const orbColor = i % 10 === 0 ? 0xa81c22 : 0xd49b46;
        const orb = new THREE.Mesh(
          orbGeo,
          new THREE.MeshPhysicalMaterial({
            color: orbColor,
            roughness: 0.1,
            metalness: 0.85,
            clearcoat: 1.0,
            clearcoatRoughness: 0.08
          })
        );
        orb.position.set(x * 0.92, y - 0.04, z * 0.92);
        treeGroup.add(orb);
      }
    }

    // Dense pile of vintage wrapped Christmas presents around the base
    const giftColors = [0x61221e, 0x2c3e32, 0x6b5034, 0x203940, 0x4f232e, 0x453528];
    const ribbonColors = [0xd6ab5c, 0xa83232, 0xd4c7b0, 0x479c92];
    for (let i = 0; i < 22; i++) {
      const ang = -Math.PI * 0.14 + (i / 21) * Math.PI * 1.28;
      const ring = i % 2 === 0 ? 1.04 + Math.random() * 0.36 : 0.66 + Math.random() * 0.26;
      const gx = Math.cos(ang) * ring * 1.18;
      const gz = Math.sin(ang) * ring * 0.82 + 0.18;
      const bw = 0.26 + Math.random() * 0.22;
      const bh = 0.2 + Math.random() * 0.24;
      const bd = 0.24 + Math.random() * 0.2;

      const boxGroup = new THREE.Group();
      boxGroup.position.set(gx, bh / 2, gz);
      boxGroup.rotation.y = (Math.random() - 0.5) * 0.55;

      const box = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        new THREE.MeshStandardMaterial({ color: giftColors[i % giftColors.length], roughness: 0.72 })
      );
      box.castShadow = true;
      box.receiveShadow = true;
      boxGroup.add(box);

      const ribMat = new THREE.MeshStandardMaterial({
        color: ribbonColors[i % ribbonColors.length],
        roughness: 0.32,
        metalness: 0.4
      });
      boxGroup.add(
        new THREE.Mesh(new THREE.BoxGeometry(bw + 0.01, bh + 0.01, 0.038), ribMat),
        new THREE.Mesh(new THREE.BoxGeometry(0.038, bh + 0.01, bd + 0.01), ribMat)
      );
      treeGroup.add(boxGroup);
    }

    this.scene.add(treeGroup);
  }

  loadRealFurnitureAndProps() {
    const darkWoodMat = loadPBRMaterial('dark_wood', { repeat: [1.5, 1.5], roughness: 0.42 });

    // 1. REAL CC0 PHOTOREALISTIC SOFA (Poly Haven Sofa_01) along Left Wall facing Right!
    this.loadModelNormalized('./assets/models/Sofa_01/Sofa_01_1k.gltf', {
      targetHeight: 0.94,
      position: new THREE.Vector3(-2.78, 0, 0.65),
      rotationY: Math.PI / 2
    });

    // 2. REAL CC0 PHOTOREALISTIC COFFEE TABLE (Poly Haven CoffeeTable_01) in Front-Left Foreground!
    this.loadModelNormalized('./assets/models/CoffeeTable_01/CoffeeTable_01_1k.gltf', {
      targetHeight: 0.48,
      position: new THREE.Vector3(-1.22, 0, 0.88),
      rotationY: Math.PI / 2,
      onLoaded: (wrapper, size) => {
        // Place physically-based glass tumblers, ceramic cookie plates & retro magazine right on top!
        const topY = size.y;
        const props = new THREE.Group();
        props.position.set(-1.22, topY, 0.88);

        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transmission: 0.88,
          opacity: 1,
          transparent: true,
          roughness: 0.05,
          ior: 1.5,
          thickness: 0.04
        });

        // Cola glass & water glass
        const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.135, 18), glassMat);
        g1.position.set(-0.28, 0.068, 0.42);
        props.add(g1);

        const cola = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.032, 0.085, 16),
          new THREE.MeshPhysicalMaterial({ color: 0x3a1004, roughness: 0.1, clearcoat: 1.0 })
        );
        cola.position.set(-0.28, 0.045, 0.42);
        props.add(cola);

        const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.035, 0.13, 18), glassMat);
        g2.position.set(0.24, 0.065, -0.28);
        props.add(g2);

        // Ceramic plates + cookies
        const ceramicMat = new THREE.MeshPhysicalMaterial({ color: 0xdfd7cc, roughness: 0.18, clearcoat: 0.8 });
        const plate1 = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.13, 0.022, 24), ceramicMat);
        plate1.position.set(0.08, 0.011, 0.34);
        props.add(plate1);

        [[-0.06, 0.03], [0.05, 0.04], [0, -0.04], [-0.07, -0.05], [0.07, -0.03]].forEach(([cx, cz]) => {
          const cookie = new THREE.Mesh(
            new THREE.CylinderGeometry(0.038, 0.038, 0.016, 12),
            new THREE.MeshStandardMaterial({ color: 0x8f5b30, roughness: 0.88 })
          );
          cookie.position.set(0.08 + cx, 0.028, 0.34 + cz);
          props.add(cookie);
        });

        const plate2 = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.022, 24), ceramicMat);
        plate2.position.set(-0.06, 0.011, -0.32);
        props.add(plate2);

        // Open retro magazine
        const mag = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.012, 0.22),
          new THREE.MeshStandardMaterial({ color: 0xe8e0d2, roughness: 0.72 })
        );
        mag.position.set(-0.18, 0.008, 0.06);
        mag.rotation.y = 0.22;
        props.add(mag);

        this.scene.add(props);
      }
    });

    // 3. REAL CC0 VINTAGE WOODEN MEDIA CONSOLE + REAL CC0 CRT TELEVISION (Television_01) ON RIGHT WALL!
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 1.75), darkWoodMat);
    tvStand.position.set(3.22, 0.31, 0.25);
    tvStand.castShadow = true;
    tvStand.receiveShadow = true;
    this.scene.add(tvStand);

    // VCR unit tucked in stand
    const vcr = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.15, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.45, metalness: 0.35 })
    );
    vcr.position.set(2.83, 0.34, 0.25);
    this.scene.add(vcr);

    const vcrLed = new THREE.Mesh(
      new THREE.PlaneGeometry(0.13, 0.038),
      new THREE.MeshBasicMaterial({ color: 0x52f2d8 })
    );
    vcrLed.rotation.y = -Math.PI / 2;
    vcrLed.position.set(2.795, 0.34, 0.09);
    this.scene.add(vcrLed);

    this.loadModelNormalized('./assets/models/Television_01/Television_01_1k.gltf', {
      targetHeight: 0.82,
      position: new THREE.Vector3(3.18, 0.62, 0.25),
      rotationY: -Math.PI / 2,
      onLoaded: (wrapper, size) => {
        // Place our live glowing animated CRT Screen snugly on the front face of the real 3D TV!
        const screenW = Math.min(size.x * 0.68, 0.72);
        const screenH = Math.min(size.y * 0.66, 0.56);
        const screenMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(screenW, screenH),
          new THREE.MeshBasicMaterial({ map: this.crtScreen.texture })
        );
        // Position slightly in front of TV's front face facing -X (toward the couch)
        screenMesh.rotation.y = -Math.PI / 2;
        screenMesh.position.set(3.18 - size.z * 0.505, 0.62 + size.y * 0.52, 0.25 - size.x * 0.06);
        screenMesh.userData = { interactive: 'tv' };
        this.scene.add(screenMesh);
        this.interactiveMeshes.push(screenMesh);
      }
    });

    // 4. REAL CC0 VINTAGE SIDEBOARD CABINET (drawer_cabinet) in Back-Right Corner + Pleated Lamp!
    this.loadModelNormalized('./assets/models/drawer_cabinet/drawer_cabinet_1k.gltf', {
      targetHeight: 0.92,
      position: new THREE.Vector3(2.88, 0, -2.55),
      rotationY: -Math.PI / 2
    });

    // Small warm pleated lamp on top of the back-right cabinet
    const rightLamp = new THREE.Group();
    rightLamp.position.set(2.86, 0.92, -2.55);
    const rStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.075, 0.32, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b484d, roughness: 0.35, metalness: 0.6 })
    );
    rStem.position.y = 0.16;
    rightLamp.add(rStem);
    const rShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.26, 0.28, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd9a3, side: THREE.DoubleSide })
    );
    rShade.position.y = 0.4;
    rightLamp.add(rShade);
    this.scene.add(rightLamp);

    // 5. WARM VINTAGE LAMP BEHIND THE LEFT COUCH (Signature Golden-Amber Glow!)
    const leftLamp = new THREE.Group();
    leftLamp.position.set(-2.98, 0, -1.55);

    const endTable = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.62, 0.64), darkWoodMat);
    endTable.position.y = 0.31;
    endTable.castShadow = true;
    leftLamp.add(endTable);

    const lStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.105, 0.58, 16),
      new THREE.MeshStandardMaterial({ color: 0x947348, roughness: 0.28, metalness: 0.78 })
    );
    lStem.position.y = 0.91;
    leftLamp.add(lStem);

    const lShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.38, 0.42, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe4b8, side: THREE.DoubleSide })
    );
    lShade.position.y = 1.32;
    leftLamp.add(lShade);
    this.scene.add(leftLamp);

    // Framed dark art piece on the right wall above the CRT TV
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.94, 0.78), darkWoodMat);
    frame.position.set(3.66, 2.28, 0.95);
    this.scene.add(frame);
  }

  buildAtmosphereSpecks() {
    const count = 150;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 6.8;
      positions[i * 3 + 1] = 0.2 + Math.random() * 3.3;
      positions[i * 3 + 2] = -3.8 + Math.random() * 8.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xeef7ff,
      size: 0.026,
      transparent: true,
      opacity: 0.5
    });
    this.dustParticles = new THREE.Points(geo, mat);
    this.scene.add(this.dustParticles);
  }

  setupLighting() {
    // Low moody cinematic base fill
    const hemi = new THREE.HemisphereLight(0x4b919c, 0x26170f, 0.52);
    this.scene.add(hemi);

    // 1. Hero Warm Amber Glow from the Christmas Tree
    this.treeLight = new THREE.PointLight(0xff9642, 4.8, 9.8, 1.45);
    this.treeLight.position.set(0, 1.65, -1.95);
    this.treeLight.castShadow = true;
    this.treeLight.shadow.mapSize.width = 1024;
    this.treeLight.shadow.mapSize.height = 1024;
    this.treeLight.shadow.bias = -0.001;
    this.scene.add(this.treeLight);

    // 2. Warm Star Topper Glow hitting the concrete ceiling
    const starLight = new THREE.PointLight(0xffd79a, 2.4, 5.5, 1.55);
    starLight.position.set(0, 3.34, -2.5);
    this.scene.add(starLight);

    // 3. Left Vintage Lamp — Warm Golden-Orange Wash over Couch & Coffee Table
    this.leftLampLight = new THREE.PointLight(0xff9e48, 4.6, 8.4, 1.45);
    this.leftLampLight.position.set(-2.62, 1.48, -1.35);
    this.leftLampLight.castShadow = true;
    this.leftLampLight.shadow.bias = -0.001;
    this.scene.add(this.leftLampLight);

    // 4. Right CRT TV — Signature Electric Cyan/Teal Cinematic Spill!
    this.crtLight = new THREE.PointLight(0x38e8e0, 4.4, 8.0, 1.45);
    this.crtLight.position.set(2.48, 1.15, 0.25);
    this.scene.add(this.crtLight);

    // 5. Cool Teal Back-Window Rim Glow
    const windowLight = new THREE.PointLight(0x28b8c4, 3.4, 8.8, 1.4);
    windowLight.position.set(1.15, 2.15, -3.45);
    this.scene.add(windowLight);

    // 6. Small Warm Back-Right Lamp Glow
    const rightLampLight = new THREE.PointLight(0xffb56b, 1.9, 4.5, 1.6);
    rightLampLight.position.set(2.72, 1.42, -2.35);
    this.scene.add(rightLampLight);
  }

  handleClick(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    const hits = raycaster.intersectObjects(this.interactiveMeshes);
    if (hits.length > 0 && hits[0].object.userData.interactive === 'tv') {
      return 'tv';
    }
    return null;
  }

  update(time, dt, beatEnergy = 0) {
    if (this.targetCamPos && this.targetControlsLook) {
      this.camera.position.lerp(this.targetCamPos, Math.min(1, dt * 4.2));
      this.controls.target.lerp(this.targetControlsLook, Math.min(1, dt * 4.2));
      if (this.camera.position.distanceTo(this.targetCamPos) < 0.03) {
        this.targetCamPos = null;
        this.targetControlsLook = null;
      }
    }
    this.controls.update();

    this.crtScreen.update(time, dt);
    this.crtLight.color.setHex(this.crtScreen.getGlowColor());
    this.crtLight.intensity = 4.0 + Math.sin(time * 15) * 0.22 + beatEnergy * 0.45;

    const chillColor = new THREE.Color(0x66f0ff);
    for (const b of this.twinkleBulbs) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 2.8 + b.phase);
      const base = this.lightMode === 'party' ? b.partyColor : this.lightMode === 'chill' ? chillColor : b.warmColor;
      b.mesh.material.color.copy(base).multiplyScalar(0.75 + pulse * 0.55 + beatEnergy * 0.22);
    }

    for (const g of this.glowSprites) {
      const pulse = 0.72 + 0.28 * Math.sin(time * 2.8 + g.phase);
      const base = this.lightMode === 'party' ? g.partyColor : this.lightMode === 'chill' ? chillColor : g.warmColor;
      g.sprite.material.color.copy(base);
      g.sprite.material.opacity = 0.5 + pulse * 0.28;
      const sc = g.baseScale * (0.92 + pulse * 0.16 + beatEnergy * 0.12);
      g.sprite.scale.set(sc, sc, 1);
    }

    if (this.treeStar) this.treeStar.rotation.y = time * 0.65;
    if (this.treeLight) this.treeLight.intensity = 4.6 + Math.sin(time * 2.4) * 0.35 + beatEnergy * 0.5;
    if (this.dustParticles) {
      this.dustParticles.rotation.y = time * 0.015;
      this.dustParticles.position.y = Math.sin(time * 0.35) * 0.06;
    }

    this.composer.render();
  }

  onResize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const aspect = w / Math.max(h, 1);
    this.camera.fov = this.getResponsiveFov(aspect);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }
}
