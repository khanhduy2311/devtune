import { memo, useId, type ReactNode } from "react";
import type { Room } from "./universe";

const palette = {
  loft: [
    "#181644",
    "#6b53bc",
    "#efa4d3",
    "#231e48",
    "#514069",
    "#977194",
    "#302242",
    "#6b4a76",
    "#e2a2ba",
  ],
  sea: [
    "#2196ce",
    "#92e3f4",
    "#fff0ae",
    "#377b8a",
    "#92cad1",
    "#ffdfa1",
    "#443859",
    "#ba7367",
    "#f2b17c",
  ],
  garden: [
    "#7771da",
    "#ffadca",
    "#ffe0ae",
    "#613864",
    "#a26d98",
    "#cf899d",
    "#391d4d",
    "#874563",
    "#ed9595",
  ],
  arcade: [
    "#110d33",
    "#6021a1",
    "#fa508d",
    "#190e37",
    "#4a1f7b",
    "#cf74f3",
    "#251941",
    "#542585",
    "#52c2e5",
  ],
};
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
function Mirror({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform="translate(320 0) scale(-1 1)">{children}</g>
    </>
  );
}
function Sky({ room, gradient }: { room: Room; gradient: string }) {
  const day = room === "sea",
    city = room === "loft";
  const x = city ? 196 : room === "garden" ? 95 : room === "arcade" ? 160 : 210;
  const y = city ? 32 : room === "garden" ? 39 : room === "arcade" ? 38 : 34;
  const sun = day
    ? "#fffbc4"
    : city
      ? "#ffefcc"
      : room === "garden"
        ? "#fff0d6"
        : "#ff926b";
  return (
    <>
      <path fill={"url(#" + gradient + ")"} d="M0 0H320V112H0Z" />
      {!day &&
        seq(78).map((i) => (
          <rect
            key={i}
            x={(i * 43 + 5) % 320}
            y={2 + ((i * i * 3 + i * 7) % 51)}
            width={i % 7 ? 1 : 2}
            height="1"
            fill={i % 3 ? "#ffeefa" : "#8edaff"}
            opacity={0.3 + (i % 7) * 0.1}
            className={i % 4 === 0 ? "uv-twinkle" : undefined}
          />
        ))}
      <g transform={"translate(" + x + " " + y + ")"}>
        <circle r="28" fill={sun} opacity=".09" />
        <circle r="21" fill={sun} opacity=".15" />
        <circle r="16" fill={sun} opacity=".28" />
        {city ? (
          <path
            fill={sun}
            d="M-4 -11H1V-10H-2V-8H-4V-5H-6V1H-4V4H-2V6H5V4H8V2H10V5H9V7H6V9H3V11H-5V9H-8V6H-10V3H-11V-5H-9V-8H-7V-10H-4Z"
          />
        ) : (
          <path
            fill={sun}
            d="M-6 -14H6V-12H9V-10H11V-7H14V-3H15V5H13V8H11V11H8V13H4V14H-5V13H-8V11H-11V8H-13V5H-15V-4H-14V-7H-12V-9H-10V-11H-8V-13H-6Z"
          />
        )}
        {room === "arcade" && (
          <path
            fill="#b73891"
            d="M-15 0H15V1H-15ZM-15 4H15V6H-15ZM-15 8H15V10H-15ZM-9 12H9V14H-9Z"
          />
        )}
      </g>
      <g
        opacity={day ? 0.86 : 0.41}
        fill={day ? "#fffdf1" : "#ffbae8"}
        className="uv-cloud"
      >
        <path d="M23 30H43V27H49V23H57V20H68V22H74V25H78V29H94V31H80V32H23ZM104 43H130V40H138V38H151V41H162V43H171V45H110ZM218 22H239V19H247V18H258V20H265V22H288V24H252V25H225Z" />
        <path
          opacity=".6"
          d="M56 35H114V36H56ZM173 40H211V42H173ZM219 44H239V45H219ZM182 22H203V23H182ZM110 24H130V26H110Z"
        />
      </g>
    </>
  );
}
function Skyline({ arcade }: { arcade: boolean }) {
  return (
    <>
      {seq(3).map((row) => (
        <g
          key={row}
          fill={
            (arcade
              ? ["#72278e", "#382175", "#211441"]
              : ["#9768ab", "#584594", "#252854"])[row]
          }
        >
          {seq(34).map((i) => {
            const pos = 43 + row * 14 + ((i * 13 + i * i * 3 + row * 7) % 22);
            return (
              <g
                key={i}
                transform={"translate(" + (i * 10 - row * 4) + " " + pos + ")"}
              >
                <path d="M0 0H10V57H0ZM2 -2H8V0H2Z" />
                {i % 3 === 1 && (
                  <>
                    <path d="M2 0V-8H3V0Z" />
                    <path
                      fill="#ff749b"
                      className="uv-twinkle"
                      d="M2 -10H3V-8H2Z"
                    />
                  </>
                )}
                <path
                  fill={i % 2 ? "#ffbaae" : "#8bd7f8"}
                  opacity={0.42 + row * 0.13}
                  d={
                    i % 3
                      ? "M2 3H4V5H2ZM5 3H7V5H5ZM5 8H7V10H5ZM2 13H4V15H2ZM5 18H7V20H5ZM3 22H5V23H3Z"
                      : "M1 1H8V2H1ZM1 4H8V5H1ZM1 12H8V13H1ZM1 15H8V16H1Z"
                  }
                />
              </g>
            );
          })}
        </g>
      ))}
      {arcade && (
        <>
          <path fill="#2b1050" d="M0 89H320V142H0Z" />
          <g stroke="#a349e6" strokeWidth=".75">
            {seq(21).map((i) => (
              <path
                key={i}
                d={"M" + (50 + i * 11) + " 89L" + (i * 33 - 170) + " 142"}
              />
            ))}
            <path
              stroke="#593cba"
              strokeWidth="1"
              d="M0 91H320M0 94H320M0 99H320M0 107H320M0 118H320M0 133H320"
            />
          </g>
        </>
      )}
    </>
  );
}
function Loft() {
  return (
    <>
      <Skyline arcade={false} />
      <Mirror>
        <path fill="#201939" d="M0 0H82V100H0Z" />
        <path fill="#483161" d="M4 4H76V88H4Z" />
        <path
          fill="#785084"
          d="M0 4H76V8H0ZM77 7H79V91H77ZM82 9H84V89H82ZM107 7H109V88H107Z"
        />
        {seq(10).map((i) => (
          <g key={i} transform={"translate(0 " + (9 + i * 8) + ")"}>
            <path fill="#35264e" d="M0 0H76V1H0Z" />
            <path fill="#5e3b73" d="M0 1H76V2H0Z" />
            <path
              stroke="#392657"
              strokeWidth="1"
              d={i % 2 ? "M11 0V8M35 0V8M61 0V8" : "M23 0V8M47 0V8M70 0V8"}
            />
          </g>
        ))}
        <path fill="#1e1c40" d="M105 6H108V92H105ZM80 48H160V51H80Z" />
        <path
          fill="#a377af"
          opacity=".5"
          d="M82 51H160V52H82ZM84 14H103V15H84Z"
        />
        <path
          fill="#e8ceff"
          opacity=".12"
          d="M107 9H122L82 50V34ZM130 10H133L82 61V58ZM139 10H151L88 74V62Z"
        />
        <path fill="#211933" d="M0 89H82V99H0ZM83 88H160V93H83Z" />
        <path fill="#785389" d="M0 90H160V93H0ZM0 95H78V96H0Z" />
        <path fill="#221b38" d="M0 0H12V97H0ZM68 2H76V88H68ZM0 0H160V9H0Z" />
        <path fill="#6d4678" d="M0 3H160V6H0ZM6 7H9V92H6Z" />
        <path fill="#ffb887" d="M80 9H160V10H80Z" />
      </Mirror>
      <path fill="#191632" d="M158 6H162V89H158Z" />
      <Mirror>
        <path fill="#231c43" d="M16 21H40V43H16Z" />
        <path fill="#a98ac3" d="M17 22H39V42H17Z" />
        <path fill="#403f71" d="M19 24H37V40H19Z" />
        <path
          fill="#e99d9b"
          d="M20 38V35H23V32H26V29H28V32H31V34H34V36H36V38Z"
        />
        <path fill="#ffe39c" d="M31 26H35V30H31Z" />
        <g fill="#469a83">
          <path d="M55 8H58V17H63V24H58V29H53V35H48V31H52V26H56V20H51V16H55Z" />
          <path
            fill="#81c593"
            d="M56 12H60V15H56ZM52 16H57V19H52ZM57 21H61V24H57ZM53 27H58V29H53Z"
          />
        </g>
      </Mirror>
      <path
        stroke="#2e2049"
        strokeWidth="1.5"
        fill="none"
        d="M9 6Q49 29 86 8Q123 28 160 10Q207 29 241 8Q279 27 312 6"
      />
      {seq(16).map((i) => {
        const x = 19 + i * 19,
          y = 12 + (i % 4 === 1 || i % 4 === 2 ? 5 : 1);
        return (
          <g key={i} transform={"translate(" + x + " " + y + ")"}>
            <circle r="5" cy="3" fill="#ffc294" opacity=".13" />
            <path fill="#382143" d="M-1 0H1V3H-1Z" />
            <path
              className={i % 4 ? "" : "uv-twinkle"}
              fill={["#ffda87", "#ffeac6", "#ffabb4", "#ffc873"][i % 4]}
              d="M-1 2H2V5H1V6H0V5H-1Z"
            />
          </g>
        );
      })}
    </>
  );
}

