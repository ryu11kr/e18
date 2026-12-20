(() => {
  const INK = '#1A1212';

  const SKIN_TONES = {
    young: { base: '#FFD9BD', shade: '#F4BC96', ear: '#F7C4A0' },
    middle: { base: '#F8CCA9', shade: '#E7AE84', ear: '#EEBA92' },
    senior: { base: '#F2C5A5', shade: '#DBA47E', ear: '#E6B28E' },
  };

  /**
   * 0~1 정규화된 캐릭터 SVG 좌표로 7개 타격 부위 판별
   */
  function detectHitZone(nx, ny) {
    if (ny < 0.37) return 'forehead';
    if (ny >= 0.37 && ny < 0.58) {
      if (nx < 0.44) return 'leftEye';
      if (nx > 0.56) return 'rightEye';
      return 'nose';
    }
    if (ny >= 0.58 && ny < 0.74) {
      if (nx < 0.41) return 'leftCheek';
      if (nx > 0.59) return 'rightCheek';
      return 'nose';
    }
    return 'mouth';
  }

  function renderHairBack(gender, age, messy) {
    const messTilt = messy ? 'transform="rotate(-3 160 170)"' : '';
    if (gender === 'female' && age === 'young') {
      return `
        <g ${messTilt}>
          <!-- 양갈래 뒷머리 -->
          <path d="M58 145 C22 165, 18 245, 42 276 C58 265, 68 232, 70 190 Z" fill="#3B231E" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M262 145 C298 165, 302 245, 278 276 C262 265, 252 232, 250 190 Z" fill="#3B231E" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <circle cx="58" cy="146" r="11" fill="#FFB703" stroke="${INK}" stroke-width="4"/>
          <circle cx="262" cy="146" r="11" fill="#FFB703" stroke="${INK}" stroke-width="4"/>
        </g>
      `;
    }
    if (gender === 'female' && age === 'middle') {
      return `
        <g ${messTilt}>
          <!-- 뽀글뽀글 아줌마 파마 볼륨 -->
          <circle cx="72" cy="130" r="34" fill="#4A2C2A" stroke="${INK}" stroke-width="5"/>
          <circle cx="248" cy="130" r="34" fill="#4A2C2A" stroke="${INK}" stroke-width="5"/>
          <circle cx="62" cy="168" r="28" fill="#4A2C2A" stroke="${INK}" stroke-width="5"/>
          <circle cx="258" cy="168" r="28" fill="#4A2C2A" stroke="${INK}" stroke-width="5"/>
        </g>
      `;
    }
    if (gender === 'female' && age === 'senior') {
      return `
        <g ${messTilt}>
          <!-- 회색 쪽진 머리 -->
          <circle cx="160" cy="64" r="32" fill="#9CA3AF" stroke="${INK}" stroke-width="5"/>
          <path d="M138 56 Q160 44 182 56" fill="none" stroke="#D1D5DB" stroke-width="4" stroke-linecap="round"/>
          <line x1="120" y1="68" x2="202" y2="50" stroke="#B7102A" stroke-width="6" stroke-linecap="round"/>
          <circle cx="204" cy="50" r="6" fill="#FFB703" stroke="${INK}" stroke-width="3"/>
        </g>
      `;
    }
    return '';
  }

  function renderHairFront(gender, age, messy) {
    const stray = messy
      ? `<path d="M115 58 L104 34 L128 52 M195 54 L212 30 L185 50" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`
      : '';

    if (gender === 'male' && age === 'young') {
      return `
        <g>
          <!-- 삐죽삐죽 바가지 머리 -->
          <path d="M68 142 C66 80, 108 50, 160 50 C212 50, 254 80, 252 142 L236 122 L214 134 L190 112 L164 132 L136 110 L110 132 L86 120 Z" fill="#231F20" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M126 64 L138 36 L152 60 L170 32 L182 60 L200 40 L206 68" fill="#231F20" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          ${stray}
        </g>
      `;
    }
    if (gender === 'female' && age === 'young') {
      return `
        <g>
          <!-- 웨이브 앞머리 -->
          <path d="M66 148 C66 78, 106 54, 160 54 C214 54, 254 78, 254 148 C236 116, 206 106, 178 126 C158 106, 134 106, 114 128 C94 110, 78 124, 66 148 Z" fill="#3B231E" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          ${stray}
        </g>
      `;
    }
    if (gender === 'male' && age === 'middle') {
      return `
        <g>
          <!-- M자 탈모 머리 -->
          <path d="M68 146 C64 96, 86 68, 116 66 C132 66, 140 88, 148 94 C156 80, 164 80, 172 94 C180 88, 188 66, 204 66 C234 68, 256 96, 252 146 C244 124, 232 108, 212 104 C194 100, 182 118, 160 118 C138 118, 126 100, 108 104 C88 108, 76 124, 68 146 Z" fill="#2E2929" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <!-- 이마 반짝임 -->
          <path d="M148 76 Q160 70 172 76" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
          ${stray}
        </g>
      `;
    }
    if (gender === 'female' && age === 'middle') {
      return `
        <g>
          <!-- 뽀글뽀글 아줌마 파마 앞머리 -->
          <path d="M68 136 C58 108, 78 76, 104 78 C110 56, 144 50, 160 64 C176 50, 210 56, 216 78 C242 76, 262 108, 252 136 C236 116, 216 114, 198 122 C180 110, 140 110, 122 122 C104 114, 84 116, 68 136 Z" fill="#4A2C2A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          ${stray}
        </g>
      `;
    }
    if (gender === 'male' && age === 'senior') {
      return `
        <g>
          <!-- 번쩍이는 대머리 + 흰 옆머리 -->
          <path d="M66 150 C54 134, 58 108, 78 106 C76 126, 78 144, 78 158 Z" fill="#E5E7EB" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M254 150 C266 134, 262 108, 242 106 C244 126, 242 144, 242 158 Z" fill="#E5E7EB" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          <!-- 대머리 광택 -->
          <ellipse cx="136" cy="84" rx="18" ry="8" transform="rotate(-18 136 84)" fill="#FFFFFF" opacity="0.85"/>
          <circle cx="160" cy="76" r="4" fill="#FFFFFF" opacity="0.85"/>
          ${stray}
        </g>
      `;
    }
    // female x senior
    return `
      <g>
        <!-- 회색 단정 앞머리 -->
        <path d="M68 148 C68 82, 112 58, 160 58 C208 58, 252 82, 252 148 C236 118, 200 102, 160 102 C120 102, 84 118, 68 148 Z" fill="#9CA3AF" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M160 58 L160 102" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
        ${stray}
      </g>
    `;
  }

  function renderTears(cx, hits, damagePct, isKO) {
    const level = isKO ? 3 : hits >= 5 || damagePct >= 70 ? 3 : hits >= 3 || damagePct >= 40 ? 2 : hits >= 1 ? 1 : 0;
    if (level === 0) return '';

    if (level === 1) {
      return `<path d="M${cx} 174 C${cx - 4} 182, ${cx + 4} 185, ${cx + 1} 174 Z" fill="#60A5FA" stroke="${INK}" stroke-width="2"/>`;
    }
    if (level === 2) {
      return `
        <g>
          <path d="M${cx - 3} 170 Q${cx - 8} 190 ${cx - 4} 206" fill="none" stroke="#60A5FA" stroke-width="5" stroke-linecap="round"/>
          <circle cx="${cx - 4}" cy="209" r="4" fill="#93C5FD" stroke="${INK}" stroke-width="2"/>
        </g>
      `;
    }
    // level 3: 폭포 눈물
    return `
      <g>
        <path d="M${cx - 6} 168 Q${cx - 14} 196 ${cx - 10} 226" fill="none" stroke="#3B82F6" stroke-width="7" stroke-linecap="round"/>
        <path d="M${cx + 4} 169 Q${cx + 8} 196 ${cx + 4} 222" fill="none" stroke="#93C5FD" stroke-width="4" stroke-linecap="round"/>
        <circle cx="${cx - 10}" cy="229" r="5" fill="#60A5FA" stroke="${INK}" stroke-width="2"/>
        <circle cx="${cx + 5}" cy="225" r="3.5" fill="#93C5FD" stroke="${INK}" stroke-width="1.8"/>
      </g>
    `;
  }

  function renderSingleEye({ cx, hits, isLeft, damagePct, isKO, isTaunt, hitSeed = 0 }) {
    if (isKO) {
      return `
        <g>
          <ellipse cx="${cx}" cy="160" rx="25" ry="20" fill="#4C1D95" opacity="0.65" stroke="${INK}" stroke-width="2.5"/>
          <g stroke="${INK}" stroke-width="6" stroke-linecap="round">
            <line x1="${cx - 13}" y1="146" x2="${cx + 13}" y2="170"/>
            <line x1="${cx + 13}" y1="146" x2="${cx - 13}" y2="170"/>
          </g>
          ${renderTears(cx, hits, damagePct, true)}
        </g>
      `;
    }

    if (isTaunt) {
      if (isLeft) {
        return `<path d="M${cx - 17} 160 Q${cx} 144 ${cx + 17} 160" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`;
      }
      return `
        <g>
          <ellipse cx="${cx}" cy="158" rx="16" ry="18" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
          <circle cx="${cx - 3}" cy="159" r="7.5" fill="${INK}"/>
          <circle cx="${cx}" cy="155" r="2.8" fill="#FFFFFF"/>
        </g>
      `;
    }

    // 멍 (블랙아이) 단계별 누적
    let bruise = '';
    if (hits >= 1) {
      const opacity = hits === 1 ? 0.36 : hits < 4 ? 0.6 : 0.8;
      const fill = hits === 1 ? '#EF4444' : hits < 4 ? '#7C3AED' : '#4C1D95';
      const rx = Math.min(28, 19 + hits * 2);
      const ry = Math.min(23, 15 + hits * 1.5);
      const rot = ((hitSeed % 17) - 8) * (isLeft ? 1 : -1);
      bruise = `<ellipse cx="${cx}" cy="161" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} 161)" fill="${fill}" opacity="${opacity}" stroke="${INK}" stroke-width="${hits >= 2 ? 2.5 : 0}"/>`;
    }

    // 대각선 빨간 줄 (1타부터 즉시 생성, 타수 누적 시 2중/진해짐)
    const slashFlip = (hitSeed + (isLeft ? 0 : 1)) % 2 === 0 ? 1 : -1;
    const redSlash = hits >= 1
      ? `<g stroke="#DC2626" stroke-linecap="round">
           <line x1="${cx - 13}" y1="${158 - 11 * slashFlip}" x2="${cx + 13}" y2="${158 + 11 * slashFlip}" stroke-width="${hits >= 3 ? 4 : 3}"/>
           ${hits >= 2 ? `<line x1="${cx - 9}" y1="${164 - 8 * slashFlip}" x2="${cx + 11}" y2="${164 + 8 * slashFlip}" stroke-width="2.5"/>` : ''}
         </g>`
      : '';

    // 눈 모양 단계별 누적
    let eyeBody = '';
    if (hits >= 4) {
      const dir = isLeft ? 1 : -1;
      eyeBody = `
        <g>
          <ellipse cx="${cx}" cy="160" rx="19" ry="11" fill="#F5B79C" stroke="${INK}" stroke-width="4"/>
          <path d="M${cx - 14} ${158 - dir * 2} Q${cx} ${165} ${cx + 14} ${158 + dir * 2}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
          ${redSlash}
        </g>
      `;
    } else if (hits >= 2 || damagePct >= 55) {
      const dir = isLeft ? 1 : -1;
      eyeBody = `
        <g>
          <ellipse cx="${cx}" cy="159" rx="16" ry="12" fill="#FFF1F2" stroke="${INK}" stroke-width="4.5"/>
          <circle cx="${cx + (isLeft ? 2 : -2)}" cy="160" r="6" fill="${INK}"/>
          <path d="M${cx - 16} ${153 - dir * 2} L${cx + 16} ${156 + dir * 2}" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
          ${redSlash}
        </g>
      `;
    } else {
      const pupilOffset = isLeft ? 3 : -3;
      eyeBody = `
        <g>
          <ellipse cx="${cx}" cy="158" rx="16" ry="18" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
          <circle cx="${cx + pupilOffset}" cy="159" r="7.5" fill="${INK}"/>
          <circle cx="${cx + pupilOffset + 3}" cy="155" r="2.8" fill="#FFFFFF"/>
          ${redSlash}
        </g>
      `;
    }

    const tears = renderTears(cx + (isLeft ? -8 : 8), hits, damagePct, false);
    return `${bruise}${eyeBody}${tears}`;
  }

  function renderEyes({ gender, age, zoneHits, damagePct, isKO, isTaunt, hitSeed = 0, glassesOff = false }) {
    const leftEye = renderSingleEye({
      cx: 115,
      hits: zoneHits.leftEye || 0,
      isLeft: true,
      damagePct,
      isKO,
      isTaunt,
      hitSeed,
    });
    const rightEye = renderSingleEye({
      cx: 205,
      hits: zoneHits.rightEye || 0,
      isLeft: false,
      damagePct,
      isKO,
      isTaunt,
      hitSeed,
    });

    // 눈썹 (타격 누적 시 눈썹 찢어짐 효과)
    const browY = isTaunt ? 132 : 136;
    const leftBrowTorn = (zoneHits.leftEye || 0) >= 1 || (zoneHits.forehead || 0) >= 2 || damagePct >= 20;
    const rightBrowTorn = (zoneHits.rightEye || 0) >= 1 || (zoneHits.forehead || 0) >= 3 || damagePct >= 35;
    const brows = `
      <g>
        <path d="M94 ${browY + 4} Q115 ${browY - 10} 134 ${browY + 2}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
        ${leftBrowTorn ? `<line x1="112" y1="${browY - 8}" x2="117" y2="${browY + 5}" stroke="#DC2626" stroke-width="3.2" stroke-linecap="round"/>` : ''}
        <path d="M186 ${browY + 2} Q205 ${browY - (isTaunt ? 14 : 10)} 226 ${browY + 4}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
        ${rightBrowTorn ? `<line x1="204" y1="${browY - 8}" x2="199" y2="${browY + 5}" stroke="#DC2626" stroke-width="3.2" stroke-linecap="round"/>` : ''}
      </g>
    `;

    // 안경 (남자 중년 / 여자 노년 — 날아가기 전까지만 표시)
    let glasses = '';
    if (!glassesOff && gender === 'male' && age === 'middle') {
      glasses = `
        <g>
          <rect x="88" y="138" width="54" height="40" rx="8" fill="#FFFFFF" fill-opacity="0.16" stroke="${INK}" stroke-width="6"/>
          <rect x="178" y="138" width="54" height="40" rx="8" fill="#FFFFFF" fill-opacity="0.16" stroke="${INK}" stroke-width="6"/>
          <line x1="142" y1="154" x2="178" y2="154" stroke="${INK}" stroke-width="6"/>
        </g>
      `;
    } else if (!glassesOff && gender === 'female' && age === 'senior') {
      glasses = `
        <g>
          <circle cx="115" cy="158" r="24" fill="#FFFFFF" fill-opacity="0.15" stroke="#5B4636" stroke-width="4.5"/>
          <circle cx="205" cy="158" r="24" fill="#FFFFFF" fill-opacity="0.15" stroke="#5B4636" stroke-width="4.5"/>
          <path d="M139 156 Q160 150 181 156" fill="none" stroke="#5B4636" stroke-width="4"/>
        </g>
      `;
    }

    return `${leftEye}${rightEye}${brows}${glasses}`;
  }

  function renderMouthAndFacialDetails({ gender, age, zoneHits, damagePct, isKO, isTaunt }) {
    const isFemale = gender === 'female';
    const hasMustache = gender === 'male' && (age === 'middle' || age === 'senior');
    const hasSmileLines = age === 'middle' || age === 'senior';
    const hasDeepWrinkles = age === 'senior';
    const hasDoubleChin = gender === 'male' && age === 'middle';

    // 주름 & 이중턱
    const wrinkles = `
      ${hasSmileLines ? `
        <path d="M126 196 Q116 218 122 234" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>
        <path d="M194 196 Q204 218 198 234" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>
      ` : ''}
      ${hasDeepWrinkles ? `
        <path d="M122 108 Q160 102 198 108" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>
        <path d="M130 118 Q160 113 190 118" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>
      ` : ''}
      ${hasDoubleChin ? `
        <path d="M124 258 Q160 272 196 258" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      ` : ''}
    `;

    // 콧수염
    const mustache = hasMustache
      ? `<path d="M130 206 Q145 194 160 204 Q175 194 190 206 Q175 216 160 210 Q145 216 130 206 Z" fill="${age === 'senior' ? '#D1D5DB' : '#2E2929'}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
      : '';

    // 입 표현 (평소 뻐드렁니 / 립스틱 / K.O. / 깐죽 약올림)
    const mouthHits = zoneHits.mouth || 0;
    let mouth = '';
    if (isKO) {
      mouth = `
        <g>
          <ellipse cx="160" cy="228" rx="22" ry="15" fill="#7F1D1D" stroke="${INK}" stroke-width="4.5"/>
          <path d="M152 232 C152 250, 174 250, 174 232 Z" fill="#FB7185" stroke="${INK}" stroke-width="3.5"/>
        </g>
      `;
    } else if (isTaunt) {
      mouth = `
        <g>
          <path d="M132 222 Q160 242 188 220" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
          <path d="M156 230 C156 252, 178 252, 176 228 Z" fill="#FB7185" stroke="${INK}" stroke-width="4"/>
          <line x1="166" y1="232" x2="166" y2="244" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
        </g>
      `;
    } else if (isFemale) {
      mouth = `
        <g>
          <!-- 립스틱 입술 (2타+ 치아 빠짐) -->
          <path d="M138 224 Q150 214 160 220 Q170 214 182 224 Q160 242 138 224 Z" fill="#E11D48" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
          ${mouthHits < 2 ? `<rect x="155" y="223" width="10" height="7" rx="2" fill="#FFFFFF" stroke="${INK}" stroke-width="2"/>` : ''}
          ${mouthHits >= 2 ? `<ellipse cx="144" cy="230" rx="8" ry="5" fill="#FB7185" stroke="${INK}" stroke-width="2.5"/>` : ''}
        </g>
      `;
    } else {
      mouth = `
        <g>
          <!-- 우스꽝스러운 뻐드렁니 입 (2타 1개 빠짐 -> 4타+ 양쪽 다 빠짐) -->
          <path d="M132 224 Q160 244 188 224 Q160 214 132 224 Z" fill="#7F1D1D" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          ${mouthHits < 4 ? `<rect x="148" y="220" width="11" height="12" rx="2" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/>` : ''}
          ${mouthHits < 2 ? `<rect x="161" y="220" width="11" height="12" rx="2" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/>` : ''}
          ${mouthHits >= 1 ? `<ellipse cx="180" cy="231" rx="9" ry="5" fill="#FB7185" stroke="${INK}" stroke-width="2.5"/>` : ''}
        </g>
      `;
    }

    // 침 흘리는 효과 (입 타격 또는 전체 데미지 누적에 따라 점점 길고 굵어짐)
    const droolLevel = isKO
      ? 3
      : mouthHits >= 4 || damagePct >= 70
        ? 3
        : mouthHits >= 2 || damagePct >= 45
          ? 2
          : mouthHits >= 1 || damagePct >= 25
            ? 1
            : 0;
    let drool = '';
    if (droolLevel === 1) {
      drool = `<path d="M174 231 C172 242, 180 245, 178 232 Z" fill="#BAE6FD" stroke="${INK}" stroke-width="2"/>`;
    } else if (droolLevel === 2) {
      drool = `
        <g>
          <path d="M174 230 C170 248, 175 256, 178 256 C182 256, 182 244, 179 230 Z" fill="#7DD3FC" stroke="${INK}" stroke-width="2.5"/>
          <circle cx="177" cy="260" r="3.5" fill="#BAE6FD" stroke="${INK}" stroke-width="1.8"/>
        </g>
      `;
    } else if (droolLevel === 3) {
      drool = `
        <g>
          <path d="M172 231 C166 254, 170 272, 176 272 C182 272, 183 252, 179 231 Z" fill="#38BDF8" stroke="${INK}" stroke-width="2.5"/>
          <path d="M144 230 C140 244, 147 252, 149 238 Z" fill="#BAE6FD" stroke="${INK}" stroke-width="2"/>
          <circle cx="176" cy="279" r="4.5" fill="#7DD3FC" stroke="${INK}" stroke-width="2"/>
        </g>
      `;
    }

    // 코 + 코피 (1타 코 빨개짐 -> 2~3타 한쪽 코피 -> 4타+ 쌍코피!)
    const noseHits = zoneHits.nose || 0;
    const noseColor = noseHits >= 1 ? '#EF4444' : '#F29E74';
    const hasDoubleNosebleed = noseHits >= 4 || damagePct >= 80 || isKO;
    const hasSingleNosebleed = !hasDoubleNosebleed && (noseHits >= 2 || damagePct >= 45);
    let nosebleed = '';
    if (hasSingleNosebleed) {
      nosebleed = `<path d="M166 189 C168 202, 165 213, 169 217 C173 217, 174 202, 171 189 Z" fill="#DC2626" stroke="${INK}" stroke-width="2"/>`;
    } else if (hasDoubleNosebleed) {
      nosebleed = `
        <g>
          <path d="M153 188 C150 203, 152 216, 156 220 C160 220, 160 203, 158 188 Z" fill="#DC2626" stroke="${INK}" stroke-width="2"/>
          <path d="M166 189 C169 205, 166 220, 171 224 C175 224, 176 205, 172 189 Z" fill="#DC2626" stroke="${INK}" stroke-width="2"/>
          <circle cx="155" cy="224" r="3" fill="#DC2626" stroke="${INK}" stroke-width="1.5"/>
          <circle cx="171" cy="228" r="3.5" fill="#DC2626" stroke="${INK}" stroke-width="1.5"/>
        </g>
      `;
    }
    const nose = `
      <path d="M156 170 C148 188, 174 196, 168 176" fill="${noseColor}" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      ${nosebleed}
    `;

    // 포인트 점
    const mole = `<circle cx="192" cy="208" r="3.5" fill="${INK}"/>`;

    return `${wrinkles}${nose}${mouth}${drool}${mustache}${mole}`;
  }

  function renderDamageOverlays({ zoneHits, damagePct, isKO }) {
    const leftCheekHits = zoneHits.leftCheek || 0;
    const rightCheekHits = zoneHits.rightCheek || 0;
    const foreheadHits = zoneHits.forehead || 0;
    const mouthHits = zoneHits.mouth || 0;

    // 얼굴 전체 벌개짐 (0% -> 100%에 따라 점진적으로 붉어짐)
    const flushOpacity = isKO ? 0.48 : Number(Math.min(0.45, (damagePct / 100) * 0.45).toFixed(2));

    const leftRed = leftCheekHits >= 1 || damagePct >= 10;
    const rightRed = rightCheekHits >= 1 || damagePct >= 10;
    const leftSwollenStage = leftCheekHits >= 6 || damagePct >= 65 ? 2 : leftCheekHits >= 2 || damagePct >= 25 ? 1 : 0;
    const rightSwollenStage = rightCheekHits >= 6 || damagePct >= 70 ? 2 : rightCheekHits >= 3 || damagePct >= 30 ? 1 : 0;

    const foreheadMark = foreheadHits >= 1;
    const foreheadBruise = foreheadHits >= 2 || damagePct >= 24;
    const faceBruise = damagePct >= 40 || leftCheekHits >= 3 || rightCheekHits >= 3;
    const headBleed = foreheadHits >= 2 || damagePct >= 28 || isKO;
    const leftEarBleed = leftCheekHits >= 2 || damagePct >= 26 || isKO;
    const rightEarBleed = rightCheekHits >= 2 || damagePct >= 38 || isKO;
    const foreheadBandage = foreheadHits >= 2 || damagePct >= 22;
    const cheekBandage = rightCheekHits >= 3 || leftCheekHits >= 3;

    // 찢어진 상처 / 꿰맨 자국
    const cutLeftCheek = leftCheekHits >= 2 || damagePct >= 18;
    const cutRightTemple = rightCheekHits >= 3 || damagePct >= 36;
    const cutChin = mouthHits >= 2 || damagePct >= 50;
    const stitches = damagePct >= 66 || isKO;

    // 종기 / 염증 물집
    const boil1 = foreheadHits >= 2 || damagePct >= 30;
    const boil2 = leftCheekHits >= 4 || damagePct >= 52;
    const boil3 = rightCheekHits >= 5 || damagePct >= 74 || isKO;

    const bump1 = foreheadHits >= 2 || damagePct >= 28;
    const bump2 = foreheadHits >= 4 || damagePct >= 54;
    const bump3 = foreheadHits >= 6 || damagePct >= 78 || isKO;
    const dizzyStars = damagePct >= 75 || isKO;

    return `
      <!-- 얼굴 전체 점진적 벌개짐 -->
      ${flushOpacity > 0 ? `<path d="M68 154 C64 88, 106 58, 160 58 C214 58, 256 88, 252 154 C250 220, 218 264, 160 264 C102 264, 70 220, 68 154 Z" fill="#EF4444" opacity="${flushOpacity}"/>` : ''}

      <!-- 볼 붉어짐 (1타부터 즉시 반응) -->
      ${leftRed ? `<ellipse cx="98" cy="198" rx="24" ry="15" fill="#EF4444" opacity="${leftCheekHits >= 3 ? 0.62 : 0.42}"/>` : ''}
      ${rightRed ? `<ellipse cx="222" cy="198" rx="24" ry="15" fill="#EF4444" opacity="${rightCheekHits >= 3 ? 0.62 : 0.42}"/>` : ''}
      ${foreheadMark ? `<ellipse cx="152" cy="100" rx="20" ry="11" fill="#EF4444" opacity="0.4"/>` : ''}

      <!-- 이마 · 얼굴 멍 효과 -->
      ${foreheadBruise ? `<ellipse cx="132" cy="96" rx="22" ry="13" transform="rotate(-12 132 96)" fill="#6D28D9" opacity="0.46" stroke="${INK}" stroke-width="2"/>` : ''}
      ${faceBruise ? `
        <ellipse cx="94" cy="212" rx="18" ry="12" transform="rotate(14 94 212)" fill="#5B21B6" opacity="0.44" stroke="${INK}" stroke-width="2"/>
        <ellipse cx="224" cy="208" rx="16" ry="11" transform="rotate(-16 224 208)" fill="#6D28D9" opacity="0.44" stroke="${INK}" stroke-width="2"/>
      ` : ''}

      <!-- 얼굴 · 볼 점진적 부어오름 -->
      ${leftSwollenStage >= 1 ? `
        <path d="M64 178 C${leftSwollenStage === 2 ? '36 188, 38 232, 74 234' : '46 190, 48 224, 74 226'}" fill="#F8A58B" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
      ` : ''}
      ${rightSwollenStage >= 1 ? `
        <path d="M256 178 C${rightSwollenStage === 2 ? '284 188, 282 232, 246 234' : '274 190, 272 224, 246 226'}" fill="#F8A58B" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
      ` : ''}

      <!-- 찢어진 상처 및 꿰맨 자국 -->
      ${cutLeftCheek ? `
        <g>
          <path d="M84 186 L98 196 L92 204 L106 212" fill="none" stroke="#991B1B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M85 186 L97 195" stroke="#EF4444" stroke-width="2" stroke-linecap="round"/>
        </g>
      ` : ''}
      ${cutRightTemple ? `
        <g>
          <path d="M220 120 L234 134 L228 140" fill="none" stroke="#991B1B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          ${stitches ? `<path d="M218 128 L228 122 M224 136 L234 128" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>` : ''}
        </g>
      ` : ''}
      ${cutChin ? `
        <g>
          <path d="M138 248 Q152 256 168 248" fill="none" stroke="#991B1B" stroke-width="4" stroke-linecap="round"/>
          ${stitches ? `<path d="M144 246 L146 254 M154 248 L154 256 M163 246 L161 254" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>` : ''}
        </g>
      ` : ''}

      <!-- 종기 · 염증 물집 -->
      ${boil1 ? `
        <g>
          <circle cx="198" cy="112" r="9" fill="#EF4444" opacity="0.55"/>
          <circle cx="198" cy="112" r="6" fill="#FCA5A5" stroke="${INK}" stroke-width="2.5"/>
          <circle cx="198" cy="112" r="2.2" fill="#FDE047"/>
        </g>
      ` : ''}
      ${boil2 ? `
        <g>
          <circle cx="88" cy="226" r="10" fill="#DC2626" opacity="0.5"/>
          <circle cx="88" cy="226" r="6.5" fill="#FCA5A5" stroke="${INK}" stroke-width="2.5"/>
          <circle cx="88" cy="226" r="2.4" fill="#FDE047"/>
        </g>
      ` : ''}
      ${boil3 ? `
        <g>
          <circle cx="232" cy="224" r="10" fill="#DC2626" opacity="0.55"/>
          <circle cx="232" cy="224" r="7" fill="#F87171" stroke="${INK}" stroke-width="2.5"/>
          <circle cx="232" cy="224" r="2.6" fill="#FEF08A"/>
        </g>
      ` : ''}

      <!-- 머리 피 흐름 효과 -->
      ${headBleed ? `
        <g>
          <path d="M168 62 C164 78, 171 92, 167 108 C164 114, 173 114, 172 104 C174 88, 172 74, 173 62 Z" fill="#DC2626" stroke="${INK}" stroke-width="2"/>
          ${damagePct >= 60 || isKO ? `<path d="M142 66 C138 82, 145 96, 141 112" fill="none" stroke="#DC2626" stroke-width="5" stroke-linecap="round"/>` : ''}
        </g>
      ` : ''}

      <!-- 귀 피흘리는 효과 -->
      ${leftEarBleed ? `
        <g>
          <path d="M56 184 C52 198, 53 212, 57 216 C61 216, 61 200, 59 184 Z" fill="#DC2626" stroke="${INK}" stroke-width="2"/>
          <circle cx="57" cy="221" r="3" fill="#DC2626" stroke="${INK}" stroke-width="1.5"/>
        </g>
      ` : ''}
      ${rightEarBleed ? `
        <g>
          <path d="M264 184 C268 198, 267 212, 263 216 C259 216, 259 200, 261 184 Z" fill="#DC2626" stroke="${INK}" stroke-width="2"/>
          <circle cx="263" cy="221" r="3" fill="#DC2626" stroke="${INK}" stroke-width="1.5"/>
        </g>
      ` : ''}

      <!-- 반창고 -->
      ${foreheadBandage ? `
        <g transform="translate(178 96) rotate(-14)">
          <rect x="0" y="0" width="44" height="16" rx="5" fill="#FDE68A" stroke="${INK}" stroke-width="3.5"/>
          <line x1="14" y1="2" x2="14" y2="14" stroke="${INK}" stroke-width="2" opacity="0.5"/>
          <line x1="30" y1="2" x2="30" y2="14" stroke="${INK}" stroke-width="2" opacity="0.5"/>
        </g>
      ` : ''}
      ${cheekBandage ? `
        <g transform="translate(76 202) rotate(18)">
          <rect x="0" y="0" width="38" height="15" rx="4" fill="#FDE68A" stroke="${INK}" stroke-width="3.5"/>
          <circle cx="15" cy="7.5" r="1.5" fill="${INK}"/>
          <circle cx="23" cy="7.5" r="1.5" fill="${INK}"/>
        </g>
      ` : ''}

      <!-- 머리 혹 여러 개 (타수 누적 시 최대 3개) -->
      ${bump1 ? `
        <path d="M126 60 C128 34, 156 34, 158 60" fill="#FCA5A5" stroke="${INK}" stroke-width="4.5"/>
        <path d="M138 44 L142 36 M148 46 L154 40" stroke="#EF4444" stroke-width="3" stroke-linecap="round"/>
      ` : ''}
      ${bump2 ? `
        <g transform="translate(56 8) rotate(14 142 54)">
          <path d="M126 60 C128 38, 154 38, 156 60" fill="#F87171" stroke="${INK}" stroke-width="4.5"/>
          <path d="M138 46 L142 38" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
        </g>
      ` : ''}
      ${bump3 ? `
        <g transform="translate(-44 10) rotate(-16 142 54)">
          <path d="M124 62 C126 30, 160 30, 162 62" fill="#EF4444" stroke="${INK}" stroke-width="4.5"/>
          <path d="M136 42 L141 32 M148 44 L154 36" stroke="#FEE2E2" stroke-width="2.5" stroke-linecap="round"/>
        </g>
      ` : ''}

      <!-- 어지럼 별 -->
      ${dizzyStars ? `
        <g class="dizzy-stars">
          <polygon points="74,42 78,52 88,52 80,58 83,68 74,62 65,68 68,58 60,52 70,52" fill="#FFB703" stroke="${INK}" stroke-width="3"/>
          <polygon points="244,38 247,46 256,46 249,51 251,59 244,54 237,59 239,51 232,46 241,46" fill="#FFB703" stroke="${INK}" stroke-width="3"/>
          <circle cx="160" cy="24" r="6" fill="#FFB703" stroke="${INK}" stroke-width="3"/>
        </g>
      ` : ''}
    `;
  }

  function renderCharacterSvg(state) {
    const { gender, age, zoneHits, damagePct, isKO, isTaunt, hitSeed = 0, glassesOff = false } = state;
    const skin = SKIN_TONES[age] || SKIN_TONES.middle;
    const messy = damagePct >= 45 || isKO;

    return `
      <svg class="character-svg" viewBox="28 16 264 284" role="img" aria-label="타격 대상 캐릭터">
        <!-- 뒷머리 레이어 -->
        ${renderHairBack(gender, age, messy)}

        <!-- 목 / 셔츠 깃 -->
        <rect x="132" y="246" width="56" height="42" rx="12" fill="${skin.shade}" stroke="${INK}" stroke-width="5"/>
        <path d="M96 296 C104 268, 216 268, 224 296 Z" fill="#1E293B" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <polygon points="142,270 160,296 178,270" fill="#FFFFFF" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="155,274 165,274 163,296 157,296" fill="#B7102A"/>

        <!-- 큰 귀 -->
        <ellipse cx="62" cy="176" rx="20" ry="30" fill="${skin.ear}" stroke="${INK}" stroke-width="5"/>
        <path d="M58 164 Q66 176 58 188" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="258" cy="176" rx="20" ry="30" fill="${skin.ear}" stroke="${INK}" stroke-width="5"/>
        <path d="M262 164 Q254 176 262 188" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>

        <!-- 대두 얼굴 윤곽 -->
        <path d="M68 154 C64 88, 106 58, 160 58 C214 58, 256 88, 252 154 C250 220, 218 264, 160 264 C102 264, 70 220, 68 154 Z" fill="${skin.base}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>

        <!-- 데미지 레이어 (볼 붉어짐/부어오름/반창고/혹) -->
        ${renderDamageOverlays({ zoneHits, damagePct, isKO })}

        <!-- 눈 / 안경 / 멍 / 대각선 붉은 빗금 / 눈물 -->
        ${renderEyes({ gender, age, zoneHits, damagePct, isKO, isTaunt, hitSeed, glassesOff })}

        <!-- 입 / 침 / 코 / 수염 / 주름 -->
        ${renderMouthAndFacialDetails({ gender, age, zoneHits, damagePct, isKO, isTaunt })}

        <!-- 앞머리 레이어 -->
        ${renderHairFront(gender, age, messy)}
      </svg>
    `;
  }

  window.PunchCharacter = {
    detectHitZone,
    renderCharacterSvg,
  };
})();
