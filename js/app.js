(function () {
  'use strict';

  const MathEngine = window.MulRPG.MathEngine;
  const Storage = window.MulRPG.Storage;
  const Sound = window.MulRPG.Sound;
  const GameData = window.MulRPG.GameData;

  let saveData = Storage.loadSave();
  Sound.setMuted(saveData.settings.muted);

  let currentDifficulty = 'beginner'; // 'beginner' | 'intermediate' | 'advanced'
  let currentPlayMode = 'battle'; // 'battle' | 'practice'
  let activeStage = GameData.STAGES[0];
  let overrideAtkIntervalSec = null; // Optional URL override for testing (?atkSec=...)

  let session = null;
  let battleTickInterval = null;
  let deferredPwaPrompt = null;

  const elScreenHome = document.getElementById('screen-home');
  const elScreenGame = document.getElementById('screen-game');
  const elModalResult = document.getElementById('modal-result');
  const elResultCard = document.getElementById('result-modal-card');
  const elModalCodex = document.getElementById('modal-codex');
  const elGlobalToast = document.getElementById('global-toast');

  const battleRenderer = window.MulRPG.createBattleRenderer({
    arenaEl: document.getElementById('arena-stage'),
    skyCanvasEl: document.getElementById('sky-vfx-canvas'),
    heroSpriteEl: document.getElementById('hero-sprite'),
    monsterSpriteEl: document.getElementById('monster-sprite'),
    heroNameEl: document.getElementById('battle-hero-name'),
    heroLevelBadgeEl: document.getElementById('battle-hero-level'),
    heroHpFillEl: document.getElementById('battle-hero-hp-fill'),
    heroHpTextEl: document.getElementById('battle-hero-hp-text'),
    xpFillEl: document.getElementById('battle-xp-fill'),
    xpTextEl: document.getElementById('battle-xp-text'),
    monsterNameEl: document.getElementById('battle-monster-name'),
    monsterHpFillEl: document.getElementById('battle-monster-hp-fill'),
    monsterHpTextEl: document.getElementById('battle-monster-hp-text'),
    monsterChargeFillEl: document.getElementById('monster-charge-fill'),
    monsterChargeTextEl: document.getElementById('monster-charge-text'),
    comboBadgeEl: document.getElementById('combo-badge'),
    skillBannerEl: document.getElementById('skill-banner'),
    fxLayerEl: document.getElementById('fx-layer'),
    skillDockEl: document.getElementById('skill-dock'),
    energyOrbsEl: document.getElementById('energy-orbs')
  });

  const gridController = window.MulRPG.createGridController({
    mountEl: document.getElementById('grid-mount'),
    guideEl: document.getElementById('step-guide-banner'),
    diagnosticToastEl: document.getElementById('diagnostic-toast'),
    attackBtnEl: document.getElementById('btn-submit-advanced'),
    numpadAreaEl: document.getElementById('numpad-area'),
    onRowCompleted: handleRowCompleted,
    onProblemCompleted: handleProblemCompleted,
    onMistake: handleGridMistake
  });

  function showGlobalToast(msg) {
    elGlobalToast.textContent = msg;
    elGlobalToast.hidden = false;
    clearTimeout(showGlobalToast._t);
    showGlobalToast._t = setTimeout(function () {
      elGlobalToast.hidden = true;
    }, 2600);
  }

  function renderHomeProfile() {
    const tier = GameData.getHeroTierForLevel(saveData.level);
    const nextXp = Storage.xpRequiredForLevel(saveData.level);
    document.getElementById('home-hero-svg').innerHTML = tier.svg;
    document.getElementById('home-level-badge').textContent = `Lv.${saveData.level}`;
    document.getElementById('home-hero-title').textContent = tier.title;
    document.getElementById('home-xp-fill').style.width =
      Math.min(100, Math.round((saveData.xp / nextXp) * 100)) + '%';
    document.getElementById('home-xp-text').textContent = `XP ${saveData.xp} / ${nextXp}`;
    document.getElementById('home-stat-solved').textContent =
      `해결한 문제: ${saveData.stats.problemsSolved}문항`;

    const totalSolved = saveData.stats.problemsSolved;
    const shiftRate =
      totalSolved > 0
        ? Math.round((saveData.stats.perfectShiftProblems / totalSolved) * 100)
        : 100;
    document.getElementById('home-stat-shift').textContent = `자릿값 정렬 성공률: ${shiftRate}%`;

    document.getElementById('btn-toggle-sound').textContent = saveData.settings.muted
      ? '🔇 소리 꺼짐'
      : '🔊 소리 켜짐';
  }

  function renderStageList() {
    const container = document.getElementById('panel-campaign');
    let html = '';
    GameData.STAGES.forEach(function (st) {
      const cleared = !!saveData.clearedStages[st.id];
      html += `
        <button type="button" class="stage-item ${cleared ? 'stage-cleared' : ''}" data-stage-id="${st.id}">
          <div class="stage-thumb">${GameData.MONSTER_SVGS[st.monsterKey]}</div>
          <div class="stage-meta">
            <strong>${st.name} ${cleared ? '🏅' : ''}</strong>
            <span>${st.subtitle}</span>
            <small>${st.monsterName} · 공격주기 ${st.attackIntervalSec}초</small>
          </div>
        </button>`;
    });
    container.innerHTML = html;
  }

  function syncBattleHud() {
    if (!session) return;
    battleRenderer.updateHud({
      level: saveData.level,
      heroHp: session.heroHp,
      heroMaxHp: session.heroMaxHp,
      xp: saveData.xp,
      nextXp: Storage.xpRequiredForLevel(saveData.level),
      skillEnergy: session.skillEnergy,
      monsterName: activeStage.monsterName,
      monsterHp: session.monsterHp,
      monsterMaxHp: session.monsterMaxHp,
      monsterCharge: session.monsterCharge,
      monsterStunLeft: session.monsterStunLeft,
      attackIntervalSec: session.attackIntervalSec,
      isPractice: session.isPractice,
      combo: session.combo,
      wave: session.wave
    });
    document.getElementById('problem-counter-chip').textContent =
      `해결: ${session.problemsSolved} · 처치: ${session.monstersDefeated}`;
  }

  function spawnNextProblem() {
    if (!session || session.ended || session.heroHp <= 0) return;
    let pair;
    if (activeStage.customPair) {
      pair = { a: activeStage.customPair.a, b: activeStage.customPair.b };
    } else {
      pair = MathEngine.generateProblem(activeStage.digitsA, activeStage.digitsB, {
        carryMode: activeStage.carryMode
      });
    }

    session.currentModel = MathEngine.buildGridModel(pair.a, pair.b);
    gridController.loadProblem(session.currentModel, currentDifficulty, {
      autoCarryBeginner: saveData.settings.autoCarryBeginner,
      showPlaceHeader: saveData.settings.showPlaceHeader,
      advCursorDir: document.getElementById('sel-adv-dir').value
    });
  }

  function startStage(stageObj) {
    activeStage = stageObj;
    stopBattleLoop();

    const heroMaxHp = 100 + (saveData.level - 1) * 10;
    const atkSec = overrideAtkIntervalSec || stageObj.attackIntervalSec || 14;

    session = {
      isPractice: currentPlayMode === 'practice',
      heroMaxHp,
      heroHp: heroMaxHp,
      monsterMaxHp: stageObj.monsterHp,
      monsterHp: stageObj.monsterHp,
      attackIntervalSec: atkSec,
      monsterAtkDmg: stageObj.monsterAtkDmg || 12,
      monsterCharge: 0,
      monsterStunLeft: 0,
      timeAttacksTaken: 0,
      mistakeHitsTaken: 0,
      skillEnergy: 0,
      combo: 0,
      maxCombo: 0,
      wave: 1,
      problemsSolved: 0,
      perfectShiftCount: 0,
      shiftErrors: 0,
      calcErrors: 0,
      sumErrors: 0,
      monstersDefeated: 0,
      xpEarned: 0,
      ended: false,
      deathReason: '',
      currentModel: null
    };

    elScreenHome.hidden = true;
    elModalResult.hidden = true;
    elScreenGame.hidden = false;

    const diffLabelMap = {
      beginner: '초급 · 순서 터치',
      intermediate: '중급 · 위치 선택',
      advanced: '고급 · 실전 기입'
    };
    document.getElementById('active-diff-badge').textContent = diffLabelMap[currentDifficulty];
    document.getElementById('stage-title-chip').textContent = stageObj.name;
    document.getElementById('wrap-auto-carry').hidden = currentDifficulty !== 'beginner';
    document.getElementById('wrap-cursor-dir').hidden = currentDifficulty !== 'advanced';
    document.getElementById('btn-clear-row').hidden = currentDifficulty === 'beginner';

    updateExitButton();
    battleRenderer.renderSprites(saveData.level, stageObj.monsterKey, stageObj.bgTheme);
    battleRenderer.showSkillBanner('☁️', '천공대전 개시!', '문제를 해결해 스킬 에너지를 모으세요!');
    syncBattleHud();
    spawnNextProblem();

    // Real-time Sky Battle Loop (100ms ticks): Time passing charges Monster's Attack!
    battleTickInterval = setInterval(function () {
      if (!session || session.ended || session.heroHp <= 0) return;

      if (session.monsterStunLeft > 0) {
        session.monsterStunLeft = Math.max(0, session.monsterStunLeft - 0.1);
        syncBattleHud();
        return;
      }

      if (!session.isPractice) {
        const incPerTick = 100 / (session.attackIntervalSec * 10);
        session.monsterCharge += incPerTick;

        if (session.monsterCharge >= 100) {
          session.monsterCharge = 0;
          session.timeAttacksTaken += 1;
          damageHero(session.monsterAtkDmg, '시간 경과 · 몬스터 천공 공격!');
          return;
        }
        syncBattleHud();
      }
    }, 100);
  }

  function stopBattleLoop() {
    if (battleTickInterval) {
      clearInterval(battleTickInterval);
      battleTickInterval = null;
    }
  }

  function damageHero(amount, reasonText) {
    if (!session || session.ended || session.heroHp <= 0) return;
    session.heroHp = Math.max(0, session.heroHp - amount);
    Sound.heroHit();
    battleRenderer.playMonsterAttackHero(amount, reasonText);
    syncBattleHud();

    if (session.heroHp <= 0) {
      // Character Death / Game Over!
      session.ended = true;
      session.deathReason = reasonText || '체력 소진';
      stopBattleLoop();
      gridController.setLocked(true);
      saveData.stats.defeats = (saveData.stats.defeats || 0) + 1;
      Storage.saveState(saveData);

      setTimeout(function () {
        Sound.defeat();
        battleRenderer.playHeroDeath();
      }, 250);

      setTimeout(function () {
        openResultModal('defeat');
      }, 1150);
    }
  }

  function applyDamageToMonster(dmg, xpGain) {
    if (!session || session.ended) return;
    session.monsterHp = Math.max(0, session.monsterHp - dmg);
    session.xpEarned += xpGain;
    const xpRes = Storage.addXp(saveData, xpGain);

    if (xpRes.leveledUp) {
      const prevMax = session.heroMaxHp;
      session.heroMaxHp = 100 + (saveData.level - 1) * 10;
      session.heroHp = Math.min(session.heroMaxHp, session.heroHp + (session.heroMaxHp - prevMax) + 15);
      Sound.levelUp();
      battleRenderer.playLevelUp(xpRes.newLevel);
    }

    syncBattleHud();

    if (session.monsterHp <= 0) {
      // Monster Defeated -> True Stage Clear! (Never refill/increase monster HP!)
      session.ended = true;
      stopBattleLoop();
      gridController.setLocked(true);

      session.monstersDefeated += 1;
      saveData.stats.monstersDefeated += 1;

      const clearBonusXp = Math.round(activeStage.xpReward * 0.5);
      session.xpEarned += clearBonusXp;
      Storage.addXp(saveData, clearBonusXp);

      if (!activeStage.isCustom) {
        saveData.clearedStages[activeStage.id] = true;
        if (activeStage.id >= saveData.unlockedStage && activeStage.id < GameData.STAGES.length) {
          saveData.unlockedStage = activeStage.id + 1;
        }
      }
      Storage.saveState(saveData);
      syncBattleHud();

      setTimeout(function () {
        Sound.victory();
        battleRenderer.playMonsterDefeat();
        battleRenderer.showSkillBanner('🏆', '천공 몬스터 토벌 성공!', `+${clearBonusXp} 클리어 보너스 XP!`);
        battleRenderer.spawnFloatingText('🏆 격파 성공!', 'monster', 'pop-levelup');
      }, 220);

      setTimeout(function () {
        openResultModal('victory');
      }, 1300);
    }
  }

  function updateExitButton() {
    const exitBtn = document.getElementById('btn-exit-stage');
    if (session && session.monstersDefeated >= 1) {
      exitBtn.textContent = '🏆 승리 보상 · 결과 보기';
      exitBtn.classList.add('btn-accent');
    } else {
      exitBtn.textContent = '← 부유섬 선택';
      exitBtn.classList.remove('btn-accent');
    }
  }

  // Row Completed: Push back Monster Attack Gauge & fire quick aerial shot!
  function handleRowCompleted(rowIndex) {
    if (!session || session.ended || session.heroHp <= 0) return;
    session.combo += 1;
    if (session.combo > session.maxCombo) session.maxCombo = session.combo;
    if (session.combo > saveData.stats.maxCombo) saveData.stats.maxCombo = session.combo;

    const pushback = !session.isPractice && session.monsterCharge > 0;
    session.monsterCharge = Math.max(0, session.monsterCharge - 35);
    Sound.rowCombo(session.combo);

    const dmg = Math.round((20 + saveData.level * 3) * (1 + Math.min(session.combo, 10) * 0.06));
    battleRenderer.playRowBasicShot(dmg, pushback);
    applyDamageToMonster(dmg, 12 + rowIndex * 5);
  }

  // Problem Completed: Charge Interactive Sky Skill Energy!
  function handleProblemCompleted(result) {
    if (!session || session.ended || session.heroHp <= 0) return;

    session.problemsSolved += 1;
    saveData.stats.problemsSolved += 1;

    if (result.perfectShift) {
      session.perfectShiftCount += 1;
      saveData.stats.perfectShiftProblems += 1;
    }

    session.combo += 1;
    if (session.combo > session.maxCombo) session.maxCombo = session.combo;
    if (session.combo > saveData.stats.maxCombo) saveData.stats.maxCombo = session.combo;

    // Push back Monster Attack Gauge significantly on full problem solve!
    session.monsterCharge = Math.max(0, session.monsterCharge - 60);

    // Charge Skill Energy (+1 base, +2 if perfectShift on 3+ rows or 3+ combo!)
    const bonusOrb =
      result.perfectShift &&
      (session.currentModel.partialRows.length >= 3 || session.combo >= 4)
        ? 1
        : 0;
    const gainedOrbs = 1 + bonusOrb;
    session.skillEnergy = Math.min(3, session.skillEnergy + gainedOrbs);

    Sound.skillReady();
    const nudgeDmg = Math.round(28 + saveData.level * 4);
    battleRenderer.playRowBasicShot(nudgeDmg, false);
    battleRenderer.showSkillBanner(
      '⚡',
      `천공 에너지 +${gainedOrbs} 충전!`,
      '아래 빛나는 [스킬 카드]를 눌러 필살기를 날려보세요!'
    );

    const xpGain = Math.round(activeStage.xpReward * 0.42 * (result.perfectShift ? 1.25 : 1.0));
    applyDamageToMonster(nudgeDmg, xpGain);
    Storage.saveState(saveData);

    setTimeout(function () {
      if (!session || session.ended || session.heroHp <= 0) return;
      spawnNextProblem();
    }, 800);
  }

  // Interactive Sky Skill Cast by Player!
  function castPlayerSkill(skillId) {
    if (!session || session.ended || session.heroHp <= 0) return;
    const skill = GameData.PLAYER_SKILLS.find(function (s) {
      return s.id === skillId;
    });
    if (!skill || session.skillEnergy < skill.cost) return;

    session.skillEnergy -= skill.cost;

    if (skill.id === 'skyBurst') {
      Sound.skillFireball();
    } else if (skill.id === 'thunderStrike') {
      Sound.skillLightning();
    } else {
      Sound.skillMeteor();
    }

    if (skill.stunSec > 0) {
      session.monsterStunLeft = Math.max(session.monsterStunLeft, skill.stunSec);
      session.monsterCharge = 0;
    }

    let healed = 0;
    if (skill.healHp > 0) {
      const before = session.heroHp;
      session.heroHp = Math.min(session.heroMaxHp, session.heroHp + skill.healHp);
      healed = Math.round(session.heroHp - before);
    }

    const comboMult = 1 + Math.min(session.combo, 12) * 0.08;
    const dmg = Math.round((skill.baseDmg + saveData.level * 14) * comboMult);

    battleRenderer.playPlayerSkillCast(skill, dmg, {
      stunSec: skill.stunSec,
      healed: healed > 0 ? healed : skill.healHp
    });

    applyDamageToMonster(dmg, 25 * skill.cost);
  }

  // Mistake -> Monster Counter-Attacks Hero HP!
  function handleGridMistake(kind) {
    if (!session || session.ended || session.heroHp <= 0) return;
    session.combo = 0;
    session.mistakeHitsTaken += 1;

    let hitDmg = 12;
    let reason = '순서/계산 실수 · 몬스터 반격!';
    if (kind === 'shift') {
      session.shiftErrors += 1;
      saveData.stats.shiftErrors += 1;
      hitDmg = 18;
      reason = '자릿값 밀기 실수 · 몬스터 강타!';
    } else if (kind === 'calc') {
      session.calcErrors += 1;
      saveData.stats.calcErrors += 1;
    } else {
      session.sumErrors += 1;
      saveData.stats.sumErrors += 1;
      reason = '합계 실수 · 몬스터 반격!';
    }

    Storage.saveState(saveData);
    damageHero(hitDmg, reason);
  }

  function openResultModal(outcome) {
    if (!session) return;
    session.ended = true;
    stopBattleLoop();
    updateExitButton();

    const isDefeat = outcome === 'defeat' || session.heroHp <= 0;
    elResultCard.classList.toggle('modal-defeat', isDefeat);

    if (isDefeat) {
      document.getElementById('res-icon').textContent = '💀';
      document.getElementById('res-title').textContent = '캐릭터가 쓰러졌어요! (전투 패배)';
      document.getElementById('res-subtitle').textContent =
        `몬스터 시간 공격 ${session.timeAttacksTaken}회 · 오답 반격 ${session.mistakeHitsTaken}회로 체력이 모두 소진되었어요.`;
    } else {
      document.getElementById('res-icon').textContent =
        session.monstersDefeated >= 1 ? '🏆' : '☁️';
      document.getElementById('res-title').textContent =
        session.monstersDefeated >= 1
          ? `${activeStage.name} 승리!`
          : '천공 훈련 결과 리포트';
      document.getElementById('res-subtitle').textContent =
        session.monstersDefeated >= 1
          ? `몬스터 ${session.monstersDefeated}마리를 물리치고 경험치 +${session.xpEarned} XP를 획득했어요!`
          : `총 ${session.problemsSolved}문제를 해결하며 경험치 +${session.xpEarned} XP를 얻었어요!`;
    }

    const totalAttempts = session.problemsSolved + session.shiftErrors;
    const shiftAcc =
      totalAttempts > 0
        ? Math.max(0, Math.round(((totalAttempts - session.shiftErrors) / totalAttempts) * 100))
        : 100;

    document.getElementById('res-shift-acc').textContent = `${shiftAcc}%`;
    document.getElementById('res-shift-detail').textContent =
      session.shiftErrors === 0
        ? '자릿값 밀기 실수 0회 · 완벽해요!'
        : `자릿값 밀기 실수 ${session.shiftErrors}회 교정`;

    document.getElementById('res-solved').textContent = `${session.problemsSolved}문제`;
    document.getElementById('res-max-combo').textContent = `최대 ${session.maxCombo} 콤보`;
    document.getElementById('res-calc-err').textContent = `${session.calcErrors + session.sumErrors}회`;
    document.getElementById('res-xp-gain').textContent = `+${session.xpEarned} XP 획득`;

    const adviceEl = document.getElementById('res-coach-advice');
    if (isDefeat) {
      adviceEl.innerHTML =
        session.shiftErrors > 0
          ? `💡 <strong>다시 일어설 수 있어요!</strong> 자릿값 밀기 실수(${session.shiftErrors}회)로 큰 피해를 입었어요. 십의 자리(×10), 백의 자리(×100) 줄에서 한 칸씩 왼쪽으로 미는 순서를 기억해 다시 도전해 보세요!`
          : `💡 <strong>팁:</strong> 문제를 해결해 ★에너지를 모은 뒤 <strong>⚡뇌전 낙뢰(기절)</strong>나 <strong>☄️성광 메테오(체력 회복)</strong> 스킬을 쓰면 훨씬 오래 버티며 승리할 수 있어요!`;
    } else if (session.shiftErrors > 0) {
      adviceEl.innerHTML =
        `🎯 <strong>코칭 포인트:</strong> 이번 전투에서 <strong>자릿값 밀기 실수가 ${session.shiftErrors}번</strong> 있었어요. 무실수로 완주해 보세요!`;
    } else {
      adviceEl.innerHTML =
        `🌟 <strong>완벽한 천공 수호자!</strong> 자릿값 정렬과 전투 감각 모두 최고예요! 더 높은 부유섬이나 상위 난이도에 도전해 보세요!`;
    }

    const btnNext = document.getElementById('btn-next-stage');
    if (!isDefeat && !activeStage.isCustom && activeStage.id < GameData.STAGES.length) {
      btnNext.hidden = false;
      btnNext.textContent = `천공 ${activeStage.id + 1}섬 출격 →`;
    } else {
      btnNext.hidden = true;
    }

    elModalResult.hidden = false;
    renderHomeProfile();
    renderStageList();
  }

  function renderCodexModal() {
    const grid = document.getElementById('codex-grid');
    let html = '';
    GameData.HERO_TIERS.forEach(function (tier) {
      const unlocked = saveData.level >= tier.minLevel;
      html += `
        <div class="codex-card ${unlocked ? 'unlocked' : 'locked'}">
          <div class="codex-svg">${tier.svg}</div>
          <span class="diff-tag tag-beg">${tier.badge}</span>
          <strong style="display:block;margin-top:6px;font-size:0.9rem;">${tier.title}</strong>
          <small style="color:#64748b;font-size:0.76rem;">${unlocked ? tier.weapon : `Lv.${tier.minLevel} 달성 시 진화`}</small>
        </div>`;
    });
    grid.innerHTML = html;
  }

  function buildShareUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('diff', currentDifficulty);
    url.searchParams.set('mode', currentPlayMode);
    if (activeStage && activeStage.customPair) {
      url.searchParams.delete('stage');
      url.searchParams.set('a', activeStage.customPair.a);
      url.searchParams.set('b', activeStage.customPair.b);
    } else if (activeStage && activeStage.isCustom) {
      url.searchParams.delete('stage');
      url.searchParams.set('da', activeStage.digitsA);
      url.searchParams.set('db', activeStage.digitsB);
    } else if (activeStage) {
      url.searchParams.set('stage', activeStage.id);
    }
    return url.toString();
  }

  function setDifficultyUI(diff) {
    currentDifficulty = diff;
    document.querySelectorAll('.diff-card').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-diff') === diff);
    });
  }

  function setPlayModeUI(mode) {
    currentPlayMode = mode;
    document.querySelectorAll('.mode-pill').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-playmode') === mode);
    });
  }

  function applyUrlParamsOnBoot() {
    const params = new URLSearchParams(window.location.search);
    const atkOverride = Number(params.get('atkSec'));
    if (atkOverride >= 1 && atkOverride <= 120) {
      overrideAtkIntervalSec = atkOverride;
    }

    const diff = params.get('diff');
    if (diff && ['beginner', 'intermediate', 'advanced'].includes(diff)) {
      setDifficultyUI(diff);
    }
    const mode = params.get('mode');
    if (mode && ['battle', 'practice'].includes(mode)) {
      setPlayModeUI(mode);
    }

    const exactA = Number(params.get('a'));
    const exactB = Number(params.get('b'));
    if (exactA >= 10 && exactB >= 10 && exactA <= 99999 && exactB <= 99999) {
      startStage(GameData.buildCustomStage(0, 0, { a: exactA, b: exactB }));
      return;
    }

    const da = Number(params.get('da'));
    const db = Number(params.get('db'));
    if (da >= 2 && da <= 5 && db >= 2 && db <= 5) {
      startStage(GameData.buildCustomStage(da, db));
      return;
    }

    const stId = Number(params.get('stage'));
    if (stId >= 1 && stId <= GameData.STAGES.length) {
      startStage(GameData.STAGES[stId - 1]);
    }
  }

  // ================= EVENT LISTENERS =================
  document.querySelectorAll('.diff-card').forEach(function (btn) {
    btn.addEventListener('click', function () {
      Sound.tap();
      setDifficultyUI(btn.getAttribute('data-diff'));
    });
  });

  document.querySelectorAll('.mode-pill').forEach(function (btn) {
    btn.addEventListener('click', function () {
      Sound.tap();
      setPlayModeUI(btn.getAttribute('data-playmode'));
    });
  });

  document.querySelectorAll('.tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      Sound.tap();
      const tab = btn.getAttribute('data-stagetab');
      document.querySelectorAll('.tab-btn').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      document.getElementById('panel-campaign').hidden = tab !== 'campaign';
      document.getElementById('panel-custom').hidden = tab !== 'custom';
    });
  });

  document.getElementById('panel-campaign').addEventListener('click', function (e) {
    const item = e.target.closest('[data-stage-id]');
    if (!item) return;
    Sound.tap();
    const id = Number(item.getAttribute('data-stage-id'));
    const stageObj = GameData.STAGES.find(function (s) {
      return s.id === id;
    });
    if (stageObj) startStage(stageObj);
  });

  document.getElementById('btn-start-custom-digits').addEventListener('click', function () {
    Sound.tap();
    const dA = Number(document.getElementById('sel-digits-a').value);
    const dB = Number(document.getElementById('sel-digits-b').value);
    startStage(GameData.buildCustomStage(dA, dB));
  });

  document.getElementById('btn-start-exact-problem').addEventListener('click', function () {
    Sound.tap();
    const a = Math.floor(Number(document.getElementById('inp-custom-a').value));
    const b = Math.floor(Number(document.getElementById('inp-custom-b').value));
    if (!a || !b || a < 10 || b < 10 || a > 99999 || b > 99999) {
      showGlobalToast('10 이상 99999 이하의 두 자연수를 입력해 주세요!');
      return;
    }
    startStage(GameData.buildCustomStage(0, 0, { a, b }));
  });

  // Skill Dock Click Handler
  document.getElementById('skill-dock').addEventListener('click', function (e) {
    const card = e.target.closest('[data-skill-id]');
    if (!card || card.disabled) return;
    castPlayerSkill(card.getAttribute('data-skill-id'));
  });

  document.getElementById('btn-go-home').addEventListener('click', function () {
    stopBattleLoop();
    if (session) session.ended = true;
    elScreenGame.hidden = true;
    elModalResult.hidden = true;
    elScreenHome.hidden = false;
    updateExitButton();
    renderHomeProfile();
    renderStageList();
  });

  document.getElementById('btn-exit-stage').addEventListener('click', function () {
    if (session && (session.problemsSolved > 0 || session.monstersDefeated > 0)) {
      openResultModal('manual');
    } else {
      stopBattleLoop();
      if (session) session.ended = true;
      elScreenGame.hidden = true;
      elScreenHome.hidden = false;
      renderHomeProfile();
    }
  });

  // Numpad & Toolbar
  document.querySelectorAll('.num-key[data-num]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      gridController.inputDigit(Number(btn.getAttribute('data-num')));
    });
  });

  document.getElementById('btn-key-backspace').addEventListener('click', function () {
    gridController.clearSelected();
  });

  document.getElementById('btn-clear-carries').addEventListener('click', function () {
    gridController.clearAllCarries();
  });

  document.getElementById('btn-clear-row').addEventListener('click', function () {
    gridController.clearCurrentRow();
  });

  document.getElementById('btn-skip-problem').addEventListener('click', function () {
    Sound.tap();
    spawnNextProblem();
  });

  document.getElementById('btn-submit-advanced').addEventListener('click', function () {
    gridController.submitAdvanced();
  });

  document.getElementById('chk-auto-carry').addEventListener('change', function (e) {
    saveData.settings.autoCarryBeginner = e.target.checked;
    Storage.saveState(saveData);
    gridController.updateSettings({ autoCarryBeginner: e.target.checked });
  });

  document.getElementById('sel-adv-dir').addEventListener('change', function (e) {
    gridController.updateSettings({ advCursorDir: e.target.value });
  });

  window.addEventListener('keydown', function (e) {
    if (elScreenGame.hidden || !elModalResult.hidden || !elModalCodex.hidden) return;
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    const upper = e.key.toUpperCase();
    if (upper === 'Q') {
      castPlayerSkill('skyBurst');
      return;
    }
    if (upper === 'W') {
      castPlayerSkill('thunderStrike');
      return;
    }
    if (upper === 'E') {
      castPlayerSkill('starMeteor');
      return;
    }

    if (e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      gridController.inputDigit(Number(e.key));
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      gridController.clearSelected();
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      gridController.moveSelectionByArrow(e.key);
    } else if (e.key === 'Enter' && currentDifficulty === 'advanced') {
      e.preventDefault();
      gridController.submitAdvanced();
    }
  });

  document.getElementById('btn-retry-stage').addEventListener('click', function () {
    Sound.tap();
    startStage(activeStage);
  });

  document.getElementById('btn-next-stage').addEventListener('click', function () {
    Sound.tap();
    if (!activeStage.isCustom && activeStage.id < GameData.STAGES.length) {
      startStage(GameData.STAGES[activeStage.id]);
    }
  });

  document.getElementById('btn-copy-report').addEventListener('click', function () {
    if (!session) return;
    const tier = GameData.getHeroTierForLevel(saveData.level);
    const shiftAcc = document.getElementById('res-shift-acc').textContent;
    const summaryText =
      `[곱셈 마스터 RPG · 천공대전 결과]\n` +
      `• 영웅: Lv.${saveData.level} ${tier.title}\n` +
      `• 스테이지: ${activeStage.name} (${currentDifficulty === 'beginner' ? '초급' : currentDifficulty === 'intermediate' ? '중급' : '고급'})\n` +
      `• 해결 문항: ${session.problemsSolved}문제 (최대 ${session.maxCombo}콤보)\n` +
      `• 자릿값 정렬 정확도: ${shiftAcc} (밀기 실수 ${session.shiftErrors}회)`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(summaryText).then(function () {
        showGlobalToast('📋 학습 결과 리포트가 클립보드에 복사되었어요!');
      });
    }
  });

  document.getElementById('btn-toggle-sound').addEventListener('click', function () {
    saveData.settings.muted = !saveData.settings.muted;
    Sound.setMuted(saveData.settings.muted);
    Storage.saveState(saveData);
    renderHomeProfile();
  });

  document.getElementById('btn-share-link').addEventListener('click', function () {
    const shareUrl = buildShareUrl();
    if (navigator.share) {
      navigator
        .share({
          title: '곱셈 마스터 RPG · 천공대전',
          text: '천공 보스와 대결하며 세로셈 자릿값 밀기를 마스터해 보세요!',
          url: shareUrl
        })
        .catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(function () {
        showGlobalToast('🔗 현재 난이도·부유섬 공유 링크가 복사되었어요!');
      });
    } else {
      window.prompt('아래 학습 공유 링크를 복사해 전달하세요:', shareUrl);
    }
  });

  document.getElementById('btn-open-codex').addEventListener('click', function () {
    Sound.tap();
    renderCodexModal();
    elModalCodex.hidden = false;
  });

  document.getElementById('btn-close-codex').addEventListener('click', function () {
    elModalCodex.hidden = true;
  });

  document.getElementById('btn-export-save').addEventListener('click', function () {
    const blob = new Blob([Storage.exportSaveJSON(saveData)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mul-rpg-sky-lv${saveData.level}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showGlobalToast('📤 성장 기록 파일이 다운로드되었어요!');
  });

  document.getElementById('inp-import-save').addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        saveData = Storage.importSaveJSON(String(ev.target.result));
        Sound.setMuted(saveData.settings.muted);
        renderHomeProfile();
        renderStageList();
        renderCodexModal();
        showGlobalToast('📥 성장 기록을 성공적으로 불러왔어요!');
      } catch (err) {
        showGlobalToast('파일 형식이 올바르지 않습니다.');
      }
    };
    reader.readAsText(file);
  });

  document.getElementById('btn-reset-save').addEventListener('click', function () {
    if (window.confirm('정말 모든 레벨과 스테이지 기록을 초기화할까요?')) {
      saveData = Storage.resetSave();
      renderHomeProfile();
      renderStageList();
      renderCodexModal();
      showGlobalToast('기록이 초기화되었습니다.');
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      regs.forEach(function (r) {
        r.unregister();
      });
    });
    if (window.caches) {
      window.caches.keys().then(function (keys) {
        keys.forEach(function (k) {
          window.caches.delete(k);
        });
      });
    }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPwaPrompt = e;
    document.getElementById('btn-install-pwa').hidden = false;
  });

  document.getElementById('btn-install-pwa').addEventListener('click', function () {
    if (!deferredPwaPrompt) return;
    deferredPwaPrompt.prompt();
    deferredPwaPrompt.userChoice.then(function () {
      deferredPwaPrompt = null;
      document.getElementById('btn-install-pwa').hidden = true;
    });
  });

  // Boot
  document.getElementById('chk-auto-carry').checked = !!saveData.settings.autoCarryBeginner;
  renderHomeProfile();
  renderStageList();
  applyUrlParamsOnBoot();
})();
