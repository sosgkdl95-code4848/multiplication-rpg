(function () {
  'use strict';

  window.MulRPG = window.MulRPG || {};

  const STORAGE_KEY = 'mul_rpg_save_v1';

  const DEFAULT_SAVE = {
    heroName: '천공 수호사',
    xp: 0,
    level: 1,
    unlockedStage: 1,
    clearedStages: {},
    stats: {
      problemsSolved: 0,
      perfectShiftProblems: 0,
      shiftErrors: 0,
      calcErrors: 0,
      sumErrors: 0,
      maxCombo: 0,
      monstersDefeated: 0,
      defeats: 0
    },
    settings: {
      muted: false,
      autoCarryBeginner: false,
      beginnerHintGlow: false,
      showPlaceHeader: true
    }
  };

  function xpRequiredForLevel(lv) {
    return Math.floor(100 * Math.pow(1.28, lv - 1));
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_SAVE));
      const parsed = JSON.parse(raw);
      return {
        heroName: parsed.heroName || DEFAULT_SAVE.heroName,
        xp: Number(parsed.xp) || 0,
        level: Math.max(1, Number(parsed.level) || 1),
        unlockedStage: Math.max(1, Number(parsed.unlockedStage) || 1),
        clearedStages: Object.assign({}, parsed.clearedStages || {}),
        stats: Object.assign({}, DEFAULT_SAVE.stats, parsed.stats || {}),
        settings: Object.assign({}, DEFAULT_SAVE.settings, parsed.settings || {})
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_SAVE));
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function addXp(state, gainedXp) {
    let leveledUp = false;
    const prevLevel = state.level;
    state.xp += Math.max(0, Math.round(gainedXp));
    while (state.xp >= xpRequiredForLevel(state.level)) {
      state.xp -= xpRequiredForLevel(state.level);
      state.level += 1;
      leveledUp = true;
    }
    saveState(state);
    return {
      leveledUp,
      prevLevel,
      newLevel: state.level,
      currentXp: state.xp,
      nextXp: xpRequiredForLevel(state.level)
    };
  }

  function resetSave() {
    const fresh = JSON.parse(JSON.stringify(DEFAULT_SAVE));
    saveState(fresh);
    return fresh;
  }

  function exportSaveJSON(state) {
    return JSON.stringify(state, null, 2);
  }

  function importSaveJSON(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('올바르지 않은 데이터 형식입니다.');
    }
    saveState(parsed);
    return loadSave();
  }

  window.MulRPG.Storage = {
    loadSave,
    saveState,
    addXp,
    xpRequiredForLevel,
    resetSave,
    exportSaveJSON,
    importSaveJSON
  };
})();
