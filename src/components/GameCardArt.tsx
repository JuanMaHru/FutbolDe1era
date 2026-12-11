/* Ilustración propia para cada tarjeta de la portada (una composición distinta por juego). */
const F = (n: string) => `/img/fotos/${n}.jpg`;
const C = (n: string) => `/img/escudos/${n}.png`;
const Face = ({ n, cls = "" }: { n: string; cls?: string }) => <img className={`ga-face ${cls}`} src={F(n)} alt="" loading="lazy" decoding="async" />;
const Crest = ({ n, cls = "" }: { n: string; cls?: string }) => <img className={`ga-crest ${cls}`} src={C(n)} alt="" loading="lazy" decoding="async" />;

export function GameCardArt({ id }: { id: string }) {
  switch (id) {
    case "jugador":
      return (
        <div className="ga ga-jugador">
          <Face n="lionel-messi" cls="sil" /><i className="ga-q">?</i>
          <div className="ga-tiles"><b className="g" /><b className="y" /><b /><b className="g" /><b className="y" /></div>
        </div>
      );
    case "dt":
      return (
        <div className="ga ga-dt">
          <Face n="pep-guardiola" cls="sil" /><i className="ga-q">?</i>
          <svg viewBox="0 0 60 44" className="ga-board" aria-hidden><rect x="1" y="1" width="58" height="42" rx="5" fill="#fff" opacity=".92" /><g stroke="#1e3a8a" strokeWidth="2" fill="none" strokeLinecap="round"><path d="M10 12l7 7m0-7l-7 7M40 10l7 7m0-7l-7 7" /><circle cx="14" cy="32" r="4" /><circle cx="44" cy="31" r="4" /><path d="M20 30c8-6 14-4 18 0" strokeDasharray="3 3" /></g></svg>
        </div>
      );
    case "tray":
      return (
        <div className="ga ga-tray">
          <Crest n="boca-juniors" /><span className="ga-arrow">›</span><Crest n="real-madrid" /><span className="ga-arrow">›</span><Crest n="river-plate" cls="hid" /><i className="ga-q ga-q2">?</i>
        </div>
      );
    case "traydt":
      return (
        <div className="ga ga-traydt">
          <Face n="pep-guardiola" />
          <div className="ga-line"><span><Crest n="barcelona" /></span><span><Crest n="bayern-munich" /></span><span><Crest n="manchester-city" /></span></div>
        </div>
      );
    case "once":
      return (
        <svg className="ga ga-once" viewBox="0 0 90 110" aria-hidden>
          <rect x="2" y="2" width="86" height="106" rx="8" fill="#15803d" stroke="#fff" strokeWidth="2.5" />
          <g stroke="#fff" strokeWidth="2" fill="none" opacity=".85"><path d="M2 55h86" /><circle cx="45" cy="55" r="11" /><rect x="25" y="2" width="40" height="18" /><rect x="25" y="90" width="40" height="18" /></g>
          <g fill="#fff">{[[45, 98], [18, 80], [36, 82], [54, 82], [72, 80], [25, 58], [45, 62], [65, 58], [20, 34], [45, 26], [70, 34]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 10 ? 0 : 5} opacity={i === 5 ? 1 : 0.9} />)}</g>
          <circle cx="70" cy="34" r="6" fill="#facc15" stroke="#fff" strokeWidth="2" />
        </svg>
      );
    case "palabra":
      return (
        <div className="ga ga-palabra">
          <div><b className="n">M</b><b className="n">E</b><b className="n">S</b><b className="n">S</b><b className="n">I</b></div>
          <div><b className="g">C</b><b className="n">L</b><b className="n">O</b><b className="g">C</b><b className="g">K</b></div>
          <div><b className="g">C</b><b className="g">R</b><b className="g">A</b><b className="g">C</b><b className="g">K</b></div>
        </div>
      );
    case "bingo":
      return (
        <div className="ga ga-bingo">
          {Array.from({ length: 9 }).map((_, i) => <b key={i} className={[0, 4, 8, 2].includes(i) ? "on" : ""}>{[0, 4, 8, 2].includes(i) ? "✓" : ""}</b>)}
        </div>
      );
    case "intruso":
      return (
        <div className="ga ga-intruso">
          <Face n="lionel-messi" /><Face n="kylian-mbappe" /><Face n="neymar" /><Face n="mohamed-salah" cls="odd" />
        </div>
      );
    case "conexion":
      return (
        <div className="ga ga-conexion">
          <Face n="sergio-aguero" />
          <svg viewBox="0 0 60 24" className="ga-chain" aria-hidden><g fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round"><rect x="3" y="5" width="26" height="14" rx="7" /><rect x="31" y="5" width="26" height="14" rx="7" /></g></svg>
          <Face n="angel-di-maria" />
        </div>
      );
    case "club":
      return (
        <div className="ga ga-club">
          <svg viewBox="0 0 80 84" aria-hidden><path d="M26 4 4 16l9 18 10-5v51h34V29l10 5 9-18L54 4c-3 7-8 10-14 10S29 11 26 4Z" fill="#fff" stroke="#111" strokeWidth="2.5" strokeLinejoin="round" /><path d="M31 6v72M40 14v64M49 6v72" stroke="#dc2626" strokeWidth="9" opacity=".92" /></svg>
          <i className="ga-q">?</i>
        </div>
      );
    case "anios":
      return (
        <div className="ga ga-anios">
          <div className="ga-cal"><span /><span /><b>19<em>??</em></b></div>
        </div>
      );
    case "masomenos":
      return (
        <div className="ga ga-mm">
          <div><Face n="erling-haaland" /><i className="up">▲</i></div>
          <div><Face n="luka-modric" /><i className="dn">▼</i></div>
        </div>
      );
    case "piramide":
      return (
        <div className="ga ga-pir">
          {[[10], [9, 8], [7, 6, 5], [4, 3, 2, 1]].map((r, i) => <div key={i}>{r.map((n) => <b key={n}>{n}</b>)}</div>)}
        </div>
      );
    case "tateti":
      return (
        <svg className="ga ga-tateti" viewBox="0 0 90 90" aria-hidden>
          <g stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".9"><path d="M32 6v78M58 6v78M6 32h78M6 58h78" /></g>
          <g stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M10 10l14 14m0-14L10 24M62 36l14 14m0-14L62 50M10 62l14 14m0-14L10 76" /><circle cx="45" cy="19" r="8" /><circle cx="19" cy="45" r="0" /><circle cx="45" cy="69" r="8" opacity=".9" /></g>
        </svg>
      );
    case "mejor11":
      return (
        <div className="ga ga-ruleta">
          <svg viewBox="0 0 100 100" aria-hidden><g>{["#facc15", "#fff", "#22d3ee", "#fb7185", "#a3e635", "#fff", "#fb923c", "#818cf8"].map((c, i) => <path key={i} d={`M50 50 L${50 + 46 * Math.cos((i * Math.PI) / 4)} ${50 + 46 * Math.sin((i * Math.PI) / 4)} A46 46 0 0 1 ${50 + 46 * Math.cos(((i + 1) * Math.PI) / 4)} ${50 + 46 * Math.sin(((i + 1) * Math.PI) / 4)} Z`} fill={c} />)}</g><circle cx="50" cy="50" r="9" fill="#111" /><path d="M50 0v14" stroke="#111" strokeWidth="6" strokeLinecap="round" /></svg>
        </div>
      );
    case "penales":
      return (
        <svg className="ga ga-pen" viewBox="0 0 120 84" aria-hidden>
          <path d="M8 76V12h104v64" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
          <g stroke="#fff" strokeWidth="1.4" opacity=".5"><path d="M8 28h104M8 44h104M8 60h104M30 12v64M52 12v64M74 12v64M96 12v64" /></g>
          <g transform="translate(86 46) rotate(60)"><rect x="-6" y="-3" width="34" height="6" rx="3" fill="#fde047" opacity="0" /></g>
          <circle cx="86" cy="34" r="9" fill="#fff" stroke="#111" strokeWidth="2" /><path d="M86 28l5 3-2 6h-6l-2-6z" fill="#111" />
          <path d="M30 72c10-26 34-30 50-36" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" />
          <circle cx="32" cy="58" r="6" fill="#facc15" stroke="#fff" strokeWidth="2" />
        </svg>
      );
    case "mentiroso":
      return (
        <div className="ga ga-liar">
          <Face n="cristiano-ronaldo" /><div className="ga-bub"><span className="b1">¡Sé 8!</span><span className="b2">¡Mentira!</span></div>
        </div>
      );
    default:
      return null;
  }
}
