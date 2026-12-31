import type { CSSProperties, ReactNode } from "react";
import { PetGear } from "./PetGear";
import type { Look, Pet, Species } from "./pet";
import { luminance } from "./theme";
import "./sprite.css";

const ink = "var(--pet-ink, #231a34)",
  cream = "#fff1da",
  blush = "#fa8798",
  pink = "#ffb0af",
  night = "#413855",
  gold = "#ffba4e";
const fur = "var(--fur)",
  shade = "var(--shade)",
  mark = "var(--mark)",
  light = "var(--light)",
  rim = "var(--rim)";

function Pair({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform="translate(40 0) scale(-1 1)">{children}</g>
    </>
  );
}

function Tail({ kind }: { kind: Species }) {
  switch (kind) {
    case "cat":
      return (
        <>
          <path
            fill={ink}
            d="M28 30H33V28H35V23H36V22H39V23H40V30H39V32H37V34H34V35H28Z"
          />
          <path
            fill={fur}
            d="M29 31H34V29H36V24H37V23H39V30H38V32H36V33H33V34H29Z"
          />
          <path fill={mark} d="M36 26H39V28H36ZM34 30H36V33H34Z" />
        </>
      );
    case "shiba":
      return (
        <>
          <path fill={ink} d="M27 27H30V24H33V23H38V25H40V32H38V34H35V35H27Z" />
          <path fill={fur} d="M29 28H31V25H34V24H37V26H39V31H37V33H34V34H29Z" />
          <path
            fill={cream}
            d="M33 26H36V27H37V30H35V32H31V31H33V30H35V28H33Z"
          />
        </>
      );
    case "fox":
      return (
        <>
          <path
            fill={ink}
            d="M25 35V29H29V25H32V22H34V20H36V18H39V22H40V30H39V32H37V34H34V35Z"
          />
          <path
            fill={shade}
            d="M27 34V30H30V26H33V23H36V21H38V23H39V30H38V32H36V33H33V34Z"
          />
          <path fill={fur} d="M30 30V26H33V22H35V21H37V27H36V29H33V30Z" />
          <path
            fill={cream}
            d="M33 23H35V21H37V19H38V23H39V27H38V25H36V26H35V24H33Z"
          />
        </>
      );
    case "rabbit":
    case "hamster":
    case "koala":
      return (
        <>
          <path fill={ink} d="M28 30H30V28H32V27H35V28H37V31H38V33H36V35H28Z" />
          <path fill={cream} d="M30 30H32V28H35V29H36V32H37V33H35V34H30Z" />
          <path fill={shade} d="M30 33H34V32H36V33H35V34H30Z" />
        </>
      );
    case "axolotl":
    case "dragon":
      return (
        <>
          <path
            fill={ink}
            d="M27 35V30H32V27H34V25H36V22H39V25H40V29H39V32H37V34H34V35Z"
          />
          <path
            fill={shade}
            d="M29 34V31H33V28H35V26H37V23H38V26H39V29H38V32H36V33H33V34Z"
          />
          <path fill={light} d="M32 31H34V29H36V27H37V30H35V32H32Z" />
          {kind === "dragon" && (
            <path fill={gold} d="M32 29V26H35V29ZM36 24V21H38V24Z" />
          )}
        </>
      );
    default:
      return null;
  }
}

