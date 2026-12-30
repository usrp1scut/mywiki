import test from 'node:test';
import assert from 'node:assert/strict';
import {nextActivity} from '../src/components/Study/progress.mjs';

const ids = ['clock', 'on-call', 'cable'];

test('三篇笔记都能作为第一站，下一项按书桌顺序推荐', () => {
  for (const [index, id] of ids.entries()) {
    assert.equal(nextActivity(id, {}), ids[(index + 1) % ids.length]);
  }
});

test('任意两关先过，推荐唯一剩下的关卡，最后一关不推荐自己', () => {
  for (const first of ids) {
    for (const second of ids.filter((id) => id !== first)) {
      const last = ids.find((id) => id !== first && id !== second);
      const progress = {[first]: {}, [second]: {}};
      assert.equal(nextActivity(second, progress), last);
      assert.equal(nextActivity(first, progress), last);
      assert.equal(nextActivity(last, progress), null);
      progress[last] = {};
      for (const id of ids) assert.equal(nextActivity(id, progress), null);
    }
  }
});
