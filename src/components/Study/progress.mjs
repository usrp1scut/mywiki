// Session-only, whitelisted fields. Never write the player's message or logs.
const key = (id) => 'study-v1:' + id;
const memory = new Map();
const order = ['clock', 'on-call', 'cable'];

// A reader can start at any article. Never send them back to this exercise
// or repeat an already completed one just to follow the numbering.
export function nextActivity(current, progress) {
  const index = order.indexOf(current);
  for (let offset = 1; offset < order.length; offset++) {
    const id = order[(index + offset) % order.length];
    if (!progress[id]) return id;
  }
  return null;
}

function get(id) {
  try {
    return window.sessionStorage.getItem(key(id)) ?? memory.get(id);
  } catch {
    return memory.get(id);
  }
}

export function markDone(id, result = {}) {
  let summary = {};
  if (id === 'clock') {
    summary = {today: !!result.today, poem: result.poem};
  } else if (id === 'on-call') {
    summary = {checked: result.checkedEvidenceIds?.length, p95: result.finalP95Ms};
  } else if (id === 'cable') {
    summary = {fault: result.solvedExerciseId};
  }
  const value = JSON.stringify(summary);
  memory.set(id, value);
  try {
    window.sessionStorage.setItem(key(id), value);
  } catch {
    /* memory only */
  }
}

export function readProgress() {
  const result = {};
  for (const id of order) {
    const raw = get(id);
    if (!raw) continue;
    try {
      const value = JSON.parse(raw);
      // The first prototype stored a '1' for the badge.
      if (value === 1 || (value && typeof value === 'object')) result[id] = value === 1 ? {} : value;
    } catch {
      /* an invalid entry must not lock the room */
    }
  }
  return result;
}
