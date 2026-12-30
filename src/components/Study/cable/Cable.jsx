import React, {useState, useId, useRef} from 'react';
import BenchShortcut from '../BenchShortcut';
import styles from './Cable.module.css';
import {
  WIRES,
  T568B_ORDER,
  EXERCISES,
  REAL_WORLD_NOTE,
  getExerciseById,
  getVisiblePinOrder,
  createInitialState,
  resetAll,
  switchExercise,
  resetCurrentExercise,
  setActiveEnd,
  flipPlug,
  selectOrSwapPin,
  recrimpEnd,
  revealNextHint,
  runBasicTest,
  runPairCheck,
  runLinkNegotiation,
  getCurrentExerciseState,
  buildCompletionResult,
} from './cable.mjs';

function wireSwatchBackground(wire) {
  if (!wire.striped) return wire.color;
  return `repeating-linear-gradient(135deg, #ffffff 0px, #ffffff 4px, ${wire.color} 4px, ${wire.color} 8px)`;
}

function RJ45PlugSvg({endData, orientation, selectedPin, onPickPin, patternPrefix}) {
  const visiblePins = getVisiblePinOrder(orientation);
  const clipUp = orientation === 'clip';
  const width = 460;
  const height = 236;
  const startX = 94;
  const slotW = 34;

  return (
    <svg
      className={styles.plugSvg}
      viewBox={`0 0 ${width} ${height}`}
      role="group"
      aria-label={`RJ45 水晶头示意图，${clipUp ? '卡扣朝上，可见针号从左到右 8 到 1' : '金属片朝上，可见针号从左到右 1 到 8'}`}
    >
      <defs>
        {Object.values(WIRES)
          .filter((w) => w.striped)
          .map((w) => (
            <pattern
              key={w.id}
              id={`${patternPrefix}-pat-${w.id}`}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(35)"
            >
              <rect width="8" height="8" fill="#ffffff" />
              <rect width="4" height="8" fill={w.color} />
            </pattern>
          ))}
        <linearGradient id={`${patternPrefix}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3d26b" />
          <stop offset="55%" stopColor="#d4a017" />
          <stop offset="100%" stopColor="#9f720d" />
        </linearGradient>
        <linearGradient id={`${patternPrefix}-sleeve`}>
          <stop stopColor="#a84416" />
          <stop offset=".35" stopColor="#ffa953" />
          <stop offset=".78" stopColor="#ef7820" />
          <stop offset="1" stopColor="#b94211" />
        </linearGradient>
      </defs>

      {/* 背面卡扣（金属片朝上时以虚线标示在背面） */}
      {!clipUp && (
        <path
          d="M 192 162 L 268 162 L 256 210 L 204 210 Z"
          fill="none"
          stroke="var(--cb-shell-stroke)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
      )}

      {/* 透明水晶头主体外壳 */}
      <rect
        x="72"
        y="24"
        width="316"
        height="146"
        rx="14"
        fill="var(--cb-shell-fill)"
        stroke="var(--cb-shell-stroke)"
        strokeWidth="2"
      />
      {/* 压线卡肩与尾套 */}
      <rect
        x="118"
        y="170"
        width="224"
        height="24"
        rx="6"
        fill="var(--cb-shell-fill)"
        stroke="var(--cb-shell-stroke)"
        strokeWidth="1.6"
      />

      {/* 8 个通道、金色触点与 8 根导线 */}
      {visiblePins.map((pin, idx) => {
        const wire = WIRES[endData.wires[pin - 1]];
        const crimped = endData.crimped[pin - 1];
        const isSelected = selectedPin === pin;
        const xCenter = startX + idx * slotW + slotW / 2;
        const xSlot = xCenter - 11;
        const wireFill = wire.striped ? `url(#${patternPrefix}-pat-${wire.id})` : wire.color;
        const wireTopY = crimped ? 42 : 76;

        return (
          <g key={pin} style={{cursor: 'pointer'}} onClick={() => onPickPin(pin)}>
            {/* 通道槽 */}
            <rect
              x={xSlot}
              y="30"
              width="22"
              height="134"
              rx="4"
              fill={isSelected ? 'rgba(46, 133, 85, 0.16)' : 'rgba(128, 128, 128, 0.08)'}
              stroke={isSelected ? 'var(--ifm-color-primary, #2e8555)' : 'var(--cb-shell-stroke)'}
              strokeWidth={isSelected ? 2 : 0.8}
            />

            {/* 按画面顺序收束到护套。翻面时保留导体的真实针号。 */}
            <path
              d={`M ${xCenter} ${wireTopY} V 137 C ${xCenter} 172 ${188 + idx * 12} 168 ${188 + idx * 12} 204`}
              stroke={wireFill}
              strokeWidth="13"
              strokeLinecap="round"
              fill="none"
            />
            <path d={`M ${xCenter - 4} ${wireTopY} V 136`} stroke="#ffffff66" strokeWidth="2" />
            {/* 未压接警示缺口 */}
            {!crimped && (
              <rect
                x={xCenter - 8}
                y="46"
                width="16"
                height="26"
                rx="3"
                fill="none"
                stroke="var(--cb-danger)"
                strokeWidth="1.6"
                strokeDasharray="3 2"
              />
            )}

            {/* 金色触点（金属片朝上时明亮居中，卡扣朝上时半透显示在背面） */}
            <rect
              x={xCenter - 5}
              y="32"
              width="10"
              height="28"
              rx="2"
              fill={`url(#${patternPrefix}-gold)`}
              opacity={clipUp ? 0.35 : 0.96}
            />

            {/* 顶部针号 */}
            <text
              x={xCenter}
              y="18"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill={isSelected ? 'var(--ifm-color-primary, #2e8555)' : 'currentColor'}
            >
              {pin}
            </text>
            {/* 导线末端向中间收束，点击和键盘焦点仍对准各自的直槽。 */}
            <rect
              x={startX + idx * slotW}
              y="2"
              width={slotW}
              height="162"
              fill="transparent"
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`第 ${pin} 针，${wire.label}${crimped ? '' : '，未压接'}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPickPin(pin);
                }
              }}
            />
          </g>
        );
      })}

      <g pointerEvents="none">
        <path d="M 181 225 V 190 L 279 190 V 236 H 181 Z" fill={`url(#${patternPrefix}-sleeve)`} />
        {[187, 196, 205].map((y) => (
          <rect
            key={y}
            x="175"
            y={y}
            width="110"
            height="9"
            rx="3"
            fill={`url(#${patternPrefix}-sleeve)`}
            stroke="#903500"
            strokeWidth=".6"
          />
        ))}
        <path d="M 77 128 V 40 Q 77 29 88 29 H 370" stroke="#ffffffa0" fill="none" strokeWidth="3" />
      </g>
      {/* 压线透明横梁 */}
      <rect
        pointerEvents="none"
        x="82"
        y="146"
        width="296"
        height="14"
        rx="4"
        fill="var(--cb-shell-fill)"
        stroke="var(--cb-shell-stroke)"
        strokeWidth="1.2"
      />

      {/* 卡扣朝上时绘制立体卡扣舌片 */}
      {clipUp && (
        <g pointerEvents="none">
          <path
            d="M 192 92 L 268 92 L 256 184 L 204 184 Z"
            fill="var(--cb-shell-fill)"
            stroke="var(--cb-shell-stroke)"
            strokeWidth="2"
          />
          <rect x="212" y="102" width="36" height="10" rx="3" fill="var(--cb-shell-stroke)" opacity="0.55" />
        </g>
      )}

      {/* 方向文字标注 */}
      <text x="14" y="48" fontSize="11" fill="currentColor" opacity="0.72">
        {clipUp ? '背面金片' : '金色触点'}
      </text>
      <text x="14" y="162" fontSize="11" fill="currentColor" opacity="0.72">
        {clipUp ? '正面卡扣' : '背面卡扣'}
      </text>
    </svg>
  );
}

export default function Cable({onComplete}) {
  const [state, setState] = useState(() => createInitialState());
  const [showHints, setShowHints] = useState(false);
  const [scan, setScan] = useState(0);
  const plug = useRef(null);
  const tester = useRef(null);
  const patternPrefix = useId().replace(/:/g, '');

  const exMeta = getExerciseById(state.currentExerciseId);
  const curr = getCurrentExerciseState(state);
  const activeEndData = curr.activeEnd === 'A' ? curr.endA : curr.endB;
  const visiblePins = getVisiblePinOrder(curr.orientation);
  const hasUncrimpedOnActive = activeEndData.crimped.some((ok) => !ok);
  const needsTest = !curr.basicTest;
  const needsPair = !needsTest && !curr.pairCheck;
  const retest = needsTest && curr.editCount > 0;
  const testLabel = retest ? '复测通断' : '测通断';
  const status =
    curr.negotiation?.speedLabel ||
    (needsTest
      ? retest
        ? '已改线，待复测'
        : '尚未测通断'
      : curr.basicTest.openPins.length
        ? curr.basicTest.openPins.join('、') + ' 号灯暗'
        : curr.basicTest.crossedPins.length
          ? '发现错序'
          : needsPair
            ? '八灯全亮，待查线对'
            : curr.pairCheck.compliantT568B
              ? '接线通过，待协商'
              : '线对或线序异常');

  function testContinuity() {
    setScan((n) => n + 1);
    setState(runBasicTest);
  }
  function cancelPin() {
    if (curr.selectedPin) setState(selectOrSwapPin(state, curr.selectedPin));
  }

  const chooseExercise = (id) => {
    setState((prev) => switchExercise(prev, id));
    setShowHints(false);
  };

  const handleNegotiate = () => {
    const nextState = runLinkNegotiation(state);
    setState(nextState);
    if (!state.hasCompletedAny && nextState.hasCompletedAny && typeof onComplete === 'function') {
      onComplete(buildCompletionResult(nextState));
    }
  };

  const handleReplay = () => {
    setState(resetAll());
    setShowHints(false);
  };

  const handleHint = () => {
    setShowHints(true);
    setState((prev) => revealNextHint(prev));
  };

  return (
    <section
      className={styles.bench}
      aria-label="为什么只有百兆 网线排查工作台"
      onKeyDown={(e) => {
        if (e.key === 'Escape') cancelPin();
      }}
    >
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>为什么只有百兆？</h1>
          <span className={`${styles.badge} ${state.hasCompletedAny ? styles.badgeOk : ''}`}>
            {state.hasCompletedAny
              ? `已达标 (${state.completedExercises.length}/${EXERCISES.length} 题)`
              : '完成任意 1 题即可通关'}
          </span>
        </div>
        <div className={styles.toolRow}>
          <button
            type="button"
            className={styles.btn}
            onClick={handleHint}
            disabled={showHints && curr.hintCount >= exMeta.hints.length}
          >
            {curr.hintCount === 0
              ? '提示'
              : curr.hintCount < exMeta.hints.length
                ? `再看提示 (${curr.hintCount}/${exMeta.hints.length})`
                : '已显示全部提示'}
          </button>
          <button
            type="button"
            className={styles.btn}
            onClick={() => setState((prev) => resetCurrentExercise(prev))}
          >
            重置本题
          </button>
          <button type="button" className={styles.btn} onClick={handleReplay}>
            重玩全部
          </button>
        </div>
      </header>

      <div className={styles.exerciseBar} role="tablist" aria-label="故障练习切换">
        {EXERCISES.map((ex) => {
          const active = ex.id === state.currentExerciseId;
          const solved = state.completedExercises.includes(ex.id);
          return (
            <button
              key={ex.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`${styles.exTab} ${active ? styles.exTabActive : ''}`}
              tabIndex={active ? 0 : -1}
              onClick={() => chooseExercise(ex.id)}
              onKeyDown={(e) => {
                if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
                e.preventDefault();
                const step = e.key === 'ArrowLeft' ? -1 : 1;
                const i = (EXERCISES.indexOf(ex) + step + EXERCISES.length) % EXERCISES.length;
                e.currentTarget.parentElement.children[i].focus();
                chooseExercise(EXERCISES[i].id);
              }}
            >
              {solved ? '✓ ' : ''}
              {ex.shortTitle}
            </button>
          );
        })}
      </div>

      {showHints && curr.hintCount > 0 && (
        <div className={styles.hintBand} role="region" aria-label="排查提示">
          <ol className={styles.hintList}>
            {exMeta.hints.slice(0, curr.hintCount).map((text, idx) => (
              <li key={idx}>{text}</li>
            ))}
          </ol>
        </div>
      )}

      <div className={styles.workspace}>
        {/* 左侧：水晶头压接与换线操作区 */}
        <div className={styles.plugPane} ref={plug} tabIndex={-1}>
          <p className={styles.instruction} role="status">
            {curr.selectedPin
              ? curr.lastMessage
              : curr.negotiation?.passed
                ? '已恢复千兆。回到书房看测线灯，或继续下一题。'
                : !curr.basicTest
                  ? curr.editCount
                    ? '已改线，请重新测通断、查线对，再模拟协商。'
                    : '先测通断，找出没有直通的针脚。全亮时再查线对。'
                  : !curr.pairCheck
                    ? '检查四组线对，确认两端是否都按 T568B 压接。'
                    : curr.pairCheck.compliantT568B
                      ? '接线检查通过。点「模拟协商」验证最终速度。'
                      : '对照下方线序，点两针换线。未接通时，重压故障端。'}
          </p>
          <div className={styles.controlRow}>
            <div className={styles.segmented} role="group" aria-label="切换编辑端">
              <button
                type="button"
                className={`${styles.segBtn} ${curr.activeEnd === 'A' ? styles.segBtnActive : ''}`}
                aria-pressed={curr.activeEnd === 'A'}
                onClick={() => setState((prev) => setActiveEnd(prev, 'A'))}
              >
                近端 A（书桌侧）
              </button>
              <button
                type="button"
                className={`${styles.segBtn} ${curr.activeEnd === 'B' ? styles.segBtnActive : ''}`}
                aria-pressed={curr.activeEnd === 'B'}
                onClick={() => setState((prev) => setActiveEnd(prev, 'B'))}
              >
                远端 B（墙口侧）
              </button>
            </div>

            <div className={styles.toolRow}>
              <button type="button" className={styles.btn} onClick={() => setState((prev) => flipPlug(prev))}>
                翻转水晶头
              </button>
              <button
                type="button"
                className={`${styles.btn} ${hasUncrimpedOnActive ? styles.btnPrimary : ''}`}
                disabled={!hasUncrimpedOnActive}
                onClick={() => setState((prev) => recrimpEnd(prev, curr.activeEnd))}
              >
                重压当前端
              </button>
            </div>
          </div>

          <p className={styles.orientationNote}>
            <span className={styles.orientationTag}>
              {curr.orientation === 'contacts'
                ? '线缆朝自己，金属片朝上（左→右 1–8）'
                : '线缆朝自己，卡扣朝上（左→右 8–1）'}
            </span>
            <span>现象：{exMeta.symptom}</span>
          </p>

          <div className={styles.plugFrame}>
            <RJ45PlugSvg
              endData={activeEndData}
              orientation={curr.orientation}
              selectedPin={curr.selectedPin}
              onPickPin={(pin) => setState((prev) => selectOrSwapPin(prev, pin))}
              patternPrefix={patternPrefix}
            />
          </div>

          <div className={styles.selection}>
            <span>
              {curr.selectedPin
                ? `已选 ${curr.activeEnd} 端第 ${curr.selectedPin} 针，再选一针交换`
                : '依次点两针交换导线'}
            </span>
            <button type="button" onClick={cancelPin} disabled={!curr.selectedPin}>
              取消选择
            </button>
          </div>
          <div className={styles.pinGrid} role="group" aria-label="点选两根导线交换">
            {visiblePins.map((pin) => {
              const wire = WIRES[activeEndData.wires[pin - 1]];
              const crimped = activeEndData.crimped[pin - 1];
              const selected = curr.selectedPin === pin;
              return (
                <button
                  key={pin}
                  type="button"
                  className={`${styles.pinBtn} ${selected ? styles.pinBtnSelected : ''} ${
                    !crimped ? styles.pinBtnOpen : ''
                  }`}
                  aria-label={`第 ${pin} 针 ${wire.label}${crimped ? '' : ' 未压紧'}`}
                  aria-pressed={selected}
                  onClick={() => setState((prev) => selectOrSwapPin(prev, pin))}
                >
                  <span className={styles.pinNum}>{pin}</span>
                  <span
                    className={styles.swatch}
                    style={{background: wireSwatchBackground(wire)}}
                    aria-hidden="true"
                  />
                  <span className={styles.pinText}>{wire.short}</span>
                  {!crimped && <span className={styles.pinAlert}>未压紧</span>}
                </button>
              );
            })}
          </div>

          <div className={styles.stdRef}>
            <strong>本练习规定两端 T568B：</strong>
            {T568B_ORDER.map((id, i) => `${i + 1}-${WIRES[id].short}`).join(' · ')}
          </div>
        </div>

        {/* 右侧：双列测线仪 + 独立线对检查 + 链路协商 */}
        <aside className={styles.testerPane} aria-label="测线仪与链路协商面板" ref={tester} tabIndex={-1}>
          <h3 className={styles.sectionTitle}>分步复测与链路协商</h3>

          <div className={styles.stepButtons}>
            <button
              type="button"
              className={`${styles.btn} ${needsTest ? styles.btnPrimary : ''}`}
              onClick={testContinuity}
            >
              {retest ? '1. 复测通断灯' : '1. 基础通断灯'}
            </button>
            <button
              type="button"
              className={`${styles.btn} ${needsPair ? styles.btnPrimary : ''}`}
              disabled={needsTest}
              onClick={() => setState((prev) => runPairCheck(prev))}
            >
              2. 线对 / T568B
            </button>
            <button
              type="button"
              className={`${styles.btn} ${curr.pairCheck && !curr.negotiation ? styles.btnPrimary : ''}`}
              disabled={needsTest || needsPair}
              onClick={handleNegotiate}
            >
              3. 模拟协商
            </button>
          </div>

          {curr.testStale && (
            <div className={styles.staleBanner} role="status">
              已修改线序或重新压接，旧测试结果已失效，请重新执行复测。
            </div>
          )}

          {/* 双列 1-8 基础通断灯 */}
          <div className={styles.ledBox}>
            <div className={styles.ledHead}>
              <span>主机 A（1–8）</span>
              <span>副机 B 映射</span>
            </div>
            <div key={scan} className={styles.ledCols} data-tested={!!curr.basicTest}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((pin) => {
                const entry = curr.basicTest ? curr.basicTest.pins[pin - 1] : null;
                const dotA = !entry
                  ? styles.ledDark
                  : entry.status === 'open'
                    ? styles.ledDark
                    : entry.status === 'straight'
                      ? styles.ledOk
                      : styles.ledWarn;
                const dotB = dotA;
                return (
                  <React.Fragment key={pin}>
                    <div className={styles.ledRow} style={{animationDelay: (pin - 1) * 75 + 'ms'}}>
                      <span className={`${styles.ledDot} ${dotA}`} />
                      <span>A-{pin}</span>
                    </div>
                    <div className={styles.ledRow} style={{animationDelay: (pin - 1) * 75 + 'ms'}}>
                      <span className={`${styles.ledDot} ${dotB}`} />
                      <span>
                        {!entry
                          ? '待测'
                          : entry.pinB === null
                            ? `暗(${entry.detail})`
                            : `B-${entry.pinB}${entry.status === 'crossed' ? ' 错序' : ''}`}
                      </span>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {curr.basicTest && (
            <div className={styles.resultCard} role="status">
              <strong>基础通断结果</strong>
              <span>{curr.basicTest.summary}</span>
            </div>
          )}

          {curr.pairCheck && (
            <div className={styles.resultCard} role="status">
              <strong>独立线对与 T568B 检查</strong>
              <ul className={styles.pairList}>
                {curr.pairCheck.pairs.map((p) => (
                  <li key={p.id} className={styles.pairItem}>
                    <span>
                      <strong>{p.label}</strong>（{p.role}）
                    </span>
                    <span
                      className={
                        p.status === 'ok'
                          ? styles.tagOk
                          : p.status === 'split'
                            ? styles.tagWarn
                            : styles.tagBad
                      }
                    >
                      {p.status === 'ok'
                        ? '正常'
                        : p.status === 'split'
                          ? '拆对'
                          : p.status === 'open'
                            ? '断路'
                            : '错序'}
                    </span>
                  </li>
                ))}
              </ul>
              <span>{curr.pairCheck.summary}</span>
            </div>
          )}

          {curr.negotiation && (
            <div
              className={`${styles.negBanner} ${curr.negotiation.passed ? styles.negPass : ''}`}
              role="status"
            >
              <span className={styles.negSpeed}>协商速率：{curr.negotiation.speedLabel}</span>
              <span>{curr.negotiation.feedback}</span>
              <p className={styles.caveat}>{curr.negotiation.caveat}</p>
            </div>
          )}

          {!curr.negotiation && <p className={styles.caveat}>{REAL_WORLD_NOTE}</p>}
        </aside>
      </div>
      <BenchShortcut
        first={plug}
        second={tester}
        status={status}
        back="回到水晶头"
        forward={needsTest ? testLabel : '查看测线仪'}
        onForward={needsTest ? testContinuity : undefined}
      />
    </section>
  );
}
