import test from 'node:test';
import assert from 'node:assert/strict';
import {
  T568B_ORDER,
  EXERCISES,
  getVisiblePinOrder,
  createInitialState,
  resetAll,
  switchExercise,
  setActiveEnd,
  flipPlug,
  swapWires,
  selectOrSwapPin,
  recrimpEnd,
  runBasicTest,
  runPairCheck,
  runLinkNegotiation,
  getCurrentExerciseState,
  buildCompletionResult,
} from '../src/components/Study/cable/cable.mjs';

test('初始练习一：远端 8 号未压接，基础通断显示 8 号暗，重压后可协商 1Gbps', () => {
  let state = createInitialState();
  assert.equal(state.currentExerciseId, 'open_pin8');
  assert.equal(state.hasCompletedAny, false);

  state = runBasicTest(state);
  let curr = getCurrentExerciseState(state);
  assert.equal(curr.basicTest.allStraight, false);
  assert.deepEqual(curr.basicTest.openPins, [8]);
  assert.equal(curr.basicTest.pins[7].status, 'open');

  // 未修复时协商降速百兆并区分断线反馈
  state = runLinkNegotiation(state);
  curr = getCurrentExerciseState(state);
  assert.equal(curr.negotiation.passed, false);
  assert.equal(curr.negotiation.faultType, 'open');
  assert.equal(curr.negotiation.speedMbps, 100);

  // 在远端 B 重压水晶头后，旧测试立即失效
  state = setActiveEnd(state, 'B');
  state = recrimpEnd(state, 'B');
  curr = getCurrentExerciseState(state);
  assert.equal(curr.testStale, true);
  assert.equal(curr.basicTest, null);
  assert.equal(curr.pairCheck, null);
  assert.equal(curr.negotiation, null);

  // 复测通断 -> 线对检查 -> 协商 1Gbps
  state = runBasicTest(state);
  state = runPairCheck(state);
  state = runLinkNegotiation(state);
  curr = getCurrentExerciseState(state);
  assert.equal(curr.basicTest.allStraight, true);
  assert.equal(curr.pairCheck.compliantT568B, true);
  assert.equal(curr.negotiation.passed, true);
  assert.equal(curr.negotiation.speedMbps, 1000);
  assert.equal(state.hasCompletedAny, true);
});

test('练习二：远端错序交换（7/8 交叉），交换修复后通过 T568B 与千兆协商', () => {
  let state = createInitialState();
  state = switchExercise(state, 'swap_remote');

  state = runBasicTest(state);
  let curr = getCurrentExerciseState(state);
  assert.equal(curr.basicTest.allStraight, false);
  assert.deepEqual(curr.basicTest.crossedPins, ['7→8', '8→7']);

  state = runLinkNegotiation(state);
  curr = getCurrentExerciseState(state);
  assert.equal(curr.negotiation.faultType, 'miswire');
  assert.equal(curr.negotiation.speedMbps, 100);
  assert.equal(curr.negotiation.passed, false);

  // 使用点选两根交换修复远端 B 第 7、8 针
  state = setActiveEnd(state, 'B');
  state = selectOrSwapPin(state, 7);
  state = selectOrSwapPin(state, 8);
  curr = getCurrentExerciseState(state);
  assert.equal(curr.testStale, true);
  assert.deepEqual(curr.endB.wires, [...T568B_ORDER]);

  state = runBasicTest(state);
  state = runPairCheck(state);
  state = runLinkNegotiation(state);
  curr = getCurrentExerciseState(state);
  assert.equal(curr.negotiation.passed, true);
  assert.equal(curr.negotiation.speedMbps, 1000);
});

test('练习三：两端同错导致拆对，基础通断灯全亮直通但不得判定拆对，独立线对检查捕获 3/6 与 4/5 拆对', () => {
  let state = createInitialState();
  state = switchExercise(state, 'split_pair');

  // 1. 基础通断灯必须 1-8 全亮直通，且不直接判定拆对
  state = runBasicTest(state);
  let curr = getCurrentExerciseState(state);
  assert.equal(curr.basicTest.allStraight, true);
  assert.equal(curr.basicTest.openPins.length, 0);
  assert.equal(curr.basicTest.crossedPins.length, 0);
  assert.match(curr.basicTest.summary, /无法识别/);

  // 2. 独立线对检查发现 3/6 和 4/5 拆对
  state = runPairCheck(state);
  curr = getCurrentExerciseState(state);
  assert.equal(curr.pairCheck.hasSplitPair, true);
  assert.equal(curr.pairCheck.compliantT568B, false);
  const p36 = curr.pairCheck.pairs.find((p) => p.id === '3/6');
  const p45 = curr.pairCheck.pairs.find((p) => p.id === '4/5');
  assert.equal(p36.status, 'split');
  assert.equal(p45.status, 'split');

  // 3. 协商反馈区分拆对
  state = runLinkNegotiation(state);
  curr = getCurrentExerciseState(state);
  assert.equal(curr.negotiation.faultType, 'split_pair');
  assert.equal(curr.negotiation.passed, false);

  // 4. 修复 A、B 两端为 T568B（当前为 WO,O,WG,G,B,WB,WBr,Br -> 需将 G 移到 6，B/WB 移到 4/5）
  for (const end of ['A', 'B']) {
    state = swapWires(state, end, 4, 6); // 4=WB, 6=G
    state = swapWires(state, end, 4, 5); // 4=B, 5=WB
  }
  state = runBasicTest(state);
  state = runPairCheck(state);
  state = runLinkNegotiation(state);
  curr = getCurrentExerciseState(state);
  assert.equal(curr.pairCheck.hasSplitPair, false);
  assert.equal(curr.pairCheck.compliantT568B, true);
  assert.equal(curr.negotiation.passed, true);
  assert.equal(curr.negotiation.speedMbps, 1000);
});

