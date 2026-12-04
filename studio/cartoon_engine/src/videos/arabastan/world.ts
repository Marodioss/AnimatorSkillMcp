// Modular Cel-Shaded 3D Fantasy World Engine for "Tales of the Nine Rings"
// Chiaroscuro lighting, foreground DoF framing silhouettes, hearth/chest props, InstancedBatch (<=45 draw calls).
import * as THREE from "three";
import { NOINK } from "../../templates/bridge/ink";
import { CHAR, TONE, twoTone } from "../../templates/bridge/shade";
import { InstancedBatch } from "../../templates/engine/instancing";
import { MathPool } from "../../templates/engine/math_pool";
import { Actor, Fx, Pool, stageAt } from "./cast";
import {
  distantDunesHorizonTex,
  driftSmokeTex,
  dunesSandTex,
  frostStoneTex,
  hearthGlowTex,
  mysticBeamTex,
  obsidianRuinsTex,
  starlitSkyTex,
} from "./paint";
import { FPS, cameraAt, shotAt } from "./story";
import { LocationSets } from "./locations";

export class ArabastanWorld {
  root = new THREE.Group();

  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight;
  private rim: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private accentLight: THREE.PointLight;
  private beams: THREE.Mesh[] = [];
  private hearthGlow!: THREE.Mesh;
  private frostFloor!: THREE.Mesh;
  private archGroup = new THREE.Group();
  private plungeCliffWall = new THREE.Group();
  private chestGroup = new THREE.Group();
  private dunesGroup = new THREE.Group();
  private dunesBeamsMesh!: THREE.InstancedMesh;
  private ep02DunesOmenGroup = new THREE.Group();
  private frostGroup = new THREE.Group();
  private oasisGroup = new THREE.Group();
  private ruinsGroup = new THREE.Group();
  private ep02ChamberGroup = new THREE.Group();
  private ep02ThroneGroup = new THREE.Group();
  private ep02ValleyGroup = new THREE.Group();
  private ep02MistGroup = new THREE.Group();
  private ep02OverlookGroup = new THREE.Group();
  private ep02BrazierGlows: THREE.Mesh[] = [];
  private ep02BrazierCoreMat!: THREE.MeshBasicMaterial;
  private ep02MistPlanes: THREE.Mesh[] = [];
  private fog = new THREE.Fog("#1b1a2e", 5.5, 22.0);
  private tmpV = new THREE.Vector3();
  private locs = new LocationSets();
  private skyPlane!: THREE.Mesh;
  private bgDark = new THREE.Color("#0d0b1a");
  private bgWarm = new THREE.Color("#160f1c");
  private bgAlert = new THREE.Color("#220b15");
  private bgFrost = new THREE.Color("#111b2e");
  private bgMystic = new THREE.Color("#0a191a");

