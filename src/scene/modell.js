// Echtes Hausmodell aus Sweet Home 3D (Export „3D-Ansicht → In OBJ-Format exportieren“).
// Das Modell ersetzt in der Haus-Ansicht die erzeugten Wände, Dächer und Fenster. Raumdaten, Personen,
// Netz, Wasser und Heizung liegen weiter darüber und kommen aus src/data/haus.js.
//
// Konfiguration (Karte):
//   modell:
//     pfad: /local/haus3d-modell/   # Ordner mit OBJ, MTL und Texturen
//     obj: haus.obj
//     mtl: haus.mtl                 # optional, sonst gleicher Name wie obj
//     massstab: 0.01                # Sweet Home 3D rechnet in cm
//     versatz: [0, 0]               # Lage des Modell-Nullpunkts im Grundriss (m, x = Osten, y = Süden)
//     drehung: 0                    # Grad, falls Norden im Modell nicht oben liegt
//     ebenen:                       # Fußbodenhöhe jeder Etage im Modell (m), für „Auseinander“ und Etagenfilter
//       keller: 0
//       eg: 2.6
//       og: 5.4
//       dg: 8.2
//
// Für flüssige Darstellung auf dem Handy werden alle Teile mit gleichem Material und gleicher Etage
// zu einem einzigen Körper zusammengefasst (aus Tausenden Zeichenaufrufen werden wenige Dutzend).
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './welt.js';
import { ETAGEN } from '../data/haus.js';
import { etageFuerHoehe } from '../lib/etagen.js';

export class Modell {
  constructor(welt, cfg) {
    this.welt = welt;
    this.cfg = { massstab: 0.01, versatz: [0, 0], drehung: 0, ebenen: {}, ...cfg };
    this.gruppe = new THREE.Group(); this.gruppe.name = 'modell';
    this.teile = {};   // etage → Group
    this.mats = [];
    this.geladen = false;
    welt.szene.add(this.gruppe);
  }

  async laden() {
    const c = this.cfg, pfad = c.pfad.endsWith('/') ? c.pfad : c.pfad + '/';
    const mtlName = c.mtl || c.obj.replace(/\.obj$/i, '.mtl');
    let materialien = null;
    try {
      materialien = await new MTLLoader().setPath(pfad).loadAsync(mtlName);
      materialien.preload();
    } catch (e) { console.warn('haus3d-gl-card: MTL nicht geladen, nehme Standardfarben', e); }
    const obj = new OBJLoader(); if (materialien) obj.setMaterials(materialien);
    const roh = await obj.setPath(pfad).loadAsync(c.obj);
    this._aufbereiten(roh);
    this.geladen = true;
    return this;
  }

