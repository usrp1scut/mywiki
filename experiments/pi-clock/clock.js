import React from 'react';
import {createRoot} from 'react-dom/client';
import Clock from '../../src/components/Study/clock/Clock.jsx';

import {decodeModel} from './decode';

const root = createRoot(document.getElementById('demo'));
decodeModel()
  .catch(() => null)
  .then((model) => {
    root.render(React.createElement(Clock, {model, photo: PHOTO_DATA}));
  });
