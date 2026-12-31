import React, {useEffect} from 'react';
import Directory from './directory';

// Docusaurus renders the accessible directory and its original metadata first.
// The garden plugin builds the full document once all the articles exist.
// Handle client-side links from MDX as well as the normal navbar <a>.
const enteredFromContent = process.env.NODE_ENV === 'production' &&
  typeof document !== 'undefined' && !document.getElementById('wiki-home-fallback');

export default function Home() {
  useEffect(() => {
    if (enteredFromContent) window.location.reload();
  }, []);
  return <div id="wiki-home-fallback"><Directory home /></div>;
}
