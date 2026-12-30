import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PASS_THRESHOLD_MS,
  REQUIRED_HEALTHY_WINDOWS,
  TRACES,
  RELEASE_RECORDS,
  EVIDENCE_ITEMS,
  createInitialState,
  resetIncident,
  setActiveView,
  toggleReleasePanel,
  selectTrace,
  selectSpan,
  setLogTraceFilter,
  applyAction,
  undoAction,
  observeWindow,
  revealNextHint,
  getPostMortem,
  buildCompletionResult,
} from '../src/components/Study/on-call/incident.mjs';

test('初始状态与核心故障数据完整且符合剧情设定', () => {
  const state = createInitialState();
  assert.equal(state.passed, false);
  assert.equal(state.healthyWindowStreak, 0);

  // 02:13 结算 P95 由 180ms 飙升到 2400ms
  const baseline = state.series.find((p) => p.time === '02:11');
  const spike = state.series.find((p) => p.time === '02:13');
  assert.equal(baseline.checkoutP95Ms, 180);
  assert.equal(spike.checkoutP95Ms, 2400);
  assert.ok(spike.reportCpuPct >= 90, '报表节点 CPU 应处于高位干扰状态');

  // 至少包含快慢两条请求，且保留时间与 trace_id
  assert.ok(TRACES.length >= 2);
  const slowTrace = TRACES.find((t) => t.kind === 'slow');
  const fastTrace = TRACES.find((t) => t.kind === 'fast');
  assert.ok(slowTrace && slowTrace.time && slowTrace.traceId);
  assert.ok(fastTrace && fastTrace.time && fastTrace.traceId);
  assert.equal(slowTrace.totalMs, 2500);

  const invSpan = slowTrace.spans.find((s) => s.service === 'inventory-svc' && s.operation === 'reserveStock');
  const acquireSpan = slowTrace.spans.find((s) => s.operation === 'db.pool.acquire');
  const sqlSpan = slowTrace.spans.find((s) => s.operation.includes('mysql.query'));
  assert.equal(invSpan.durationMs, 2200);
  assert.equal(acquireSpan.durationMs, 2100);
  assert.equal(sqlSpan.durationMs, 40);

  // 发布记录包含连接池 30 -> 3 变更
  const poolRelease = RELEASE_RECORDS.find((r) => r.id === 'CHG-2026-0212');
  assert.ok(poolRelease);
  assert.match(poolRelease.diff, /30\s*->\s*3/);
});

test('错误路径 1：扩容报表节点可降低 CPU，但结算 P95 依旧慢且不可过关', () => {
  let state = createInitialState();
  state = applyAction(state, 'scale_report');
  state = observeWindow(state);
  const w1 = state.series[state.series.length - 1];
  assert.ok(w1.reportCpuPct < 50, '扩容后报表节点 CPU 应明显下降');
  assert.ok(w1.checkoutP95Ms >= 2000, '结算 P95 应依旧高位');
  assert.equal(state.healthyWindowStreak, 0);
  assert.equal(state.passed, false);

  state = observeWindow(state);
  const w2 = state.series[state.series.length - 1];
  assert.ok(w2.reportCpuPct < 50);
  assert.ok(w2.checkoutP95Ms >= 2000);
  assert.equal(state.passed, false);
});

test('错误路径 2：调高结算重试次数会加重排队并使 P95 进一步恶化', () => {
  let state = createInitialState();
  const initialP95 = state.series[state.series.length - 1].checkoutP95Ms;
  const initialQueue = state.series[state.series.length - 1].poolQueue;

  state = applyAction(state, 'increase_retry');
  state = observeWindow(state);
  const w1 = state.series[state.series.length - 1];
  assert.ok(w1.checkoutP95Ms > initialP95, '重试应加重结算 P95 延迟');
  assert.ok(w1.poolQueue > initialQueue, '重试应加重连接池排队深度');
  assert.equal(state.passed, false);
});

test('撤回机制：可撤回错误处置并恢复指标，撤回正确处置会清零连续达标窗口', () => {
  let state = createInitialState();
  // 先执行重试加重排队，再撤回
  state = applyAction(state, 'increase_retry');
  state = observeWindow(state);
  const worsenedP95 = state.series[state.series.length - 1].checkoutP95Ms;
  assert.ok(worsenedP95 > 3000);

  state = undoAction(state, 'increase_retry');
  assert.deepEqual(state.activeActions, []);
  state = observeWindow(state);
  const afterUndoP95 = state.series[state.series.length - 1].checkoutP95Ms;
  assert.ok(afterUndoP95 < worsenedP95, '撤回重试后 P95 应回落至故障基线附近');
  assert.ok(afterUndoP95 >= 2000, '根因未修复前 P95 仍应处于慢状态');

  // 执行正确回退并观察 1 个窗口（1/2），随后撤回，连续达标计数应归零
  state = applyAction(state, 'rollback_pool');
  state = observeWindow(state);
  assert.equal(state.healthyWindowStreak, 1);
  assert.equal(state.passed, false);

  state = undoAction(state, 'rollback_pool');
  assert.equal(state.healthyWindowStreak, 0);
  state = observeWindow(state);
  assert.ok(state.series[state.series.length - 1].checkoutP95Ms >= 2000);
  assert.equal(state.passed, false);
});