function Body({ kind }: { kind: Species }) {
  const paws = kind === "panda" || kind === "fox" ? night : shade;
  const bird = kind === "duck" || kind === "penguin";
  return (
    <>
      <g className="sprite-tail">
        <Tail kind={kind} />
      </g>
      {kind === "dragon" && (
        <g className="sprite-wings">
          <Pair>
            <path
              fill={ink}
              d="M13 33H10V31H7V30H4V32H2V25H1V21H5V22H9V24H12Z"
            />
            <path
              fill={mark}
              d="M11 31H9V29H6V28H4V30H3V24H2V22H5V23H8V25H11Z"
            />
            <path fill={light} d="M3 23H5V24H7V25H5V27H4V25H3Z" />
          </Pair>
        </g>
      )}
      <path
        fill={ink}
        d="M10 36V34H9V29H11V25H13V22H27V25H29V29H31V34H30V36Z"
      />
      <path fill={shade} d="M11 35V33H10V30H12V26H28V30H30V33H29V35Z" />
      <path fill={fur} d="M13 27H26V33H24V34H13Z" />
      <path
        fill={kind === "frog" ? "#f7ffc3" : cream}
        d="M15 30H17V28H23V30H25V35H15Z"
      />
      {bird ? (
        <Pair>
          <g className="sprite-flipper">
            <path fill={ink} d="M13 24H9V26H7V28H5V32H7V33H10V32H12V30H13Z" />
            <path
              fill={shade}
              d="M12 25H10V27H8V29H6V31H7V32H10V31H11V29H12Z"
            />
            <path fill={light} d="M7 29H8V28H10V29H9V30H7Z" />
          </g>
          <path fill={ink} d="M10 33H12V32H17V33H19V36H10Z" />
          <path fill={gold} d="M11 34H13V33H16V34H18V35H11Z" />
        </Pair>
      ) : kind === "frog" ? (
        <Pair>
          <path fill={ink} d="M8 36V35H6V31H7V29H12V31H14V33H17V34H18V36Z" />
          <path fill={fur} d="M7 34V32H8V30H11V31H12V34H16V35H9V34Z" />
          <path fill={light} d="M9 34H10V35H9ZM12 34H13V35H12Z" />
        </Pair>
      ) : (
        <Pair>
          <path fill={ink} d="M10 35H9V33H10V32H15V33H17V36H10Z" />
          <path
            fill={kind === "panda" || kind === "fox" ? night : light}
            d="M10 34H11V33H15V34H16V35H10Z"
          />
          <path fill={ink} d="M13 29H15V30H17V33H13V32H12V31H13Z" />
          <path fill={paws} d="M12 28H14V30H16V32H13V31H12Z" />
          <path fill={kind === "hamster" ? pink : rim} d="M13 31H15V32H13Z" />
        </Pair>
      )}
      {kind === "hamster" && (
        <>
          <path fill={ink} d="M17 29H18V28H22V29H23V32H21V33H19V32H17Z" />
          <path fill={gold} d="M18 29H22V31H21V32H19V31H18Z" />
          <path fill={cream} d="M19 29H20V31H19Z" />
        </>
      )}
    </>
  );
}

function Ear({ kind }: { kind: Species }) {
  switch (kind) {
    case "cat":
      return (
        <>
          <path fill={ink} d="M7 17V7H11V8H13V10H15V12H17V16Z" />
          <path fill={fur} d="M8 16V8H11V9H12V11H14V12H16V15Z" />
          <path fill={blush} d="M9 14V10H10V11H11V12H12V14Z" />
        </>
      );
    case "shiba":
      return (
        <>
          <path fill={ink} d="M7 16V10H8V7H10V6H13V8H15V10H17V15Z" />
          <path fill={shade} d="M8 15V11H9V8H11V7H12V9H14V11H16V15Z" />
          <path fill="#914e48" d="M10 14V10H11V9H12V11H13V13Z" />
        </>
      );
    case "rabbit":
      return (
        <>
          <path fill={ink} d="M11 16V12H9V8H8V4H9V2H14V3H16V5H17V9H18V14Z" />
          <path fill={fur} d="M12 15V11H10V7H9V4H10V3H14V4H15V6H16V10H17V13Z" />
          <path fill={pink} d="M12 12V8H11V5H13V6H14V9H15V13Z" />
          <path fill={blush} d="M11 6H12V8H11ZM12 8H13V11H12Z" />
        </>
      );
    case "fox":
      return (
        <>
          <path fill={ink} d="M5 18V14H4V5H7V6H9V7H11V8H13V10H15V12H17V16Z" />
          <path fill={night} d="M6 16V13H5V6H7V7H9V8H11V10H13V11H14V15Z" />
          <path fill={fur} d="M6 16V10H10V9H11V11H13V12H15V15Z" />
          <path fill={cream} d="M7 12H9V13H11V15H9V16H7Z" />
        </>
      );
    case "panda":
    case "hamster":
      return (
        <>
          <path
            fill={ink}
            d="M5 15H4V10H5V8H7V7H13V8H15V10H16V15H14V17H7V16H5Z"
          />
          <path
            fill={kind === "panda" ? night : fur}
            d="M5 14V10H6V9H8V8H12V9H14V11H15V15H13V16H7V15H6V14Z"
          />
          <path
            fill={kind === "panda" ? "#655773" : pink}
            d="M7 14V11H8V10H12V11H13V14Z"
          />
        </>
      );
    case "koala":
      return (
        <>
          <path
            fill={ink}
            d="M1 19H0V14H1V11H3V9H5V8H10V9H12V11H14V20H11V22H5V21H3V20H1Z"
          />
          <path
            fill={shade}
            d="M2 18H1V14H2V11H4V10H6V9H10V10H11V12H13V20H10V21H5V20H3V18Z"
          />
          <path fill={fur} d="M2 15V12H4V10H6V9H9V10H11V13H8V15Z" />
          <path fill={cream} d="M4 18V16H3V14H5V12H9V13H11V18H9V20H6V18Z" />
          <path fill={pink} d="M5 17V15H6V14H9V18H7V19H6V17Z" />
        </>
      );
    case "axolotl":
      return (
        <>
          <path
            fill={ink}
            d="M9 25H6V26H2V23H4V21H1V20H0V16H3V17H6V15H4V13H2V9H6V11H8V13H11Z"
          />
          <path
            fill="#f36090"
            d="M9 24H6V25H3V24H5V22H7V20H3V19H1V17H3V18H8V15H7V14H5V12H3V10H5V12H7V13H9Z"
          />
          <path fill="#ffa7bd" d="M3 10H5V11H3ZM1 17H3V18H1ZM3 24H5V25H3Z" />
        </>
      );
    case "dragon":
      return (
        <>
          <path fill={ink} d="M6 18V16H4V14H2V10H6V11H9V12H13V17Z" />
          <path fill={shade} d="M7 17V15H5V13H3V11H5V12H8V13H11V16Z" />
          <path fill={ink} d="M9 14V10H7V5H10V7H12V9H14V11H16V14Z" />
          <path fill={gold} d="M10 13V9H8V6H9V8H11V10H13V12H15V13Z" />
        </>
      );
    case "frog":
    case "penguin":
    case "duck":
      return null;
  }
}