  constructor() {
    this.sun = new THREE.DirectionalLight("#ffd9a8", 2.25);
    this.sun.position.set(2.8, 3.8, 1.3);
    this.sun.target.position.set(0.0, 0.8, -0.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -4.5;
    sc.right = 4.5;
    sc.top = 4.5;
    sc.bottom = -4.5;
    sc.near = 0.5;
    sc.far = 16.0;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.02;
    this.root.add(this.sun, this.sun.target);

    this.rim = new THREE.DirectionalLight("#88b8ff", 0.95);
    this.rim.position.set(-2.4, 2.6, -3.0);
    this.rim.target.position.set(0.0, 1.0, -0.4);
    this.root.add(this.rim, this.rim.target);

    this.hemi = new THREE.HemisphereLight("#b7c4e8", "#2d1d29", 0.58);
    this.root.add(this.hemi);

    this.accentLight = new THREE.PointLight("#2fc973", 1.5, 8.5);
    this.accentLight.position.set(0.0, 1.3, 0.4);
    this.root.add(this.accentLight);

    this.buildBackdropSky();
    this.buildDunesRealm();
    this.buildFrostRealm();
    this.buildOasisRealm();
    this.buildRuinsRealm();
    this.buildMysticBeams();
    this.buildEp02SummitUpgrades();
    this.root.add(this.locs.root);
  }

  private getActor(i: number): Actor {
    while (this.actors.length <= i) this.actors.push(new Actor(this.root));
    return this.actors[i];
  }

  private getFx(i: number): Fx {
    while (this.fxs.length <= i) this.fxs.push(new Fx(this.root));
    return this.fxs[i];
  }

  private buildBackdropSky() {
    const skyPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 16),
      new THREE.MeshBasicMaterial({ map: starlitSkyTex() })
    );
    skyPlane.position.set(0, 4.4, -11.5);
    skyPlane.layers.set(NOINK);
    this.skyPlane = skyPlane;
    this.root.add(skyPlane);
  }

  private buildDunesRealm() {
    const sandTex = dunesSandTex();
    sandTex.repeat.set(4, 4);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      twoTone(new THREE.MeshLambertMaterial({ map: sandTex }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.dunesGroup.add(floor);

    const rockMat = twoTone(new THREE.MeshLambertMaterial({ color: "#7a4426" }));
    const rocks = new InstancedBatch(new THREE.DodecahedronGeometry(0.45, 0), rockMat, 16);
    for (let i = 0; i < 12; i++) {
      const ang = Math.PI + (i / 11) * Math.PI;
      const rad = 2.6 + (i % 3) * 1.1;
      rocks.addInstance({
        x: Math.cos(ang) * rad,
        y: 0.25 + (i % 3) * 0.2,
        z: -1.4 + Math.sin(ang) * rad * 0.85,
        scaleX: 0.9 + (i % 2) * 0.5,
        scaleY: 0.7 + (i % 4) * 0.45,
        scaleZ: 0.85,
        rotY: i * 0.7,
      });
    }
    // Foreground DoF framing crags on outer edges
    for (const [fx, fz] of [
      [-1.35, 0.45],
      [1.35, 0.45],
      [-1.65, 0.85],
      [1.65, 0.85],
    ]) {
      rocks.addInstance({ x: fx, y: 0.35, z: fz, scaleX: 0.7, scaleY: 1.1, scaleZ: 0.7 });
    }
    rocks.flush();
    this.dunesGroup.add(rocks.mesh);

    const charMat = twoTone(new THREE.MeshLambertMaterial({ color: "#361e16" }));
    const beams = new InstancedBatch(new THREE.BoxGeometry(0.16, 1.8, 0.16), charMat, 6);
    for (let i = 0; i < 6; i++) {
      beams.addInstance({
        x: -1.6 + i * 0.64,
        y: 0.8,
        z: -2.6 - (i % 2) * 0.4,
        rotZ: (i % 2 === 0 ? 1 : -1) * 0.18,
      });
    }
    beams.flush();
    this.dunesBeamsMesh = beams.mesh;
    this.dunesGroup.add(beams.mesh);

    // Ep 2 Dunes Coven War Omen monoliths & grounded obsidian caravan banners (replaces cabin beams during ep02_dunes_omen_pan)
    const monoMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2b1620" }));
    const goldBannerMat = twoTone(
      new THREE.MeshPhongMaterial({ color: "#d4af37", specular: "#fff3c4", shininess: 65 })
    );
    const clothBannerMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3b1322" }));
    const monoBatch = new InstancedBatch(new THREE.ConeGeometry(0.48, 3.2, 5), monoMat, 8);
    const bannerCrestBatch = new InstancedBatch(new THREE.OctahedronGeometry(0.11, 0), goldBannerMat, 4);
    const bannerPoleBatch = new InstancedBatch(new THREE.CylinderGeometry(0.028, 0.036, 1.50, 6), monoMat, 4);
    const bannerClothBatch = new InstancedBatch(new THREE.BoxGeometry(0.30, 0.82, 0.025), clothBannerMat, 4);
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      monoBatch.addInstance({
        x: side * (1.15 + (i % 4) * 0.65),
        y: 1.25 + (i % 2) * 0.35,
        z: -1.85 - (i % 4) * 0.75,
        scaleX: 0.9 + (i % 3) * 0.2,
        scaleY: 0.85 + (i % 3) * 0.25,
        scaleZ: 0.9,
        rotY: i * 0.5,
      });
    }
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const bx = side * (0.94 + Math.floor(i / 2) * 0.68);
      const bz = -1.55 - Math.floor(i / 2) * 0.45;
      bannerCrestBatch.addInstance({ x: bx, y: 1.48, z: bz });
      bannerPoleBatch.addInstance({ x: bx, y: 0.72, z: bz });
      bannerClothBatch.addInstance({ x: bx - side * 0.14, y: 0.98, z: bz + 0.01, rotZ: side * -0.04 });
    }
    monoBatch.flush();
    bannerCrestBatch.flush();
    bannerPoleBatch.flush();
    bannerClothBatch.flush();
    this.ep02DunesOmenGroup.add(monoBatch.mesh, bannerCrestBatch.mesh, bannerPoleBatch.mesh, bannerClothBatch.mesh);
    this.ep02DunesOmenGroup.visible = false;
    this.dunesGroup.add(this.ep02DunesOmenGroup);

    this.root.add(this.dunesGroup);
  }

  private buildFrostRealm() {
    const stoneTex = frostStoneTex();
    stoneTex.repeat.set(4, 4);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      twoTone(new THREE.MeshLambertMaterial({ map: stoneTex }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.frostFloor = floor;
    this.frostGroup.add(floor);

    // Instanced crystalline frost spires & dark mountain crags (including foreground bokeh rocks!)
    const iceMat = twoTone(
      new THREE.MeshPhongMaterial({ color: "#8cc4f0", specular: "#ffffff", shininess: 65 })
    );
    const spires = new InstancedBatch(new THREE.ConeGeometry(0.28, 1.95, 5), iceMat, 16);
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      spires.addInstance({
        x: side * (1.30 + (i % 4) * 0.58),
        y: 0.88,
        z: -0.75 - (i % 5) * 0.88,
        scaleX: 0.85 + (i % 3) * 0.3,
        scaleY: 0.8 + (i % 4) * 0.35,
        scaleZ: 0.85,
        rotZ: side * -0.14,
      });
    }
    spires.flush();
    this.frostGroup.add(spires.mesh);

    // Foreground DoF framing obsidian/slate rocks (strictly clear of center lane!)
    const fgMat = twoTone(new THREE.MeshLambertMaterial({ color: "#1d2233" }));
    const fgRocks = new InstancedBatch(new THREE.DodecahedronGeometry(0.42, 0), fgMat, 6);
    for (const [fx, fy, fz, sy] of [
      [-1.38, 0.35, 0.42, 1.2],
      [1.38, 0.35, 0.42, 1.15],
      [-1.68, 0.50, 0.85, 1.45],
      [1.68, 0.50, 0.85, 1.4],
      [-2.15, 0.70, -1.65, 2.0],
      [2.15, 0.70, -1.65, 2.0],
    ]) {
      fgRocks.addInstance({ x: fx, y: fy, z: fz, scaleX: 0.8, scaleY: sy, scaleZ: 0.8 });
    }
    fgRocks.flush();
    this.frostGroup.add(fgRocks.mesh);

    // Stone mountain cabin / snowbound ruin hearth archway behind stage
    const wallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2b3245" }));
    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.4, 0.38), wallMat);
    archLeft.position.set(-1.15, 1.2, -2.35);
    const archRight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.4, 0.38), wallMat);
    archRight.position.set(1.15, 1.2, -2.35);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.42, 0.42), wallMat);
    lintel.position.set(0.0, 2.45, -2.35);
    this.archGroup.add(archLeft, archRight, lintel);
    this.frostGroup.add(this.archGroup);

    // Sheer vertical icy cliff face for ep01_abyss_plunge (scrolls upward as Zayna falls!)
    const cliffTex = obsidianRuinsTex();
    cliffTex.repeat.set(2, 4);
    const cliffBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 14.0),
      twoTone(new THREE.MeshLambertMaterial({ map: cliffTex, color: "#3b4c6b" }))
    );
    cliffBackdrop.position.set(0.0, 0.0, -2.2);
    const cliffCragMat = twoTone(new THREE.MeshLambertMaterial({ color: "#202b40" }));
    const cliffCrags = new InstancedBatch(new THREE.DodecahedronGeometry(0.55, 0), cliffCragMat, 12);
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      cliffCrags.addInstance({
        x: side * (1.25 + (i % 3) * 0.45),
        y: -4.8 + i * 0.9,
        z: -1.45 - (i % 2) * 0.45,
        scaleX: 0.95,
        scaleY: 1.35,
        scaleZ: 0.8,
        rotZ: side * 0.25,
      });
    }
    cliffCrags.flush();
    this.plungeCliffWall.add(cliffBackdrop, cliffCrags.mesh);
    this.plungeCliffWall.visible = false;
    this.frostGroup.add(this.plungeCliffWall);

    // Warm radial fireplace hearth glow inside archway (visible during Act I warm light!)
    this.hearthGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.0),
      new THREE.MeshBasicMaterial({
        map: hearthGlowTex(),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.hearthGlow.position.set(0.0, 0.85, -2.28);
    this.hearthGlow.layers.set(NOINK);
    this.frostGroup.add(this.hearthGlow);

    // 3D Ironbound Grimoire Chest prop resting on stone threshold step (clear above bottom captions!)
    const woodMat = twoTone(new THREE.MeshLambertMaterial({ color: "#54311d" }));
    const goldMat = twoTone(new THREE.MeshPhongMaterial({ color: "#e8b84b", specular: "#fff0b5", shininess: 70 }));
    const stepMat = twoTone(new THREE.MeshLambertMaterial({ color: "#33425c" }));
    const stepPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.52), stepMat);
    stepPedestal.position.set(0, -0.12, 0);
    stepPedestal.receiveShadow = true;
    const chestBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.30, 0.38), woodMat);
    chestBody.position.set(0, 0.15, 0);
    chestBody.castShadow = true;
    const chestLid = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.09, 0.39), woodMat);
    chestLid.position.set(0, 0.36, -0.12);
    chestLid.rotation.x = -0.68;
    const chestClasp = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.04), goldMat);
    chestClasp.position.set(0, 0.22, 0.20);
    this.chestGroup.add(stepPedestal, chestBody, chestLid, chestClasp);
    // Visible colorful spellbook spines peeking out of the open chest
    const bookColors = ["#7a2836", "#2b5e49", "#47316e", "#8c5925", "#274d73"];
    for (let bi = 0; bi < 5; bi++) {
      const bMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.14, 0.24),
        twoTone(new THREE.MeshLambertMaterial({ color: bookColors[bi] }))
      );
      bMesh.position.set(-0.18 + bi * 0.09, 0.33 + (bi % 2) * 0.02, 0.02);
      bMesh.rotation.z = (bi - 2) * 0.05;
      this.chestGroup.add(bMesh);
    }
    const chestAura = new THREE.Mesh(
      new THREE.PlaneGeometry(1.10, 1.10),
      new THREE.MeshBasicMaterial({
        map: hearthGlowTex(),
        color: "#b8ffcf",
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    chestAura.position.set(0, 0.44, 0.02);
    chestAura.layers.set(NOINK);
    this.chestGroup.add(chestAura);
    this.chestGroup.position.set(0.30, 0.28, -0.20);
    this.chestGroup.rotation.y = -0.32;
    this.chestGroup.scale.set(0.94, 0.94, 0.94);
    this.chestGroup.visible = false;
    this.frostGroup.add(this.chestGroup);

    this.root.add(this.frostGroup);
  }

  private buildOasisRealm() {
    const sandTex = dunesSandTex();
    sandTex.repeat.set(3.5, 3.5);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      twoTone(new THREE.MeshLambertMaterial({ map: sandTex }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.oasisGroup.add(floor);

    const stoneMat = twoTone(new THREE.MeshLambertMaterial({ color: "#9c8568" }));
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.56, 14), stoneMat);
    well.position.set(0.0, 0.28, -1.65);
    well.castShadow = true;
    well.receiveShadow = true;
    this.oasisGroup.add(well);

    const trunkMat = twoTone(new THREE.MeshLambertMaterial({ color: "#5c3b24" }));
    const trunks = new InstancedBatch(new THREE.CylinderGeometry(0.08, 0.14, 2.8, 7), trunkMat, 8);
    const leafMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3d6e42" }));
    const crowns = new InstancedBatch(new THREE.ConeGeometry(0.75, 0.65, 6), leafMat, 8);
    for (let i = 0; i < 8; i++) {
      const px = (i % 2 === 0 ? -1 : 1) * (1.6 + (i % 3) * 0.65);
      const pz = -1.2 - i * 0.45;
      trunks.addInstance({ x: px, y: 1.4, z: pz, rotZ: (i % 2 === 0 ? 1 : -1) * 0.08 });
      crowns.addInstance({ x: px, y: 2.85, z: pz });
    }
    trunks.flush();
    crowns.flush();
    this.oasisGroup.add(trunks.mesh, crowns.mesh);
    this.root.add(this.oasisGroup);
  }

  private buildRuinsRealm() {
    const ruinsTex = obsidianRuinsTex();
    ruinsTex.repeat.set(4, 4);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      twoTone(new THREE.MeshLambertMaterial({ map: ruinsTex }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.ruinsGroup.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 4.2, 0.24),
      twoTone(new THREE.MeshLambertMaterial({ map: ruinsTex }))
    );
    backWall.position.set(0, 2.1, -2.55);
    backWall.receiveShadow = true;
    this.ruinsGroup.add(backWall);

    const pillarMat = twoTone(new THREE.MeshLambertMaterial({ color: "#221c33" }));
    const goldMat = twoTone(
      new THREE.MeshPhongMaterial({ color: "#e8b84b", specular: "#fff3c4", shininess: 70 })
    );
    const pillars = new InstancedBatch(new THREE.BoxGeometry(0.32, 3.6, 0.32), pillarMat, 10);
    const rings = new InstancedBatch(new THREE.BoxGeometry(0.38, 0.14, 0.38), goldMat, 10);
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const px = side * 1.45;
      const pz = -0.3 - Math.floor(i / 2) * 0.55;
      pillars.addInstance({ x: px, y: 1.8, z: pz });
      rings.addInstance({ x: px, y: 1.25, z: pz });
    }
    pillars.flush();
    rings.flush();
    this.ruinsGroup.add(pillars.mesh, rings.mesh);
    this.root.add(this.ruinsGroup);
  }

  private buildMysticBeams() {
    const mat = new THREE.MeshBasicMaterial({
      map: mysticBeamTex(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      opacity: 0.35,
    });
    for (const [bx, by, bz, rz] of [
      [-1.15, 1.85, -1.45, -0.32],
      [1.15, 1.85, -1.45, 0.32],
    ]) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2.5), mat);
      beam.position.set(bx, by, bz);
      beam.rotation.z = rz;
      beam.layers.set(NOINK);
      beam.renderOrder = 4;
      this.beams.push(beam);
      this.root.add(beam);
    }
  }

  private buildEp02SummitUpgrades() {
    // 1. Distant 3D mountain valley spires & drifting smoke/cloud layers (strictly Ep 2 visibility)
    const valleyMat = twoTone(new THREE.MeshLambertMaterial({ color: "#27354d" }));
    const valleySpires = new InstancedBatch(new THREE.ConeGeometry(0.75, 3.8, 5), valleyMat, 14);
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const vx = side * (1.25 + (i % 4) * 0.85);
      const vz = -2.85 - (i % 5) * 1.15;
      valleySpires.addInstance({
        x: vx,
        y: 0.95 + (i % 3) * 0.45,
        z: vz,
        scaleX: 0.95 + (i % 3) * 0.25,
        scaleY: 0.90 + (i % 4) * 0.35,
        scaleZ: 0.95,
        rotY: i * 0.45,
      });
    }
    valleySpires.flush();
    this.ep02ValleyGroup.add(valleySpires.mesh);

    const smokeTex = driftSmokeTex();
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: smokeTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mist = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.8), mat);
      mist.position.set(-1.1 + i * 0.72, 1.55 + (i % 2) * 0.55, -2.2 - i * 1.15);
      mist.layers.set(NOINK);
      mist.renderOrder = 1;
      this.ep02MistPlanes.push(mist);
      this.ep02MistGroup.add(mist);
    }
    this.ep02ValleyGroup.visible = false;
    this.ep02MistGroup.visible = false;
    this.root.add(this.ep02ValleyGroup, this.ep02MistGroup);

    // 2. Carved Obsidian & Ash Stone Throne + Flickering Rune Brazier Pillars
    const obsMat = twoTone(new THREE.MeshLambertMaterial({ color: "#1c1829" }));
    const ashStoneMat = twoTone(new THREE.MeshLambertMaterial({ color: "#323b4f" }));
    const runeGoldMat = twoTone(
      new THREE.MeshPhongMaterial({ color: "#e8b84b", specular: "#fff3c4", shininess: 75 })
    );

    const daisStep1 = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.24, 0.12, 8), ashStoneMat);
    daisStep1.position.set(0, 0.06, 0);
    daisStep1.receiveShadow = true;
    const daisStep2 = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.94, 0.12, 8), obsMat);
    daisStep2.position.set(0, 0.18, 0);
    daisStep2.receiveShadow = true;
    const throneBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.46), obsMat);
    throneBase.position.set(0, 0.41, -0.26);
    throneBase.castShadow = true;
    const throneBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.24, 0.14), obsMat);
    throneBack.position.set(0, 1.04, -0.44);
    throneBack.castShadow = true;
    const throneCrown = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.46, 4), obsMat);
    throneCrown.position.set(0, 1.84, -0.44);
    throneCrown.rotation.y = Math.PI / 4;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.42), ashStoneMat);
    armL.position.set(-0.34, 0.54, -0.24);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.42), ashStoneMat);
    armR.position.set(0.34, 0.54, -0.24);
    const runeCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), runeGoldMat);
    runeCrest.position.set(0, 1.60, -0.35);
    this.ep02ThroneGroup.add(daisStep1, daisStep2, throneBase, throneBack, throneCrown, armL, armR, runeCrest);
    this.ep02ThroneGroup.position.set(0, 0, -0.78);
    this.ep02ChamberGroup.add(this.ep02ThroneGroup);

    // 6 Instanced Rune Brazier Pillars flanking the summit hall
    const brazierCols = new InstancedBatch(new THREE.CylinderGeometry(0.14, 0.20, 1.02, 6), obsMat, 6);
    const brazierBowls = new InstancedBatch(new THREE.CylinderGeometry(0.22, 0.11, 0.18, 6), runeGoldMat, 6);
    this.ep02BrazierCoreMat = new THREE.MeshBasicMaterial({ color: "#7effbf" });
    const brazierFlames = new InstancedBatch(new THREE.ConeGeometry(0.13, 0.40, 5), this.ep02BrazierCoreMat, 6);
    brazierFlames.mesh.layers.set(NOINK);
    brazierFlames.mesh.castShadow = false;
    brazierFlames.mesh.receiveShadow = false;
    const glowTex = hearthGlowTex();
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const bx = side * 1.18;
      const bz = -0.15 - Math.floor(i / 2) * 0.72;
      brazierCols.addInstance({ x: bx, y: 0.51, z: bz });
      brazierBowls.addInstance({ x: bx, y: 1.08, z: bz });
      brazierFlames.addInstance({ x: bx, y: 1.33, z: bz, rotY: i * 0.6 });

      const flameMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        color: "#2fc973",
        transparent: true,
        opacity: 0.90,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.08), flameMat);
      flame.position.set(bx, 1.38, bz);
      flame.layers.set(NOINK);
      flame.renderOrder = 3;
      this.ep02BrazierGlows.push(flame);
      this.ep02ChamberGroup.add(flame);
    }
    brazierCols.flush();
    brazierBowls.flush();
    brazierFlames.flush();
    this.ep02ChamberGroup.add(brazierCols.mesh, brazierBowls.mesh, brazierFlames.mesh);
    this.ep02ChamberGroup.visible = false;
    this.root.add(this.ep02ChamberGroup);

    // 3. Cliff Overlook & Distant Arbastan Dunes Horizon (Act V Ep 2 finale)
    const cliffLedge = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.25, 0.85, 8), ashStoneMat);
    cliffLedge.position.set(0, -0.425, 0.05);
    cliffLedge.receiveShadow = true;
    const cliffRockMat = twoTone(new THREE.MeshLambertMaterial({ color: "#232c42" }));
    const cliffCrags = new InstancedBatch(new THREE.DodecahedronGeometry(0.45, 0), cliffRockMat, 6);
    for (const [cx, cy, cz, sy] of [
      [-1.38, -0.10, -0.15, 0.9],
      [1.38, -0.10, -0.15, 0.95],
      [-1.72, -0.18, -0.85, 1.3],
      [1.72, -0.18, -0.85, 1.25],
      [-1.55, -0.25, 0.65, 1.1],
      [1.55, -0.25, 0.65, 1.1],
    ]) {
      cliffCrags.addInstance({ x: cx, y: cy, z: cz, scaleX: 1.0, scaleY: sy, scaleZ: 1.0 });
    }
    cliffCrags.flush();
    const dunesHorizon = new THREE.Mesh(
      new THREE.PlaneGeometry(26.0, 9.5),
      new THREE.MeshBasicMaterial({ map: distantDunesHorizonTex(), transparent: true })
    );
    dunesHorizon.position.set(0, -0.42, -11.0);
    dunesHorizon.layers.set(NOINK);
    this.ep02OverlookGroup.add(cliffLedge, cliffCrags.mesh, dunesHorizon);
    this.ep02OverlookGroup.visible = false;
    this.root.add(this.ep02OverlookGroup);
  }

  public update(frame: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const s = shotAt(frame);
    const cam = cameraAt(frame);

    camera.position.set(...cam.pos);
    camera.up.set(0, 1, 0);
    camera.lookAt(...cam.look);
    camera.rotateZ(cam.roll);
    camera.fov = cam.fov;
    camera.near = 0.15;
    camera.far = 45;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    camera.layers.enable(NOINK);

    const isEp02 = s.name.startsWith("ep02_");
    const isEp02Overlook =
      s.name === "ep02_cliff_step_out" ||
      s.name === "ep02_cliff_overlook_horizon" ||
      s.name === "ep02_two_wishes_lift" ||
      s.name === "ep02_storm_alone_cu" ||
      s.name === "ep02_coven_vow_hero";
    const isEp02DunesOmen = s.name === "ep02_dunes_omen_pan";
    const isEp02Seated =
      s.name === "ep02_summit_crane_sweep" ||
      s.name === "ep02_chamber_reveal_pan" ||
      s.name === "ep02_throne_hero_low" ||
      s.name === "ep02_throne_ring_cu" ||
      s.name === "ep02_malik_shadow_enter" ||
      s.name === "ep02_malik_freeze_cu" ||
      s.name === "ep02_throne_confront_ots";

    this.dunesGroup.visible = s.world === "dunes";
    this.dunesBeamsMesh.visible = !isEp02DunesOmen;
    this.ep02DunesOmenGroup.visible = isEp02DunesOmen;
    this.frostGroup.visible = s.world === "frost" && !isEp02Overlook;
    this.oasisGroup.visible = s.world === "oasis";
    this.ruinsGroup.visible = s.world === "ruins";

    const t = frame / FPS;
    const isAlert = s.light === "alert";
    const isFrost = s.light === "frost";
    const isMystic = s.light === "mystic";
    const isEmeraldWrath = s.name === "ep01_wish_one_summit" || s.name === "ep01_emerald_fire_sweep";

    // Hearth glow active in Act I warm scenes; 3D chest prop active in Act IV chest shots
    const isWarm = s.light === "warm";
    this.hearthGlow.visible = isWarm && !isEp02;
    if (isWarm && !isEp02) {
      (this.hearthGlow.material as THREE.MeshBasicMaterial).opacity = 0.42 + 0.12 * Math.sin(frame * 0.35);
    }
    this.chestGroup.visible = s.name === "ep01_door_chest_reveal" || s.name === "ep01_zayna_study_spell";
    // During Ep 1 abyss plunge, hide floor/cabin arch; during Ep 2 cliff overlook, hide frostGroup & show chasm!
    const isPlunge = s.name === "ep01_abyss_plunge";
    this.frostFloor.visible = !isPlunge && !isEp02Overlook;
    this.archGroup.visible = !isPlunge && !isEp02Overlook && !isEp02;
    this.plungeCliffWall.visible = isPlunge;
    if (isPlunge) {
      const pu = Math.min(1, Math.max(0, (frame - s.a) / Math.max(1, s.b - s.a - 1)));
      this.plungeCliffWall.position.y = -1.6 + 4.4 * pu;
    }

    this.ep02ValleyGroup.visible = isEp02 && s.world === "frost" && !isEp02Overlook;
    this.ep02MistGroup.visible = isEp02 && s.world === "frost";
    this.ep02ChamberGroup.visible = isEp02 && s.world === "frost" && !isEp02Overlook;
    this.ep02OverlookGroup.visible = isEp02Overlook;
    if (this.ep02ChamberGroup.visible) {
      this.ep02ThroneGroup.position.z = isEp02Seated ? -0.78 : -2.15;
      const brazierColor = isAlert ? 0xff4a6e : isFrost ? 0x5cc8ff : 0x2fc973;
      this.ep02BrazierCoreMat.color.setHex(isAlert ? 0xff7090 : isFrost ? 0xa2ecff : 0x7effbf);
      for (let bi = 0; bi < this.ep02BrazierGlows.length; bi++) {
        const gm = this.ep02BrazierGlows[bi];
        const bmat = gm.material as THREE.MeshBasicMaterial;
        bmat.color.setHex(bi % 2 === 1 && s.name === "ep02_clash_chamber_shock" ? 0x2fc973 : brazierColor);
        bmat.opacity = 0.76 + 0.22 * Math.sin(frame * 0.38 + bi * 1.1);
        gm.quaternion.copy(camera.quaternion);
      }
    }
    if (this.ep02MistGroup.visible) {
      for (let mi = 0; mi < this.ep02MistPlanes.length; mi++) {
        const m = this.ep02MistPlanes[mi];
        m.position.x = -1.2 + (((t * (0.08 + mi * 0.03) + mi * 0.65) % 2.8 + 2.8) % 2.8);
      }
    }

    if (isAlert && isEmeraldWrath) {
      const pulse = 0.5 + 0.5 * Math.sin(frame * 0.45);
      TONE.uLitCol.value.set(1.18, 1.48 + 0.15 * pulse, 1.12);
      TONE.uShadeCol.value.set(0.16, 0.34, 0.28);
      TONE.uShadeLift.value.set(0.04, 0.10, 0.07);
      TONE.uBounce.value.set(0.03, 0.09, 0.05);
      TONE.uSat.value = 1.16;
      CHAR.uCharTint.value.set(0.88, 1.02 + 0.05 * pulse, 0.92);
      CHAR.uCharShade.value = 0.82;
      CHAR.uGrad.value = 0.12;
      CHAR.uBodyGrad.value = 0.26;
      CHAR.uSideTint.value.set(0.70, 0.96, 0.82);
      this.sun.color.setHex(0x9effc8);
      this.rim.color.setHex(0x38e589);
      this.accentLight.color.setHex(0x2fc973);
      this.accentLight.intensity = 2.2 + 0.9 * pulse;
      this.fog.color.set("#112620");
      scene.background = this.bgMystic;
    } else if (isAlert) {
      const pulse = 0.5 + 0.5 * Math.sin(frame * 0.55);
      TONE.uLitCol.value.set(1.52, 1.04 + 0.16 * pulse, 1.02);
      TONE.uShadeCol.value.set(0.36, 0.18, 0.30);
      TONE.uShadeLift.value.set(0.11, 0.04, 0.07);
      TONE.uBounce.value.set(0.08, 0.03, 0.05);
      TONE.uSat.value = 1.12;
      CHAR.uCharTint.value.set(1.04, 0.90 + 0.06 * pulse, 0.89);
      CHAR.uCharShade.value = 0.84;
      CHAR.uGrad.value = 0.12;
      CHAR.uBodyGrad.value = 0.24;
      CHAR.uSideTint.value.set(0.98, 0.74, 0.86);
      this.sun.color.setHex(0xffaab8);
      this.rim.color.setHex(0xff5a7a);
      this.accentLight.color.setHex(0xff5277);
      this.accentLight.intensity = 2.25 + 0.8 * pulse;
      this.fog.color.set("#28121e");
      scene.background = this.bgAlert;
    } else if (isFrost) {
      TONE.uLitCol.value.set(1.16, 1.32, 1.52);
      TONE.uShadeCol.value.set(0.22, 0.30, 0.48);
      TONE.uShadeLift.value.set(0.04, 0.06, 0.11);
      TONE.uBounce.value.set(0.02, 0.04, 0.08);
      TONE.uSat.value = 1.02;
      CHAR.uCharTint.value.set(0.89, 0.95, 1.04);
      CHAR.uCharShade.value = 0.83;
      CHAR.uGrad.value = 0.11;
      CHAR.uBodyGrad.value = 0.25;
      CHAR.uSideTint.value.set(0.76, 0.86, 1.0);
      this.sun.color.setHex(0xc4e0ff);
      this.rim.color.setHex(0x6eb8ff);
      this.accentLight.color.setHex(0x7acbff);
      this.accentLight.intensity = 1.25;
      this.fog.color.set("#162338");
      scene.background = this.bgFrost;
    } else if (isMystic) {
      TONE.uLitCol.value.set(1.18, 1.36, 1.24);
      TONE.uShadeCol.value.set(0.20, 0.30, 0.38);
      TONE.uShadeLift.value.set(0.03, 0.07, 0.08);
      TONE.uBounce.value.set(0.02, 0.06, 0.04);
      TONE.uSat.value = 1.10;
      CHAR.uCharTint.value.set(0.92, 1.0, 0.94);
      CHAR.uCharShade.value = 0.84;
      CHAR.uGrad.value = 0.11;
      CHAR.uBodyGrad.value = 0.24;
      CHAR.uSideTint.value.set(0.74, 0.94, 0.84);
      this.sun.color.setHex(0xc8ffe0);
      this.rim.color.setHex(0x38e589);
      this.accentLight.color.setHex(0x2fc973);
      this.accentLight.intensity = 1.85;
      this.fog.color.set("#102124");
      scene.background = this.bgMystic;
    } else {
      // Warm Hearth Chiaroscuro
      const flicker = 0.14 * Math.sin(frame * 0.32);
      TONE.uLitCol.value.set(1.42 + flicker, 1.22 + flicker * 0.5, 0.96);
      TONE.uShadeCol.value.set(0.28, 0.22, 0.36);
      TONE.uShadeLift.value.set(0.05, 0.03, 0.06);
      TONE.uBounce.value.set(0.05, 0.03, 0.01);
      TONE.uSat.value = 1.12;
      CHAR.uCharTint.value.set(1.02, 0.93, 0.85);
      CHAR.uCharShade.value = 0.83;
      CHAR.uGrad.value = 0.11;
      CHAR.uBodyGrad.value = 0.24;
      CHAR.uSideTint.value.set(0.88, 0.78, 0.92);
      this.sun.color.setHex(0xffcb8c);
      this.rim.color.setHex(0x88a8ff);
      this.accentLight.color.setHex(0xff9e44);
      this.accentLight.intensity = 1.75 + 0.35 * Math.sin(frame * 0.32);
      this.fog.color.set("#1c1526");
      scene.background = isWarm ? this.bgWarm : this.bgDark;
    }

    TONE.uLambert.value = 0.38;
    TONE.uSideK.value = 0.88;
    TONE.uTerm.value = 0.24;
    scene.fog = this.fog;

    // v2 story locations: a dedicated set per place the narration names (hides the legacy worlds)
    const locOn = !s.insert && this.locs.update(frame, s, scene, this.fog, this.accentLight, this.sun);
    if (locOn) {
      for (const grp of [this.dunesGroup, this.frostGroup, this.oasisGroup, this.ruinsGroup, this.ep02DunesOmenGroup,
        this.ep02ValleyGroup, this.ep02MistGroup, this.ep02ChamberGroup, this.ep02OverlookGroup]) grp.visible = false;
      this.skyPlane.visible = false;
    } else {
      this.skyPlane.visible = true;
      this.sun.intensity = 2.25;
      this.fog.near = 5.5;
      this.fog.far = 22.0;
      this.accentLight.distance = 8.5;
      this.accentLight.position.set(0.0, 1.3, 0.4);
    }

    if (s.insert) {
      for (const a of this.actors) a.mesh.visible = false;
      for (const fx of this.fxs) fx.mesh.visible = false;
      return this.tmpV.set(...cam.look);
    }

    const st = stageAt(frame, camera.position);
    const usedActors: Actor[] = [];
    for (let i = 0; i < st.places.length; i++) {
      const p = st.places[i];
      const a = this.getActor(i);
      const [w, h, k] = p.size;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, Math.atan2(camera.position.x - p.x, camera.position.z - p.z), 0);
      const sc = p.scale ?? 1;
      a.mesh.scale.set(sc, sc, sc);
      usedActors.push(a);
    }
    for (let i = st.places.length; i < this.actors.length; i++) {
      this.actors[i].mesh.visible = false;
    }

    const usedFx: Fx[] = [];
    for (let i = 0; i < st.fx.length; i++) {
      const p = st.fx[i];
      const e = this.getFx(i);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) {
        e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      } else {
        e.mesh.quaternion.copy(camera.quaternion);
        e.mesh.rotateZ(p.rot ?? 0);
      }
      e.mesh.scale.set(p.w, p.h, 1);
      usedFx.push(e);
    }
    for (let i = st.fx.length; i < this.fxs.length; i++) {
      this.fxs[i].mesh.visible = false;
    }

    this.pool.flush();
    for (const a of usedActors) a.bind();
    for (const e of usedFx) e.bind();

    for (let i = 0; i < this.beams.length; i++) {
      this.beams[i].visible = !locOn && !isEp02Overlook && !isEp02DunesOmen;
      const mat = this.beams[i].material as THREE.MeshBasicMaterial;
      mat.opacity = (isMystic || isEmeraldWrath ? 0.42 : 0.22) + 0.08 * Math.sin(t * 1.4 + i);
      mat.color.setHex(isAlert && !isEmeraldWrath ? 0xff708c : isFrost ? 0x99d6ff : 0x7effbf);
    }

    return this.tmpV.set(...cam.look);
  }
}