  _aufbereiten(roh) {
    const c = this.cfg, s = c.massstab;
    // Modell in Meter und in den Grundriss drehen/schieben (Nullpunkt der Szene = Hausmitte welt.mitte)
    roh.scale.setScalar(s);
    roh.rotation.y = -THREE.MathUtils.degToRad(c.drehung || 0);
    roh.updateMatrixWorld(true);

    // Teile nach Etage und Material sammeln
    const toepfe = new Map();  // `${etage}|${uuid}` → { etage, mat, geos: [] }
    const matMap = new Map();
    const box = new THREE.Box3();
    roh.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      box.setFromBufferAttribute(geo.attributes.position);
      const etage = etageFuerHoehe(box.min.y, c.ebenen) || '_';
      const mats = [].concat(o.material);
      const gruppen = Array.isArray(o.material) && geo.groups.length ? geo.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
      for (const g of gruppen) {
        const m = this._material(mats[g.materialIndex] || mats[0], matMap);
        const teil = gruppen.length > 1 ? ausschnitt(geo, g.start, g.count) : geo;
        const key = `${etage}|${m.uuid}`;
        if (!toepfe.has(key)) toepfe.set(key, { etage, mat: m, geos: [] });
        toepfe.get(key).geos.push(normieren(teil));
      }
    });
    for (const { etage, mat, geos } of toepfe.values()) {
      const geo = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
      if (!geo) continue;
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = !mat.transparent; mesh.receiveShadow = true;
      if (!this.teile[etage]) { const g = new THREE.Group(); g.userData.etage = etage; this.teile[etage] = g; this.gruppe.add(g); }
      this.teile[etage].add(mesh);
    }
    for (const g of geosAufraeumen(roh)) g.dispose();
    this.zeichenaufrufe = toepfe.size;
  }

  /** MTL-Material in ein physikalisch beleuchtetes Material übersetzen (wirkt unter Sonne und Mond deutlich besser). */
  _material(m, cache) {
    if (cache.has(m.uuid)) return cache.get(m.uuid);
    const durchsichtig = m.opacity < 0.99 || m.transparent;
    const neu = new THREE.MeshStandardMaterial({
      name: m.name, color: m.color ? m.color.clone() : 0xdddddd, map: m.map || null,
      roughness: durchsichtig ? 0.08 : 0.8, metalness: 0,
      transparent: durchsichtig, opacity: durchsichtig ? Math.max(0.25, m.opacity) : 1,
      side: THREE.DoubleSide, depthWrite: !durchsichtig,
    });
    if (neu.map) { neu.map.colorSpace = THREE.SRGBColorSpace; neu.map.anisotropy = 4; }
    neu.userData.grund = neu.opacity; neu.userData.durchsichtig = durchsichtig;
    cache.set(m.uuid, neu); this.mats.push(neu);
    return neu;
  }

  /** Ansicht übernehmen: Lage der Etagen (Auseinander), Filter, Fokus, Röntgen. */
  lagen(o, fokusEbene) {
    const w = this.welt, alle = o.filter === 'alle';
    const versatzX = this.cfg.versatz[0] - w.mitte[0], versatzZ = this.cfg.versatz[1] - w.mitte[1];
    for (const [etage, g] of Object.entries(this.teile)) {
      const et = ETAGEN.find((e) => e.id === etage);
      const lz = et ? et.z : 0, ab = (this.cfg.ebenen || {})[etage] || 0;
      // Fußboden der Modell-Etage auf die Höhe der Etage in der Karte legen (dort liegen Schilder und Leitungen)
      g.position.set(versatzX, (alle ? lz * H * o.spreiz : 0) - ab, versatzZ);
      const imFilter = alle || o.filter === etage || (etage === '_' && alle);
      const ueberFokus = fokusEbene != null && lz > fokusEbene + 0.01;
      g.visible = imFilter && !ueberFokus && (etage !== 'dg' || o.dach || !alle);
    }
    for (const m of this.mats) {
      const ro = o.roentgen;
      m.transparent = ro || m.userData.durchsichtig;
      m.opacity = ro ? Math.min(0.15, m.userData.grund) : m.userData.grund;
      m.depthWrite = !ro && !m.userData.durchsichtig;
    }
  }

  entsorgen() {
    this.gruppe.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    for (const m of this.mats) { if (m.map) m.map.dispose(); m.dispose(); }
    this.welt.szene.remove(this.gruppe);
  }
}

// ── Hilfen für das Zusammenfassen ──
function ausschnitt(geo, start, count) {
  const n = geo.attributes.position.count, ende = Math.min(n, start + count);
  const neu = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(geo.attributes)) {
    neu.setAttribute(name, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, ende * a.itemSize), a.itemSize));
  }
  return neu;
}
/** Gleiche Attribute für alle Teile (mergeGeometries verlangt das): Normale und UV notfalls ergänzen. */
function normieren(geo) {
  if (geo.index) geo = geo.toNonIndexed();
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  geo.clearGroups();
  return geo;
}
function geosAufraeumen(roh) { const l = []; roh.traverse((o) => { if (o.isMesh) l.push(o.geometry); }); return l; }
