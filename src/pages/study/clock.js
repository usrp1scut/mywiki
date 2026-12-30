import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import StudyPage from '@site/src/components/Study/Page';
import Clock from '@site/src/components/Study/clock/Clock';

export default function ClockPage() {
  const model = useBaseUrl('/study/clock.glb');
  const photo = useBaseUrl('/img/mm-2.jpg');
  return (
    <StudyPage activity="clock">
      {(complete) => <Clock model={model} photo={photo} onComplete={complete} />}
    </StudyPage>
  );
}
