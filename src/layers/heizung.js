// Heizungs-Ebene: Rohre vom Kessel über die Steigleitung zu jedem Heizkörper. Rot und fließend, wenn der Heizkörper
// heizt und die Heizungspumpe läuft. Heizkörper sitzen an der längsten Außenwand (geschätzt).
import * as THREE from 'three';
import { HEIZUNG, NETZ } from '../data/haus.js';
import { aussenWand } from '../lib/wege.js';
import { Ebene, sauber } from './basis.js';
import { Leitung } from '../scene/leitung.js';

export class HeizungsEbene extends Ebene {
  constructor(welt, haus) { super(welt, haus); this.koerper = []; }

  /** Heizkörper = Räume mit climate.heizkorper_* / climate.thermostat_* (ohne Heizkreis-Regler). */
  finden(h) {
    const ents = h.entities || {}, devs = h.devices || {}, pro = {};
    for (const [eid, e] of Object.entries(ents)) {
      if (!/^climate\.(heizkorper_|thermostat_)/.test(eid) || /thermostat_hc\d/.test(eid)) continue;
      const a = e.area_id || (e.device_id && devs[e.device_id] && devs[e.device_id].area_id);
      if (a && this.raum(a)) (pro[a] = pro[a] || []).push(eid);
    }
    this.koerper = Object.entries(pro).map(([area, eids]) => ({ area, eids, heizt: false, ziel: eids.find((x) => x.startsWith('climate.thermostat_')) || eids[0] }));
  }

  aufbauen() {
    this.leeren();
    const hr = this.raum(HEIZUNG.raum); if (!hr) return;
    const lz0 = this.ebene(hr), hK = this.decke(lz0), k2 = [hr.x + 0.8, hr.y + 0.95], sch = HEIZUNG.schacht, fuss = 0.12;
    const kessel = this.p(k2[0], k2[1], lz0, 1.3);
    const kopf = [kessel, this.p(k2[0], k2[1], lz0, hK), ...this.weg3(lz0, k2, sch, hK, NETZ.ziel)];
    const rueckGeo = [];
    for (const k of this.koerper) {
      const r = this.raum(k.area); if (!r) continue;
      const lz = this.ebene(r), wd = aussenWand(this.raeume, r, NETZ.ziel), wp = [wd.x - wd.nx * 0.15, wd.y - wd.ny * 0.15];
      k.p = this.p(wp[0], wp[1], lz, 0.45);
      const weg = sauber([...kopf, this.p(sch[0], sch[1], lz, fuss), ...this.weg3(lz, sch, [wd.x, wd.y], fuss, NETZ.ziel), this.p(wp[0], wp[1], lz, fuss), k.p]);
      k.leitung = new Leitung(weg, { farbe: 0x7c4a44, radius: 0.07, glow: 0.25 });
      this.leitungen.push(k.leitung); this.gruppe.add(k.leitung.mesh);
      const quer = wd.ny !== 0;
      const hk = new THREE.Mesh(new THREE.BoxGeometry(quer ? 1.0 : 0.1, 0.55, quer ? 0.1 : 1.0), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, emissive: 0xff4a2a, emissiveIntensity: 0, roughness: 0.5 }));
      hk.position.copy(k.p); k.mesh = hk;
      this.gruppe.add(this.pick(hk, { art: 'heiz', k, eid: k.ziel }));
      rueckGeo.push(weg);
    }
  }

  zustand(h) {
    const pumpe = h.states[HEIZUNG.pumpe], an = !!pumpe && pumpe.state === 'on';
    let n = 0;
    for (const k of this.koerper) {
      k.heizt = k.eids.some((eid) => { const s = h.states[eid]; return !!s && s.attributes.hvac_action === 'heating'; });
      if (k.heizt) n++;
      if (k.leitung) { k.leitung.setFarbe(k.heizt ? 0xff4a2a : 0x7c4a44, k.heizt ? 0.7 : 0.15); k.leitung.fluss = k.heizt && an ? 1.2 : 0; }
      if (k.mesh) k.mesh.material.emissiveIntensity = k.heizt ? 0.55 : 0;
    }
    this.pumpe = an; this.anzahl = n;
    return `🔥 ${n}/${this.koerper.length} Heizkörper heizen · Pumpe ${an ? 'an' : 'aus'}`;
  }

  schritt(dt) { return this.schrittLeitungen(dt); }
}
