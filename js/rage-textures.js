(() => {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function createConcreteTexture(THREE, { base = '#5B616A', repeatX = 4, repeatY = 4 } = {}) {
    const canvas = makeCanvas(512, 512);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // 미세 콘크리트 입자 노이즈
    for (let i = 0; i < 6500; i += 1) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const size = 1 + Math.random() * 3;
      const v = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      ctx.fillStyle = v;
      ctx.fillRect(x, y, size, size);
    }

    // 콘크리트 패널 이음새
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 509, 509);
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createWoodTexture(THREE, { base = '#8B5A2B', grain = '#5C3A1B', repeat = 1 } = {}) {
    const canvas = makeCanvas(512, 512);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = grain;
    for (let i = 0; i < 95; i += 1) {
      const y = (i / 95) * 512;
      ctx.globalAlpha = 0.14 + Math.random() * 0.22;
      ctx.lineWidth = 1.5 + Math.random() * 3.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 32; x <= 512; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 5);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createBrushedSteelTexture(THREE) {
    const canvas = makeCanvas(256, 256);
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#CFD6DF');
    grad.addColorStop(0.5, '#A9B3C1');
    grad.addColorStop(1, '#DCE2EA');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 160; i += 1) {
      const y = Math.random() * 256;
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createScreenTexture(THREE, broken = false) {
    const canvas = makeCanvas(512, 288);
    const ctx = canvas.getContext('2d');

    if (!broken) {
      const grad = ctx.createLinearGradient(0, 0, 512, 288);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(0.5, '#1D4ED8');
      grad.addColorStop(1, '#0EA5E9');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 288);

      // 모던 디스플레이 UI / 배경
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath();
      ctx.arc(380, 95, 55, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('4K OLED ULTRA HD', 42, 136);
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('NO STRESS ZONE', 44, 172);
    } else {
      ctx.fillStyle = '#07090D';
      ctx.fillRect(0, 0, 512, 288);

      // 깨진 LCD 세로 줄무늬 + 거미줄 균열
      const colors = ['#EF4444', '#22C55E', '#3B82F6', '#FACC15', '#EC4899'];
      for (let i = 0; i < 18; i += 1) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.globalAlpha = 0.55;
        ctx.fillRect(180 + i * 7, 0, 2 + (i % 3), 288);
      }
      ctx.globalAlpha = 1;

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.lineWidth = 2.2;
      const cx = 240;
      const cy = 140;
      for (let a = 0; a < 14; a += 1) {
        const ang = (a / 14) * Math.PI * 2 + 0.15;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * 210, cy + Math.sin(ang) * 160);
        ctx.stroke();
      }
      [26, 58, 96].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createCrackOverlayTexture(THREE) {
    const canvas = makeCanvas(256, 256);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.lineWidth = 2;
    const cx = 128;
    const cy = 128;
    for (let i = 0; i < 12; i += 1) {
      const ang = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 116, cy + Math.sin(ang) * 116);
      ctx.stroke();
    }
    [28, 56, 88].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  window.RageTextures = {
    createAll(THREE) {
      return {
        floor: createConcreteTexture(THREE, { base: '#464C54', repeatX: 5, repeatY: 5 }),
        wall: createConcreteTexture(THREE, { base: '#7B828D', repeatX: 4, repeatY: 2 }),
        woodOak: createWoodTexture(THREE, { base: '#A67244', grain: '#6B4220' }),
        woodWalnut: createWoodTexture(THREE, { base: '#5C3A21', grain: '#2F1B0D' }),
        steel: createBrushedSteelTexture(THREE),
        screenOn: createScreenTexture(THREE, false),
        screenBroken: createScreenTexture(THREE, true),
        crack: createCrackOverlayTexture(THREE),
      };
    },
  };
})();
