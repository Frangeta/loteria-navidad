// Lee los resultados del Sorteo de Navidad de las fuentes de fuentes.json
// y escribe resultados.json. Solo maneja datos públicos del sorteo:
// no recibe ni guarda números de nadie.
import { readFile, writeFile } from 'node:fs/promises';

const raiz = new URL('../', import.meta.url);
const cfg = JSON.parse(await readFile(new URL('scripts/fuentes.json', raiz), 'utf8'));
const fechaISO = cfg.fecha || '2026-12-22';
const fecha = fechaISO.replaceAll('-', '');
const H = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
  'Accept': 'application/json, text/plain, text/html;q=0.9, */*;q=0.8',
  'Accept-Language': 'es-ES,es;q=0.9'
};
const aviso = m => console.log('::warning::' + m);
const p5 = v => {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 100000) return String(v).padStart(5, '0');
  if (typeof v === 'string' && /^\s*\d{5}\s*$/.test(v)) return v.trim();
  if (typeof v === 'string' && /^\s*\d{2}\.\d{3}\s*$/.test(v)) return v.replace(/\D/g, '');
  return null;
};
const num = v => {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && /^[\d.,\s€]+$/.test(v)) {
    const s = v.replace(/[€\s]/g, '');
    const n = /,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/[.,]/g, '');
    return Number(n);
  }
  return NaN;
};
function walk(n, ruta, f) {
  if (Array.isArray(n)) n.forEach((x, i) => walk(x, ruta, f));
  else if (n && typeof n === 'object') { f(n, ruta); for (const [k, v] of Object.entries(n)) walk(v, ruta + ' ' + k, f); }
}
const vacio = () => ({ gordo: '', segundo: '', tercero: '', cuartos: [], quintos: [], pedrea: [] });
const meter = (r, cat, n) => {
  if (!n) return;
  if (['cuartos', 'quintos', 'pedrea'].includes(cat)) { if (!r[cat].includes(n)) r[cat].push(n); }
  else if (!r[cat]) r[cat] = n;
};
const categoria = t => {
  t = t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/aproxim|centena|terminac|ultimas cifras|reintegro/.test(t)) return null;
  if (/gordo|primer|1er|first/.test(t)) return 'gordo';
  if (/segundo|second/.test(t)) return 'segundo';
  if (/tercer|third/.test(t)) return 'tercero';
  if (/cuarto|fourth/.test(t)) return 'cuartos';
  if (/quinto|fifth/.test(t)) return 'quintos';
  if (/pedrea/.test(t)) return 'pedrea';
  return null;
};

// JSON: por nombre de campo y, si no, por importe del premio
function desdeJSON(data) {
  const porNombre = vacio(), pares = [];
  walk(data, '', (o, ruta) => {
    let n = null, imp = NaN, txt = ruta;
    for (const [k, v] of Object.entries(o)) {
      const kl = k.toLowerCase();
      if (!n && /decimo|numero|^num$|combinaci|number/.test(kl)) n = p5(v);
      if (Number.isNaN(imp) && /premio|prize|importe|cantidad|euros|amount|cuantia/.test(kl) && typeof v !== 'object') imp = num(v);
      if (typeof v === 'string' && /categ|nombre|descrip|tipo|name|title/.test(kl)) txt += ' ' + v;
    }
    if (!n) return;
    const c = categoria(txt);
    if (c) meter(porNombre, c, n);
    if (Number.isFinite(imp) && imp > 0) pares.push([n, imp]);
  });
  if (porNombre.gordo || porNombre.quintos.length) return porNombre;
  if (!pares.length) return null;
  // Por importe: la escala sale del mayor premio (el Gordo)
  const max = Math.max(...pares.map(p => p[1]));
  const escala = max / 400000;
  const tabla = [[400000, 'gordo'], [125000, 'segundo'], [50000, 'tercero'], [20000, 'cuartos'], [6000, 'quintos'], [100, 'pedrea']];
  const r = vacio();
  for (const [n, imp] of pares) {
    const d = imp / escala, hit = tabla.find(([a]) => Math.abs(d - a) < a * 0.01);
    if (hit) meter(r, hit[1], n);
  }
  if (r.pedrea.length > 1900) {
    // La lista trae también centenas y terminaciones: se quitan para no contarlas dos veces
    const cen = [r.gordo, r.segundo, r.tercero, ...r.cuartos].filter(Boolean).map(x => x.slice(0, 3));
    const ter = [r.gordo, r.segundo, r.tercero].filter(Boolean).map(x => x.slice(3));
    r.pedrea = r.pedrea.filter(n => !cen.includes(n.slice(0, 3)) && !ter.includes(n.slice(3)));
  }
  return r;
}