function Garden() {
  return (
    <>
      <path
        fill="#a36bb1"
        d="M0 72L48 40L96 76L161 15L210 70L250 41L320 78V98H0Z"
      />
      <path
        fill="#f7d4ea"
        d="M133 42L161 15L187 44L171 35L174 42L157 31L151 38L150 32Z"
      />
      <path
        fill="#75619d"
        d="M0 71L42 52L89 75L122 55L144 78L182 56L221 71L255 48L320 66V94H0Z"
      />
      <path fill="#494375" d="M0 78H320V103H0Z" />
      <path
        fill="#a395c1"
        d="M45 81H160V83H45ZM139 87H252V89H139ZM105 92H168V93H105Z"
      />
      <Mirror>
        <path
          fill="#5a294f"
          d="M9 0H36V20H46V25H68V30H44V34H31V57H34V69H28V91H43V98H0V90H9V67H14V41H10V22H4Z"
        />
        <path
          fill="#9a476b"
          d="M14 90H18V71H22V38H26V32H37V29H24V33H18V64H14ZM31 21H46V23H31Z"
        />
        {seq(18).map((i) => (
          <g
            key={i}
            transform={
              "translate(" +
              (((i * 31) % 105) - 14) +
              " " +
              (((i * 7) % 21) + Math.max(0, 21 - ((i * 31) % 105) / 2) - 2) +
              ")"
            }
          >
            <path
              fill="#b64579"
              d="M-12 4H-8V-4H-4V-10H10V-5H17V0H22V9H16V12H2V10H-6V7H-12Z"
            />
            <path
              fill={i % 3 ? "#ff8cab" : "#f3719b"}
              d="M-12 0H-9V-6H-4V-11H10V-7H17V-2H21V5H15V8H7V5H1V7H-6V4H-12Z"
            />
            <path
              fill="#ffd1da"
              d="M-7 -6H-4V-11H8V-7H0V-4H-7ZM6 0H10V3H6ZM-6 1H-3V3H-6ZM14 -4H17V-1H14Z"
            />
          </g>
        ))}
        <path fill="#48214a" d="M78 14H79V32H78ZM74 29H83V48H74Z" />
        <path fill="#d6375b" d="M72 32H85V45H72Z" />
        <path fill="#ff975a" d="M74 32H82V45H74Z" />
        <path fill="#fff1b6" d="M76 33H79V43H76Z" />
        <path fill="#c64e58" d="M0 82H160V87H0ZM0 92H160V94H0Z" />
        {seq(8).map((i) => (
          <rect
            key={i}
            x={3 + 20 * i}
            y="86"
            width="3"
            height="14"
            fill="#683351"
          />
        ))}
        <path fill="#ff9b87" d="M0 82H160V84H0Z" />
      </Mirror>
      {seq(16).map((i) => (
        <path
          key={i}
          className="uv-petal"
          style={{ animationDelay: -0.63 * i + "s" }}
          fill={i % 2 ? "#ffd5de" : "#ff88a3"}
          d={
            "M" +
            (8 + ((i * 59) % 299)) +
            " " +
            (20 + ((i * 13) % 75)) +
            "h3v2h-1v1h-2Z"
          }
        />
      ))}
    </>
  );
}
function Sea() {
  return (
    <>
      <path
        fill="#467fa3"
        d="M0 58L36 38L58 44L82 59L98 54L107 60L121 64H0ZM249 66L280 40L320 28V70Z"
      />
      <path fill="#378cb6" d="M0 57H320V103H0Z" />
      <path fill="#41b8c6" d="M0 74H320V99H0Z" />
      <path
        fill="#ffe8b5"
        d="M195 57H226V59H195ZM200 61H218V63H200ZM195 65H224V67H195ZM204 69H219V71H204ZM206 73H216V75H206Z"
      />
      <g className="uv-tide" fill="#95eeeb">
        {seq(50).map((i) => (
          <rect
            key={i}
            x={(i * 83) % 315}
            y={59 + ((i * i * 5 + i) % 38)}
            width={3 + ((i * 5) % 14)}
            height={i % 3 ? 1 : 2}
          />
        ))}
      </g>
      <g fill="#edfdfd" className="uv-sail">
        <path d="M109 62H93L109 39ZM112 62V46L122 62Z" />
        <path fill="#855876" d="M90 64H125L120 69H95Z" />
        <path fill="#fff" d="M98 65H121V66H98Z" />
      </g>
      <Mirror>
        <path
          fill="#643f67"
          d="M3 0H12V98H3ZM0 0H160V5H0ZM0 82H160V87H0ZM0 95H160V98H0Z"
        />
        <path fill="#e5976c" d="M0 2H160V6H0ZM0 82H160V84H0ZM4 5H8V97H4Z" />
        <path
          fill="#a86062"
          d="M0 92H13V75H17V53H22V32H29V13H32V34H28V58H23V78H20V97H0Z"
        />
        {seq(7).map((i) => (
          <rect
            key={i}
            x={22 - i * 1.5}
            y={34 + i * 9}
            width="6"
            height="3"
            fill="#e19668"
          />
        ))}
        <path
          fill="#116f73"
          d="M26 22V13H19V9H5V4H25V8H31V16H39V9H50V7H67V10H74V14H49V18H43V22H55V25H64V30H70V35H50V31H40V27H35V35H29V40H20V32H22V26H12V30H1V18H17V20Z"
        />
        <path
          fill="#44b387"
          d="M25 21H33V24H39V28H52V31H44V30H31V27H24ZM32 17H40V12H52V9H67V12H55V15H44V19H32ZM2 19H17V22H10V24H2Z"
        />
        <path
          fill="#7ed798"
          d="M41 22H56V24H61V27H50V25H41ZM3 6H16V8H3ZM45 10H50V8H67V10H53V12H45Z"
        />
      </Mirror>
      <path
        fill="none"
        stroke="#466888"
        strokeWidth="1.5"
        d="M106 20L111 23L115 19M118 15L122 18L126 14M232 31L236 34L240 31"
      />
    </>
  );
}
function Arcade() {
  return (
    <>
      <Skyline arcade />
      <Mirror>
        <path
          fill="#190f37"
          d="M0 0H28V16H34V39H29V67H34V78H30V104H0ZM53 0H62V85H53Z"
        />
        <path
          fill="#483395"
          d="M0 3H23V14H30V36H6V65H27V69H31V77H26V102H4V15H0ZM54 0H60V82H54Z"
        />
        <path
          fill="#f168e7"
          d="M2 4H24V7H2ZM5 17H28V20H5ZM6 74H26V76H6ZM15 81H18V99H15ZM56 0H58V69H56Z"
        />
        <path fill="#121436" d="M8 22H26V33H8ZM9 39H28V63H9Z" />
        <path
          fill="#4cebf9"
          d="M10 24H13V27H16V24H20V31H17V29H13V31H10ZM11 41H23V43H11ZM11 45H19V46H11ZM20 55H22V58H20ZM8 68H17V70H8Z"
        />
        {seq(6).map((i) => (
          <g key={i} transform={"translate(" + (70 + i * 12) + " 0)"}>
            <path fill="#351564" d="M0 0H9V5H0Z" />
            <path fill={i % 2 ? "#5ce4fd" : "#fa83dd"} d="M0 1H9V3H0Z" />
          </g>
        ))}
        <path
          fill="#452584"
          d="M61 10H119V12H61ZM62 15H93V18H62ZM0 86H118V91H0Z"
        />
        <path fill="#46ccfb" d="M0 86H122V88H0Z" />
        <g className="uv-twinkle">
          <path
            fill="#ff9aed"
            d="M88 26H92V29H101V26H105V29H102V32H106V35H109V43H105V39H102V42H91V39H88V43H84V35H88V32H91V29H88Z"
          />
          <path fill="#441456" d="M90 34H94V37H90ZM99 34H103V37H99Z" />
        </g>
      </Mirror>
    </>
  );
}
function PixelRoom({ room }: { room: Room }) {
  const grad = useId();
  const [a, b, c, wall, dark, hi, edge, plank, rim] = palette[room];
  return (
    <svg
      className="uv-landscape"
      viewBox="0 0 320 142"
      shapeRendering="crispEdges"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={a} />
          <stop offset=".38" stopColor={b} />
          <stop offset=".68" stopColor={c} />
        </linearGradient>
      </defs>
      <Sky room={room} gradient={grad} />
      {room === "loft" ? (
        <Loft />
      ) : room === "garden" ? (
        <Garden />
      ) : room === "sea" ? (
        <Sea />
      ) : (
        <Arcade />
      )}
      {room !== "arcade" && (
        <>
          <path fill={edge} d="M0 96H320V142H0Z" />
          <path fill={plank} d="M0 98H320V141H0Z" />
          {seq(5).map((i) => (
            <g key={i} transform={"translate(0 " + (98 + 10 * i) + ")"}>
              <path stroke={edge} strokeWidth="1" d="M0 0H320" />
              <path stroke={rim} opacity=".5" d="M0 1H320" />
              {seq(7).map((j) => (
                <rect
                  key={j}
                  x={6 + (i % 2) * 28 + j * 54}
                  y="1"
                  width="1"
                  height="10"
                  fill={edge}
                />
              ))}
              {seq(10).map((j) => (
                <rect
                  key={j}
                  x={(j * 27 + i * 13) % 315}
                  y={2 + ((j * 17 + i) % 7)}
                  width={j % 3 === 0 ? 9 : 3}
                  height="1"
                  fill={rim}
                  opacity=".44"
                />
              ))}
            </g>
          ))}
          <path
            fill={wall}
            d="M34 112H286V114H294V118H301V127H296V130H288V133H32V130H24V127H19V118H26V114H34Z"
          />
          <path
            fill={dark}
            d="M35 113H285V115H293V119H300V126H294V129H287V132H33V129H26V126H20V119H27V115H35Z"
          />
          <path
            stroke={hi}
            strokeWidth="1.4"
            fill="none"
            strokeDasharray="4 2"
            d="M38 115H283L296 121L286 130H34L24 123Z"
          />
        </>
      )}
      {[48, 160, 272].map((x, i) => (
        <g
          key={x}
          transform={"translate(" + (x - 24) + " " + (i === 1 ? 65 : 70) + ")"}
        >
          <path fill={edge} d="M0 0H48V6H43V10H39V6H9V10H5V6H0Z" />
          <path fill={plank} d="M1 1H47V5H1Z" />
          <path fill={rim} d="M1 0H47V2H1Z" />
        </g>
      ))}
    </svg>
  );
}
export const PetScene = memo(PixelRoom);
