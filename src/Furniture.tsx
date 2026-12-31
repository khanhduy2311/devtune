import type { Decoration } from "./universe";

const line = "#211938",
  shine = "#fff4d0",
  rose = "#ff8297",
  mint = "#75f5cd";
function Art({ id }: { id: Decoration }) {
  switch (id) {
    case "leaf":
      return (
        <>
          <path
            fill={line}
            d="M14 22V15H7V13H4V10H2V5H9V6H12V9H14V4H16V2H21V1H26V8H24V10H21V12H17V16H19V13H23V11H30V16H28V19H25V21H19V23Z"
          />
          <path
            fill="#29816f"
            d="M15 22V14H8V12H5V9H3V6H9V7H11V10H13V14H15V5H17V3H22V2H25V7H23V9H20V11H16V18H20V14H24V12H29V16H27V18H24V20H16V22Z"
          />
          <path
            fill={mint}
            d="M4 6H9V7H11V9H7V8H4ZM16 5H18V3H22V2H25V4H22V5H19V7H17V9H16ZM21 15H24V13H29V14H26V15H24V17H21Z"
          />
          <path fill={line} d="M7 20H25V25H23V30H22V32H10V30H9V25H7Z" />
          <path fill="#ae5265" d="M10 23H22V29H21V31H11V29H10Z" />
          <path fill="#ff946d" d="M8 21H24V24H8ZM11 25H18V30H11Z" />
          <path fill={shine} d="M9 21H18V22H9ZM12 26H13V28H12Z" />
        </>
      );
    case "computer":
      return (
        <>
          <path
            fill={line}
            d="M1 7H3V5H29V7H31V26H29V27H20V29H24V32H8V29H12V27H3V26H1Z"
          />
          <path
            fill="#8d83be"
            d="M2 7H30V25H28V26H4V25H2ZM13 26H19V30H23V31H9V30H13Z"
          />
          <path fill="#c8c9fd" d="M3 6H29V8H4V23H2V7H3ZM3 23H29V24H3Z" />
          <path fill="#14142e" d="M4 8H28V22H4Z" />
          <path
            fill={mint}
            d="M6 12H8V13H9V14H10V16H9V17H8V18H6V16H8V14H6ZM12 13H18V14H12ZM19 13H24V14H19Z"
          />
          <path fill="#f19aec" d="M12 16H20V17H12ZM12 19H16V20H12Z" />
          <path fill={shine} d="M22 16H24V18H22ZM25 24H28V25H25Z" />
        </>
      );
    case "radio":
      return (
        <>
          <path
            fill={line}
            d="M2 13H5V7H8V5H24V7H27V13H32V30H30V32H2V30H0V13ZM8 13H24V9H8Z"
            fillRule="evenodd"
          />
          <path fill="#ad99d7" d="M6 8H8V6H24V8H26V13H25V8H7V13H6Z" />
          <path fill="#fc6d92" d="M1 14H31V29H29V31H3V29H1Z" />
          <path fill="#ffbb8e" d="M1 14H31V16H1ZM14 23H18V29H14Z" />
          <path
            fill={line}
            d="M3 18H10V19H12V21H13V26H12V28H10V29H5V28H3V26H2V21H3ZM21 18H28V19H30V27H29V28H27V29H22V28H20V26H19V21H20ZM11 15H21V19H11Z"
          />
          <path
            fill="#615187"
            d="M5 20H10V21H11V26H10V27H5V26H4V21H5ZM22 20H27V21H28V26H27V27H22V26H21V21H22Z"
          />
          <path fill={mint} d="M12 16H18V18H12ZM6 22H9V25H6ZM23 22H26V25H23Z" />
          <path fill={shine} d="M18 16H20V18H18ZM14 21H18V22H14Z" />
        </>
      );
    case "aquarium":
      return (
        <>
          <path fill={line} d="M1 8H31V12H30V28H31V32H1V28H2V12H1Z" />
          <path fill="#225aab" d="M3 11H29V29H3Z" />
          <path fill="#31b4d6" d="M3 12H29V15H20V16H12V15H3Z" />
          <path
            fill="#a8f4eb"
            d="M4 13H15V14H4ZM19 13H26V14H19ZM6 16H7V23H6ZM20 16H21V17H20ZM22 14H23V15H22Z"
          />
          <path
            fill="#48c693"
            d="M23 27V22H21V20H24V23H25V17H27V27ZM7 27V23H9V24H10V26Z"
          />
          <path fill="#faab78" d="M3 27H8V26H13V27H21V26H29V28H3Z" />
          <g className="uv-fish">
            <path
              fill="#ff925f"
              d="M9 18H11V19H13V18H15V17H18V18H20V21H18V22H14V21H11V22H9Z"
            />
            <path fill="white" d="M14 18H16V21H14Z" />
            <path fill={line} d="M18 18H19V19H18Z" />
          </g>
          <path fill="#887ebc" d="M2 9H30V11H2ZM2 29H30V31H2Z" />
        </>
      );
    case "lamp":
      return (
        <>
          <path
            fill={line}
            d="M3 19V13H5V10H7V7H10V5H14V4H19V5H23V7H26V10H28V13H30V19H28V21H21V25H22V29H25V32H7V29H10V25H11V21H5V19Z"
          />
          <path
            fill="#f0516f"
            d="M4 18V13H6V10H8V8H11V6H14V5H19V6H22V8H25V10H27V13H29V18H27V19H5V18Z"
          />
          <path fill="#ffad6e" d="M5 16H28V19H5ZM6 19H27V20H6Z" />
          <path
            fill={shine}
            d="M9 10H13V13H9ZM14 6H17V8H14ZM18 10H22V14H18ZM6 14H8V16H6ZM24 13H26V16H24ZM12 21H20V25H21V29H11V25H12Z"
          />
          <path fill="#de916c" d="M12 21H20V23H12ZM9 29H23V31H9Z" />
          <path fill={line} d="M13 24H14V26H13ZM18 24H19V26H18Z" />
        </>
      );
    case "books":
      return (
        <>
          <path
            fill={line}
            d="M2 13H8V7H15V11H20V15H22V10H26V13H27V18H29V24H31V32H1V13Z"
          />
          <path fill="#fe8486" d="M2 14H7V31H2Z" />
          <path fill="#5ccdc1" d="M9 8H14V31H9Z" />
          <path fill="#8a83eb" d="M15 12H19V31H15Z" />
          <path
            fill="#ffbb53"
            d="M23 11H25V14H26V19H28V25H30V30H26V27H25V23H23V18H22V15H23Z"
          />
          <path
            fill={shine}
            d="M2 16H7V18H2ZM9 11H14V12H9ZM9 27H14V29H9ZM16 14H18V21H16ZM22 16H26V18H22ZM26 25H30V26H26Z"
          />
        </>
      );
    case "cake":
      return (
        <>
          <path
            fill={line}
            d="M2 29H5V17H7V15H12V12H20V15H25V17H27V29H30V32H2Z"
          />
          <path fill="#f2a46b" d="M6 17H26V29H6Z" />
          <path fill="#e54568" d="M6 23H26V25H6ZM14 12H18V15H14Z" />
          <path
            fill={shine}
            d="M7 16H25V18H26V21H23V19H21V22H18V20H13V19H11V21H8V20H6V17H7ZM6 25H26V26H6ZM13 12H19V16H13Z"
          />
          <path fill="#f8708f" d="M14 8H18V9H20V12H18V14H14V12H12V9H14Z" />
          <path fill="#6af5a3" d="M11 7H15V6H17V8H20V9H14V8H11Z" />
          <path fill="#e4d8ff" d="M3 29H29V31H3Z" />
        </>
      );
    case "tulips":
      return (
        <>
          <path fill={line} d="M8 17H24V21H26V29H23V32H10V30H7V21H8Z" />
          <path fill="#66b6d8" d="M9 18H23V22H25V28H22V31H11V29H8V22H9Z" />
          <path fill="#a9fafa" d="M10 18H21V20H10ZM10 23H12V28H10Z" />
          {[0, 1, 2].map((i) => (
            <g
              key={i}
              transform={
                "translate(" + (2 + 9 * i) + " " + (i === 1 ? 1 : 5) + ")"
              }
            >
              <path
                fill="#3ca075"
                d={
                  i === 1
                    ? "M4 7H6V17H4ZM1 11H4V14H1Z"
                    : "M4 6H6V13H4ZM6 10H9V8H10V11H6Z"
                }
              />
              <path fill={line} d="M0 1H3V2H6V1H9V7H7V9H2V7H0Z" />
              <path
                fill={[rose, "#ffcf5b", "#c39aff"][i]}
                d="M1 2H3V4H6V2H8V7H6V8H3V7H1Z"
              />
              <path fill={shine} d="M2 4H3V6H2Z" />
            </g>
          ))}
        </>
      );
    case "console":
      return (
        <>
          <path fill={line} d="M5 2H27V9H26V18H29V23H27V32H5V23H3V18H6V9H5Z" />
          <path
            fill="#aa64d6"
            d="M6 3H26V8H6ZM7 9H25V18H7ZM4 19H28V22H4ZM6 23H26V31H6Z"
          />
          <path fill={line} d="M9 9H23V17H9ZM10 24H22V30H10ZM8 16H10V19H8Z" />
          <path
            fill={mint}
            d="M11 4H21V6H11ZM11 13H13V11H15V13H17V15H11ZM18 11H20V13H18Z"
          />
          <path
            fill="#ff7494"
            d="M7 15H11V17H7ZM19 19H22V21H19ZM22 19H25V21H22ZM13 26H19V27H13Z"
          />
        </>
      );
    case "cat":
      return (
        <>
          <path
            fill={line}
            d="M7 31V24H5V19H3V10H9V17H11V6H13V8H16V10H21V8H24V6H26V20H24V23H26V30H29V32H5Z"
          />
          <path
            fill={shine}
            d="M4 11H8V20H12V9H15V11H22V9H25V19H23V21H10V19H6V16H4ZM10 22H23V24H25V31H8V25H10Z"
          />
          <path
            fill="#ff765e"
            d="M12 8H14V11H12ZM23 8H25V11H23ZM10 21H23V24H10Z"
          />
          <path
            fill={line}
            d="M13 14H15V16H13ZM21 14H23V16H21ZM17 17H19V19H17Z"
          />
          <path fill="#ffb72b" d="M13 26H15V24H20V26H22V30H13Z" />
        </>
      );
    case "lava":
      return (
        <>
          <path
            fill={line}
            d="M12 2H20V6H21V11H22V16H24V24H21V27H24V32H8V27H11V24H8V16H10V11H11V6H12Z"
          />
          <path fill="#7e65ea" d="M12 7H20V11H21V17H23V23H9V17H11V11H12Z" />
          <path
            fill="#ff79c1"
            d="M13 8H16V11H13ZM15 14H17V12H19V17H15ZM10 19H13V18H16V21H19V20H22V23H10Z"
          />
          <path
            fill="#c3b5e6"
            d="M13 3H19V6H13ZM12 24H20V27H12ZM9 28H23V31H9Z"
          />
          <path fill="#ffe5ff" d="M12 12H13V17H12ZM10 28H16V29H10Z" />
        </>
      );
    case "vinyl":
      return (
        <>
          <path
            fill={line}
            d="M10 4H22V6H25V9H28V12H29V21H27V24H30V32H2V24H5V21H3V12H4V9H7V6H10Z"
          />
          <path
            fill="#545185"
            d="M10 6H19V7H10V9H8V13H6V17H5V12H6V9H8V7H10ZM23 16H26V20H24V22H21V20H23Z"
          />
          <path fill={rose} d="M13 10H19V12H21V18H19V20H13V18H11V12H13Z" />
          <path fill={shine} d="M15 14H17V16H15ZM7 9H10V11H7Z" />
          <path fill="#b69aff" d="M3 24H29V31H3Z" />
          <path fill={line} d="M5 26H20V29H5ZM23 26H26V29H23Z" />
        </>
      );
    case "none":
      return null;
  }
}
export function Furniture({ id }: { id: Decoration }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className="uv-object"
      aria-hidden
      shapeRendering="crispEdges"
    >
      <Art id={id} />
    </svg>
  );
}
