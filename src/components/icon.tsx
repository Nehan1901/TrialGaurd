// Small outline glyphs share a 24-unit grid with the existing calendar controls.
const paths = {
  files:"M7 3h10l4 4v14H7z M17 3v5h4 M3 6v12",
  overview:"M3 3h7v9H3z M14 3h7v5h-7z M3 16h7v5H3z M14 12h7v9h-7z",
  settings:"M3 7h6m4 0h8M3 17h10m4 0h4 M9 4v6h4V4z M13 14v6h4v-6z",
  calendar:"M3 5h18v16H3z M3 10h18 M8 3v4m8-4v4",
  clock:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v6l4 2",
  check:"m4 12 5 5L20 6", bell:"M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20q2 2 4 0",
  edit:"m4 16 12-12 4 4L8 20l-5 1z M14 6l4 4",
  more:"M4 12h1m6 0h1m6 0h1", history:"M3 4v6h6 M4 9a9 9 0 1 1 0 7 M12 7v6l4 2",
  flag:"M5 21V3m0 1q4-3 7 0t7 0v9q-4 3-7 0t-7 0",
  shield:"M12 2 3 6v5q0 7 9 11 9-4 9-11V6z", trash:"M3 6h18 M6 6l1 15h10l1-15 M9 6V3h6v3",
  archive:"M3 4h18v5H3z M5 9v12h14V9 M10 13h4",
};
export function Icon({name}:{name:keyof typeof paths}) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign:"-.16em",marginInlineEnd:".35em",flexShrink:0}}><path d={paths[name]}/></svg>;
}
