import {Poetry} from '../../../data/精选诗词表.js';

export const poems = Poetry.filter((p) => p.content.split('\n')[0].length <= 16);

export const initialPoem = Math.max(
  0,
  poems.findIndex((p) => p.title === '山居秋暝'),
);