// Texto o HTML: busca las palabras de cada premio y el número que va detrás
function desdeTexto(t) {
  const s = t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')
    .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const claves = [['gordo', /gordo|primer premio/g], ['segundo', /segundo premio/g], ['tercero', /tercer premio/g], ['cuartos', /cuartos? premios?/g], ['quintos', /quintos? premios?/g]];
  const hits = [];
  claves.forEach(([k, re]) => { let m; while ((m = re.exec(s))) hits.push({ k, i: m.index, e: m.index + m[0].length }); });
  hits.sort((a, b) => a.i - b.i);
  const r = vacio();
  hits.forEach((h, ix) => {
    const fin = Math.min(h.e + (h.k === 'cuartos' || h.k === 'quintos' ? 260 : 90), hits[ix + 1] ? hits[ix + 1].i : s.length);
    const ns = (s.slice(h.e, fin).match(/\b\d{5}\b|\b\d{2}\.\d{3}\b/g) || []).map(x => x.replace(/\D/g, ''));
    ns.forEach(n => meter(r, h.k, n));
  });
  return (r.gordo || r.quintos.length) ? r : null;
}

async function bajar(url) {
  const res = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const txt = await res.text();
  try { return { json: JSON.parse(txt) }; } catch { return { texto: txt }; }
}

const ctx = { id: '' };
const rellenar = u => u.replaceAll('{fecha}', fecha).replaceAll('{fechaISO}', fechaISO).replaceAll('{id}', ctx.id);

if (!cfg.fuentes?.length) {
  aviso('scripts/fuentes.json no tiene ninguna fuente: añade la dirección de Loterías.');
  process.exit(0);
}
if (cfg.buscarId?.url) {
  try {
    const { json } = await bajar(rellenar(cfg.buscarId.url));
    walk(json, '', o => { for (const k of cfg.buscarId.claves || []) if (!ctx.id && o[k] != null) ctx.id = String(o[k]); });
    console.log('Sorteo:', ctx.id || '(no encontrado)');
  } catch (e) { aviso('No se ha podido buscar el sorteo: ' + e.message); }
}

let mejor = null, fuente = '';
for (const f of cfg.fuentes) {
  const url = rellenar(typeof f === 'string' ? f : f.url);
  try {
    const d = await bajar(url);
    const r = d.json ? desdeJSON(d.json) : desdeTexto(d.texto);
    const peso = r ? (r.gordo ? 1 : 0) + (r.segundo ? 1 : 0) + (r.tercero ? 1 : 0) + r.cuartos.length + r.quintos.length + (r.pedrea.length ? 1 : 0) : 0;
    console.log(url, '→', peso ? `${peso} premios principales, ${r.pedrea.length} de pedrea` : 'sin premios');
    if (r && (!mejor || peso > mejor.peso)) { mejor = { ...r, peso }; fuente = new URL(url).hostname; }
  } catch (e) { aviso(url + ': ' + e.message); }
}

const anterior = JSON.parse(await readFile(new URL('resultados.json', raiz), 'utf8').catch(() => '{}'));
if (!mejor) { console.log('Todavía no hay resultados.'); process.exit(0); }
const { peso, ...r } = mejor;
r.cuartos = r.cuartos.slice(0, 2); r.quintos = r.quintos.slice(0, 8);
const principales = new Set([r.gordo, r.segundo, r.tercero, ...r.cuartos, ...r.quintos].filter(Boolean));
r.pedrea = r.pedrea.filter(n => !principales.has(n)).sort();
// Nunca perder datos que ya estaban: si una lectura trae menos, se queda lo anterior
for (const k of ['gordo', 'segundo', 'tercero']) if (!r[k] && anterior[k]) r[k] = anterior[k];
for (const k of ['cuartos', 'quintos', 'pedrea']) if ((anterior[k] || []).length > r[k].length) r[k] = anterior[k];
const completo = r.gordo && r.segundo && r.tercero && r.cuartos.length === 2 && r.quintos.length === 8;
const nuevo = { estado: completo ? 'completo' : 'parcial', sorteo: fechaISO, actualizado: anterior.actualizado, fuente, ...r };
const igual = JSON.stringify({ ...nuevo, actualizado: 0 }) === JSON.stringify({ ...anterior, actualizado: 0 });
if (igual) { console.log('Sin cambios.'); process.exit(0); }
nuevo.actualizado = new Date().toISOString();
await writeFile(new URL('resultados.json', raiz), JSON.stringify(nuevo, null, 2) + '\n');
console.log('resultados.json actualizado:', nuevo.estado);
