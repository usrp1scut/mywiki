import React from 'react';
import {useHistory, useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import StudyPage from '@site/src/components/Study/Page';
import Room from '@site/src/components/Study/room/Room';

export default function StudyIndex() {
  const history = useHistory();
  const location = useLocation();
  const base = useBaseUrl('/study/');
  return (
    <StudyPage>
      <Room
        model={base + 'clock.glb'}
        poster={base + 'room.jpg'}
        showNote={new URLSearchParams(location.search).get('note') === '1'}
        href={(id) => base + id}
        openActivity={(id) => history.push(base + id)}
      />
    </StudyPage>
  );
}
