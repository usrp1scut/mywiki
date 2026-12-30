import React from 'react';
import StudyPage from '@site/src/components/Study/Page';
import Cable from '@site/src/components/Study/cable/Cable.jsx';

export default function CablePage() {
  return (
    <StudyPage activity="cable">
      {(complete) => <Cable onComplete={complete} />}
    </StudyPage>
  );
}
