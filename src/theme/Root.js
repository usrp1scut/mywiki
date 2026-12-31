import React from 'react';
import ReadingProgress from '../components/ReadingProgress';

export default function Root({children}) {
  return (
    <>
      <ReadingProgress />
      {children}
    </>
  );
}
