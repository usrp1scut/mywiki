import React, {useEffect, useState} from 'react';
import styles from './BenchShortcut.module.css';

// On narrow displays the two work areas stack. Keep a way back within
// thumb reach, even after a long log or a test result changes their height.
export default function BenchShortcut({first, second, status, forward, back, onForward}) {
  const [atSecond, setAtSecond] = useState(false);
  useEffect(() => {
    let observer;
    function measure() {
      observer?.disconnect();
      if (window.innerWidth > 860) return;
      // A glimpse of the second panel below the plug isn't enough to
      // reverse the shortcut. Wait for it to reach the upper half.
      observer = new IntersectionObserver(
        ([entry]) => setAtSecond(entry.isIntersecting || entry.boundingClientRect.top < 0),
        {rootMargin: `0px 0px -${Math.floor(window.innerHeight / 2)}px 0px`},
      );
      observer.observe(second.current);
    }
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [second]);

  function jump() {
    if (!atSecond) onForward?.();
    const target = (atSecond ? first : second).current;
    target.focus({preventScroll: true});
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({block: 'start', behavior: reduced ? 'instant' : 'smooth'});
  }

  return (
    <div className={styles.shortcut}>
      <span role="status">{status}</span>
      <button type="button" onClick={jump}>
        {atSecond ? '↑ ' + back : forward + ' ↓'}
      </button>
    </div>
  );
}