function Head({ kind }: { kind: Species }) {
  const bird = kind === "penguin" || kind === "duck";
  const chubby = kind === "hamster" || kind === "panda";
  return (
    <>
      <g className="sprite-ears">
        <Pair>
          <Ear kind={kind} />
        </Pair>
      </g>
      {kind === "frog" ? (
        <>
          <path
            fill={ink}
            d="M5 25V19H7V13H9V11H11V10H16V11H18V13H22V11H24V10H29V11H31V13H33V19H35V25H33V27H30V28H10V27H7V25Z"
          />
          <path
            fill={shade}
            d="M6 24V19H8V14H9V12H12V11H16V12H17V14H23V12H24V11H28V12H30V14H32V19H34V24H32V26H29V27H11V26H8V24Z"
          />
          <path
            fill={fur}
            d="M6 23V20H8V14H9V12H12V11H16V12H17V14H23V12H24V11H28V12H30V14H32V20H33V23H29V25H10V24H8V23Z"
          />
          <path fill="#f1ffcc" d="M10 25H13V24H27V25H30V26H28V27H12V26H10Z" />
          <Pair>
            <path fill={light} d="M10 13H12V12H15V13H12V14H10Z" />
          </Pair>
        </>
      ) : (
        <>
          {chubby && (
            <Pair>
              <path fill={ink} d="M5 19H11V27H7V26H5V24H4V21H5Z" />
              <path fill={fur} d="M6 20H11V26H7V25H6V24H5V22H6Z" />
            </Pair>
          )}
          <path
            fill={ink}
            d={
              bird
                ? "M7 25V17H8V14H10V12H12V10H15V9H25V10H28V12H30V14H32V17H33V25H31V27H27V28H13V27H9V25Z"
                : "M6 24V17H7V14H9V12H12V11H15V10H25V11H28V12H31V14H33V17H34V24H33V26H31V27H27V28H13V27H9V26H7V24Z"
            }
          />
          <path
            fill={shade}
            d={
              bird
                ? "M8 24V17H9V14H11V12H13V11H16V10H24V11H27V12H29V14H31V17H32V24H30V26H27V27H13V26H10V24Z"
                : "M7 24V17H8V14H10V13H12V12H16V11H24V12H28V13H30V14H32V17H33V24H32V25H30V26H26V27H14V26H10V25H8V24Z"
            }
          />
          <path
            fill={fur}
            d={
              bird
                ? "M8 23V17H9V14H11V12H13V11H16V10H24V11H27V12H29V14H30V17H31V23H29V25H11V23Z"
                : "M7 23V17H8V14H10V13H12V12H16V11H24V12H28V13H30V15H31V18H32V23H30V25H11V24H8V23Z"
            }
          />
          {chubby && (
            <Pair>
              <path fill={fur} d="M6 20H11V26H7V25H6V24H5V22H6Z" />
            </Pair>
          )}
          <path fill={light} d="M10 14H12V13H15V14H12V15H10Z" />
          <Markings kind={kind} />
        </>
      )}
    </>
  );
}

