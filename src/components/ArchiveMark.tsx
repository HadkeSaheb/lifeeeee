export function ArchiveMark() {
  return <span className="archive-mark" aria-hidden="true"><i/><i/><i/><i/></span>;
}

export function JournalCover({ year }: { year: number }) {
  return <div className="cover-art" aria-hidden="true"><div className="cover-pages"/><div className="cover-face">
    <span className="cover-spine"/><span className="cover-title">Life—OS</span>
    <div className="cover-orbit">{Array.from({length: 10}, (_, i) => <i key={i} style={{transform: 'rotate(' + i * 18 + 'deg)'}}/>)}</div>
    <div className="cover-foot"><span>FIELD NOTES</span><span>{year}</span></div>
  </div></div>;
}
