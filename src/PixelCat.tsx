import { coats, type Gear } from "./pet";

const ink = "#231c36";
const accent = "var(--accent)";
function Accessory({ item }: { item: Gear }) {
  switch (item) {
    case "phones":
      return (
        <g>
          <path
            fill={ink}
            d="M4 17v-7h2V8h3V6h14v2h3v2h2v7h-2v-6h-2V9H8v2H6v6z"
          />
          <path
            fill={accent}
            d="M5 15v-5h2V8h3V7h12v1h3v2h2v5h-1v-4h-2V9H8v2H6v4z"
          />
          <path fill={ink} d="M3 14h5v8H3v-1H2v-6h1zM24 14h5v1h1v6h-1v1h-5z" />
          <path fill={accent} d="M4 15h3v6H4zM25 15h3v6h-3z" />
          <path fill="#fff" d="M4 16h1v3H4zM27 16h1v3h-1z" />
        </g>
      );
    case "scarf":
      return (
        <g>
          <path fill={ink} d="M8 22h16v4h-3v3h-4v-3H8z" />
          <path fill="#ff5e73" d="M9 23h14v2H9zM18 25h2v3h-2z" />
          <path fill="#ffc9ce" d="M11 23h2v2h-2zM15 23h2v2h-2z" />
        </g>
      );
    case "leaf":
      return (
        <g>
          <path fill={ink} d="M15 10V8h-3V7h-2V3h5v1h2v1h1V3h5v4h-2v1h-4v2z" />
          <path fill="#54cc88" d="M11 4h4v1h1v2h-4V6h-1zM16 7h1v3h-1z" />
          <path fill="#b9f98a" d="M18 5h1V4h3v2h-2v1h-2z" />
        </g>
      );
    case "shades":
      return (
        <g>
          <path
            fill="#16142b"
            d="M5 15h22v2h-2v2h-1v1h-6v-1h-1v-2h-2v2h-1v1H8v-1H7v-2H5z"
          />
          <path fill="#f1f4ff" d="M9 16h2v1h-1v1H9zM19 16h2v1h-1v1h-1z" />
          <path fill={accent} d="M12 16h1v1h-1zM22 16h1v1h-1z" />
        </g>
      );
    case "crown":
      return (
        <g>
          <path fill={ink} d="M9 4h3v1h2V3h1V2h2v1h1v2h2V4h3v7H9z" />
          <path
            fill="#ffd355"
            d="M10 5h1v1h2v1h1V6h1V4h2v2h1v1h1V6h2V5h1v5H10z"
          />
          <path fill="#ff6579" d="M15 7h2v2h-2z" />
        </g>
      );
    case "mage":
      return (
        <g>
          <path fill={ink} d="M4 11h4V8h2V6h2V4h2V2h2V1h9v4h-4v3h2v2h4v3H4z" />
          <path
            fill="#8970df"
            d="M9 10V9h2V7h2V5h2V3h2V2h7v2h-4v4h1v2zM5 11h21v1H5z"
          />
          <path fill="#ffda61" d="M10 9h12v2H10zM16 5h2v2h-2z" />
        </g>
      );
  }
}

// Integer paths keep each sprite readable at player-bar size and in the wardrobe.
export function PixelCat({
  coat,
  item,
  awake,
  detail = true,
}: {
  coat: number;
  item: Gear;
  awake: boolean;
  detail?: boolean;
}) {
  const c = coats[coat];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 32"
      shapeRendering="crispEdges"
      className={"pixel-cat " + (awake ? "awake" : "asleep")}
    >
      <path opacity=".22" fill={accent} d="M5 29h25v2H5z" />
      <g className="cat-tail">
        <path fill={ink} d="M21 25h6v-2h2v-4h2v-2h4v6h-1v3h-2v2h-2v1h-9z" />
        <path fill={c.fur} d="M22 26h6v-2h2v-4h2v-2h2v5h-1v2h-2v2h-2v1h-7z" />
        <path fill={c.stripe} d="M30 21h4v2h-4zM28 24h2v1h1v2h-2v-1h-1z" />
      </g>
      <path fill={ink} d="M9 19h14v3h2v3h1v5H6v-5h1v-3h2z" />
      <path fill={c.shade} d="M9 22h14v2h1v2h1v3H7v-3h1v-2h1z" />
      <path fill={c.light} d="M12 22h8v7h-8zM8 27h3v2H8zM21 27h3v2h-3z" />
      <g className="cat-head">
        <path
          fill={ink}
          d="M5 7h4v1h2v2h10V8h2V7h4v13h-1v2h-2v1h-3v1H11v-1H8v-1H6v-2H5z"
        />
        <path
          fill={c.fur}
          d="M6 8h3v1h1v1h2v1h8v-1h2V9h1V8h3v12h-1v1h-2v1h-3v1h-8v-1H9v-1H7v-1H6z"
        />
        <path fill="#f58095" d="M7 9h1v1h1v1h1v1H7zM22 11h1v-1h1V9h1v3h-3z" />
        <path
          fill={c.stripe}
          d="M12 11h2v2h-2zM15 11h2v3h-2zM18 11h2v2h-2zM6 15h2v1H6zM24 15h2v1h-2z"
        />
        <path
          fill={c.light}
          d="M14 17h4v1h2v2h3v1h-1v1h-2v1h-8v-1h-2v-1H9v-1h3v-2h2z"
        />
        {awake ? (
          <g className="cat-eyes">
            <path fill={ink} d="M10 15h3v4h-3zM19 15h3v4h-3z" />
            <path fill="#ffffff" d="M10 15h1v1h-1zM19 15h1v1h-1z" />
          </g>
        ) : (
          <path fill={ink} d="M9 16h1v1h3v-1h1v2H9zM18 16h1v1h3v-1h1v2h-5z" />
        )}
        <path fill="#f5778b" d="M8 19h3v1H8zM21 19h3v1h-3zM15 18h2v1h-2z" />
        <path fill={ink} d="M15 19h2v1h-2zM13 20h2v1h-2zM17 20h2v1h-2z" />
        <Accessory item={item} />
      </g>
      {!awake && <path fill={c.light} d="M9 28h5v2H9zM18 28h5v2h-5z" />}
      {detail &&
        (awake ? (
          <path className="cat-sign" fill={accent} d="M30 3h5v2h-3v6h-4V8h2z" />
        ) : (
          <path
            className="cat-sign"
            fill={accent}
            d="M28 3h6v2h-2v2h-2v1h4v2h-6V7h2V5h-2z"
          />
        ))}
    </svg>
  );
}
