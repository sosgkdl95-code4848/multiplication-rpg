(function () {
  'use strict';

  window.MulRPG = window.MulRPG || {};

  const PLACE_NAMES = ['십억', '억', '천만', '백만', '십만', '만', '천', '백', '십', '일'];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function buildNumberFromDigits(len, minDigit, maxDigit, allowZeroInner) {
    const digits = [];
    for (let i = 0; i < len; i++) {
      if (i === 0) {
        digits.push(randInt(Math.max(1, minDigit), maxDigit));
      } else {
        const low = allowZeroInner ? Math.min(0, minDigit) : Math.max(1, minDigit);
        digits.push(randInt(low, maxDigit));
      }
    }
    return Number(digits.join(''));
  }

  function hasAnyMulCarry(a, b) {
    const strA = String(a);
    const strB = String(b);
    for (let j = 0; j < strB.length; j++) {
      const db = Number(strB[j]);
      for (let i = 0; i < strA.length; i++) {
        if (Number(strA[i]) * db >= 10) return true;
      }
    }
    return false;
  }

  function generateProblem(digitsA, digitsB, options) {
    const opts = options || {};
    const carryMode = opts.carryMode || 'normal'; // 'none' | 'light' | 'normal' | 'hard'
    const dA = Math.max(2, Math.min(5, Number(digitsA) || 2));
    const dB = Math.max(2, Math.min(5, Number(digitsB) || 2));

    if (carryMode === 'none') {
      for (let attempt = 0; attempt < 120; attempt++) {
        const a = buildNumberFromDigits(dA, 1, 3, false);
        const b = buildNumberFromDigits(dB, 1, 3, false);
        if (!hasAnyMulCarry(a, b)) {
          return { a, b };
        }
      }
    }

    if (carryMode === 'light') {
      const a = buildNumberFromDigits(dA, 1, 4, false);
      const b = buildNumberFromDigits(dB, 1, 4, false);
      return { a, b };
    }

    if (carryMode === 'hard') {
      const a = buildNumberFromDigits(dA, 3, 9, false);
      const b = buildNumberFromDigits(dB, 3, 9, false);
      return { a, b };
    }

    // 'normal': allow occasional 0 inside multiplicand A for realism, keep B digits 1..9 so every shift row is active
    const a = buildNumberFromDigits(dA, 1, 9, dA >= 3 && Math.random() < 0.25);
    const b = buildNumberFromDigits(dB, 1, 9, false);
    return { a, b };
  }

  function buildGridModel(aInput, bInput) {
    const a = Math.max(1, Math.floor(Number(aInput)));
    const b = Math.max(1, Math.floor(Number(bInput)));
    const product = a * b;

    const strA = String(a);
    const strB = String(b);
    const strProd = String(product);

    let maxLen = Math.max(strA.length, strB.length, strProd.length);
    for (let k = 0; k < strB.length; k++) {
      const db = Number(strB[strB.length - 1 - k]);
      const rawStr = String(a * db);
      maxLen = Math.max(maxLen, rawStr.length + k);
    }
    const totalCols = maxLen;

    const placeLabels = PLACE_NAMES.slice(PLACE_NAMES.length - totalCols);

    const topRow = Array(totalCols).fill(null);
    for (let i = 0; i < strA.length; i++) {
      topRow[totalCols - strA.length + i] = Number(strA[i]);
    }

    const bottomRow = Array(totalCols).fill(null);
    for (let i = 0; i < strB.length; i++) {
      bottomRow[totalCols - strB.length + i] = Number(strB[i]);
    }

    const partialRows = [];
    for (let k = 0; k < strB.length; k++) {
      const bIdx = strB.length - 1 - k;
      const multiplierDigit = Number(strB[bIdx]);
      const multiplierCol = totalCols - 1 - k;
      const placePower = Math.pow(10, k);
      const multiplierValue = multiplierDigit * placePower;
      const rawValue = a * multiplierDigit;
      const shiftedValue = rawValue * placePower;
      const strRaw = String(rawValue);

      const cellsWithZero = Array(totalCols).fill(null);
      const cellsBlankShift = Array(totalCols).fill(null);

      // Trailing k zeros for Beginner mode
      for (let z = 0; z < k; z++) {
        cellsWithZero[totalCols - 1 - z] = 0;
      }

      // Place raw digits ending at totalCols - 1 - k
      const endCol = totalCols - 1 - k;
      const startCol = endCol - strRaw.length + 1;
      for (let i = 0; i < strRaw.length; i++) {
        const digit = Number(strRaw[i]);
        cellsWithZero[startCol + i] = digit;
        cellsBlankShift[startCol + i] = digit;
      }

      // Compute step-by-step multiplication carries (right-to-left across digits of A)
      const mulCarries = Array(totalCols).fill(null);
      const calcSteps = [];

      // In Beginner mode, trailing zeros are entered first from ones place up to shift-1
      const zeroSteps = [];
      for (let z = 0; z < k; z++) {
        zeroSteps.push({
          kind: 'SHIFT_ZERO',
          targetCol: totalCols - 1 - z,
          expectedDigit: 0,
          bCol: multiplierCol
        });
      }

      if (multiplierDigit === 0) {
        calcSteps.push({
          kind: 'CALC_DIGIT',
          aCol: totalCols - 1,
          bCol: multiplierCol,
          targetCol: endCol,
          expectedDigit: 0,
          carryIn: 0,
          carryOut: 0,
          carryCol: null
        });
      } else {
        let carry = 0;
        for (let i = strA.length - 1; i >= 0; i--) {
          const aCol = totalCols - strA.length + i;
          const digitA = Number(strA[i]);
          const stepVal = digitA * multiplierDigit + carry;
          const targetCol = endCol - (strA.length - 1 - i);

          if (i > 0) {
            const expectedDigit = stepVal % 10;
            const carryOut = Math.floor(stepVal / 10);
            const carryCol = aCol - 1;
            if (carryOut > 0) {
              mulCarries[carryCol] = carryOut;
            }
            calcSteps.push({
              kind: 'CALC_DIGIT',
              aCol,
              bCol: multiplierCol,
              targetCol,
              expectedDigit,
              carryIn: carry,
              carryOut,
              carryCol: carryOut > 0 ? carryCol : null
            });
            carry = carryOut;
          } else {
            // Most significant digit of A: may produce 1 or 2 digits in partial product
            const expectedOnes = stepVal % 10;
            const overflowDigit = Math.floor(stepVal / 10);
            calcSteps.push({
              kind: 'CALC_DIGIT',
              aCol,
              bCol: multiplierCol,
              targetCol,
              expectedDigit: expectedOnes,
              carryIn: carry,
              carryOut: 0,
              carryCol: null
            });
            if (overflowDigit > 0) {
              calcSteps.push({
                kind: 'OVERFLOW_DIGIT',
                aCol,
                bCol: multiplierCol,
                targetCol: targetCol - 1,
                expectedDigit: overflowDigit,
                carryIn: 0,
                carryOut: 0,
                carryCol: null
              });
            }
          }
        }
      }

      partialRows.push({
        rowIndex: k,
        shift: k,
        multiplierDigit,
        multiplierCol,
        multiplierValue,
        placePower,
        placeLabel: PLACE_NAMES[PLACE_NAMES.length - 1 - k] || '',
        rawValue,
        shiftedValue,
        strRaw,
        startCol,
        endCol,
        cellsWithZero,
        cellsBlankShift,
        mulCarries,
        beginnerSteps: zeroSteps.concat(calcSteps),
        calcSteps
      });
    }

    // Build Final Sum Row & Addition Carries
    const sumCells = Array(totalCols).fill(null);
    for (let i = 0; i < strProd.length; i++) {
      sumCells[totalCols - strProd.length + i] = Number(strProd[i]);
    }

    const addCarries = Array(totalCols).fill(null);
    const sumSteps = [];
    let sumCarry = 0;
    for (let col = totalCols - 1; col >= 0; col--) {
      let colTotal = sumCarry;
      let hasAnyDigit = sumCarry > 0 || col >= totalCols - strProd.length;
      for (let k = 0; k < partialRows.length; k++) {
        const d = partialRows[k].cellsWithZero[col];
        if (d !== null) {
          colTotal += d;
          hasAnyDigit = true;
        }
      }
      if (!hasAnyDigit && sumCells[col] === null) continue;

      const expectedDigit = colTotal % 10;
      const carryOut = Math.floor(colTotal / 10);
      const carryCol = col > 0 ? col - 1 : null;
      if (carryOut > 0 && carryCol !== null) {
        addCarries[carryCol] = carryOut;
      }
      sumSteps.push({
        col,
        expectedDigit,
        carryIn: sumCarry,
        carryOut,
        carryCol: carryOut > 0 ? carryCol : null
      });
      sumCarry = carryOut;
    }

    return {
      a,
      b,
      product,
      digitsA: strA.length,
      digitsB: strB.length,
      totalCols,
      placeLabels,
      topRow,
      bottomRow,
      partialRows,
      sumRow: {
        cells: sumCells,
        addCarries,
        steps: sumSteps
      }
    };
  }

  function normalizeCell(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  function buildCandidateRow(totalCols, strRaw, shift, fillTrailingZero) {
    const arr = Array(totalCols).fill(null);
    if (fillTrailingZero) {
      for (let z = 0; z < shift; z++) {
        if (totalCols - 1 - z >= 0) arr[totalCols - 1 - z] = 0;
      }
    }
    const endCol = totalCols - 1 - shift;
    const startCol = endCol - strRaw.length + 1;
    if (startCol < 0) return null;
    for (let i = 0; i < strRaw.length; i++) {
      arr[startCol + i] = Number(strRaw[i]);
    }
    return arr;
  }

  function arraysMatchRow(userArr, targetArr) {
    if (!targetArr || userArr.length !== targetArr.length) return false;
    for (let i = 0; i < targetArr.length; i++) {
      const u = normalizeCell(userArr[i]);
      const t = targetArr[i];
      if (u !== t) {
        // Allow optional leading 0 only if user explicitly typed 0? No, leading 0 in vertical math should not be encouraged, keep strict on leading nulls
        return false;
      }
    }
    return true;
  }

  function rowToInteger(userArr) {
    // Interprets placed digits according to their column place value!
    // Wait: if user wrote [null, 4, 6] in 3 cols, column values are 4*10 + 6*1 = 46!
    let hasDigit = false;
    let total = 0;
    const n = userArr.length;
    for (let col = 0; col < n; col++) {
      const d = normalizeCell(userArr[col]);
      if (d !== null) {
        hasDigit = true;
        total += d * Math.pow(10, n - 1 - col);
      }
    }
    return hasDigit ? total : null;
  }

  function diagnoseRow(model, rowIndex, userRowRaw, difficulty) {
    const rowSpec = model.partialRows[rowIndex];
    const userRow = userRowRaw.map(normalizeCell);
    const isEmpty = userRow.every((v) => v === null);

    if (isEmpty) {
      return {
        isCorrect: false,
        type: 'EMPTY_ROW',
        rowIndex,
        message: `${rowIndex + 1}번째 부분곱 줄이 비어 있어요!`
      };
    }

    // Check exact valid match
    const matchBlank = arraysMatchRow(userRow, rowSpec.cellsBlankShift);
    const matchZero = arraysMatchRow(userRow, rowSpec.cellsWithZero);

    // Also allow mixed trailing zeros (e.g. in 3rd row user wrote one 0 or both 0s) as long as non-shifted digits match!
    let matchHybridValid = false;
    if (rowSpec.shift > 0) {
      matchHybridValid = true;
      for (let c = 0; c < model.totalCols; c++) {
        const u = userRow[c];
        if (c > rowSpec.endCol) {
          if (u !== null && u !== 0) {
            matchHybridValid = false;
            break;
          }
        } else {
          if (u !== rowSpec.cellsBlankShift[c]) {
            matchHybridValid = false;
            break;
          }
        }
      }
    }

    if (difficulty === 'beginner') {
      if (matchZero) {
        return { isCorrect: true, type: 'OK', rowIndex };
      }
    } else {
      if (matchBlank || matchZero || matchHybridValid) {
        return { isCorrect: true, type: 'OK', rowIndex };
      }
    }

    // 1. Check UNDER-SHIFT error (classic mistake: e.g. 23*20 written as 46 at shift 0 instead of 460 at shift 1!)
    for (let wrongShift = 0; wrongShift < rowSpec.shift; wrongShift++) {
      const candBlank = buildCandidateRow(model.totalCols, rowSpec.strRaw, wrongShift, false);
      const candZero = buildCandidateRow(model.totalCols, rowSpec.strRaw, wrongShift, true);
      if (arraysMatchRow(userRow, candBlank) || arraysMatchRow(userRow, candZero)) {
        const shiftDelta = rowSpec.shift - wrongShift;
        return {
          isCorrect: false,
          type: 'SHIFT_ERROR',
          direction: 'LEFT',
          rowIndex,
          wrongShift,
          expectedShift: rowSpec.shift,
          shiftDelta,
          rawValue: rowSpec.rawValue,
          shiftedValue: rowSpec.shiftedValue,
          multiplierDigit: rowSpec.multiplierDigit,
          multiplierValue: rowSpec.multiplierValue,
          message: `잠깐! ${model.a} × ${rowSpec.multiplierDigit}이 아니라 ${model.a} × ${rowSpec.multiplierValue}(=${rowSpec.shiftedValue})이에요! 왼쪽으로 ${shiftDelta}칸 밀어서 ${rowSpec.placeLabel}의 자리부터 적어야 해요!`
        };
      }
    }

    // 2. Check OVER-SHIFT error (shifted too far left)
    for (let wrongShift = rowSpec.shift + 1; wrongShift <= model.totalCols - rowSpec.strRaw.length; wrongShift++) {
      const candBlank = buildCandidateRow(model.totalCols, rowSpec.strRaw, wrongShift, false);
      const candZero = buildCandidateRow(model.totalCols, rowSpec.strRaw, wrongShift, true);
      if (arraysMatchRow(userRow, candBlank) || arraysMatchRow(userRow, candZero)) {
        const shiftDelta = wrongShift - rowSpec.shift;
        return {
          isCorrect: false,
          type: 'OVER_SHIFT_ERROR',
          direction: 'RIGHT',
          rowIndex,
          wrongShift,
          expectedShift: rowSpec.shift,
          shiftDelta,
          message: `앗! 너무 왼쪽으로 밀었어요! ${rowSpec.rowIndex + 1}번째 줄은 ${rowSpec.placeLabel}의 자리(오른쪽에서 ${rowSpec.shift + 1}번째 칸)에 맞춰 적어야 해요!`
        };
      }
    }

    // 3. Check if user wrote ANY non-zero digit inside the forbidden right-shift columns!
    for (let z = 0; z < rowSpec.shift; z++) {
      const col = model.totalCols - 1 - z;
      if (userRow[col] !== null && userRow[col] !== 0) {
        return {
          isCorrect: false,
          type: 'SHIFT_ERROR',
          direction: 'LEFT',
          rowIndex,
          wrongShift: z,
          expectedShift: rowSpec.shift,
          shiftDelta: rowSpec.shift - z,
          rawValue: rowSpec.rawValue,
          shiftedValue: rowSpec.shiftedValue,
          multiplierDigit: rowSpec.multiplierDigit,
          multiplierValue: rowSpec.multiplierValue,
          message: `자릿값 주의! ${rowSpec.multiplierValue}을 곱하는 줄이라 오른쪽 ${rowSpec.shift}칸은 비워두고(0의 자리) ${rowSpec.placeLabel}의 자리부터 적어야 해요!`
        };
      }
    }

    // 4. Otherwise it's a multiplication / carry calculation error
    return {
      isCorrect: false,
      type: 'ARITHMETIC_ERROR',
      rowIndex,
      expectedValue: rowSpec.shiftedValue,
      message: `${rowIndex + 1}번째 줄 계산을 다시 확인해 볼까요? (${model.a} × ${rowSpec.multiplierDigit} 계산 또는 받아올림 확인!)`
    };
  }

  function diagnoseFullSubmission(model, userPartialRows, userSumRowRaw, difficulty) {
    const rowResults = [];
    let allRowsCorrect = true;
    let firstShiftError = null;
    let firstRowError = null;

    for (let k = 0; k < model.partialRows.length; k++) {
      const res = diagnoseRow(model, k, userPartialRows[k] || [], difficulty || 'advanced');
      rowResults.push(res);
      if (!res.isCorrect) {
        allRowsCorrect = false;
        if (!firstRowError) firstRowError = res;
        if (!firstShiftError && (res.type === 'SHIFT_ERROR' || res.type === 'OVER_SHIFT_ERROR')) {
          firstShiftError = res;
        }
      }
    }

    const userSumRow = (userSumRowRaw || []).map(normalizeCell);
    const sumIsEmpty = userSumRow.every((v) => v === null);
    const sumCorrect = arraysMatchRow(userSumRow, model.sumRow.cells);

    if (allRowsCorrect && sumCorrect) {
      return {
        isCorrect: true,
        rowResults,
        sumCorrect: true,
        primaryError: null
      };
    }

    // Check if user's wrong sum equals the sum of their shifted-wrong rows (like 69 + 46 = 115!)
    let userImpliedSum = 0;
    for (let k = 0; k < model.partialRows.length; k++) {
      const v = rowToInteger(userPartialRows[k] || []);
      if (v !== null) userImpliedSum += v;
    }
    const userEnteredSumVal = rowToInteger(userSumRow);

    if (firstShiftError) {
      let extraNote = '';
      if (userEnteredSumVal !== null && userEnteredSumVal === userImpliedSum && userEnteredSumVal !== model.product) {
        extraNote = ` (자릿값을 밀지 않고 더해서 ${userEnteredSumVal}이 되었어요 → 바른 답은 ${model.product}!)`;
      }
      return {
        isCorrect: false,
        rowResults,
        sumCorrect,
        primaryError: Object.assign({}, firstShiftError, {
          message: firstShiftError.message + extraNote
        })
      };
    }

    if (firstRowError) {
      return {
        isCorrect: false,
        rowResults,
        sumCorrect,
        primaryError: firstRowError
      };
    }

    // All partial rows are right, only final sum is wrong or empty!
    return {
      isCorrect: false,
      rowResults,
      sumCorrect: false,
      primaryError: {
        isCorrect: false,
        type: sumIsEmpty ? 'EMPTY_SUM' : 'SUM_ERROR',
        rowIndex: -1,
        message: sumIsEmpty
          ? '마지막 합계 줄까지 채워야 공격이 완성돼요!'
          : '부분곱은 모두 정확해요! 마지막 세로 덧셈(또는 덧셈 받아올림)을 다시 확인해 보세요!'
      }
    };
  }

  window.MulRPG.MathEngine = {
    PLACE_NAMES,
    generateProblem,
    buildGridModel,
    diagnoseRow,
    diagnoseFullSubmission,
    normalizeCell,
    rowToInteger
  };
})();
