// SVG coordinates ported from Flutter's drawer/tab glyph painters and brand logo.
// Kept local to the mobile drawer so desktop icons and book themes do not change.
export function MobileDrawerGlyph({ kind, Fallback }) {
  const body = 'flutter-glyph-body', detail = 'flutter-glyph-detail';
  let shapes;
  switch (kind) {
    case 'languages':
      shapes = <><path className={body} d="M12 7C9.5 5.3 6.5 5 3 5.5V19C6.5 18.5 9.5 18.8 12 20.5ZM12 7C14.5 5.3 17.5 5 21 5.5V19C17.5 18.5 14.5 18.8 12 20.5Z"/><path className={detail} d="M12 7V20.5"/></>;
      break;
    case 'library':
      shapes = <><path d="M2.5 21.2H21.5"/>{[[3.5,5.5],[8.5,3.5],[14.2,6]].map(([x,y], i) => <g key={x} transform={i === 2 ? 'rotate(-16 14.2 20.5)' : undefined}><rect className={body} x={x} y={y} width="4" height={20.5-y} rx="1.2"/><path className={detail} d={`M${x+1.2} ${y+3}h1.6`}/></g>)}</>;
      break;
    case 'school':
      shapes = <><path className={body} d="M6 10.8V15.3C6 17.3 8.7 19 12 19C15.3 19 18 17.3 18 15.3V10.8Z"/><path className={body} d="M12 4L22 9L12 14L2 9Z"/><path d="M20 10v5.2"/><circle cx="20" cy="16.2" r="1.2" fill="currentColor" stroke="none"/></>;
      break;
    case 'play':
      shapes = <><rect className={body} x="2.5" y="7.5" width="19" height="11" rx="5"/><path className={detail} d="M6 13h4M8 11v4"/><g className="flutter-glyph-dots"><circle cx="15.5" cy="11.8" r="1.25"/><circle cx="18.2" cy="14.3" r="1.25"/></g></>;
      break;
    case 'progress':
      shapes = <><path className="flutter-glyph-area" d="M3 17L9 11L13 15L21 7V21H3Z" stroke="none"/><path d="M3 17L9 11L13 15L21 7M16 7H21V12" strokeWidth="2"/></>;
      break;
    case 'life':
      shapes = [[3,3],[13.5,3],[13.5,13.5],[3,13.5]].map(([x,y]) => <rect key={`${x}-${y}`} className={body} x={x} y={y} width="7.5" height="7.5" rx="2"/>);
      break;
    case 'people':
      shapes = <><path className={body} d="M13 19.5C13.6 15.8 15.1 14.3 17 14.3C18.9 14.3 20.4 15.8 21 19.5"/><circle className={body} cx="17" cy="8.6" r="2.6"/><path className={body} d="M3 20.5C3.7 16 6 14 9 14C12 14 14.3 16 15 20.5Z"/><circle className={body} cx="9" cy="8.4" r="3.2"/></>;
      break;
    default: return <Fallback size={24} strokeWidth={1.8} aria-hidden="true"/>;
  }
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes}</svg>;
}

export function MobileDrawerLogo({ replay }) {
  return <svg key={replay} className={`flutter-drawer-logo${replay ? ' is-replaying' : ''}`} width="32" height="32" viewBox="240 300 768 610" aria-hidden="true">
    <path className="logo-page-left" fill="#1f544b" d="M266 574C398 585 552 652 604 749C616 771 620 799 620 835V889C525 798 398 761 279 759Q266 758 266 746V574Z"/>
    <path className="logo-page-right" fill="#2b6e63" d="M982 574C850 585 696 652 644 749C632 771 628 799 628 835V889C723 798 850 761 969 759Q982 758 982 746V574Z"/>
    <path className="logo-leaf-left" fill="#1f544b" d="M325 466C440 494 520 537 566 598C591 630 606 676 612 737C575 647 476 591 361 560C336 553 325 539 325 514V466Z"/>
    <path className="logo-leaf-right" fill="#2b6e63" d="M923 466C808 494 728 537 682 598C657 630 642 676 636 737C673 647 772 591 887 560C912 553 923 539 923 514V466Z"/>
    <path className="logo-leaf-center" fill="#348c78" d="M724 329C749 385 755 441 747 483C740 523 722 548 695 579C662 615 640 635 625 659C624 601 634 541 685 470C643 490 608 540 605 628C567 585 558 537 575 485C594 427 648 390 691 355Q712 339 724 329Z"/>
  </svg>;
}
