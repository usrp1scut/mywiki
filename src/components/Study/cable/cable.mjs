/**
 * 《为什么只有百兆？》网线排障关卡 — 纯状态机与物理仿真数据模块
 * 无外部依赖、无副作用、兼容静态 SSR。
 */

export const WIRES = Object.freeze({
  WO: {id: 'WO', label: '白橙', short: '白橙', pair: 2, pairName: '橙对', striped: true, color: '#e67e22'},
  O: {id: 'O', label: '橙', short: '橙', pair: 2, pairName: '橙对', striped: false, color: '#e67e22'},
  WG: {id: 'WG', label: '白绿', short: '白绿', pair: 3, pairName: '绿对', striped: true, color: '#2b9348'},
  B: {id: 'B', label: '蓝', short: '蓝', pair: 1, pairName: '蓝对', striped: false, color: '#2563eb'},
  WB: {id: 'WB', label: '白蓝', short: '白蓝', pair: 1, pairName: '蓝对', striped: true, color: '#2563eb'},
  G: {id: 'G', label: '绿', short: '绿', pair: 3, pairName: '绿对', striped: false, color: '#2b9348'},
  WBr: {id: 'WBr', label: '白棕', short: '白棕', pair: 4, pairName: '棕对', striped: true, color: '#8b5a2b'},
  Br: {id: 'Br', label: '棕', short: '棕', pair: 4, pairName: '棕对', striped: false, color: '#8b5a2b'},
});

export const T568B_ORDER = Object.freeze(['WO', 'O', 'WG', 'B', 'WB', 'G', 'WBr', 'Br']);

export const PAIR_GROUPS = Object.freeze([
  {id: '1/2', label: '线对 1/2', pins: [1, 2], role: '百兆/千兆收发', expectedPair: 2},
  {id: '3/6', label: '线对 3/6', pins: [3, 6], role: '百兆/千兆收发', expectedPair: 3},
  {id: '4/5', label: '线对 4/5', pins: [4, 5], role: '千兆必需线对', expectedPair: 1},
  {id: '7/8', label: '线对 7/8', pins: [7, 8], role: '千兆必需线对', expectedPair: 4},
]);

export const REAL_WORLD_NOTE =
  '说明：本关聚焦网线压接与线对故障。真实环境协商为百兆还可能源于旧设备端口仅支持百兆、端口手动限速、线缆过长或衰减过大或自协商关闭。';

export const EXERCISES = Object.freeze([
  {
    id: 'open_pin8',
    shortTitle: '01　刚做的跳线',
    symptom: '链路稳定在 100Mbps，千兆协商失败。',
    hints: [
      '先跑一次「基础通断灯」，观察 1–8 号灯哪一针没有亮起。',
      '切换到「远端 B」查看水晶头，注意 8 号（棕线）是否完全压入金色触点。',
      '在远端 B 执行「重压当前端」，然后依次复测通断、线对合规并模拟链路协商。',
    ],
    initialA: {
      wires: ['WO', 'O', 'WG', 'B', 'WB', 'G', 'WBr', 'Br'],
      crimped: [true, true, true, true, true, true, true, true],
    },
    initialB: {
      wires: ['WO', 'O', 'WG', 'B', 'WB', 'G', 'WBr', 'Br'],
      crimped: [true, true, true, true, true, true, true, false],
    },
  },
  {
    id: 'swap_remote',
    shortTitle: '02　墙口的旧线',
    symptom: '能跑通 100Mbps，但千兆握手失败。',
    hints: [
      '先跑「基础通断灯」，留意主机与副机亮灯的针号是否一一对应。',
      '7 号与 8 号出现交叉映射（7→8、8→7），切到「远端 B」对照 T568B 顺序。',
      '在远端 B 点选第 7 针和第 8 针交换（白棕在 7、棕在 8），再复测并模拟协商。',
    ],
    initialA: {
      wires: ['WO', 'O', 'WG', 'B', 'WB', 'G', 'WBr', 'Br'],
      crimped: [true, true, true, true, true, true, true, true],
    },
    initialB: {
      wires: ['WO', 'O', 'WG', 'B', 'WB', 'G', 'Br', 'WBr'],
      crimped: [true, true, true, true, true, true, true, true],
    },
  },
  {
    id: 'split_pair',
    shortTitle: '03　全亮的灯',
    symptom: '基础测线仪 1–8 全亮直通，但实际只能降速百兆且偶发丢包。',
    hints: [
      '基础通断灯只测电连接映射，两端同样错序也会 1–8 全亮；请执行「线对与 T568B 检查」。',
      '观察 3/6 与 4/5 针位：白绿与绿被压在了 3/4，蓝与白蓝压在了 5/6，导致 3/6 和 4/5 跨绞合线对拆对。',
      '两端 A 与 B 都需要调整为标准 T568B（白橙、橙、白绿、蓝、白蓝、绿、白棕、棕），再复测并模拟协商。',
    ],
    initialA: {
      wires: ['WO', 'O', 'WG', 'G', 'B', 'WB', 'WBr', 'Br'],
      crimped: [true, true, true, true, true, true, true, true],
    },
    initialB: {
      wires: ['WO', 'O', 'WG', 'G', 'B', 'WB', 'WBr', 'Br'],
      crimped: [true, true, true, true, true, true, true, true],
    },
  },
]);

