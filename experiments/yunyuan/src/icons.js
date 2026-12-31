const paths={
  play:'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4ZM8 8h.1M16 16h.1M12 12h.1M8 16h.1M16 8h.1',
  fold:'M5 9l7 7 7-7',
  layers:'M12 3 2 8l10 5 10-5-10-5M2 12l10 5 10-5M2 16l10 5 10-5',
  scroll:'M5 17V5a2 2 0 1 0-4 0v2h4m-2-4h13a2 2 0 0 1 2 2v12M5 16v2a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-1H11v1a3 3 0 0 1-3 3M8 8h7m-7 4h4',
  star:'m12 2 2.9 6.4L22 9l-5.4 5 1.5 7L12 17.6 5.9 21l1.5-7L2 9l7.1-.6z',
  boxes:'M3 4h7v7H3zm11 0h7v7h-7zM3 15h7v6H3zm11 0h7v6h-7z',
  person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  shuffle:'M3 6h2q4 0 7 6t7 6h2m-4-4 4 4-4 4M3 18h2q2 0 4-3m6-7q2-2 4-2h2m-4-4 4 4-4 4',

  expand:'M4 10V4h6M20 10V4h-6M4 14v6h6M20 14v6h-6',
  shrink:'M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6',
  page:'M6 3h8l5 5v13H5V3h1m8 0v6h5M9 13h6m-6 4h5',
  external:'M7 17 18 6M7 6h11v11',
  tool:'M21 6a6 6 0 0 1-7.9 7.6l-7.5 7.5-2.8-2.8 7.5-7.5A6 6 0 0 1 18 3l-4 4 3 3 4-4Z',
  search:'M16.1 16.1 21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  calc:'M5 2.5h14v19H5zM8.5 6h7v2h-7zM9 12h.1m3 0h.1m3 0h.1M9 15h.1m3 0h.1m3 0h.1M9 18h.1m3 0h.1m3 0h.1',
  letter:'M2 5h20v14H2zM2 6l10 8L22 6M3 18l6-6m6 0 6 6',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.7 1.7m12.6 12.6L20 20M4 20l1.7-1.7M18.3 5.7 20 4',
  rain:'M5 15a4.6 4.6 0 0 1 .6-9 6.1 6.1 0 0 1 11.6 1A4.1 4.1 0 1 1 19 15M9 13l-1 3m6-3-1 3m-3 2-1 3m7-3-1 3',
  snow:'M12 1v22M2.47 6.5l19.06 11M2.47 17.5l19.06-11M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4M18 19l-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1',
  night:'M21 14A9 9 0 1 1 10 3a7.5 7.5 0 0 0 11 11ZM17 3v6m-3-3h6',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16',back:'M20 12H4l7-7m-7 7 7 7',
  close:'M5 5l14 14M19 5 5 19',next:'M9 5l7 7-7 7',
  help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.01',
  reset:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 1v6m0 10v6M1 12h6m10 0h6',
  orbit:'M5 11c-5 7 1 10 11 4s7-10 0-10M13 2l3 3-3 3M5 7l2-2m6 14h6M7 4v4H3',
  hand:'M7 11V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 3l-3-5a1.6 1.6 0 0 1 2.6-2L7 13z',
}
export function icon(name){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+paths[name]+'"/></svg>'
}
