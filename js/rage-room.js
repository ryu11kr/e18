(() => {
  const RAGE_STORAGE_KEY = 'bunnopang_rage_v1';
  const MAX_DEBRIS = 420;
  const ROOM_W = 5.175;
  const ROOM_D = 5.04;
  const ROOM_H = 3.06;

  function loadRageStats() {
    try {
      const raw = localStorage.getItem(RAGE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : { totalHits: 0 };
    } catch {
      return { totalHits: 0 };
    }
  }

  function saveRageStats(stats) {
    try {
      localStorage.setItem(RAGE_STORAGE_KEY, JSON.stringify({ totalHits: stats.totalHits || 0 }));
    } catch {
      // ignore
    }
  }

  class RageRoomController {
    constructor() {
      this.THREE = null;
      this.CANNON = null;
      this.initialized = false;
      this.active = false;
      this.rafId = null;

      this.scene = null;
      this.camera = null;
      this.renderer = null;
      this.world = null;
      this.textures = null;
      this.raycaster = null;

      this.props = [];
      this.debris = [];
      this.sparks = [];
      this.weapons = {};
      this.currentWeapon = 'pipe';
      this.heldProp = null;

      this.yaw = 0;
      this.pitch = -0.06;
      this.playerPos = { x: 0, y: 1.55, z: 1.8 };
      this.moveKeys = { forward: false, backward: false, left: false, right: false };

      this.swingAnim = { active: false, t: 0, duration: 0.24, weapon: 'pipe' };
      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this.punchZoom = 0;

      this.totalHitsSession = 0;
      this.savedStats = loadRageStats();

      this.isDragging = false;
      this.dragMoved = false;
      this.lastPointer = { x: 0, y: 0 };
      this.downPointer = { x: 0, y: 0 };
      this.lastTime = 0;

      this.dom = {};
    }

    cacheDom() {
      this.dom = {
        view: document.getElementById('rage-view'),
        canvas: document.getElementById('rage-canvas'),
        loading: document.getElementById('rage-loading'),
        loadingText: document.getElementById('rage-loading-text'),
        hudPct: document.getElementById('rage-hud-pct'),
        hudBroken: document.getElementById('rage-hud-broken'),
        hudHits: document.getElementById('rage-hud-hits'),
        soundBtn: document.getElementById('rage-sound-btn'),
        resetBtn: document.getElementById('rage-reset-btn'),
        targetLabel: document.getElementById('rage-target-label'),
        weaponDock: document.getElementById('rage-weapon-dock'),
        clearBanner: document.getElementById('rage-clear-banner'),
        clearCloseBtn: document.getElementById('rage-clear-close-btn'),
        clearResetBtn: document.getElementById('rage-clear-reset-btn'),
        clearHubBtn: document.getElementById('rage-clear-hub-btn'),
      };
    }

    async enter() {
      if (!this.dom.view) this.cacheDom();
      this.active = true;
      if (window.RageAudio) {
        window.RageAudio.preload();
      }

      if (!this.initialized) {
        if (this.dom.loading) this.dom.loading.hidden = false;
        if (this.dom.loadingText) this.dom.loadingText.textContent = '3D 물리 엔진 불러오는 중...';

        try {
          const [threeMod, cannonMod] = await Promise.all([
            import('https://cdn.jsdelivr.net/npm/three@0.170.0/+esm'),
            import('https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/+esm'),
          ]);
          this.THREE = threeMod;
          this.CANNON = cannonMod;
          this.setupEngine();
          this.bindEvents();
          this.populateRoom();
          this.initialized = true;
        } catch (err) {
          console.error('3D 엔진 로드 실패:', err);
          if (this.dom.loadingText) {
            this.dom.loadingText.textContent =
              '3D 엔진을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.';
          }
          return;
        } finally {
          if (this.dom.loading && this.initialized) {
            this.dom.loading.hidden = true;
          }
        }
      } else {
        this.populateRoom();
      }

      this.handleResize();
      this.lastTime = performance.now();
      this.startLoop();
    }

    leave() {
      this.active = false;
      this.isDragging = false;
      Object.keys(this.moveKeys).forEach((k) => {
        this.moveKeys[k] = false;
      });
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    setupEngine() {
      const THREE = this.THREE;
      const CANNON = this.CANNON;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color('#1A1E26');
      this.scene.fog = new THREE.Fog('#1A1E26', 8, 18);

      const width = this.dom.canvas.clientWidth || window.innerWidth;
      const height = this.dom.canvas.clientHeight || window.innerHeight;
      this.camera = new THREE.PerspectiveCamera(68, width / Math.max(1, height), 0.1, 40);
      this.camera.rotation.order = 'YXZ';
      this.scene.add(this.camera);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.dom.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(width, height, false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      this.textures = window.RageTextures.createAll(THREE);
      this.raycaster = new THREE.Raycaster();

      // 물리 월드
      this.world = new CANNON.World();
      this.world.gravity.set(0, -14, 0);
      this.world.broadphase = new CANNON.SAPBroadphase(this.world);
      this.world.allowSleep = true;

      const defaultMat = new CANNON.Material('default');
      const contactMat = new CANNON.ContactMaterial(defaultMat, defaultMat, {
        friction: 0.45,
        restitution: 0.25,
      });
      this.world.addContactMaterial(contactMat);
      this.world.defaultContactMaterial = contactMat;

      this.buildRoomShell();
      this.buildLighting();
      this.buildFirstPersonWeapons();
    }

    buildRoomShell() {
      const THREE = this.THREE;
      const CANNON = this.CANNON;

      const floorMat = new THREE.MeshStandardMaterial({
        map: this.textures.floor,
        roughness: 0.85,
        metalness: 0.08,
      });
      const floorGeo = new THREE.PlaneGeometry(ROOM_W, ROOM_D);
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.receiveShadow = true;
      this.scene.add(floorMesh);

      const floorBody = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
      floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
      this.world.addBody(floorBody);

      const wallMat = new THREE.MeshStandardMaterial({
        map: this.textures.wall,
        roughness: 0.88,
        metalness: 0.04,
      });

      const walls = [
        { pos: [0, ROOM_H / 2, -ROOM_D / 2], rotY: 0, w: ROOM_W, h: ROOM_H },
        { pos: [0, ROOM_H / 2, ROOM_D / 2], rotY: Math.PI, w: ROOM_W, h: ROOM_H },
        { pos: [-ROOM_W / 2, ROOM_H / 2, 0], rotY: Math.PI / 2, w: ROOM_D, h: ROOM_H },
        { pos: [ROOM_W / 2, ROOM_H / 2, 0], rotY: -Math.PI / 2, w: ROOM_D, h: ROOM_H },
      ];

      walls.forEach((w) => {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), wallMat);
        mesh.position.set(...w.pos);
        mesh.rotation.y = w.rotY;
        mesh.receiveShadow = true;
        this.scene.add(mesh);

        const body = new CANNON.Body({
          mass: 0,
          shape: new CANNON.Box(new CANNON.Vec3(w.w / 2, w.h / 2, 0.2)),
        });
        body.position.set(...w.pos);
        body.quaternion.setFromEuler(0, w.rotY, 0);
        this.world.addBody(body);
      });

      // 천장
      const ceilMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(ROOM_W, ROOM_D),
        new THREE.MeshStandardMaterial({ color: '#272D38', roughness: 0.9 })
      );
      ceilMesh.position.y = ROOM_H;
      ceilMesh.rotation.x = Math.PI / 2;
      this.scene.add(ceilMesh);
    }

    buildLighting() {
      const THREE = this.THREE;
      const hemi = new THREE.HemisphereLight('#E2E8F0', '#334155', 0.85);
      this.scene.add(hemi);

      const mainSpot = new THREE.SpotLight('#FFF7ED', 52, 18, Math.PI * 0.42, 0.45, 1.4);
      mainSpot.position.set(0, ROOM_H - 0.15, 0.5);
      mainSpot.castShadow = true;
      mainSpot.shadow.mapSize.width = 1024;
      mainSpot.shadow.mapSize.height = 1024;
      mainSpot.shadow.bias = -0.0005;
      this.scene.add(mainSpot);
      this.scene.add(mainSpot.target);

      const fillLeft = new THREE.PointLight('#BAE6FD', 8, 10, 1.5);
      fillLeft.position.set(-2.4, 2.5, -1.6);
      this.scene.add(fillLeft);

      const fillRight = new THREE.PointLight('#FED7AA', 8, 10, 1.5);
      fillRight.position.set(2.4, 2.5, -1.4);
      this.scene.add(fillRight);
    }

    buildFirstPersonWeapons() {
      const THREE = this.THREE;
      const anchor = new THREE.Group();
      anchor.position.set(0.36, -0.34, -0.58);
      this.camera.add(anchor);
      this.weaponAnchor = anchor;

      // 1. 쇠파이프
      const pipeGroup = new THREE.Group();
      const pipeMat = new THREE.MeshStandardMaterial({
        map: this.textures.steel,
        metalness: 0.88,
        roughness: 0.24,
      });
      const pipeShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.72, 16), pipeMat);
      pipeShaft.rotation.x = -Math.PI * 0.16;
      pipeShaft.position.set(0, 0.16, -0.08);
      const pipeGrip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.029, 0.029, 0.2, 14),
        new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.9 })
      );
      pipeGrip.rotation.x = -Math.PI * 0.16;
      pipeGrip.position.set(0, -0.05, 0.03);
      pipeGroup.add(pipeShaft, pipeGrip);

      // 2. 야구방망이
      const batGroup = new THREE.Group();
      const batMat = new THREE.MeshStandardMaterial({
        map: this.textures.woodOak,
        roughness: 0.55,
        metalness: 0.05,
      });
      const batBody = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.017, 0.74, 16), batMat);
      batBody.rotation.x = -Math.PI * 0.16;
      batBody.position.set(0, 0.18, -0.08);
      batGroup.add(batBody);
      batGroup.visible = false;

      anchor.add(pipeGroup, batGroup);
      this.weapons = {
        pipe: pipeGroup,
        bat: batGroup,
      };
    }

    setWeapon(weaponId) {
      if (!this.weapons[weaponId]) return;
      this.currentWeapon = weaponId;
      Object.entries(this.weapons).forEach(([id, group]) => {
        group.visible = id === weaponId;
      });
      if (this.dom.weaponDock) {
        this.dom.weaponDock.querySelectorAll('.rage-weapon-btn').forEach((btn) => {
          btn.classList.toggle('is-active', btn.getAttribute('data-weapon') === weaponId);
        });
      }
    }

    clearRoomProps() {
      this.heldProp = null;
      this.props.forEach((p) => {
        this.scene.remove(p.mesh);
        this.world.removeBody(p.body);
      });
      this.debris.forEach((d) => {
        this.scene.remove(d.mesh);
        this.world.removeBody(d.body);
      });
      this.sparks.forEach((s) => this.scene.remove(s.mesh));
      this.props = [];
      this.debris = [];
      this.sparks = [];
    }

    populateRoom() {
      this.clearRoomProps();
      if (this.dom.clearBanner) this.dom.clearBanner.hidden = true;

      this.totalHitsSession = 0;
      this.swingAnim.active = false;
      this.punchZoom = 0;
      this.shakeTime = 0;
      this.playerPos = { x: 0, y: 1.55, z: 1.8 };
      this.yaw = 0;
      this.pitch = -0.06;

      // 컴팩트한 방 안에 20종 실사풍 가구·가전·소품 배치
      this.addPropTvCabinet();
      this.addPropOledTv();
      this.addPropFridge();
      this.addPropWasher();
      this.addPropMicrowave();
      this.addPropBookshelf();
      this.addPropWardrobe();
      this.addPropGlassCabinet();
      this.addPropGlassTable();
      this.addPropWineBottles();
      this.addPropDesk();
      this.addPropDualMonitorPc();
      this.addPropSwivelChair();
      this.addPropCeramicPot();
      this.addPropAirPurifier();
      this.addPropSpeakerPair();
      this.addPropGlassVase();
      this.addPropLaptop();
      this.addPropRobotVacuum();
      this.addPropFullMirror();

      this.updateHud();
    }

    createProp({
      name,
      materialType,
      soundType,
      size,
      pos,
      mass,
      maxHp = 3,
      throwable = false,
      buildMesh,
    }) {
      const THREE = this.THREE;
      const CANNON = this.CANNON;

      const group = new THREE.Group();
      const parts = buildMesh(group) || {};
      group.position.set(pos[0], pos[1], pos[2]);
      group.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      // 균열 오버레이 (1타격 시 표시)
      const crackMat = new THREE.MeshBasicMaterial({
        map: this.textures.crack,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const crackPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(size[0], 0.85), Math.min(size[1], 0.85)),
        crackMat
      );
      crackPlane.position.set(0, 0, size[2] / 2 + 0.012);
      crackPlane.visible = false;
      group.add(crackPlane);

      this.scene.add(group);

      const body = new CANNON.Body({
        mass,
        shape: new CANNON.Box(new CANNON.Vec3(size[0] / 2, size[1] / 2, size[2] / 2)),
        linearDamping: 0.18,
        angularDamping: 0.25,
      });
      body.position.set(pos[0], pos[1], pos[2]);
      this.world.addBody(body);

      const prop = {
        name,
        materialType,
        soundType: soundType || materialType,
        size,
        mass,
        hp: maxHp,
        maxHp,
        broken: false,
        throwable,
        mesh: group,
        body,
        crackPlane,
        screenMesh: parts.screenMesh || null,
        hingeDoors: parts.hingeDoors || [],
        detachables: parts.detachables || [],
        lastCollisionAt: 0,
      };

      group.userData.prop = prop;
      group.traverse((obj) => {
        obj.userData.prop = prop;
      });

      // 집어던진 물건이 다른 가구·벽·바닥과 부딪힐 때 실제 파손
      body.addEventListener('collide', (e) => {
        if (prop.broken) return;
        const speed = Math.abs(e.contact.getImpactVelocityAlongNormal());
        const now = performance.now();
        if (speed > 3.2 && now - prop.lastCollisionAt > 180) {
          prop.lastCollisionAt = now;
          const otherBody = e.body;
          const otherProp = this.props.find((p) => p.body === otherBody && !p.broken);

          if (prop.wasThrown && now - (prop.thrownAt || 0) > 35) {
            prop.wasThrown = false;
            const dmg = speed > 9 ? 2 : 1.5;
            if (otherProp) {
              this.damageProp(otherProp, dmg, null, 'throw');
            }
            this.damageProp(prop, dmg, null, 'throw');
          } else if (otherProp && speed > 6.0) {
            this.damageProp(otherProp, 1, null, 'throw');
          }
        }
      });

      this.props.push(prop);
      return prop;
    }

    // 1. 원목 거실장
    addPropTvCabinet() {
      const THREE = this.THREE;
      this.createProp({
        name: '원목 거실장',
        materialType: 'wood',
        soundType: 'dull',
        size: [1.5, 0.56, 0.5],
        pos: [0, 0.28, -2.18],
        mass: 38,
        buildMesh: (g) => {
          const wood = new THREE.MeshStandardMaterial({ map: this.textures.woodOak, roughness: 0.65 });
          const dark = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.7 });
          const main = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.46, 0.55), wood);
          main.position.y = 0.04;
          const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.48), dark);
          legL.position.set(-0.92, -0.23, 0);
          const legR = legL.clone();
          legR.position.x = 0.92;
          g.add(main, legL, legR);
        },
      });
    }

    // 2. 65인치 OLED TV
    addPropOledTv() {
      const THREE = this.THREE;
      this.createProp({
        name: '65인치 OLED TV',
        materialType: 'metal',
        soundType: 'dull',
        size: [1.65, 0.96, 0.14],
        pos: [0, 1.06, -2.18],
        mass: 16,
        buildMesh: (g) => {
          const frameMat = new THREE.MeshStandardMaterial({ color: '#0F172A', metalness: 0.65, roughness: 0.3 });
          const screenMat = new THREE.MeshStandardMaterial({
            map: this.textures.screenOn,
            emissive: '#1E3A8A',
            emissiveMap: this.textures.screenOn,
            emissiveIntensity: 0.85,
            roughness: 0.15,
            metalness: 0.2,
          });
          const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.92, 0.06), frameMat);
          body.position.y = 0.04;
          const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.86), screenMat);
          screen.position.set(0, 0.04, 0.032);
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.24), frameMat);
          stand.position.set(0, -0.45, 0);
          g.add(body, screen, stand);
          return { screenMesh: screen };
        },
      });
    }

    // 3. 양문형 스텐 냉장고
    addPropFridge() {
      const THREE = this.THREE;
      this.createProp({
        name: '양문형 스텐 냉장고',
        materialType: 'metal',
        size: [1.0, 1.88, 0.72],
        pos: [-1.98, 0.94, -2.05],
        mass: 65,
        buildMesh: (g) => {
          const steel = new THREE.MeshStandardMaterial({
            map: this.textures.steel,
            metalness: 0.82,
            roughness: 0.28,
          });
          const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.03, 1.92, 0.68), steel);
          cabinet.position.z = -0.05;

          const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.88, 0.08), steel);
          doorL.position.set(-0.26, 0, 0.34);
          const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.88, 0.08), steel);
          doorR.position.set(0.26, 0, 0.34);

          const handleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.9, roughness: 0.2 });
          const hL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.52, 0.04), handleMat);
          hL.position.set(0.18, 0.1, 0.05);
          doorL.add(hL);
          const hR = hL.clone();
          hR.position.x = -0.18;
          doorR.add(hR);

          g.add(cabinet, doorL, doorR);
          return { hingeDoors: [doorL, doorR] };
        },
      });
    }

    // 4. 드럼 세탁기
    addPropWasher() {
      const THREE = this.THREE;
      this.createProp({
        name: '드럼 세탁기',
        materialType: 'metal',
        soundType: 'dull',
        size: [0.66, 0.86, 0.62],
        pos: [-1.15, 0.43, -2.12],
        mass: 42,
        buildMesh: (g) => {
          const white = new THREE.MeshPhysicalMaterial({
            color: '#F1F5F9',
            roughness: 0.25,
            clearcoat: 0.8,
          });
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 0.64), white);
          const drum = new THREE.Mesh(
            new THREE.CylinderGeometry(0.21, 0.21, 0.06, 24),
            new THREE.MeshPhysicalMaterial({
              color: '#0F172A',
              roughness: 0.1,
              metalness: 0.2,
              transparent: true,
              opacity: 0.78,
            })
          );
          drum.rotation.x = Math.PI / 2;
          drum.position.set(0, -0.05, 0.31);
          const panel = new THREE.Mesh(
            new THREE.BoxGeometry(0.62, 0.14, 0.04),
            new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4 })
          );
          panel.position.set(0, 0.33, 0.31);
          g.add(box, drum, panel);
        },
      });
    }

    // 5. 전자레인지
    addPropMicrowave() {
      const THREE = this.THREE;
      this.createProp({
        name: '전자레인지',
        materialType: 'metal',
        soundType: 'dull',
        size: [0.54, 0.32, 0.4],
        pos: [-1.15, 1.04, -2.12],
        mass: 9,
        throwable: true,
        buildMesh: (g) => {
          const body = new THREE.Mesh(
            new THREE.BoxGeometry(0.54, 0.32, 0.4),
            new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.32 })
          );
          const glass = new THREE.Mesh(
            new THREE.PlaneGeometry(0.34, 0.22),
            new THREE.MeshPhysicalMaterial({ color: '#020617', roughness: 0.08, clearcoat: 1.0 })
          );
          glass.position.set(-0.06, 0, 0.202);
          g.add(body, glass);
        },
      });
    }

    // 6. 원목 책장 + 책
    addPropBookshelf() {
      const THREE = this.THREE;
      this.createProp({
        name: '원목 책장 + 책',
        materialType: 'wood',
        soundType: 'dull',
        size: [0.95, 1.82, 0.38],
        pos: [-2.08, 0.91, -0.45],
        mass: 36,
        buildMesh: (g) => {
          const wood = new THREE.MeshStandardMaterial({ map: this.textures.woodOak, roughness: 0.7 });
          const back = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.85, 0.04), wood);
          back.position.z = -0.18;
          g.add(back);

          [-0.48, 0.48].forEach((x) => {
            const side = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.85, 0.4), wood);
            side.position.x = x;
            g.add(side);
          });

          const colors = ['#DC2626', '#2563EB', '#D97706', '#059669', '#7C3AED'];
          const detachables = [];
          [-0.7, -0.22, 0.26, 0.74].forEach((y, row) => {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.04, 0.38), wood);
            shelf.position.y = y;
            g.add(shelf);
            if (row < 3) {
              for (let b = 0; b < 5; b += 1) {
                const book = new THREE.Mesh(
                  new THREE.BoxGeometry(0.08, 0.26, 0.22),
                  new THREE.MeshStandardMaterial({ color: colors[(b + row) % colors.length], roughness: 0.8 })
                );
                book.position.set(-0.32 + b * 0.14, y + 0.15, 0.02);
                g.add(book);
                detachables.push(book);
              }
            }
          });
          return { detachables };
        },
      });
    }

    // 7. 대형 원목 장롱
    addPropWardrobe() {
      const THREE = this.THREE;
      this.createProp({
        name: '대형 원목 장롱',
        materialType: 'wood',
        soundType: 'dull',
        size: [0.95, 2.05, 0.58],
        pos: [2.02, 1.025, -2.12],
        mass: 62,
        buildMesh: (g) => {
          const walnut = new THREE.MeshStandardMaterial({ map: this.textures.woodWalnut, roughness: 0.62 });
          const body = new THREE.Mesh(new THREE.BoxGeometry(1.33, 2.1, 0.56), walnut);
          body.position.z = -0.04;
          const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.04, 0.05), walnut);
          doorL.position.set(-0.33, 0, 0.29);
          const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.04, 0.05), walnut);
          doorR.position.set(0.33, 0, 0.29);
          g.add(body, doorL, doorR);
          return { hingeDoors: [doorL, doorR] };
        },
      });
    }

    // 8. 유리 장식장
    addPropGlassCabinet() {
      const THREE = this.THREE;
      this.createProp({
        name: '유리 장식장',
        materialType: 'glass',
        size: [0.85, 1.72, 0.44],
        pos: [1.15, 0.86, -2.18],
        mass: 32,
        buildMesh: (g) => {
          const frame = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.7, roughness: 0.3 });
          const glassMat = new THREE.MeshPhysicalMaterial({
            color: '#E0F2FE',
            roughness: 0.06,
            metalness: 0.05,
            transparent: true,
            opacity: 0.38,
            clearcoat: 1.0,
          });
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.45), frame);
          base.position.y = -0.79;
          const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.45), frame);
          top.position.y = 0.83;
          const glassBox = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.54, 0.41), glassMat);
          const trophy = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.12, 0.28, 16),
            new THREE.MeshStandardMaterial({ color: '#FBBF24', metalness: 0.9, roughness: 0.2 })
          );
          trophy.position.y = 0.1;
          g.add(base, top, glassBox, trophy);
        },
      });
    }

    // 9. 강화유리 테이블
    addPropGlassTable() {
      const THREE = this.THREE;
      this.createProp({
        name: '강화유리 테이블',
        materialType: 'glass',
        size: [1.35, 0.48, 0.8],
        pos: [-0.1, 0.24, -0.60],
        mass: 22,
        buildMesh: (g) => {
          const glass = new THREE.MeshPhysicalMaterial({
            color: '#BAE6FD',
            roughness: 0.05,
            transparent: true,
            opacity: 0.48,
            clearcoat: 1.0,
          });
          const chrome = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.9, roughness: 0.18 });
          const top = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 0.85), glass);
          top.position.y = 0.22;
          g.add(top);
          [
            [-0.64, -0.35],
            [0.64, -0.35],
            [-0.64, 0.35],
            [0.64, 0.35],
          ].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 12), chrome);
            leg.position.set(lx, -0.02, lz);
            g.add(leg);
          });
        },
      });
    }

    // 10. 유리병·와인병 세트
    addPropWineBottles() {
      const THREE = this.THREE;
      this.createProp({
        name: '유리병·와인병 세트',
        materialType: 'glass',
        size: [0.46, 0.34, 0.32],
        pos: [0.15, 0.66, -0.60],
        mass: 4.5,
        throwable: true,
        buildMesh: (g) => {
          const colors = ['#15803D', '#B45309', '#0369A1'];
          [-0.14, 0, 0.14].forEach((bx, idx) => {
            const mat = new THREE.MeshPhysicalMaterial({
              color: colors[idx],
              roughness: 0.08,
              transparent: true,
              opacity: 0.82,
              clearcoat: 1.0,
            });
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.22, 14), mat);
            body.position.set(bx, -0.05, (idx - 1) * 0.04);
            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.1, 12), mat);
            neck.position.set(bx, 0.1, (idx - 1) * 0.04);
            g.add(body, neck);
          });
        },
      });
    }

    // 11. 컴퓨터 책상
    addPropDesk() {
      const THREE = this.THREE;
      this.createProp({
        name: '컴퓨터 책상',
        materialType: 'wood',
        soundType: 'dull',
        size: [1.45, 0.76, 0.7],
        pos: [1.82, 0.38, 0.25],
        mass: 28,
        buildMesh: (g) => {
          const wood = new THREE.MeshStandardMaterial({ map: this.textures.woodWalnut, roughness: 0.6 });
          const metal = new THREE.MeshStandardMaterial({ color: '#0F172A', metalness: 0.7, roughness: 0.35 });
          const top = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.05, 0.75), wood);
          top.position.y = 0.355;
          g.add(top);
          [
            [-0.7, -0.32],
            [0.7, -0.32],
            [-0.7, 0.32],
            [0.7, 0.32],
          ].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.71, 0.05), metal);
            leg.position.set(lx, -0.025, lz);
            g.add(leg);
          });
        },
      });
    }

    // 12. 듀얼 모니터 PC
    addPropDualMonitorPc() {
      const THREE = this.THREE;
      this.createProp({
        name: '듀얼 모니터 PC',
        materialType: 'metal',
        soundType: 'dull',
        size: [1.25, 0.48, 0.32],
        pos: [1.82, 1.0, 0.25],
        mass: 11,
        throwable: true,
        buildMesh: (g) => {
          const frame = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.35 });
          const screenMat = new THREE.MeshStandardMaterial({
            map: this.textures.screenOn,
            emissive: '#1D4ED8',
            emissiveMap: this.textures.screenOn,
            emissiveIntensity: 0.75,
            roughness: 0.18,
          });
          const monL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.04), frame);
          monL.position.set(-0.3, 0.05, 0);
          monL.rotation.y = 0.18;
          const scrL = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.3), screenMat);
          scrL.position.set(-0.3, 0.05, 0.022);
          scrL.rotation.y = 0.18;

          const monR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.04), frame);
          monR.position.set(0.3, 0.05, 0);
          monR.rotation.y = -0.18;
          const scrR = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.3), screenMat);
          scrR.position.set(0.3, 0.05, 0.022);
          scrR.rotation.y = -0.18;

          const tower = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.42, 0.32),
            new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.6, roughness: 0.3 })
          );
          tower.position.set(0.52, -0.02, -0.05);
          g.add(monL, scrL, monR, scrR, tower);
          return { screenMesh: scrL };
        },
      });
    }

    // 13. 회전의자
    addPropSwivelChair() {
      const THREE = this.THREE;
      this.createProp({
        name: '회전의자',
        materialType: 'metal',
        soundType: 'dull',
        size: [0.62, 1.05, 0.62],
        pos: [1.15, 0.525, 0.35],
        mass: 12,
        throwable: true,
        buildMesh: (g) => {
          const fabric = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 });
          const chrome = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.85, roughness: 0.25 });
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.5), fabric);
          seat.position.y = -0.05;
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.08), fabric);
          back.position.set(0, 0.25, -0.22);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 12), chrome);
          pole.position.y = -0.3;
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 5), chrome);
          base.position.y = -0.5;
          g.add(seat, back, pole, base);
        },
      });
    }

    // 14. 스탠드 조명
    addPropFloorLamp() {
      const THREE = this.THREE;
      this.createProp({
        name: '스탠드 조명',
        materialType: 'glass',
        size: [0.42, 1.65, 0.42],
        pos: [-1.75, 0.825, -0.3],
        mass: 7,
        throwable: true,
        buildMesh: (g) => {
          const brass = new THREE.MeshStandardMaterial({ color: '#D97706', metalness: 0.85, roughness: 0.25 });
          const shade = new THREE.MeshStandardMaterial({
            color: '#FEF3C7',
            emissive: '#FDE68A',
            emissiveIntensity: 0.65,
            roughness: 0.5,
          });
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 16), brass);
          base.position.y = -0.8;
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.35, 12), brass);
          pole.position.y = -0.12;
          const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 16), shade);
          hood.position.y = 0.62;
          g.add(base, pole, hood);
        },
      });
    }

    // 15. 도자기 화분
    addPropCeramicPot() {
      const THREE = this.THREE;
      this.createProp({
        name: '도자기 화분',
        materialType: 'ceramic',
        size: [0.46, 0.82, 0.46],
        pos: [-2.10, 0.41, 1.05],
        mass: 10,
        throwable: true,
        buildMesh: (g) => {
          const pot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 0.14, 0.38, 18),
            new THREE.MeshPhysicalMaterial({ color: '#C2410C', roughness: 0.25, clearcoat: 0.85 })
          );
          pot.position.y = -0.22;
          const leafMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.6 });
          for (let i = 0; i < 6; i += 1) {
            const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 6), leafMat);
            const ang = (i / 6) * Math.PI * 2;
            leaf.position.set(Math.cos(ang) * 0.08, 0.14, Math.sin(ang) * 0.08);
            leaf.rotation.z = Math.cos(ang) * 0.35;
            leaf.rotation.x = Math.sin(ang) * 0.35;
            g.add(leaf);
          }
          g.add(pot);
        },
      });
    }

    // 16. 공기청정기
    addPropAirPurifier() {
      const THREE = this.THREE;
      this.createProp({
        name: '공기청정기',
        materialType: 'metal',
        soundType: 'dull',
        size: [0.42, 0.78, 0.42],
        pos: [1.22, 0.39, 1.32],
        mass: 9.5,
        throwable: true,
        buildMesh: (g) => {
          const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 0.21, 0.76, 20),
            new THREE.MeshPhysicalMaterial({ color: '#E2E8F0', roughness: 0.3, clearcoat: 0.6 })
          );
          const vent = new THREE.Mesh(
            new THREE.CylinderGeometry(0.19, 0.19, 0.04, 20),
            new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.5 })
          );
          vent.position.y = 0.38;
          g.add(body, vent);
        },
      });
    }

    // 17. 에스프레소 커피머신
    addPropCoffeeMaker() {
      const THREE = this.THREE;
      this.createProp({
        name: '커피머신',
        materialType: 'metal',
        size: [0.34, 0.42, 0.34],
        pos: [-0.45, 0.69, -0.65],
        mass: 6,
        throwable: true,
        buildMesh: (g) => {
          const steel = new THREE.MeshStandardMaterial({ map: this.textures.steel, metalness: 0.85, roughness: 0.25 });
          const dark = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 });
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.32), steel);
          const spout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.12), dark);
          spout.position.set(0, 0.05, 0.18);
          g.add(body, spout);
        },
      });
    }

    // 18. 대형 톨보이 스피커
    addPropSpeakerPair() {
      const THREE = this.THREE;
      this.createProp({
        name: '대형 톨보이 스피커',
        materialType: 'wood',
        soundType: 'dull',
        size: [0.34, 1.15, 0.34],
        pos: [-0.95, 0.575, -1.52],
        mass: 15,
        throwable: true,
        buildMesh: (g) => {
          const walnut = new THREE.MeshStandardMaterial({ map: this.textures.woodWalnut, roughness: 0.55 });
          const coneMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.7 });
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.15, 0.34), walnut);
          [0.32, 0.02, -0.28].forEach((y) => {
            const driver = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 18), coneMat);
            driver.rotation.x = Math.PI / 2;
            driver.position.set(0, y, 0.17);
            g.add(driver);
          });
          g.add(box);
        },
      });
    }

    // 19. 스탠드 선풍기
    addPropStandingFan() {
      const THREE = this.THREE;
      this.createProp({
        name: '스탠드 선풍기',
        materialType: 'metal',
        size: [0.44, 1.25, 0.44],
        pos: [2.0, 0.625, 1.55],
        mass: 6.5,
        throwable: true,
        buildMesh: (g) => {
          const chrome = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.75, roughness: 0.3 });
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 18), chrome);
          base.position.y = -0.6;
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.9, 12), chrome);
          pole.position.y = -0.15;
          const cage = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.22, 0.12, 20),
            new THREE.MeshStandardMaterial({ color: '#94A3B8', wireframe: true })
          );
          cage.rotation.x = Math.PI / 2;
          cage.position.y = 0.36;
          g.add(base, pole, cage);
        },
      });
    }

    // 20. 크리스탈 유리 화병
    addPropGlassVase() {
      const THREE = this.THREE;
      this.createProp({
        name: '크리스탈 화병',
        materialType: 'glass',
        size: [0.28, 0.42, 0.28],
        pos: [-0.58, 0.77, -2.18],
        mass: 3.5,
        throwable: true,
        buildMesh: (g) => {
          const glass = new THREE.MeshPhysicalMaterial({
            color: '#67E8F9',
            roughness: 0.06,
            transparent: true,
            opacity: 0.78,
            clearcoat: 1.0,
          });
          const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.38, 16), glass);
          g.add(vase);
        },
      });
    }

    // 21. 철제 미니 금고
    addPropMiniSafe() {
      const THREE = this.THREE;
      this.createProp({
        name: '철제 미니 금고',
        materialType: 'metal',
        size: [0.44, 0.38, 0.38],
        pos: [-1.45, 0.19, 1.35],
        mass: 16,
        throwable: true,
        buildMesh: (g) => {
          const steel = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.85, roughness: 0.35 });
          const dial = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16),
            new THREE.MeshStandardMaterial({ color: '#FACC15', metalness: 0.9, roughness: 0.2 })
          );
          dial.rotation.x = Math.PI / 2;
          dial.position.set(0.08, 0, 0.19);
          g.add(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.38), steel), dial);
        },
      });
    }

    // 22. 대형 유리 액자
    addPropFramedArt() {
      const THREE = this.THREE;
      this.createProp({
        name: '대형 유리 액자',
        materialType: 'glass',
        size: [0.95, 0.72, 0.08],
        pos: [-2.35, 1.98, -0.45],
        mass: 5,
        throwable: true,
        buildMesh: (g) => {
          const frame = new THREE.MeshStandardMaterial({ map: this.textures.woodWalnut, roughness: 0.5 });
          const art = new THREE.MeshStandardMaterial({ map: this.textures.screenOn, roughness: 0.2 });
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.06), frame);
          const face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.61), art);
          face.position.z = 0.032;
          g.add(box, face);
        },
      });
    }

    // 23. 노트북
    addPropLaptop() {
      const THREE = this.THREE;
      this.createProp({
        name: '노트북',
        materialType: 'metal',
        soundType: 'dull',
        size: [0.38, 0.26, 0.28],
        pos: [-0.42, 0.61, -0.42],
        mass: 2.5,
        buildMesh: (g) => {
          const alu = new THREE.MeshStandardMaterial({ map: this.textures.steel, metalness: 0.8, roughness: 0.25 });
          const scr = new THREE.MeshStandardMaterial({
            map: this.textures.screenOn,
            emissive: '#1D4ED8',
            emissiveMap: this.textures.screenOn,
            emissiveIntensity: 0.7,
          });
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.25), alu);
          base.position.y = -0.11;
          const lid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.02), alu);
          lid.position.set(0, 0.01, -0.12);
          lid.rotation.x = -0.15;
          const display = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.21), scr);
          display.position.set(0, 0.01, -0.108);
          display.rotation.x = -0.15;
          g.add(base, lid, display);
          return { screenMesh: display };
        },
      });
    }

    // 24. 벽걸이 시계
    addPropWallClock() {
      const THREE = this.THREE;
      this.createProp({
        name: '벽걸이 유리 시계',
        materialType: 'glass',
        size: [0.5, 0.5, 0.08],
        pos: [-1.4, 2.2, -2.68],
        mass: 3,
        buildMesh: (g) => {
          const rim = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.25, 0.06, 24),
            new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.7, roughness: 0.3 })
          );
          rim.rotation.x = Math.PI / 2;
          const face = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.22, 0.07, 24),
            new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.3 })
          );
          face.rotation.x = Math.PI / 2;
          g.add(rim, face);
        },
      });
    }

    // 25. 로봇 청소기
    addPropRobotVacuum() {
      const THREE = this.THREE;
      this.createProp({
        name: '로봇 청소기',
        materialType: 'metal',
        soundType: 'dull',
        size: [0.38, 0.12, 0.38],
        pos: [0.42, 0.06, 0.85],
        mass: 4,
        buildMesh: (g) => {
          const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.19, 0.19, 0.09, 24),
            new THREE.MeshPhysicalMaterial({ color: '#0F172A', roughness: 0.2, clearcoat: 0.9 })
          );
          const sensor = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16),
            new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0284C7', emissiveIntensity: 0.5 })
          );
          sensor.position.y = 0.055;
          g.add(body, sensor);
        },
      });
    }

    // 26. 전신 거울
    addPropFullMirror() {
      const THREE = this.THREE;
      this.createProp({
        name: '전신 거울',
        materialType: 'glass',
        size: [0.56, 1.68, 0.14],
        pos: [2.25, 0.84, -0.95],
        mass: 14,
        buildMesh: (g) => {
          const frame = new THREE.Mesh(
            new THREE.BoxGeometry(0.56, 1.68, 0.06),
            new THREE.MeshStandardMaterial({ map: this.textures.woodOak, roughness: 0.5 })
          );
          const mirror = new THREE.Mesh(
            new THREE.PlaneGeometry(0.48, 1.58),
            new THREE.MeshPhysicalMaterial({
              color: '#E0F2FE',
              metalness: 0.92,
              roughness: 0.05,
              clearcoat: 1.0,
            })
          );
          mirror.position.z = 0.032;
          g.rotation.y = -Math.PI * 0.45;
          g.add(frame, mirror);
        },
      });
    }

    // 27. 스텐 토스터기
    addPropToaster() {
      const THREE = this.THREE;
      this.createProp({
        name: '스텐 토스터기',
        materialType: 'metal',
        size: [0.3, 0.22, 0.22],
        pos: [-2.2, 2.0, -2.12],
        mass: 3,
        buildMesh: (g) => {
          const steel = new THREE.MeshStandardMaterial({ map: this.textures.steel, metalness: 0.9, roughness: 0.2 });
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.2), steel);
          g.add(body);
        },
      });
    }

    // 28. 아령 세트 랙
    addPropDumbbellRack() {
      const THREE = this.THREE;
      this.createProp({
        name: '아령 세트',
        materialType: 'metal',
        size: [0.68, 0.48, 0.34],
        pos: [-0.75, 0.24, 1.45],
        mass: 22,
        buildMesh: (g) => {
          const iron = new THREE.MeshStandardMaterial({ color: '#1F2937', metalness: 0.85, roughness: 0.35 });
          const rack = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.3), iron);
          const db1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 12), iron);
          db1.rotation.z = Math.PI / 2;
          db1.position.set(-0.14, 0.25, 0);
          const db2 = db1.clone();
          db2.position.x = 0.14;
          g.add(rack, db1, db2);
        },
      });
    }

    // 29. 도자기 찻잔 세트
    addPropTeaSet() {
      const THREE = this.THREE;
      this.createProp({
        name: '도자기 찻잔 세트',
        materialType: 'ceramic',
        size: [0.36, 0.22, 0.26],
        pos: [0.85, 0.67, -2.3],
        mass: 2.5,
        buildMesh: (g) => {
          const porcelain = new THREE.MeshPhysicalMaterial({ color: '#F8FAFC', roughness: 0.15, clearcoat: 1.0 });
          const pot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), porcelain);
          pot.position.set(-0.07, -0.02, 0);
          const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.07, 14), porcelain);
          cup1.position.set(0.07, -0.05, 0.04);
          const cup2 = cup1.clone();
          cup2.position.set(0.09, -0.05, -0.05);
          g.add(pot, cup1, cup2);
        },
      });
    }

    // 30. 미니 와인 셀러
    addPropWineCooler() {
      const THREE = this.THREE;
      this.createProp({
        name: '미니 와인 셀러',
        materialType: 'glass',
        size: [0.52, 0.82, 0.54],
        pos: [2.2, 0.41, 1.15],
        mass: 24,
        buildMesh: (g) => {
          const body = new THREE.Mesh(
            new THREE.BoxGeometry(0.52, 0.82, 0.52),
            new THREE.MeshStandardMaterial({ color: '#0F172A', metalness: 0.5, roughness: 0.35 })
          );
          const door = new THREE.Mesh(
            new THREE.BoxGeometry(0.48, 0.76, 0.03),
            new THREE.MeshPhysicalMaterial({
              color: '#38BDF8',
              roughness: 0.08,
              transparent: true,
              opacity: 0.42,
              clearcoat: 1.0,
            })
          );
          door.position.z = 0.265;
          g.add(body, door);
        },
      });
    }

    getAimedProp() {
      if (!this.raycaster || !this.camera) return null;
      this.raycaster.setFromCamera(new this.THREE.Vector2(0, 0), this.camera);
      const hits = this.raycaster.intersectObjects(
        this.props.filter((p) => !p.broken).map((p) => p.mesh),
        true
      );
      if (hits.length === 0 || hits[0].distance > 4.2) return null;
      return { prop: hits[0].object.userData.prop, hit: hits[0] };
    }

    performAction() {
      window.RageAudio.unlock();
      const aimed = this.getAimedProp();
      this.triggerSwing(this.currentWeapon);

      if (!aimed) {
        window.RageAudio.playSwing();
        return;
      }

      const { prop, hit } = aimed;
      const dmg = this.currentWeapon === 'pipe' ? 1.2 : 1;
      this.damageProp(prop, dmg, hit.point, this.currentWeapon);
    }

    damageProp(prop, amount, impactPoint, weapon) {
      if (!prop || prop.broken) return;

      prop.hp = Math.max(0, prop.hp - amount);
      this.totalHitsSession += 1;
      this.savedStats.totalHits += 1;
      saveRageStats(this.savedStats);
      window.dispatchEvent(new CustomEvent('bunnopang-stats-updated'));

      // 물리 임펄스
      const dir = new this.THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const force = weapon === 'kick' ? 42 : weapon === 'pipe' ? 24 : 20;
      prop.body.wakeUp();
      prop.body.applyImpulse(
        new this.CANNON.Vec3(dir.x * force, 3.5, dir.z * force),
        new this.CANNON.Vec3(0, 0.1, 0)
      );

      // 화면 펀치 줌 + 셰이크
      this.punchZoom = weapon === 'kick' ? 3.5 : 2.2;
      this.shakeTime = 0.18;
      this.shakeIntensity = weapon === 'kick' ? 0.045 : 0.028;

      const isBreak = prop.hp <= 0;
      window.RageAudio.playImpact(prop.soundType || prop.materialType, isBreak, weapon);

      const sparkOrigin = impactPoint || prop.mesh.position;
      this.spawnSparks(sparkOrigin, prop.materialType === 'glass' ? '#E0F2FE' : '#FACC15', isBreak ? 16 : 8);

      if (isBreak) {
        this.shatterProp(prop);
      } else if (prop.hp <= 1.2) {
        // 2타격: 파손 심각
        prop.crackPlane.visible = true;
        if (prop.screenMesh) {
          prop.screenMesh.material.map = this.textures.screenBroken;
          prop.screenMesh.material.emissiveIntensity = 0.25;
          prop.screenMesh.material.needsUpdate = true;
          window.RageAudio.playElectricSpark();
          this.spawnSparks(prop.mesh.position, '#38BDF8', 14);
        }
        prop.hingeDoors.forEach((door, i) => {
          door.rotation.y = (i % 2 === 0 ? -1 : 1) * 0.55;
          door.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.12;
        });
        prop.detachables.splice(0, 3).forEach((part) => {
          part.visible = false;
        });
      } else {
        // 1타격: 균열 + 살짝 찌그러짐
        prop.crackPlane.visible = true;
        prop.mesh.scale.set(1.02, 0.96, 1.02);
      }

      this.updateHud();
    }

    shatterProp(prop) {
      prop.broken = true;
      if (this.heldProp === prop) {
        this.heldProp = null;
      }
      this.scene.remove(prop.mesh);
      this.world.removeBody(prop.body);

      const THREE = this.THREE;
      const CANNON = this.CANNON;
      const count = Math.min(28, Math.max(16, Math.round(prop.size[0] * 14 + 10)));
      const origin = prop.body.position;

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#BAE6FD',
        roughness: 0.05,
        transparent: true,
        opacity: 0.72,
        clearcoat: 1.0,
      });
      const woodMat = new THREE.MeshStandardMaterial({
        map: this.textures.woodOak,
        roughness: 0.78,
      });
      const metalMat = new THREE.MeshStandardMaterial({
        map: this.textures.steel,
        roughness: 0.28,
        metalness: 0.85,
      });
      const darkChassisMat = new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.65,
        metalness: 0.3,
      });
      const ceramicMat = new THREE.MeshPhysicalMaterial({
        color: '#EA580C',
        roughness: 0.22,
        clearcoat: 0.85,
      });

      const pickMaterial = (idx) => {
        if (prop.materialType === 'glass') {
          return idx % 4 === 0 ? darkChassisMat : glassMat;
        }
        if (prop.materialType === 'metal') {
          return idx % 3 === 0 ? darkChassisMat : metalMat;
        }
        if (prop.materialType === 'ceramic') {
          return ceramicMat;
        }
        return woodMat;
      };

      for (let i = 0; i < count; i += 1) {
        const mat = pickMaterial(i);
        let geo;
        let sx = 0.08 + Math.random() * 0.14;
        let sy = 0.03 + Math.random() * 0.07;
        let sz = 0.08 + Math.random() * 0.16;

        if (prop.materialType === 'glass' || prop.materialType === 'ceramic') {
          // 뾰족한 삼각/다각 파편
          geo = new THREE.TetrahedronGeometry(0.06 + Math.random() * 0.07, 0);
          geo.scale(0.8 + Math.random() * 1.4, 0.22 + Math.random() * 0.25, 0.8 + Math.random() * 1.4);
          sx = 0.12;
          sy = 0.04;
          sz = 0.12;
        } else if (prop.materialType === 'wood') {
          // 길쭉하게 쪼개진 나무 판자 파편
          sx = 0.05 + Math.random() * 0.08;
          sy = 0.025 + Math.random() * 0.035;
          sz = 0.16 + Math.random() * 0.24;
          geo = new THREE.BoxGeometry(sx, sy, sz);
        } else {
          // 찌그러진 금속/가전 조각
          geo =
            i % 2 === 0
              ? new THREE.CylinderGeometry(0.05 + Math.random() * 0.07, 0.08 + Math.random() * 0.06, 0.03, 5)
              : new THREE.BoxGeometry(sx, sy, sz);
        }

        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const px = origin.x + (Math.random() - 0.5) * prop.size[0] * 0.75;
        const py = Math.max(0.15, origin.y + (Math.random() - 0.3) * prop.size[1] * 0.55);
        const pz = origin.z + (Math.random() - 0.5) * prop.size[2] * 0.75;
        mesh.position.set(px, py, pz);
        this.scene.add(mesh);

        const body = new CANNON.Body({
          mass: 0.45,
          shape: new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2)),
          linearDamping: 0.25,
          angularDamping: 0.3,
        });
        body.position.set(px, py, pz);
        body.velocity.set(
          (Math.random() - 0.5) * 9,
          2.6 + Math.random() * 5.2,
          (Math.random() - 0.5) * 9
        );
        body.angularVelocity.set(Math.random() * 12, Math.random() * 12, Math.random() * 12);
        this.world.addBody(body);

        this.debris.push({ mesh, body });
      }

      // 바닥 잔해 최대 MAX_DEBRIS(400개) 유지
      while (this.debris.length > MAX_DEBRIS) {
        const oldest = this.debris.shift();
        if (oldest) {
          this.scene.remove(oldest.mesh);
          this.world.removeBody(oldest.body);
        }
      }
    }

    spawnSparks(origin, color, count = 10) {
      const THREE = this.THREE;
      const mat = new THREE.MeshBasicMaterial({ color });
      const geo = new THREE.BoxGeometry(0.03, 0.03, 0.03);
      for (let i = 0; i < count; i += 1) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(origin.x, origin.y, origin.z);
        this.scene.add(mesh);
        this.sparks.push({
          mesh,
          vx: (Math.random() - 0.5) * 6,
          vy: 1.5 + Math.random() * 4,
          vz: (Math.random() - 0.5) * 6,
          life: 0.32 + Math.random() * 0.2,
        });
      }
    }

    triggerSwing(weapon) {
      this.swingAnim = {
        active: true,
        t: 0,
        duration: weapon === 'kick' ? 0.28 : 0.22,
        weapon,
      };
    }

    updateHud() {
      const total = this.props.length || 1;
      const broken = this.props.filter((p) => p.broken).length;
      const pct = Math.round((broken / total) * 100);

      if (this.dom.hudPct) this.dom.hudPct.textContent = `${pct}%`;
      if (this.dom.hudBroken) this.dom.hudBroken.textContent = `${broken}/${total}`;
      if (this.dom.hudHits) this.dom.hudHits.textContent = String(this.totalHitsSession);

      if (broken >= total && this.dom.clearBanner) {
        this.dom.clearBanner.hidden = false;
      }
    }

    startLoop() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const tick = (now) => {
        if (!this.active) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
        this.lastTime = now;
        this.step(dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    step(dt) {
      // 이동 처리
      const speed = 3.4;
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);

      let mx = 0;
      let mz = 0;
      if (this.moveKeys.forward) {
        mx += fwdX;
        mz += fwdZ;
      }
      if (this.moveKeys.backward) {
        mx -= fwdX;
        mz -= fwdZ;
      }
      if (this.moveKeys.right) {
        mx += rightX;
        mz += rightZ;
      }
      if (this.moveKeys.left) {
        mx -= rightX;
        mz -= rightZ;
      }

      const len = Math.hypot(mx, mz);
      if (len > 0) {
        this.playerPos.x = Math.max(-1.95, Math.min(1.95, this.playerPos.x + (mx / len) * speed * dt));
        this.playerPos.z = Math.max(-1.8, Math.min(1.8, this.playerPos.z + (mz / len) * speed * dt));
      }

      // 물리 스텝
      this.world.step(1 / 60, dt, 3);

      // 들고 있는 물건 카메라 앞 고정 (손이 물건을 잡은 위치)
      if (this.heldProp) {
        const holdPos = new this.THREE.Vector3(0.18, -0.14, -0.78).applyQuaternion(this.camera.quaternion);
        this.heldProp.body.position.set(
          this.playerPos.x + holdPos.x,
          this.playerPos.y + holdPos.y,
          this.playerPos.z + holdPos.z
        );
        this.heldProp.body.quaternion.copy(this.camera.quaternion);
      }

      // 메시 <-> 물리 바디 동기화
      this.props.forEach((p) => {
        if (p.broken) return;
        p.mesh.position.copy(p.body.position);
        p.mesh.quaternion.copy(p.body.quaternion);
      });
      this.debris.forEach((d) => {
        d.mesh.position.copy(d.body.position);
        d.mesh.quaternion.copy(d.body.quaternion);
      });

      // 스파크 업데이트
      for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
        const s = this.sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.scene.remove(s.mesh);
          this.sparks.splice(i, 1);
        } else {
          s.vy -= 12 * dt;
          s.mesh.position.x += s.vx * dt;
          s.mesh.position.y += s.vy * dt;
          s.mesh.position.z += s.vz * dt;
        }
      }

      // 카메라 위치 + 셰이크 + 펀치 줌
      let sx = 0;
      let sy = 0;
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        sx = (Math.random() - 0.5) * this.shakeIntensity;
        sy = (Math.random() - 0.5) * this.shakeIntensity;
      }
      this.punchZoom *= Math.pow(0.001, dt);
      const targetFov = 68 - this.punchZoom;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }

      this.camera.position.set(this.playerPos.x + sx, this.playerPos.y + sy, this.playerPos.z);
      this.camera.rotation.set(this.pitch, this.yaw, 0);

      // 무기 스윙 애니메이션
      if (this.weaponAnchor) {
        if (this.swingAnim.active) {
          this.swingAnim.t += dt;
          const p = Math.min(1, this.swingAnim.t / this.swingAnim.duration);
          const arc = Math.sin(p * Math.PI);
          this.weaponAnchor.position.set(0.36 - arc * 0.3, -0.34 - arc * 0.06, -0.58 - arc * 0.22);
          this.weaponAnchor.rotation.set(-arc * 1.15, arc * 0.45, arc * 0.35);
          if (p >= 1) {
            this.swingAnim.active = false;
            this.weaponAnchor.position.set(0.36, -0.34, -0.58);
            this.weaponAnchor.rotation.set(0, 0, 0);
          }
        } else {
          this.weaponAnchor.position.set(0.36, -0.34, -0.58);
          this.weaponAnchor.rotation.set(0, 0, 0);
        }
      }

      // 조준 타겟 라벨
      if (this.dom.targetLabel) {
        const aimed = this.getAimedProp();
        if (aimed) {
          const p = aimed.prop;
          const status = p.hp > 2 ? '멀쩡함' : p.hp > 1.2 ? '균열!' : '파손 심각!';
          this.dom.targetLabel.hidden = false;
          this.dom.targetLabel.textContent = `${p.name} · ${status}`;
        } else {
          this.dom.targetLabel.hidden = true;
        }
      }

      this.renderer.render(this.scene, this.camera);
    }

    handleResize() {
      if (!this.renderer || !this.camera || !this.dom.canvas) return;
      const w = this.dom.canvas.clientWidth || window.innerWidth;
      const h = this.dom.canvas.clientHeight || window.innerHeight;
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    }

    bindEvents() {
      const canvas = this.dom.canvas;
      if (canvas) {
        canvas.addEventListener('pointerdown', (e) => {
          this.isDragging = true;
          this.dragMoved = false;
          this.lastPointer = { x: e.clientX, y: e.clientY };
          this.downPointer = { x: e.clientX, y: e.clientY };
          canvas.setPointerCapture(e.pointerId);
        });

        canvas.addEventListener('pointermove', (e) => {
          if (!this.isDragging) return;
          const dx = e.clientX - this.lastPointer.x;
          const dy = e.clientY - this.lastPointer.y;
          this.lastPointer = { x: e.clientX, y: e.clientY };

          if (
            Math.hypot(e.clientX - this.downPointer.x, e.clientY - this.downPointer.y) > 7
          ) {
            this.dragMoved = true;
          }

          this.yaw -= dx * 0.0042;
          this.pitch = Math.max(-0.85, Math.min(0.85, this.pitch - dy * 0.0036));
        });

        const endDrag = () => {
          if (!this.isDragging) return;
          this.isDragging = false;
          if (!this.dragMoved) {
            this.performAction();
          }
        };

        canvas.addEventListener('pointerup', endDrag);
        canvas.addEventListener('pointercancel', () => {
          this.isDragging = false;
        });
      }

      if (this.dom.weaponDock) {
        this.dom.weaponDock.querySelectorAll('.rage-weapon-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const w = btn.getAttribute('data-weapon');
            if (w) this.setWeapon(w);
          });
        });
      }

      document.querySelectorAll('.rage-move-btn').forEach((btn) => {
        const dir = btn.getAttribute('data-move');
        const setMove = (val) => {
          if (dir && dir in this.moveKeys) this.moveKeys[dir] = val;
        };
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          setMove(true);
        });
        btn.addEventListener('pointerup', () => setMove(false));
        btn.addEventListener('pointerleave', () => setMove(false));
        btn.addEventListener('pointercancel', () => setMove(false));
      });

      if (this.dom.soundBtn) {
        this.dom.soundBtn.addEventListener('click', () => {
          const next = !window.RageAudio.isEnabled();
          window.RageAudio.setEnabled(next);
          this.dom.soundBtn.textContent = next ? '🔊' : '🔇';
          this.dom.soundBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
        });
      }

      if (this.dom.resetBtn) {
        this.dom.resetBtn.addEventListener('click', () => this.populateRoom());
      }
      if (this.dom.clearResetBtn) {
        this.dom.clearResetBtn.addEventListener('click', () => this.populateRoom());
      }
      if (this.dom.clearCloseBtn) {
        this.dom.clearCloseBtn.addEventListener('click', () => {
          if (this.dom.clearBanner) this.dom.clearBanner.hidden = true;
        });
      }
      if (this.dom.clearHubBtn) {
        this.dom.clearHubBtn.addEventListener('click', () => {
          if (window.BunnopangRouter) window.BunnopangRouter.showRoom('hub');
        });
      }

      window.addEventListener('resize', () => {
        if (this.active) this.handleResize();
      });

      window.addEventListener('keydown', (e) => {
        if (!this.active) return;
        const c = e.code;
        if (c === 'KeyW' || c === 'ArrowUp') this.moveKeys.forward = true;
        else if (c === 'KeyS' || c === 'ArrowDown') this.moveKeys.backward = true;
        else if (c === 'KeyA' || c === 'ArrowLeft') this.moveKeys.left = true;
        else if (c === 'KeyD' || c === 'ArrowRight') this.moveKeys.right = true;
        else if (c === 'Digit1') this.setWeapon('pipe');
        else if (c === 'Digit2') this.setWeapon('bat');
        else if (c === 'Space') {
          e.preventDefault();
          this.performAction();
        }
      });

      window.addEventListener('keyup', (e) => {
        const c = e.code;
        if (c === 'KeyW' || c === 'ArrowUp') this.moveKeys.forward = false;
        else if (c === 'KeyS' || c === 'ArrowDown') this.moveKeys.backward = false;
        else if (c === 'KeyA' || c === 'ArrowLeft') this.moveKeys.left = false;
        else if (c === 'KeyD' || c === 'ArrowRight') this.moveKeys.right = false;
      });
    }
  }

  window.RageRoom = new RageRoomController();
})();