function Markings({ kind }: { kind: Species }) {
  switch (kind) {
    case "cat":
      return (
        <>
          <path
            fill={mark}
            d="M15 12H17V15H15ZM19 11H21V15H19ZM23 12H25V15H23ZM7 17H10V18H7ZM7 20H9V21H7ZM30 17H33V18H30ZM31 20H33V21H31Z"
          />
          <path
            fill={cream}
            d="M10 24H15V22H18V21H22V22H25V24H30V25H27V26H25V27H15V26H13V25H10Z"
          />
        </>
      );
    case "shiba":
      return (
        <>
          <path
            fill={cream}
            d="M8 21H12V22H16V21H18V20H22V21H24V22H28V21H32V24H30V25H27V26H25V27H15V26H13V25H10V24H8Z"
          />
          <Pair>
            <path fill={cream} d="M12 16V15H16V17H12Z" />
          </Pair>
        </>
      );
    case "rabbit":
      return (
        <path
          fill={light}
          d="M16 13H24V15H22V19H23V21H25V25H23V26H17V25H15V21H17V19H18V15H16Z"
        />
      );
    case "fox":
      return (
        <>
          <Pair>
            <path fill={ink} d="M10 19H6V18H3V21H4V23H6V25H8V26H10Z" />
            <path
              fill={cream}
              d="M4 19H6V20H9V21H14V22H18V23H21V27H15V26H12V25H9V24H7V23H6V22H5V21H4Z"
            />
            <path fill={mark} d="M11 15H14V16H16V17H13V16H11Z" />
          </Pair>
        </>
      );
    case "panda":
      return (
        <Pair>
          <path
            fill={night}
            d="M9 21V18H10V16H12V15H16V16H18V21H16V23H11V22H10V21Z"
          />
          <path fill="#5d5370" d="M10 19V18H11V17H13V16H16V17H14V18H12V19Z" />
        </Pair>
      );
    case "penguin":
      return (
        <path
          fill={cream}
          d="M9 24V19H10V17H12V16H16V17H18V18H22V17H24V16H28V17H30V19H31V24H29V25H27V26H25V27H15V26H13V25H11V24Z"
        />
      );
    case "hamster":
      return (
        <path
          fill={cream}
          d="M6 23H10V22H15V21H18V19H19V14H21V19H22V21H25V22H30V23H34V25H32V26H26V27H14V26H8V25H6Z"
        />
      );
    case "koala":
      return (
        <Pair>
          <path fill={mark} d="M11 16H15V17H11Z" />
          <path fill={light} d="M15 24H17V22H20V27H16V26H15Z" />
        </Pair>
      );
    case "duck":
      return (
        <>
          <path fill={ink} d="M16 10V8H14V6H19V7H21V5H24V8H23V10Z" />
          <path fill={fur} d="M17 11V8H16V7H18V8H21V7H23V8H22V11Z" />
        </>
      );
    case "dragon":
      return (
        <>
          <path
            fill={mark}
            d="M18 12H22V14H21V15H19V14H18ZM10 17H12V18H10ZM28 17H30V18H28Z"
          />
          <path
            fill={light}
            d="M12 23H15V21H25V23H28V25H26V26H24V27H16V26H14V25H12Z"
          />
        </>
      );
    default:
      return null;
  }
}

