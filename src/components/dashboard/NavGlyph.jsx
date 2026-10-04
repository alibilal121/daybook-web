// Geometry follows Flutter dashboard_screen.dart: _MenuGlyphPainter / _TabGlyphPainter.
export default function NavGlyph({
  kind,
  fallback: Fallback,
  active = false,
  size = 24,
  className = "",
}) {
  let drawing;
  const body = "nav-glyph-body",
    detail = "nav-glyph-detail";
  switch (kind) {
    case "learning":
      drawing = (
        <>
          <path d="M2.5 21.2h19" />
          {[
            [3.5, 5.5, 4, 15],
            [8.5, 3.5, 4, 17],
            [14.2, 6, 4, 14.5],
          ].map(([x, y, w, h], i) => (
            <g
              key={i}
              transform={i === 2 ? "rotate(-16 14.2 20.5)" : undefined}
            >
              <g className={`nav-part nav-part-${i}`}>
                <rect
                  className={body}
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="1.2"
                />
                <path className={detail} d={`M${x + 1.2} ${y + 3}h1.6`} />
              </g>
            </g>
          ))}
        </>
      );
      break;
    case "practice":
      drawing = (
        <g className="nav-part">
          <path d="M7 12h10" />
          {[
            [4, 7, 3.2, 10],
            [16.8, 7, 3.2, 10],
            [1.8, 9.5, 2.2, 5],
            [20, 9.5, 2.2, 5],
          ].map(([x, y, w, h], i) => (
            <rect
              key={i}
              className={body}
              x={x}
              y={y}
              width={w}
              height={h}
              rx="1.2"
            />
          ))}
        </g>
      );
      break;
    case "play":
      drawing = (
        <g className="nav-part">
          <rect
            className={body}
            x="2.5"
            y="7.5"
            width="19"
            height="11"
            rx="5"
          />
          <path className={detail} d="M6 13h4m-2-2v4" />
          <circle className={detail} cx="15.5" cy="11.8" r="1.25" />
          <circle className={detail} cx="18.2" cy="14.3" r="1.25" />
        </g>
      );
      break;
    case "progress":
      drawing = (
        <>
          <path className="nav-glyph-area" d="m3 17 6-6 4 4 8-8v14H3Z" />
          <path className="nav-trend" d="m3 17 6-6 4 4 8-8m-5 0h5v5" />
        </>
      );
      break;
    case "life":
      drawing = (
        <>
          {[
            [3, 3],
            [13.5, 3],
            [13.5, 13.5],
            [3, 13.5],
          ].map(([x, y], i) => (
            <rect
              key={i}
              className={`${body} nav-part nav-part-${i}`}
              x={x}
              y={y}
              width="7.5"
              height="7.5"
              rx="2"
            />
          ))}
        </>
      );
      break;
    case "people":
      drawing = (
        <>
          <g className="nav-part nav-part-1">
            <path
              className={body}
              d="M13 19.5c.6-3.7 2.1-5.2 4-5.2s3.4 1.5 4 5.2"
            />
            <circle className={body} cx="17" cy="8.6" r="2.6" />
          </g>
          <g className="nav-part">
            <path
              className="nav-glyph-front"
              d="M3 20.5C3.7 16 6 14 9 14s5.3 2 6 6.5"
            />
            <circle className="nav-glyph-front" cx="9" cy="8.4" r="3.2" />
          </g>
        </>
      );
      break;
    case "today":
    case "home":
      drawing = (
        <>
          <rect className={body} x="3" y="5" width="18" height="16" rx="3.5" />
          <path className={detail} d="M3.9 10h16.2" />
          <path className="nav-part" d="M8 3v4m8-4v4" />
          {active && (
            <path
              className={`${detail} nav-check`}
              d="m8.6 15.4 2.4 2.4 4.6-4.6"
            />
          )}
        </>
      );
      break;
    case "book":
      drawing = (
        <>
          <path
            className={body}
            d="M12 7C9.5 5.3 6.5 5 3 5.5V19c3.5-.5 6.5-.2 9 1.5ZM12 7c2.5-1.7 5.5-2 9-1.5V19c-3.5-.5-6.5-.2-9 1.5Z"
          />
          <path className={detail} d="M12 7v13.5" />
          <path
            className="nav-page"
            d="M12 7c2.5-1.7 5.5-2 9-1.5V19c-3.5-.5-6.5-.2-9 1.5Z"
          />
        </>
      );
      break;
    case "school":
      drawing = (
        <g className="nav-part">
          <path
            className={body}
            d="M6 10.8v4.5C6 17.3 8.7 19 12 19s6-1.7 6-3.7v-4.5"
          />
          <path className="nav-glyph-front" d="m12 4 10 5-10 5L2 9Z" />
          <path className="nav-tassel" d="M20 10v5.2" />
          <circle cx="20" cy="16.2" r="1.2" fill="currentColor" />
        </g>
      );
      break;
    case "chat":
      drawing = (
        <>
          <path
            className={body}
            d="M12 3.5c-5.2 0-9 3.5-9 7.8 0 2.3 1.1 4.3 2.9 5.7L5 20.5l4.3-1.9c.9.3 1.8.4 2.7.4 5.2 0 9-3.4 9-7.7s-3.8-7.8-9-7.8Z"
          />
          {[8, 12, 16].map((x, i) => (
            <circle
              key={x}
              className={`${detail} nav-part nav-part-${i}`}
              cx={x}
              cy="11.3"
              r="1"
            />
          ))}
        </>
      );
      break;
    case "profile":
      drawing = (
        <>
          <circle className={body} cx="12" cy="12" r="9.5" />
          <circle className={`${detail} nav-part`} cx="12" cy="9.8" r="3.2" />
          <path
            className={detail}
            d="M6.3 18.6c1.2-2.2 3.3-3.4 5.7-3.4s4.5 1.2 5.7 3.4"
          />
        </>
      );
      break;
    default:
      return Fallback ? (
        <Fallback
          aria-hidden="true"
          size={size}
          strokeWidth={active ? 2.2 : 1.8}
          className={`nav-glyph nav-glyph-fallback ${active ? "is-active" : ""} ${className}`}
        />
      ) : null;
  }
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`nav-glyph ${active ? "is-active" : ""} ${className}`}
    >
      {drawing}
    </svg>
  );
}