function cloneEnd(endData) {
  return {
    wires: [...endData.wires],
    crimped: [...endData.crimped],
  };
}

export function getExerciseById(exerciseId) {
  return EXERCISES.find((ex) => ex.id === exerciseId) || EXERCISES[0];
}

/**
 * 返回当前水晶头朝向下的可见针号顺序（1-based）
 * - contacts: 金属片朝上、卡扣在背，从左到右 1 -> 8
 * - clip:     卡扣朝上、金属片在背，从左到右 8 -> 1
 */
export function getVisiblePinOrder(orientation) {
  return orientation === 'clip' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
}

export function createExerciseRuntime(exerciseId) {
  const ex = getExerciseById(exerciseId);
  return {
    endA: cloneEnd(ex.initialA),
    endB: cloneEnd(ex.initialB),
    activeEnd: 'B',
    orientation: 'contacts',
    selectedPin: null,
    hintCount: 0,
    basicTest: null,
    pairCheck: null,
    negotiation: null,
    testStale: false,
    solved: false,
    editCount: 0,
    lastMessage: '请先运行基础通断测试，再结合线对检查定位百兆原因。',
  };
}

export function createInitialState(initialExerciseId = EXERCISES[0].id) {
  const exercisesState = {};
  for (const ex of EXERCISES) {
    exercisesState[ex.id] = createExerciseRuntime(ex.id);
  }
  return {
    currentExerciseId: getExerciseById(initialExerciseId).id,
    exercises: exercisesState,
    completedExercises: [],
    hasCompletedAny: false,
  };
}

export function resetAll(initialExerciseId = EXERCISES[0].id) {
  return createInitialState(initialExerciseId);
}

function updateCurrent(state, updater) {
  const id = state.currentExerciseId;
  const curr = state.exercises[id];
  const nextCurr = updater(curr);
  if (nextCurr === curr) return state;
  return {
    ...state,
    exercises: {
      ...state.exercises,
      [id]: nextCurr,
    },
  };
}

export function getCurrentExerciseState(state) {
  return state.exercises[state.currentExerciseId];
}

export function switchExercise(state, exerciseId) {
  const ex = getExerciseById(exerciseId);
  if (ex.id === state.currentExerciseId) return state;
  return {
    ...state,
    currentExerciseId: ex.id,
  };
}

export function resetCurrentExercise(state) {
  const id = state.currentExerciseId;
  return {
    ...state,
    exercises: {
      ...state.exercises,
      [id]: createExerciseRuntime(id),
    },
  };
}

export function setActiveEnd(state, end) {
  if (end !== 'A' && end !== 'B') return state;
  return updateCurrent(state, (curr) => ({
    ...curr,
    activeEnd: end,
    selectedPin: null,
  }));
}

export function flipPlug(state) {
  return updateCurrent(state, (curr) => ({
    ...curr,
    orientation: curr.orientation === 'contacts' ? 'clip' : 'contacts',
    selectedPin: null,
  }));
}

function invalidateTests(curr, message) {
  const hadPrevious = Boolean(curr.basicTest || curr.pairCheck || curr.negotiation);
  return {
    ...curr,
    selectedPin: null,
    basicTest: null,
    pairCheck: null,
    negotiation: null,
    testStale: hadPrevious,
    editCount: curr.editCount + 1,
    lastMessage: hadPrevious ? `${message} 旧测试结果已失效，请重新复测。` : message,
  };
}

