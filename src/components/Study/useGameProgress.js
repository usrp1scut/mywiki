import {useEffect, useState} from 'react';
import {markDone, nextActivity, readProgress} from './progress.mjs';
import {activities} from './activities';

export default function useGameProgress(id) {
  const [progress, setProgress] = useState({});
  useEffect(() => {
    if (!activities[id]) return;
    const refresh = () => setProgress(readProgress());
    refresh();
    window.addEventListener('pageshow', refresh);
    return () => window.removeEventListener('pageshow', refresh);
  }, [id]);

  function complete(result) {
    markDone(id, result);
    setProgress(readProgress());
  }

  const next = nextActivity(id, progress);
  const count = Object.keys(progress).length;
  const finished = count === Object.keys(activities).length;
  const label = finished ? '翻开今夜小记' : next ? activities[next].entry : '回到书房看看';
  return {next, complete, count, finished, label, done: !!progress[id]};
}
