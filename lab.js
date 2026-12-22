'use strict';
(() => {
const PROBE = new URL('favicon.svg', document.currentScript.src).href;
/* Laboratorio y métricas. Todo corre en el navegador: la Central Lapacho, sus
   datos y sus fallas son inventados. Lo único real son los tiempos que tarda
   quien juega y la medición de "Este sitio". */

/* ---------- Estado ---------- */
const SVC = {
  calls: { name: t('Llamadas', 'Calls'), label: t('Llamadas conectadas', 'Calls connected'), base: 94, noise: 1.6, limit: 85, below: true, max: 100, unit: '%', d: 1 },
  pays: { name: t('Pagos', 'Payments'), label: t('Pagos aprobados', 'Payments approved'), base: 97, noise: 1, limit: 90, below: true, max: 100, unit: '%', d: 1 },
  net: { name: t('Red', 'Network'), label: t('Paquetes perdidos', 'Packet loss'), base: 0.3, noise: 0.3, limit: 3, below: false, max: 45, unit: '%', d: 1 },
  db: { name: t('Base de datos', 'Database'), label: t('Respuesta de la base', 'Database response'), base: 46, noise: 9, limit: 500, below: false, max: 2600, unit: 'ms', d: 0 }
};
const KEYS = Object.keys(SVC);
const PTS = 300; // cinco minutos, un punto por segundo
const hist = {};
const lab = { inc: null, reports: [], down: 0 };
const noise = (s) => (Math.random() - 0.5) * 2 * s.noise;
const clamp = (v, s) => Math.max(0, Math.min(s.max, v));
KEYS.forEach((k) => { hist[k] = Array.from({ length: PTS }, () => clamp(SVC[k].base + noise(SVC[k]), SVC[k])); });
const now = (k) => hist[k][hist[k].length - 1];
const out = (k, v = now(k)) => (SVC[k].below ? v < SVC[k].limit : v > SVC[k].limit);
const num = (n, d) => n.toLocaleString(EN ? 'en-US' : 'es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
const withUnit = (k, v = now(k)) => num(v, SVC[k].d) + (EN && SVC[k].unit === '%' ? '%' : ' ' + SVC[k].unit);
const clock = (d = new Date()) => d.toLocaleTimeString(EN ? 'en-GB' : 'es-AR', { hour12: false });
const live = (id) => lab.inc && !lab.inc.fixed && lab.inc.id === id;

// Series que solo se ven en el tablero
const more = { north: [97, 1.2], south: [97, 1.2], east: [97, 1.2], vol: [312, 14] };
Object.keys(more).forEach((k) => { const [b, n] = more[k]; hist[k] = Array.from({ length: PTS }, () => Math.min(k === 'vol' ? 999 : 100, b + (Math.random() - 0.5) * 2 * n)); });
const events = [];
function log(level, text) { events.push([clock(), level, text]); if (events.length > 60) events.shift(); }
log('info', t('tablero conectado', 'dashboard connected'));

/* ---------- Datos inventados ---------- */
const C = {
  time: t('hora', 'time'), gate: t('pasarela', 'gateway'), amount: t('monto', 'amount'), state: t('estado', 'status'), code: t('codigo', 'code'),
  route: t('ruta', 'route'), secs: t('segundos', 'seconds'), result: t('resultado', 'result'), name: t('nombre', 'name'), detail: t('detalle', 'detail')
};
const V = {
  north: t('norte', 'north'), south: t('sur', 'south'), east: t('este', 'east'), ok: t('aprobado', 'approved'), no: t('rechazado', 'declined'),
  up: t('conectada', 'connected'), miss: t('no_contesta', 'no_answer'), err: t('error_ruta', 'route_error')
};
const TBL = { pays: t('pagos', 'payments'), calls: t('llamadas', 'calls'), jobs: t('procesos', 'jobs') };
function tables() {
  const r = random(7);
  const at = (i) => clock(new Date(Date.now() - i * 41000)).slice(0, 5);
  const pays = [], calls = [];
  for (let i = 0; i < 60; i++) {
    const g = [V.north, V.south, V.east][i % 3];
    const bad = (live('pays') && g === V.south && i < 45) || r() < 0.03;
    pays.push({ id: 9060 - i, [C.time]: at(i), [C.gate]: g, [C.amount]: 1500 + Math.floor(r() * 90) * 250, [C.state]: bad ? V.no : V.ok, [C.code]: bad ? (live('pays') && g === V.south ? 503 : 402) : 200 });
    const rt = 'ABC'[i % 3];
    const k = r();
    const res = live('calls') && rt === 'B' && i < 45 ? V.err : k < 0.06 ? V.miss : V.up;
    calls.push({ id: 5060 - i, [C.time]: at(i), [C.route]: rt, [C.secs]: res === V.up ? 20 + Math.floor(r() * 300) : 0, [C.result]: res });
  }
  const stuck = live('db');
  const jobs = [
    [t('cierre_diario', 'daily_close'), stuck ? t('trabado', 'stuck') : 'ok', stuck ? 2460 : 95, stuck ? t('espera a reporte_semanal', 'waiting on weekly_report') : ''],
    [t('reporte_semanal', 'weekly_report'), stuck ? t('corriendo', 'running') : 'ok', stuck ? 7380 : 310, stuck ? t('bloquea la tabla pagos', 'locking the payments table') : ''],
    [t('envio_avisos', 'send_notices'), 'ok', 42, ''],
    [t('conciliacion', 'reconciliation'), 'ok', 128, '']
  ].map(([n, s, x, d], i) => ({ id: i + 1, [C.name]: n, [C.state]: s, [C.secs]: x, [C.detail]: d }));
  return { [TBL.pays]: pays, [TBL.calls]: calls, [TBL.jobs]: jobs };
}

/* ---------- SQL: un intérprete chico de SELECT ---------- */
function sql(text) {
  const src = text.trim().replace(/;\s*$/, '');
  if (!/^select\b/i.test(src)) throw new Error(t('Este usuario es de solo lectura: acá solo corre SELECT.', 'This user is read-only: only SELECT runs here.'));
  if (/\b(join|having|union|distinct)\b/i.test(src) || /\(\s*select\b/i.test(src)) throw new Error(t('Este intérprete no llega a JOIN, HAVING, UNION, DISTINCT ni subconsultas.', 'This interpreter doesn’t cover JOIN, HAVING, UNION, DISTINCT or subqueries.'));
  const m = src.match(/^select\s+([^]+?)\s+from\s+(\w+)(?:\s+where\s+([^]+?))?(?:\s+group\s+by\s+([^]+?))?(?:\s+order\s+by\s+([^]+?))?(?:\s+limit\s+(\d+))?$/i);
  if (!m) throw new Error(t('No entiendo la consulta. Forma: SELECT columnas FROM tabla WHERE ... GROUP BY ... ORDER BY ... LIMIT n', 'I can’t read that query. Shape: SELECT columns FROM table WHERE ... GROUP BY ... ORDER BY ... LIMIT n'));
  const all = tables();
  const tableName = m[2].toLowerCase();
  if (!Object.hasOwn(all, tableName)) throw new Error(t(`No existe la tabla ${m[2]}. Hay: `, `Table ${m[2]} doesn’t exist. Available: `) + Object.keys(all).join(', '));
  let rows = all[tableName];
  const cols = Object.keys(rows[0]);
  const col = (raw) => {
    const c = raw.trim().toLowerCase();
    if (!cols.includes(c)) throw new Error(t(`No existe la columna ${raw.trim()}. Hay: `, `Column ${raw.trim()} doesn’t exist. Available: `) + cols.join(', '));
    return c;
  };
  if (m[3]) {
    // Los textos entre comillas se apartan para que un AND adentro no corte la condición
    const strs = [];
    const where = m[3].replace(/'([^']*)'/g, (_, s) => `\u0001${strs.push(s) - 1}\u0001`);
    const val = (x) => {
      const q = x.trim().match(/^\u0001(\d+)\u0001$/);
      if (q) return strs[q[1]];
      if (x.trim() === '' || isNaN(x)) throw new Error(t(`El texto va entre comillas simples: '${x.trim()}'`, `Text goes in single quotes: '${x.trim()}'`));
      return Number(x);
    };
    const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
    const cond = (s) => {
      let c = s.match(/^\s*(\w+)\s+(not\s+)?in\s*\(([^)]*)\)\s*$/i);
      if (c) { const k = col(c[1]), list = c[3].split(',').map(val), neg = !!c[2]; return (r) => list.some((v) => same(r[k], v)) !== neg; }
      c = s.match(/^\s*(\w+)\s+(not\s+)?like\s+(\S+)\s*$/i);
      if (c) {
        const k = col(c[1]), neg = !!c[2];
        const re = new RegExp('^' + String(val(c[3])).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i');
        return (r) => re.test(r[k]) !== neg;
      }
      c = s.match(/^\s*(\w+)\s*(<>|!=|>=|<=|=|>|<)\s*(.+?)\s*$/);
      if (!c) throw new Error(t(`No entiendo la condición: ${s.trim()}`, `I can’t read this condition: ${s.trim()}`).replace(/\u0001(\d+)\u0001/g, (_, i) => `'${strs[i]}'`));
      const k = col(c[1]), v = val(c[3]);
      return { '=': (r) => same(r[k], v), '<>': (r) => !same(r[k], v), '!=': (r) => !same(r[k], v), '>': (r) => r[k] > v, '<': (r) => r[k] < v, '>=': (r) => r[k] >= v, '<=': (r) => r[k] <= v }[c[2]];
    };
    const ors = where.split(/\s+or\s+/i).map((o) => o.split(/\s+and\s+/i).map(cond));
    rows = rows.filter((r) => ors.some((ands) => ands.every((f) => f(r))));
  }
  const items = m[1].trim() === '*' ? cols.map((c) => ({ c, as: c })) : m[1].split(',').map((raw) => {
    const p = raw.trim().match(/^(?:(count|sum|avg|min|max)\s*\(\s*(\*|\w+)\s*\)|(\w+))(?:\s+as\s+(\w+))?$/i);
    if (!p) throw new Error(t(`No entiendo "${raw.trim()}" en el SELECT.`, `I can’t read "${raw.trim()}" in the SELECT.`));
    if (p[3]) return { c: col(p[3]), as: (p[4] || p[3]).toLowerCase() };
    const fn = p[1].toLowerCase();
    if (p[2] === '*' && fn !== 'count') throw new Error(`${fn.toUpperCase()}(*)?`);
    return { fn, c: p[2] === '*' ? '*' : col(p[2]), as: (p[4] || fn).toLowerCase() };
  });
  const group = m[4] ? m[4].split(',').map(col) : null;
  let res;
  if (group || items.some((i) => i.fn)) {
    const loose = items.find((i) => !i.fn && !(group || []).includes(i.c));
    if (loose) throw new Error(t(`Falta ${loose.c} en el GROUP BY.`, `${loose.c} is missing from GROUP BY.`));
    const groups = new Map();
    if (!group) groups.set('', rows);
    else rows.forEach((r) => { const k = JSON.stringify(group.map((g) => r[g])); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    const agg = (fn, rs, c) => {
      if (fn === 'count') return rs.length;
      if (!rs.length) return null;
      const v = rs.map((r) => r[c]);
      if (fn === 'min' || fn === 'max') return v.reduce((a, b) => ((fn === 'min' ? b < a : b > a) ? b : a));
      if (typeof v[0] !== 'number') throw new Error(t(`${fn.toUpperCase()} necesita una columna numérica.`, `${fn.toUpperCase()} needs a numeric column.`));
      const s = v.reduce((a, b) => a + b, 0);
      return fn === 'sum' ? s : Math.round((s / v.length) * 100) / 100;
    };
    res = [...groups.values()].map((rs) => ({ src: rs[0] || {}, row: items.map((i) => (i.fn ? agg(i.fn, rs, i.c) : rs[0][i.c])) }));
  } else res = rows.map((r) => ({ src: r, row: items.map((i) => r[i.c]) }));
  if (m[5]) {
    const o = m[5].split(',').map((raw) => {
      const p = raw.trim().match(/^(\w+)(?:\s+(asc|desc))?$/i);
      if (!p) throw new Error(t('En ORDER BY va el nombre o el alias de una columna.', 'ORDER BY takes a column name or alias.'));
      const i = items.findIndex((x) => x.as === p[1].toLowerCase());
      const c = i < 0 ? col(p[1]) : null;
      return { get: (x) => (i < 0 ? x.src[c] : x.row[i]), s: /desc/i.test(p[2] || '') ? -1 : 1 };
    });
    res.sort((a, b) => { for (const k of o) { const x = k.get(a), y = k.get(b); if (x !== y) return (x > y ? 1 : -1) * k.s; } return 0; });
  }
  if (m[6]) res = res.slice(0, Number(m[6]));
  return { cols: items.map((i) => i.as), rows: res.map((x) => x.row) };
}
function asText({ cols, rows }) {
  const w = cols.map((c, i) => Math.max(c.length, ...rows.map((r) => String(r[i] ?? '').length)));
  const line = (r) => r.map((x, i) => String(x ?? '').padEnd(w[i])).join('  ').trimEnd();
  return [line(cols), line(w.map((n) => '-'.repeat(n))), ...rows.map(line)].join('\n');
}

/* ---------- Servicios de prueba ---------- */
const P = {
  pay: (g) => t(`/pagos/${g}/estado`, `/payments/${g}/status`), test: t('/pagos/prueba', '/payments/test'), routes: t('/llamadas/rutas', '/calls/routes'),
  sites: t('/red/sedes', '/network/sites'), job: t('/procesos/cierre', '/jobs/close'), run: t('/procesos/cierre/ejecutar', '/jobs/close/run')
};
const wait = (a, b) => Math.round(a + Math.random() * (b - a));
const payState = (g) => () => (live('pays') && g === V.south
  ? { code: 503, ms: wait(2900, 3200), body: { [C.gate]: g, error: t('servicio no disponible', 'service unavailable') } }
  : { code: 200, ms: wait(70, 160), body: { [C.gate]: g, [C.state]: t('operativa', 'up') } });
const API = [
  { m: 'GET', p: P.pay(V.north), run: payState(V.north), test: [t('la pasarela está operativa', 'the gateway is up'), (b) => b[C.state] === t('operativa', 'up')] },
  { m: 'GET', p: P.pay(V.south), run: payState(V.south), test: [t('la pasarela está operativa', 'the gateway is up'), (b) => b[C.state] === t('operativa', 'up')] },
  { m: 'POST', p: P.test, send: { [C.amount]: 1, [C.gate]: V.south }, test: [t('el pago de prueba se aprueba', 'the test payment is approved'), (b) => b[C.state] === V.ok],
    run: () => (live('pays') ? { code: 503, ms: wait(2900, 3200), body: { [C.state]: V.no, [C.gate]: V.south } } : { code: 200, ms: wait(180, 420), body: { [C.state]: V.ok, [C.gate]: V.south, id: 9061 } }) },
  { m: 'GET', p: P.routes, test: [t('ninguna ruta tiene errores', 'no route has errors'), (b) => Object.values(b).every((x) => x[t('errores', 'errors')] === 0)],
    run: () => ({ code: 200, ms: wait(60, 140), body: Object.fromEntries(['A', 'B', 'C'].map((x) => [x, { [t('canales_libres', 'free_channels')]: x === 'B' && live('calls') ? 0 : wait(18, 30), [t('errores', 'errors')]: x === 'B' && live('calls') ? 15 : 0 }])) }) },
  { m: 'GET', p: P.sites, test: [t('todas las sedes responden', 'every site responds'), (b) => Object.values(b).every((x) => x === 'ok')],
    run: () => ({ code: 200, ms: live('net') ? wait(900, 1400) : wait(50, 120), body: { [t('sede-1', 'site-1')]: 'ok', [t('sede-2', 'site-2')]: live('net') ? t('intermitente', 'flapping') : 'ok', [t('sede-3', 'site-3')]: 'ok' } }) },
  { m: 'GET', p: P.job, test: [t('el cierre terminó bien', 'the daily close finished'), (b) => b[C.state] === 'ok'],
    run: () => ({ code: 200, ms: live('db') ? wait(1900, 2400) : wait(60, 150), body: live('db') ? { [C.state]: t('trabado', 'stuck'), [t('espera_a', 'waiting_on')]: t('reporte_semanal', 'weekly_report') } : { [C.state]: 'ok', [C.secs]: 95 } }) },
  { m: 'POST', p: P.run, send: { [t('fecha', 'date')]: t('hoy', 'today') }, test: [t('el proceso arranca', 'the job starts'), (b) => b[C.state] === t('iniciado', 'started')],
    run: () => (live('db') ? { code: 409, ms: wait(1900, 2400), body: { error: t('ya hay un cierre en curso', 'a close is already in progress') } } : { code: 202, ms: wait(90, 200), body: { [C.state]: t('iniciado', 'started') } }) }
];
function check3(req, res) {
  return [
    [t('responde con un código 2xx', 'returns a 2xx code'), res.code >= 200 && res.code < 300],
    [t('tarda menos de 800 ms', 'takes under 800 ms'), res.ms < 800],
    [req.test[0], !!req.test[1](res.body)]
  ];
}

/* ---------- Comandos (los usan la consola y los pasos del incidente) ---------- */
const HOSTS = [1, 2, 3].map((n) => t('sede-', 'site-') + n);
const CMD = { help: t('ayuda', 'help'), status: t('estado', 'status'), fail: t('falla', 'fail'), report: t('informe', 'report'), clear: t('limpiar', 'clear') };
function exec(line) {
  const [raw, ...rest] = line.trim().split(/\s+/);
  const cmd = raw.toLowerCase();
  const arg = rest.join(' ');
  if (cmd === 'select') return exec('sql ' + line);
  if (cmd === CMD.help || cmd === 'help') return [
    [CMD.status, t('cómo están los cuatro servicios', 'how the four services are doing')],
    [`ping ${HOSTS[1]}`, t('mide si una sede responde', 'checks whether a site responds')],
    [`traceroute ${HOSTS[1]}`, t('muestra en qué tramo se corta', 'shows where the path breaks')],
    [`sql SELECT * FROM ${TBL.jobs}`, t('consulta los datos', 'queries the data')],
    [`get ${P.pay(V.south)}`, t('prueba un servicio', 'tests a service')],
    [`post ${P.run}`, t('corre un proceso', 'runs a job')],
    [`${CMD.fail} ${INC.map((i) => i.word).join(' | ')}`, t('provoca un incidente', 'triggers an incident')],
    [CMD.report, t('abre el último informe', 'opens the latest report')],
    [CMD.clear, t('borra la pantalla', 'clears the screen')]
  ].map(([a, b]) => `${a}\n    ${b}`).join('\n');
  if (cmd === CMD.status) return KEYS.map((k) => `${SVC[k].label.padEnd(24)}${withUnit(k).padStart(10)}   ${out(k) ? t('FUERA DE RANGO', 'OUT OF RANGE') : 'ok'}`).join('\n');
  if (cmd === 'ping' || cmd === 'traceroute') {
    const h = arg.toLowerCase();
    if (!HOSTS.includes(h)) throw new Error(t('Sedes: ', 'Sites: ') + HOSTS.join(', '));
    const n = HOSTS.indexOf(h) + 1;
    const bad = live('net') && n === 2;
    if (cmd === 'ping') {
      const lost = [2, 3, 6, 9];
      const lines = Array.from({ length: 10 }, (_, i) => (bad && lost.includes(i) ? null : wait(11, bad ? 240 : 19)));
      const okd = lines.filter(Boolean);
      return lines.slice(0, 5).map((x, i) => (x ? `${i + 1}  ${h}  ${x} ms` : `${i + 1}  ${t('sin respuesta', 'no reply')}`)).join('\n')
        + `\n...\n${t('enviados', 'sent')} 10, ${t('recibidos', 'received')} ${okd.length}, ${t('perdidos', 'lost')} ${(10 - okd.length) * 10}%`;
    }
    return [`1  ${t('router de la central', 'main office router')}   1 ms`, `2  ${t('proveedor, nodo local', 'provider, local node')}   6 ms`,
      bad ? `3  ${t('proveedor, enlace principal', 'provider, main link')}   * * *` : `3  ${t('proveedor, enlace principal', 'provider, main link')}   9 ms`,
      bad ? t('La ruta se corta en el enlace principal del proveedor.', 'The path breaks at the provider’s main link.') : `4  ${h}   13 ms`].join('\n');
  }
  if (cmd === 'sql') {
    const r = sql(arg);
    return asText({ cols: r.cols, rows: r.rows.slice(0, 15) }) + '\n' + rowCount(r.rows.length) + (r.rows.length > 15 ? t(', se muestran 15', ', showing 15') : '');
  }
  if (cmd === 'get' || cmd === 'post') {
    const req = API.find((a) => a.m === cmd.toUpperCase() && a.p === arg.toLowerCase());
    if (!req) return `404 Not Found\n${t('Rutas:', 'Paths:')}\n` + API.map((a) => `  ${a.m.toLowerCase()} ${a.p}`).join('\n');
    const r = req.run();
    return `${r.code}  ${r.ms} ms\n${JSON.stringify(r.body, null, 2)}`;
  }
  if (cmd === CMD.fail) {
    const i = INC.find((x) => x.word === arg.toLowerCase());
    if (!i) throw new Error(`${CMD.fail} ${INC.map((x) => x.word).join(' | ')}`);
    if (lab.inc) throw new Error(t('Ya hay un incidente en curso.', 'There’s already an incident in progress.'));
    start(i.id);
    return t('Falla provocada. La alerta salta cuando la métrica cruza el límite.', 'Failure triggered. The alert fires when the metric crosses its limit.');
  }
  if (cmd === CMD.report) {
    if (!lab.reports.length) throw new Error(t('Todavía no hay informes. Resolvé un incidente primero.', 'No reports yet. Resolve an incident first.'));
    openReport(lab.reports.length - 1);
    return t('Informe abierto.', 'Report opened.');
  }
  throw new Error(t(`No conozco "${raw}". Escribí ayuda.`, `I don’t know "${raw}". Type help.`));
}
const rowCount = (n) => `${n} ${n === 1 ? t('fila', 'row') : t('filas', 'rows')}`;

/* ---------- Incidentes ---------- */
const INC = [
  {
    id: 'pays', word: t('pagos', 'payments'), sev: 1, svc: 'pays', hit: { pays: 66 },
    name: t('Los pagos se rechazan', 'Payments are being declined'),
    intro: t('Una de las tres pasarelas deja de responder.', 'One of the three gateways stops responding.'),
    steps: [
      [t('Ver si fallan todas las pasarelas o una', 'See whether every gateway is failing or just one'), `sql SELECT ${C.gate}, ${C.state}, COUNT(*) AS ${t('total', 'total')} FROM ${TBL.pays} GROUP BY ${C.gate}, ${C.state} ORDER BY ${C.gate}`],
      [t('Confirmarlo contra el servicio', 'Confirm it against the service'), `get ${P.pay(V.south)}`],
      [t('Comprobar que las otras pueden recibir más', 'Check the others can take more'), `get ${P.pay(V.north)}`]
    ],
    ask: [
      t('Reintentar todos los pagos rechazados', 'Retry every declined payment'),
      t('Desviar los pagos nuevos a las pasarelas sanas y avisar al proveedor', 'Send new payments to the healthy gateways and notify the provider'),
      t('Reiniciar la base de datos', 'Restart the database')
    ],
    right: 1,
    no: { 0: t('Van a chocar contra la misma pasarela caída, y alguno se puede cobrar dos veces.', 'They’ll hit the same dead gateway, and some could be charged twice.'), 2: t('La base responde bien. Reiniciarla cortaría también los pagos que sí entran.', 'The database is fine. Restarting it would also cut off the payments that work.') },
    cause: t('La pasarela Sur respondía 503. Norte y Este funcionaban normal.', 'The South gateway was returning 503. North and East were working.'),
    after: [t('Agregar un desvío automático cuando una pasarela falla seguido', 'Add automatic failover when a gateway keeps failing'), t('Revisar uno por uno los pagos rechazados antes de reintentar', 'Review each declined payment before retrying')]
  },
  {
    id: 'calls', word: t('llamadas', 'calls'), sev: 1, svc: 'calls', hit: { calls: 63 },
    name: t('Las llamadas no conectan', 'Calls aren’t connecting'),
    intro: t('Una ruta de salida se queda sin canales.', 'One outbound route runs out of channels.'),
    steps: [
      [t('Comparar los resultados por ruta', 'Compare results by route'), `sql SELECT ${C.route}, ${C.result}, COUNT(*) AS total FROM ${TBL.calls} GROUP BY ${C.route}, ${C.result} ORDER BY ${C.route}`],
      [t('Mirar los canales libres', 'Look at free channels'), `get ${P.routes}`],
      [t('Descartar un problema de red', 'Rule out a network problem'), `ping ${HOSTS[0]}`]
    ],
    ask: [
      t('Sacar la ruta B y repartir las llamadas entre A y C', 'Take route B out and split calls between A and C'),
      t('Pedirles a los operadores que vuelvan a marcar', 'Ask the operators to dial again'),
      t('Reiniciar los equipos de la sede', 'Restart the site’s equipment')
    ],
    right: 0,
    no: { 1: t('Volver a marcar suma llamadas a una ruta que ya no tiene lugar.', 'Dialing again adds calls to a route that’s already full.'), 2: t('El ping salió limpio. El problema no está en la sede.', 'The ping came back clean. The problem isn’t at the site.') },
    cause: t('La ruta B se quedó sin canales libres y rechazaba cada llamada nueva.', 'Route B ran out of free channels and rejected every new call.'),
    after: [t('Avisar cuando queden menos de cinco canales libres en una ruta', 'Alert when a route has fewer than five free channels'), t('Definir por escrito cómo se reparten las llamadas si una ruta falla', 'Write down how calls are split when a route fails')]
  },
  {
    id: 'net', word: t('red', 'network'), sev: 2, svc: 'net', hit: { net: 38, calls: 80 },
    name: t('Una sede pierde la conexión', 'A site loses its connection'),
    intro: t('El enlace de una sede se corta a cada rato y las llamadas lo sienten.', 'A site’s link keeps dropping, and calls suffer for it.'),
    steps: [
      [t('Medir la pérdida hacia la sede', 'Measure loss to the site'), `ping ${HOSTS[1]}`],
      [t('Compararla con otra sede', 'Compare with another site'), `ping ${HOSTS[0]}`],
      [t('Ubicar en qué tramo se corta', 'Find where the path breaks'), `traceroute ${HOSTS[1]}`]
    ],
    ask: [
      t('Esperar a que el enlace se estabilice', 'Wait for the link to settle'),
      t('Cambiar las claves de los usuarios de la sede', 'Reset the site’s user passwords'),
      t('Pasar la sede al enlace de respaldo y abrir un reclamo con la traza', 'Move the site to the backup link and open a ticket with the trace')
    ],
    right: 2,
    no: { 0: t('Ya pasó el límite y está afectando llamadas. Esperar solo suma minutos.', 'It’s past the limit and hurting calls. Waiting only adds minutes.'), 1: t('Los usuarios entran bien. Lo que se corta es el enlace.', 'Users can log in fine. It’s the link that drops.') },
    cause: t('El enlace principal del proveedor hacia la sede 2 perdía paquetes.', 'The provider’s main link to site 2 was dropping packets.'),
    after: [t('Probar el enlace de respaldo una vez por mes', 'Test the backup link once a month'), t('Guardar una traza de cuando todo anda bien, para poder comparar', 'Keep a trace from a good day to compare against')]
  },
  {
    id: 'db', word: t('proceso', 'job'), sev: 2, svc: 'db', hit: { db: 2100, pays: 92.5 },
    name: t('El cierre del día no termina', 'The daily close won’t finish'),
    intro: t('Un proceso queda trabado y la base responde cada vez más lento.', 'A job gets stuck and the database slows to a crawl.'),
    steps: [
      [t('Buscar qué proceso no está bien', 'Find which job isn’t healthy'), `sql SELECT ${C.name}, ${C.state}, ${C.secs}, ${C.detail} FROM ${TBL.jobs} WHERE ${C.state} <> 'ok'`],
      [t('Consultar el estado del cierre', 'Check the close’s status'), `get ${P.job}`],
      [t('Intentar correrlo de nuevo', 'Try running it again'), `post ${P.run}`]
    ],
    ask: [
      t('Mandar a correr el cierre varias veces más', 'Run the close several more times'),
      t('Avisar al dueño del reporte, frenarlo y volver a correr el cierre', 'Tell the report’s owner, stop it and run the close again'),
      t('Borrar la tabla de pagos y cargarla de nuevo', 'Drop the payments table and reload it')
    ],
    right: 1,
    no: { 0: t('Ya viste el 409: hay un cierre esperando. Sumar otros empeora la fila.', 'You saw the 409: one close is already waiting. More of them just lengthen the queue.'), 2: t('Eso convierte una demora en una pérdida de datos.', 'That turns a delay into data loss.') },
    cause: t('El reporte semanal tenía bloqueada la tabla de pagos y el cierre quedó esperando.', 'The weekly report was locking the payments table and the close was left waiting.'),
    after: [t('Mover el reporte semanal a un horario sin cierres', 'Move the weekly report away from the close'), t('Avisar si un proceso tarda el triple de lo normal', 'Alert when a job takes three times longer than usual')]
  }
];
const incOf = (x) => INC.find((i) => i.id === x.id);

function start(id, auto) {
  if (lab.inc) return;
  resetGame();
  lab.inc = { id, auto: !!auto, t0: Date.now(), detected: 0, taken: 0, fixed: 0, step: 0, over: 0, good: 0, wait: 0, wrong: 0, note: '', log: [], line: [[0, t('Se provoca la falla', 'The failure is triggered')]] };
  document.body.classList.add('incident');
  changed();
  const w = labUI.body.querySelector('.work'); // en el celular el panel queda debajo de la lista
  if (tab === 0 && w.getBoundingClientRect().top > innerHeight * 0.6) w.scrollIntoView({ block: 'start' });
}
const since = () => Date.now() - lab.inc.t0;
function mark(text) { lab.inc.line.push([since(), text]); }
function take() {
  const x = lab.inc;
  if (!x || !x.detected || x.taken) return;
  x.taken = Date.now();
  mark(t('Alguien toma el caso', 'Someone takes the case'));
  log('warn', t('caso tomado', 'case acknowledged'));
  toast('');
  changed();
}
function nextStep() {
  const x = lab.inc;
  const [title, cmd] = incOf(x).steps[x.step];
  const text = exec(cmd);
  x.log.push([cmd, text]);
  print(cmd, text);
  mark(title);
  x.step++;
  changed();
}
function choose(i) {
  const x = lab.inc, d = incOf(x);
  if (i !== d.right) {
    x.wrong++;
    x.note = d.no[i];
    mark(t('Se descarta: ', 'Ruled out: ') + d.ask[i].charAt(0).toLowerCase() + d.ask[i].slice(1));
  } else {
    x.fixed = Date.now();
    x.note = '';
    mark(d.ask[i]);
    log('warn', d.ask[i]);
  }
  changed();
}
function close() {
  const x = lab.inc;
  mark(t('Las métricas vuelven a su rango', 'Metrics are back in range'));
  const end = Date.now();
  log('ok', `${incOf(x).name}: ${t('resuelto', 'resolved')}`);
  lab.down += end - x.t0;
  lab.reports.push({ ...x, end, day: new Date(x.t0) });
  lab.inc = null;
  document.body.classList.remove('incident');
  const n = lab.reports.length - 1;
  print('', t(`Incidente cerrado en ${sec(end - x.t0)} s.`, `Incident closed in ${sec(end - x.t0)} s.`));
  toast('ok', t('Resuelto', 'Resolved'), `${incOf(x).name}. ${t('Duró', 'It lasted')} ${sec(end - x.t0)} s.`, t('Ver el informe', 'See the report'), () => { toast(''); openReport(n); });
  changed();
}

let beat = 0;
function tick() {
  const x = lab.inc;
  const hit = x && !x.fixed ? incOf(x).hit : {};
  KEYS.forEach((k) => {
    const s = SVC[k], goal = hit[k] ?? s.base;
    hist[k].push(clamp(now(k) + (goal - now(k)) * 0.45 + noise(s) * 0.8, s));
    hist[k].shift();
  });
  Object.keys(more).forEach((k) => {
    const [b, n] = more[k], goal = k === 'south' && live('pays') ? 6 : k === 'vol' && live('calls') ? 190 : b, a = hist[k];
    a.push(Math.max(0, Math.min(k === 'vol' ? 999 : 100, a[a.length - 1] + (goal - a[a.length - 1]) * 0.45 + (Math.random() - 0.5) * 1.6 * n)));
    a.shift();
  });
  if (++beat % 7 === 0) log('info', [
    `${t('llamadas por minuto', 'calls per minute')}: ${num(hist.vol[PTS - 1], 0)}`,
    `${HOSTS[beat % 3]}: ${t('chequeo de red', 'network check')} ${live('net') && beat % 3 === 1 ? t('con pérdida', 'losing packets') : 'ok'}`,
    `${t('base de datos', 'database')}: ${withUnit('db')}`][beat % 3]);
  if (x) {
    const svc = incOf(x).svc;
    if (!x.detected) {
      x.over = out(svc) ? x.over + 1 : 0;
      if (x.over >= 2) { // la regla: dos segundos seguidos fuera de rango
        x.detected = Date.now();
        mark(t('Salta la alerta', 'The alert fires'));
        log('error', `P${incOf(x).sev} ${incOf(x).name}`);
        const text = `${SVC[svc].label}: ${withUnit(svc)}`;
        print('', `${t('ALERTA', 'ALERT')} P${incOf(x).sev}  ${text}`);
        toast('bad', `${t('Alerta', 'Alert')} P${incOf(x).sev}`, `${incOf(x).name}. ${text}.`, t('Tomar el caso', 'Take the case'), () => { take(); tab = 0; location.hash = 'laboratorio'; renderLab(true); });
        changed();
      }
    } else if (x.fixed) {
      x.good = KEYS.some((k) => out(k)) ? 0 : x.good + 1;
      if (x.good >= 3) close();
    } else if (x.auto && ++x.wait % 2 === 0) {
      if (!x.taken) take();
      else if (x.step < incOf(x).steps.length) nextStep();
      else choose(incOf(x).right);
    }
  }
  sync();
  paint();
}
// Con la alerta, en la ciudad un edificio se queda sin luz y la gente sale corriendo
const sync = () => sceneAlarm(!!lab.inc && !!lab.inc.detected, lab.inc ? INC.findIndex((i) => i.id === lab.inc.id) : 0);

/* ---------- Avisos flotantes ---------- */
const toasts = el('div', { className: 'toasts' });
toasts.setAttribute('role', 'status');
document.body.append(toasts);
function toast(kind, title, text, action, fn) {
  if (!kind) { toasts.replaceChildren(); return; }
  const go = el('button', { type: 'button', className: 'link', textContent: action });
  go.addEventListener('click', fn);
  const x = el('button', { type: 'button', className: 'x', textContent: '×' });
  x.setAttribute('aria-label', t('Cerrar aviso', 'Dismiss'));
  x.addEventListener('click', () => toast(''));
  toasts.replaceChildren(el('div', { className: 'toast ' + kind }, x, el('strong', { textContent: title }), el('p', { textContent: text }), go));
}

/* ---------- Informe ---------- */
const dlg = el('dialog', { className: 'report' });
document.body.append(dlg);
let shown = 0;
const reportName = (r) => `INC-${String(lab.reports.indexOf(r) + 1).padStart(2, '0')}`;
function facts(r) {
  return [
    [t('Detección (MTTD)', 'Detection (MTTD)'), sec(r.detected - r.t0) + ' s'],
    [t('Hasta tomar el caso', 'Time to acknowledge'), sec(r.taken - r.detected) + ' s'],
    [t('Resolución (MTTR)', 'Resolution (MTTR)'), sec(r.end - r.t0) + ' s']
  ];
}
const FICTION = t('Simulacro. La central, los datos y la falla son inventados; los tiempos son los de esta sesión.', 'Drill. The call center, the data and the failure are made up; the times are from this session.');
function openReport(n) {
  shown = n;
  const r = lab.reports[n], d = incOf(r);
  const save = el('button', { type: 'button', className: 'btn', textContent: t('Descargar', 'Download') });
  save.addEventListener('click', () => {
    const lines = [`${reportName(r)}  ${d.name}  (P${d.sev})`, r.day.toLocaleString(EN ? 'en-GB' : 'es-AR'), '', FICTION, '',
      ...facts(r).map((f) => f.join(': ')), '', t('LÍNEA DE TIEMPO', 'TIMELINE'), ...r.line.map(([ms, s]) => `+${sec(ms)} s  ${s}`), '',
      t('CAUSA', 'CAUSE'), d.cause, '', t('PARA QUE NO SE REPITA', 'TO PREVENT A REPEAT'), ...d.after.map((a) => '- ' + a)];
    const a = el('a', { href: URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/plain' })), download: `${reportName(r)}.txt` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const shut = el('button', { type: 'button', className: 'link', textContent: t('Cerrar', 'Close') });
  shut.addEventListener('click', () => dlg.close());
  const h = el('h2', { textContent: d.name, id: 'reportTitle', tabIndex: -1 });
  dlg.setAttribute('aria-labelledby', 'reportTitle');
  dlg.replaceChildren(
    el('p', { textContent: `${reportName(r)}, P${d.sev}` + (r.auto ? t(', resuelto en automático', ', resolved automatically') : '') }), h,
    el('dl', { className: 'nums' }, ...facts(r).map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))),
    el('h3', { textContent: t('Línea de tiempo', 'Timeline') }),
    el('ol', { className: 'line' }, ...r.line.map(([ms, s]) => el('li', {}, el('span', { textContent: `+${sec(ms)} s` }), ' ' + s))),
    el('h3', { textContent: t('Causa', 'Cause') }), el('p', { textContent: d.cause }),
    el('h3', { textContent: t('Para que no se repita', 'To prevent a repeat') }), el('ul', { className: 'dots' }, ...d.after.map((a) => el('li', { textContent: a }))),
    el('p', { className: 'small', textContent: FICTION + (lab.reports.length > 1 ? t(' Con las flechas ← → pasás de un informe a otro.', ' Use the ← → keys to move between reports.') : '') }),
    el('p', { className: 'actions' }, save, shut));
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  h.focus();
}
dlg.addEventListener('keydown', (e) => {
  const n = shown + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
  if (n !== shown && lab.reports[n]) openReport(n);
});
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

/* ---------- Piezas de pantalla ---------- */
function tabset(box, names, onPick) {
  const bar = el('div', { className: 'cases' });
  const body = el('div', { className: 'panel' });
  names.forEach((n, i) => {
    const b = el('button', { type: 'button', textContent: n });
    b.addEventListener('click', () => onPick(i));
    bar.append(b);
  });
  box.replaceChildren(bar, body);
  return { body, set: (i) => [...bar.children].forEach((b, j) => b.setAttribute('aria-pressed', i === j)) };
}
const button = (cls, text, fn, props = {}) => {
  const b = el('button', { type: 'button', className: cls, textContent: text, ...props });
  b.addEventListener('click', fn);
  return b;
};
function dataTable(r) {
  return el('div', { className: 'scroll', tabIndex: 0 }, el('table', {},
    el('thead', {}, el('tr', {}, ...r.cols.map((c) => el('th', { textContent: c, scope: 'col' })))),
    el('tbody', {}, ...r.rows.map((row) => el('tr', {}, ...row.map((v) => el('td', { textContent: v ?? '' })))))));
}

/* ---------- Laboratorio ---------- */
let tab = 0;
const labUI = tabset($('lab'), [t('Incidentes', 'Incidents'), t('Pruebas de API', 'API tests'), 'SQL', t('Consola', 'Console'), t('Decisiones', 'Decisions')], (i) => { tab = i; renderLab(); });
const LAB = [viewIncidents, viewApi, viewSql, viewConsole, () => viewCase(0)];
function renderLab(focus) {
  labUI.set(tab);
  LAB[tab]();
  if (focus) { const b = labUI.body.querySelector('.work .btn'); if (b) b.focus(); }
}
function changed() {
  if (tab === 0) {
    const had = labUI.body.contains(document.activeElement);
    viewIncidents();
    if (had) (labUI.body.querySelector('.work .btn, .work .opts2 button') || labUI.body.querySelector('.work')).focus({ preventScroll: true });
  }
  paint();
}

function viewIncidents() {
  const x = lab.inc;
  const list = el('ul', { className: 'pick' }, ...INC.map((d) => {
    const b = button('', '', () => start(d.id), { disabled: !!x });
    b.append(el('strong', { textContent: d.name }), el('em', { textContent: 'P' + d.sev }), el('span', { textContent: d.intro }));
    if (x && x.id === d.id) b.setAttribute('aria-current', 'true');
    return el('li', {}, b);
  }));
  const work = el('div', { className: 'work', tabIndex: -1 });
  if (!x) {
    work.append(el('h3', { textContent: t('Elegí una falla y resolvela', 'Pick a failure and resolve it') }),
      el('p', { textContent: t('La métrica empieza a caer, salta la alerta y el reloj corre hasta que la arregles. Al final queda un informe con tus tiempos.', 'The metric starts to fall, the alert fires and the clock runs until you fix it. At the end you get a report with your times.') }),
      button('btn', t('Verlo en automático', 'Watch it run itself'), () => start(INC[lab.reports.length % INC.length].id, true)));
    if (lab.reports.length) work.append(el('h3', { textContent: t('Informes de esta sesión', 'Reports from this session') }),
      el('ul', { className: 'past' }, ...lab.reports.map((r, i) => el('li', {}, button('link', `${reportName(r)}: ${incOf(r).name}`, () => openReport(i)), ` ${sec(r.end - r.t0)} s`))));
  } else {
    const d = incOf(x);
    const phase = !x.detected ? t('La falla ya está adentro. Esperando la alerta.', 'The failure is in. Waiting for the alert.')
      : !x.taken ? t('Saltó la alerta. Falta que alguien tome el caso.', 'The alert fired. Someone needs to take the case.')
      : x.fixed ? t('Arreglo aplicado. Comprobando que las métricas vuelvan.', 'Fix applied. Checking that metrics recover.')
      : x.step < d.steps.length ? t('Primero la evidencia, después el arreglo.', 'Evidence first, then the fix.')
      : t('Con lo que viste, ¿qué hacés?', 'Given what you saw, what do you do?');
    work.append(el('div', { className: 'head' }, el('h3', { textContent: phase }), el('output', { className: 'clock', id: 'incClock' })));
    if (x.detected && !x.taken && !x.auto) work.append(button('btn', t('Tomar el caso', 'Take the case'), take));
    if (x.taken) {
      work.append(el('ol', { className: 'steps' }, ...d.steps.slice(0, x.step + (x.fixed ? 0 : 1)).map(([title, cmd], i) => {
        const li = el('li', { className: i < x.step ? 'done' : '' }, el('strong', { textContent: title }), el('code', { textContent: cmd }));
        if (i === x.step && !x.auto) li.append(button('btn', t('Ejecutar', 'Run'), nextStep));
        if (i === x.step - 1) li.append(el('pre', { textContent: x.log[i][1], tabIndex: 0 }));
        return li;
      })));
      if (x.step === d.steps.length && !x.fixed && !x.auto) {
        work.append(el('div', { className: 'opts2' }, ...d.ask.map((a, i) => button('', a, () => choose(i)))));
        if (x.note) work.append(el('p', { className: 'warn', textContent: x.note }));
      }
    }
  }
  labUI.body.replaceChildren(el('div', { className: 'split' }, list, work));
}

let picked = 1;
function viewApi() {
  const right = el('div', { className: 'work' });
  const list = el('ul', { className: 'pick thin' }, ...API.map((a, i) => {
    const b = button('', '', () => { picked = i; viewApi(); labUI.body.querySelectorAll('.pick button')[i].focus(); });
    b.append(el('em', { textContent: a.m }), el('strong', { textContent: a.p }));
    if (i === picked) b.setAttribute('aria-current', 'true');
    return el('li', {}, b);
  }));
  const a = API[picked];
  const result = el('div', { className: 'result' });
  result.setAttribute('role', 'status');
  const busy = (on) => right.querySelectorAll('button').forEach((b) => { b.disabled = on; });
  const later = (ms) => new Promise((r) => setTimeout(r, ms));
  const send = button('btn', t('Enviar', 'Send'), async () => {
    busy(true);
    result.replaceChildren(el('p', { className: 'soft', textContent: t('Esperando respuesta...', 'Waiting for a response...') }));
    const r = a.run();
    await later(r.ms);
    busy(false);
    result.replaceChildren(
      el('p', { className: 'code' + (r.code >= 300 ? ' bad' : '') }, el('strong', { textContent: r.code }), ` ${num(r.ms, 0)} ms`),
      el('pre', { textContent: JSON.stringify(r.body, null, 2), tabIndex: 0 }),
      el('ul', { className: 'tests' }, ...check3(a, r).map(([s, ok]) => el('li', { className: ok ? '' : 'bad' }, el('strong', { textContent: ok ? t('Pasa', 'Pass') : t('Falla', 'Fail') }), ' ' + s))));
  });
  const all = button('link', t('Correr las siete pruebas', 'Run all seven tests'), async () => {
    busy(true);
    const rows = [];
    for (const q of API) {
      const r = q.run();
      await later(Math.min(r.ms, 600));
      const c = check3(q, r);
      const n = c.filter((k) => k[1]).length;
      rows.push([`${q.m} ${q.p}`, r.code, num(r.ms, 0) + ' ms', `${n}/${c.length}`]);
      result.replaceChildren(dataTable({ cols: [t('prueba', 'test'), t('código', 'code'), t('tiempo', 'time'), t('pasan', 'pass')], rows }));
    }
    const bad = rows.filter((r) => r[3] !== '3/3').length;
    result.append(el('p', { className: bad ? 'warn' : '', textContent: bad ? t(`${bad} de 7 con problemas. Ahí hay que mirar.`, `${bad} of 7 with problems. That’s where to look.`) : t('Las siete pasan.', 'All seven pass.') }));
    busy(false);
  });
  right.append(el('p', { className: 'url' }, el('em', { textContent: a.m }), ' ', el('code', { textContent: a.p })));
  if (a.send) right.append(el('pre', { textContent: JSON.stringify(a.send), tabIndex: 0 }));
  right.append(el('p', { className: 'actions' }, send, all), result);
  if (!lab.inc) result.append(el('p', { className: 'soft', textContent: t('Ahora está todo sano. Provocá una falla en Incidentes y volvé a probar: las respuestas cambian.', 'Everything is healthy right now. Trigger a failure under Incidents and test again: the responses change.') }));
  labUI.body.replaceChildren(el('div', { className: 'split' }, list, right));
}

/* ---------- Terminales ---------- */
const WORDS = /('[^']*'?)|\b(select|from|where|group|by|order|limit|as|and|or|not|in|like|asc|desc|count|sum|avg|min|max)\b|(\b\d+\b)/gi;
function colored(text) {
  const out = [];
  let i = 0;
  for (const m of text.matchAll(WORDS)) {
    out.push(text.slice(i, m.index), el('span', { className: m[1] ? 'str' : m[2] ? 'kw' : 'num', textContent: m[0] }));
    i = m.index + m[0].length;
  }
  return [...out, text.slice(i)];
}
const BAD = /FUERA DE RANGO|OUT OF RANGE|\* \* \*|sin respuesta|no reply|^503|^409|^404|ALERTA|ALERT|"error"/;
function terminal({ title, id, prompt, label, words = [], sqlish, onLine }) {
  const output = el('div', { className: 'term-out' });
  const ps = el('span', { className: 'ps' });
  const input = el('input', { id, type: 'text', autocomplete: 'off', spellcheck: false, autocapitalize: 'off' });
  input.setAttribute('aria-label', label);
  const body = el('div', { className: 'term-body' }, output, el('div', { className: 'term-line' }, ps, input));
  output.setAttribute('role', 'log');
  const node = el('div', { className: 'term' }, el('div', { className: 'term-bar' }, el('span', { textContent: title }), el('span', { className: 'soft', textContent: t('simulada', 'simulated') })), body);
  const past = [];
  let at = 0, typing = 0;
  const api = {
    node, input,
    down() { body.scrollTop = body.scrollHeight; },
    ps() { ps.textContent = prompt(); },
    print(text, cls = '') {
      String(text).split('\n').forEach((s) => output.append(el('p', { className: cls || (BAD.test(s) ? 'bad' : ''), textContent: s || ' ' })));
      while (output.children.length > 400) output.firstChild.remove();
      api.down();
    },
    echo(line) { output.append(el('p', {}, el('span', { className: 'ps', textContent: prompt() }), ...(sqlish ? colored(line) : [line]))); api.down(); },
    clear() { output.replaceChildren(); },
    run(line) { api.echo(line); if (line.trim()) { past.push(line); at = past.length; } onLine(line, api); api.ps(); api.down(); },
    // Escribe el comando letra por letra y lo ejecuta
    async type(text) {
      const turn = ++typing;
      for (const line of text.split('\n')) {
        for (let i = 1; i <= line.length && !still.matches; i += 2) {
          if (turn !== typing) return;
          input.value = line.slice(0, i);
          await new Promise((r) => setTimeout(r, 14));
        }
        if (turn !== typing) return;
        input.value = '';
        api.run(line);
      }
    }
  };
  input.addEventListener('keydown', (e) => {
    typing++;
    if (e.key === 'Enter') { const v = input.value; input.value = ''; api.run(v); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = past[at] || '';
    } else if (e.key === 'Tab' && !e.shiftKey && input.value) {
      const start = sqlish ? input.value.search(/\S*$/) : 0, part = input.value.slice(start).toLowerCase();
      const hit = part && words.find((w) => w.toLowerCase().startsWith(part) && w.length > part.length);
      if (hit) { e.preventDefault(); input.value = input.value.slice(0, start) + hit; }
    } else if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); api.clear(); }
    else if (e.ctrlKey && e.key.toLowerCase() === 'c' && input.selectionStart === input.selectionEnd) { api.echo(input.value + '^C'); input.value = ''; onLine(null, api); api.ps(); }
  });
  body.addEventListener('click', () => { if (!String(getSelection())) input.focus({ preventScroll: true }); });
  api.ps();
  return api;
}

const SAMPLES = [
  [t('Pagos por pasarela', 'Payments by gateway'), `SELECT ${C.gate}, ${C.state}, COUNT(*) AS total, SUM(${C.amount}) AS ${t('suma', 'sum')}\nFROM ${TBL.pays}\nGROUP BY ${C.gate}, ${C.state}\nORDER BY total DESC;`],
  [t('Últimos rechazos', 'Latest declines'), `SELECT id, ${C.time}, ${C.gate}, ${C.amount}, ${C.code}\nFROM ${TBL.pays}\nWHERE ${C.state} = '${V.no}'\nORDER BY id DESC LIMIT 10;`],
  [t('Llamadas sin conectar', 'Calls that didn’t connect'), `SELECT ${C.route}, ${C.result}, COUNT(*) AS total\nFROM ${TBL.calls}\nWHERE ${C.result} <> '${V.up}'\nGROUP BY ${C.route}, ${C.result};`],
  [t('Procesos lentos', 'Slow jobs'), `SELECT * FROM ${TBL.jobs}\nWHERE ${C.secs} > 100\nORDER BY ${C.secs} DESC;`],
  [t('Ver las tablas', 'List tables'), '\\dt']
];
function grid({ cols, rows }) { // como lo muestran los clientes de base de datos en la terminal
  const w = cols.map((c, i) => Math.max(c.length, ...rows.map((x) => String(x[i] ?? '').length)));
  const cell = (v, i) => ` ${typeof v === 'number' ? String(v).padStart(w[i]) : String(v ?? '').padEnd(w[i])} `;
  return [cols.map((c, i) => ` ${c.padStart(Math.floor((w[i] + c.length) / 2)).padEnd(w[i])} `).join('|'), w.map((n) => '-'.repeat(n + 2)).join('+'), ...rows.map((x) => x.map(cell).join('|')), `(${rowCount(rows.length)})`].join('\n');
}
let pending = [];
const db = terminal({
  title: t('sql: lapacho, usuario lectura', 'sql: lapacho, user readonly'), id: 'sql', label: t('Consulta SQL', 'SQL query'), sqlish: true,
  prompt: () => (pending.length ? 'lapacho-> ' : 'lapacho=> '),
  words: ['SELECT ', 'FROM ', 'WHERE ', 'GROUP BY ', 'ORDER BY ', 'LIMIT ', 'COUNT(*)', ...Object.values(TBL), ...new Set(Object.values(tables()).flatMap((x) => Object.keys(x[0])))],
  onLine(line, term) {
    if (line === null) { pending = []; return; }
    const s = line.trim();
    if (!pending.length) {
      if (!s) return;
      if (/^(clear|limpiar|\\!\s*clear)$/i.test(s)) return term.clear();
      if (s === '\\dt') return term.print(grid({ cols: [t('tabla', 'table'), t('filas', 'rows')], rows: Object.entries(tables()).map(([n, x]) => [n, x.length]) }));
      if (/^\\d\s+\w+/.test(s)) {
        const x = tables()[s.split(/\s+/)[1].replace(';', '').toLowerCase()];
        return x ? term.print(grid({ cols: [t('columna', 'column'), t('tipo', 'type')], rows: Object.entries(x[0]).map(([n, v]) => [n, typeof v === 'number' ? 'integer' : 'text']) })) : term.print(t('No existe esa tabla. Probá \\dt', 'No such table. Try \\dt'), 'bad');
      }
      if (s === '\\q') return term.print(t('No hace falta salir: cerrá la pestaña y listo.', 'No need to quit: just close the tab.'), 'dim');
      if (s[0] === '\\' || /^(help|ayuda);?$/i.test(s)) return term.print(t('\\dt            lista las tablas\n\\d pagos       muestra las columnas de una tabla\nclear          limpia la pantalla\n\nLas consultas terminan con punto y coma. Mientras no lo pongas, sigue en otro renglón.', '\\dt            lists the tables\n\\d payments    shows a table’s columns\nclear          clears the screen\n\nQueries end with a semicolon. Until you type it, they continue on the next line.'), 'dim');
    }
    pending.push(line);
    if (!/;\s*$/.test(line)) return;
    const q = pending.join('\n');
    pending = [];
    const a = performance.now();
    try {
      const x = sql(q);
      const ms = performance.now() - a;
      term.print(grid(x));
      term.print(`${t('Tiempo', 'Time')}: ${num(ms, 3)} ms\n`, 'dim');
    } catch (e) { term.print('ERROR:  ' + e.message + '\n', 'bad'); }
  }
});
db.print(t('Conectado a la base "lapacho" (inventada), solo lectura.\nEscribí \\? para ver la ayuda.\n', 'Connected to the "lapacho" database (made up), read-only.\nType \\? for help.\n'), 'dim');
let greeted = false;
function viewSql() {
  labUI.body.replaceChildren(db.node, el('p', { className: 'chips' }, ...SAMPLES.map(([n, q]) => button('chip', n, () => { pending = []; db.ps(); db.type(q); }))));
  db.down();
  if (!greeted) { greeted = true; db.type(SAMPLES[0][1]); }
}

const sh1 = terminal({
  title: t('operador@lapacho: ~', 'operator@lapacho: ~'), id: 'cmd', label: t('Comando', 'Command'),
  prompt: () => t('operador@lapacho:~$ ', 'operator@lapacho:~$ '),
  words: [CMD.help, CMD.status, CMD.report, CMD.clear, ...INC.map((i) => `${CMD.fail} ${i.word}`), ...HOSTS.flatMap((h) => [`ping ${h}`, `traceroute ${h}`]), ...API.map((a) => `${a.m.toLowerCase()} ${a.p}`), 'sql SELECT '],
  onLine(line, term) {
    if (line === null || !line.trim()) return;
    if ([CMD.clear, 'clear'].includes(line.trim().toLowerCase())) return term.clear();
    try { term.print(exec(line)); } catch (e) { term.print(e.message, 'bad'); }
  }
});
sh1.print(t('Consola de guardia. Escribí ayuda y Enter; la flecha de arriba repite y Tab completa.\n', 'On-call console. Type help and press Enter; the up arrow repeats and Tab completes.\n'), 'dim');
function print(cmd, text, bad) { if (cmd) sh1.echo(cmd); sh1.print(text, bad ? 'bad' : ''); }
function viewConsole() {
  labUI.body.replaceChildren(sh1.node, el('p', { className: 'chips' }, ...[CMD.help, CMD.status, `ping ${HOSTS[1]}`, `get ${P.pay(V.south)}`, `${CMD.fail} ${INC[2].word}`].map((c) => button('chip', c, () => sh1.type(c)))));
  sh1.down();
}

/* ---------- Decisiones ---------- */
const LEVELS = [t('Alta', 'High'), t('Media', 'Medium'), t('Baja', 'Low')];
const CASES = [
  {
    when: t('Sábado, 21:40', 'Saturday, 9:40 pm'),
    story: t('La mitad de los pagos está fallando. Empezó hace diez minutos y es el día de más cobros del mes.', 'Half the payments are failing. It started ten minutes ago, on the busiest collection day of the month.'),
    level: 0,
    steps: [
      t('Esperar un rato, quizás se acomoda solo', 'Wait a bit, it may sort itself out'),
      t('Avisar ya a quien está de guardia, con hora de inicio y alcance', 'Alert whoever is on call now, with start time and scope'),
      t('Reiniciar todo sin avisar para ganar tiempo', 'Restart everything without telling anyone, to save time')
    ],
    step: 1,
    title: t('Falla la mitad de los pagos online desde las 21:30', 'Half of online payments failing since 9:30 pm'),
    body: t('El resto entra normal. No sabemos la causa todavía. Próxima novedad a las 21:55, haya cambios o no.', 'The rest go through normally. Cause still unknown. Next update at 9:55 pm, whether or not anything changes.'),
    why: t('Hay clientes afectados ahora y cada minuto cuesta plata. Reiniciar a ciegas puede borrar las pistas o cortar los pagos que sí entran.', 'Customers are affected right now and every minute costs money. A blind restart can wipe the evidence or cut off the payments that do work.')
  },
  {
    when: t('Martes, 10:15', 'Tuesday, 10:15 am'),
    story: t('Una persona que atiende llamadas dice que “no anda nada”: no escucha a quien llama. El resto del equipo atiende normal.', 'Someone taking calls says “nothing works”: they can’t hear the caller. The rest of the team is working normally.'),
    level: 2,
    steps: [
      t('Declarar una caída general de llamadas', 'Declare a full calls outage'),
      t('Pedirle que pruebe de nuevo mañana', 'Ask them to try again tomorrow'),
      t('Preguntar desde cuándo y probar su puesto con otros auriculares', 'Ask since when, and test their desk with another headset')
    ],
    step: 2,
    title: t('Un puesto de atención sin audio', 'One desk with no audio'),
    body: t('Afecta a un solo puesto desde las 10:00. Las llamadas funcionan para los demás. Mientras lo revisamos, atiende desde otro puesto.', 'Affects a single desk since 10:00 am. Calls work for everyone else. While we check it, they’re taking calls from another desk.'),
    why: t('Para esa persona es grave y merece una respuesta rápida, pero afecta a un solo puesto. Dos preguntas evitan movilizar a un equipo entero.', 'It’s serious for that person and deserves a quick reply, but it affects one desk. Two questions save you from mobilizing a whole team.')
  },
  {
    when: t('Jueves, 03:20', 'Thursday, 3:20 am'),
    story: t('El disco del servidor de reportes llegó al 88 % y crece un punto por hora. Nadie usa los reportes hasta las 9.', 'The reports server disk hit 88% and grows one point per hour. Nobody uses the reports until 9 am.'),
    level: 1,
    steps: [
      t('Dejarlo registrado con la proyección y avisar a primera hora', 'Log it with the projection and raise it first thing in the morning'),
      t('Borrar archivos viejos hasta que baje', 'Delete old files until it drops'),
      t('Despertar a todo el equipo', 'Wake up the whole team')
    ],
    step: 0,
    title: t('Disco de reportes al 88 %, se llena cerca de las 15:20', 'Reports disk at 88%, full by around 3:20 pm'),
    body: t('Crece un punto por hora: a las 9 va a estar cerca del 94 %. Todavía no afecta a nadie. Lo sigo mirando y, si se acelera, llamo.', 'Growing one point per hour, so about 94% by 9 am. Nobody is affected yet. I’m still watching it and will call if it speeds up.'),
    why: t('Hay tiempo, pero tiene vencimiento. Saber a qué hora se llena vale más que la alarma, y borrar archivos ajenos a la madrugada es buscarse otro problema.', 'There’s time, but there’s also a deadline. Knowing when it fills up is worth more than the alarm, and deleting someone else’s files at 3 am is asking for another problem.')
  }
];

function choices(name, legend, items, row, onPick) {
  const opts = el('div', { className: row ? 'opts row' : 'opts' });
  items.forEach((text, i) => {
    const input = el('input', { type: 'radio', name, value: i });
    input.addEventListener('change', () => onPick(i));
    opts.append(el('label', {}, input, el('span', { textContent: text })));
  });
  return el('fieldset', {}, el('legend', { textContent: legend }), opts);
}

function viewCase(n, focus) {
  const c = CASES[n];
  const pick = {};
  const go = el('button', { type: 'button', className: 'btn', disabled: true, textContent: t('Comparar', 'Compare') });
  const ready = () => { go.disabled = pick.level === undefined || pick.step === undefined; };
  const form = el('div', {},
    choices('level', t('Prioridad', 'Priority'), LEVELS, true, (i) => { pick.level = i; ready(); }),
    choices('step', t('Primer paso', 'First step'), c.steps, false, (i) => { pick.step = i; ready(); }),
    go);
  go.addEventListener('click', () => {
    const okL = pick.level === c.level;
    const okS = pick.step === c.step;
    const lvl = LEVELS[c.level].toLowerCase();
    const stp = c.steps[c.step].charAt(0).toLowerCase() + c.steps[c.step].slice(1);
    const verdict = okL && okS ? t('Coincidimos en todo.', 'We agree on both.')
      : okS ? t(`Coincidimos en el paso. Yo le pondría prioridad ${lvl}.`, `Same first step. I’d set the priority to ${lvl}.`)
      : okL ? t(`Coincidimos en la prioridad. Yo empezaría por otro lado: ${stp}.`, `Same priority. I’d start somewhere else: ${stp}.`)
      : t(`Yo le pondría prioridad ${lvl} y empezaría por esto: ${stp}.`, `I’d set the priority to ${lvl} and start here: ${stp}.`);
    const card = el('div', { className: 'ticket', tabIndex: -1 },
      el('h3', { textContent: verdict }),
      el('p', { textContent: c.why }),
      el('div', { className: 'said' },
        el('p', { textContent: t('El aviso que mandaría:', 'The message I’d send:') }),
        el('p', {}, el('strong', { textContent: c.title })),
        el('p', { textContent: c.body })));
    const again = el('button', { type: 'button', className: 'link again', textContent: n < CASES.length - 1 ? t('Siguiente aviso', 'Next alert') : t('Volver al primero', 'Back to the first') });
    again.addEventListener('click', () => viewCase((n + 1) % CASES.length, true));
    form.replaceChildren(card, again);
    card.focus({ preventScroll: true });
  });
  const story = el('p', { className: 'story', textContent: c.story, tabIndex: -1 });
  const when = el('p', { className: 'when', textContent: `${c.when} (${n + 1}/${CASES.length})` });
  labUI.body.replaceChildren(el('div', { className: 'case' }, el('div', {}, when, story), form));
  if (focus) story.focus();
}

/* ---------- Métricas ---------- */
let mtab = 0;
const metUI = tabset($('metrics'), [t('En vivo', 'Live'), t('Disponibilidad', 'Availability'), t('Este sitio', 'This site')], (i) => { mtab = i; MET[i](); metUI.set(i); });
const MET = [viewLive, viewBudget, viewSite];
let board = null; // tablero en pantalla
let span1 = 120; // segundos a la vista
let hover = null; // posición del cursor, compartida por todos los gráficos
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function canvasOf(cv) {
  const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
  const g = cv.getContext('2d');
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, w, h);
  g.font = '11px "Red Hat Text",sans-serif';
  return [g, w, h];
}
const ago = (i, n) => clock(new Date(Date.now() - (n - 1 - i) * 1000));
function trace(g, data, X, Y, base, color, fillTop, width = 1.6) {
  g.beginPath();
  data.forEach((v, i) => g.lineTo(X(i), Y(v)));
  g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.stroke();
  g.lineTo(X(data.length - 1), base); g.lineTo(X(0), base); g.closePath();
  const f = g.createLinearGradient(0, 0, 0, base);
  f.addColorStop(0, color); f.addColorStop(1, 'transparent');
  g.globalAlpha = fillTop; g.fillStyle = f; g.fill(); g.globalAlpha = 1;
}
function drawSeries(cv, { series, min, max, limit, unit, below }) {
  const [g, w, h] = canvasOf(cv);
  const L = 46, R = 8, T = 8, B = h - 20, n = span1;
  const data = series.map((s) => hist[s.k].slice(-n));
  const hi = max ?? Math.max(limit * 1.15, ...data.flat()) * 1.08;
  const X = (i) => L + (i / (n - 1)) * (w - L - R), Y = (v) => B - ((Math.max(min, v) - min) / (hi - min)) * (B - T);
  const line = cssVar('--line'), soft = cssVar('--soft'), alarm = cssVar('--alarm');
  g.fillStyle = soft; g.strokeStyle = line; g.lineWidth = 1;
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let k = 0; k <= 4; k++) {
    const v = min + ((hi - min) * k) / 4, y = Math.round(Y(v)) + 0.5;
    g.globalAlpha = 0.7; g.beginPath(); g.moveTo(L, y); g.lineTo(w - R, y); g.stroke(); g.globalAlpha = 1;
    g.fillText(num(v, 0) + (unit === '%' ? ' %' : ''), L - 7, y);
  }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const cols = w > 520 ? 6 : 3;
  for (let k = 0; k <= cols; k++) {
    const i = Math.round(((n - 1) * k) / cols), x = Math.round(X(i)) + 0.5;
    g.globalAlpha = 0.45; g.beginPath(); g.moveTo(x, T); g.lineTo(x, B); g.stroke(); g.globalAlpha = 1;
    if (k > 0 && k < cols) g.fillText(ago(i, n), x, h - 5);
  }
  // Zona fuera de rango
  g.fillStyle = alarm; g.globalAlpha = 0.08;
  if (below) g.fillRect(L, Y(limit), w - L - R, B - Y(limit)); else g.fillRect(L, T, w - L - R, Y(limit) - T);
  g.globalAlpha = 0.8; g.strokeStyle = alarm; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(L, Y(limit)); g.lineTo(w - R, Y(limit)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  series.forEach((s, q) => trace(g, data[q], X, Y, B, cssVar(s.c), 0.22));
  cv.plot = [L, w - R];
  if (hover !== null) {
    const i = Math.round(hover * (n - 1)), x = X(i);
    g.strokeStyle = soft; g.lineWidth = 1; g.beginPath(); g.moveTo(x, T); g.lineTo(x, B); g.stroke();
    series.forEach((s, q) => { g.beginPath(); g.arc(x, Y(data[q][i]), 3.5, 0, 7); g.fillStyle = cssVar(s.c); g.fill(); });
  }
  return data;
}
const PANELS = {
  main: { series: [{ k: 'calls', c: '--s1' }, { k: 'pays', c: '--s2' }], min: 40, max: 100, limit: 85, unit: '%', below: true },
  slow: { series: [{ k: 'db', c: '--s3' }], min: 0, limit: 500, unit: 'ms' }
};
function legend(box, p, data) {
  const i = hover === null ? span1 - 1 : Math.round(hover * (span1 - 1));
  const f = (v) => num(v, p.unit === '%' ? 1 : 0);
  const rows = p.series.map((s, q) => {
    const d = data[q], key = el('i');
    key.style.background = cssVar(s.c);
    return el('tr', {}, el('th', { scope: 'row' }, key, SVC[s.k].label), ...[d[i], Math.min(...d), Math.max(...d), d.reduce((a, b) => a + b, 0) / d.length].map((v) => el('td', { textContent: f(v) })));
  });
  box.replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...['', hover === null ? t('ahora', 'now') : ago(i, span1), t('mín', 'min'), t('máx', 'max'), t('prom', 'avg')].map((s) => el('th', { textContent: s, scope: 'col' })))), el('tbody', {}, ...rows)));
}
function panel(title, cls, ...kids) {
  const node = el('section', { className: 'gp ' + cls });
  const zoom = button('zoom', '', () => {
    const on = node.classList.toggle('full');
    zoom.setAttribute('aria-pressed', on);
    paint();
    if (!still.matches) node.animate([{ transform: `scale(${on ? 0.7 : 1.06})`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' });
    if (on) node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  zoom.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>';
  zoom.setAttribute('aria-label', t('Ampliar o achicar: ', 'Expand or shrink: ') + title);
  node.append(el('header', {}, el('h3', { textContent: title }), zoom), ...kids);
  return node;
}
function viewLive() {
  board = { stats: {}, charts: {} };
  const cv = (cls) => { const c = el('canvas', { className: cls }); c.setAttribute('aria-hidden', 'true'); return c; };
  const stats = KEYS.map((k) => {
    const s = SVC[k], val = el('strong'), tag = el('span', { className: 'tag' }), c = cv('spark');
    const node = panel(s.label, 'stat', c, el('p', {}, val, tag));
    board.stats[k] = { node, val, tag, c };
    return node;
  });
  const chart = (key, title, cls) => {
    const c = cv('plot'), leg = el('div', { className: 'legend' });
    c.addEventListener('pointermove', (e) => { const b = c.getBoundingClientRect(), [l, r] = c.plot; hover = Math.max(0, Math.min(1, (e.clientX - b.left - l) / (r - l))); paint(); });
    c.addEventListener('pointerleave', () => { hover = null; paint(); });
    board.charts[key] = { c, leg };
    return panel(title, cls, c, leg);
  };
  board.gauge = cv('gauge'); board.gates = cv('gates'); board.states = cv('states');
  board.events = el('ul', { className: 'events' });
  const ranges = [[60, '1 min'], [120, '2 min'], [300, '5 min']].map(([n, s]) => button('', s, () => { span1 = n; ranges.forEach((b, i) => b.setAttribute('aria-pressed', [60, 120, 300][i] === n)); paint(); }));
  ranges.forEach((b, i) => b.setAttribute('aria-pressed', [60, 120, 300][i] === span1));
  board.state = el('p', { className: 'state' });
  board.state.setAttribute('role', 'status');
  const which = el('select', { id: 'which' }, ...INC.map((d) => el('option', { value: d.id, textContent: d.name })));
  which.setAttribute('aria-label', t('Falla para provocar', 'Failure to trigger'));
  board.which = which;
  board.go = button('btn', '', () => { if (lab.inc) { take(); tab = 0; location.hash = 'laboratorio'; renderLab(true); } else { start(which.value); paint(); } });
  metUI.body.replaceChildren(
    el('div', { className: 'gbar' }, board.state, el('div', { className: 'ranges' }, ...ranges), el('div', { className: 'trigger' }, which, board.go)),
    el('div', { className: 'gboard' }, ...stats,
      panel(t('Salud general', 'Overall health'), 'stat', board.gauge),
      chart('main', t('Llamadas y pagos', 'Calls and payments'), 'w7'),
      chart('slow', t('Tiempo de respuesta de la base (ms)', 'Database response time (ms)'), 'w5'),
      panel(t('Estado por servicio', 'Status by service'), 'w4', board.states),
      panel(t('Aprobación por pasarela', 'Approval by gateway'), 'w3', board.gates),
      panel(t('Registro', 'Log'), 'w5', board.events)),
    el('p', { className: 'small', textContent: t('Datos simulados, uno por segundo. Pasá el cursor por los gráficos para ver cada momento y ampliá cualquier panel con su botón.', 'Simulated data, one point per second. Hover over the charts to inspect any moment, and expand any panel with its button.') }));
  paint();
}
function setText(n, s) { if (n.textContent !== s) n.textContent = s; }
const health = () => KEYS.reduce((a, k) => { const s = SVC[k], v = now(k); return a + (out(k) ? Math.max(0, 0.55 - (s.below ? (s.limit - v) / 60 : (v - s.limit) / (s.max * 1.6))) : 1); }, 0) / KEYS.length * 100;
function paint() {
  const c = $('incClock');
  if (c && lab.inc) c.textContent = sec(since()) + ' s';
  if (document.body.dataset.view !== 'metricas' || mtab !== 0 || !board) return;
  const alarm = cssVar('--alarm'), ok = cssVar('--s1'), soft = cssVar('--soft'), line = cssVar('--line'), text = cssVar('--text');
  KEYS.forEach((k) => {
    const b = board.stats[k], bad = out(k), s = SVC[k];
    b.val.textContent = withUnit(k);
    setText(b.tag, bad ? t('Fuera de rango', 'Out of range') : t('Normal', 'Normal'));
    b.node.classList.toggle('bad', bad);
    const [g, w, h] = canvasOf(b.c), d = hist[k].slice(-span1), lo = s.below ? 40 : 0, hi = s.below ? 100 : Math.max(s.limit * 1.3, ...d);
    trace(g, d, (i) => (i / (span1 - 1)) * w, (v) => h - 2 - ((Math.max(lo, v) - lo) / (hi - lo)) * (h * 0.62), h, bad ? alarm : ok, 0.45);
  });
  Object.entries(board.charts).forEach(([k, b]) => legend(b.leg, PANELS[k], drawSeries(b.c, PANELS[k])));

  { // Medidor
    const [g, w, h] = canvasOf(board.gauge), v = health(), x = w / 2, rr = Math.min(w / 2 - 6, h - 14), y = h - 8;
    const arc = (a, b, color, wd) => { g.beginPath(); g.arc(x, y, rr - 7, Math.PI * (1 + a), Math.PI * (1 + b)); g.strokeStyle = color; g.lineWidth = wd; g.stroke(); };
    arc(0, 1, line, 12); arc(0, Math.max(0.01, v / 100), v < 90 ? alarm : ok, 12);
    g.fillStyle = v < 90 ? alarm : text; g.textAlign = 'center'; g.font = '700 23px "Red Hat Display",sans-serif'; g.fillText(num(v, 0) + (EN ? '%' : ' %'), x, y - 3);
  }
  { // Línea de estados
    const [g, w, h] = canvasOf(board.states), L = 92, n = 40, step = (w - L) / n, row = (h - 18) / KEYS.length;
    g.textBaseline = 'middle';
    KEYS.forEach((k, q) => {
      g.fillStyle = soft; g.textAlign = 'left'; g.font = '12px "Red Hat Text",sans-serif'; g.fillText(SVC[k].name, 0, q * row + row / 2);
      const d = hist[k].slice(-span1);
      for (let i = 0; i < n; i++) {
        const part = d.slice(Math.floor((i * span1) / n), Math.floor(((i + 1) * span1) / n));
        const bad = part.some((v) => out(k, v));
        g.globalAlpha = bad ? 1 : 0.55; g.fillStyle = bad ? alarm : ok; g.fillRect(L + i * step, q * row + 3, step + (bad ? 0 : 0.4), row - 6);
      }
      g.globalAlpha = 1;
    });
    g.fillStyle = soft; g.font = '11px "Red Hat Text",sans-serif'; g.textBaseline = 'alphabetic';
    g.fillText(ago(0, span1), L, h - 3); g.textAlign = 'right'; g.fillText(ago(span1 - 1, span1), w, h - 3);
  }
  { // Barras por pasarela
    const [g, w, h] = canvasOf(board.gates), row = h / 3, n = Math.max(12, Math.floor((w - 4) / 11));
    [['north', V.north], ['south', V.south], ['east', V.east]].forEach(([k, name], q) => {
      const v = hist[k][PTS - 1], bad = v < 90, y = q * row;
      g.font = '12px "Red Hat Text",sans-serif'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = soft; g.fillText(name[0].toUpperCase() + name.slice(1), 0, y + 13);
      g.textAlign = 'right'; g.fillStyle = bad ? alarm : text; g.fillText(num(v, 1) + ' %', w, y + 13);
      for (let i = 0; i < n; i++) { const on = (i + 0.5) / n <= v / 100; g.globalAlpha = on ? 0.45 + (0.55 * i) / n : 0.5; g.fillStyle = on ? (bad ? alarm : ok) : line; g.fillRect((i * w) / n, y + 19, w / n - 2.5, row - 28); }
      g.globalAlpha = 1;
    });
  }
  const last = events.slice(-30).reverse(), key = last.length + last[0].join();
  if (board.key !== key) { board.key = key; board.events.replaceChildren(...last.map(([h, lv, s]) => el('li', { className: lv }, el('time', { textContent: h }), el('b', { textContent: lv }), ' ' + s))); }
  setText(board.state, lab.inc ? t('Simulacro en curso: ', 'Drill in progress: ') + incOf(lab.inc).name.toLowerCase() : t('Todo en orden', 'All clear'));
  board.state.classList.toggle('bad', !!lab.inc);
  board.which.disabled = !!lab.inc;
  setText(board.go, lab.inc ? t('Ir a resolverla', 'Go fix it') : t('Provocar la falla', 'Trigger it'));
}

// Cuánta caída permite un objetivo de disponibilidad: (1 - objetivo) x período
const DAY = 24 * 60; // minutos
const MONTH = 30 * DAY;
const TARGETS = [99, 99.5, 99.9, 99.99];
const pct = (n, d) => n.toLocaleString(EN ? 'en-US' : 'es-AR', { maximumFractionDigits: d }) + (EN ? '%' : ' %');
function span(min) {
  const s = Math.round(min * 60);
  const dd = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return [dd && `${dd} d`, h && `${h} h`, m && !dd && `${m} min`, x && !h && !dd && `${x} s`].filter(Boolean).join(' ') || '0 s';
}
function viewBudget() {
  let target = 99.9;
  const big = el('p', { className: 'big' });
  const fill = el('i');
  const bar = el('div', { className: 'bar' }, fill);
  bar.setAttribute('aria-hidden', 'true');
  const result = el('output');
  const range = el('input', { type: 'range', id: 'outage', min: 1, max: 480, value: 25 });
  const label = el('label', { htmlFor: 'outage' });
  const others = el('div');
  const update = () => {
    const allowed = MONTH * (1 - target / 100);
    const min = Number(range.value);
    const used = (min / allowed) * 100;
    big.textContent = t(`Puede caerse ${span(allowed)} por mes`, `It can be down ${span(allowed)} a month`);
    label.textContent = t(`Si hoy hay un corte de ${span(min)}`, `If there’s an outage of ${span(min)} today`);
    range.setAttribute('aria-valuetext', span(min));
    fill.style.width = Math.min(100, used) + '%';
    bar.classList.toggle('over', used > 100);
    result.textContent = used > 100
      ? t(`No se cumple el objetivo: se pasa por ${span(min - allowed)}.`, `The target is missed by ${span(min - allowed)}.`)
      : t(`Gasta el ${pct(used, 0)} del margen del mes. Quedan ${span(allowed - min)}.`, `It uses ${pct(used, 0)} of the month’s margin. ${span(allowed - min)} left.`);
    others.replaceChildren(dataTable({ cols: [t('objetivo', 'target'), t('día', 'day'), t('semana', 'week'), t('mes', 'month'), t('año', 'year')], rows: TARGETS.map((g) => [pct(g, 2), ...[1, 7, 30, 365].map((d) => span(d * DAY * (1 - g / 100)))]) }));
  };
  const picks = choices('target', t('Disponibilidad prometida', 'Promised availability'), TARGETS.map((n) => pct(n, 2)), true, (i) => { target = TARGETS[i]; update(); });
  picks.querySelectorAll('input')[TARGETS.indexOf(target)].checked = true;
  range.addEventListener('input', update);
  const n = lab.reports.length;
  metUI.body.replaceChildren(el('div', { className: 'split even' },
    el('div', { className: 'budget' }, picks, big, label, range, bar, result),
    el('div', {}, others, el('p', { className: 'note', textContent: n
      ? t(`En esta sesión resolviste ${n} ${n === 1 ? 'incidente' : 'incidentes'}: ${sec(lab.down)} s de caída, el ${pct((lab.down / 60000 / (MONTH * 0.001)) * 100, 2)} del margen mensual con 99,9 %.`, `This session you resolved ${n} ${n === 1 ? 'incident' : 'incidents'}: ${sec(lab.down)} s of downtime, ${pct((lab.down / 60000 / (MONTH * 0.001)) * 100, 2)} of a month’s margin at 99.9%.`)
      : t('Si resolvés un incidente en el laboratorio, acá vas a ver cuánto margen gastó.', 'Resolve an incident in the lab and you’ll see here how much margin it used.') }))));
  update();
}

async function viewSite() {
  const box = el('div', { className: 'site' });
  metUI.body.replaceChildren(box);
  box.append(el('p', { className: 'soft', textContent: t('Midiendo 20 pedidos desde tu navegador...', 'Timing 20 requests from your browser...') }));
  const ms = [];
  let failed = 0;
  for (let i = 0; i < 20 && box.isConnected; i++) {
    const a = performance.now();
    try { const r = await fetch(PROBE, { cache: 'no-store' }); if (!r.ok) throw 0; await r.text(); ms.push(performance.now() - a); } catch { failed++; }
  }
  if (!box.isConnected) return;
  const again = button('btn', t('Medir de nuevo', 'Measure again'), viewSite);
  if (!ms.length) { box.replaceChildren(el('p', { className: 'warn', textContent: t('No hubo respuesta. Puede que te hayas quedado sin conexión.', 'No response. You may be offline.') }), again); return; }
  const sorted = [...ms].sort((a, b) => a - b);
  const q = (p) => num(sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)], 0) + ' ms';
  const nav = performance.getEntriesByType('navigation')[0];
  const top = sorted[sorted.length - 1];
  const bars = el('div', { className: 'bars' }, ...ms.map((v) => { const i = el('i'); i.style.height = Math.max(4, (v / top) * 100) + '%'; return i; }));
  bars.setAttribute('aria-hidden', 'true');
  box.replaceChildren(
    el('p', { className: 'note', textContent: t('Esto no es simulado: son 20 pedidos que tu navegador acaba de hacerle a esta página.', 'This part isn’t simulated: your browser just made 20 requests to this page.') }),
    el('dl', { className: 'nums' }, ...[
      [t('Tiempo típico (mediana)', 'Typical time (median)'), q(0.5)], [t('95 de cada 100 tardan menos de', '95 in 100 take less than'), q(0.95)],
      [t('Pedidos fallidos', 'Failed requests'), `${failed} ${t('de', 'of')} 20`],
      ...(nav && nav.domContentLoadedEventEnd ? [[t('La página se armó en', 'The page was ready in'), num(nav.domContentLoadedEventEnd, 0) + ' ms']] : [])
    ].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))), bars, again);
}

/* ---------- Lo que usa Abi ---------- */
window.labLink = {
  tab(i) { tab = i; renderLab(); },
  metrics(i) { mtab = i; MET[i](); metUI.set(i); },
  auto() { start(INC[lab.reports.length % INC.length].id, true); },
  status() {
    const list = KEYS.map((k) => `${SVC[k].label}: ${withUnit(k)}`).join('. ') + '.';
    if (!lab.inc) return t('Todo en orden en la Central Lapacho. ', 'All clear at Lapacho Center. ') + list;
    return `${t('Hay un simulacro en curso', 'There’s a drill in progress')}: ${incOf(lab.inc).name.toLowerCase()}. ${list}`;
  },
  hint() { // según el momento del incidente
    const x = lab.inc;
    if (!x) return '';
    const d = incOf(x);
    if (x.auto) return t('Este se resuelve solo. Mirá el orden: primero la alerta, después la evidencia y al final el arreglo.', 'This one solves itself. Watch the order: first the alert, then the evidence and finally the fix.');
    if (!x.detected) return t('Todavía no saltó la alerta. Hacen falta dos segundos seguidos fuera de rango para que avise.', 'The alert hasn’t fired yet. It takes two seconds in a row out of range.');
    if (!x.taken) return t('Ya saltó la alerta. Tocá “Tomar el caso” para empezar.', 'The alert has fired. Press “Take the case” to begin.');
    if (x.fixed) return t('Ya aplicaste el arreglo. Falta que las métricas se mantengan tres segundos en su rango.', 'You’ve applied the fix. The metrics now need to stay in range for three seconds.');
    if (x.step < d.steps.length) return t(`Paso ${x.step + 1} de ${d.steps.length}: ${d.steps[x.step][0].toLowerCase()}. Tocá “Ejecutar” y leé el resultado.`, `Step ${x.step + 1} of ${d.steps.length}: ${d.steps[x.step][0].toLowerCase()}. Press “Run” and read the result.`);
    const bad = Object.keys(d.no)[0];
    return t(`Yo descartaría “${d.ask[bad].toLowerCase()}”. ${d.no[bad]}`, `I’d rule out “${d.ask[bad].toLowerCase()}”. ${d.no[bad]}`);
  }
};

/* ---------- Arranque ---------- */
renderLab();
metUI.set(0);
viewLive();
addEventListener('tema', () => paint());
addEventListener('resize', () => paint());
addEventListener('hashchange', () => {
  if (location.hash === '#metricas') { MET[mtab](); metUI.set(mtab); }
  sync();
});
setInterval(tick, 1000);
})();