export function swapWires(state, end, pin1, pin2) {
  if ((end !== 'A' && end !== 'B') || pin1 < 1 || pin1 > 8 || pin2 < 1 || pin2 > 8 || pin1 === pin2) {
    return state;
  }
  const key = end === 'A' ? 'endA' : 'endB';
  return updateCurrent(state, (curr) => {
    const nextEnd = cloneEnd(curr[key]);
    const i = pin1 - 1;
    const j = pin2 - 1;
    const tmpW = nextEnd.wires[i];
    nextEnd.wires[i] = nextEnd.wires[j];
    nextEnd.wires[j] = tmpW;
    const tmpC = nextEnd.crimped[i];
    nextEnd.crimped[i] = nextEnd.crimped[j];
    nextEnd.crimped[j] = tmpC;
    return invalidateTests(
      {...curr, [key]: nextEnd},
      `已交换${end === 'A' ? '近端 A' : '远端 B'}第 ${pin1} 针与第 ${pin2} 针导线。`,
    );
  });
}

export function selectOrSwapPin(state, pin) {
  if (pin < 1 || pin > 8) return state;
  const curr = getCurrentExerciseState(state);
  if (curr.selectedPin === null) {
    return updateCurrent(state, (c) => ({
      ...c,
      selectedPin: pin,
      lastMessage: `已选中${c.activeEnd === 'A' ? '近端 A' : '远端 B'}第 ${pin} 针，请再选另一针完成交换。`,
    }));
  }
  if (curr.selectedPin === pin) {
    return updateCurrent(state, (c) => ({
      ...c,
      selectedPin: null,
      lastMessage: '已取消针位选中。',
    }));
  }
  return swapWires(state, curr.activeEnd, curr.selectedPin, pin);
}

export function recrimpEnd(state, end) {
  const targetEnd = end || getCurrentExerciseState(state).activeEnd;
  if (targetEnd !== 'A' && targetEnd !== 'B') return state;
  const key = targetEnd === 'A' ? 'endA' : 'endB';

  return updateCurrent(state, (curr) => {
    const unCrimpedPins = [];
    curr[key].crimped.forEach((ok, idx) => {
      if (!ok) unCrimpedPins.push(idx + 1);
    });
    if (unCrimpedPins.length === 0) {
      return {
        ...curr,
        lastMessage: `${targetEnd === 'A' ? '近端 A' : '远端 B'} 8 根触点均已压紧，无需重压。`,
      };
    }
    const nextEnd = {
      wires: [...curr[key].wires],
      crimped: [true, true, true, true, true, true, true, true],
    };
    return invalidateTests(
      {...curr, [key]: nextEnd},
      `已重压${targetEnd === 'A' ? '近端 A' : '远端 B'}水晶头（修复第 ${unCrimpedPins.join('、')} 针接触）。`,
    );
  });
}

export function revealNextHint(state) {
  const ex = getExerciseById(state.currentExerciseId);
  return updateCurrent(state, (curr) => {
    if (curr.hintCount >= ex.hints.length) return curr;
    return {
      ...curr,
      hintCount: curr.hintCount + 1,
    };
  });
}

/**
 * 1. 基础通断测试：仅基于物理导通映射（每根芯线两端是否都压紧，以及 A 端某针连接到 B 端哪一针）。
 * 严格约束：基础通断仪不得直接判定拆对！
 */
export function evaluateBasicContinuity(endA, endB) {
  const pins = [];
  for (let i = 0; i < 8; i += 1) {
    const pinA = i + 1;
    const wireId = endA.wires[i];
    if (!endA.crimped[i]) {
      pins.push({pinA, pinB: null, status: 'open', detail: '近端 A 未压接'});
      continue;
    }
    const idxB = endB.wires.indexOf(wireId);
    if (idxB === -1 || !endB.crimped[idxB]) {
      pins.push({pinA, pinB: null, status: 'open', detail: '远端 B 未压接'});
      continue;
    }
    const pinB = idxB + 1;
    if (pinB === pinA) {
      pins.push({pinA, pinB, status: 'straight', detail: `直通 ${pinA}→${pinB}`});
    } else {
      pins.push({pinA, pinB, status: 'crossed', detail: `错序 ${pinA}→${pinB}`});
    }
  }

  const openPins = pins.filter((p) => p.status === 'open').map((p) => p.pinA);
  const crossedPins = pins.filter((p) => p.status === 'crossed').map((p) => `${p.pinA}→${p.pinB}`);
  const allStraight = openPins.length === 0 && crossedPins.length === 0;

  let summary = '';
  if (allStraight) {
    summary = '基础通断：1–8 针全部直通点亮。基础测线仪仅测通断映射，无法识别双绞线拆对或规范线序。';
  } else if (openPins.length > 0 && crossedPins.length > 0) {
    summary = `基础通断异常：第 ${openPins.join('、')} 针断路（灯暗），且存在错序映射（${crossedPins.join('，')}）。`;
  } else if (openPins.length > 0) {
    summary = `基础通断异常：第 ${openPins.join('、')} 针断路（对应灯暗），其余针位导通。`;
  } else {
    summary = `基础通断异常：存在错序映射（${crossedPins.join('，')}），两端线序不一致。`;
  }

  return {
    pins,
    openPins,
    crossedPins,
    allStraight,
    summary,
  };
}