test('正确分支与双窗口校验：需手动连续观察两个 P95 < 300ms 的采样窗口才过关', () => {
  let state = createInitialState();
  state = setActiveView(state, 'traces');
  state = selectTrace(state, 'tr-0213-8f4a9c');
  state = selectSpan(state, 'tr-0213-8f4a9c', 'sp-slow-acquire');
  state = selectTrace(state, 'tr-0213-2b7e1d');
  state = setActiveView(state, 'logs');
  state = toggleReleasePanel(state, true);

  state = applyAction(state, 'rollback_pool');
  // 仅执行处置未观察窗口不应过关
  assert.equal(state.passed, false);
  assert.equal(state.healthyWindowStreak, 0);

  // 第 1 个采样窗口 < 300ms，尚未过关
  state = observeWindow(state);
  const w1 = state.series[state.series.length - 1];
  assert.ok(w1.checkoutP95Ms < PASS_THRESHOLD_MS);
  assert.equal(state.healthyWindowStreak, 1);
  assert.equal(state.passed, false);

  // 第 2 个连续采样窗口 < 300ms，正式过关
  state = observeWindow(state);
  const w2 = state.series[state.series.length - 1];
  assert.ok(w2.checkoutP95Ms < PASS_THRESHOLD_MS);
  assert.equal(state.healthyWindowStreak, REQUIRED_HEALTHY_WINDOWS);
  assert.equal(state.passed, true);

  const postMortem = getPostMortem(state);
  assert.equal(postMortem.missedEvidence.length, 0);
  assert.equal(postMortem.checkedEvidence.length, EVIDENCE_ITEMS.length);
  assert.equal(postMortem.guessedWithoutFullEvidence, false);
});

test('猜对也能过关，但复盘明确列出漏看证据', () => {
  let state = createInitialState();
  // 不查链路、不查日志、不查发布记录，直接猜中回退配置并观察双窗口
  state = applyAction(state, 'rollback_pool');
  state = observeWindow(state);
  state = observeWindow(state);

  assert.equal(state.passed, true);
  const postMortem = getPostMortem(state);
  assert.equal(postMortem.guessedWithoutFullEvidence, true);
  assert.equal(postMortem.checkedEvidence.length, 0);
  assert.equal(postMortem.missedEvidence.length, EVIDENCE_ITEMS.length);

  const result = buildCompletionResult(state);
  assert.equal(result.passed, true);
  assert.equal(result.guessedWithoutFullEvidence, true);
  assert.equal(result.missedEvidenceIds.length, EVIDENCE_ITEMS.length);
});

test('重置与二次通关：重来后状态清零，且可再次触发通关转换', () => {
  let state = createInitialState();
  let notifyCount = 0;

  const advanceAndNotify = (curr) => {
    const next = observeWindow(curr);
    if (!curr.passed && next.passed) {
      notifyCount += 1;
    }
    return next;
  };

  state = revealNextHint(state);
  assert.equal(state.hintCount, 1);

  state = applyAction(state, 'rollback_pool');
  state = advanceAndNotify(state);
  state = advanceAndNotify(state);
  // 过关后再尝试观察不会重复通知
  state = advanceAndNotify(state);
  assert.equal(state.passed, true);
  assert.equal(notifyCount, 1);

  // 重置
  state = resetIncident();
  assert.equal(state.passed, false);
  assert.equal(state.hintCount, 0);
  assert.equal(state.activeActions.length, 0);
  assert.equal(state.healthyWindowStreak, 0);
  assert.equal(state.series.length, 5);

  // 第二轮再次过关可再次通知
  state = applyAction(state, 'rollback_pool');
  state = advanceAndNotify(state);
  state = advanceAndNotify(state);
  assert.equal(state.passed, true);
  assert.equal(notifyCount, 2);
});

test('切换链路或 Span 时，日志跟随所选请求，也能手动取消过滤', () => {
  const [slow, fast] = TRACES;
  let state = selectTrace(createInitialState(), fast.traceId);
  assert.equal(state.logTraceFilter, fast.traceId);
  state = selectTrace(state, slow.traceId);
  assert.equal(state.logTraceFilter, slow.traceId);
  state = setLogTraceFilter(state, null);
  assert.equal(state.logTraceFilter, null);
  state = selectSpan(state, fast.traceId, fast.spans[1].id);
  assert.equal(state.selectedTraceId, fast.traceId);
  assert.equal(state.logTraceFilter, fast.traceId);
});

test('恢复后仍可回看证据，但不会改变本轮复盘', () => {
  let state = applyAction(createInitialState(), 'rollback_pool');
  state = observeWindow(observeWindow(state));
  const result = getPostMortem(state);
  state = toggleReleasePanel(setActiveView(state, 'logs'), true);
  assert.equal(state.activeView, 'logs');
  assert.equal(state.releasePanelOpen, true);
  assert.deepEqual(getPostMortem(state), result);
});
