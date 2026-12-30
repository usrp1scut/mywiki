import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import useGameProgress from '../../src/components/Study/useGameProgress';
import {activities} from '../../src/components/Study/activities';
import Room from '../../src/components/Study/room/Room.jsx';
import Cable from '../../src/components/Study/cable/Cable.jsx';
import Clock from '../../src/components/Study/clock/Clock.jsx';
import OnCall from '../../src/components/Study/on-call/OnCall.jsx';
import {decodeModel} from './decode.js';

const games = {clock: Clock, 'on-call': OnCall, cable: Cable};
function current() {
  return location.hash.slice(1);
}

function Study({model}) {
  const [id, setId] = useState(current);
  const {next, complete, count, finished, label} = useGameProgress(id);
  useEffect(() => {
    function navigate() {
      setId(current());
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  if (!Object.hasOwn(games, id)) {
    return (
      <Room
        model={model}
        poster={POSTER}
        showNote={id === 'note'}
        href={(name) => '#' + name}
        openActivity={(name) => {
          location.hash = name;
        }}
      />
    );
  }
  const Game = games[id];
  return (
    <>
      <nav className="deskBar">
        <a href="#desk">← 回到书房</a>
        <a href={'https://xiebo.fun' + activities[id].note} target="_blank" rel="noopener">
          原笔记 · {activities[id].label}
        </a>
      </nav>
      <Game model={model} photo={PHOTO_DATA} onComplete={complete} />
      <nav className="deskBar">
        <span role="status">交接条　{count} / 3</span>
        <a href={finished ? '#note' : '#' + (next || 'desk')}>{label} →</a>
      </nav>
    </>
  );
}

const root = createRoot(document.getElementById('demo'));
decodeModel()
  .catch(() => null)
  .then((model) => root.render(<Study model={model} />));
