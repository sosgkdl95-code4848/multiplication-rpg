(function () {
  'use strict';

  window.MulRPG = window.MulRPG || {};

  const HERO_TIERS = [
    {
      tier: 1,
      minLevel: 1,
      title: '천공 견습 마도사',
      badge: 'Lv.1+',
      weapon: '바람의 별빛 완드',
      auraColor: '#38bdf8',
      svg: `
        <svg viewBox="0 0 140 140" class="sprite-svg">
          <defs>
            <radialGradient id="aura1" cx="50%" cy="55%" r="48%">
              <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.55"/>
              <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="70" cy="72" r="54" fill="url(#aura1)"/>
          <!-- Sky Wings -->
          <path d="M46 78 Q16 58 22 92 Q36 96 48 90 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2"/>
          <path d="M94 78 Q124 58 118 92 Q104 96 92 90 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2"/>
          <!-- Wand -->
          <line x1="102" y1="92" x2="122" y2="46" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>
          <polygon points="122,34 126,43 135,44 128,50 130,59 122,54 114,59 116,50 109,44 118,43" fill="#facc15"/>
          <!-- Robe -->
          <path d="M46 78 L94 78 L102 116 L38 116 Z" fill="#2563eb" stroke="#1e3a8a" stroke-width="2.5"/>
          <path d="M62 78 L78 78 L82 116 L58 116 Z" fill="#7dd3fc"/>
          <!-- Head -->
          <circle cx="70" cy="60" r="21" fill="#fde68a" stroke="#92400e" stroke-width="2"/>
          <circle cx="63" cy="61" r="3.2" fill="#1e293b"/>
          <circle cx="77" cy="61" r="3.2" fill="#1e293b"/>
          <path d="M64 69 Q70 74 76 69" fill="none" stroke="#92400e" stroke-width="2.5" stroke-linecap="round"/>
          <!-- Wizard Hat -->
          <path d="M36 48 Q70 38 104 48 L72 10 Z" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="2.5"/>
          <ellipse cx="70" cy="48" rx="36" ry="7" fill="#2563eb" stroke="#1e3a8a" stroke-width="2"/>
          <circle cx="72" cy="32" r="4" fill="#fde047"/>
        </svg>`
    },
    {
      tier: 2,
      minLevel: 3,
      title: '천공 자릿값 나이트',
      badge: 'Lv.3+',
      weapon: '×10 창공의 방패와 검',
      auraColor: '#34d399',
      svg: `
        <svg viewBox="0 0 140 140" class="sprite-svg">
          <defs>
            <radialGradient id="aura2" cx="50%" cy="55%" r="48%">
              <stop offset="0%" stop-color="#34d399" stop-opacity="0.55"/>
              <stop offset="100%" stop-color="#34d399" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="70" cy="72" r="54" fill="url(#aura2)"/>
          <path d="M44 74 Q10 48 18 90 Q34 96 48 90 Z" fill="#a7f3d0" stroke="#10b981" stroke-width="2"/>
          <path d="M96 74 Q130 48 122 90 Q106 96 92 90 Z" fill="#a7f3d0" stroke="#10b981" stroke-width="2"/>
          <rect x="108" y="38" width="7" height="44" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>
          <rect x="101" y="78" width="21" height="6" rx="2" fill="#f59e0b"/>
          <rect x="48" y="74" width="44" height="42" rx="8" fill="#94a3b8" stroke="#334155" stroke-width="2.5"/>
          <path d="M70 78 L70 112 M56 92 L84 92" stroke="#facc15" stroke-width="3"/>
          <circle cx="70" cy="56" r="21" fill="#fde68a" stroke="#475569" stroke-width="2"/>
          <path d="M48 52 Q70 26 92 52 L92 42 Q70 18 48 42 Z" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/>
          <circle cx="63" cy="58" r="3.2" fill="#1e293b"/>
          <circle cx="77" cy="58" r="3.2" fill="#1e293b"/>
          <path d="M64 66 Q70 71 76 66" fill="none" stroke="#78350f" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M26 74 L52 74 L52 94 Q39 110 26 94 Z" fill="#10b981" stroke="#fef08a" stroke-width="2.5"/>
          <text x="39" y="92" font-size="11" font-weight="900" fill="#ffffff" text-anchor="middle">×10</text>
        </svg>`
    },
    {
      tier: 3,
      minLevel: 5,
      title: '태양익 발키리 수호자',
      badge: 'Lv.5+',
      weapon: '태양광의 할버드',
      auraColor: '#fbbf24',
      svg: `
        <svg viewBox="0 0 140 140" class="sprite-svg">
          <defs>
            <radialGradient id="aura3" cx="50%" cy="55%" r="50%">
              <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.6"/>
              <stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="70" cy="72" r="56" fill="url(#aura3)"/>
          <path d="M44 74 Q6 40 16 92 Q34 98 48 90 Z" fill="#fef08a" stroke="#f59e0b" stroke-width="2.5"/>
          <path d="M96 74 Q134 40 124 92 Q106 98 92 90 Z" fill="#fef08a" stroke="#f59e0b" stroke-width="2.5"/>
          <line x1="112" y1="20" x2="112" y2="116" stroke="#78350f" stroke-width="5"/>
          <path d="M112 22 L132 34 L112 48 Z" fill="#fde047" stroke="#b45309" stroke-width="2"/>
          <rect x="46" y="72" width="48" height="44" rx="9" fill="#f59e0b" stroke="#92400e" stroke-width="2.5"/>
          <polygon points="70,78 78,92 70,106 62,92" fill="#fef08a"/>
          <circle cx="70" cy="54" r="21" fill="#fde68a" stroke="#92400e" stroke-width="2"/>
          <polygon points="48,44 58,26 70,38 82,26 92,44" fill="#facc15" stroke="#92400e" stroke-width="2"/>
          <circle cx="63" cy="56" r="3.3" fill="#1e293b"/>
          <circle cx="77" cy="56" r="3.3" fill="#1e293b"/>
          <path d="M63 65 Q70 70 77 65" fill="none" stroke="#92400e" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`
    },
    {
      tier: 4,
      minLevel: 8,
      title: '창공 뇌전 아크메이지',
      badge: 'Lv.8+',
      weapon: '천둥의 쌍오브',
      auraColor: '#a855f7',
      svg: `
        <svg viewBox="0 0 140 140" class="sprite-svg">
          <defs>
            <radialGradient id="aura4" cx="50%" cy="55%" r="52%">
              <stop offset="0%" stop-color="#a855f7" stop-opacity="0.6"/>
              <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="70" cy="70" r="58" fill="url(#aura4)"/>
          <circle cx="22" cy="60" r="10" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2.5"/>
          <circle cx="118" cy="60" r="10" fill="#facc15" stroke="#fef9c3" stroke-width="2.5"/>
          <path d="M40 72 L100 72 L112 116 L28 116 Z" fill="#6b21a8" stroke="#3b0764" stroke-width="2.5"/>
          <path d="M58 72 L82 72 L88 116 L52 116 Z" fill="#c084fc"/>
          <circle cx="70" cy="54" r="21" fill="#fde68a" stroke="#581c87" stroke-width="2"/>
          <path d="M42 44 L70 10 L98 44 Z" fill="#7e22ce" stroke="#facc15" stroke-width="2.5"/>
          <circle cx="63" cy="56" r="3.4" fill="#3b0764"/>
          <circle cx="77" cy="56" r="3.4" fill="#3b0764"/>
          <path d="M64 65 Q70 70 76 65" fill="none" stroke="#581c87" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`
    },
    {
      tier: 5,
      minLevel: 12,
      title: '성운의 천공 대현자',
      badge: 'Lv.12+',
      weapon: '아스트랄 크리스탈',
      auraColor: '#38bdf8',
      svg: `
        <svg viewBox="0 0 140 140" class="sprite-svg">
          <defs>
            <radialGradient id="aura5" cx="50%" cy="52%" r="54%">
              <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.65"/>
              <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="70" cy="70" r="60" fill="url(#aura5)"/>
          <path d="M46 76 Q8 42 16 92 Q32 100 48 94 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.5"/>
          <path d="M94 76 Q132 42 124 92 Q108 100 92 94 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.5"/>
          <path d="M42 72 L98 72 L110 116 L30 116 Z" fill="#0284c7" stroke="#bae6fd" stroke-width="2.5"/>
          <polygon points="118,32 128,48 118,64 108,48" fill="#fde047" stroke="#ffffff" stroke-width="2"/>
          <circle cx="70" cy="54" r="21" fill="#fde68a" stroke="#0369a1" stroke-width="2"/>
          <polygon points="48,42 60,20 70,34 80,20 92,42" fill="#bae6fd" stroke="#0284c7" stroke-width="2"/>
          <circle cx="63" cy="56" r="3.4" fill="#0c4a6e"/>
          <circle cx="77" cy="56" r="3.4" fill="#0c4a6e"/>
          <path d="M63 65 Q70 70 77 65" fill="none" stroke="#0369a1" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`
    },
    {
      tier: 6,
      minLevel: 15,
      title: '천공의 지배자 · 곱셈신',
      badge: 'Lv.15 MAX',
      weapon: '천공 성광검',
      auraColor: '#f43f5e',
      svg: `
        <svg viewBox="0 0 140 140" class="sprite-svg">
          <defs>
            <radialGradient id="aura6" cx="50%" cy="50%" r="56%">
              <stop offset="0%" stop-color="#facc15" stop-opacity="0.75"/>
              <stop offset="60%" stop-color="#f43f5e" stop-opacity="0.35"/>
              <stop offset="100%" stop-color="#f43f5e" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="70" cy="68" r="62" fill="url(#aura6)"/>
          <path d="M46 76 Q4 32 16 94 Q32 102 48 94 Z" fill="#fb7185" stroke="#fde047" stroke-width="2.5"/>
          <path d="M94 76 Q136 32 124 94 Q108 102 92 94 Z" fill="#fb7185" stroke="#fde047" stroke-width="2.5"/>
          <path d="M40 72 L100 72 L112 116 L28 116 Z" fill="#be123c" stroke="#fde047" stroke-width="2.5"/>
          <polygon points="118,16 125,28 123,84 113,84 111,28" fill="#fef08a" stroke="#f59e0b" stroke-width="2"/>
          <rect x="106" y="82" width="24" height="6" rx="2" fill="#f43f5e"/>
          <circle cx="70" cy="54" r="21" fill="#fde68a" stroke="#881337" stroke-width="2"/>
          <polygon points="44,42 54,16 64,34 70,12 76,34 86,16 96,42" fill="#facc15" stroke="#be123c" stroke-width="2"/>
          <circle cx="63" cy="56" r="3.5" fill="#881337"/>
          <circle cx="77" cy="56" r="3.5" fill="#881337"/>
          <path d="M62 65 Q70 71 78 65" fill="none" stroke="#881337" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`
    }
  ];

  const MONSTER_SVGS = {
    slime: `
      <svg viewBox="0 0 140 140" class="sprite-svg">
        <path d="M28 74 Q6 50 14 82 Q24 88 34 82 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2"/>
        <path d="M112 74 Q134 50 126 82 Q116 88 106 82 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2"/>
        <path d="M28 100 Q26 48 70 46 Q114 48 112 100 Q112 112 70 112 Q28 112 28 100 Z" fill="#34d399" stroke="#047857" stroke-width="3"/>
        <ellipse cx="52" cy="66" rx="10" ry="6" fill="#a7f3d0" opacity="0.75"/>
        <circle cx="55" cy="82" r="5.5" fill="#064e3b"/>
        <circle cx="85" cy="82" r="5.5" fill="#064e3b"/>
        <path d="M60 95 Q70 102 80 95" fill="none" stroke="#064e3b" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
    goblin: `
      <svg viewBox="0 0 140 140" class="sprite-svg">
        <path d="M42 82 L10 56 L22 94 Z" fill="#a855f7" stroke="#581c87" stroke-width="2"/>
        <path d="M98 82 L130 56 L118 94 Z" fill="#a855f7" stroke="#581c87" stroke-width="2"/>
        <polygon points="18,52 44,48 38,68" fill="#65a30d" stroke="#365314" stroke-width="2.5"/>
        <polygon points="122,52 96,48 102,68" fill="#65a30d" stroke="#365314" stroke-width="2.5"/>
        <rect x="46" y="78" width="48" height="36" rx="8" fill="#78350f" stroke="#451a03" stroke-width="2.5"/>
        <circle cx="70" cy="58" r="25" fill="#84cc16" stroke="#365314" stroke-width="2.5"/>
        <circle cx="59" cy="56" r="5" fill="#fef08a"/><circle cx="59" cy="56" r="2.5" fill="#dc2626"/>
        <circle cx="81" cy="56" r="5" fill="#fef08a"/><circle cx="81" cy="56" r="2.5" fill="#dc2626"/>
        <path d="M56 71 L84 71" stroke="#365314" stroke-width="3"/>
      </svg>`,
    orc: `
      <svg viewBox="0 0 140 140" class="sprite-svg">
        <path d="M36 74 L8 46 L18 92 Z" fill="#64748b" stroke="#1e293b" stroke-width="2.5"/>
        <path d="M104 74 L132 46 L122 92 Z" fill="#64748b" stroke="#1e293b" stroke-width="2.5"/>
        <rect x="36" y="68" width="68" height="46" rx="10" fill="#475569" stroke="#1e293b" stroke-width="3"/>
        <circle cx="70" cy="50" r="25" fill="#4d7c0f" stroke="#1a2e05" stroke-width="3"/>
        <path d="M44 38 L96 38 L90 24 L50 24 Z" fill="#94a3b8" stroke="#1e293b" stroke-width="2.5"/>
        <circle cx="60" cy="49" r="4" fill="#ef4444"/>
        <circle cx="80" cy="49" r="4" fill="#ef4444"/>
        <polygon points="55,64 59,54 63,64" fill="#fef9c3"/>
        <polygon points="77,64 81,54 85,64" fill="#fef9c3"/>
      </svg>`,
    golem: `
      <svg viewBox="0 0 140 140" class="sprite-svg">
        <polygon points="32,112 24,58 50,32 90,32 116,58 108,112" fill="#38bdf8" stroke="#0369a1" stroke-width="3"/>
        <polygon points="50,32 70,18 90,32 70,50" fill="#bae6fd"/>
        <rect x="52" y="54" width="12" height="7" rx="2" fill="#fde047"/>
        <rect x="76" y="54" width="12" height="7" rx="2" fill="#fde047"/>
        <path d="M46 84 L94 84" stroke="#0c4a6e" stroke-width="4"/>
      </svg>`,
    wyvern: `
      <svg viewBox="0 0 140 140" class="sprite-svg">
        <path d="M48 68 L6 26 L16 84 L48 88 Z" fill="#f97316" stroke="#9a3412" stroke-width="2.5"/>
        <path d="M92 68 L134 26 L124 84 L92 88 Z" fill="#f97316" stroke="#9a3412" stroke-width="2.5"/>
        <ellipse cx="70" cy="82" rx="26" ry="30" fill="#ea580c" stroke="#7c2d12" stroke-width="2.5"/>
        <circle cx="70" cy="44" r="22" fill="#f97316" stroke="#7c2d12" stroke-width="2.5"/>
        <polygon points="54,28 48,10 62,24" fill="#fde047"/>
        <polygon points="86,28 92,10 78,24" fill="#fde047"/>
        <circle cx="62" cy="42" r="4" fill="#fef08a"/>
        <circle cx="78" cy="42" r="4" fill="#fef08a"/>
      </svg>`,
    darkknight: `
      <svg viewBox="0 0 140 140" class="sprite-svg">
        <path d="M42 70 L6 34 L18 96 Z" fill="#4c1d95" stroke="#a855f7" stroke-width="2"/>
        <path d="M98 70 L134 34 L122 96 Z" fill="#4c1d95" stroke="#a855f7" stroke-width="2"/>
        <rect x="44" y="64" width="52" height="48" rx="8" fill="#1e293b" stroke="#a855f7" stroke-width="2.5"/>
        <polygon points="46,52 50,22 70,34 90,22 94,52" fill="#0f172a" stroke="#c084fc" stroke-width="2.5"/>
        <rect x="54" y="40" width="11" height="5" fill="#f43f5e"/>
        <rect x="75" y="40" width="11" height="5" fill="#f43f5e"/>
        <polygon points="116,18 124,32 122,94 110,94 108,32" fill="#c084fc" stroke="#f3e8ff" stroke-width="2"/>
      </svg>`,
    hydra: `
      <svg viewBox="0 0 140 140" class="sprite-svg">
        <ellipse cx="70" cy="94" rx="34" ry="22" fill="#0f766e" stroke="#134e4a" stroke-width="3"/>
        <path d="M52 80 Q30 54 34 34" fill="none" stroke="#0d9488" stroke-width="12" stroke-linecap="round"/>
        <circle cx="34" cy="32" r="13" fill="#14b8a6" stroke="#134e4a" stroke-width="2.5"/>
        <circle cx="30" cy="30" r="3" fill="#fde047"/>
        <path d="M70 76 L70 24" fill="none" stroke="#0d9488" stroke-width="13" stroke-linecap="round"/>
        <circle cx="70" cy="22" r="15" fill="#14b8a6" stroke="#134e4a" stroke-width="2.5"/>
        <circle cx="65" cy="20" r="3.2" fill="#ef4444"/><circle cx="75" cy="20" r="3.2" fill="#ef4444"/>
        <path d="M88 80 Q110 54 106 34" fill="none" stroke="#0d9488" stroke-width="12" stroke-linecap="round"/>
        <circle cx="106" cy="32" r="13" fill="#14b8a6" stroke="#134e4a" stroke-width="2.5"/>
        <circle cx="102" cy="30" r="3" fill="#fde047"/>
      </svg>`,
    dragon: `
      <svg viewBox="0 0 140 140" class="sprite-svg">
        <defs>
          <radialGradient id="bossGlow" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.6"/>
            <stop offset="100%" stop-color="#f43f5e" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="70" cy="66" r="62" fill="url(#bossGlow)"/>
        <path d="M46 68 L2 16 L14 86 L48 92 Z" fill="#be123c" stroke="#fda4af" stroke-width="2.5"/>
        <path d="M94 68 L138 16 L126 86 L92 92 Z" fill="#be123c" stroke="#fda4af" stroke-width="2.5"/>
        <ellipse cx="70" cy="84" rx="30" ry="30" fill="#881337" stroke="#facc15" stroke-width="2.5"/>
        <polygon points="56,70 84,70 78,108 62,108" fill="#fde047" opacity="0.85"/>
        <circle cx="70" cy="40" r="24" fill="#9f1239" stroke="#facc15" stroke-width="2.5"/>
        <polygon points="50,24 38,4 60,18" fill="#facc15"/>
        <polygon points="90,24 102,4 80,18" fill="#facc15"/>
        <circle cx="60" cy="38" r="4.5" fill="#fde047"/>
        <circle cx="80" cy="38" r="4.5" fill="#fde047"/>
      </svg>`
  };

  const STAGES = [
    {
      id: 1,
      name: '천공 1섬 · 푸른 바람 부유섬',
      subtitle: '2자리 × 2자리 (입문)',
      digitsA: 2,
      digitsB: 2,
      carryMode: 'light',
      monsterKey: 'slime',
      monsterName: '날개 달린 천공 슬라임',
      monsterHp: 280,
      attackIntervalSec: 13,
      monsterAtkDmg: 12,
      xpReward: 95,
      bgTheme: 'sky-meadow'
    },
    {
      id: 2,
      name: '천공 2섬 · 노을빛 구름 협곡',
      subtitle: '2자리 × 2자리 (받아올림)',
      digitsA: 2,
      digitsB: 2,
      carryMode: 'normal',
      monsterKey: 'goblin',
      monsterName: '박쥐날개 천공 고블린',
      monsterHp: 350,
      attackIntervalSec: 13,
      monsterAtkDmg: 13,
      xpReward: 135,
      bgTheme: 'sky-sunset'
    },
    {
      id: 3,
      name: '천공 3섬 · 뇌운의 강철 요새',
      subtitle: '3자리 × 2자리',
      digitsA: 3,
      digitsB: 2,
      carryMode: 'normal',
      monsterKey: 'orc',
      monsterName: '천공 강철 오크',
      monsterHp: 290,
      attackIntervalSec: 16,
      monsterAtkDmg: 14,
      xpReward: 185,
      bgTheme: 'sky-storm'
    },
    {
      id: 4,
      name: '천공 4섬 · 오로라 빙하 신전',
      subtitle: '3자리 × 3자리 (두 칸 밀기!)',
      digitsA: 3,
      digitsB: 3,
      carryMode: 'normal',
      monsterKey: 'golem',
      monsterName: '부유 빙하 골렘',
      monsterHp: 360,
      attackIntervalSec: 18,
      monsterAtkDmg: 14,
      xpReward: 260,
      bgTheme: 'sky-aurora'
    },
    {
      id: 5,
      name: '천공 5섬 · 붉은 하늘 화산섬',
      subtitle: '4자리 × 3자리',
      digitsA: 4,
      digitsB: 3,
      carryMode: 'normal',
      monsterKey: 'wyvern',
      monsterName: '천공 화염 와이번',
      monsterHp: 440,
      attackIntervalSec: 20,
      monsterAtkDmg: 15,
      xpReward: 340,
      bgTheme: 'sky-volcano'
    },
    {
      id: 6,
      name: '천공 6섬 · 개기일식 공중성채',
      subtitle: '4자리 × 4자리 (세 칸 밀기!)',
      digitsA: 4,
      digitsB: 4,
      carryMode: 'normal',
      monsterKey: 'darkknight',
      monsterName: '암흑 천공 나이트',
      monsterHp: 530,
      attackIntervalSec: 22,
      monsterAtkDmg: 16,
      xpReward: 430,
      bgTheme: 'sky-eclipse'
    },
    {
      id: 7,
      name: '천공 7섬 · 고대 성운 회랑',
      subtitle: '5자리 × 4자리',
      digitsA: 5,
      digitsB: 4,
      carryMode: 'hard',
      monsterKey: 'hydra',
      monsterName: '성운 삼두 히드라',
      monsterHp: 640,
      attackIntervalSec: 24,
      monsterAtkDmg: 16,
      xpReward: 560,
      bgTheme: 'sky-nebula'
    },
    {
      id: 8,
      name: '천공 8섬 · 차원의 천공왕좌 (최종보스)',
      subtitle: '5자리 × 5자리 (네 칸 밀기 마스터!)',
      digitsA: 5,
      digitsB: 5,
      carryMode: 'hard',
      monsterKey: 'dragon',
      monsterName: '천공 마왕 드래곤',
      monsterHp: 800,
      attackIntervalSec: 26,
      monsterAtkDmg: 18,
      xpReward: 800,
      bgTheme: 'sky-cosmos'
    }
  ];

  // Interactive Sky Battle Skills triggered by solving problems!
  const PLAYER_SKILLS = [
    {
      id: 'skyBurst',
      keyHint: 'Q',
      name: '천공 화염 버스트',
      icon: '🔥',
      cost: 1,
      baseDmg: 105,
      stunSec: 0,
      healHp: 0,
      desc: '태양 화염 광선 포격'
    },
    {
      id: 'thunderStrike',
      keyHint: 'W',
      name: '뇌전 낙뢰 베기',
      icon: '⚡',
      cost: 2,
      baseDmg: 215,
      stunSec: 5,
      healHp: 0,
      desc: '강력 낙뢰 + 5초 기절'
    },
    {
      id: 'starMeteor',
      keyHint: 'E',
      name: '성광 메테오',
      icon: '☄️',
      cost: 3,
      baseDmg: 350,
      stunSec: 3,
      healHp: 25,
      desc: '운석 폭격 + 체력 25 회복'
    }
  ];

  function getHeroTierForLevel(level) {
    let chosen = HERO_TIERS[0];
    for (let i = 0; i < HERO_TIERS.length; i++) {
      if (level >= HERO_TIERS[i].minLevel) {
        chosen = HERO_TIERS[i];
      }
    }
    return chosen;
  }

  function buildCustomStage(digitsA, digitsB, customPair) {
    const dA = customPair ? String(customPair.a).length : Math.max(2, Math.min(5, Number(digitsA) || 2));
    const dB = customPair ? String(customPair.b).length : Math.max(2, Math.min(5, Number(digitsB) || 2));
    const complexity = dA * dB;
    let monsterKey = 'slime';
    let bgTheme = 'sky-meadow';
    if (complexity >= 25) {
      monsterKey = 'dragon';
      bgTheme = 'sky-cosmos';
    } else if (complexity >= 20) {
      monsterKey = 'hydra';
      bgTheme = 'sky-nebula';
    } else if (complexity >= 16) {
      monsterKey = 'darkknight';
      bgTheme = 'sky-eclipse';
    } else if (complexity >= 12) {
      monsterKey = 'wyvern';
      bgTheme = 'sky-volcano';
    } else if (complexity >= 9) {
      monsterKey = 'golem';
      bgTheme = 'sky-aurora';
    } else if (complexity >= 6) {
      monsterKey = 'orc';
      bgTheme = 'sky-storm';
    } else {
      monsterKey = 'goblin';
      bgTheme = 'sky-sunset';
    }

    return {
      id: 0,
      isCustom: true,
      customPair: customPair || null,
      name: customPair ? `직접 출제 (${customPair.a} × ${customPair.b})` : `천공 자유전 (${dA}자리 × ${dB}자리)`,
      subtitle: `${dA}자리 × ${dB}자리 집중 훈련`,
      digitsA: dA,
      digitsB: dB,
      carryMode: 'normal',
      monsterKey,
      monsterName: customPair ? '천공 환영 수호병' : `${dA}×${dB} 천공 수호수`,
      monsterHp: 180 + complexity * 30,
      attackIntervalSec: Math.min(28, 9 + (dA + dB) * 1.8),
      monsterAtkDmg: 12 + Math.floor(complexity / 7),
      xpReward: 65 + complexity * 25,
      bgTheme
    };
  }

  window.MulRPG.GameData = {
    HERO_TIERS,
    MONSTER_SVGS,
    STAGES,
    PLAYER_SKILLS,
    getHeroTierForLevel,
    buildCustomStage
  };
})();
