(function () {
  'use strict';

  window.MulRPG = window.MulRPG || {};

  function createBattleRenderer(elements) {
    const {
      arenaEl,
      skyCanvasEl,
      heroSpriteEl,
      monsterSpriteEl,
      heroNameEl,
      heroLevelBadgeEl,
      heroHpFillEl,
      heroHpTextEl,
      xpFillEl,
      xpTextEl,
      monsterNameEl,
      monsterHpFillEl,
      monsterHpTextEl,
      monsterChargeFillEl,
      monsterChargeTextEl,
      comboBadgeEl,
      skillBannerEl,
      fxLayerEl,
      skillDockEl,
      energyOrbsEl
    } = elements;

    const skyVfx = window.MulRPG.createSkyVfxEngine(skyCanvasEl);

    function renderSprites(level, monsterKey, bgTheme) {
      const heroTier = window.MulRPG.GameData.getHeroTierForLevel(level);
      heroSpriteEl.classList.remove('anim-hero-dead', 'anim-hero-hit');
      heroSpriteEl.innerHTML = heroTier.svg;
      monsterSpriteEl.classList.remove('anim-monster-defeat', 'anim-monster-hit', 'monster-stunned');
      monsterSpriteEl.innerHTML =
        window.MulRPG.GameData.MONSTER_SVGS[monsterKey] || window.MulRPG.GameData.MONSTER_SVGS.slime;
      arenaEl.setAttribute('data-theme', bgTheme || 'sky-meadow');
      skyVfx.setTheme(bgTheme || 'sky-meadow');
      heroNameEl.textContent = heroTier.title;
      heroLevelBadgeEl.textContent = `Lv.${level}`;
    }

    function updateHud(hud) {
      const heroTier = window.MulRPG.GameData.getHeroTierForLevel(hud.level);
      heroNameEl.textContent = heroTier.title;
      heroLevelBadgeEl.textContent = `Lv.${hud.level}`;

      // Hero HP Bar
      const heroHpPct = Math.max(0, Math.min(100, Math.round((hud.heroHp / Math.max(1, hud.heroMaxHp)) * 100)));
      heroHpFillEl.style.width = heroHpPct + '%';
      heroHpFillEl.classList.toggle('hp-low', heroHpPct <= 30);
      heroHpFillEl.classList.toggle('hp-mid', heroHpPct > 30 && heroHpPct <= 60);
      heroHpTextEl.textContent = `❤️ 내 체력 ${Math.max(0, Math.ceil(hud.heroHp))} / ${hud.heroMaxHp}`;

      // Hero XP Bar
      const xpPct = Math.min(100, Math.round((hud.xp / Math.max(1, hud.nextXp)) * 100));
      xpFillEl.style.width = xpPct + '%';
      xpTextEl.textContent = `XP ${hud.xp} / ${hud.nextXp}`;

      // Monster HP Bar
      monsterNameEl.textContent =
        hud.wave > 1 ? `${hud.monsterName} (W${hud.wave})` : hud.monsterName;
      const mHpPct = Math.max(0, Math.min(100, Math.round((hud.monsterHp / Math.max(1, hud.monsterMaxHp)) * 100)));
      monsterHpFillEl.style.width = mHpPct + '%';
      monsterHpTextEl.textContent = `👾 HP ${Math.max(0, Math.ceil(hud.monsterHp))} / ${hud.monsterMaxHp}`;

      // Monster Time-Attack Charge Bar!
      monsterSpriteEl.classList.toggle('monster-stunned', hud.monsterStunLeft > 0);
      if (hud.isPractice) {
        monsterChargeFillEl.style.width = '0%';
        monsterChargeFillEl.classList.remove('charge-imminent', 'charge-stunned');
        monsterChargeTextEl.textContent = '🌿 연습 모드 (시간 공격 없음)';
      } else if (hud.monsterStunLeft > 0) {
        monsterChargeFillEl.style.width = '100%';
        monsterChargeFillEl.classList.remove('charge-imminent');
        monsterChargeFillEl.classList.add('charge-stunned');
        monsterChargeTextEl.textContent = `💫 몬스터 기절 중! (${hud.monsterStunLeft.toFixed(1)}초)`;
      } else {
        const cPct = Math.max(0, Math.min(100, hud.monsterCharge));
        monsterChargeFillEl.style.width = cPct + '%';
        monsterChargeFillEl.classList.remove('charge-stunned');
        monsterChargeFillEl.classList.toggle('charge-imminent', cPct >= 75);
        const secRemain = Math.max(
          0,
          ((100 - cPct) / 100) * (hud.attackIntervalSec || 14)
        ).toFixed(1);
        monsterChargeTextEl.textContent =
          cPct >= 75
            ? `⚠️ 공격 임박! (${secRemain}초)`
            : `⏱ 몬스터 공격까지 ${secRemain}초`;
      }

      skyVfx.setCombatState({
        monsterCharge: hud.monsterCharge || 0,
        monsterStunned: hud.monsterStunLeft > 0,
        heroLowHp: heroHpPct <= 30
      });

      if (hud.combo >= 2) {
        comboBadgeEl.hidden = false;
        comboBadgeEl.textContent = `🔥 ${hud.combo} COMBO!`;
      } else {
        comboBadgeEl.hidden = true;
      }

      renderSkillDock(hud.skillEnergy, hud.heroHp <= 0);
    }

    function renderSkillDock(skillEnergy, disabled) {
      if (!skillDockEl) return;
      if (energyOrbsEl) {
        let orbsHtml = '<span class="orb-title">⚡ 천공 에너지</span>';
        for (let i = 1; i <= 3; i++) {
          orbsHtml += `<span class="energy-orb ${skillEnergy >= i ? 'orb-filled' : ''}">★</span>`;
        }
        orbsHtml += `<span class="orb-count">${skillEnergy} / 3</span>`;
        energyOrbsEl.innerHTML = orbsHtml;
      }

      const buttons = skillDockEl.querySelectorAll('[data-skill-id]');
      buttons.forEach(function (btn) {
        const cost = Number(btn.getAttribute('data-cost') || 1);
        const ready = !disabled && skillEnergy >= cost;
        btn.disabled = !ready;
        btn.classList.toggle('skill-btn-ready', ready);
        btn.classList.toggle('skill-btn-locked', !ready);
      });
    }

    function spawnFloatingText(text, targetSide, extraClass) {
      const sideCls = targetSide === 'hero' ? 'pop-hero' : 'pop-monster';
      const activeSameSide = fxLayerEl.querySelectorAll('.' + sideCls).length;
      const pop = document.createElement('div');
      pop.className = 'floating-pop ' + sideCls + ' ' + (extraClass || '');
      pop.style.marginTop = activeSameSide * 26 + 'px';
      pop.textContent = text;
      fxLayerEl.appendChild(pop);
      setTimeout(function () {
        if (pop.parentNode) pop.parentNode.removeChild(pop);
      }, 1150);
    }

    function showSkillBanner(icon, title, subtitle) {
      skillBannerEl.innerHTML = `<span class="skill-icon">${icon}</span> <strong>${title}</strong> <span>${subtitle || ''}</span>`;
      skillBannerEl.classList.remove('banner-active');
      void skillBannerEl.offsetWidth;
      skillBannerEl.classList.add('banner-active');
    }

    function playRowBasicShot(damage, pushback) {
      heroSpriteEl.classList.remove('anim-hero-attack');
      void heroSpriteEl.offsetWidth;
      heroSpriteEl.classList.add('anim-hero-attack');
      skyVfx.playBasicShot();

      showSkillBanner('✨', '천공 견제탄!', `-${damage} DMG · 몬스터 공격 지연!`);
      setTimeout(function () {
        monsterSpriteEl.classList.remove('anim-monster-hit');
        void monsterSpriteEl.offsetWidth;
        monsterSpriteEl.classList.add('anim-monster-hit');
        spawnFloatingText(`-${damage}`, 'monster', 'pop-dmg');
        if (pushback) {
          spawnFloatingText('⏱ 공격 지연!', 'monster', 'pop-bonus');
        }
      }, 200);
    }

    function playPlayerSkillCast(skill, damage, extra) {
      const opts = extra || {};
      heroSpriteEl.classList.remove('anim-hero-attack');
      void heroSpriteEl.offsetWidth;
      heroSpriteEl.classList.add('anim-hero-attack');

      if (skill.id === 'skyBurst') {
        skyVfx.playSkyBurst();
      } else if (skill.id === 'thunderStrike') {
        skyVfx.playThunderStrike();
      } else {
        skyVfx.playStarMeteor();
      }

      showSkillBanner(skill.icon, skill.name, `폭발! -${damage} DMG!`);

      setTimeout(function () {
        monsterSpriteEl.classList.remove('anim-monster-hit');
        void monsterSpriteEl.offsetWidth;
        monsterSpriteEl.classList.add('anim-monster-hit');

        arenaEl.classList.remove('arena-shake');
        void arenaEl.offsetWidth;
        arenaEl.classList.add('arena-shake');

        spawnFloatingText(`SKILL! -${damage}`, 'monster', 'pop-crit');
        if (opts.stunSec && opts.stunSec > 0) {
          spawnFloatingText(`💫 ${opts.stunSec}초 기절!`, 'monster', 'pop-bonus');
        }
        if (opts.healed && opts.healed > 0) {
          spawnFloatingText(`💚 +${opts.healed} HP 회복!`, 'hero', 'pop-bonus');
        }
      }, 240);
    }

    function playMonsterAttackHero(dmg, reasonText) {
      monsterSpriteEl.classList.remove('anim-monster-attack');
      void monsterSpriteEl.offsetWidth;
      monsterSpriteEl.classList.add('anim-monster-attack');
      skyVfx.playMonsterAttack();

      showSkillBanner('👾', reasonText || '몬스터의 공격!', `내 체력 -${dmg} HP!`);

      setTimeout(function () {
        heroSpriteEl.classList.remove('anim-hero-hit');
        void heroSpriteEl.offsetWidth;
        heroSpriteEl.classList.add('anim-hero-hit');

        arenaEl.classList.remove('arena-shake');
        void arenaEl.offsetWidth;
        arenaEl.classList.add('arena-shake');

        spawnFloatingText(`💥 -${dmg} HP`, 'hero', 'pop-warn');
      }, 210);
    }

    function playHeroDeath() {
      heroSpriteEl.classList.add('anim-hero-dead');
      showSkillBanner('💀', '캐릭터가 쓰러졌습니다!', '체력이 0이 되었어요...');
      spawnFloatingText('💀 쓰러짐...', 'hero', 'pop-warn');
    }

    function playMonsterDefeat() {
      monsterSpriteEl.classList.remove('anim-monster-defeat');
      void monsterSpriteEl.offsetWidth;
      monsterSpriteEl.classList.add('anim-monster-defeat');
    }

    function playLevelUp(newLevel) {
      const heroTier = window.MulRPG.GameData.getHeroTierForLevel(newLevel);
      heroSpriteEl.innerHTML = heroTier.svg;
      heroSpriteEl.classList.remove('anim-hero-levelup');
      void heroSpriteEl.offsetWidth;
      heroSpriteEl.classList.add('anim-hero-levelup');
      spawnFloatingText(`🎉 LEVEL UP! Lv.${newLevel}`, 'hero', 'pop-levelup');
      showSkillBanner('👑', `레벨 업! Lv.${newLevel}`, heroTier.title);
    }

    return {
      renderSprites,
      updateHud,
      playRowBasicShot,
      playPlayerSkillCast,
      playMonsterAttackHero,
      playHeroDeath,
      playMonsterDefeat,
      playLevelUp,
      spawnFloatingText,
      showSkillBanner
    };
  }

  window.MulRPG.createBattleRenderer = createBattleRenderer;
})();
