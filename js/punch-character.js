(() => {
  const INK = '#1A1212';

  const SKIN_TONES = {
    young: { base: '#FFD9BD', shade: '#F4BC96', ear: '#F7C4A0' },
    middle: { base: '#F8CCA9', shade: '#E7AE84', ear: '#EEBA92' },
    senior: { base: '#F2C5A5', shade: '#DBA47E', ear: '#E6B28E' },
  };

  /**
   * 0~1 정규화된 얼굴 컨테이너 좌표로 7개 타격 부위 판별
   */
  function detectHitZone(nx, ny) {
    if (ny < 0.34) return 'forehead';
    if (ny >= 0.34 && ny < 0.54) {
      if (nx < 0.39) return 'leftEye';
      if (nx > 0.61) return 'rightEye';
      return 'nose';
    }
    if (ny >= 0.54 && ny < 0.72) {
      if (nx < 0.36) return 'leftCheek';
      if (nx > 0.64) return 'rightCheek';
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

  function renderEyes({ gender, age, zoneHits, damagePct, isKO, isTaunt }) {
    const leftBruise = (zoneHits.leftEye || 0) >= 4;
    const rightBruise = (zoneHits.rightEye || 0) >= 4;
    const isSquint = damagePct >= 55 && !isKO && !isTaunt;

    const leftEye = isKO
      ? `<g stroke="${INK}" stroke-width="6" stroke-linecap="round">
           <line x1="102" y1="146" x2="128" y2="170"/>
           <line x1="128" y1="146" x2="102" y2="170"/>
         </g>`
      : isTaunt
        ? `<path d="M98 160 Q115 144 132 160" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`
        : isSquint
          ? `<path d="M100 158 L128 152 L104 166" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<g>
               <ellipse cx="115" cy="158" rx="16" ry="18" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
               <circle cx="118" cy="159" r="7.5" fill="${INK}"/>
               <circle cx="121" cy="155" r="2.8" fill="#FFFFFF"/>
             </g>`;

    const rightEye = isKO
      ? `<g stroke="${INK}" stroke-width="6" stroke-linecap="round">
           <line x1="192" y1="146" x2="218" y2="170"/>
           <line x1="218" y1="146" x2="192" y2="170"/>
         </g>`
      : isTaunt
        ? `<g>
             <ellipse cx="205" cy="158" rx="16" ry="18" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
             <circle cx="202" cy="159" r="7.5" fill="${INK}"/>
             <circle cx="205" cy="155" r="2.8" fill="#FFFFFF"/>
           </g>`
        : isSquint
          ? `<path d="M220 158 L192 152 L216 166" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<g>
               <ellipse cx="205" cy="158" rx="16" ry="18" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
               <circle cx="202" cy="159" r="7.5" fill="${INK}"/>
               <circle cx="205" cy="155" r="2.8" fill="#FFFFFF"/>
             </g>`;

    const bruiseLeftSvg = leftBruise
      ? `<ellipse cx="114" cy="162" rx="24" ry="20" fill="#6D28D9" opacity="0.48" stroke="${INK}" stroke-width="2.5"/>`
      : '';
    const bruiseRightSvg = rightBruise
      ? `<ellipse cx="206" cy="162" rx="24" ry="20" fill="#6D28D9" opacity="0.48" stroke="${INK}" stroke-width="2.5"/>`
      : '';

    // 눈썹
    const browY = isTaunt ? 132 : 136;
    const brows = `
      <path d="M94 ${browY + 4} Q115 ${browY - 10} 134 ${browY + 2}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M186 ${browY + 2} Q205 ${browY - (isTaunt ? 14 : 10)} 226 ${browY + 4}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
    `;

    // 안경 (남자 중년 / 여자 노년)
    let glasses = '';
    if (gender === 'male' && age === 'middle') {
      glasses = `
        <g>
          <rect x="88" y="138" width="54" height="40" rx="8" fill="#FFFFFF" fill-opacity="0.16" stroke="${INK}" stroke-width="6"/>
          <rect x="178" y="138" width="54" height="40" rx="8" fill="#FFFFFF" fill-opacity="0.16" stroke="${INK}" stroke-width="6"/>
          <line x1="142" y1="154" x2="178" y2="154" stroke="${INK}" stroke-width="6"/>
        </g>
      `;
    } else if (gender === 'female' && age === 'senior') {
      glasses = `
        <g>
          <circle cx="115" cy="158" r="24" fill="#FFFFFF" fill-opacity="0.15" stroke="#5B4636" stroke-width="4.5"/>
          <circle cx="205" cy="158" r="24" fill="#FFFFFF" fill-opacity="0.15" stroke="#5B4636" stroke-width="4.5"/>
          <path d="M139 156 Q160 150 181 156" fill="none" stroke="#5B4636" stroke-width="4"/>
        </g>
      `;
    }

    return `${bruiseLeftSvg}${bruiseRightSvg}${leftEye}${rightEye}${brows}${glasses}`;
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
          <!-- 립스틱 입술 -->
          <path d="M138 224 Q150 214 160 220 Q170 214 182 224 Q160 242 138 224 Z" fill="#E11D48" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
          <rect x="155" y="223" width="10" height="7" rx="2" fill="#FFFFFF" stroke="${INK}" stroke-width="2"/>
        </g>
      `;
    } else {
      mouth = `
        <g>
          <!-- 우스꽝스러운 뻐드렁니 입 -->
          <path d="M132 224 Q160 244 188 224 Q160 214 132 224 Z" fill="#7F1D1D" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          <rect x="148" y="220" width="11" height="12" rx="2" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/>
          <rect x="161" y="220" width="11" height="12" rx="2" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/>
        </g>
      `;
    }

    // 코 + 코피
    const nosebleed = (zoneHits.nose || 0) >= 5 || damagePct >= 50
      ? `<path d="M166 190 C168 202, 165 212, 169 216 C173 216, 174 202, 171 190 Z" fill="#DC2626" stroke="${INK}" stroke-width="2"/>`
      : '';
    const nose = `
      <path d="M156 170 C148 188, 174 196, 168 176" fill="#F29E74" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      ${nosebleed}
    `;

    // 포인트 점
    const mole = `<circle cx="192" cy="208" r="3.5" fill="${INK}"/>`;

    return `${wrinkles}${nose}${mouth}${mustache}${mole}`;
  }

  function renderDamageOverlays({ zoneHits, damagePct, isKO }) {
    const leftRed = (zoneHits.leftCheek || 0) >= 2 || damagePct >= 15;
    const rightRed = (zoneHits.rightCheek || 0) >= 2 || damagePct >= 15;
    const leftSwollen = (zoneHits.leftCheek || 0) >= 8 || damagePct >= 60;
    const rightSwollen = (zoneHits.rightCheek || 0) >= 8 || damagePct >= 60;
    const foreheadBandage = (zoneHits.forehead || 0) >= 3 || damagePct >= 25;
    const cheekBandage = (zoneHits.rightCheek || 0) >= 5 || (zoneHits.leftCheek || 0) >= 5;
    const headBump = (zoneHits.forehead || 0) >= 7 || damagePct >= 70;
    const dizzyStars = damagePct >= 75 || isKO;

    return `
      <!-- 볼 붉어짐 -->
      ${leftRed ? `<ellipse cx="98" cy="198" rx="22" ry="13" fill="#EF4444" opacity="0.42"/>` : ''}
      ${rightRed ? `<ellipse cx="222" cy="198" rx="22" ry="13" fill="#EF4444" opacity="0.42"/>` : ''}

      <!-- 볼 부어오름 -->
      ${leftSwollen ? `<path d="M62 184 C44 194, 48 224, 74 226" fill="#F8A58B" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>` : ''}
      ${rightSwollen ? `<path d="M258 184 C276 194, 272 224, 246 226" fill="#F8A58B" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>` : ''}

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

      <!-- 머리 혹 -->
      ${headBump ? `
        <path d="M126 60 C128 34, 156 34, 158 60" fill="#FCA5A5" stroke="${INK}" stroke-width="4.5"/>
        <path d="M138 44 L142 36 M148 46 L154 40" stroke="#EF4444" stroke-width="3" stroke-linecap="round"/>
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
    const { gender, age, zoneHits, damagePct, isKO, isTaunt } = state;
    const skin = SKIN_TONES[age] || SKIN_TONES.middle;
    const messy = damagePct >= 45 || isKO;

    return `
      <svg class="character-svg" viewBox="0 0 320 310" width="280" height="272" role="img" aria-label="타격 대상 캐릭터">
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

        <!-- 눈 / 안경 / 멍 -->
        ${renderEyes({ gender, age, zoneHits, damagePct, isKO, isTaunt })}

        <!-- 입 / 코 / 수염 / 주름 -->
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
