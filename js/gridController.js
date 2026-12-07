(function () {
  'use strict';

  window.MulRPG = window.MulRPG || {};

  function createGridController(opts) {
    const mountEl = opts.mountEl;
    const guideEl = opts.guideEl;
    const diagnosticToastEl = opts.diagnosticToastEl;
    const attackBtnEl = opts.attackBtnEl;
    const numpadAreaEl = opts.numpadAreaEl;
    const onRowCompleted = opts.onRowCompleted || function () {};
    const onProblemCompleted = opts.onProblemCompleted || function () {};
    const onMistake = opts.onMistake || function () {};

    let model = null;
    let difficulty = 'beginner'; // 'beginner' | 'intermediate' | 'advanced'
    let settings = {
      autoCarryBeginner: true,
      showPlaceHeader: true,
      advCursorDir: 'left'
    };

    let userPartials = [];
    let userSum = [];
    let userMulCarries = [];
    let userAddCarries = [];

    let phase = 'partial'; // 'partial' | 'sum' | 'done'
    let activeRow = 0;
    let beginnerStepIdx = 0;
    let selectedTarget = null;

    let problemStats = {
      shiftErrors: 0,
      calcErrors: 0,
      sumErrors: 0,
      rowMistakes: {}
    };
    let locked = false;

    function computeCellSizePx(totalCols, numPartialRows) {
      if (totalCols <= 4 && numPartialRows <= 2) return 54;
      if (totalCols <= 5 && numPartialRows <= 3) return 46;
      if (totalCols <= 7 && numPartialRows <= 3) return 42;
      if (totalCols <= 8) return 37;
      return 33;
    }

    function loadProblem(newModel, diff, userSettings) {
      model = newModel;
      difficulty = diff || 'beginner';
      settings = Object.assign({}, settings, userSettings || {});
      locked = false;

      userPartials = model.partialRows.map(function () {
        return Array(model.totalCols).fill(null);
      });
      userSum = Array(model.totalCols).fill(null);
      userMulCarries = Array(model.totalCols).fill(null);
      userAddCarries = Array(model.totalCols).fill(null);

      phase = 'partial';
      activeRow = 0;
      beginnerStepIdx = 0;
      selectedTarget = null;

      problemStats = {
        shiftErrors: 0,
        calcErrors: 0,
        sumErrors: 0,
        rowMistakes: {}
      };

      if (difficulty === 'advanced') {
        selectedTarget = { zone: 'partial', row: 0, col: model.totalCols - 1 };
      }

      if (numpadAreaEl) {
        numpadAreaEl.hidden = difficulty === 'beginner';
      }

      hideDiagnostic();
      render();
    }

    function setLocked(isLocked) {
      locked = !!isLocked;
      if (model) render();
    }

    function updateSettings(partialSettings) {
      settings = Object.assign({}, settings, partialSettings || {});
      if (model) render();
    }

    // In Beginner mode, uses calcSteps directly (no touch hints, requires skipping right-hand shift boxes!)
    function getCurrentBeginnerStep() {
      if (!model || difficulty !== 'beginner') return null;
      if (phase === 'partial') {
        const r = model.partialRows[activeRow];
        return r ? r.calcSteps[beginnerStepIdx] || null : null;
      }
      if (phase === 'sum') {
        return model.sumRow.steps[beginnerStepIdx] || null;
      }
      return null;
    }

    function showDiagnostic(msg, kind) {
      if (!diagnosticToastEl) return;
      diagnosticToastEl.hidden = false;
      diagnosticToastEl.className = 'diagnostic-toast toast-' + (kind || 'warn');
      diagnosticToastEl.innerHTML = msg;
    }

    function hideDiagnostic() {
      if (!diagnosticToastEl) return;
      diagnosticToastEl.hidden = true;
      diagnosticToastEl.innerHTML = '';
    }

    function updateGuideBanner() {
      if (!guideEl || !model) return;
      if (phase === 'done') {
        guideEl.className = 'step-guide guide-done';
        guideEl.innerHTML =
          '🎉 <strong>정답 완성!</strong> 왼쪽 천공 아레나의 <strong>[스킬 카드]</strong>를 눌러 몬스터를 공격해 보세요!';
        return;
      }

      if (difficulty === 'beginner') {
        guideEl.className = 'step-guide';
        guideEl.innerHTML =
          '<strong>초급 모드</strong>: 세로셈 계산 순서와 자릿값(한 칸 띄우기)에 맞게 네모칸을 순서대로 눌러 보세요.';
      } else if (difficulty === 'intermediate') {
        if (phase === 'partial') {
          const r = model.partialRows[activeRow];
          guideEl.className = `step-guide guide-row-${activeRow % 5}`;
          const selectHint = selectedTarget
            ? '숫자 버튼(또는 키보드)을 눌러 입력해 보세요!'
            : '어느 자리 네모칸부터 적어야 할지 <strong>칸을 직접 선택</strong>해 보세요!';
          guideEl.innerHTML = `🎯 <strong>${activeRow + 1}번째 부분곱</strong> (승수의 ${r.placeLabel}의 자리 <strong>${r.multiplierDigit}</strong> 곱하기): ${selectHint}`;
        } else if (phase === 'sum') {
          guideEl.className = 'step-guide guide-sum';
          guideEl.innerHTML =
            '➕ <strong>최종 합계</strong>: 부분곱들을 세로로 더해 합계 네모칸을 모두 채워 주세요!';
        }
      } else {
        guideEl.className = 'step-guide guide-advanced';
        guideEl.innerHTML =
          '⚔️ <strong>실전 자유 기입 모드</strong>: 공책처럼 모든 부분곱과 합계를 직접 기입한 뒤 <strong>[채점 & 스킬 충전!]</strong> 버튼을 누르세요!';
      }
    }

    function render() {
      if (!model) return;

      const cellSize = computeCellSizePx(model.totalCols, model.partialRows.length);
      mountEl.style.setProperty('--cell-size', cellSize + 'px');
      mountEl.style.setProperty('--total-cols', String(model.totalCols));

      updateGuideBanner();

      if (attackBtnEl) {
        attackBtnEl.hidden = difficulty !== 'advanced' || phase === 'done';
      }
      if (numpadAreaEl) {
        numpadAreaEl.hidden = difficulty === 'beginner';
      }

      const showHeader = difficulty !== 'advanced' && settings.showPlaceHeader;

      let html = `<div class="mul-board diff-${difficulty}" data-cols="${model.totalCols}">`;

      // 1. Place-Value Header Row
      if (showHeader) {
        html += `<div class="mul-row place-header-row"><div class="op-cell"></div>`;
        for (let c = 0; c < model.totalCols; c++) {
          html += `<div class="place-cell">${model.placeLabels[c]}</div>`;
        }
        html += `</div>`;
      }

      // 2. Multiplication Carry Memo Row (Clearly visible across all carry-eligible columns 0..totalCols-2)
      html += `<div class="mul-row carry-row mul-carry-row" title="클릭해서 곱셈 올림수를 표시하세요"><div class="op-cell carry-label">곱셈올림</div>`;
      for (let c = 0; c < model.totalCols; c++) {
        const canCarryHere = c < model.totalCols - 1;
        const val = userMulCarries[c];
        const isSel =
          selectedTarget && selectedTarget.zone === 'mulCarry' && selectedTarget.col === c;
        if (canCarryHere) {
          html += `<button type="button" class="carry-cell mul-carry-cell ${val !== null ? 'has-carry' : ''} ${isSel ? 'cell-selected' : ''}" data-zone="mulCarry" data-row="0" data-col="${c}" aria-label="곱셈 받아올림 ${model.placeLabels[c]}의 자리">${val !== null ? '+' + val : '<span class="carry-plus-hint">+</span>'}</button>`;
        } else {
          html += `<div class="carry-spacer"></div>`;
        }
      }
      html += `</div>`;

      // 3. Top Operand Row (A) — clean static numbers (no touch-hint highlights in Beginner)
      html += `<div class="mul-row operand-row top-operand-row"><div class="op-cell"></div>`;
      for (let c = 0; c < model.totalCols; c++) {
        const d = model.topRow[c];
        html += `<div class="digit-static ${d === null ? 'empty' : ''}">${d !== null ? d : ''}</div>`;
      }
      html += `</div>`;

      // 4. Bottom Operand Row (× B)
      html += `<div class="mul-row operand-row bottom-operand-row"><div class="op-cell op-symbol">×</div>`;
      for (let c = 0; c < model.totalCols; c++) {
        const d = model.bottomRow[c];
        const isActiveMulCol =
          difficulty === 'intermediate' &&
          phase === 'partial' &&
          model.partialRows[activeRow] &&
          model.partialRows[activeRow].multiplierCol === c;
        html += `<div class="digit-static ${d === null ? 'empty' : ''} ${isActiveMulCol ? 'hi-operand-b' : ''}">${d !== null ? d : ''}</div>`;
      }
      html += `</div>`;

      html += `<div class="mul-divider"></div>`;

      // 5. Partial Product Rows
      for (let k = 0; k < model.partialRows.length; k++) {
        const isCurrentRow = difficulty === 'intermediate' && phase === 'partial' && activeRow === k;
        const isLastPartial = k === model.partialRows.length - 1 && model.partialRows.length > 1;
        const opText = isLastPartial && (phase === 'sum' || difficulty === 'advanced' || difficulty === 'beginner') ? '+' : '';

        html += `<div class="mul-row partial-row ${isCurrentRow ? 'active-partial-row' : ''}" data-partial-row="${k}">`;
        html += `<div class="op-cell op-plus">${opText}</div>`;

        for (let c = 0; c < model.totalCols; c++) {
          const val = userPartials[k][c];
          const isSelected =
            selectedTarget &&
            selectedTarget.zone === 'partial' &&
            selectedTarget.row === k &&
            selectedTarget.col === c;
          const isClickable =
            !locked &&
            (difficulty === 'advanced' ||
              (difficulty === 'beginner' && val === null && phase !== 'done') ||
              (difficulty === 'intermediate' && phase === 'partial' && activeRow === k));

          let cls = 'input-cell';
          if (val !== null) cls += ' cell-filled';
          if (isSelected) cls += ' cell-selected';
          if (isClickable) cls += ' cell-clickable';

          html += `<button type="button" class="${cls}" data-zone="partial" data-row="${k}" data-col="${c}">${val !== null ? val : ''}</button>`;
        }
        html += `</div>`;
      }

      html += `<div class="mul-divider sum-divider"></div>`;

      // 6. Addition Carry Memo Row
      html += `<div class="mul-row carry-row add-carry-row" title="클릭해서 덧셈 올림수를 표시하세요"><div class="op-cell carry-label add-carry-label">덧셈올림</div>`;
      for (let c = 0; c < model.totalCols; c++) {
        const val = userAddCarries[c];
        const isSel =
          selectedTarget && selectedTarget.zone === 'addCarry' && selectedTarget.col === c;
        if (c < model.totalCols - 1) {
          html += `<button type="button" class="carry-cell add-carry-cell ${val !== null ? 'has-carry' : ''} ${isSel ? 'cell-selected' : ''}" data-zone="addCarry" data-row="0" data-col="${c}" aria-label="덧셈 받아올림 ${model.placeLabels[c]}의 자리">${val !== null ? '+' + val : '<span class="carry-plus-hint">+</span>'}</button>`;
        } else {
          html += `<div class="carry-spacer"></div>`;
        }
      }
      html += `</div>`;

      // 7. Final Sum Row
      const isSumActive = difficulty === 'intermediate' && phase === 'sum';
      html += `<div class="mul-row sum-row ${isSumActive ? 'active-sum-row' : ''}" data-sum-row="true"><div class="op-cell op-eq">=</div>`;
      for (let c = 0; c < model.totalCols; c++) {
        const val = userSum[c];
        const isSelected =
          selectedTarget && selectedTarget.zone === 'sum' && selectedTarget.col === c;
        const isClickable =
          !locked &&
          (difficulty === 'advanced' ||
            (difficulty === 'beginner' && val === null && phase !== 'done') ||
            (difficulty === 'intermediate' && phase === 'sum'));

        let cls = 'input-cell sum-cell';
        if (val !== null) cls += ' cell-filled';
        if (isSelected) cls += ' cell-selected';
        if (isClickable) cls += ' cell-clickable';

        html += `<button type="button" class="${cls}" data-zone="sum" data-row="0" data-col="${c}">${val !== null ? val : ''}</button>`;
      }
      html += `</div>`;

      html += `</div>`;
      mountEl.innerHTML = html;
    }

    function flashCellClass(zone, row, col, clsName, durationMs) {
      const selector = `.carry-cell[data-zone="${zone}"][data-col="${col}"], .input-cell[data-zone="${zone}"][data-row="${row}"][data-col="${col}"]`;
      const el = mountEl.querySelector(selector);
      if (!el) return;
      el.classList.remove(clsName);
      void el.offsetWidth;
      el.classList.add(clsName);
      setTimeout(function () {
        el.classList.remove(clsName);
      }, durationMs || 520);
    }

    function playShiftCorrectionAnimation(rowIndex, shiftDelta, wrongRowValues) {
      const rowEl = mountEl.querySelector(`.partial-row[data-partial-row="${rowIndex}"]`);
      if (!rowEl || !model) return;

      rowEl.classList.add('row-shift-animating');
      const rSpec = model.partialRows[rowIndex];
      const cellSize = parseFloat(mountEl.style.getPropertyValue('--cell-size')) || 46;
      const gapPx = 6;
      const deltaPx = -1 * shiftDelta * (cellSize + gapPx);

      for (let z = 0; z < rSpec.shift; z++) {
        const zeroCol = model.totalCols - 1 - z;
        const cellEl = rowEl.querySelector(`.input-cell[data-col="${zeroCol}"]`);
        if (cellEl) {
          cellEl.classList.add('ghost-zero-reveal');
          cellEl.setAttribute('data-ghost', '0');
        }
      }

      for (let c = 0; c < model.totalCols; c++) {
        if (wrongRowValues && wrongRowValues[c] !== null) {
          const cellEl = rowEl.querySelector(`.input-cell[data-col="${c}"]`);
          if (cellEl) {
            cellEl.style.setProperty('--slide-px', deltaPx + 'px');
            cellEl.classList.add('anim-digit-slide-left');
          }
        }
      }

      setTimeout(function () {
        rowEl.classList.remove('row-shift-animating');
      }, 1400);
    }

    // Beginner Mode: No hints or animations telling where to click — student must click cells AND carries in strict mathematical order!
    function handleBeginnerCellClick(zone, row, col) {
      const step = getCurrentBeginnerStep();
      if (!step) return;

      if (phase === 'partial') {
        const r = model.partialRows[activeRow];
        const prevStep = beginnerStepIdx > 0 ? r.calcSteps[beginnerStepIdx - 1] : null;
        const pendingCarryCol =
          !settings.autoCarryBeginner &&
          prevStep &&
          prevStep.carryCol !== null &&
          prevStep.carryOut > 0 &&
          userMulCarries[prevStep.carryCol] === null
            ? prevStep.carryCol
            : null;

        const isExactMatch =
          zone === 'partial' && row === activeRow && col === step.targetCol;

        if (isExactMatch) {
          if (pendingCarryCol !== null) {
            window.MulRPG.Sound.errorBuzz();
            showDiagnostic(
              `잠깐! 앞자리 곱셈에서 받아올림이 생겼어요! 먼저 위쪽 <strong>${model.placeLabels[pendingCarryCol]}의 자리 [곱셈올림]</strong> 칸을 눌러 올림수를 표시해 주세요!`,
              'warn'
            );
            flashCellClass('mulCarry', 0, pendingCarryCol, 'cell-wrong-shake', 520);
            return;
          }

          hideDiagnostic();
          userPartials[activeRow][col] = step.expectedDigit;
          window.MulRPG.Sound.digitOk();

          if (settings.autoCarryBeginner && step.carryCol !== null && step.carryOut > 0) {
            userMulCarries[step.carryCol] = step.carryOut;
          }

          beginnerStepIdx += 1;

          if (beginnerStepIdx >= r.calcSteps.length) {
            const rowMistakeCount = problemStats.rowMistakes[activeRow] || 0;
            onRowCompleted(activeRow, {
              perfectRow: rowMistakeCount === 0,
              totalRows: model.partialRows.length
            });
            userMulCarries = Array(model.totalCols).fill(null);
            activeRow += 1;
            beginnerStepIdx = 0;
            if (activeRow >= model.partialRows.length) {
              phase = 'sum';
            }
          }
          render();
          return;
        }

        if (zone === 'partial' && userPartials[row] && userPartials[row][col] !== null) return;

        problemStats.rowMistakes[activeRow] = (problemStats.rowMistakes[activeRow] || 0) + 1;

        if (zone === 'partial' && row === activeRow && col > r.endCol) {
          problemStats.shiftErrors += 1;
          window.MulRPG.Sound.shiftAlert();
          showDiagnostic(
            `🚨 <strong>자릿값 밀기 실수!</strong> ${model.a} × ${r.multiplierValue}을 계산할 때는 오른쪽 <strong>${r.shift}칸을 띄우고</strong> ${r.placeLabel}의 자리부터 눌러야 해요!`,
            'shift'
          );
          onMistake('shift', activeRow);
        } else if (zone !== 'partial' || row !== activeRow) {
          problemStats.calcErrors += 1;
          window.MulRPG.Sound.errorBuzz();
          showDiagnostic(
            `순서 주의! 지금은 <strong>${activeRow + 1}번째 부분곱 줄</strong>을 계산할 차례예요.`,
            'warn'
          );
          onMistake('calc', activeRow);
        } else {
          problemStats.calcErrors += 1;
          window.MulRPG.Sound.errorBuzz();
          showDiagnostic(
            `순서 주의! 오른쪽 자리부터 왼쪽 순서대로 알맞은 칸을 눌러 보세요.`,
            'warn'
          );
          onMistake('calc', activeRow);
        }

        render();
        flashCellClass(zone, row, col, 'cell-wrong-shake', 480);
        return;
      }

      if (phase === 'sum') {
        const sumSteps = model.sumRow.steps;
        const prevSumStep = beginnerStepIdx > 0 ? sumSteps[beginnerStepIdx - 1] : null;
        const pendingAddCarryCol =
          !settings.autoCarryBeginner &&
          prevSumStep &&
          prevSumStep.carryCol !== null &&
          prevSumStep.carryOut > 0 &&
          userAddCarries[prevSumStep.carryCol] === null
            ? prevSumStep.carryCol
            : null;

        const isExactSum = zone === 'sum' && col === step.col;
        if (isExactSum) {
          if (pendingAddCarryCol !== null) {
            window.MulRPG.Sound.errorBuzz();
            showDiagnostic(
              `잠깐! 방금 자리 덧셈에서 10이 넘어 받아올림이 생겼어요! 먼저 <strong>${model.placeLabels[pendingAddCarryCol]}의 자리 [덧셈올림]</strong> 칸을 눌러 올림수를 표시해 주세요!`,
              'warn'
            );
            flashCellClass('addCarry', 0, pendingAddCarryCol, 'cell-wrong-shake', 520);
            return;
          }

          hideDiagnostic();
          userSum[col] = step.expectedDigit;
          window.MulRPG.Sound.digitOk();

          if (settings.autoCarryBeginner && step.carryCol !== null && step.carryOut > 0) {
            userAddCarries[step.carryCol] = step.carryOut;
          }

          beginnerStepIdx += 1;

          if (beginnerStepIdx >= sumSteps.length) {
            phase = 'done';
            locked = true;
            render();
            onProblemCompleted({
              perfectShift: problemStats.shiftErrors === 0,
              stats: Object.assign({}, problemStats)
            });
            return;
          }
          render();
          return;
        }

        if (zone === 'sum' && userSum[col] !== null) return;
        problemStats.sumErrors += 1;
        window.MulRPG.Sound.errorBuzz();
        showDiagnostic(
          `합계 순서 주의! 마지막 세로 덧셈 줄을 오른쪽(일의 자리)부터 순서대로 눌러 주세요.`,
          'warn'
        );
        onMistake('sum', -1);
        render();
        flashCellClass(zone, row, col, 'cell-wrong-shake', 480);
      }
    }

    function handleBeginnerCarryClick(zone, col) {
      if (zone === 'mulCarry') {
        if (phase !== 'partial') {
          problemStats.calcErrors += 1;
          window.MulRPG.Sound.errorBuzz();
          showDiagnostic(
            '순서 주의! 곱셈은 이미 끝났어요. 지금은 아래쪽 세로 덧셈 차례예요!',
            'warn'
          );
          onMistake('calc', -1);
          flashCellClass('mulCarry', 0, col, 'cell-wrong-shake', 480);
          return;
        }

        if (userMulCarries[col] !== null) return;

        const r = model.partialRows[activeRow];
        const currStep = r.calcSteps[beginnerStepIdx] || null;
        const prevStep = beginnerStepIdx > 0 ? r.calcSteps[beginnerStepIdx - 1] : null;

        // Valid ONLY if current step generates carry into `col` OR previous step generated carry into `col`!
        let matchedStep = null;
        if (prevStep && prevStep.carryCol === col && prevStep.carryOut > 0) {
          matchedStep = prevStep;
        } else if (currStep && currStep.carryCol === col && currStep.carryOut > 0) {
          matchedStep = currStep;
        }

        if (matchedStep) {
          hideDiagnostic();
          userMulCarries[col] = matchedStep.carryOut;
          window.MulRPG.Sound.digitOk();
          render();
          return;
        }

        // Clicked out of order or no carry exists!
        problemStats.calcErrors += 1;
        window.MulRPG.Sound.errorBuzz();
        const actualCarryInRow = r.mulCarries[col];
        if (actualCarryInRow !== null && actualCarryInRow > 0) {
          showDiagnostic(
            `순서 주의! 아직 <strong>${model.placeLabels[col]}의 자리 곱셈 올림</strong>을 표시할 차례가 아니에요! 오른쪽 자리부터 순서대로 계산해 보세요.`,
            'warn'
          );
        } else {
          showDiagnostic(
            `현재 줄에서 <strong>${model.placeLabels[col]}의 자리</strong>로 올라오는 곱셈 올림수는 없어요!`,
            'warn'
          );
        }
        onMistake('calc', activeRow);
        flashCellClass('mulCarry', 0, col, 'cell-wrong-shake', 480);
        return;
      }

      if (zone === 'addCarry') {
        // 1. Must be in sum phase (all partial product rows completed first!)
        if (phase !== 'sum') {
          problemStats.sumErrors += 1;
          window.MulRPG.Sound.errorBuzz();
          showDiagnostic(
            '순서 주의! 먼저 위쪽 <strong>부분곱 줄들</strong>을 순서대로 모두 완성한 뒤에 덧셈 올림을 계산해요!',
            'warn'
          );
          onMistake('sum', -1);
          flashCellClass('addCarry', 0, col, 'cell-wrong-shake', 480);
          return;
        }

        if (userAddCarries[col] !== null) return;

        const sumSteps = model.sumRow.steps;
        const currStep = sumSteps[beginnerStepIdx] || null;
        const prevStep = beginnerStepIdx > 0 ? sumSteps[beginnerStepIdx - 1] : null;

        // Valid ONLY if current addition column (col+1) or just-completed column (col+1) produces carry into `col`!
        let matchedSumStep = null;
        if (prevStep && prevStep.carryCol === col && prevStep.carryOut > 0) {
          matchedSumStep = prevStep;
        } else if (currStep && currStep.carryCol === col && currStep.carryOut > 0) {
          matchedSumStep = currStep;
        }

        if (matchedSumStep) {
          hideDiagnostic();
          userAddCarries[col] = matchedSumStep.carryOut;
          window.MulRPG.Sound.digitOk();
          render();
          return;
        }

        // Clicked out of order or no carry exists!
        problemStats.sumErrors += 1;
        window.MulRPG.Sound.errorBuzz();
        const actualAddCarry = model.sumRow.addCarries[col];
        if (actualAddCarry !== null && actualAddCarry > 0) {
          showDiagnostic(
            `순서 주의! 아직 <strong>${model.placeLabels[col]}의 자리 덧셈 올림</strong> 차례가 아니에요! 오른쪽(일의 자리) 덧셈부터 순서대로 진행해 주세요.`,
            'warn'
          );
        } else {
          showDiagnostic(
            `합계에서 <strong>${model.placeLabels[col]}의 자리</strong>로 올라오는 덧셈 올림수는 없어요!`,
            'warn'
          );
        }
        onMistake('sum', -1);
        flashCellClass('addCarry', 0, col, 'cell-wrong-shake', 480);
      }
    }

    function handleCellClick(zone, row, col) {
      if (locked || !model) return;

      if (difficulty === 'beginner') {
        if (zone === 'partial' || zone === 'sum') {
          handleBeginnerCellClick(zone, row, col);
        } else if (zone === 'mulCarry' || zone === 'addCarry') {
          handleBeginnerCarryClick(zone, col);
        }
        return;
      }

      window.MulRPG.Sound.tap();

      if (zone === 'mulCarry' || zone === 'addCarry') {
        if (difficulty === 'intermediate') {
          if (zone === 'addCarry' && phase !== 'sum') {
            window.MulRPG.Sound.errorBuzz();
            showDiagnostic(
              '순서 주의! 먼저 위쪽 <strong>부분곱 줄들</strong>을 모두 완성한 뒤에 덧셈 올림을 표시해요!',
              'warn'
            );
            flashCellClass('addCarry', 0, col, 'cell-wrong-shake', 480);
            return;
          }
          if (zone === 'mulCarry' && phase !== 'partial') {
            window.MulRPG.Sound.errorBuzz();
            showDiagnostic('지금은 덧셈 단계예요! 덧셈올림 칸을 이용해 보세요.', 'warn');
            return;
          }
        }
        const arr = zone === 'mulCarry' ? userMulCarries : userAddCarries;
        const maxCycle = zone === 'addCarry' ? 4 : 8;
        if (arr[col] === null) {
          arr[col] = 1;
        } else if (arr[col] < maxCycle) {
          arr[col] += 1;
        } else {
          arr[col] = null;
        }
        selectedTarget = { zone, row: 0, col };
        render();
        return;
      }

      if (difficulty === 'intermediate') {
        if (phase === 'partial' && zone === 'partial' && row === activeRow) {
          selectedTarget = { zone: 'partial', row, col };
          render();
        } else if (phase === 'sum' && zone === 'sum') {
          selectedTarget = { zone: 'sum', row: 0, col };
          render();
        }
        return;
      }

      if (difficulty === 'advanced') {
        if (zone === 'partial' || zone === 'sum') {
          selectedTarget = { zone, row, col };
          render();
        }
      }
    }

    function checkIntermediateRowDone(k) {
      const rSpec = model.partialRows[k];
      for (let c = rSpec.startCol; c <= rSpec.endCol; c++) {
        if (userPartials[k][c] !== rSpec.cellsBlankShift[c]) return false;
      }
      return true;
    }

    function checkIntermediateSumDone() {
      for (let c = 0; c < model.totalCols; c++) {
        if (userSum[c] !== model.sumRow.cells[c]) return false;
      }
      return true;
    }

    function handleIntermediateDigit(digit) {
      if (!selectedTarget) {
        showDiagnostic('먼저 숫자를 적을 <strong>네모칸을 선택</strong>해 주세요!', 'info');
        return;
      }

      const { zone, row, col } = selectedTarget;

      if (phase === 'partial' && zone === 'partial' && row === activeRow) {
        const rSpec = model.partialRows[activeRow];

        if (col > rSpec.endCol) {
          if (digit === 0) {
            window.MulRPG.Sound.zeroStamp();
            showDiagnostic(
              `맞아요, 원래 0이 오는 자리예요! 이 칸은 비워두고 <strong>${rSpec.placeLabel}의 자리(한 칸 왼쪽)</strong>부터 적어 봐요!`,
              'info'
            );
            selectedTarget = { zone: 'partial', row: activeRow, col: rSpec.endCol };
            render();
            return;
          }

          problemStats.shiftErrors += 1;
          problemStats.rowMistakes[activeRow] = (problemStats.rowMistakes[activeRow] || 0) + 1;
          window.MulRPG.Sound.shiftAlert();
          onMistake('shift', activeRow);

          const shiftDelta = col - rSpec.endCol;
          userPartials[activeRow][col] = digit;
          render();

          const snapshot = userPartials[activeRow].slice();
          playShiftCorrectionAnimation(activeRow, shiftDelta, snapshot);

          showDiagnostic(
            `🚨 <strong>자릿값 밀기 경보!</strong> ${model.a} × ${rSpec.multiplierDigit}이 아니라 <strong>${model.a} × ${rSpec.multiplierValue}</strong>이에요! 오른쪽 ${rSpec.shift}칸은 비우고 <strong>${rSpec.placeLabel}의 자리</strong>로 ${shiftDelta}칸 밀어야 해요!`,
            'shift'
          );

          setTimeout(function () {
            if (!model || phase !== 'partial' || activeRow !== row || locked) return;
            userPartials[row][col] = null;
            selectedTarget = { zone: 'partial', row, col: rSpec.endCol };
            render();
          }, 1200);
          return;
        }

        if (col < rSpec.startCol) {
          problemStats.rowMistakes[activeRow] = (problemStats.rowMistakes[activeRow] || 0) + 1;
          window.MulRPG.Sound.errorBuzz();
          onMistake('calc', activeRow);
          showDiagnostic(
            `앗! 너무 왼쪽 칸이에요! ${model.a} × ${rSpec.multiplierValue}의 자릿수를 다시 확인해 보세요.`,
            'warn'
          );
          flashCellClass('partial', activeRow, col, 'cell-wrong-shake', 480);
          return;
        }

        const expected = rSpec.cellsBlankShift[col];
        if (digit === expected) {
          hideDiagnostic();
          userPartials[activeRow][col] = digit;
          window.MulRPG.Sound.digitOk();

          if (checkIntermediateRowDone(activeRow)) {
            const rowMistakeCount = problemStats.rowMistakes[activeRow] || 0;
            onRowCompleted(activeRow, {
              perfectRow: rowMistakeCount === 0,
              totalRows: model.partialRows.length
            });
            userMulCarries = Array(model.totalCols).fill(null);
            activeRow += 1;
            selectedTarget = null;
            if (activeRow >= model.partialRows.length) {
              phase = 'sum';
            }
            render();
            return;
          }

          if (col - 1 >= rSpec.startCol && userPartials[activeRow][col - 1] === null) {
            selectedTarget = { zone: 'partial', row: activeRow, col: col - 1 };
          } else if (col + 1 <= rSpec.endCol && userPartials[activeRow][col + 1] === null) {
            selectedTarget = { zone: 'partial', row: activeRow, col: col + 1 };
          }
          render();
        } else {
          problemStats.calcErrors += 1;
          problemStats.rowMistakes[activeRow] = (problemStats.rowMistakes[activeRow] || 0) + 1;
          window.MulRPG.Sound.errorBuzz();
          onMistake('calc', activeRow);
          showDiagnostic(
            `💡 <strong>${model.placeLabels[col]}의 자리</strong> 숫자가 달라요! 구구단 또는 받아올림을 확인해 보세요.`,
            'warn'
          );
          render();
          flashCellClass('partial', activeRow, col, 'cell-wrong-shake', 480);
        }
        return;
      }

      if (phase === 'sum' && zone === 'sum') {
        const expected = model.sumRow.cells[col];
        if (digit === expected) {
          hideDiagnostic();
          userSum[col] = digit;
          window.MulRPG.Sound.digitOk();

          if (checkIntermediateSumDone()) {
            phase = 'done';
            locked = true;
            render();
            onProblemCompleted({
              perfectShift: problemStats.shiftErrors === 0,
              stats: Object.assign({}, problemStats)
            });
            return;
          }

          if (col - 1 >= 0 && userSum[col - 1] === null) {
            selectedTarget = { zone: 'sum', row: 0, col: col - 1 };
          } else if (col + 1 < model.totalCols && userSum[col + 1] === null) {
            selectedTarget = { zone: 'sum', row: 0, col: col + 1 };
          }
          render();
        } else {
          problemStats.sumErrors += 1;
          window.MulRPG.Sound.errorBuzz();
          onMistake('sum', -1);
          showDiagnostic(
            `💡 합계의 <strong>${model.placeLabels[col]}의 자리</strong> 덧셈을 다시 확인해 보세요!`,
            'warn'
          );
          render();
          flashCellClass('sum', 0, col, 'cell-wrong-shake', 480);
        }
      }
    }

    function handleAdvancedDigit(digit) {
      if (!selectedTarget) {
        selectedTarget = { zone: 'partial', row: 0, col: model.totalCols - 1 };
      }
      const { zone, row, col } = selectedTarget;
      hideDiagnostic();
      window.MulRPG.Sound.tap();

      if (zone === 'partial') {
        userPartials[row][col] = digit;
        if (settings.advCursorDir === 'left' && col > 0) {
          selectedTarget = { zone: 'partial', row, col: col - 1 };
        } else if (settings.advCursorDir === 'right' && col < model.totalCols - 1) {
          selectedTarget = { zone: 'partial', row, col: col + 1 };
        }
        render();
      } else if (zone === 'sum') {
        userSum[col] = digit;
        if (settings.advCursorDir === 'left' && col > 0) {
          selectedTarget = { zone: 'sum', row: 0, col: col - 1 };
        } else if (settings.advCursorDir === 'right' && col < model.totalCols - 1) {
          selectedTarget = { zone: 'sum', row: 0, col: col + 1 };
        }
        render();
      }
    }

    function inputDigit(d) {
      if (locked || !model) return;
      const digit = Number(d);
      if (Number.isNaN(digit) || digit < 0 || digit > 9) return;

      if (selectedTarget && (selectedTarget.zone === 'mulCarry' || selectedTarget.zone === 'addCarry')) {
        window.MulRPG.Sound.tap();
        const val = digit === 0 ? null : digit;
        if (selectedTarget.zone === 'mulCarry') {
          userMulCarries[selectedTarget.col] = val;
        } else {
          userAddCarries[selectedTarget.col] = val;
        }
        selectedTarget = null;
        render();
        return;
      }

      if (difficulty === 'beginner') {
        return;
      } else if (difficulty === 'intermediate') {
        handleIntermediateDigit(digit);
      } else {
        handleAdvancedDigit(digit);
      }
    }

    function clearSelected() {
      if (locked || !model) return;
      if (!selectedTarget) return;
      window.MulRPG.Sound.tap();
      const { zone, row, col } = selectedTarget;

      if (zone === 'mulCarry') {
        userMulCarries[col] = null;
      } else if (zone === 'addCarry') {
        userAddCarries[col] = null;
      } else if (difficulty === 'advanced') {
        if (zone === 'partial') userPartials[row][col] = null;
        if (zone === 'sum') userSum[col] = null;
      }
      render();
    }

    function clearAllCarries() {
      if (!model) return;
      window.MulRPG.Sound.tap();
      userMulCarries = Array(model.totalCols).fill(null);
      userAddCarries = Array(model.totalCols).fill(null);
      render();
    }

    function clearCurrentRow() {
      if (locked || !model || difficulty === 'beginner') return;
      window.MulRPG.Sound.tap();
      if (difficulty === 'intermediate') {
        if (phase === 'partial') {
          userPartials[activeRow] = Array(model.totalCols).fill(null);
          selectedTarget = null;
        } else if (phase === 'sum') {
          userSum = Array(model.totalCols).fill(null);
          selectedTarget = null;
        }
      } else if (difficulty === 'advanced' && selectedTarget) {
        if (selectedTarget.zone === 'partial') {
          userPartials[selectedTarget.row] = Array(model.totalCols).fill(null);
        } else if (selectedTarget.zone === 'sum') {
          userSum = Array(model.totalCols).fill(null);
        }
      }
      hideDiagnostic();
      render();
    }

    function moveSelectionByArrow(key) {
      if (locked || !model || difficulty === 'beginner') return;
      if (!selectedTarget) {
        if (difficulty === 'intermediate') {
          selectedTarget =
            phase === 'sum'
              ? { zone: 'sum', row: 0, col: model.totalCols - 1 }
              : { zone: 'partial', row: activeRow, col: model.totalCols - 1 };
        } else {
          selectedTarget = { zone: 'partial', row: 0, col: model.totalCols - 1 };
        }
        render();
        return;
      }

      let { zone, row, col } = selectedTarget;
      if (zone === 'mulCarry' || zone === 'addCarry') {
        if (key === 'ArrowLeft' && col > 0) col -= 1;
        if (key === 'ArrowRight' && col < model.totalCols - 1) col += 1;
        selectedTarget = { zone, row: 0, col };
        render();
        return;
      }

      if (key === 'ArrowLeft' && col > 0) col -= 1;
      if (key === 'ArrowRight' && col < model.totalCols - 1) col += 1;

      if (difficulty === 'advanced') {
        if (key === 'ArrowDown') {
          if (zone === 'partial') {
            if (row < model.partialRows.length - 1) {
              row += 1;
            } else {
              zone = 'sum';
              row = 0;
            }
          }
        } else if (key === 'ArrowUp') {
          if (zone === 'sum') {
            zone = 'partial';
            row = model.partialRows.length - 1;
          } else if (zone === 'partial' && row > 0) {
            row -= 1;
          }
        }
      }

      selectedTarget = { zone, row, col };
      render();
    }

    function submitAdvanced() {
      if (locked || !model || difficulty !== 'advanced') return;

      const diagnosis = window.MulRPG.MathEngine.diagnoseFullSubmission(
        model,
        userPartials,
        userSum,
        'advanced'
      );

      if (diagnosis.isCorrect) {
        hideDiagnostic();
        phase = 'done';
        locked = true;
        render();
        onProblemCompleted({
          perfectShift: problemStats.shiftErrors === 0,
          stats: Object.assign({}, problemStats),
          advancedOneShot:
            problemStats.shiftErrors === 0 &&
            problemStats.calcErrors === 0 &&
            problemStats.sumErrors === 0
        });
        return;
      }

      const err = diagnosis.primaryError;
      if (!err) return;

      if (err.type === 'SHIFT_ERROR' || err.type === 'OVER_SHIFT_ERROR') {
        problemStats.shiftErrors += 1;
        window.MulRPG.Sound.shiftAlert();
        onMistake('shift', err.rowIndex);
        showDiagnostic(`🚨 <strong>자릿값 오류 진단!</strong> ${err.message}`, 'shift');

        const rowEl = mountEl.querySelector(`.partial-row[data-partial-row="${err.rowIndex}"]`);
        if (rowEl) rowEl.classList.add('row-error-highlight');

        if (err.type === 'SHIFT_ERROR' && err.shiftDelta > 0) {
          playShiftCorrectionAnimation(err.rowIndex, err.shiftDelta, userPartials[err.rowIndex]);
        }

        selectedTarget = {
          zone: 'partial',
          row: err.rowIndex,
          col: model.partialRows[err.rowIndex].endCol
        };
      } else if (err.type === 'EMPTY_ROW' || err.type === 'ARITHMETIC_ERROR') {
        problemStats.calcErrors += 1;
        window.MulRPG.Sound.errorBuzz();
        onMistake('calc', err.rowIndex);
        showDiagnostic(`💡 <strong>부분곱 확인!</strong> ${err.message}`, 'warn');
        const rowEl = mountEl.querySelector(`.partial-row[data-partial-row="${err.rowIndex}"]`);
        if (rowEl) rowEl.classList.add('row-error-highlight');
        selectedTarget = {
          zone: 'partial',
          row: err.rowIndex,
          col: model.partialRows[err.rowIndex].endCol
        };
      } else {
        problemStats.sumErrors += 1;
        window.MulRPG.Sound.errorBuzz();
        onMistake('sum', -1);
        showDiagnostic(`➕ <strong>합계 확인!</strong> ${err.message}`, 'warn');
        const sumEl = mountEl.querySelector('.sum-row');
        if (sumEl) sumEl.classList.add('row-error-highlight');
        selectedTarget = { zone: 'sum', row: 0, col: model.totalCols - 1 };
      }
    }

    mountEl.addEventListener('click', function (e) {
      const pickBtn = e.target.closest('[data-carry-pick]');
      if (pickBtn) {
        inputDigit(Number(pickBtn.getAttribute('data-carry-pick')));
        return;
      }
      const btn = e.target.closest('[data-zone]');
      if (!btn) return;
      const zone = btn.getAttribute('data-zone');
      const row = Number(btn.getAttribute('data-row') || 0);
      const col = Number(btn.getAttribute('data-col') || 0);
      handleCellClick(zone, row, col);
    });

    return {
      loadProblem,
      setLocked,
      updateSettings,
      inputDigit,
      clearSelected,
      clearAllCarries,
      clearCurrentRow,
      moveSelectionByArrow,
      submitAdvanced
    };
  }

  window.MulRPG.createGridController = createGridController;
})();
