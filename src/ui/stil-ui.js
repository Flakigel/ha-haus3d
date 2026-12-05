// Oberflächen-Stil der Leiste, Infofenster und der LCARS/Borg-Raumsteuerung (übernommen aus v31).
export const UI_CSS = `
.leiste { position: absolute; left: 12px; top: 12px; display: flex; flex-wrap: wrap; gap: 6px; z-index: 3; }
.leiste button { border: 1px solid rgba(255,255,255,.16); background: rgba(20,24,34,.8); color: #e8ecf4; border-radius: 999px; padding: 6px 12px; font: 600 12px var(--ha-font-family-body, sans-serif); cursor: pointer; }
.leiste button.an { background: rgba(201,165,92,.35); border-color: rgba(201,165,92,.7); }
.legende { position: absolute; left: 12px; bottom: 10px; right: 30%; z-index: 3; font: 11px var(--ha-font-family-body, sans-serif); color: #c9d2e3; display: flex; gap: 4px 12px; flex-wrap: wrap; }
.legende [data-l] { display: none; }
ha-card.netzan:not(.ohnenetz) .legende [data-l="netz"], ha-card.mitrohren .legende [data-l="heiz"] { display: inline; }
.legende i { display: inline-block; width: 11px; height: 11px; border-radius: 3px; margin-right: 5px; vertical-align: -1px; }
.info { position: absolute; right: 12px; top: 12px; width: 290px; max-height: calc(100% - 24px); overflow: auto; z-index: 3; background: rgba(16,19,27,.92);
  border: 1px solid rgba(255,255,255,.12); border-radius: 16px; padding: 12px 14px; color: #e8ecf4; font: 13px var(--ha-font-family-body, sans-serif); display: none; }
.info.zeigen { display: block; }
/* ── Raum-Steuerung im LCARS-Stil ── */
.lcars { display: none; position: absolute; z-index: 6; top: 56px; right: 12px; bottom: 12px; width: min(600px, 62%); overflow: hidden;
  background: #000; border-radius: 22px; box-shadow: 0 10px 40px rgba(0,0,0,.7);
  --o: #ff9c00; --p: #ffcc99; --l: #cc99cc; --b: #9999ff; --r: #e0605a; --h: #99ccff; --g: #e8c440;
  font-family: Antonio, 'Oswald', 'Bebas Neue', 'Roboto Condensed', 'Arial Narrow', sans-serif; font-stretch: condensed; text-transform: uppercase; color: var(--o); }
.lcars.zeigen { display: grid; grid-template-columns: 74px 1fr; grid-template-rows: 64px 1fr; }
.lcars.voll, .handy .lcars, ha-card.einzel .lcars { top: 0; right: 0; bottom: 0; left: 0; width: auto; border-radius: 0; }
.lc-ecke { grid-column: 1; grid-row: 1; background: var(--l); border-radius: 36px 0 0 0; position: relative; }
.lc-ecke::after { content: ''; position: absolute; right: 0; bottom: 0; width: 22px; height: 18px; background: #000; border-radius: 18px 0 0 0; }
.lc-kopf { grid-column: 2; grid-row: 1; display: flex; align-items: flex-start; gap: 6px; padding: 0 10px 0 6px; }
.lc-balken { height: 18px; border-radius: 0 9px 9px 0; flex: 0 0 auto; }
.lc-titel { flex: 1 1 auto; font-size: 30px; font-weight: 700; letter-spacing: .04em; line-height: 1; padding: 0 6px; color: var(--o); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 14px; }
.lc-knopf { text-transform: inherit; flex: 0 0 auto; border: none; border-radius: 16px; padding: 7px 14px; font: inherit; font-size: 14px; font-weight: 700; letter-spacing: .06em; cursor: pointer; color: #000; background: var(--b); margin-top: 6px; }
.lc-knopf.zu { background: var(--r); }
.lc-knopf.nav { padding: 7px 11px; background: var(--p); }
.lc-titel[data-act], .lc-ecke[data-act] { cursor: pointer; }
.handy .lc-titel { font-size: 24px; }
.lc-seite { grid-column: 1; grid-row: 2; display: flex; flex-direction: column; gap: 5px; padding-top: 5px; overflow: hidden; }
.lc-seite span { display: block; color: #000; font-size: 12px; font-weight: 700; text-align: right; padding: 6px 8px 4px; cursor: pointer; letter-spacing: .05em; }
.lc-seite span:last-child { flex: 1 1 auto; border-radius: 0 0 0 36px; }
.lc-inhalt { grid-column: 2; grid-row: 2; overflow-y: auto; padding: 8px 12px 16px 12px; -webkit-overflow-scrolling: touch; }
.lc-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.lc-chip { border: 2px solid var(--p); color: var(--p); border-radius: 12px; padding: 2px 10px; font-size: 13px; letter-spacing: .05em; }
.lc-chip.rot { border-color: var(--r); color: var(--r); } .lc-chip.gelb { border-color: var(--g); color: var(--g); }
.lc-sek { margin: 10px 0 4px; display: flex; align-items: center; gap: 8px; color: var(--l); font-size: 14px; letter-spacing: .12em; }
.lc-sek::after { content: ''; flex: 1; height: 6px; border-radius: 3px; background: currentColor; opacity: .7; }
.lc-raster { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.lc-kachel { display: flex; flex-direction: column; gap: 6px; }
.lc-kachel.breit { grid-column: span 2; }
.handy .lc-kachel.breit { grid-column: 1 / -1; }
.lc-taste { text-transform: inherit; border: none; border-radius: 22px; min-height: 46px; padding: 6px 16px; font: inherit; font-size: 16px; font-weight: 700; letter-spacing: .05em;
  text-align: right; color: #000; background: var(--c, var(--o)); cursor: pointer; display: flex; flex-direction: column; align-items: flex-end; justify-content: center;
  filter: saturate(.45) brightness(.55); transition: filter .25s, transform .08s, box-shadow .25s; -webkit-tap-highlight-color: transparent; }
.lc-taste, .lc-name span { overflow-wrap: anywhere; overflow: hidden; }
.handy .lc-knopf[data-act="voll"], ha-card.einzel .lc-knopf[data-act="voll"] { display: none; }
.lc-taste small { font-size: 12px; opacity: .85; letter-spacing: .04em; }
.lc-taste .lc-leute { display: block; font-size: 15px; font-weight: 700; line-height: 1.15; margin-bottom: 2px; }
.lc-taste.an { filter: none; box-shadow: 0 0 14px rgba(255,170,60,.35); }
.lc-taste.neutral { filter: none; }
.lc-taste:active { transform: scale(.97); }
.lc-taste.scharf { filter: none; background: var(--r) !important; animation: lcblink .5s steps(2) infinite; }
@keyframes lcblink { 50% { opacity: .55; } }
.lc-reihe { display: flex; gap: 6px; }
.lc-reihe .lc-taste { flex: 1; min-height: 40px; align-items: center; font-size: 15px; filter: none; }
.lc-reihe .lc-taste.aus { filter: saturate(.45) brightness(.55); }
.lc-name { display: flex; justify-content: space-between; color: var(--p); font-size: 15px; letter-spacing: .05em; padding: 0 4px; }
.lc-name small { color: var(--h); }
.lc-regler { width: 100%; accent-color: var(--o); height: 22px; margin: 0; }
.lc-temp { display: flex; align-items: center; gap: 8px; }
.lc-temp b { flex: 1; text-align: center; font-size: 34px; color: var(--h); letter-spacing: .02em; }
.lc-temp .lc-taste { flex: 0 0 64px; align-items: center; font-size: 26px; filter: none; }
.lc-zeile { display: flex; justify-content: space-between; gap: 8px; border-bottom: 1px solid rgba(255,156,0,.25); padding: 5px 4px; color: var(--p); font-size: 14px; letter-spacing: .04em; cursor: pointer; }
.lc-zeile span:last-child { color: var(--h); }
.lc-zeile .rot { color: var(--r); }
ha-card.lcarsan .netzinfo, ha-card.lcarsan .alarmbanner { visibility: hidden; }
/* ── Stil „Borg“: Kubus-Gitter, grünes Leuchten, abgeschrägte Kanten ── */
.lcars.borg { --o: #3dff7a; --p: #a8ffbf; --l: #1fd65f; --b: #7dffa8; --r: #ff3b30; --h: #b8ffd2; --g: #d8ff3d;
  font-family: 'Share Tech Mono', 'OCR A Std', Consolas, 'DejaVu Sans Mono', monospace; font-stretch: normal; color: var(--o);
  background: radial-gradient(ellipse at 30% 0%, rgba(30,120,60,.25), transparent 60%),
    linear-gradient(rgba(61,255,122,.06) 1px, transparent 1px) 0 0 / 22px 22px, linear-gradient(90deg, rgba(61,255,122,.06) 1px, transparent 1px) 0 0 / 22px 22px, #030603;
  border-radius: 0; border: 1px solid rgba(61,255,122,.35); box-shadow: 0 0 30px rgba(61,255,122,.18), inset 0 0 40px rgba(0,0,0,.9);
  clip-path: polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px); }
.lcars.borg::before { content: ''; position: absolute; left: 0; right: 0; height: 120px; pointer-events: none; z-index: 2;
  background: linear-gradient(transparent, rgba(61,255,122,.07), transparent); animation: borgscan 6s linear infinite; }
@keyframes borgscan { from { top: -120px; } to { top: 100%; } }
.lcars.borg::after { content: ''; position: absolute; inset: 0; pointer-events: none; z-index: 2; background: repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 1px, transparent 1px 3px); }
.borg .lc-ecke { border-radius: 0; background: linear-gradient(135deg, #1a221b, #0a0f0b); border-right: 1px solid rgba(61,255,122,.4); border-bottom: 1px solid rgba(61,255,122,.4);
  clip-path: polygon(18px 0, 100% 0, 100% 100%, 0 100%, 0 18px); }
.borg .lc-ecke::after { width: 26px; height: 26px; right: 18px; bottom: 16px; border-radius: 50%; background: radial-gradient(circle, #9dffbf 0 18%, #3dff7a 30%, rgba(61,255,122,.15) 62%, transparent 70%);
  box-shadow: 0 0 16px #3dff7a; animation: borgauge 2.4s ease-in-out infinite; }
@keyframes borgauge { 50% { opacity: .45; box-shadow: 0 0 4px #3dff7a; } }
.borg .lc-balken { border-radius: 0; height: 4px; margin-top: 30px; background: var(--o) !important; box-shadow: 0 0 8px var(--o); opacity: .7; }
.borg .lc-titel { color: var(--o); letter-spacing: .22em; font-size: 24px; margin-top: 20px; text-shadow: 0 0 10px rgba(61,255,122,.8); }
.borg .lc-knopf { border-radius: 0; background: transparent; color: var(--o); border: 1px solid var(--o); box-shadow: inset 0 0 8px rgba(61,255,122,.35); font-size: 12px;
  clip-path: polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px); }
.borg .lc-knopf.zu { color: var(--r); border-color: var(--r); box-shadow: inset 0 0 8px rgba(255,59,48,.35); }
.borg .lc-seite { gap: 3px; padding: 6px 6px 0 0; }
.borg .lc-seite span { background: rgba(10,18,11,.9) !important; color: var(--o); border-left: 3px solid var(--o); font-size: 11px; text-align: left; border-radius: 0 !important;
  text-shadow: 0 0 6px rgba(61,255,122,.6); }
.borg .lc-seite span:last-child { background: repeating-linear-gradient(0deg, rgba(61,255,122,.08) 0 2px, transparent 2px 9px) !important; border-left-color: rgba(61,255,122,.3); }
.borg .lc-chip { border-radius: 0; border-width: 1px; background: rgba(61,255,122,.06); text-shadow: 0 0 6px currentColor; font-size: 12px; }
.borg .lc-sek { letter-spacing: .25em; font-size: 12px; text-shadow: 0 0 8px currentColor; }
.borg .lc-sek::before { content: '▣'; } .borg .lc-sek::after { height: 1px; opacity: .6; background: repeating-linear-gradient(90deg, currentColor 0 6px, transparent 6px 10px); }
.borg .lc-taste { border-radius: 0; background: rgba(8,16,9,.92) !important; color: var(--c, var(--o)); border: 1px solid color-mix(in srgb, var(--c, var(--o)) 55%, transparent);
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px); filter: none; opacity: .55; text-shadow: 0 0 6px currentColor; font-size: 13px; letter-spacing: .06em; overflow-wrap: normal; word-break: normal; hyphens: auto; }
.borg .lc-taste.an, .borg .lc-taste.neutral, .borg .lc-reihe .lc-taste, .borg .lc-temp .lc-taste { opacity: 1; }
.borg .lc-taste.an { background: color-mix(in srgb, var(--c, var(--o)) 22%, #050a05) !important; box-shadow: inset 0 0 18px color-mix(in srgb, var(--c, var(--o)) 45%, transparent), 0 0 12px color-mix(in srgb, var(--c, var(--o)) 35%, transparent); }
.borg .lc-reihe .lc-taste.aus { opacity: .45; }
.borg .lc-taste.scharf { background: rgba(60,6,4,.95) !important; color: #ff6b5a; border-color: #ff3b30; }
.borg .lc-temp b { color: var(--o); text-shadow: 0 0 14px rgba(61,255,122,.8); font-weight: 400; }
.borg .lc-name { color: var(--p); font-size: 13px; letter-spacing: .12em; } .borg .lc-name small { color: var(--o); }
.borg .lc-zeile { border-bottom: 1px dashed rgba(61,255,122,.25); color: var(--p); font-size: 13px; letter-spacing: .1em; }
.borg .lc-regler { accent-color: #3dff7a; }
.info h3 { margin: 0 0 6px; font-size: 16px; }
.info .zeile { display: flex; justify-content: space-between; gap: 8px; padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,.06); cursor: default; }
.info .zeile.klick { cursor: pointer; } .info .zeile.klick:hover { color: #ffd88a; }
.info .zu { position: absolute; right: 10px; top: 8px; cursor: pointer; opacity: .7; }
.info .ueber { margin-top: 8px; opacity: .7; font-size: 11px; }
.unterwegs { position: absolute; right: 12px; bottom: 10px; z-index: 3; font: 12px var(--ha-font-family-body, sans-serif); color: #c9d2e3; text-align: right; }
.hinweis { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); z-index: 2; font: 11px var(--ha-font-family-body, sans-serif); color: rgba(200,210,230,.45); white-space: nowrap; }
.kurz { display: none; }
/* Handy: Leiste wischbar in einer Zeile, Details als Blatt von unten, keine Legende */
ha-card.handy { min-height: 420px; }
.handy .leiste { right: 8px; left: 8px; top: 8px; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
.handy .leiste::-webkit-scrollbar { display: none; }
.handy .leiste button { flex: 0 0 auto; padding: 8px 12px; font-size: 13px; }
.handy .lang { display: none; } .handy .kurz { display: inline; }
.handy .legende { display: none; }
.handy .unterwegs { bottom: 30px; right: 8px; }
.handy .info { left: 8px; right: 8px; top: auto; bottom: 8px; width: auto; max-height: 48%; border-radius: 18px 18px 14px 14px; font-size: 14px; }
.handy .info .zeile { padding: 7px 0; }
.handy .rname { font-size: 13px; } .handy .rinfo { font-size: 12px; } .handy .pers { font-size: 24px; }
`;