test('翻面反转可见针号顺序，且通关仅通知一次、重玩后可再次通知', () => {
  let state = createInitialState();
  assert.deepEqual(getVisiblePinOrder(getCurrentExerciseState(state).orientation), [1, 2, 3, 4, 5, 6, 7, 8]);

  state = flipPlug(state);
  assert.equal(getCurrentExerciseState(state).orientation, 'clip');
  assert.deepEqual(getVisiblePinOrder(getCurrentExerciseState(state).orientation), [8, 7, 6, 5, 4, 3, 2, 1]);

  // 模拟组件事件处理器中的单次通关通知逻辑
  let notifyCount = 0;
  const runNegotiateAndNotify = (currState) => {
    const next = runLinkNegotiation(currState);
    if (!currState.hasCompletedAny && next.hasCompletedAny) {
      notifyCount += 1;
      const res = buildCompletionResult(next);
      assert.equal(res.passed, true);
      assert.equal(res.speedMbps, 1000);
    }
    return next;
  };

  // 完成练习一触发第 1 次通知
  state = recrimpEnd(state, 'B');
  state = runNegotiateAndNotify(state);
  assert.equal(notifyCount, 1);

  // 再完成练习二，不应重复触发通知
  state = switchExercise(state, 'swap_remote');
  state = swapWires(state, 'B', 7, 8);
  state = runNegotiateAndNotify(state);
  assert.equal(notifyCount, 1);

  // 重玩后再次完成一题，可再次触发通知
  state = resetAll();
  assert.equal(state.hasCompletedAny, false);
  assert.equal(EXERCISES.length, 3);
  state = recrimpEnd(state, 'B');
  state = runNegotiateAndNotify(state);
  assert.equal(notifyCount, 2);
});

test('两端同用 T568A 时四对完整，能模拟千兆，但不满足本题指定的 T568B', () => {
  let state = recrimpEnd(createInitialState(), 'B');
  for (const end of ['A', 'B']) {
    state = swapWires(state, end, 1, 3);
    state = swapWires(state, end, 2, 6);
  }
  state = runLinkNegotiation(runPairCheck(runBasicTest(state)));
  const curr = getCurrentExerciseState(state);
  assert.equal(curr.basicTest.allStraight, true);
  assert.equal(curr.pairCheck.hasSplitPair, false);
  assert.equal(curr.pairCheck.allPairsIntact, true);
  assert.equal(curr.negotiation.speedMbps, 1000);
  assert.equal(curr.negotiation.faultType, 'non_t568b');
  assert.equal(state.hasCompletedAny, false);
});

test('切题和翻转不修改接线，换针只清空当前练习的测量结果', () => {
  const tested = runLinkNegotiation(runPairCheck(runBasicTest(createInitialState('split_pair'))));
  const first = getCurrentExerciseState(tested);
  let state = flipPlug(tested);
  assert.deepEqual(getCurrentExerciseState(state).endB, first.endB);
  state = switchExercise(state, 'swap_remote');
  state = runLinkNegotiation(runPairCheck(runBasicTest(state)));
  state = selectOrSwapPin(selectOrSwapPin(state, 7), 8);
  const curr = getCurrentExerciseState(state);
  assert.deepEqual(curr.endB.wires, T568B_ORDER);
  assert.deepEqual([curr.basicTest, curr.pairCheck, curr.negotiation], [null, null, null]);
  state = switchExercise(state, 'split_pair');
  assert.deepEqual(getCurrentExerciseState(state).pairCheck, first.pairCheck);
});

test('书桌只保存过关摘要，忽略私人留言和行动日志，存储禁用时仍可在页内联动', async () => {
  const {markDone, readProgress} = await import('../src/components/Study/progress.mjs');
  assert.deepEqual(readProgress(), {});
  markDone('clock', {poem: 5, today: true, message: '私人留言'});
  markDone('on-call', {checkedEvidenceIds: ['slow_trace'], finalP95Ms: 182, logs: ['日志正文']});
  markDone('cable', {solvedExerciseId: 'split_pair', editsMade: 4});
  assert.deepEqual(readProgress(), {
    clock: {poem: 5, today: true},
    'on-call': {checked: 1, p95: 182},
    cable: {fault: 'split_pair'},
  });
});
