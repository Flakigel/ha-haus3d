// Stil der 3D-Bühne, Schilder, Kompass, Hinweise (neu in v2).
export const KARTE_CSS = `
:host { display: block; }
ha-card { display: block; padding: 0; overflow: hidden; position: relative; user-select: none; background: #1b2638; }
.buehne { position: absolute; inset: 0; z-index: 0; }
.buehne canvas.gl { position: absolute; inset: 0; display: block; }
.buehne .schilder { position: absolute; inset: 0; touch-action: none; }
.buehne .keingl { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-align: center; padding: 24px; color: #cfe3ff; font-size: 15px; line-height: 1.5; }
.schild { pointer-events: none; font-family: var(--ha-font-family-body, sans-serif); text-align: center; white-space: nowrap; }
.schild.raum > .inhalt { background: rgba(10,13,20,.62); border: 1px solid rgba(255,255,255,.1); border-radius: 9px; padding: 1px 7px 2px; line-height: 1.25; transition: opacity .2s; }
.schild.raum > .inhalt:empty { display: none; }
.diagnose { position: absolute; left: 8px; bottom: 30px; z-index: 6; white-space: pre; pointer-events: none; font: 11px/1.35 ui-monospace, Menlo, monospace; color: #b9ffcf; background: rgba(0,0,0,.72); border-radius: 6px; padding: 5px 7px; }
.diagnose:empty { display: none; }
.schild.raum.verdeckt > .inhalt { opacity: 0 !important; }
.schild.stumm { visibility: hidden; }
.schild.ort { font: 700 11px var(--ha-font-family-body, sans-serif); letter-spacing: .18em; color: rgba(235,240,250,.75); text-shadow: 0 1px 4px #000; }
.schild.wasserzaehler { background: rgba(14,40,80,.85); color: #cfe6ff; border: 1px solid #3aa0ff; border-radius: 8px; padding: 2px 8px; font: 600 11px var(--ha-font-family-body, sans-serif); }
.rname { font-size: 11px; font-weight: 700; color: #f2f5fb; text-shadow: 0 1px 3px #000; }
.rinfo { font-size: 11px; color: #cfd8ea; text-shadow: 0 1px 3px #000; }
.rinfo .rot { color: #ff6b5a; }
.rinfo .f-ok { color: #8fdcab; } .rinfo .f-mittel { color: #ffd36b; } .rinfo .f-hoch { color: #ff6b5a; font-weight: 700; }
.pers { display: inline-block; font-size: 20px; filter: drop-shadow(0 2px 4px #000); margin: 0 1px; }
.pers small { display: block; font-size: 9px; font-weight: 700; color: #fff; text-shadow: 0 1px 3px #000; margin-top: -3px; }
ha-card:not(.handy) .hinweis { display: none; }
ha-card.ebenen .schild.raum > .inhalt { opacity: .6; padding: 0 5px; }
ha-card.ebenen .schild.raum .rname { font-size: 9px; }
ha-card.ebenen .schild.raum .rinfo { display: none; }
.leiste .suche { border: 1px solid rgba(255,255,255,.16); background: rgba(20,24,34,.8); color: #e8ecf4; border-radius: 999px; padding: 6px 12px; font: 600 12px var(--ha-font-family-body, sans-serif); width: 150px; outline: none; }
.leiste .suche:focus { border-color: rgba(201,165,92,.8); }
.kompass { position: absolute; right: 14px; bottom: 34px; z-index: 3; width: 54px; height: 54px; border-radius: 50%; background: rgba(16,19,27,.75); border: 1px solid rgba(255,255,255,.18); pointer-events: none; }
.kompass .nadel { position: absolute; inset: 4px; transition: transform .1s linear; }
.kompass .nadel::before { content: ''; position: absolute; left: 50%; top: 4px; transform: translateX(-50%); border: 7px solid transparent; border-bottom: 16px solid #ff5a4a; border-top: 0; }
.kompass .nadel::after { content: ''; position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%); border: 7px solid transparent; border-top: 16px solid #e8ecf4; border-bottom: 0; }
.kompass b { position: absolute; left: 50%; top: -13px; transform: translateX(-50%); font: 800 10px var(--ha-font-family-body, sans-serif); color: #ff8a7a; }
.unterwegs { bottom: 96px; }
.legende { right: 90px; }
.legende span { display: inline-flex; align-items: center; }
.legende .blass { opacity: .5; }
.legende i.strich { width: 16px; height: 0; border-top: 2px dashed #9fb4cc; border-radius: 0; background: none; }
.tipp { position: absolute; z-index: 7; display: none; pointer-events: none; max-width: 340px; white-space: normal; background: rgba(16,19,27,.94); color: #e8ecf4; border: 1px solid rgba(255,255,255,.15); border-radius: 10px; padding: 5px 9px; font: 12px var(--ha-font-family-body, sans-serif); }
.tipp.zeigen { display: block; }
.tipp.meldung { left: 50% !important; top: 58px !important; transform: translateX(-50%); font-weight: 700; border-color: rgba(201,165,92,.7); }
.info .q1 { color: #ff6b5a; } .info .q2 { color: #ffd36b; } .info .q3 { color: #8fdcab; }
.netzinfo { position: absolute; right: 12px; top: 54px; z-index: 3; font: 600 11px var(--ha-font-family-body, sans-serif); color: #e8ecf4; text-shadow: 0 1px 3px #000; white-space: pre-line; line-height: 1.45; text-align: right; max-width: 46%; }
.alarmbanner { display: none; position: absolute; left: 50%; top: 54px; transform: translateX(-50%); z-index: 4; padding: 8px 16px; border-radius: 12px; background: #d62a20; color: #fff; font: 800 14px var(--ha-font-family-body, sans-serif); }
.alarmbanner.an { display: block; }
ha-card.lcarsan .netzinfo, ha-card.lcarsan .alarmbanner, ha-card.lcarsan .kompass { visibility: hidden; }
ha-card.einzel .leiste, ha-card.einzel .legende, ha-card.einzel .hinweis, ha-card.einzel .unterwegs, ha-card.einzel .kompass, ha-card.einzel .netzinfo { display: none; }
.handy .kompass { width: 44px; height: 44px; bottom: 30px; }
.handy .netzinfo { top: auto; bottom: 80px; left: 8px; right: auto; text-align: left; max-width: 80%; }
.handy ha-card:not(.handy) .hinweis { display: none; }
ha-card.ebenen .schild.raum > .inhalt { opacity: .6; padding: 0 5px; }
ha-card.ebenen .schild.raum .rname { font-size: 9px; }
ha-card.ebenen .schild.raum .rinfo { display: none; }
.leiste .suche { width: 120px; }
`;
