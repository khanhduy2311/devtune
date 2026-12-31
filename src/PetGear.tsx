import type { Gear, Slot } from "./pet";

// All accessories use the sprite's 40 × 40 grid. The wardrobe crops the very
// same drawings, so there is no separate set of preview assets to maintain.
const ink = "#221930",
  shine = "#fff7ed",
  gold = "#ffcb48",
  coral = "#ff6179";
const accent = "var(--accent)";
export function PetGear({ id }: { id: Gear | "none" }) {
  switch (id) {
    case "none":
      return null;
    case "phones":
      return (
        <g>
          <path
            fill={ink}
            d="M5 21V14H7V11H10V9H14V8H26V9H30V11H33V14H35V21H32V15H30V13H27V12H13V13H10V15H8V21Z"
          />
          <path
            fill={accent}
            d="M6 18V14H8V12H11V10H14V9H26V10H29V12H32V14H34V18H33V15H31V13H29V12H26V11H14V12H11V13H9V15H7V18Z"
          />
          <path
            fill={ink}
            d="M4 17H9V26H4V25H2V19H4ZM31 17H36V19H38V25H36V26H31Z"
          />
          <path fill="#625484" d="M5 18H8V25H5ZM32 18H35V25H32Z" />
          <path fill={accent} d="M4 19H7V24H4ZM33 19H36V24H33Z" />
          <path fill={shine} d="M4 19H5V22H4ZM35 19H36V22H35ZM14 9H23V10H14Z" />
        </g>
      );
    case "crown":
      return (
        <g>
          <path
            fill={ink}
            d="M11 5H15V7H17V5H18V3H22V5H23V7H25V5H29V10H28V14H12V10H11Z"
          />
          <path
            fill={gold}
            d="M12 6H14V8H16V9H17V8H18V6H19V4H21V6H22V8H23V9H24V8H26V6H28V9H27V13H13V9H12Z"
          />
          <path fill="#e98337" d="M13 11H27V13H13ZM20 6H21V10H20Z" />
          <path
            fill={shine}
            d="M12 6H14V7H12ZM19 4H21V6H19ZM26 6H28V7H26ZM14 10H18V11H14Z"
          />
          <path fill="#e84e79" d="M19 9H21V10H22V12H18V10H19Z" />
        </g>
      );
    case "mage":
      return (
        <g>
          <path
            fill={ink}
            d="M7 12H10V10H13V8H15V6H17V4H19V3H30V5H32V9H28V7H25V9H27V11H30V12H33V15H7Z"
          />
          <path
            fill="#9061e9"
            d="M11 12V11H14V9H16V7H18V5H20V4H29V6H31V8H29V6H24V9H26V11H28V12Z"
          />
          <path
            fill="#563aaf"
            d="M21 6H24V9H26V11H27V13H17V10H19V8H21ZM8 13H32V14H8Z"
          />
          <path
            fill={gold}
            d="M13 11H27V13H13ZM20 6H21V7H22V8H21V9H20V8H19V7H20Z"
          />
          <path fill={shine} d="M16 8H17V9H16ZM20 4H26V5H20Z" />
        </g>
      );
    case "leaf":
      return (
        <g>
          <path
            fill={ink}
            d="M18 13V10H14V9H12V7H10V3H16V4H18V6H20V8H21V6H23V5H30V9H28V10H26V11H21V13Z"
          />
          <path
            fill="#45c476"
            d="M11 4H16V5H17V7H19V9H15V8H13V7H12V6H11ZM19 9H20V12H19ZM21 9H27V10H21Z"
          />
          <path
            fill="#aff673"
            d="M22 7H24V6H29V8H27V9H21V8H22ZM12 4H16V5H12ZM16 5H17V7H16Z"
          />
          <path fill={shine} d="M24 6H27V7H24Z" />
        </g>
      );
    case "bow":
      return (
        <g>
          <path
            fill={ink}
            d="M17 6H22V7H24V9H27V7H29V6H34V9H35V14H34V16H30V15H27V14H24V15H21V16H17V14H16V8H17Z"
          />
          <path
            fill={coral}
            d="M18 7H21V8H23V10H25V13H22V14H20V15H18V13H17V9H18ZM26 10H28V8H30V7H33V9H34V13H33V15H31V14H29V13H26Z"
          />
          <path
            fill="#b83266"
            d="M18 13H22V12H23V10H28V12H29V13H33V14H29V13H28V14H23V13H21V14H18Z"
          />
          <path
            fill="#ffc0d4"
            d="M18 8H21V9H18ZM30 8H33V9H30ZM24 10H27V13H24Z"
          />
        </g>
      );
    case "cap":
      return (
        <g>
          <path
            fill={ink}
            d="M8 14V10H10V8H13V6H18V5H22V6H27V8H30V11H31V13H36V14H37V16H27V15H13V14Z"
          />
          <path fill="#578cf2" d="M9 13V10H11V9H14V7H26V9H29V11H30V13Z" />
          <path
            fill="#3454ab"
            d="M9 13V10H11V9H14V7H18V9H16V11H15V13ZM16 14H35V15H27V14Z"
          />
          <path
            fill="#91e9ff"
            d="M18 6H22V7H18ZM16 13H30V14H16ZM28 14H35V15H28Z"
          />
          <path
            fill={shine}
            d="M21 8H23V9H21ZM20 9H21V12H20ZM21 11H23V12H21Z"
          />
        </g>
      );
    case "shades":
      return (
        <g>
          <path
            fill={ink}
            d="M7 18H33V20H32V22H31V23H23V22H22V20H18V22H17V23H9V22H8V20H7Z"
          />
          <path
            fill="#49416a"
            d="M9 19H17V20H16V22H10V21H9ZM23 19H31V21H30V22H24V20H23Z"
          />
          <path
            fill="#efeafe"
            d="M10 19H12V20H11V21H10ZM24 19H26V20H25V21H24Z"
          />
          <path fill={accent} d="M13 19H14V20H13ZM27 19H28V20H27Z" />
        </g>
      );
    case "round":
      return (
        <g>
          <path
            fill={ink}
            fillRule="evenodd"
            d="M6 19H9V17H11V16H17V17H19V19H21V17H23V16H29V17H31V19H34V21H31V23H29V24H23V23H21V21H19V23H17V24H11V23H9V21H6Z M10 18H12V17H16V18H18V22H16V23H12V22H10Z M22 18H24V17H28V18H30V22H28V23H24V22H22Z"
          />
          <path
            fill="#7ae4fb"
            fillOpacity=".27"
            d="M10 18H18V22H10ZM22 18H30V22H22Z"
          />
          <path fill={shine} d="M11 18H13V19H12V20H11ZM23 18H25V19H24V20H23Z" />
        </g>
      );
    case "hearts":
      return (
        <g>
          <path
            fill={ink}
            d="M6 19H8V17H9V16H13V17H14V16H18V17H19V19H21V17H22V16H26V17H27V16H31V17H32V19H34V21H31V22H30V23H28V24H25V23H24V22H22V21H18V22H16V23H15V24H12V23H10V22H9V21H6Z"
          />
          <path
            fill="#fb5283"
            d="M9 18H10V17H13V18H14V17H17V18H18V20H17V21H15V22H14V23H13V22H12V21H10V20H9ZM22 18H23V17H26V18H27V17H30V18H31V20H30V21H28V22H27V23H26V22H25V21H23V20H22Z"
          />
          <path
            fill="#ffd1e8"
            d="M10 18H12V19H11V20H10ZM23 18H25V19H24V20H23Z"
          />
        </g>
      );
    case "visor":
      return (
        <g>
          <path
            fill={ink}
            d="M6 18H9V17H31V18H34V22H31V23H22V22H18V23H9V22H6Z"
          />
          <path
            fill="#663ad0"
            d="M8 19H10V18H30V19H32V21H30V22H22V21H18V22H10V21H8Z"
          />
          <path
            fill="#68f6ff"
            d="M9 19H31V20H9ZM11 21H15V22H11ZM25 21H29V22H25Z"
          />
          <path
            fill="#fff"
            d="M13 18H15V19H14V20H13V21H11V20H12V19H13ZM16 18H17V19H16Z"
          />
        </g>
      );
    case "pirate":
      return (
        <g>
          <path
            fill={ink}
            d="M9 13H13V14H17V15H20V16H22V17H29V16H32V18H31V21H30V23H28V24H24V23H22V21H21V18H19V17H16V16H12V15H9Z"
          />
          <path fill="#4c4564" d="M23 18H30V21H29V22H24V21H23Z" />
          <path
            fill={shine}
            d="M25 18H26V19H27V18H28V19H27V20H28V21H27V20H26V21H25V20H26V19H25Z"
          />
        </g>
      );
    case "stars":
      return (
        <g>
          {[0, 13].map((x) => (
            <g key={x} transform={"translate(" + x + " 0)"}>
              <path
                fill={ink}
                d="M12 15H15V17H17V18H19V20H18V21H17V24H15V23H12V24H10V21H9V20H8V18H11V17H12Z"
              />
              <path
                fill={gold}
                d="M13 16H14V18H16V19H18V20H16V22H14V21H13V22H11V20H10V19H12V18H13Z"
              />
              <path fill={shine} d="M12 19H14V20H12Z" />
            </g>
          ))}
          <path fill={ink} d="M18 19H22V20H18ZM6 19H9V20H6ZM31 19H34V20H31Z" />
        </g>
      );
    case "scarf":
      return (
        <g>
          <path fill={ink} d="M9 26H31V30H29V34H24V30H9Z" />
          <path fill={coral} d="M10 27H30V29H10ZM25 29H28V33H25Z" />
          <path
            fill="#ffc3c4"
            d="M12 27H14V29H12ZM17 27H19V29H17ZM22 27H24V29H22ZM25 31H28V32H25Z"
          />
        </g>
      );
    case "bowtie":
      return (
        <g>
          <path
            fill={ink}
            d="M12 26H16V27H18V28H22V27H24V26H28V32H24V31H16V32H12Z"
          />
          <path
            fill="#df476c"
            d="M13 27H16V28H18V30H15V31H13ZM22 28H24V27H27V31H25V30H22Z"
          />
          <path fill={gold} d="M19 28H21V30H19Z" />
          <path fill="#ff9cab" d="M13 27H15V28H13ZM24 27H26V28H24Z" />
        </g>
      );
    case "bell":
      return (
        <g>
          <path fill={ink} d="M10 26H30V29H24V32H23V33H17V32H16V29H10Z" />
          <path fill="#ef476a" d="M11 27H29V28H11Z" />
          <path fill={gold} d="M18 28H22V29H23V32H17V29H18Z" />
          <path fill={ink} d="M17 30H23V31H21V32H19V31H17Z" />
          <path fill="#fffed0" d="M18 28H21V29H18Z" />
        </g>
      );
    case "tie":
      return (
        <g>
          <path
            fill={ink}
            d="M12 26H28V29H26V30H23V34H21V35H19V34H17V30H14V29H12Z"
          />
          <path fill={shine} d="M13 27H17V29H15V28H13ZM23 27H27V28H25V29H23Z" />
          <path
            fill="#658efa"
            d="M18 27H22V29H21V30H22V33H21V34H19V33H18V30H19V29H18Z"
          />
          <path fill="#baf6ff" d="M18 27H22V28H18ZM19 31H21V32H19Z" />
        </g>
      );
    case "bandana":
      return (
        <g>
          <path
            fill={ink}
            d="M10 26H30V29H27V30H25V31H23V32H21V33H19V32H17V31H15V30H13V29H10Z"
          />
          <path
            fill="#1bba9a"
            d="M11 27H29V28H26V29H24V30H22V31H21V32H19V31H18V30H16V29H14V28H11Z"
          />
          <path
            fill="#b7ffe4"
            d="M13 27H26V28H13ZM18 29H19V30H18ZM21 29H22V30H21Z"
          />
        </g>
      );
    case "camera":
      return (
        <g>
          <path
            fill={ink}
            d="M11 26H14V27H16V28H18V27H22V28H24V27H26V26H29V28H26V29H25V34H15V29H14V28H11Z"
          />
          <path fill="#bcb6dc" d="M16 29H24V33H16Z" />
          <path fill={ink} d="M18 29H22V30H23V32H22V33H18V32H17V30H18Z" />
          <path fill="#5be5ed" d="M19 30H21V32H19Z" />
          <path fill="#fff" d="M19 30H20V31H19ZM16 29H17V30H16Z" />
        </g>
      );
  }
}
const frames: Record<Slot, string> = {
  head: "6 0 28 18",
  eyes: "4 12 32 16",
  neck: "8 23 24 14",
};
const crops: Partial<Record<Gear, string>> = {
  phones: "1 3 38 28",
  crown: "9 0 22 17",
  bow: "14 2 23 18",
  cap: "6 0 33 21",
  tie: "10 24 20 13",
  bowtie: "10 22 20 14",
  camera: "9 23 22 14",
};
export function GearIcon({ id, slot }: { id: Gear; slot: Slot }) {
  return (
    <svg
      viewBox={crops[id] ?? frames[slot]}
      className="gear-icon"
      shapeRendering="crispEdges"
      aria-hidden
    >
      <PetGear id={id} />
    </svg>
  );
}