/**
 * 2. 独立线对完整性与 T568B 合规检查
 */
export function evaluatePairAndStandard(endA, endB) {
  const basic = evaluateBasicContinuity(endA, endB);

  const pairs = PAIR_GROUPS.map((group) => {
    const [p1, p2] = group.pins;
    const i1 = p1 - 1;
    const i2 = p2 - 1;

    const a1 = WIRES[endA.wires[i1]];
    const a2 = WIRES[endA.wires[i2]];
    const b1 = WIRES[endB.wires[i1]];
    const b2 = WIRES[endB.wires[i2]];

    const m1 = basic.pins[i1];
    const m2 = basic.pins[i2];

    const hasOpen = m1.status === 'open' || m2.status === 'open';
    const hasCrossed = m1.status === 'crossed' || m2.status === 'crossed';
    const splitOnA = a1.pair !== a2.pair;
    const splitOnB = b1.pair !== b2.pair;
    const isSplit = !hasOpen && !hasCrossed && (splitOnA || splitOnB);

    let status = 'ok';
    let detail = `同属「${a1.pairName}」，双绞线对完整`;
    if (hasOpen) {
      status = 'open';
      detail = '该线对存在未压接断路';
    } else if (hasCrossed) {
      status = 'miswire';
      detail = '该线对两端针位错序，未一一对应';
    } else if (isSplit) {
      status = 'split';
      detail = `拆对！A端(${a1.label}/${a2.label})、B端(${b1.label}/${b2.label})跨不同双绞线对，近端串扰严重`;
    }

    return {
      id: group.id,
      label: group.label,
      pins: group.pins,
      role: group.role,
      status,
      detail,
    };
  });

  const t568bA = endA.crimped.every(Boolean) && endA.wires.every((w, i) => w === T568B_ORDER[i]);
  const t568bB = endB.crimped.every(Boolean) && endB.wires.every((w, i) => w === T568B_ORDER[i]);
  const hasSplitPair = pairs.some((p) => p.status === 'split');
  const allPairsIntact = pairs.every((p) => p.status === 'ok');
  const compliantT568B = allPairsIntact && t568bA && t568bB;

  let summary = '';
  if (compliantT568B) {
    summary = '线对与规范检查通过：1/2、3/6、4/5、7/8 四对双绞线均完整，且两端符合 T568B 标准。';
  } else if (hasSplitPair) {
    const splitIds = pairs.filter((p) => p.status === 'split').map((p) => p.id);
    summary = `检出拆对故障：${splitIds.join('、')} 跨越了不同双绞线对（可能引起串扰，影响千兆传输），请按 T568B 重排。`;
  } else if (!allPairsIntact) {
    const badIds = pairs
      .filter((p) => p.status !== 'ok')
      .map((p) => `${p.id}(${p.status === 'open' ? '断路' : '错序'})`);
    summary = `线对检查未通过：${badIds.join('、')} 存在物理通断或错序问题。`;
  } else {
    summary = `物理四对线完整，但${!t568bA && !t568bB ? '两端均' : !t568bA ? '近端 A ' : '远端 B '}未按本练习要求的 T568B 线序压接。`;
  }

  return {
    pairs,
    t568bA,
    t568bB,
    hasSplitPair,
    allPairsIntact,
    compliantT568B,
    summary,
  };
}

export function runBasicTest(state) {
  return updateCurrent(state, (curr) => {
    const basicTest = evaluateBasicContinuity(curr.endA, curr.endB);
    return {
      ...curr,
      basicTest,
      testStale: false,
      lastMessage: basicTest.summary,
    };
  });
}