function Face({
  kind,
  awake,
  dark,
}: {
  kind: Species;
  awake: boolean;
  dark: boolean;
}) {
  const frog = kind === "frog",
    panda = kind === "panda";
  const darkEyes = dark && !frog && kind !== "penguin";
  return (
    <g className="sprite-face">
      <g transform={frog ? "translate(0 -2)" : undefined}>
        {frog && (
          <Pair>
            <path fill="#fcffe1" d="M10 22V18H11V17H16V18H17V22H16V23H11V22Z" />
          </Pair>
        )}
        {awake ? (
          <g className="sprite-eyes">
            <Pair>
              {darkEyes && (
                <path fill="#ffe5ba" d="M11 18H12V17H17V23H13V22H11Z" />
              )}
              <path fill={ink} d="M12 19H13V18H16V22H13V21H12Z" />
            </Pair>
            <path fill="#ffffff" d="M13 18H15V19H13ZM25 18H27V19H25Z" />
            <path fill="#83618b" d="M14 21H15V22H14ZM26 21H27V22H26Z" />
          </g>
        ) : (
          <Pair>
            <path
              fill={panda || darkEyes ? "#f9d7e8" : ink}
              d="M11 19H12V20H16V19H17V21H16V22H12V21H11Z"
            />
          </Pair>
        )}
      </g>
      <Pair>
        <path
          fill={blush}
          d={
            frog
              ? "M8 21H12V22H8Z"
              : panda
                ? "M8 23H12V24H8Z"
                : "M9 22H12V23H9Z"
          }
        />
      </Pair>
      {kind === "penguin" ? (
        <>
          <path fill="#bd6336" d="M17 22H23V24H21V25H19V24H17Z" />
          <path fill={gold} d="M17 22H18V21H22V22H23V23H17Z" />
        </>
      ) : kind === "duck" ? (
        <>
          <path fill="#bd6336" d="M15 23H17V22H23V23H25V25H23V26H17V25H15Z" />
          <path
            fill="#ff9639"
            d="M15 23H17V22H23V23H25V24H15ZM18 25H22V26H18Z"
          />
        </>
      ) : kind === "frog" ? (
        <path
          fill={dark ? cream : ink}
          d="M14 22H16V23H24V22H26V23H25V24H15V23H14Z"
        />
      ) : kind === "koala" ? (
        <>
          <path fill={ink} d="M17 23V20H18V18H22V20H23V23H22V24H18V23Z" />
          <path fill="#675574" d="M18 21V20H19V19H21V20H20V21Z" />
          <path fill={ink} d="M19 25H21V26H19Z" />
        </>
      ) : kind === "axolotl" ? (
        <path
          fill={dark ? cream : ink}
          d="M16 22H17V23H23V22H24V24H22V25H18V24H16Z"
        />
      ) : kind === "dragon" ? (
        <>
          <path fill={mark} d="M16 22H18V23H16ZM22 22H24V23H22Z" />
          <path fill={ink} d="M14 24H26V25H14Z" />
          <path fill="#fff" d="M15 25H17V26H15ZM23 25H25V26H23Z" />
        </>
      ) : (
        <>
          <path
            fill={
              kind === "rabbit" || kind === "cat" || kind === "hamster"
                ? "#e56379"
                : ink
            }
            d="M18 22H22V23H21V24H19V23H18Z"
          />
          <path fill={ink} d="M19 23H21V24H23V25H21V24H19V25H17V24H19Z" />
          {kind === "shiba" && awake && (
            <path fill={blush} d="M19 24H21V26H19Z" />
          )}
          {kind === "rabbit" && <path fill="#fff" d="M19 24H21V26H19Z" />}
        </>
      )}
    </g>
  );
}

type SpriteProps = {
  kind: Species;
  look: Look;
  awake?: boolean;
  playing?: boolean;
  motion?: Pet["motion"];
  effects?: boolean;
};
export function PetSprite({
  kind,
  look,
  awake = true,
  playing = false,
  motion = "still",
  effects = false,
}: SpriteProps) {
  const dark = luminance(look.color) < 0.115;
  return (
    <svg
      viewBox="0 0 40 40"
      shapeRendering="crispEdges"
      aria-hidden
      className={
        "pet-sprite " +
        (awake ? "awake" : "asleep") +
        (playing ? " grooving" : "")
      }
      data-species={kind}
      data-dark={dark || undefined}
      data-motion={motion}
      style={{ "--fur": look.color } as CSSProperties}
    >
      <path
        fill="#120e29"
        opacity=".38"
        d="M8 36H11V35H29V36H32V37H28V38H12V37H8Z"
      />
      <g className="sprite-body">
        <Body kind={kind} />
        <g className="sprite-head">
          <Head kind={kind} />
          <Face kind={kind} awake={awake} dark={dark} />
          {look.eyes !== "none" && (
            <g transform={kind === "frog" ? "translate(0 -2)" : undefined}>
              <PetGear id={look.eyes} />
            </g>
          )}
          <PetGear id={look.head} />
          <PetGear id={look.neck} />
        </g>
      </g>
      {effects && (!awake || playing) && (
        <g className="sprite-sign">
          {awake ? (
            <path fill="var(--accent)" d="M35 4H40V6H37V11H33V8H35Z" />
          ) : (
            <path
              fill="var(--accent)"
              d="M33 4H39V6H37V8H35V9H39V11H33V8H35V6H33Z"
            />
          )}
        </g>
      )}
    </svg>
  );
}
