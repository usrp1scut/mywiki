import React from 'react';
import StudyPage from '@site/src/components/Study/Page';
import OnCall from '@site/src/components/Study/on-call/OnCall';

export default function OnCallPage() {
  return (
    <StudyPage activity="on-call">
      {(complete) => <OnCall onComplete={complete} />}
    </StudyPage>
  );
}