export function runPairCheck(state) {
  return updateCurrent(state, (curr) => {
    const pairCheck = evaluatePairAndStandard(curr.endA, curr.endB);
    return {
      ...curr,
      pairCheck,
      testStale: false,
      lastMessage: pairCheck.summary,
    };
  });
}

/**
 * 3. 模拟链路协商（先校验通断与线对合规，再模拟 1Gbps / 100Mbps / 无链路结果）
 */
export function runLinkNegotiation(state) {
  const curr = getCurrentExerciseState(state);
  const basic = evaluateBasicContinuity(curr.endA, curr.endB);
  const pairCheck = evaluatePairAndStandard(curr.endA, curr.endB);

  const pair12Ok = pairCheck.pairs.find((p) => p.id === '1/2').status === 'ok';
  const pair36Ok = pairCheck.pairs.find((p) => p.id === '3/6').status === 'ok';
  const canLink100M = pair12Ok && pair36Ok;

  let speedLabel = '无链路';
  let speedMbps = 0;
  let faultType = 'none';
  let passed = false;
  let feedback = '';

  if (pairCheck.compliantT568B && basic.allStraight) {
    speedLabel = '1000Mbps (1Gbps 全双工)';
    speedMbps = 1000;
    faultType = 'none';
    passed = true;
    feedback = '链路协商成功：四对双绞线完整且两端符合 T568B，稳定握手 1Gbps。';
  } else if (basic.openPins.length > 0) {
    faultType = 'open';
    if (canLink100M) {
      speedLabel = '100Mbps (降速)';
      speedMbps = 100;
      feedback = `断线降速：第 ${basic.openPins.join('、')} 针未导通。1/2 与 3/6 正常所以能降速跑百兆，但千兆需要全部 4 对线。`;
    } else {
      speedLabel = '无链路 (0Mbps)';
      speedMbps = 0;
      feedback = `核心收发线对（1/2 或 3/6）存在断路（第 ${basic.openPins.join('、')} 针），无法建立以太网链路。`;
    }
  } else if (basic.crossedPins.length > 0) {
    faultType = 'miswire';
    if (canLink100M) {
      speedLabel = '100Mbps (降速)';
      speedMbps = 100;
      feedback = `错序降速：映射 ${basic.crossedPins.join('、')} 错位，千兆四对协同失败，被迫退回 100Mbps。`;
    } else {
      speedLabel = '无链路 (0Mbps)';
      speedMbps = 0;
      feedback = `错序异常：核心线对 1/2 或 3/6 错序（${basic.crossedPins.join('、')}），链路握手失败。`;
    }
  } else if (pairCheck.hasSplitPair) {
    faultType = 'split_pair';
    speedLabel = '100Mbps (不稳定/高串扰)';
    speedMbps = 100;
    feedback = '模拟结果为降速。直通灯全亮，但拆对可能导致串扰，检查上方标出的线对。';
  } else {
    faultType = 'non_t568b';
    speedLabel = '1000Mbps (非 T568B 未达标)';
    speedMbps = 1000;
    feedback = '物理四对线虽已连通，但本练习规定两端均须采用 T568B 规范，请调整为 T568B 后重试。';
  }

  const negotiation = {
    speedLabel,
    speedMbps,
    faultType,
    passed,
    feedback,
    caveat: REAL_WORLD_NOTE,
  };

  const id = state.currentExerciseId;
  const nextCompleted =
    passed && !state.completedExercises.includes(id)
      ? [...state.completedExercises, id]
      : state.completedExercises;

  return {
    ...state,
    completedExercises: nextCompleted,
    hasCompletedAny: state.hasCompletedAny || passed,
    exercises: {
      ...state.exercises,
      [id]: {
        ...curr,
        basicTest: basic,
        pairCheck,
        negotiation,
        testStale: false,
        solved: curr.solved || passed,
        lastMessage: feedback,
      },
    },
  };
}

export function buildCompletionResult(state) {
  const curr = getCurrentExerciseState(state);
  return {
    stageId: 'cable-why-100m',
    passed: state.hasCompletedAny,
    solvedExerciseId: state.currentExerciseId,
    completedExercises: [...state.completedExercises],
    speedMbps: curr.negotiation ? curr.negotiation.speedMbps : 1000,
    hintsUsed: curr.hintCount,
    editsMade: curr.editCount,
  };
}
