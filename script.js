document.addEventListener('DOMContentLoaded', () => {

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const timeNow = () => new Date().toLocaleTimeString('es-AR', { hour12: false });
  const scrollToEl = (el) => el && el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  const LINKEDIN_URL = 'https://www.linkedin.com/in/manuelmolina01';
  // El email se arma en el navegador para que no figure en el HTML estático (menos spam de scrapers).
  const EMAIL = ['manuel.molina.ops', 'gmail.com'].join('@');

  const store = {
    get: (k, s = localStorage) => { try { return s.getItem(k); } catch (e) { return null; } },
    set: (k, v, s = localStorage) => { try { s.setItem(k, v); } catch (e) { /* almacenamiento no disponible */ } }
  };

  // ==========================================================
  // 0. IDIOMA (ES / EN)
  // Los textos fijos llevan su traducción en data-en; los textos que arma
  // el JavaScript usan L('español', 'english').
  // ==========================================================
  // Hay dos páginas estáticas: / (español) y /en/ (inglés, generada con tools/build-en.html).
  // El idioma lo define la página, no el navegador ni el almacenamiento local.
  const IS_EN_PAGE = (document.documentElement.lang || 'es').toLowerCase().startsWith('en');
  const ROOT = IS_EN_PAGE ? '../' : '';
  let lang = IS_EN_PAGE ? 'en' : 'es';
  const L = (es, en) => (lang === 'en' ? en : es);
  const langListeners = [];

  function applyLang(newLang) {
    lang = newLang;
    document.documentElement.lang = lang;
    $$('[data-en]').forEach(el => {
      if (el.dataset.es === undefined) el.dataset.es = el.innerHTML;
      el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.es;
    });
    $$('[data-en-placeholder]').forEach(el => {
      if (el.dataset.esPlaceholder === undefined) el.dataset.esPlaceholder = el.placeholder;
      el.placeholder = lang === 'en' ? el.dataset.enPlaceholder : el.dataset.esPlaceholder;
    });
    const toggle = $('#langToggle');
    if (toggle) toggle.setAttribute('aria-label', 'ES EN · ' + L('Switch to English', 'Cambiar a español'));
    const formLang = $('#formLang');
    if (formLang) formLang.value = lang;
    langListeners.forEach(fn => fn());
  }

  const langToggle = $('#langToggle');
  if (langToggle) {
    // Cambiar de idioma = ir a la otra página (conserva la sección: #ancla).
    langToggle.addEventListener('click', () => {
      location.href = (IS_EN_PAGE ? '../' : 'en/') + location.hash;
    });
  }

  // Si el avatar no carga, se oculta (antes era un onerror inline, que la CSP no permite).
  const avatarImg = $('img.pixelated');
  if (avatarImg) {
    const hideAvatar = () => { avatarImg.style.display = 'none'; };
    avatarImg.addEventListener('error', hideAvatar);
    if (avatarImg.complete && avatarImg.naturalWidth === 0) hideAvatar();
  }

  const contactEmail = $('#contactEmail');
  if (contactEmail) {
    contactEmail.href = 'mailto:' + EMAIL;
    contactEmail.textContent = EMAIL;
  }

  // 2. MENÚ MOBILE
  const menuToggleBtn = $('#menuToggleBtn');
  const navLinks = $('#navLinks');

  function setMenu(open) {
    if (!menuToggleBtn || !navLinks) return;
    navLinks.classList.toggle('open', open);
    menuToggleBtn.setAttribute('aria-expanded', String(open));
    menuToggleBtn.setAttribute('aria-label', open ? L('Cerrar menú', 'Close menu') : L('Abrir menú', 'Open menu'));
    menuToggleBtn.querySelector('i').className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
  }

  if (menuToggleBtn && navLinks) {
    menuToggleBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
    $$('a', navLinks).forEach(link => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) setMenu(false); });
  }

  // 3. MÁQUINA DE ESCRIBIR DEL HERO
  const typedTextSpan = $('#typedText');
  const typedLines = () => [
    'tail -f eventos.log | grep CRITICAL',
    L('Detección → Triage → Ticket → Escalamiento N2/N3', 'Detection → Triage → Ticket → L2/L3 Escalation'),
    'Grafana · Zabbix · Jira · Redmine · SQL · AD · ITIL'
  ];
  let textArrayIndex = 0;
  let charIndex = 0;

  function type() {
    const text = typedLines()[textArrayIndex];
    if (charIndex < text.length) {
      typedTextSpan.textContent += text.charAt(charIndex++);
      setTimeout(type, 55);
    } else {
      setTimeout(erase, 2200);
    }
  }
  function erase() {
    if (charIndex > 0) {
      typedTextSpan.textContent = typedLines()[textArrayIndex].substring(0, --charIndex);
      setTimeout(erase, 25);
    } else {
      textArrayIndex = (textArrayIndex + 1) % typedLines().length;
      setTimeout(type, 400);
    }
  }
  if (typedTextSpan) {
    if (prefersReducedMotion) {
      langListeners.push(() => { typedTextSpan.textContent = typedLines()[1]; });
    } else {
      langListeners.push(() => { typedTextSpan.textContent = typedLines()[textArrayIndex].substring(0, charIndex); });
      setTimeout(type, 500);
    }
  }

  // 4. NAVEGACIÓN ACTIVA, ANIMACIONES Y CONTADORES
  const navLinkEls = $$('.nav-link');
  const sections = navLinkEls.map(link => $(link.getAttribute('href'))).filter(Boolean);

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinkEls.forEach(link => {
          const isActive = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('active', isActive);
          if (isActive) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(section => sectionObserver.observe(section));

    if (!prefersReducedMotion) {
      document.documentElement.classList.add('js-reveal');
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      $$('.reveal').forEach(el => revealObserver.observe(el));

      const statObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = parseInt(el.dataset.target, 10);
          const start = performance.now();
          const step = (now) => {
            const progress = Math.min((now - start) / 1200, 1);
            el.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
            if (progress < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          observer.unobserve(el);
        });
      }, { threshold: 0.6 });
      $$('.stat-number[data-target]').forEach(el => statObserver.observe(el));
    }
  }

  // 5. RELOJES Y SPARKLINE DEL HERO
  const clocks = [$('#heroClock'), $('#labClock')].filter(Boolean);
  const tickClocks = () => clocks.forEach(c => { c.textContent = timeNow(); });
  tickClocks();
  setInterval(tickClocks, 1000);

  const toPoints = (values, w, h, max) => values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - Math.min(v / max, 1) * (h - 4) - 2}`)
    .join(' ');

  const heroLine = $('#heroSpark polyline');
  if (heroLine) {
    const heroValues = Array.from({ length: 40 }, () => 30 + Math.random() * 10);
    const drawHero = () => {
      heroValues.shift();
      heroValues.push(28 + Math.random() * 14);
      heroLine.setAttribute('points', toPoints(heroValues, 300, 48, 60));
    };
    drawHero();
    if (!prefersReducedMotion) setInterval(drawHero, 1500);
  }

  // ==========================================================
  // 6. LAB: SIMULADOR DE COMMAND CENTER
  // ==========================================================
  const lab = {
    phase: 'idle',          // idle → detected → ticket → escalated → resolved
    scenario: null,
    detectedAt: null,
    escalatedAt: null,
    ticketNum: 1041,
    ticketStatus: 'open',   // open | reassign | escalated | resolved
    escalatedTeam: null,
    evidence: [],
    lastOutput: null,
    triaged: false,
    sound: true
  };

  // 6a. Pestañas accesibles
  const tabs = $$('.tab');
  const tabNames = { dash: 'tab-dash', jira: 'tab-jira', console: 'tab-console', obs: 'tab-obs', abi: 'tab-abi' };

  function selectTab(tab, focus = false) {
    tabs.forEach(t => {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      $(`#${t.getAttribute('aria-controls')}`).classList.toggle('hidden', !selected);
    });
    if (focus) tab.focus();
    if (tab.id === 'tab-obs') requestAnimationFrame(() => renderObs());
  }
  function gotoTab(name) {
    const tab = $(`#${tabNames[name]}`);
    if (tab) selectTab(tab);
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-goto]');
    if (btn) gotoTab(btn.dataset.goto);
  });

  // 6b. Registro de eventos
  const eventLog = $('#eventLog');
  const eventCount = $('#eventCount');
  let events = 0;

  function addEvent(lvl, msg, onClick) {
    if (!eventLog) return;
    const li = document.createElement('li');
    li.dataset.lvl = lvl;
    li.innerHTML = `<time>${timeNow()}</time><span class="lvl">${lvl}</span>`;
    li.append(document.createTextNode(msg));
    if (onClick) {
      li.classList.add('clickable');
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.addEventListener('click', onClick);
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } });
    }
    eventLog.prepend(li);
    while (eventLog.children.length > 40) eventLog.lastElementChild.remove();
    eventCount.textContent = ++events;
  }

  // 6c. Escenarios de incidente
  const okDns = (host, ip) => [
    ['t-white', 'Server:  dc01.clinica.local'],
    ['t-white', `Name:    ${host}.clinica.local`],
    ['t-white', `Address: ${ip}`],
    ['t-ok', L('✔ El nombre resuelve correctamente.', '✔ The name resolves correctly.')]
  ];
  const okTrace = (gw, ip) => [
    ['t-white', `  1    <1 ms    <1 ms    <1 ms  ${gw}`],
    ['t-white', `  2     1 ms     1 ms     1 ms  ${ip}`],
    ['t-ok', L('Traza completa ✔', 'Trace complete ✔')]
  ];
  // Comando de mesa de ayuda, no depende del incidente (no genera evidencia)
  const adCheck = () => ({
    prompt: 'Get-ADUser jperez -Properties Enabled, LockedOut, PasswordExpired',
    lines: [
      ['t-white', 'SamAccountName  : jperez'],
      ['t-ok', 'Enabled         : True'],
      ['t-err', 'LockedOut       : True'],
      ['t-white', 'PasswordExpired : False'],
      ['t-cyan', L('→ Cuenta bloqueada por intentos fallidos: desbloqueo y blanqueo de clave (caso típico de mesa de ayuda).', '→ Account locked after failed attempts: unlock and password reset (a typical help desk case).')]
    ]
  });
  const ts = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
  const teams = () => ({
    infra: { name: L('Equipo de Infraestructura N2', 'Infrastructure Team L2'), channel: 'infra-n2-guardia', mention: '@Infra-N2' },
    devs: { name: L('Equipo Devs (N3)', 'Dev Team (L3)'), channel: 'devs-guardia', mention: '@Devs-N3' }
  });
  const svcName = (svc) => ({
    web: L('Servidor Web 01', 'Web Server 01'),
    api: L('API Pagos', 'Payments API'),
    sql: L('Base de Datos SQL', 'SQL Database'),
    biocom: L('Servidor App Biocom', 'Biocom App Server'),
    holter: L('Servidor Holter · Cardiología', 'Holter Server · Cardiology'),
    turnos: L('API Turnos', 'Appointments API')
  })[svc];

  const SCENARIOS = {
    biocom: () => ({
      svc: 'biocom', host: 'srv-app-biocom', state: 'crit', port: 1433,
      badge: 'CRITICAL 500', detail: 'HTTP 500', lat: 'TIMEOUT',
      priority: 'P1', impact: 'users', team: 'infra',
      summary: L('[P1] Servidor App Biocom caído · CRITICAL HTTP 500 en producción', '[P1] Biocom App Server down · CRITICAL HTTP 500 in production'),
      symptom: L('HTTP 500 Internal Server Error · health-check 3/3 fallidos', 'HTTP 500 Internal Server Error · health check 3/3 failed'),
      l1: L('Evento validado (no es falso positivo).', 'Event validated (not a false positive).'),
      warnEvent: L('srv-app-biocom: latencia > 2000 ms (umbral superado)', 'srv-app-biocom: latency > 2000 ms (threshold exceeded)'),
      critEvent: L('srv-app-biocom: HTTP 500 · health-check 3/3 fallidos. Clic para abrir incidente', 'srv-app-biocom: HTTP 500 · health check 3/3 failed. Click to open incident'),
      triage: L('Triage: la app no llega a la base de datos por el puerto 1433', 'Triage: the app cannot reach the database on port 1433'),
      wrongTeam: L('Devs: el código no cambió y la app no llega a la BD por red. Corresponde a Infraestructura, reasignar.', 'Devs: no code changes and the app cannot reach the DB over the network. This belongs to Infrastructure, please reassign.'),
      resolving: L('Infra N2: regla de firewall restaurada hacia sql-prod-01:1433, reiniciando pool de conexiones', 'Infra L2: firewall rule to sql-prod-01:1433 restored, restarting connection pool'),
      fix: {
        runbook: 'RB-NET-014',
        prompt: 'Enable-NetFirewallRule -DisplayName "APP-to-SQL-1433"; Restart-WebAppPool -Name "BiocomPool"',
        lines: () => [
          ['t-white', L('Regla de firewall "APP-to-SQL-1433" habilitada.', 'Firewall rule "APP-to-SQL-1433" enabled.')],
          ['t-white', L('Pool de aplicaciones "BiocomPool" reiniciado.', 'Application pool "BiocomPool" restarted.')],
          ['t-muted', 'Test-NetConnection sql-prod-01 -Port 1433'],
          ['t-ok', 'TcpTestSucceeded : True'],
          ['t-muted', 'curl https://srv-app-biocom/health'],
          ['t-ok', '200 OK · 0.084s']
        ]
      },
      console: {
        api: {
          prompt: 'curl -s -o /dev/null -w "%{http_code} %{time_total}s" https://srv-app-biocom/health',
          lines: () => [
            ['t-err', '500 30.012s'],
            ['t-cyan', L('→ El health check devuelve 500 y tarda 30 s: se cuelga esperando la BD.', '→ The health check returns 500 and takes 30 s: it hangs waiting for the DB.')]
          ],
          evidence: () => 'curl /health → HTTP 500 (30 s)'
        },
        dns: { prompt: 'nslookup sql-prod-01', lines: () => okDns('sql-prod-01', '10.20.4.15'), evidence: () => L('nslookup sql-prod-01 OK: se descarta DNS', 'nslookup sql-prod-01 OK: DNS ruled out') },
        tracert: {
          prompt: 'tracert -d sql-prod-01',
          lines: () => [
            ['t-white', '  1    <1 ms    <1 ms    <1 ms  10.20.3.1'],
            ['t-white', '  2     1 ms     1 ms     1 ms  10.20.4.15'],
            ['t-cyan', L('→ La ruta llega al host: el bloqueo está en el puerto 1433 (firewall).', '→ The route reaches the host: port 1433 is being blocked (firewall).')]
          ],
          evidence: () => L('tracert sql-prod-01: ruta OK, bloqueo en puerto 1433', 'tracert sql-prod-01: route OK, port 1433 blocked')
        },
        svc: {
          prompt: 'Get-Service BiocomApp | Select Status, Name',
          lines: () => [['t-ok', 'Running  BiocomApp'], ['t-muted', L('→ El servicio está corriendo, pero no llega a la base.', '→ The service is running, but cannot reach the database.')]],
          evidence: () => L('Servicio BiocomApp: Running (no es caída del servicio)', 'BiocomApp service: Running (the service itself is up)')
        },
        res: {
          prompt: 'Get-Counter "\\Processor(_Total)\\% Processor Time","\\Memory\\% Committed Bytes In Use"',
          lines: () => [['t-white', 'CPU 18%   MEM 61%   DISK C: 54%'], ['t-ok', L('→ Recursos normales: no es un problema de capacidad.', '→ Normal resources: not a capacity problem.')]],
          evidence: () => L('srv-app-biocom: CPU 18%, MEM 61% (recursos normales)', 'srv-app-biocom: CPU 18%, MEM 61% (normal resources)')
        },
        log: {
          prompt: 'tail -n 8 /var/log/biocom/app.log',
          lines: () => [
            ['t-muted', `${ts()} INFO  [http] GET /api/turnos 200 64ms`],
            ['t-warn', `${ts()} WARN  [db] pool: esperando conexión libre (30s)...`],
            ['t-err', `${ts()} ERROR [db] Connection TimeOut: Database unreachable on Port 1433 (sql-prod-01)`],
            ['t-err', `${ts()} ERROR [db] java.sql.SQLException: Login timeout expired`],
            ['t-err', `${ts()} ERROR [http] GET /api/turnos 500 Internal Server Error 30012ms`],
            ['t-warn', L('⚠ 214 errores HTTP 500 en los últimos 5 minutos.', '⚠ 214 HTTP 500 errors in the last 5 minutes.')]
          ],
          evidence: () => L('app.log: "Connection TimeOut: Database unreachable on Port 1433" + 214 HTTP 500 en 5 min', 'app.log: "Connection TimeOut: Database unreachable on Port 1433" + 214 HTTP 500 in 5 min')
        },
        sql: {
          prompt: 'sqlcmd -S sql-prod-01,1433 -Q "SELECT @@SERVERNAME, GETDATE();"',
          lines: () => [
            ['t-err', 'Sqlcmd: Error: Microsoft ODBC Driver 17 for SQL Server : TCP Provider: Timeout error [258].'],
            ['t-err', 'Sqlcmd: Error: Login timeout expired.'],
            ['t-err', 'Connection TimeOut: Database unreachable on Port 1433'],
            ['t-cyan', L('→ La BD está OK en Grafana pero no es alcanzable desde la app: red / firewall. Escalar a Infraestructura N2.', '→ The DB is OK in Grafana but unreachable from the app: network / firewall. Escalate to Infrastructure L2.')]
          ],
          evidence: () => L('sqlcmd desde srv-app-biocom: "Login timeout expired · Database unreachable on Port 1433"', 'sqlcmd from srv-app-biocom: "Login timeout expired · Database unreachable on Port 1433"')
        },
        ping: {
          prompt: 'ipconfig && ping -n 4 sql-prod-01',
          lines: () => [
            ['t-white', '   IPv4 Address. . . . : 10.20.3.21'],
            ['t-white', '   Default Gateway . . : 10.20.3.1'],
            ['t-white', 'Reply from 10.20.4.15: bytes=32 time=1ms TTL=127  (x4)'],
            ['t-ok', 'Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)'],
            ['t-warn', L('→ Hay ping al servidor de BD: el host vive, el problema está en el puerto.', '→ The DB server answers ping: the host is up, the problem is the port.')]
          ],
          evidence: () => L('ping sql-prod-01 OK (0% pérdida): el host responde, falla el servicio/puerto', 'ping sql-prod-01 OK (0% loss): host is up, service/port fails')
        },
        port: {
          prompt: 'Test-NetConnection sql-prod-01 -Port 1433',
          lines: () => [
            ['t-warn', 'WARNING: TCP connect to (10.20.4.15 : 1433) failed'],
            ['t-white', 'RemotePort       : 1433'],
            ['t-white', 'PingSucceeded    : True'],
            ['t-err', 'TcpTestSucceeded : False']
          ],
          evidence: () => 'Test-NetConnection sql-prod-01:1433 → Ping OK, TcpTestSucceeded: False'
        }
      }
    }),

    holter: () => ({
      svc: 'holter', host: 'srv-holter-01', state: 'crit', port: 8080,
      badge: 'DOWN', detail: L('sin señal', 'no signal'), lat: 'NO DATA',
      priority: 'P1', impact: 'patients', team: 'infra', notify: L('@Guardia-Cardiología', '@Cardiology-OnCall'),
      summary: L('[P1] Servidor Holter caído · los estudios no llegan a Cardiología', '[P1] Holter server down · studies are not reaching Cardiology'),
      symptom: L('Sin señal de srv-holter-01: los Holters no transfieren el ritmo cardíaco a las PCs de Cardiología. Sin servidor, el estudio no se puede hacer y el paciente no puede ser atendido.', 'No signal from srv-holter-01: Holters are not transferring heart rhythm data to the Cardiology PCs. Without the server the study cannot be done and the patient cannot be seen.'),
      l1: L('Validado con ipconfig y ping desde la PC de Cardiología: la red de la PC está OK, el servidor no responde.', 'Validated with ipconfig and ping from the Cardiology PC: the PC network is OK, the server does not respond.'),
      warnEvent: L('srv-holter-01: sin transacciones de HolterSync hace 5 min', 'srv-holter-01: no HolterSync transactions for 5 min'),
      critEvent: L('srv-holter-01 DOWN · los estudios Holter no llegan a Cardiología. Clic para abrir incidente', 'srv-holter-01 DOWN · Holter studies are not reaching Cardiology. Click to open incident'),
      triage: L('Triage: la PC de Cardiología tiene red, el servidor Holter no responde', 'Triage: the Cardiology PC has network, the Holter server does not respond'),
      wrongTeam: L('Devs: el servidor no responde ni a ping, es un problema de infraestructura. Reasignar a Infra N2.', 'Devs: the server does not even answer ping, this is an infrastructure issue. Reassign to Infra L2.'),
      resolving: L('Infra N2: servidor Holter reiniciado (servicio HolterSync detenido), sincronizando estudios en cola', 'Infra L2: Holter server restarted (HolterSync service was stopped), syncing queued studies'),
      fix: {
        runbook: 'RB-SRV-022',
        prompt: 'Restart-Service -Name HolterSync -Force; Get-Service HolterSync',
        lines: () => [
          ['t-white', 'Status   Name         DisplayName'],
          ['t-white', '------   ----         -----------'],
          ['t-ok', 'Running  HolterSync   Holter Sync Service'],
          ['t-muted', L('Sincronizando estudios en cola…', 'Syncing queued studies…')],
          ['t-ok', L('✔ 14/14 estudios sincronizados', '✔ 14/14 studies synced')]
        ]
      },
      console: {
        api: {
          prompt: 'curl -s -m 10 https://srv-holter-01:8080/status',
          lines: () => [['t-err', 'curl: (28) Connection timed out after 10001 milliseconds']],
          evidence: () => 'curl srv-holter-01:8080/status → timeout (10 s)'
        },
        dns: { prompt: 'nslookup srv-holter-01', lines: () => okDns('srv-holter-01', '10.20.8.40'), evidence: () => L('nslookup srv-holter-01 OK: el nombre resuelve', 'nslookup srv-holter-01 OK: name resolves') },
        tracert: {
          prompt: 'tracert -d srv-holter-01',
          lines: () => [
            ['t-white', '  1    <1 ms    <1 ms    <1 ms  10.20.8.1'],
            ['t-err', '  2     *        *        *     Request timed out.'],
            ['t-err', '  3     *        *        *     Request timed out.'],
            ['t-cyan', L('→ La ruta muere después del gateway de Cardiología: el servidor no responde.', '→ The route dies after the Cardiology gateway: the server does not respond.')]
          ],
          evidence: () => L('tracert srv-holter-01: sin respuesta después de 10.20.8.1', 'tracert srv-holter-01: no response after 10.20.8.1')
        },
        svc: {
          prompt: 'Get-Service -ComputerName srv-holter-01 HolterSync',
          lines: () => [['t-err', "Get-Service : Cannot open Service Control Manager on computer 'srv-holter-01'."], ['t-err', 'The RPC server is unavailable.']],
          evidence: () => L('Get-Service HolterSync: servidor RPC no disponible', 'Get-Service HolterSync: RPC server unavailable')
        },
        res: {
          prompt: 'Get-Counter -ComputerName srv-holter-01 "\\Memory\\% Committed Bytes In Use"',
          lines: () => [['t-err', 'Get-Counter : Unable to connect to the specified computer or the computer is offline.']],
          evidence: () => L('Get-Counter srv-holter-01: equipo fuera de línea', 'Get-Counter srv-holter-01: computer offline')
        },
        log: {
          prompt: 'type C:\\HolterSync\\logs\\cliente.log | tail -6',
          lines: () => [
            ['t-muted', `${ts()} INFO  ${L('Estudio H-2231 recibido del equipo Holter #4', 'Study H-2231 received from Holter device #4')}`],
            ['t-err', `${ts()} ERROR ${L('No se pudo conectar con srv-holter-01:8080 (timeout)', 'Could not connect to srv-holter-01:8080 (timeout)')}`],
            ['t-err', `${ts()} ERROR ${L('Transferencia del estudio H-2231 fallida, reintento 3/3', 'Transfer of study H-2231 failed, retry 3/3')}`],
            ['t-warn', `${ts()} WARN  ${L('6 estudios en cola sin transferir', '6 studies queued, not transferred')}`],
            ['t-warn', L('⚠ Los estudios Holter no llegan a las PCs de Cardiología.', '⚠ Holter studies are not reaching the Cardiology PCs.')]
          ],
          evidence: () => L('HolterSync: "No se pudo conectar con srv-holter-01:8080" · 6 estudios en cola', 'HolterSync: "Could not connect to srv-holter-01:8080" · 6 studies queued')
        },
        sql: {
          prompt: 'SELECT TOP 4 estudio, equipo, estado FROM holter_estudios ORDER BY fecha DESC;',
          lines: () => [
            ['t-white', 'estudio  equipo      estado'],
            ['t-white', '-------  ----------  -----------------------'],
            ['t-err', 'H-2231   Holter #4   PENDIENTE_TRANSFERENCIA'],
            ['t-err', 'H-2230   Holter #2   PENDIENTE_TRANSFERENCIA'],
            ['t-err', 'H-2229   Holter #7   PENDIENTE_TRANSFERENCIA'],
            ['t-ok', 'H-2228   Holter #1   TRANSFERIDO'],
            ['t-cyan', L('→ Las transacciones se cortaron: desde H-2229 nada se transfirió.', '→ Transactions stopped: nothing has been transferred since H-2229.')]
          ],
          evidence: () => L('holter_estudios: 6 estudios en PENDIENTE_TRANSFERENCIA desde H-2229', 'holter_estudios: 6 studies stuck in PENDIENTE_TRANSFERENCIA since H-2229')
        },
        ping: {
          prompt: 'ipconfig && ping -n 4 srv-holter-01',
          lines: () => [
            ['t-white', '   IPv4 Address. . . . : 10.20.8.57'],
            ['t-white', '   Default Gateway . . : 10.20.8.1'],
            ['t-err', 'Request timed out.  (x4)'],
            ['t-err', 'Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)'],
            ['t-cyan', L('→ La PC tiene IP y gateway OK; el servidor Holter no responde. Escalar P1 a Infraestructura.', '→ The PC has a valid IP and gateway; the Holter server does not respond. Escalate P1 to Infrastructure.')]
          ],
          evidence: () => L('ipconfig OK en la PC de Cardiología · ping srv-holter-01: 100% de pérdida', 'ipconfig OK on the Cardiology PC · ping srv-holter-01: 100% loss')
        },
        port: {
          prompt: 'Test-NetConnection srv-holter-01 -Port 8080',
          lines: () => [
            ['t-warn', 'WARNING: Ping to srv-holter-01 failed with status: TimedOut'],
            ['t-white', 'RemotePort       : 8080'],
            ['t-err', 'PingSucceeded    : False'],
            ['t-err', 'TcpTestSucceeded : False']
          ],
          evidence: () => 'Test-NetConnection srv-holter-01:8080 → Ping False, TcpTestSucceeded: False'
        }
      }
    }),

    sql: () => ({
      svc: 'sql', host: 'sql-prod-01', state: 'warn', port: 1433,
      badge: 'WARN DISK 96%', detail: 'DISK D: 96%', lat: 'DISK 96%',
      priority: 'P2', impact: 'risk', team: 'infra',
      summary: L('[P2] Base de Datos SQL · disco de datos al 96%', '[P2] SQL Database · data disk at 96%'),
      symptom: L('Disco D: al 96% en sql-prod-01 y en aumento por el log de transacciones. Si se llena, la BD deja de escribir y cae la operación.', 'Disk D: at 96% on sql-prod-01 and growing because of the transaction log. If it fills up, the DB stops writing and operations go down.'),
      l1: L('Evento preventivo: todavía no hay impacto en usuarios.', 'Preventive event: no user impact yet.'),
      warnEvent: L('sql-prod-01: disco D: supera el 90%', 'sql-prod-01: disk D: above 90%'),
      critEvent: L('sql-prod-01: disco D: al 96% y creciendo. Clic para abrir incidente', 'sql-prod-01: disk D: at 96% and growing. Click to open incident'),
      triage: L('Triage: el log de transacciones ocupa 180 GB', 'Triage: the transaction log takes 180 GB'),
      wrongTeam: L('Devs: no es un problema de la aplicación, es espacio en disco del servidor. Reasignar a Infra N2 (DBA).', 'Devs: not an application issue, it is server disk space. Reassign to Infra L2 (DBA).'),
      resolving: L('Infra N2 (DBA): backup del log de transacciones y liberación de espacio en curso', 'Infra L2 (DBA): transaction log backup and space reclaim in progress'),
      fix: {
        runbook: 'RB-DBA-007',
        prompt: 'sqlcmd -S sql-prod-01 -Q "BACKUP LOG ClinicaDB TO DISK=\'F:\\Backup\\ClinicaDB_log.trn\'; DBCC SHRINKFILE (ClinicaDB_log, 2048)"',
        lines: () => [
          ['t-white', 'Processed 412806 pages for database \'ClinicaDB\', file \'ClinicaDB_log\'.'],
          ['t-white', 'BACKUP LOG successfully processed 412806 pages in 38.214 seconds.'],
          ['t-white', 'DBCC execution completed.'],
          ['t-muted', 'Get-PSDrive E'],
          ['t-ok', L('Disco E: 93 % → 58 % usado', 'Disk E: 93% → 58% used')]
        ]
      },
      console: {
        api: {
          prompt: 'curl -s -o /dev/null -w "%{http_code} %{time_total}s" https://srv-app-biocom/health',
          lines: () => [['t-ok', '200 1.82s'], ['t-warn', L('→ Las apps todavía responden, pero más lento por los autogrow del log.', '→ Apps still respond, but slower because of the log autogrow.')]],
          evidence: () => L('Apps responden 200 pero en 1,8 s (degradación leve)', 'Apps respond 200 but in 1.8 s (slight degradation)')
        },
        dns: { prompt: 'nslookup sql-prod-01', lines: () => okDns('sql-prod-01', '10.20.4.15'), evidence: () => L('nslookup sql-prod-01 OK', 'nslookup sql-prod-01 OK') },
        tracert: { prompt: 'tracert -d sql-prod-01', lines: () => okTrace('10.20.3.1', '10.20.4.15'), evidence: () => L('tracert sql-prod-01: ruta OK', 'tracert sql-prod-01: route OK') },
        svc: {
          prompt: 'Get-Service MSSQLSERVER, SQLSERVERAGENT | Select Status, Name',
          lines: () => [['t-ok', 'Running  MSSQLSERVER'], ['t-ok', 'Running  SQLSERVERAGENT']],
          evidence: () => L('Servicios SQL en Running', 'SQL services Running')
        },
        res: {
          prompt: 'Get-PSDrive D | Select Used, Free',
          lines: () => [['t-white', 'CPU 22%   MEM 70%'], ['t-err', 'DISK D: 96% (19.2 GB libres de 500 GB)'], ['t-cyan', L('→ Al ritmo actual el disco se llena en pocas horas.', '→ At the current rate the disk fills up within hours.')]],
          evidence: () => L('Disco D: 96% (19,2 GB libres de 500 GB)', 'Disk D: 96% (19.2 GB free of 500 GB)')
        },
        log: {
          prompt: 'Get-Content ERRORLOG -Tail 5',
          lines: () => [
            ['t-muted', `${ts()} spid51  Log was backed up 26 hours ago.`],
            ['t-warn', `${ts()} spid64  Autogrow of file 'clinica_log' in database 'clinica' took 18250 ms.`],
            ['t-warn', `${ts()} spid64  Disk D: 96% used (19.2 GB free of 500 GB).`],
            ['t-warn', L('⚠ El log de transacciones crece sin backups recientes.', '⚠ The transaction log keeps growing without recent backups.')]
          ],
          evidence: () => L('ERRORLOG: autogrow de clinica_log (18 s) · disco D: al 96% · último backup de log hace 26 h', 'ERRORLOG: clinica_log autogrow (18 s) · disk D: 96% · last log backup 26 h ago')
        },
        sql: {
          prompt: 'SELECT name, size_gb, used_pct FROM vw_archivos_bd;',
          lines: () => [
            ['t-white', 'name           size_gb  used_pct'],
            ['t-white', '-------------  -------  --------'],
            ['t-white', 'clinica_data   290      71'],
            ['t-err', 'clinica_log    180      99'],
            ['t-cyan', L('→ El log ocupa 180 GB: falta el backup de log. Escalar a Infra N2 (DBA).', '→ The log takes 180 GB: log backup is missing. Escalate to Infra L2 (DBA).')]
          ],
          evidence: () => L('clinica_log: 180 GB al 99% de uso', 'clinica_log: 180 GB, 99% used')
        },
        ping: {
          prompt: 'ipconfig && ping -n 4 sql-prod-01',
          lines: () => [
            ['t-white', '   IPv4 Address. . . . : 10.20.3.21'],
            ['t-white', 'Reply from 10.20.4.15: bytes=32 time=1ms TTL=127  (x4)'],
            ['t-ok', 'Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)'],
            ['t-muted', L('→ Conectividad OK: el problema es de espacio, no de red.', '→ Connectivity OK: this is a space issue, not a network one.')]
          ],
          evidence: () => L('ping sql-prod-01 OK: se descarta problema de red', 'ping sql-prod-01 OK: network issue ruled out')
        },
        port: {
          prompt: 'Test-NetConnection sql-prod-01 -Port 1433',
          lines: () => [
            ['t-white', 'RemotePort       : 1433'],
            ['t-ok', 'TcpTestSucceeded : True'],
            ['t-muted', L('→ El servicio SQL responde.', '→ The SQL service responds.')]
          ],
          evidence: () => 'Test-NetConnection sql-prod-01:1433 → True'
        }
      }
    }),

    turnos: () => ({
      svc: 'turnos', host: 'api-turnos', state: 'warn', port: 443,
      badge: 'WARN MEM 95%', detail: 'MEM 95% · cache 97%', lat: 'MEM 95%',
      priority: 'P2', impact: 'risk', team: 'devs',
      summary: L('[P2] API Turnos · memoria al 95% y caché saturada', '[P2] Appointments API · memory at 95% and cache saturated'),
      symptom: L('Memoria al 95% y caché al 97% en api-turnos. Si se satura, el sistema hospitalario deja de dar turnos.', 'Memory at 95% and cache at 97% on api-turnos. If it saturates, the hospital system stops booking appointments.'),
      l1: L('Limpieza de caché ejecutada por runbook (95% → 71%), pero el consumo vuelve a subir: posible pérdida de memoria.', 'Cache cleanup run per runbook (95% → 71%), but usage climbs again: possible memory leak.'),
      warnEvent: L('api-turnos: memoria > 85%', 'api-turnos: memory > 85%'),
      critEvent: L('api-turnos: memoria 95% · caché 97%. Clic para abrir incidente', 'api-turnos: memory 95% · cache 97%. Click to open incident'),
      triage: L('Triage: tras limpiar la caché la memoria vuelve a subir', 'Triage: memory climbs again after the cache cleanup'),
      wrongTeam: L('Infra: el servidor tiene recursos y la red está OK; la memoria la consume la aplicación. Reasignar a Devs N3.', 'Infra: the server has resources and the network is fine; the application is consuming the memory. Reassign to Devs L3.'),
      resolving: L('Devs N3: hotfix de pérdida de memoria desplegado, reiniciando instancias', 'Devs L3: memory leak hotfix deployed, restarting instances'),
      fix: {
        runbook: 'RB-APP-031',
        prompt: 'kubectl -n prod set image deployment/api-turnos api=registry.local/api-turnos:2.4.1-hotfix && kubectl -n prod rollout status deployment/api-turnos',
        lines: () => [
          ['t-white', 'deployment.apps/api-turnos image updated'],
          ['t-white', 'Waiting for deployment "api-turnos" rollout to finish: 1 of 3 updated replicas are available...'],
          ['t-white', 'Waiting for deployment "api-turnos" rollout to finish: 2 of 3 updated replicas are available...'],
          ['t-ok', 'deployment "api-turnos" successfully rolled out'],
          ['t-ok', L('MEM 46 % · caché 51 %', 'MEM 46% · cache 51%')]
        ]
      },
      console: {
        api: {
          prompt: 'curl -s -o /dev/null -w "%{http_code} %{time_total}s" https://api-turnos/health',
          lines: () => [['t-warn', '200 2.41s'], ['t-cyan', L('→ Responde, pero 30 veces más lento que lo normal (80 ms).', '→ It responds, but 30 times slower than normal (80 ms).')]],
          evidence: () => L('curl api-turnos/health → 200 en 2,41 s (normal 80 ms)', 'curl api-turnos/health → 200 in 2.41 s (normal 80 ms)')
        },
        dns: { prompt: 'nslookup api-turnos', lines: () => okDns('api-turnos', '10.20.5.40'), evidence: () => L('nslookup api-turnos OK', 'nslookup api-turnos OK') },
        tracert: { prompt: 'tracert -d api-turnos', lines: () => okTrace('10.20.3.1', '10.20.5.40'), evidence: () => L('tracert api-turnos: ruta OK', 'tracert api-turnos: route OK') },
        svc: {
          prompt: 'Get-Service api-turnos | Select Status, StartTime',
          lines: () => [['t-ok', L('Running   iniciado hace 41 días', 'Running   started 41 days ago')], ['t-muted', L('→ Sin reinicios: la memoria se viene acumulando.', '→ No restarts: memory has been piling up.')]],
          evidence: () => L('Servicio api-turnos: Running, 41 días sin reinicio', 'api-turnos service: Running, 41 days without restart')
        },
        res: {
          prompt: 'Get-Counter "\\Memory\\% Committed Bytes In Use"; Get-CacheStats',
          lines: () => [['t-white', 'CPU 64%'], ['t-err', 'MEM 95% (3.8 / 4 GB)   CACHE 97%']],
          evidence: () => L('api-turnos: MEM 95% (3,8/4 GB), caché 97%', 'api-turnos: MEM 95% (3.8/4 GB), cache 97%')
        },
        log: {
          prompt: 'tail -n 6 /var/log/api-turnos/app.log',
          lines: () => [
            ['t-warn', `${ts()} WARN  [jvm] heap 95% (3.8 / 4 GB)`],
            ['t-warn', `${ts()} WARN  [cache] evictions/s 1240 · hit ratio 41%`],
            ['t-ok', `${ts()} INFO  ${L('Runbook L1: limpieza de caché ejecutada → MEM 95% → 71%', 'L1 runbook: cache cleanup executed → MEM 95% → 71%')}`],
            ['t-warn', `${ts()} WARN  [jvm] heap 83% ${L('a los 10 min', 'after 10 min')}`],
            ['t-cyan', L('→ El consumo vuelve a subir después de limpiar: posible pérdida de memoria. Escalar a Devs N3.', '→ Usage climbs again after the cleanup: possible memory leak. Escalate to Devs L3.')]
          ],
          evidence: () => L('app.log: heap 95%, limpieza de caché → 71%, vuelve a 83% en 10 min', 'app.log: heap 95%, cache cleanup → 71%, back to 83% in 10 min')
        },
        sql: {
          prompt: 'SELECT COUNT(*) AS sesiones FROM turnos_sesiones WHERE activa = 1;',
          lines: () => [
            ['t-white', 'sesiones'],
            ['t-white', '--------'],
            ['t-warn', '48213'],
            ['t-cyan', L('→ Las sesiones no se liberan (normal: ~3.000).', '→ Sessions are not being released (normal: ~3,000).')]
          ],
          evidence: () => L('turnos_sesiones: 48.213 sesiones activas (normal ~3.000)', 'turnos_sesiones: 48,213 active sessions (normal ~3,000)')
        },
        ping: {
          prompt: 'ipconfig && ping -n 4 api-turnos',
          lines: () => [
            ['t-white', '   IPv4 Address. . . . : 10.20.3.21'],
            ['t-white', 'Reply from 10.20.5.40: bytes=32 time=2ms TTL=127  (x4)'],
            ['t-ok', 'Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)'],
            ['t-muted', L('→ Red OK: el problema es de la aplicación.', '→ Network OK: the issue is in the application.')]
          ],
          evidence: () => L('ping api-turnos OK: se descarta problema de red', 'ping api-turnos OK: network issue ruled out')
        },
        port: {
          prompt: 'Test-NetConnection api-turnos -Port 443',
          lines: () => [
            ['t-white', 'RemotePort       : 443'],
            ['t-ok', 'TcpTestSucceeded : True'],
            ['t-warn', L('→ Responde, pero con tiempos de 2,4 s por la presión de memoria.', '→ It responds, but with 2.4 s response times due to memory pressure.')]
          ],
          evidence: () => L('api-turnos:443 responde con 2,4 s de latencia', 'api-turnos:443 responds with 2.4 s latency')
        }
      }
    })
  };
  const sc = () => (lab.scenario ? SCENARIOS[lab.scenario]() : null);

  // Salidas de consola cuando todo está sano
  const healthyOutput = (cmd, host) => ({
    api: { prompt: `curl -s -o /dev/null -w "%{http_code} %{time_total}s" https://${host}/health`, lines: [['t-ok', '200 0.081s']] },
    dns: { prompt: `nslookup ${host}`, lines: okDns(host, '10.20.3.21') },
    tracert: { prompt: `tracert -d ${host}`, lines: okTrace('10.20.3.1', '10.20.3.21') },
    svc: { prompt: 'Get-Service BiocomApp | Select Status, Name', lines: [['t-ok', 'Running  BiocomApp']] },
    res: { prompt: 'Get-Counter (CPU / MEM / DISK)', lines: [['t-ok', 'CPU 15%   MEM 58%   DISK C: 54%']] },
    log: { prompt: `tail -n 4 /var/log/${host}/app.log`, lines: [
      ['t-muted', `${ts()} INFO  [http] GET /health 200 9ms`],
      ['t-muted', `${ts()} INFO  [db] pool: 12/50`],
      ['t-ok', L('✔ Sin errores en los últimos 15 minutos.', '✔ No errors in the last 15 minutes.')]] },
    sql: { prompt: 'sqlcmd -S sql-prod-01,1433 -Q "SELECT @@SERVERNAME, GETDATE();"', lines: [
      ['t-white', `SQL-PROD-01       ${ts()}`],
      ['t-ok', L('(1 fila) ✔ Consulta OK en 11 ms', '(1 row) ✔ Query OK in 11 ms')]] },
    ping: { prompt: `ipconfig && ping -n 4 ${host}`, lines: [
      ['t-white', '   IPv4 Address. . . . : 10.20.3.21'],
      ['t-white', '   Default Gateway . . : 10.20.3.1'],
      ['t-ok', 'Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)']] },
    port: { prompt: `Test-NetConnection ${host} -Port 443`, lines: [
      ['t-ok', 'TcpTestSucceeded : True']] }
  })[cmd];

  // 6d. Línea de tiempo y barra de estado
  const stepOrder = ['detect', 'triage', 'ticket', 'escalate', 'resolve'];
  function updateSteps() {
    const done = {
      detect: lab.phase !== 'idle',
      triage: lab.triaged,
      ticket: ['ticket', 'escalated', 'resolved'].includes(lab.phase),
      escalate: ['escalated', 'resolved'].includes(lab.phase),
      resolve: lab.phase === 'resolved'
    };
    const current = stepOrder.find(s => !done[s]);
    $$('#incidentSteps li').forEach(li => {
      const s = li.dataset.step;
      li.classList.toggle('done', done[s]);
      li.classList.toggle('current', lab.phase !== 'idle' && s === current);
    });
  }

  const incidentActive = () => ['detected', 'ticket', 'escalated'].includes(lab.phase);

  function updateGlobal() {
    const crit = $$('.svc[data-state="crit"]').length;
    const warn = $$('.svc[data-state="warn"], .svc[data-state="recovering"]').length;
    const total = $$('.svc').length;
    $('#svcOkCount').textContent = `${total - crit - warn}/${total}`;
    $('#openIncidents').textContent = incidentActive() ? 1 : 0;
    const dot = $('#globalDot');
    const status = $('#globalStatus');
    if (crit) {
      dot.className = 'h-2.5 w-2.5 rounded-full bg-cc-crit animate-pulse';
      status.className = 'text-cc-crit';
      status.textContent = L('MAJOR OUTAGE · 1 SERVICIO CRÍTICO', 'MAJOR OUTAGE · 1 CRITICAL SERVICE');
    } else if (warn) {
      dot.className = 'h-2.5 w-2.5 rounded-full bg-cc-warn animate-pulse';
      status.className = 'text-cc-warn';
      status.textContent = L('DEGRADED · 1 SERVICIO EN ALERTA', 'DEGRADED · 1 SERVICE IN WARNING');
    } else {
      dot.className = 'h-2.5 w-2.5 rounded-full bg-cc-ok';
      status.className = 'text-cc-ok';
      status.textContent = 'ALL SYSTEMS OPERATIONAL';
    }
    $('#jiraBadge').classList.toggle('hidden', !['detected', 'ticket'].includes(lab.phase));
    if ($('#obsBadge')) $('#obsBadge').classList.toggle('hidden', !incidentActive());
    $('#consoleHost').textContent = incidentActive() ? sc().host : 'srv-app-biocom';
    if (typeof setTermPrompt === 'function') setTermPrompt();
  }

  function renderDashHint() {
    const hint = $('#dashHint');
    if (!hint) return;
    if (lab.phase === 'idle') {
      hint.innerHTML = L('<span class="text-cc-cyan">tip:</span> elegí un escenario y presioná <b class="text-white">Simular Evento de Caída</b>. Después seguí el incidente por las pestañas.',
        '<span class="text-cc-cyan">tip:</span> pick a scenario and press <b class="text-white">Simulate Outage Event</b>. Then follow the incident through the tabs.');
    } else if (lab.phase === 'resolved') {
      hint.innerHTML = L('<span class="text-cc-ok">ok:</span> incidente resuelto. Mirá cómo quedaron los KPIs en <button type="button" class="underline text-white" data-goto="obs">4 · Observabilidad</button> o reiniciá el escenario desde Tickets.',
        '<span class="text-cc-ok">ok:</span> incident resolved. See the updated KPIs in <button type="button" class="underline text-white" data-goto="obs">4 · Observability</button> or reset the scenario from Tickets.');
    } else {
      hint.innerHTML = L(`<span class="text-cc-crit">alerta:</span> hacé clic en <b class="text-white">${svcName(sc().svc)}</b> para registrar y escalar el incidente.`,
        `<span class="text-cc-crit">alert:</span> click <b class="text-white">${svcName(sc().svc)}</b> to log and escalate the incident.`);
    }
  }

  // 6e. Widget 1: tarjetas de servicio con métricas en vivo
  const services = $$('.svc').map(card => {
    const base = { web: 42, api: 88, sql: 12, biocom: 65, holter: 30, turnos: 75 }[card.dataset.svc] || 50;
    return {
      card,
      base,
      values: Array.from({ length: 30 }, () => base + (Math.random() - 0.5) * base * 0.3),
      line: $('.spark polyline', card),
      lat: $('.svc-lat', card),
      hostEl: $('.svc-host', card),
      badge: $('.svc-badge', card)
    };
  });
  const svcBy = (id) => services.find(s => s.card.dataset.svc === id);

  function tickServices() {
    services.forEach(s => {
      const state = s.card.dataset.state;
      const max = s.base * 2.6;
      let v;
      if (state === 'crit') v = max;
      else if (state === 'warn') v = s.base * (2 + Math.random() * 0.4);
      else if (state === 'recovering') v = s.base * (1.4 + Math.random() * 0.3);
      else v = s.base + (Math.random() - 0.5) * s.base * 0.35;
      s.values.shift();
      s.values.push(v);
      s.line.setAttribute('points', toPoints(s.values, 200, 40, max));
      s.lat.textContent = (state === 'crit' || state === 'warn') && lab.scenario === s.card.dataset.svc
        ? sc().lat
        : `${Math.round(v)} ms`;
    });
  }
  if (services.length) {
    tickServices();
    setInterval(tickServices, prefersReducedMotion ? 4000 : 2000);
  }

  function setServiceState(s, state) {
    s.card.dataset.state = state;
    const scen = sc();
    if (state === 'crit' || state === 'warn') {
      s.badge.textContent = scen.badge;
      s.hostEl.textContent = `${s.card.dataset.host} · ${scen.detail}`;
    } else if (state === 'recovering') {
      s.badge.textContent = 'RECOVERING';
      s.hostEl.textContent = `${s.card.dataset.host} · ${L('normalizando', 'recovering')}`;
    } else {
      s.badge.textContent = 'OK';
      s.hostEl.textContent = `${s.card.dataset.host} · ${s.card.dataset.detail}`;
    }
  }

  // "Beep" visual + sonoro (opcional)
  let audioCtx = null;
  function beep(critical) {
    const flash = $('#alertFlash');
    if (flash && !prefersReducedMotion) {
      flash.classList.remove('on');
      void flash.offsetWidth;
      flash.classList.add('on');
    }
    if (!lab.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      (critical ? [0, 0.28] : [0]).forEach(offset => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.value = critical ? 880 : 660;
        gain.gain.setValueAtTime(0.0001, audioCtx.currentTime + offset);
        gain.gain.exponentialRampToValueAtTime(0.06, audioCtx.currentTime + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + offset + 0.2);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + offset);
        osc.stop(audioCtx.currentTime + offset + 0.22);
      });
    } catch (e) { /* sin audio disponible */ }
  }

  const soundToggle = $('#soundToggle');
  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      lab.sound = !lab.sound;
      soundToggle.setAttribute('aria-pressed', String(lab.sound));
      soundToggle.querySelector('i').className = lab.sound ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
    });
  }

  const simulateBtn = $('#simulateBtn');
  const scenarioSelect = $('#scenarioSelect');
  const openIncidentBtn = $('#openIncidentBtn');

  function simulateOutage(forced) {
    if (lab.phase !== 'idle') return false;
    let id = forced || (scenarioSelect ? scenarioSelect.value : 'random');
    if (!SCENARIOS[id]) {
      const ids = Object.keys(SCENARIOS);
      id = ids[Math.floor(Math.random() * ids.length)];
    }
    lab.scenario = id;
    lab.phase = 'detected';
    lab.detectedAt = Date.now();
    const scen = sc();
    const s = svcBy(scen.svc);
    setServiceState(s, scen.state);
    s.card.classList.add('shake');
    setTimeout(() => s.card.classList.remove('shake'), 500);
    s.card.appendChild(openIncidentBtn);
    openIncidentBtn.classList.remove('hidden');
    tickServices();
    beep(scen.state === 'crit');
    simulateBtn.disabled = true;
    if (scenarioSelect) scenarioSelect.disabled = true;
    addEvent('WARN', scen.warnEvent);
    obsHook.detected(scen);
    setTimeout(() => addEvent(scen.state === 'crit' ? 'CRIT' : 'WARN', scen.critEvent, openIncident), 350);
    updateGlobal();
    updateSteps();
    renderDashHint();
    return true;
  }

  function openIncident() {
    if (lab.phase === 'detected') {
      const scen = sc();
      lab.phase = 'ticket';
      lab.ticketNum++;
      lab.ticketStatus = 'open';
      $('#ticketKey').textContent = `MON-${lab.ticketNum}`;
      $('#jPriority').value = scen.priority;
      $('#jImpact').value = scen.impact;
      $('#jiraEmpty').classList.add('hidden');
      $('#jiraForm').classList.remove('hidden');
      $('#escalateBtn').disabled = false;
      $('#chatMsg').classList.add('hidden');
      renderTicket();
      obsHook.ticket(`MON-${lab.ticketNum}`);
      addEvent('INFO', L(`Ticket MON-${lab.ticketNum} creado en Jira · Prioridad ${scen.priority}`, `Ticket MON-${lab.ticketNum} created in Jira · Priority ${scen.priority}`));
      updateGlobal();
      updateSteps();
    }
    if (lab.phase !== 'idle') gotoTab('jira');
  }

  if (simulateBtn) simulateBtn.addEventListener('click', () => simulateOutage());
  if (openIncidentBtn) openIncidentBtn.addEventListener('click', (e) => { e.stopPropagation(); openIncident(); });
  services.forEach(s => s.card.addEventListener('click', () => {
    if (incidentActive() && lab.scenario === s.card.dataset.svc) openIncident();
  }));

  // Botones "Reproducir en el LAB" de los casos reales
  $$('.case-lab[data-scenario]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.scenario;
      if (scenarioSelect) scenarioSelect.value = id;
      if (lab.phase === 'resolved') resetScenario(true);
      gotoTab('dash');
      scrollToEl($('#lab'));
      if (lab.phase === 'idle') setTimeout(() => simulateOutage(id), prefersReducedMotion ? 0 : 700);
    });
  });

  // 6f. Widget 2: ticket de Jira y escalamiento
  const selectedTeam = () => ($('input[name="jTeam"]:checked') || {}).value || 'infra';
  const selectedText = (sel) => { const el = $(sel); return el && el.selectedOptions[0] ? el.selectedOptions[0].textContent.trim() : ''; };

  function updateDescription() {
    const desc = $('#jDesc');
    const scen = sc();
    if (!desc || !scen) return;
    const detected = lab.detectedAt ? new Date(lab.detectedAt).toLocaleTimeString('es-AR', { hour12: false }) : '--';
    const evidence = lab.evidence.length
      ? lab.evidence.map(e => `  - ${e.text()}`).join('\n')
      : L('  - (pendiente: adjuntar desde la Consola de Diagnóstico)', '  - (pending: attach from the Diagnostics Console)');
    desc.value =
`[${L('Detección', 'Detection')}] ${detected} · Grafana: ${scen.badge} ${L('en', 'on')} ${scen.host}
[${L('Síntoma', 'Symptom')}] ${scen.symptom}
[${L('Impacto', 'Impact')}] ${selectedText('#jImpact')}
[${L('Evidencia', 'Evidence')}]
${evidence}
[${L('Acción L1', 'L1 action')}] ${scen.l1} ${L('Se escala a', 'Escalating to')} ${teams()[selectedTeam()].name}.`;
  }

  function updateEvidenceHint() {
    const hint = $('#evidenceHint');
    if (!hint) return;
    if (lab.evidence.length) {
      hint.className = 'mt-2 font-mono text-xs text-cc-ok';
      hint.innerHTML = `<i class="fa-solid fa-paperclip" aria-hidden="true"></i> ${L(`${lab.evidence.length} evidencia(s) adjunta(s) desde la consola.`, `${lab.evidence.length} piece(s) of evidence attached from the console.`)}`;
    } else {
      hint.className = 'mt-2 font-mono text-xs text-cc-warn';
      hint.innerHTML = `<i class="fa-solid fa-circle-info" aria-hidden="true"></i> ${L('Sin evidencia adjunta.', 'No evidence attached.')} <button type="button" class="underline hover:text-white" data-goto="console">${L('Ir a la Consola de Diagnóstico', 'Go to the Diagnostics Console')}</button> ${L('para justificar el escalamiento.', 'to justify the escalation.')}`;
    }
  }

  function renderTicket() {
    const scen = sc();
    if (!scen) return;
    $('#jSummary').value = scen.summary;
    const status = $('#ticketStatus');
    status.dataset.status = lab.ticketStatus === 'reassign' ? 'open' : lab.ticketStatus;
    status.textContent = {
      open: L('ABIERTO', 'OPEN'),
      reassign: L('REASIGNAR', 'REASSIGN'),
      escalated: `${L('ESCALADO', 'ESCALATED')} · ${lab.escalatedTeam ? teams()[lab.escalatedTeam].name.toUpperCase() : ''}`,
      resolved: L('RESUELTO', 'RESOLVED')
    }[lab.ticketStatus];
    updateDescription();
    updateEvidenceHint();
  }

  ['#jImpact', '#jPriority'].forEach(sel => $(sel) && $(sel).addEventListener('change', updateDescription));
  $$('input[name="jTeam"]').forEach(r => r.addEventListener('change', updateDescription));

  const fmtDuration = (ms) => {
    const s = Math.max(1, Math.round(ms / 1000));
    return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
  };

  function renderChat({ app, channel, author, avatar, color, html, card }) {
    const chat = $('#chatMsg');
    chat.dataset.app = app;
    chat.innerHTML = `
      <div class="chat-top"><i class="${app === 'teams' ? 'fa-brands fa-microsoft' : 'fa-brands fa-slack'}" aria-hidden="true"></i> ${app === 'teams' ? 'Microsoft Teams' : 'Slack'} · #${channel}</div>
      <div class="chat-body">
        <div class="chat-avatar" style="background:${color}">${avatar}</div>
        <div class="min-w-0 flex-1">
          <p><b class="text-white">${author}</b> <span class="text-xs text-cc-muted">${timeNow()}</span></p>
          <p class="mt-1">${html}</p>
          ${card ? '<div class="chat-card"></div>' : ''}
        </div>
      </div>`;
    if (card) $('.chat-card', chat).textContent = card;
    chat.classList.remove('hidden');
  }

  const jiraForm = $('#jiraForm');
  if (jiraForm) {
    jiraForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (lab.phase !== 'ticket') return;
      const scen = sc();
      const teamId = selectedTeam();
      const team = teams()[teamId];
      const app = $('#jChannel').value;
      const key = `MON-${lab.ticketNum}`;
      const priority = $('#jPriority').value;

      // Equipo equivocado: el ticket rebota, como pasa en la vida real
      if (teamId !== scen.team) {
        lab.ticketStatus = 'reassign';
        renderTicket();
        renderChat({
          app, channel: team.channel, author: team.name, avatar: teamId === 'devs' ? 'DV' : 'N2', color: '#64748b',
          html: `<span class="mention">@Command-Center-L1</span> ${scen.wrongTeam.replace(/</g, '&lt;')}`
        });
        addEvent('WARN', L(`${key} rebotado por ${team.name}: reasignar`, `${key} bounced by ${team.name}: reassign`));
        return;
      }

      lab.phase = 'escalated';
      lab.escalatedAt = Date.now();
      lab.ticketStatus = 'escalated';
      lab.escalatedTeam = teamId;
      renderTicket();
      $('#escalateBtn').disabled = true;
      $('#resolveBtn').classList.remove('hidden');
      $('#mttaValue').textContent = fmtDuration(lab.escalatedAt - lab.detectedAt);
      obsHook.escalated(priority);

      const evidenceLine = lab.evidence.length
        ? `${L('Evidencia', 'Evidence')}: ${lab.evidence[lab.evidence.length - 1].text()}`
        : `${L('Evidencia', 'Evidence')}: ${L('pendiente', 'pending')}`;
      const mentions = `<span class="mention">${team.mention}</span>${scen.notify ? ` <span class="mention">${scen.notify}</span>` : ''}`;
      renderChat({
        app, channel: team.channel, author: 'Command Center L1', avatar: 'CC', color: scen.state === 'crit' ? '#ef4444' : '#f59e0b',
        html: `${mentions} ${scen.state === 'crit' ? '🚨' : '⚠️'} <b>${L('Incidente', 'Incident')} ${priority} ${L('escalado', 'escalated')}</b>: ${scen.summary.replace(/^\[P\d\]\s*/, '')}. ${L('Por favor confirmar toma del ticket; sigo monitoreando y actualizo el hilo.', 'Please confirm you are taking the ticket; I keep monitoring and will update the thread.')}`,
        card: `Ticket: ${key} · ${priority}\n${L('Servicio', 'Service')}: ${scen.host}\n${L('Impacto', 'Impact')}: ${selectedText('#jImpact')}\n${evidenceLine}\n${L('Asignado a', 'Assigned to')}: ${team.name}`
      });

      addEvent('ESC', L(`${key} escalado a ${team.name} vía ${app === 'teams' ? 'Teams' : 'Slack'}`, `${key} escalated to ${team.name} via ${app === 'teams' ? 'Teams' : 'Slack'}`));
      setTimeout(() => {
        if (lab.phase === 'escalated') addEvent('INFO', L(`${team.name}: ticket ${key} tomado ✔`, `${team.name}: ticket ${key} acknowledged ✔`));
      }, 1800);
      updateGlobal();
      updateSteps();
    });
  }

  // La resolución se hace desde la consola: el equipo resolutor manda el comando del runbook,
  // queda escrito en la línea de comandos y se ejecuta con Enter.
  const resolveBtn = $('#resolveBtn');
  function resolveIncident() {
    {
      if (lab.phase !== 'escalated') return;
      const scen = sc();
      const s = svcBy(scen.svc);
      resolveBtn.disabled = true;
      setServiceState(s, 'recovering');
      addEvent('INFO', scen.resolving);
      updateGlobal();
      setTimeout(() => {
        lab.phase = 'resolved';
        lab.ticketStatus = 'resolved';
        setServiceState(s, 'ok');
        openIncidentBtn.classList.add('hidden');
        renderTicket();
        obsHook.resolved();
        addEvent('OK', L(`${scen.host} recuperado · MON-${lab.ticketNum} resuelto · MTTR ${fmtDuration(Date.now() - lab.detectedAt)}`, `${scen.host} recovered · MON-${lab.ticketNum} resolved · MTTR ${fmtDuration(Date.now() - lab.detectedAt)}`));
        resolveBtn.classList.add('hidden');
        resolveBtn.disabled = false;
        $('#resetBtn').classList.remove('hidden');
        renderDashHint();
        updateGlobal();
        updateSteps();
        appendLine('t-ok', L(`✔ ${scen.host} operativo · MON-${lab.ticketNum} resuelto`, `✔ ${scen.host} operational · MON-${lab.ticketNum} resolved`));
        appendLine('t-muted', L('→ Mirá el impacto en la pestaña 4 · Observabilidad.', '→ See the impact in tab 4 · Observability.'));
        setTermPrompt();
      }, 2600);
    }
  }
  if (resolveBtn) resolveBtn.addEventListener('click', () => prepareFix());

  function resetScenario(silent) {
    obsHook.reset();
    if (lab.scenario) setServiceState(svcBy(sc().svc), 'ok');
    lab.phase = 'idle';
    lab.scenario = null;
    lab.detectedAt = lab.escalatedAt = null;
    lab.evidence = [];
    lab.lastOutput = null;
    lab.triaged = false;
    lab.ticketStatus = 'open';
    lab.escalatedTeam = null;
    simulateBtn.disabled = false;
    if (scenarioSelect) scenarioSelect.disabled = false;
    openIncidentBtn.classList.add('hidden');
    $('#jiraForm').classList.add('hidden');
    $('#jiraEmpty').classList.remove('hidden');
    $('#resetBtn').classList.add('hidden');
    $('#attachEvidenceBtn').classList.add('hidden');
    $('#attachMsg').textContent = '';
    $('#mttaValue').textContent = '—';
    $('input[name="jTeam"][value="infra"]').checked = true;
    if (!silent) addEvent('INFO', L('Escenario reiniciado · todos los servicios operativos', 'Scenario reset · all services operational'));
    renderDashHint();
    updateGlobal();
    updateSteps();
    gotoTab('dash');
  }
  if ($('#resetBtn')) $('#resetBtn').addEventListener('click', () => resetScenario());

  // 6g. Widget 3: consola de diagnóstico
  const termOut = $('#termOut');
  const terminal = termOut ? termOut.parentElement : null;
  const attachBtn = $('#attachEvidenceBtn');
  let termBusy = false;

  function appendLine(cls, text) {
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = text;
    termOut.append('\n', span);
    terminal.scrollTop = terminal.scrollHeight;
  }

  function runCommand(name) {
    if (!termOut || termBusy) return;
    if (name === 'clear') {
      termOut.innerHTML = '';
      return;
    }
    const active = incidentActive();
    const host = active ? sc().host : 'srv-app-biocom';
    const def = name === 'ad' ? adCheck() : (active ? sc().console[name] : healthyOutput(name, host));
    const lines = typeof def.lines === 'function' ? def.lines() : def.lines;
    termBusy = true;
    $$('.cmd-btn').forEach(b => { b.disabled = true; });
    appendLine('t-cyan', `ops@${host}:~$ ${def.prompt}`);
    let i = 0;
    const next = () => {
      if (i < lines.length) {
        appendLine(lines[i][0], lines[i][1]);
        i++;
        setTimeout(next, prefersReducedMotion ? 0 : 160);
        return;
      }
      termBusy = false;
      $$('.cmd-btn').forEach(b => { b.disabled = false; });
      if (active && def.evidence) {
        lab.lastOutput = { id: `${lab.scenario}-${name}`, text: def.evidence };
        if (!lab.triaged) {
          lab.triaged = true;
          addEvent('INFO', sc().triage);
          updateSteps();
        }
        const already = lab.evidence.some(e => e.id === lab.lastOutput.id);
        attachBtn.classList.toggle('hidden', already);
        $('#attachMsg').textContent = already ? L('✔ Esta evidencia ya está en el ticket', '✔ This evidence is already in the ticket') : '';
      } else {
        attachBtn.classList.add('hidden');
        $('#attachMsg').textContent = '';
      }
    };
    setTimeout(next, prefersReducedMotion ? 0 : 220);
  }

  $$('.cmd-btn').forEach(btn => btn.addEventListener('click', () => runCommand(btn.dataset.cmd)));

  // Línea de comandos de la consola
  const termForm = $('#termForm');
  const termInput = $('#termInput');
  const termPromptEl = $('#termPrompt');
  const normCmd = (s) => s.replace(/\s+/g, ' ').trim().toLowerCase();
  function setTermPrompt() {
    if (!termPromptEl) return;
    const host = incidentActive() ? sc().host : 'srv-app-biocom';
    termPromptEl.textContent = `ops@${host}:~$`;
    if (lab.phase !== 'escalated' && lab.fixReady) { lab.fixReady = false; termInput.value = ''; }
  }
  // Paso 1: el botón "Simular resolución del equipo" lleva a la consola con el comando ya escrito
  function prepareFix() {
    if (lab.phase !== 'escalated' || !termInput) return;
    const scen = sc();
    const team = teams()[lab.escalatedTeam || scen.team];
    gotoTab('console');
    setTermPrompt();
    if (!lab.fixReady) {
      lab.fixReady = true;
      appendLine('t-warn', L(`# ${team.name} aprobó el runbook ${scen.fix.runbook} para MON-${lab.ticketNum}.`, `# ${team.name} approved runbook ${scen.fix.runbook} for MON-${lab.ticketNum}.`));
      appendLine('t-warn', L('# Sesión con permisos elevados por 15 min. Revisá el comando y presioná Enter para ejecutarlo.', '# Elevated session for 15 min. Review the command and press Enter to run it.'));
      addEvent('INFO', L(`${team.name}: runbook ${scen.fix.runbook} listo en la consola`, `${team.name}: runbook ${scen.fix.runbook} ready in the console`));
    }
    termInput.value = scen.fix.prompt;
    termInput.focus({ preventScroll: true });
    termInput.setSelectionRange(termInput.value.length, termInput.value.length);
    const panel = $('#panel-console');
    if (panel) scrollToEl(panel);
  }
  // Comandos que se pueden escribir a mano (equivalen a los botones)
  const TYPED = [
    [/^(cls|clear)$/, 'clear'], [/^(ipconfig|ping)\b/, 'ping'], [/^(nslookup|resolve-dnsname)\b/, 'dns'],
    [/^(tracert|traceroute)\b/, 'tracert'], [/^(test-netconnection|telnet|nc)\b/, 'port'], [/^curl\b/, 'api'],
    [/^(get-service|sc query|systemctl)\b/, 'svc'], [/^(top|get-counter|get-psdrive|df)\b/, 'res'],
    [/^(get-content|tail|type)\b/, 'log'], [/^(sqlcmd|select)\b/, 'sql'], [/^get-aduser\b/, 'ad']
  ];
  function runFix() {
    const scen = sc();
    const host = scen.host;
    const lines = scen.fix.lines();
    termBusy = true;
    termInput.disabled = true;
    $$('.cmd-btn').forEach(b => { b.disabled = true; });
    appendLine('t-cyan', `ops@${host}:~$ ${scen.fix.prompt}`);
    termInput.value = '';
    lab.fixReady = false;
    let i = 0;
    const next = () => {
      if (i < lines.length) {
        appendLine(lines[i][0], lines[i][1]);
        i++;
        setTimeout(next, prefersReducedMotion ? 0 : 320);
        return;
      }
      termBusy = false;
      termInput.disabled = false;
      $$('.cmd-btn').forEach(b => { b.disabled = false; });
      addEvent('INFO', L(`Runbook ${scen.fix.runbook} ejecutado en ${host}`, `Runbook ${scen.fix.runbook} executed on ${host}`));
      resolveIncident();
    };
    setTimeout(next, prefersReducedMotion ? 0 : 260);
  }
  if (termForm) {
    termForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (termBusy) return;
      const raw = termInput.value.trim();
      if (!raw) return;
      if (lab.phase === 'escalated' && lab.fixReady && normCmd(raw) === normCmd(sc().fix.prompt)) { runFix(); return; }
      const cmd = normCmd(raw);
      if (cmd === 'help' || cmd === 'ayuda') {
        appendLine('t-cyan', `${termPromptEl.textContent} ${raw}`);
        appendLine('t-white', L('Comandos: ipconfig, ping, nslookup, tracert, Test-NetConnection, curl, Get-Service, Get-Counter, Get-Content, sqlcmd, Get-ADUser, cls', 'Commands: ipconfig, ping, nslookup, tracert, Test-NetConnection, curl, Get-Service, Get-Counter, Get-Content, sqlcmd, Get-ADUser, cls'));
        appendLine('t-muted', L('¿Qué significa cada uno? Preguntale a Abi, por ejemplo: "¿qué es nslookup?"', 'What does each one mean? Ask Abi, for example: "what is nslookup?"'));
        termInput.value = '';
        return;
      }
      const hit = TYPED.find(([re]) => re.test(cmd));
      termInput.value = '';
      if (hit) { runCommand(hit[1]); return; }
      appendLine('t-cyan', `${termPromptEl.textContent} ${raw}`);
      appendLine('t-err', L(`"${raw.split(' ')[0]}" no se reconoce como comando. Escribí help para ver la lista.`, `"${raw.split(' ')[0]}" is not recognized as a command. Type help for the list.`));
      if (lab.phase === 'escalated' && lab.fixReady) appendLine('t-muted', L('↑ Flecha arriba recupera el comando del runbook.', '↑ Arrow up brings back the runbook command.'));
    });
    termInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && lab.phase === 'escalated' && lab.fixReady) {
        e.preventDefault();
        termInput.value = sc().fix.prompt;
      }
    });
    if (terminal) terminal.addEventListener('click', () => { if (!window.getSelection().toString()) termInput.focus({ preventScroll: true }); });
  }

  if (attachBtn) {
    attachBtn.addEventListener('click', () => {
      if (!lab.lastOutput || lab.evidence.some(e => e.id === lab.lastOutput.id)) return;
      lab.evidence.push(lab.lastOutput);
      attachBtn.classList.add('hidden');
      updateDescription();
      updateEvidenceHint();
      const where = lab.phase === 'detected'
        ? L('se adjuntará al abrir el ticket', 'will be attached when the ticket is opened')
        : L(`adjuntada a MON-${lab.ticketNum}`, `attached to MON-${lab.ticketNum}`);
      $('#attachMsg').textContent = `✔ ${L('Evidencia', 'Evidence')} ${where}`;
      addEvent('INFO', `${L('Evidencia', 'Evidence')} ${where}`);
    });
  }

  // 6h. Widget 4: Observabilidad (dashboard estilo Grafana)
  // 60 días de datos de demostración (semilla fija: siempre iguales, para comparar
  // con el período anterior) + los incidentes que el visitante simula en el LAB, en vivo.
  const OBS_SVCS = ['web', 'api', 'sql', 'biocom', 'holter', 'turnos'];
  const OBS_SLA = { P1: 3600e3, P2: 4 * 3600e3, P3: 24 * 3600e3 };
  const SLO = 99.9;
  const SLA_GOAL = 95;
  const DAY = 864e5;
  const obsPanel = $('#panel-obs');
  const obs = { range: 30, svc: 'all', incidents: [], live: null, annotations: [], sort: { key: 'start', dir: -1 } };

  if (obsPanel) {
    const rnd = (() => { let a = 20261211; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
    const between = (a, b) => a + rnd() * (b - a);
    const now0 = Date.now();
    const min = 60e3;
    const demo = [];
    for (let i = 0; i < 58; i++) {
      // Más incidentes y más lentos en el período viejo: la demo muestra una mejora sostenida
      const age = 60 * Math.pow(rnd(), 0.8);
      const slow = 1 + (age / 60) * 0.5;
      const r = rnd();
      const priority = r < 0.18 ? 'P1' : r < 0.58 ? 'P2' : 'P3';
      const mtta = (priority === 'P1' ? between(2, 8) : priority === 'P2' ? between(5, 20) : between(10, 60)) * min * slow;
      const mttr = (priority === 'P1' ? between(16, 58) : priority === 'P2' ? between(40, 230) : between(90, 900)) * min * slow;
      const start = now0 - Math.max(age, 0.15) * DAY;
      if (start + mttr > now0 - 10 * min) continue;
      demo.push({ svc: OBS_SVCS[Math.floor(rnd() * OBS_SVCS.length)], priority, sev: priority === 'P1' ? 'crit' : 'warn', start, mtta, mttr, status: 'resolved', lab: false });
    }
    demo.sort((a, b) => a.start - b.start);
    demo.forEach((inc, i) => { inc.key = `MON-${lab.ticketNum - (demo.length - 1 - i)}`; });
    obs.incidents = demo;
  }

  const locale = () => (lang === 'en' ? 'en-US' : 'es-AR');
  const fmtNum = (n, d) => n.toLocaleString(locale(), { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtDate = (t) => new Date(t).toLocaleString(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const fmtDay = (t) => new Date(t).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit' });
  const obsDur = (ms) => {
    if (ms == null) return '—';
    const s = Math.max(1, Math.round(ms / 1000));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return m < 10 ? `${m}m ${String(s % 60).padStart(2, '0')}s` : `${m}m`;
    return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
  };
  const svcShort = (id) => (svcName(id) || id).replace(/ · .*/, '');
  const cssVar = (name) => getComputedStyle(obsPanel).getPropertyValue(name).trim();
  const svcColor = (id) => cssVar(`--s-${id}`);
  const obsVisible = () => obsPanel && !obsPanel.classList.contains('hidden');
  const incEnd = (inc, now) => (inc.mttr != null ? inc.start + inc.mttr : now);
  const svcMatch = (inc) => obs.svc === 'all' || inc.svc === obs.svc;
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  const statusTxt = (inc) => ({ open: L('Abierto', 'Open'), escalated: L('Escalado', 'Escalated'), resolved: L('Resuelto', 'Resolved') })[inc.status];
  const rangeTxt = () => ({ 1: L('Últimas 24 horas', 'Last 24 hours'), 7: L('Últimos 7 días', 'Last 7 days'), 30: L('Últimos 30 días', 'Last 30 days') })[obs.range];
  const slaOk = (i) => (i.mttr == null ? null : i.mttr <= OBS_SLA[i.priority]);

  // Métricas de un período [from, to)
  function periodStats(from, to, now) {
    const list = obs.incidents.filter(i => svcMatch(i) && i.start >= from && i.start < to);
    const nSvcs = obs.svc === 'all' ? OBS_SVCS.length : 1;
    const down = obs.incidents.filter(i => svcMatch(i) && i.sev === 'crit')
      .reduce((acc, i) => acc + Math.max(0, Math.min(incEnd(i, now), to) - Math.max(i.start, from)), 0);
    const closed = list.filter(i => i.mttr != null);
    return {
      list, down,
      avail: 100 * (1 - down / (nSvcs * (to - from))),
      budget: (1 - SLO / 100) * nSvcs * (to - from),
      mtta: avg(list.filter(i => i.mtta != null).map(i => i.mtta)),
      mttr: avg(closed.map(i => i.mttr)),
      sla: closed.length ? (100 * closed.filter(slaOk).length) / closed.length : null
    };
  }

  // Tramos de tiempo según el rango: 24 de 1 h, 28 de 6 h o 30 de 1 día
  function obsBuckets(now) {
    const n = { 1: 24, 7: 28, 30: 30 }[obs.range];
    const size = (obs.range * DAY) / n;
    const from = now - obs.range * DAY;
    return Array.from({ length: n }, (_, i) => ({ from: from + i * size, to: from + (i + 1) * size }));
  }

  // Tooltip compartido
  const obsTip = $('#obsTip');
  function showTip(html, evt) {
    obsTip.innerHTML = html;
    obsTip.hidden = false;
    const box = obsPanel.getBoundingClientRect();
    const tw = obsTip.offsetWidth;
    const th = obsTip.offsetHeight;
    let x = evt.clientX - box.left + 14;
    let y = evt.clientY - box.top + 14;
    if (x + tw > box.width - 4) x = evt.clientX - box.left - tw - 14;
    if (y + th > box.height - 4) y = evt.clientY - box.top - th - 14;
    obsTip.style.left = `${Math.max(4, x)}px`;
    obsTip.style.top = `${Math.max(4, y)}px`;
  }
  const hideTip = () => { if (obsTip) obsTip.hidden = true; };
  const swatch = (color) => `<i class="sw" style="background:${color}"></i>`;
  const niceMax = (v) => {
    const p = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1))));
    return [1, 2, 2.5, 5, 10].map(m => m * p).find(m => m >= v) || v;
  };

  // ---- Fila Resumen ----
  // Variación contra el período anterior. lowerIsBetter: menos incidentes o menos minutos es mejor.
  function deltaHtml(cur, prev, lowerIsBetter, fmt) {
    if (cur == null || prev == null) return `<span>— ${L('sin datos del período anterior', 'no previous-period data')}</span>`;
    const d = cur - prev;
    if (Math.abs(d) < 1e-9) return `<span>= ${L('igual que el período anterior', 'same as previous period')}</span>`;
    const good = lowerIsBetter ? d < 0 : d > 0;
    return `<span class="st" data-s="${good ? 'ok' : 'crit'}">${d > 0 ? '▲' : '▼'} ${fmt(Math.abs(d))}</span> ${L('vs período anterior', 'vs previous period')}`;
  }
  function drawSpark(svg, values, state) {
    svg.dataset.s = state || '';
    let last = null;
    const v = values.map(x => (x == null ? last : (last = x)));
    const first = v.find(x => x != null);
    const vals = v.map(x => (x == null ? first : x));
    if (first == null) { svg.innerHTML = ''; return; }
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const span = hi - lo || 1;
    const pts = vals.map((x, i) => `${((100 * i) / (vals.length - 1)).toFixed(2)},${(28 - (24 * (x - lo)) / span).toFixed(2)}`);
    svg.innerHTML = `<polygon class="a" fill="currentColor" points="0,30 ${pts.join(' ')} 100,30"/><polyline class="l" stroke="currentColor" points="${pts.join(' ')}"/>`;
  }
  function setStat(id, value, state, delta, spark) {
    const el = $(`#${id}`);
    const v = $('.gf-stat-val', el);
    if (v) { v.textContent = value; v.dataset.s = state || ''; }
    $('.gf-stat-delta', el).innerHTML = delta;
    const sp = $('.gf-spark', el);
    if (sp && spark) drawSpark(sp, spark, state);
  }
  // Medidor semicircular (escala 80-100 %, umbrales 90 y 95 como en Grafana)
  function drawGauge(svg, val) {
    const lo = 80;
    const hi = 100;
    const ang = (x) => Math.PI * (1 - (Math.min(Math.max(x, lo), hi) - lo) / (hi - lo));
    const arc = (r, a0, a1) => {
      const p = (a) => [60 + r * Math.cos(a), 62 - r * Math.sin(a)];
      const [x0, y0] = p(a0);
      const [x1, y1] = p(a1);
      return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
    };
    const st = val == null ? '' : val >= SLA_GOAL ? 'ok' : val >= 90 ? 'warn' : 'crit';
    const color = st ? cssVar(`--${st}`) : cssVar('--muted');
    const thr = [[lo, 90, '--crit'], [90, SLA_GOAL, '--warn'], [SLA_GOAL, hi, '--ok']]
      .map(([a, b, c]) => `<path class="thr" stroke="${cssVar(c)}" d="${arc(53, ang(a), ang(b) + 0.001)}"/>`).join('');
    svg.innerHTML = `${thr}<path class="track" d="${arc(44, Math.PI, 0.0001)}"/>` +
      (val == null ? '' : `<path class="val" stroke="${color}" d="${arc(44, Math.PI, Math.max(0.0001, Math.min(ang(val), Math.PI - 0.0001)))}"/>`) +
      `<text x="60" y="60" text-anchor="middle" font-size="19" font-weight="600" fill="${color}">${val == null ? '—' : `${fmtNum(val, 1)} %`}</text>` +
      `<text x="11" y="72" text-anchor="middle" font-size="7" fill="${cssVar('--muted')}">${lo}</text><text x="109" y="72" text-anchor="middle" font-size="7" fill="${cssVar('--muted')}">${hi}</text>`;
    svg.setAttribute('aria-label', `SLA ${val == null ? '—' : `${fmtNum(val, 1)} %`}`);
    return st;
  }

  function renderObsStats(now) {
    const R = obs.range * DAY;
    const from = now - R;
    const cur = periodStats(from, now, now);
    const prev = periodStats(from - R, from, now);
    const buckets = obsBuckets(now);
    const per = buckets.map(b => periodStats(b.from, b.to, now));
    const pp = (d) => `${fmtNum(d, 2)} pp`;

    const aSt = cur.avail >= SLO ? 'ok' : cur.avail >= 99.5 ? 'warn' : 'crit';
    setStat('stAvail', `${fmtNum(cur.avail, cur.avail >= 99.99 ? 3 : 2)} %`, aSt,
      `${deltaHtml(cur.avail, prev.avail, false, pp)}<br>SLO ${fmtNum(SLO, 1)} % · ${aSt === 'ok' ? L('✔ en objetivo', '✔ on target') : L('▲ bajo objetivo', '▲ below target')}`,
      per.map(p => p.avail));

    const left = 100 * (1 - cur.down / cur.budget);
    const bSt = left > 50 ? 'ok' : left > 20 ? 'warn' : 'crit';
    setStat('stBudget', left <= 0 ? L('Agotado', 'Exhausted') : `${fmtNum(left, 1)} %`, bSt,
      L(`${fmtNum(cur.down / 60e3, 0)} de ${fmtNum(cur.budget / 60e3, 0)} min consumidos<br>SLO ${fmtNum(SLO, 1)} % · ${rangeTxt().toLowerCase()}`,
        `${fmtNum(cur.down / 60e3, 0)} of ${fmtNum(cur.budget / 60e3, 0)} min used<br>SLO ${fmtNum(SLO, 1)} % · ${rangeTxt().toLowerCase()}`));
    const bar = $('#stBudget .gf-bar');
    bar.dataset.s = bSt;
    bar.firstElementChild.style.width = `${Math.max(0, Math.min(100, left))}%`;

    drawGauge($('#stSla .gf-gauge'), cur.sla);
    $('#stSla .gf-stat-delta').innerHTML = `${deltaHtml(cur.sla, prev.sla, false, (d) => `${fmtNum(d, 1)} pp`)}<br>${L('objetivo', 'target')} ${SLA_GOAL} % · ${cur.list.filter(i => slaOk(i)).length}/${cur.list.filter(i => i.mttr != null).length} tickets`;

    const by = (p) => cur.list.filter(i => i.priority === p).length;
    setStat('stCount', String(cur.list.length), '',
      `${deltaHtml(cur.list.length, prev.list.length, true, (d) => (prev.list.length ? `${Math.round((100 * d) / prev.list.length)} %` : String(d)))}<br>P1 ${by('P1')} · P2 ${by('P2')} · P3 ${by('P3')}`,
      per.map(p => p.list.length));
    setStat('stMtta', obsDur(cur.mtta), '', `${deltaHtml(cur.mtta, prev.mtta, true, obsDur)}<br>${L('detección → escalado', 'detection → escalation')}`, per.map(p => p.mtta));
    setStat('stMttr', obsDur(cur.mttr), '', `${deltaHtml(cur.mttr, prev.mttr, true, obsDur)}<br>${L('detección → resuelto', 'detection → resolved')}`, per.map(p => p.mttr));
  }

  // ---- Fila Rendimiento: latencia en vivo (los mismos valores que las tarjetas del Dashboard) ----
  const latSvg = $('#obsLat');
  const SAMPLE_MS = prefersReducedMotion ? 4000 : 2000;
  let latGeom = null;
  function renderObsLatency(now) {
    const w = latSvg.clientWidth;
    const h = latSvg.clientHeight;
    if (!w) return;
    latSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const shown = services.filter(s => obs.svc === 'all' || s.card.dataset.svc === obs.svc);
    const one = shown.length === 1 ? shown[0] : null;
    const peak = Math.max(...shown.flatMap(s => s.values), one ? one.base * 2 : 0);
    const max = niceMax(peak * 1.08);
    const m = { l: 40, r: 8, t: 10, b: 20 };
    const pw = w - m.l - m.r;
    const ph = h - m.t - m.b;
    const n = shown[0].values.length;
    const span = (n - 1) * SAMPLE_MS;
    const xAt = (i) => m.l + (pw * i) / (n - 1);
    const yAt = (v) => m.t + ph - (ph * Math.min(v, max)) / max;
    let g = '<defs>';
    shown.forEach(s => {
      const c = svcColor(s.card.dataset.svc);
      g += `<linearGradient id="gf-g-${s.card.dataset.svc}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="${one ? 0.35 : 0.12}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
    });
    g += '</defs>';
    for (let k = 0; k <= 4; k++) {
      const v = (max * k) / 4;
      g += `<line class="${k ? 'grid' : 'base'}" x1="${m.l}" x2="${w - m.r}" y1="${yAt(v)}" y2="${yAt(v)}"/><text x="${m.l - 6}" y="${yAt(v) + 3}" text-anchor="end">${Math.round(v)}</text>`;
    }
    // Marcas cada 15 s, contadas desde "ahora"
    for (let secs = 0; secs * 1000 <= span; secs += 15) {
      const x = m.l + pw * (1 - (secs * 1000) / span);
      g += `<text x="${x}" y="${h - 4}" text-anchor="${secs ? 'middle' : 'end'}">${secs ? `-${secs}s` : L('ahora', 'now')}</text>`;
    }
    if (one) {
      const ty = yAt(one.base * 2);
      g += `<rect class="thr-band" x="${m.l}" y="${m.t}" width="${pw}" height="${Math.max(0, ty - m.t)}"/><line class="thr" x1="${m.l}" x2="${w - m.r}" y1="${ty}" y2="${ty}"/><text x="${w - m.r}" y="${ty - 4}" text-anchor="end">${L('umbral', 'threshold')} ${Math.round(one.base * 2)} ms</text>`;
    }
    shown.forEach(s => {
      const id = s.card.dataset.svc;
      const pts = s.values.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
      g += `<polygon class="area" fill="url(#gf-g-${id})" points="${xAt(0)},${m.t + ph} ${pts} ${xAt(n - 1)},${m.t + ph}"/>`;
    });
    shown.forEach(s => {
      const pts = s.values.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
      g += `<polyline class="line" stroke="${svcColor(s.card.dataset.svc)}" points="${pts}"/>`;
    });
    // Anotaciones de los incidentes del LAB (línea vertical + marca abajo, como en Grafana)
    const anns = obs.annotations.filter(a => a.t >= now - span && (obs.svc === 'all' || a.svc === obs.svc))
      .map(a => ({ ...a, x: m.l + pw * (1 - (now - a.t) / span) }));
    anns.forEach(a => {
      const c = cssVar({ crit: '--crit', warn: '--warn', ok: '--ok' }[a.kind] || '--cyan');
      g += `<line class="ann" stroke="${c}" x1="${a.x}" x2="${a.x}" y1="${m.t}" y2="${m.t + ph}"/><path fill="${c}" d="M${a.x - 5},${m.t + ph + 7}L${a.x},${m.t + ph + 1}L${a.x + 5},${m.t + ph + 7}Z"/>`;
    });
    g += `<line class="cross" id="obsCross" x1="0" x2="0" y1="${m.t}" y2="${m.t + ph}" visibility="hidden"/>`;
    latSvg.innerHTML = g;
    latSvg.setAttribute('aria-label', L('Latencia en vivo: ', 'Live latency: ') + shown.map(s => `${svcShort(s.card.dataset.svc)} ${Math.round(s.values[n - 1])} ms`).join(', '));
    latGeom = { m, pw, n, shown, anns, span, now };
    renderObsLegend();
  }
  function latHover(e) {
    if (!latGeom) return;
    const box = latSvg.getBoundingClientRect();
    const { m, pw, n, shown, anns, span } = latGeom;
    const px = e.clientX - box.left;
    const i = Math.round(((px - m.l) / pw) * (n - 1));
    if (i < 0 || i >= n) { latLeave(); return; }
    const cross = $('#obsCross');
    const x = m.l + (pw * i) / (n - 1);
    cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
    const secs = Math.round(((n - 1 - i) * span) / (n - 1) / 1000);
    const rows = shown.map(s => ({ id: s.card.dataset.svc, v: s.values[i] })).sort((a, b) => b.v - a.v)
      .map(r => `<div class="row"><span>${swatch(svcColor(r.id))}${svcShort(r.id)}</span><b>${Math.round(r.v)} ms</b></div>`).join('');
    const near = anns.filter(a => Math.abs(a.x - px) < 8)
      .map(a => `<div class="ann-t"><b class="st" data-s="${a.kind === 'esc' ? '' : a.kind}">${a.title()}</b><div>${new Date(a.t).toLocaleTimeString(locale(), { hour12: false })}</div></div>`).join('');
    showTip(`<div class="hd">${secs ? `-${secs}s` : L('ahora', 'now')}</div>${rows}${near}`, e);
  }
  function latLeave() { hideTip(); const c = $('#obsCross'); if (c) c.setAttribute('visibility', 'hidden'); }
  if (latSvg) {
    latSvg.addEventListener('mousemove', latHover);
    latSvg.addEventListener('mouseleave', latLeave);
  }

  // Leyenda en tabla: media / máx / último. Clic en una serie la aísla (igual que la variable).
  const latLegend = $('#obsLatLegend');
  function renderObsLegend() {
    // Las filas se crean una vez; en cada refresco solo cambian los números (no se pierde el foco)
    if (latLegend.children.length !== OBS_SVCS.length) {
      latLegend.innerHTML = '';
      OBS_SVCS.forEach(id => {
        const tr = document.createElement('tr');
        tr.dataset.svc = id;
        tr.innerHTML = `<td><button type="button">${swatch(svcColor(id))}<span></span></button></td><td></td><td></td><td></td>`;
        $('button', tr).addEventListener('click', () => setObsSvc(obs.svc === id ? 'all' : id));
        latLegend.appendChild(tr);
      });
    }
    $$('tr', latLegend).forEach(tr => {
      const id = tr.dataset.svc;
      const vals = svcBy(id).values;
      tr.classList.toggle('off', obs.svc !== 'all' && obs.svc !== id);
      $('button', tr).setAttribute('aria-pressed', String(obs.svc === id));
      $('span', tr).textContent = svcShort(id);
      tr.children[1].textContent = `${Math.round(avg(vals))} ms`;
      tr.children[2].textContent = `${Math.round(Math.max(...vals))} ms`;
      tr.children[3].textContent = `${Math.round(vals[vals.length - 1])} ms`;
    });
  }

  // ---- Fila Incidentes ----
  const stateEl = $('#obsState');
  function cellState(id, b, now) {
    let s = 'ok';
    const hits = obs.incidents.filter(i => i.svc === id && i.start < b.to && incEnd(i, now) > b.from);
    hits.forEach(i => { if (i.sev === 'crit') s = 'crit'; else if (s === 'ok') s = 'warn'; });
    if (b.to >= now) {
      const card = svcBy(id);
      const live = card ? card.card.dataset.state : 'ok';
      if (live === 'crit') s = 'crit';
      else if ((live === 'warn' || live === 'recovering') && s === 'ok') s = 'warn';
    }
    return { s, hits };
  }
  function renderObsState(now) {
    const buckets = obsBuckets(now);
    const ids = obs.svc === 'all' ? OBS_SVCS : [obs.svc];
    stateEl.innerHTML = '';
    let bad = 0;
    ids.forEach(id => {
      const lbl = document.createElement('span');
      lbl.className = 'lbl';
      lbl.textContent = svcShort(id);
      const row = document.createElement('div');
      row.className = 'obs-cells';
      row.style.gridTemplateColumns = `repeat(${buckets.length}, minmax(0, 1fr))`;
      buckets.forEach((b, k) => {
        const { s, hits } = cellState(id, b, now);
        if (s !== 'ok') bad++;
        const c = document.createElement('span');
        c.className = 'obs-cell';
        c.dataset.s = s;
        c.dataset.svc = id;
        c.dataset.k = k;
        c.dataset.tickets = hits.map(i => i.key || L('(sin ticket)', '(no ticket)')).join(', ');
        row.appendChild(c);
      });
      stateEl.append(lbl, row);
    });
    const axis = document.createElement('div');
    axis.className = 'obs-axis';
    axis.innerHTML = `<span>${fmtDate(buckets[0].from)}</span><span>${L('ahora', 'now')}</span>`;
    stateEl.appendChild(axis);
    stateEl.setAttribute('aria-label', L(`Estado por servicio: ${bad} tramos con degradación o caída en el rango.`, `Service status: ${bad} slots with degradation or outage in the range.`));
    stateEl._buckets = buckets;
  }
  const spanTxt = (b) => `${fmtDate(b.from)} → ${b.to >= Date.now() ? L('ahora', 'now') : fmtDate(b.to)}`;
  if (stateEl) {
    stateEl.addEventListener('mousemove', (e) => {
      const c = e.target.closest('.obs-cell');
      if (!c) { hideTip(); return; }
      const b = stateEl._buckets[+c.dataset.k];
      const label = { ok: 'OK', warn: L('Degradado', 'Degraded'), crit: L('Caído', 'Down') }[c.dataset.s];
      showTip(`<b>${svcShort(c.dataset.svc)}</b><div class="hd">${spanTxt(b)}</div><div class="row"><span>${L('Estado', 'Status')}</span><b class="st" data-s="${c.dataset.s}">${label}</b></div>${c.dataset.tickets ? `<div class="row"><span>Tickets</span><b>${c.dataset.tickets}</b></div>` : ''}`, e);
    });
    stateEl.addEventListener('mouseleave', hideTip);
  }

  // Barras apiladas por prioridad (P1 abajo, pegada a la base)
  const barsSvg = $('#obsBars');
  function renderObsBars(now) {
    const w = barsSvg.clientWidth;
    const h = barsSvg.clientHeight;
    if (!w) return;
    barsSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const buckets = obsBuckets(now);
    const counts = buckets.map(b => {
      const inB = obs.incidents.filter(i => svcMatch(i) && i.start >= b.from && i.start < b.to);
      return { b, P1: inB.filter(i => i.priority === 'P1').length, P2: inB.filter(i => i.priority === 'P2').length, P3: inB.filter(i => i.priority === 'P3').length, n: inB.length };
    });
    const max = Math.max(2, ...counts.map(c => c.n));
    const m = { l: 24, r: 4, t: 8, b: 20 };
    const pw = w - m.l - m.r;
    const ph = h - m.t - m.b;
    const slot = pw / buckets.length;
    const bw = Math.max(2, Math.min(18, slot * 0.7));
    const yAt = (v) => m.t + ph - (ph * v) / max;
    let g = '';
    const step = max <= 4 ? 1 : Math.ceil(max / 4);
    for (let v = 0; v <= max; v += step) {
      g += `<line class="${v ? 'grid' : 'base'}" x1="${m.l}" x2="${w - m.r}" y1="${yAt(v)}" y2="${yAt(v)}"/><text x="${m.l - 6}" y="${yAt(v) + 3}" text-anchor="end">${v}</text>`;
    }
    const roundTop = (x, y, bwid, hgt, r) => {
      r = Math.min(r, hgt, bwid / 2);
      return `M${x},${y + hgt}V${y + r}Q${x},${y} ${x + r},${y}H${x + bwid - r}Q${x + bwid},${y} ${x + bwid},${y + r}V${y + hgt}Z`;
    };
    counts.forEach((c, k) => {
      const x = m.l + slot * k + (slot - bw) / 2;
      let acc = 0;
      const segs = ['P1', 'P2', 'P3'].filter(p => c[p]);
      segs.forEach((p, j) => {
        const y0 = yAt(acc + c[p]);
        const hgt = yAt(acc) - y0;
        g += j === segs.length - 1
          ? `<path class="bar" data-p="${p}" d="${roundTop(x, y0, bw, hgt, 3)}"/>`
          : `<rect class="bar" data-p="${p}" x="${x}" y="${y0}" width="${bw}" height="${hgt}"/>`;
        acc += c[p];
      });
    });
    counts.forEach((c, k) => { g += `<rect class="hit" data-k="${k}" x="${m.l + slot * k}" y="${m.t}" width="${slot}" height="${ph}"/>`; });
    g += `<text x="${m.l}" y="${h - 4}">${obs.range === 1 ? fmtDate(buckets[0].from) : fmtDay(buckets[0].from)}</text><text x="${w - m.r}" y="${h - 4}" text-anchor="end">${L('ahora', 'now')}</text>`;
    barsSvg.innerHTML = g;
    const total = counts.reduce((a, c) => a + c.n, 0);
    barsSvg.setAttribute('aria-label', L(`Incidentes por prioridad: ${total} en el rango.`, `Incidents by priority: ${total} in the range.`));
    barsSvg._counts = counts;
  }
  if (barsSvg) {
    barsSvg.addEventListener('mousemove', (e) => {
      const hit = e.target.closest('.hit');
      if (!hit) { hideTip(); return; }
      const c = barsSvg._counts[+hit.dataset.k];
      showTip(`<div class="hd">${spanTxt(c.b)}</div>${['P1', 'P2', 'P3'].map(p => `<div class="row"><span>${swatch(cssVar(`--${p.toLowerCase()}`))}${p}</span><b>${c[p]}</b></div>`).join('')}<div class="row"><span>Total</span><b>${c.n}</b></div>`, e);
    });
    barsSvg.addEventListener('mouseleave', hideTip);
  }

  // Bar gauge: minutos de caída por servicio
  function renderObsDown(now) {
    const from = now - obs.range * DAY;
    const ids = obs.svc === 'all' ? OBS_SVCS : [obs.svc];
    const rows = ids.map(id => ({
      id,
      min: obs.incidents.filter(i => i.svc === id && i.sev === 'crit')
        .reduce((a, i) => a + Math.max(0, Math.min(incEnd(i, now), now) - Math.max(i.start, from)), 0) / 60e3
    })).sort((a, b) => b.min - a.min);
    const max = Math.max(1, ...rows.map(r => r.min));
    const ul = $('#obsDown');
    ul.innerHTML = '';
    rows.forEach(r => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="n"></span><span class="t"><span></span></span><span class="v">${fmtNum(r.min, r.min < 10 && r.min > 0 ? 1 : 0)}</span>`;
      $('.n', li).textContent = svcShort(r.id);
      const fill = $('.t span', li);
      fill.style.width = `${(100 * r.min) / max}%`;
      fill.style.background = svcColor(r.id);
      ul.appendChild(li);
    });
  }

  // Tabla de incidentes, ordenable
  const prioRank = { P1: 1, P2: 2, P3: 3 };
  const sortVal = {
    key: (i) => i.key || '', svc: (i) => svcShort(i.svc), priority: (i) => prioRank[i.priority], start: (i) => i.start,
    mtta: (i) => (i.mtta == null ? Infinity : i.mtta), mttr: (i) => (i.mttr == null ? Infinity : i.mttr),
    sla: (i) => { const ok = slaOk(i); return ok == null ? 2 : ok ? 1 : 0; }, status: (i) => ({ open: 0, escalated: 1, resolved: 2 })[i.status]
  };
  function renderObsTable(now) {
    const from = now - obs.range * DAY;
    const { key, dir } = obs.sort;
    const list = obs.incidents.filter(i => svcMatch(i) && i.start >= from).sort((a, b) => {
      const va = sortVal[key](a);
      const vb = sortVal[key](b);
      return (va < vb ? -1 : va > vb ? 1 : 0) * dir || b.start - a.start;
    });
    const tb = $('#obsTable');
    tb.innerHTML = '';
    list.forEach(i => {
      const tr = document.createElement('tr');
      if (i.lab) tr.className = 'lab';
      const ok = slaOk(i);
      const sla = ok == null ? '—' : ok ? `<span class="st" data-s="ok">✔ ${L('cumple', 'met')}</span>` : `<span class="st" data-s="crit">✖ ${L('vencido', 'breached')}</span>`;
      const stS = i.status === 'resolved' ? 'ok' : i.sev;
      tr.innerHTML = `<td></td><td></td><td><span class="obs-prio" data-p="${i.priority}">${i.priority}</span></td><td>${fmtDate(i.start)}</td><td>${obsDur(i.mtta)}</td><td>${i.mttr == null ? `${obsDur(now - i.start)}…` : obsDur(i.mttr)}</td><td>${sla}</td><td><span class="obs-chip" data-s="${stS}">${statusTxt(i)}</span></td>`;
      tr.children[0].textContent = i.key || L('(sin ticket)', '(no ticket)');
      if (i.lab) tr.children[0].insertAdjacentHTML('beforeend', '<span class="obs-chip lab">LAB</span>');
      tr.children[1].textContent = svcShort(i.svc);
      tb.appendChild(tr);
    });
    $('#obsTableCount').textContent = L(`${list.length} en el rango`, `${list.length} in range`);
  }
  $$('.obs-table th[data-sort]').forEach(th => {
    $('button', th).addEventListener('click', () => {
      const key = th.dataset.sort;
      obs.sort = { key, dir: obs.sort.key === key ? -obs.sort.dir : (key === 'start' ? -1 : 1) };
      $$('.obs-table th[data-sort]').forEach(x => x.removeAttribute('aria-sort'));
      th.setAttribute('aria-sort', obs.sort.dir === 1 ? 'ascending' : 'descending');
      renderObsTable(Date.now());
    });
  });

  // ---- Orquestación ----
  function renderObs(full = true) {
    if (!obsVisible()) return;
    const now = Date.now();
    renderObsStats(now);
    renderObsLatency(now);
    if (full || obs.live) {
      renderObsState(now);
      renderObsBars(now);
      renderObsDown(now);
      renderObsTable(now);
    }
  }
  function setObsSvc(id) {
    obs.svc = id;
    const sel = $('#obsService');
    if (sel) sel.value = id;
    hideTip();
    renderObs();
  }

  if (obsPanel) {
    $('#obsService').addEventListener('change', (e) => setObsSvc(e.target.value));

    // Selector de tiempo (menú desplegable)
    const rangeBtn = $('#obsRangeBtn');
    const rangeMenu = $('#obsRangeMenu');
    const setMenu = (open) => { rangeMenu.hidden = !open; rangeBtn.setAttribute('aria-expanded', String(open)); };
    rangeBtn.addEventListener('click', () => {
      setMenu(rangeMenu.hidden);
      if (!rangeMenu.hidden) $('button[aria-pressed="true"]', rangeMenu).focus();
    });
    $$('button', rangeMenu).forEach(b => b.addEventListener('click', () => {
      obs.range = +b.dataset.range;
      $$('button', rangeMenu).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      $('#obsRangeLbl').textContent = rangeTxt();
      setMenu(false);
      rangeBtn.focus();
      renderObs();
    }));
    rangeMenu.addEventListener('keydown', (e) => {
      const items = $$('button', rangeMenu);
      const i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { setMenu(false); rangeBtn.focus(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.gf-picker')) setMenu(false); });

    // Filas plegables
    $$('.gf-row-head').forEach(btn => btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      btn.closest('.gf-row').querySelector('.gf-row-body').hidden = !open;
      if (open) requestAnimationFrame(() => renderObs());
    }));

    // Modo TV: el dashboard a pantalla completa, como en una pared de NOC
    const kiosk = $('#obsKiosk');
    if (!obsPanel.requestFullscreen) kiosk.hidden = true;
    kiosk.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else obsPanel.requestFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', () => {
      $('#obsKioskLbl').textContent = document.fullscreenElement === obsPanel ? L('Salir de modo TV', 'Exit TV mode') : L('Modo TV', 'TV mode');
      hideTip();
      requestAnimationFrame(() => renderObs());
    });

    // Se dibuja al abrir la pestaña (selectTab; oculta no tiene medidas) y se refresca con las tarjetas
    setInterval(() => renderObs(false), SAMPLE_MS);
    window.addEventListener('resize', () => renderObs());
    langListeners.push(() => {
      $('#obsRangeLbl').textContent = rangeTxt();
      renderObs();
    });
  }

  // Ganchos que llama el simulador
  const annotate = (kind, title) => {
    if (!obs.live) return;
    const svc = obs.live.svc;
    obs.annotations.push({ t: Date.now(), kind, svc, title });
    if (obs.annotations.length > 20) obs.annotations.shift();
  };
  const obsHook = {
    detected(scen) {
      if (!obsPanel) return;
      obs.live = { key: null, lab: true, svc: scen.svc, priority: scen.priority, sev: scen.state === 'crit' ? 'crit' : 'warn', start: lab.detectedAt, mtta: null, mttr: null, status: 'open' };
      obs.incidents.push(obs.live);
      const sev = obs.live.sev;
      annotate(sev, () => `${sev === 'crit' ? L('Alerta crítica', 'Critical alert') : L('Alerta', 'Alert')} · ${svcShort(scen.svc)}`);
      renderObs();
    },
    ticket(key) { if (obs.live) { obs.live.key = key; renderObs(); } },
    escalated(priority) {
      if (!obs.live) return;
      const inc = obs.live;
      inc.priority = priority;
      inc.mtta = lab.escalatedAt - lab.detectedAt;
      inc.status = 'escalated';
      annotate('esc', () => `${inc.key || ''} ${L('escalado', 'escalated')}`.trim());
      renderObs();
    },
    resolved() {
      if (!obs.live) return;
      const inc = obs.live;
      inc.mttr = Date.now() - lab.detectedAt;
      inc.status = 'resolved';
      annotate('ok', () => `${inc.key || ''} ${L('resuelto', 'resolved')}`.trim());
      obs.live = null;
      renderObs();
    },
    reset() {
      // Si se reinicia sin resolver, el incidente a medias no cuenta
      if (obs.live) obs.incidents = obs.incidents.filter(i => i !== obs.live);
      obs.live = null;
      renderObs();
    }
  };

  // ==========================================================
  // 6i. SEMÁFORO DE ESCALAMIENTO (matriz ITIL impacto × urgencia + SLA)
  // ==========================================================
  const semSection = $('#semaforo');
  const SEM = () => ({
    P1: {
      badge: L('P1 · CRÍTICO', 'P1 · CRITICAL'),
      title: L('Servicio caído en producción', 'Production service down'),
      when: L('Impacto alto y urgencia alta: el servicio no funciona para todos o para un proceso crítico, y no hay alternativa. Se escala de inmediato, sin esperar a terminar el diagnóstico.',
        'High impact and high urgency: the service is down for everyone or for a critical process, with no workaround. I escalate right away, without waiting to finish the diagnosis.'),
      resp: '15 min', res: '1 h', upd: L('cada 30 min', 'every 30 min'),
      marks: [[0, '0', L('Detección', 'Detection')], [0.25, '15 min', L('Escalo N2/N3', 'Escalate L2/L3')], [0.5, '30 min', L('Aviso a jefatura', 'Notify management')], [1, '1 h', L('Vence SLA', 'SLA breach')]],
      ex: [L('Aplicación de producción caída para todos (HTTP 500)', 'Production app down for everyone (HTTP 500)'), L('API de pagos o de turnos sin respuesta', 'Payments or appointments API not responding'), L('Caída de servidor o enlace que corta la atención', 'Server or link outage that stops operations')],
      steps: [L('Valido en menos de 5 min: ping, health check y logs (descarto falso positivo).', 'Validate in under 5 min: ping, health check and logs (rule out a false positive).'),
        L('Abro ticket P1 con evidencia y hora de detección.', 'Open a P1 ticket with evidence and detection time.'),
        L('Escalo ya a N2/N3 por ticket + Teams/Slack y llamo a la guardia.', 'Escalate now to L2/L3 via ticket + Teams/Slack and call on-call.'),
        L('Aviso a jefatura y áreas afectadas; actualizo cada 30 min hasta el cierre.', 'Notify management and affected areas; update every 30 min until closure.')],
      func: L('Inmediato: N2 Infraestructura o N3 Desarrollo + guardia', 'Immediate: L2 Infrastructure or L3 Development + on-call'),
      hier: L('A los 30 min sin solución: jefe de turno y gerente de servicio', 'At 30 min without a fix: shift lead and service manager'),
      lab: 'biocom'
    },
    P2: {
      badge: L('P2 · ALTO', 'P2 · HIGH'),
      title: L('Servicio degradado o en riesgo', 'Service degraded or at risk'),
      when: L('Impacto alto con urgencia media, o impacto medio con urgencia alta: el servicio anda lento o falla en parte, o va a caerse si nadie actúa. Diagnostico primero; si no se resuelve en N1, escalo.',
        'High impact with medium urgency, or medium impact with high urgency: the service is slow or partly failing, or will go down if nobody acts. I diagnose first; if L1 cannot fix it, I escalate.'),
      resp: '30 min', res: '4 h', upd: L('cada 1 h', 'every 1 h'),
      marks: [[0, '0', L('Detección', 'Detection')], [0.25, '1 h', L('Escalo N2', 'Escalate L2')], [0.75, '3 h', L('Aviso (75 % SLA)', 'Notify (75% SLA)')], [1, '4 h', L('Vence SLA', 'SLA breach')]],
      ex: [L('Disco de base de datos al 93 % (riesgo de caída)', 'Database disk at 93% (outage risk)'), L('Latencia alta sostenida en un servicio crítico', 'Sustained high latency on a critical service'), L('Un área o una sede sin servicio', 'One area or site without service')],
      steps: [L('Valido y mido el impacto: cuántos usuarios y qué procesos.', 'Validate and measure impact: how many users and which processes.'),
        L('Abro ticket P2 con evidencia (métricas, logs).', 'Open a P2 ticket with evidence (metrics, logs).'),
        L('Diagnóstico N1 hasta 1 h; si no se resuelve, escalo a N2.', 'L1 diagnosis up to 1 h; if not fixed, escalate to L2.'),
        L('Seguimiento cada 1 h; aviso a jefatura al 75 % del SLA.', 'Follow up every hour; notify management at 75% of the SLA.')],
      func: L('A N2 si N1 no lo resuelve en 1 h', 'To L2 if L1 cannot fix it within 1 h'),
      hier: L('Al 75 % del SLA (3 h): jefe de turno', 'At 75% of the SLA (3 h): shift lead'),
      lab: 'sql'
    },
    P3: {
      badge: L('P3 · MEDIO', 'P3 · MEDIUM'),
      title: L('Falla acotada, con alternativa', 'Limited failure, with a workaround'),
      when: L('Impacto medio con urgencia media, o impacto bajo con urgencia alta: afecta a un grupo chico y hay alternativa para seguir trabajando. Lo resuelvo en N1; escalo solo si hace falta.',
        'Medium impact with medium urgency, or low impact with high urgency: it affects a small group and there is a workaround. I fix it in L1; I escalate only if needed.'),
      resp: '2 h', res: '24 h', upd: L('cada 4 h', 'every 4 h'),
      marks: [[0, '0', L('Registro', 'Logged')], [0.333, '8 h', L('Escalo N2 si sigue', 'L2 if still open')], [0.75, '18 h', L('Aviso si hay riesgo', 'Notify if at risk')], [1, '24 h', L('Vence SLA', 'SLA breach')]],
      ex: [L('Error en una aplicación para un grupo, con workaround', 'App error for a group, with a workaround'), L('Impresora o equipo de un área fuera de servicio', 'Printer or device of one area out of service')],
      steps: [L('Registro el ticket y doy la alternativa (workaround).', 'Log the ticket and provide the workaround.'),
        L('Resuelvo en N1 con el procedimiento documentado.', 'Fix it in L1 with the documented procedure.'),
        L('Escalo a N2 si necesita permisos o supera 8 h.', 'Escalate to L2 if it needs permissions or exceeds 8 h.')],
      func: L('A N2 solo si requiere permisos o supera 8 h', 'To L2 only if it needs permissions or exceeds 8 h'),
      hier: L('Solo si está por vencer el SLA', 'Only if the SLA is about to breach'),
      lab: null
    },
    P4: {
      badge: L('P4 · BAJO', 'P4 · LOW'),
      title: L('Solicitud o consulta', 'Request or question'),
      when: L('Impacto bajo y urgencia baja: un pedido, una consulta o una mejora que no frena la operación. Se atiende por orden en la cola, sin escalamiento.',
        'Low impact and low urgency: a request, question or improvement that does not stop operations. It is handled in queue order, without escalation.'),
      resp: '8 h', res: '72 h', upd: L('al cerrar', 'on closure'),
      marks: [[0, '0', L('Registro', 'Logged')], [0.333, '24 h', L('Asigno a la cola', 'Assign to queue')], [1, '72 h', L('Vence SLA', 'SLA breach')]],
      ex: [L('Alta o baja de usuario, blanqueo de clave', 'User provisioning or password reset'), L('Instalación de software o consulta', 'Software install or question'), L('Mejora o pedido que se puede programar', 'Improvement or request that can be scheduled')],
      steps: [L('Registro la solicitud.', 'Log the request.'),
        L('La resuelvo en N1 o la asigno a la cola del equipo dueño.', 'Fix it in L1 or assign it to the owner team queue.'),
        L('Confirmo con el usuario al cerrar.', 'Confirm with the user on closure.')],
      func: L('No; si es de otro equipo, va a su cola', 'No; if it belongs to another team, it goes to its queue'),
      hier: L('No aplica', 'Not applicable'),
      lab: null
    }
  });
  const SEM_ORDER = ['P1', 'P2', 'P3', 'P4'];
  const sem = { lvl: 'P1', auto: !prefersReducedMotion, visible: false, start: 0, raf: null, pick: null };

  function renderSem(animate = true) {
    if (!semSection) return;
    const d = SEM()[sem.lvl];
    semSection.dataset.lvl = sem.lvl;
    $$('.sem-lamp').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lvl === sem.lvl)));
    $$('.sem-cell').forEach(c => {
      c.classList.toggle('lit', c.dataset.lvl === sem.lvl);
      c.classList.toggle('pick', c === sem.pick);
    });
    $('#semBadge').textContent = d.badge;
    $('#semTitle').textContent = d.title;
    $('#semWhen').textContent = d.when;
    $('#semResp').textContent = `≤ ${d.resp}`;
    $('#semRes').textContent = `≤ ${d.res}`;
    $('#semUpd').textContent = d.upd;
    $('#semFunc').textContent = d.func;
    $('#semHier').textContent = d.hier;
    const fill = (sel, items) => {
      const el = $(sel);
      el.innerHTML = '';
      items.forEach(t => { const li = document.createElement('li'); li.textContent = t; el.appendChild(li); });
    };
    fill('#semEx', d.ex);
    fill('#semSteps', d.steps);
    const marks = $('#semMarks');
    marks.innerHTML = '';
    d.marks.forEach(([at, time, label]) => {
      const li = document.createElement('li');
      li.style.left = `${at * 100}%`;
      li.dataset.at = at;
      li.innerHTML = '<b></b><span></span>';
      li.firstChild.textContent = time;
      li.lastChild.textContent = label;
      marks.appendChild(li);
    });
    const labBtn = $('#semLab');
    labBtn.style.display = d.lab ? '' : 'none';
    if (d.lab) labBtn.dataset.scenario = d.lab;
    const card = $('#semCard');
    if (animate && !prefersReducedMotion) {
      card.classList.remove('swap');
      void card.offsetWidth;
      card.classList.add('swap');
    }
    sem.start = performance.now();
    drawSemProgress(prefersReducedMotion ? 1 : 0);
  }
  function drawSemProgress(p) {
    $('#semFill').style.width = `${p * 100}%`;
    $('#semDot').style.left = `${p * 100}%`;
    let reached = null;
    $$('#semMarks li').forEach(li => {
      const on = +li.dataset.at <= p + 1e-6;
      li.classList.toggle('on', on);
      if (on) reached = li;
    });
    const now = $('#semNow');
    const txt = reached ? `→ ${reached.firstChild.textContent} · ${reached.lastChild.textContent}` : '';
    if (now && now.textContent !== txt) now.textContent = txt;
  }
  // Bucle de animación: la bolita recorre el SLA y prende cada hito; en modo automático pasa al nivel siguiente
  const SEM_RUN = 5200;
  const SEM_HOLD = 1600;
  function semLoop(now) {
    sem.raf = null;
    if (!sem.visible || prefersReducedMotion) return;
    const el = now - sem.start;
    drawSemProgress(Math.min(1, el / SEM_RUN));
    if (el > SEM_RUN + SEM_HOLD) {
      if (sem.auto) {
        sem.lvl = SEM_ORDER[(SEM_ORDER.indexOf(sem.lvl) + 1) % SEM_ORDER.length];
        sem.pick = null;
        renderSem();
      } else {
        sem.start = now;
      }
    }
    sem.raf = requestAnimationFrame(semLoop);
  }
  function semKick() { if (!sem.raf && sem.visible && !prefersReducedMotion) sem.raf = requestAnimationFrame(semLoop); }
  function setSemAuto(on) {
    sem.auto = on;
    const b = $('#semAuto');
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('i').className = on ? 'fa-solid fa-play' : 'fa-solid fa-rotate-left';
    $('#semAutoLbl').textContent = on ? L('Auto: on', 'Auto: on') : L('Auto: off', 'Auto: off');
  }
  function pickSem(lvl, cell) {
    setSemAuto(false);
    sem.lvl = lvl;
    sem.pick = cell || null;
    renderSem();
  }

  if (semSection) {
    $$('.sem-lamp').forEach(b => b.addEventListener('click', () => pickSem(b.dataset.lvl)));
    $$('.sem-cell').forEach(c => c.addEventListener('click', () => pickSem(c.dataset.lvl, c)));
    $('#semAuto').addEventListener('click', () => { setSemAuto(!sem.auto); if (sem.auto) sem.start = performance.now(); });
    if (prefersReducedMotion) $('#semAuto').style.display = 'none';
    // Solo anima mientras la sección está en pantalla
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        sem.visible = entries[0].isIntersecting;
        if (sem.visible) { sem.start = performance.now(); semKick(); }
      }, { threshold: 0.2 }).observe(semSection);
    }
    setSemAuto(sem.auto);
    renderSem(false);
    langListeners.push(() => { setSemAuto(sem.auto); renderSem(false); });
  }

  // ==========================================================
  // 7. ASISTENTE ABI (chat, contexto del LAB, acciones y bilingüe)
  // ==========================================================
  const abiLog = $('#abiLog');
  const abiForm = $('#abiForm');
  const abiInput = $('#abiInput');
  const abiChips = $('#abiChips');
  const normalize = (str) => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  function downloadCV() { saveCvFile(); }

  const chip = {
    lab: () => L('¿Qué hago en el LAB?', 'What do I do in the LAB?'),
    sim: () => L('Simular caída', 'Simulate outage'),
    holter: () => L('Simular caso Holter', 'Simulate Holter case'),
    exp: () => L('Experiencia', 'Experience'),
    cases: () => L('Casos reales', 'Real cases'),
    stack: () => L('Stack técnico', 'Tech stack'),
    cv: () => L('Descargar CV', 'Download CV'),
    contact: () => L('Contacto', 'Contact'),
    console: () => L('Ir a la consola', 'Go to console'),
    ticket: () => L('Abrir ticket', 'Open ticket'),
    flow: () => L('¿Cómo es tu flujo?', 'What is your workflow?'),
    available: () => L('¿Está disponible?', 'Is he available?'),
    obs: () => L('Ver dashboard', 'See dashboard'),
    sema: () => L('Semáforo de escalamiento', 'Escalation traffic light'),
    fix: () => L('¿Cómo lo resuelvo?', 'How do I resolve it?'),
    why: () => L('¿Para qué sirve el LAB?', 'What is the LAB for?'),
    glossary: () => L('¿Qué es MTTA y MTTR?', 'What are MTTA and MTTR?'),
    cmds: () => L('Ver todos los comandos', 'See all commands'),
    linkedin: () => 'LinkedIn'
  };

  // Diccionario de comandos: Abi explica qué es cada uno, para qué sirve, un ejemplo y su uso en el LAB.
  // a = alias que lo detectan (en minúsculas y sin tildes); es/en = [qué es, para qué sirve, ejemplo, en el LAB].
  const CMD_DOCS = [
    { n: 'CMD', a: ['cmd', 'cmd.exe', 'simbolo del sistema', 'command prompt'],
      es: ['El Símbolo del sistema de Windows: la consola clásica donde se escriben comandos de texto en lugar de usar ventanas y clics.', 'Diagnóstico rápido sin interfaz gráfica: red (ipconfig, ping, tracert, nslookup), servicios (sc query) y archivos (type).', 'Win + R → cmd → Enter.', 'La Consola de Diagnóstico simula una terminal: escribí help para ver los comandos.'],
      en: ['The Windows Command Prompt: the classic console where you type text commands instead of using windows and clicks.', 'Quick diagnosis without a GUI: network (ipconfig, ping, tracert, nslookup), services (sc query) and files (type).', 'Win + R → cmd → Enter.', 'The Diagnostics Console simulates a terminal: type help to see the commands.'] },
    { n: 'PowerShell', a: ['powershell', 'pwsh', 'cmdlet'],
      es: ['La consola y lenguaje de scripting moderno de Windows. Sus comandos (cmdlets) tienen forma Verbo-Sustantivo: Get-Service, Restart-Service, Get-ADUser.', 'Administrar servidores, servicios y Active Directory, y automatizar tareas repetitivas con scripts.', 'Get-Service -Name HolterSync', 'Los runbooks de resolución del LAB están escritos en PowerShell.'],
      en: ['The modern Windows console and scripting language. Its commands (cmdlets) follow a Verb-Noun pattern: Get-Service, Restart-Service, Get-ADUser.', 'Managing servers, services and Active Directory, and automating repetitive tasks with scripts.', 'Get-Service -Name HolterSync', 'The LAB resolution runbooks are written in PowerShell.'] },
    { n: 'ipconfig', a: ['ipconfig', 'flushdns'],
      es: ['Muestra la configuración de red del equipo: dirección IP, máscara, puerta de enlace (gateway) y servidores DNS.', 'Es el primer chequeo de conectividad: ¿el equipo tiene una IP válida? ¿qué gateway y DNS usa? ipconfig /flushdns borra la caché de DNS.', 'ipconfig /all', 'Botón "ipconfig + ping" en la Consola de Diagnóstico.'],
      en: ['Shows the machine\'s network settings: IP address, subnet mask, default gateway and DNS servers.', 'It is the first connectivity check: does the machine have a valid IP? Which gateway and DNS does it use? ipconfig /flushdns clears the DNS cache.', 'ipconfig /all', '"ipconfig + ping" button in the Diagnostics Console.'] },
    { n: 'ping', a: ['ping', 'icmp', 'latencia de red'],
      es: ['Envía paquetes de eco (ICMP) a un equipo y mide si responde y cuánto tarda, en milisegundos.', 'Saber si un servidor está vivo, si hay pérdida de paquetes y si la latencia es normal. Ojo: que no responda no siempre es una caída, porque un firewall puede bloquear el ping.', 'ping srv-sql-01 -n 4', 'Botón "ipconfig + ping" o escribí ping en la consola.'],
      en: ['Sends echo packets (ICMP) to a host and measures whether it answers and how long it takes, in milliseconds.', 'Knowing whether a server is alive, whether packets are lost and whether latency is normal. Note: no reply is not always an outage, since a firewall can block ping.', 'ping srv-sql-01 -n 4', '"ipconfig + ping" button, or type ping in the console.'] },
    { n: 'nslookup', a: ['nslookup', 'resolve-dnsname', 'dns'],
      es: ['Consulta al DNS, el servicio que traduce nombres (app.empresa.local) a direcciones IP.', 'Descubrir si el problema es de resolución de nombres: el servidor funciona, pero el nombre no resuelve o apunta a una IP equivocada.', 'nslookup app.biocom.local', 'Botón nslookup en la Consola de Diagnóstico.'],
      en: ['Queries DNS, the service that translates names (app.company.local) into IP addresses.', 'Finding out whether the problem is name resolution: the server works, but the name does not resolve or points to the wrong IP.', 'nslookup app.biocom.local', 'nslookup button in the Diagnostics Console.'] },
    { n: 'tracert', a: ['tracert', 'traceroute'],
      es: ['Muestra cada salto (router) por el que pasa el tráfico hasta el destino y cuánto tarda cada uno.', 'Ubicar en qué tramo de la red se corta o se pone lento: la LAN, el enlace del proveedor o el destino.', 'tracert 10.0.4.20', 'Botón tracert en la Consola de Diagnóstico.'],
      en: ['Shows each hop (router) the traffic goes through to reach the destination and how long each takes.', 'Locating which part of the network drops or slows down: the LAN, the provider link or the destination.', 'tracert 10.0.4.20', 'tracert button in the Diagnostics Console.'] },
    { n: 'Test-NetConnection', a: ['test-netconnection', 'telnet', 'test de puerto', 'puerto', 'port test', 'port'],
      es: ['Cmdlet de PowerShell que prueba si un puerto TCP está abierto en un equipo. Un puerto es la "puerta" por la que escucha cada servicio (SQL Server usa el 1433, la web el 443).', 'Comprobar si el servicio escucha o si un firewall lo bloquea. El ping puede responder y el puerto estar cerrado.', 'Test-NetConnection srv-sql-01 -Port 1433', 'Botón "Test de puerto". En el escenario Biocom, la caída es justamente una regla de firewall que bloquea el 1433.'],
      en: ['PowerShell cmdlet that tests whether a TCP port is open on a host. A port is the "door" each service listens on (SQL Server uses 1433, the web 443).', 'Checking whether the service is listening or a firewall blocks it. Ping can answer while the port is closed.', 'Test-NetConnection srv-sql-01 -Port 1433', '"Port test" button. In the Biocom scenario, the outage is exactly a firewall rule blocking 1433.'] },
    { n: 'curl', a: ['curl', 'health check', 'healthcheck', 'api', 'http'],
      es: ['Herramienta para hacer pedidos HTTP desde la consola. Una API es la interfaz por la que se comunican los sistemas, y un health check es una dirección que responde si el servicio está sano.', 'Ver el código de respuesta (200 OK, 500 error interno, 503 no disponible) y cuánto tarda la API. Postman hace lo mismo con interfaz gráfica.', 'curl -I https://api.turnos.local/health', 'Botón "Health check de API" en la Consola de Diagnóstico.'],
      en: ['A tool to make HTTP requests from the console. An API is the interface systems use to talk to each other, and a health check is an address that answers whether the service is healthy.', 'Seeing the response code (200 OK, 500 internal error, 503 unavailable) and how long the API takes. Postman does the same with a GUI.', 'curl -I https://api.turnos.local/health', '"API health check" button in the Diagnostics Console.'] },
    { n: 'Get-Service', a: ['get-service', 'sc query', 'systemctl', 'estado del servicio', 'service status'],
      es: ['Muestra si un servicio de Windows está en ejecución (Running) o detenido (Stopped). En CMD el equivalente es sc query y en Linux systemctl status.', 'Confirmar si el proceso que hace funcionar una aplicación está corriendo antes de escalar.', 'Get-Service -Name HolterSync', 'Botón "Estado del servicio" en la Consola de Diagnóstico.'],
      en: ['Shows whether a Windows service is Running or Stopped. The CMD equivalent is sc query and on Linux systemctl status.', 'Confirming whether the process that runs an application is up before escalating.', 'Get-Service -Name HolterSync', '"Service status" button in the Diagnostics Console.'] },
    { n: 'Get-Counter / Get-PSDrive', a: ['get-counter', 'get-psdrive', 'top', 'uso de cpu', 'cpu'],
      es: ['Get-Counter lee los contadores de rendimiento de Windows (CPU, memoria) y Get-PSDrive muestra el espacio libre en los discos. En Linux se usan top y df.', 'Detectar saturación: CPU al 100 %, memoria que no se libera o un disco casi lleno.', "Get-Counter '\\Processor(_Total)\\% Processor Time'", 'Botón "CPU / memoria / disco" en la Consola de Diagnóstico.'],
      en: ['Get-Counter reads Windows performance counters (CPU, memory) and Get-PSDrive shows free disk space. On Linux, top and df are used.', 'Spotting saturation: CPU at 100%, memory that is not released or a nearly full disk.', "Get-Counter '\\Processor(_Total)\\% Processor Time'", '"CPU / memory / disk" button in the Diagnostics Console.'] },
    { n: 'Logs (Get-Content)', a: ['get-content', 'tail', 'logs', 'log'],
      es: ['Un log es el registro de eventos y errores que escribe una aplicación o un servidor. Get-Content (PowerShell), type (CMD) o tail (Linux) lo muestran; con -Tail y -Wait se sigue en vivo.', 'Encontrar el error exacto y la hora en que empezó: es la mejor evidencia para adjuntar al ticket.', 'Get-Content C:\\logs\\app.log -Tail 50 -Wait', 'Botón "Verificar Log de Caída" en la Consola de Diagnóstico.'],
      en: ['A log is the record of events and errors an application or server writes. Get-Content (PowerShell), type (CMD) or tail (Linux) show it; with -Tail and -Wait you follow it live.', 'Finding the exact error and when it started: it is the best evidence to attach to the ticket.', 'Get-Content C:\\logs\\app.log -Tail 50 -Wait', '"Check Outage Log" button in the Diagnostics Console.'] },
    { n: 'SQL / sqlcmd', a: ['sqlcmd', 'sql', 'select', 'cql', 'consulta sql', 'query', 'base de datos', 'database'],
      es: ['SQL es el lenguaje para consultar bases de datos. sqlcmd es la herramienta de consola de SQL Server, y SELECT lee datos sin modificarlos.', 'Validar que la base responde, revisar el espacio de los archivos y verificar registros (por ejemplo, datos de pacientes mal cargados) antes de corregirlos.', 'sqlcmd -S srv-sql-01 -Q "SELECT name, state_desc FROM sys.databases"', 'Botón "Ejecutar Consulta de Diagnóstico" o escribí sqlcmd en la consola.'],
      en: ['SQL is the language to query databases. sqlcmd is SQL Server\'s console tool, and SELECT reads data without changing it.', 'Checking that the database answers, reviewing file space and verifying records (for example, wrongly loaded patient data) before fixing them.', 'sqlcmd -S srv-sql-01 -Q "SELECT name, state_desc FROM sys.databases"', '"Run SQL Diagnostic Query" button, or type sqlcmd in the console.'] },
    { n: 'Get-ADUser', a: ['get-aduser', 'unlock-adaccount', 'active directory', 'usuario en ad', 'ad'],
      es: ['Active Directory es el directorio de Windows donde están los usuarios, grupos y permisos de la empresa. Get-ADUser consulta una cuenta.', 'Ver si una cuenta está bloqueada, deshabilitada o con la clave vencida antes de desbloquearla (Unlock-ADAccount) o blanquear la clave.', 'Get-ADUser jperez -Properties LockedOut, PasswordExpired', 'Botón "Usuario en AD" en la Consola de Diagnóstico.'],
      en: ['Active Directory is the Windows directory that holds the company\'s users, groups and permissions. Get-ADUser looks up an account.', 'Checking whether an account is locked, disabled or has an expired password before unlocking it (Unlock-ADAccount) or resetting the password.', 'Get-ADUser jperez -Properties LockedOut, PasswordExpired', '"AD user check" button in the Diagnostics Console.'] },
    { n: 'cls / clear', a: ['cls', 'clear'],
      es: ['Limpia la pantalla de la consola (cls en CMD, clear en PowerShell y Linux).', 'Empezar con la pantalla limpia; no borra nada del sistema.', 'cls', 'Botón clear en la Consola de Diagnóstico.'],
      en: ['Clears the console screen (cls in CMD, clear in PowerShell and Linux).', 'Starting with a clean screen; it deletes nothing from the system.', 'cls', 'clear button in the Diagnostics Console.'] },
    { n: 'Enable-NetFirewallRule', a: ['enable-netfirewallrule', 'regla de firewall', 'firewall'],
      es: ['Cmdlet de PowerShell que activa una regla del firewall de Windows.', 'Volver a permitir un tráfico que quedó bloqueado, por ejemplo de la aplicación al SQL por el puerto 1433.', 'Enable-NetFirewallRule -DisplayName "APP-to-SQL-1433"', 'Runbook RB-NET-014 del escenario Biocom.'],
      en: ['PowerShell cmdlet that enables a Windows firewall rule.', 'Allowing traffic that got blocked again, for example from the application to SQL on port 1433.', 'Enable-NetFirewallRule -DisplayName "APP-to-SQL-1433"', 'Runbook RB-NET-014 in the Biocom scenario.'] },
    { n: 'Restart-WebAppPool', a: ['restart-webapppool', 'app pool', 'apppool', 'iis'],
      es: ['Reinicia un grupo de aplicaciones (App Pool) de IIS, el proceso que corre una aplicación web .NET.', 'Liberar memoria o recuperar una aplicación colgada sin reiniciar todo el servidor.', 'Restart-WebAppPool -Name "BiocomPool"', 'Segunda parte del runbook RB-NET-014 (Biocom).'],
      en: ['Restarts an IIS application pool (App Pool), the process that runs a .NET web application.', 'Freeing memory or recovering a hung application without rebooting the whole server.', 'Restart-WebAppPool -Name "BiocomPool"', 'Second part of runbook RB-NET-014 (Biocom).'] },
    { n: 'Restart-Service', a: ['restart-service'],
      es: ['Detiene y vuelve a iniciar un servicio de Windows; -Force incluye los servicios que dependen de él.', 'Recuperar un servicio caído o colgado de forma controlada.', 'Restart-Service -Name HolterSync -Force', 'Runbook RB-SRV-022 del escenario Holter.'],
      en: ['Stops and starts a Windows service again; -Force includes the services that depend on it.', 'Recovering a down or hung service in a controlled way.', 'Restart-Service -Name HolterSync -Force', 'Runbook RB-SRV-022 in the Holter scenario.'] },
    { n: 'BACKUP LOG / DBCC SHRINKFILE', a: ['backup log', 'dbcc', 'shrinkfile', 'log de transacciones', 'transaction log'],
      es: ['Comandos de SQL Server. BACKUP LOG respalda el log de transacciones y permite reutilizar su espacio; DBCC SHRINKFILE achica el archivo en disco.', 'Liberar espacio cuando el disco del SQL está casi lleno. Solo lo ejecuta el DBA o un runbook aprobado, nunca a ciegas.', 'BACKUP LOG [HIS] TO DISK = \'...\'; DBCC SHRINKFILE (HIS_log, 2048)', 'Runbook RB-DBA-007 del escenario de disco SQL.'],
      en: ['SQL Server commands. BACKUP LOG backs up the transaction log so its space can be reused; DBCC SHRINKFILE shrinks the file on disk.', 'Freeing space when the SQL disk is almost full. Only the DBA or an approved runbook runs it, never blindly.', 'BACKUP LOG [HIS] TO DISK = \'...\'; DBCC SHRINKFILE (HIS_log, 2048)', 'Runbook RB-DBA-007 in the SQL disk scenario.'] },
    { n: 'kubectl', a: ['kubectl', 'kubernetes', 'rollout', 'hotfix', 'deploy'],
      es: ['La consola de Kubernetes, la plataforma que corre aplicaciones en contenedores. set image cambia la versión de la aplicación y rollout status muestra si el despliegue terminó bien.', 'Publicar un hotfix (corrección urgente) y verificar que quedó funcionando.', 'kubectl -n prod rollout status deploy/turnos-api', 'Runbook RB-APP-031 del escenario de memoria y caché.'],
      en: ['The Kubernetes console, the platform that runs applications in containers. set image changes the application version and rollout status shows whether the deployment finished well.', 'Shipping a hotfix (urgent fix) and checking it is working.', 'kubectl -n prod rollout status deploy/turnos-api', 'Runbook RB-APP-031 in the memory and cache scenario.'] }
  ];
  const CMD_INTENT = /(significa|diferencia|difference|compar|\bvs\b|versus|cuando uso|cuando se usa|when do i use|significado|que es|que son|que seria|para que (sirve|sirven|se usa|es)|que hace|que hacen|como se usa|como funciona|explica|explicame|definicion|mean|meaning|what is|what are|what does|what do|how do i use|explain|define)/;
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function findCmds(q) {
    if (/event log|registro de eventos/.test(q)) return [];
    const hits = [];
    CMD_DOCS.forEach(d => {
      const pos = d.a.map(al => q.search(new RegExp(`(^|[^a-z0-9-])${escRe(al)}($|[^a-z0-9-])`))).filter(p => p >= 0);
      if (pos.length) hits.push({ d, at: Math.min(...pos) });
    });
    return hits.sort((x, y) => x.at - y.at).slice(0, 2).map(h => h.d);
  }
  function cmdAnswer(list, q) {
    const parts = list.map(d => {
      const [what, use, ex, lab] = d[lang] || d.es;
      return L(`🖥️ ${d.n}\n• Qué es: ${what}\n• Para qué sirve: ${use}\n• Ejemplo: ${ex}\n• En el LAB: ${lab}`,
        `🖥️ ${d.n}\n• What it is: ${what}\n• What it is for: ${use}\n• Example: ${ex}\n• In the LAB: ${lab}`);
    });
    if (/\bcql\b/.test(q)) parts.unshift(L('Si escribiste CQL, seguramente es SQL. (CQL es el lenguaje de la base Cassandra; no se usa en el LAB.)', 'If you typed CQL, it is most likely SQL. (CQL is the Cassandra database language; it is not used in the LAB.)'));
    return { text: parts.join('\n\n'), chips: [chip.console(), chip.cmds()] };
  }
  function cmdList() {
    const es = lang !== 'en';
    const rows = CMD_DOCS.map(d => `• ${d.n}: ${(es ? d.es : d.en)[0].split('. ')[0].replace(/\.$/, '')}.`);
    return { text: L('Estos son los comandos de la consola y de los runbooks del LAB:\n', 'These are the console and runbook commands in the LAB:\n') + rows.join('\n') + L('\n\nPreguntame "¿qué significa ping?" o "¿para qué sirve sqlcmd?" y te lo explico con un ejemplo.', '\n\nAsk me "what does ping mean?" or "what is sqlcmd for?" and I will explain it with an example.'), chips: [chip.console()] };
  }

  function labGuide() {
    const scen = sc();
    switch (lab.phase) {
      case 'idle':
        return { text: L('El LAB simula un turno en un Command Center con 4 escenarios: App Biocom caída, servidor Holter de Cardiología, disco SQL casi lleno y memoria/caché saturadas. Elegí uno en el Dashboard y presioná "Simular Evento de Caída"; después lo seguís por Tickets, Diagnóstico y Observabilidad. ¿Querés que lo dispare yo?',
          'The LAB simulates a Command Center shift with 4 scenarios: Biocom app down, Cardiology Holter server, SQL disk almost full and saturated memory/cache. Pick one on the Dashboard and press "Simulate Outage Event"; then follow it through Tickets, Diagnostics and Observability. Want me to trigger it?'), chips: [chip.sim(), chip.holter(), chip.why()] };
      case 'detected':
        return { text: L(`🚨 Hay un evento en ${svcName(scen.svc)}. Te recomiendo: 1) validar en la consola (log, SQL o ipconfig + ping), 2) adjuntar la evidencia y 3) hacer clic en la tarjeta para abrir el ticket.`,
          `🚨 There is an event on ${svcName(scen.svc)}. I suggest: 1) validate in the console (log, SQL or ipconfig + ping), 2) attach the evidence and 3) click the card to open the ticket.`), chips: [chip.console(), chip.ticket()] };
      case 'ticket':
        if (!lab.evidence.length) {
          return { text: L(`El ticket MON-${lab.ticketNum} está abierto pero sin evidencia. Antes de escalar, adjuntá algo desde la consola: así el equipo no tiene que volver a preguntar.`,
            `Ticket MON-${lab.ticketNum} is open but has no evidence. Before escalating, attach something from the console so the team does not have to ask again.`), chips: [chip.console()] };
        }
        return { text: L(`Con la evidencia que juntaste, ¿a quién escalarías? Pista: si el problema es de red, servidor o espacio en disco va a ${teams().infra.name}; si es la aplicación consumiendo memoria, va a ${teams().devs.name}. Si elegís mal, el ticket rebota.`,
          `With the evidence you collected, who would you escalate to? Hint: network, server or disk space issues go to ${teams().infra.name}; an application eating memory goes to ${teams().devs.name}. Pick wrong and the ticket bounces.`), chips: [L('Ir a tickets', 'Go to tickets')] };
      case 'escalated':
        return { text: L(`MON-${lab.ticketNum} está escalado y notificado por chat. El equipo aprobó un runbook: tocá "Simular resolución del equipo (consola)" en Tickets, o pedime "resolver", y te llevo a la consola con el comando ya escrito. Presionás Enter y el servicio se recupera.`,
          `MON-${lab.ticketNum} is escalated and notified via chat. The team approved a runbook: press "Simulate resolution by the team (console)" in Tickets, or ask me to "resolve", and I take you to the console with the command already typed. Press Enter and the service recovers.`), chips: [chip.fix()] };
      default:
        return { text: L('✅ Incidente resuelto de punta a punta: detección, triage, ticket con evidencia y escalamiento al equipo correcto. Ese es el trabajo diario de Manuel. ¿Lo hablamos?',
          '✅ Incident resolved end to end: detection, triage, ticket with evidence and escalation to the right team. That is Manuel\'s daily job. Shall we talk?'), chips: [chip.obs(), chip.contact(), chip.cv()] };
    }
  }

  function startSim(id) {
    if (lab.phase === 'resolved') resetScenario(true);
    if (lab.phase !== 'idle') return labGuide();
    if (id && scenarioSelect) scenarioSelect.value = id;
    simulateOutage(id);
    gotoTab('dash');
    return { text: L(`⚡ Listo, disparé el evento en ${svcName(sc().svc)}. Mirá el Dashboard y hacé clic en la tarjeta en alerta para abrir el ticket.`,
      `⚡ Done, I triggered the event on ${svcName(sc().svc)}. Check the Dashboard and click the alerting card to open the ticket.`), chips: [chip.lab(), chip.console()] };
  }

  const abiKnowledge = [
    { keys: ['simular caso holter', 'simulate holter case', 'holter', 'cardiolog', 'ritmo cardiaco', 'heart'], answer: () => {
        if (lab.phase === 'idle' || lab.phase === 'resolved') {
          if (/simul|reproduc|replay|prob|try/.test(lastQuery)) return startSim('holter');
        }
        return { text: L('En Sanatorio Otamendi, los Holters registran el ritmo cardíaco del paciente y envían el estudio a un servidor que lo transfiere a las PCs de Cardiología. Si ese servidor se cae, el estudio no se puede hacer y el paciente no puede ser atendido. Manuel verifica esas señales y transacciones y escala como P1. Podés reproducirlo en el LAB.',
          'At Sanatorio Otamendi, Holters record the patient\'s heart rhythm and send the study to a server that transfers it to the Cardiology PCs. If that server goes down, the study cannot be done and the patient cannot be seen. Manuel checks those signals and transactions and escalates as P1. You can replay it in the LAB.'), chips: [chip.holter(), chip.cases()] };
      } },
    { keys: ['simular', 'disparar', 'generar evento', 'caida', 'probar', 'demo', 'simulate', 'trigger', 'outage'], answer: () => startSim() },
    { keys: ['que hago', 'ahora', 'siguiente', 'paso', 'ayuda', 'como funciona', 'lab', 'laboratorio', 'simulador', 'estado', 'what do i do', 'next', 'help', 'how does', 'status'], answer: labGuide },
    { keys: ['resuelv', 'resolver', 'resolucion', 'runbook', 'solucion', 'solucionar', 'arreglar', 'reparar', 'resolve', 'resolution', 'solve', 'fix it'],
      answer: () => {
        if (lab.phase === 'escalated') {
          prepareFix();
          return { text: L('Te llevé a la consola: el comando del runbook ya está escrito. Revisalo y presioná Enter; vas a ver la salida, el servicio vuelve a OK y el ticket queda resuelto. En un NOC real, N1 ejecuta solo runbooks aprobados por el equipo resolutor: así se resuelve rápido sin improvisar en producción.',
            'I took you to the console: the runbook command is already typed. Review it and press Enter; you will see the output, the service goes back to OK and the ticket is resolved. In a real NOC, L1 only runs runbooks approved by the resolver team: that is how you fix fast without improvising in production.') };
        }
        if (lab.phase === 'detected' || lab.phase === 'ticket') {
          return { text: L('Todavía no: primero el ticket tiene que estar escalado al equipo correcto. Cuando el equipo lo toma, aprueba un runbook y recién ahí se ejecuta desde la consola.', 'Not yet: the ticket must be escalated to the right team first. Once the team takes it, they approve a runbook and only then it is run from the console.'), chips: [L('Ir a tickets', 'Go to tickets')] };
        }
        if (lab.phase === 'resolved') {
          return { text: L('Este incidente ya está resuelto. Mirá cómo impactó en el dashboard de Observabilidad o reiniciá el escenario desde Tickets.', 'This incident is already resolved. See its impact on the Observability dashboard or reset the scenario from Tickets.'), chips: [chip.obs(), chip.sim()] };
        }
        return { text: L('En el LAB la resolución tiene 2 pasos: 1) escalás el ticket al equipo correcto; 2) el equipo aprueba un runbook, la consola se abre con el comando ya escrito y lo ejecutás con Enter. Cada escenario tiene su comando: regla de firewall + pool de la app, reinicio del servicio Holter, backup del log de SQL o deploy del hotfix. ¿Simulo una caída?',
          'In the LAB resolution has 2 steps: 1) escalate the ticket to the right team; 2) the team approves a runbook, the console opens with the command already typed and you run it with Enter. Each scenario has its command: firewall rule + app pool, Holter service restart, SQL log backup or hotfix deploy. Shall I simulate an outage?'), chips: [chip.sim()] };
      } },
    { keys: ['dashboard', 'observabilidad', 'tablero', 'kpi', 'metrica', 'modo tv', 'tv mode', 'observability', 'metrics'],
      answer: () => { gotoTab('obs'); setTimeout(() => scrollToEl($('#lab')), 300); return { text: L('Te abrí 4 · Observabilidad, un dashboard estilo Grafana:\n• Resumen: disponibilidad vs SLO 99,9 %, presupuesto de error, SLA cumplido, incidentes, MTTA y MTTR, comparados con el período anterior.\n• Rendimiento: latencia en vivo de los 6 servicios, con anotaciones de los incidentes.\n• Incidentes: estado por servicio, prioridades, downtime y tabla ordenable.\nCómo usarlo: filtrá con "servicio", cambiá el rango arriba a la derecha y pasá el mouse por los gráficos. "Modo TV" lo pone a pantalla completa, como en la pared de un NOC.\nLo que simulás en el LAB aparece acá en vivo. Los 60 días de historia son datos de demostración.',
        'I opened 4 · Observability, a Grafana-style dashboard:\n• Overview: availability vs 99.9% SLO, error budget, SLA met, incidents, MTTA and MTTR, compared with the previous period.\n• Performance: live latency of the 6 services, with incident annotations.\n• Incidents: status per service, priorities, downtime and a sortable table.\nHow to use it: filter with "service", change the range at the top right and hover the charts. "TV mode" makes it full screen, like a NOC wall.\nWhat you simulate in the LAB shows up here live. The 60 days of history are demo data.'), chips: [chip.glossary(), chip.sim()] }; } },
    { keys: ['mtta', 'mttr', 'slo', 'ola', 'presupuesto de error', 'error budget', 'disponibilidad', 'availability', 'uptime', 'que es sla', 'what is sla', 'que es un sla', 'que es itil', 'what is itil', 'glosario', 'glossary'],
      answer: () => ({ text: L('Glosario rápido:\n• ITIL: marco de buenas prácticas para gestionar servicios IT (incidentes, problemas, cambios y niveles de servicio).\n• SLA: el acuerdo con el cliente (ej.: un P1 se resuelve en ≤ 1 h).\n• OLA: el acuerdo interno entre equipos que hace posible cumplir el SLA.\n• SLO: el objetivo que se mide (ej.: 99,9 % de disponibilidad).\n• Presupuesto de error: los minutos de caída que ese SLO permite (99,9 % ≈ 43 min por mes por servicio).\n• MTTA: tiempo medio desde la detección hasta que el equipo toma el ticket.\n• MTTR: tiempo medio hasta resolverlo.\nBajar el MTTA es justamente el trabajo de N1: detectar, validar y escalar rápido y bien.',
        'Quick glossary:\n• ITIL: a best-practice framework to manage IT services (incidents, problems, changes and service levels).\n• SLA: the agreement with the customer (e.g. a P1 is resolved in ≤ 1 h).\n• OLA: the internal agreement between teams that makes the SLA possible.\n• SLO: the target being measured (e.g. 99.9% availability).\n• Error budget: the outage minutes that SLO allows (99.9% ≈ 43 min per month per service).\n• MTTA: mean time from detection until the team takes the ticket.\n• MTTR: mean time to resolve it.\nLowering MTTA is exactly L1\'s job: detect, validate and escalate fast and right.'), chips: [chip.obs(), chip.sema()] }) },
    { keys: ['para que sirve', 'por que es importante', 'que demuestra', 'para que es', 'what is it for', 'what for', 'why is it important', 'what does it show', 'reclutador', 'recruiter'],
      answer: () => ({ text: L('Cada parte muestra una habilidad que se usa en un NOC:\n• LAB: manejar un incidente de punta a punta (detectar, diagnosticar, ticket con evidencia, escalar al equipo correcto y resolver con runbook).\n• Consola: diagnóstico práctico con ping, nslookup, logs, SQL y PowerShell.\n• Observabilidad: leer métricas de servicio (disponibilidad, MTTA, MTTR, SLA) como en Grafana.\n• Semáforo: criterio para decidir cuándo y a quién escalar según impacto, urgencia y SLA (ITIL).\nEs una simulación: no se conecta a sistemas reales, pero reproduce el trabajo diario de Manuel.',
        'Each part shows a skill used in a NOC:\n• LAB: handling an incident end to end (detect, diagnose, ticket with evidence, escalate to the right team and resolve with a runbook).\n• Console: hands-on diagnosis with ping, nslookup, logs, SQL and PowerShell.\n• Observability: reading service metrics (availability, MTTA, MTTR, SLA) like in Grafana.\n• Traffic light: judgment to decide when and to whom to escalate by impact, urgency and SLA (ITIL).\nIt is a simulation: it does not connect to real systems, but it reproduces Manuel\'s daily work.'), chips: [chip.sim(), chip.sema(), chip.obs()] }) },
    { keys: ['event log', 'registro de eventos', 'linea de tiempo', 'timeline', 'eventos'],
      answer: () => ({ text: L('A la derecha del LAB está el Event Log: cada alerta, ticket, escalamiento y resolución queda registrada con su hora, como en una herramienta de monitoreo. Abajo, la línea de tiempo marca en qué paso va el incidente: Detección, Triage, Ticket, Escalado y Resuelto. Documentar cada paso es lo que después permite auditar y mejorar.',
        'On the right of the LAB is the Event Log: every alert, ticket, escalation and resolution is recorded with its time, like in a monitoring tool. Below, the timeline shows which step the incident is at: Detect, Triage, Ticket, Escalated and Resolved. Documenting each step is what later allows auditing and improving.'), chips: [chip.lab()] }) },
    { keys: ['ver todos los comandos', 'todos los comandos', 'lista de comandos', 'que comandos', 'comandos', 'see all commands', 'all commands', 'commands'], answer: cmdList },
    { keys: ['ir a la consola', 'consola', 'log', 'diagnostico', 'console', 'go to console'], answer: () => { gotoTab('console'); return { text: L('Te llevé a la Consola de Diagnóstico. Tenés botones (logs, SQL, health check de API, ipconfig + ping, nslookup, tracert, estado del servicio y recursos) y también podés escribir comandos: probá "help". Lo que encontrás se adjunta al ticket como evidencia.', 'I took you to the Diagnostics Console. There are buttons (logs, SQL, API health check, ipconfig + ping, nslookup, tracert, service status and resources) and you can also type commands: try "help". What you find is attached to the ticket as evidence.') }; } },
    { keys: ['abrir ticket', 'ir a tickets', 'ticket', 'jira', 'open ticket', 'go to tickets'], answer: () => {
        if (lab.phase === 'detected') { openIncident(); return { text: L('Abrí el ticket en Jira con los datos precargados según el escenario.', 'I opened the Jira ticket with the data prefilled for this scenario.'), chips: [chip.lab()] }; }
        if (lab.phase === 'idle') return { text: L('Todavía no hay incidentes. Primero simulá una caída.', 'There are no incidents yet. Simulate an outage first.'), chips: [chip.sim()] };
        gotoTab('jira'); return { text: L(`Te llevé al ticket MON-${lab.ticketNum}.`, `I took you to ticket MON-${lab.ticketNum}.`) };
      } },
    { keys: ['semaforo', 'escalamiento', 'cuando escal', 'cuando escalas', 'cuando escalar', 'escalas', 'escalar', 'escalo', 'escalate', 'when do you escalate', 'deriv', 'cuando se deriv', 'derivacion', 'nivel de impacto', 'prioridad', 'impacto', 'urgencia', 'sla', 'traffic light', 'escalation', 'when to escalate', 'priority', 'impact', 'urgency'],
      answer: () => { setTimeout(() => scrollToEl($('#semaforo')), 900); return { text: L('Escala según la matriz ITIL de impacto × urgencia:\nP1 Crítico: escala a N2/N3 en ≤ 15 min y avisa a jefatura a los 30 min (SLA 1 h).\nP2 Alto: diagnóstico N1 hasta 1 h, después N2; aviso al 75 % del SLA (4 h).\nP3 Medio: lo resuelve N1; N2 solo si hace falta (24 h).\nP4 Bajo: cola, sin escalamiento (72 h).\nCómo usarlo: tocá una luz o una celda de la matriz; P1 y P2 se pueden probar en el LAB.\nPor qué importa: escalar tarde rompe el SLA y escalar todo satura a N2. Saber elegir el nivel es el criterio que se espera de un operador N1. Te llevo al semáforo 👇',
        'He escalates using the ITIL impact × urgency matrix:\nP1 Critical: to L2/L3 within 15 min, management notified at 30 min (1 h SLA).\nP2 High: L1 diagnosis up to 1 h, then L2; notify at 75% of the SLA (4 h).\nP3 Medium: L1 fixes it; L2 only if needed (24 h).\nP4 Low: queue, no escalation (72 h).\nHow to use it: tap a light or a matrix cell; P1 and P2 can be tried in the LAB.\nWhy it matters: escalating late breaks the SLA and escalating everything floods L2. Picking the right level is the judgment expected from an L1 operator. Taking you to the traffic light 👇'), chips: [chip.glossary(), chip.sim()] }; } },
    { keys: ['flujo de trabajo', 'como es tu flujo', 'flujo', 'proceso', 'escal', 'triage', 'n2', 'n3', 'itil', 'incidente', 'workflow', 'process', 'incident', 'l2', 'l3'],
      answer: () => ({ text: L('Su flujo de trabajo tiene 4 pasos:\n1) Detección en dashboards (Grafana/Zabbix)\n2) Triage con ipconfig, ping, logs y SQL\n3) Ticket en Jira/Redmine con prioridad, impacto y evidencia\n4) Escalamiento a N2/N3 por chat y seguimiento hasta el cierre dentro del SLA.',
        'His workflow has 4 steps:\n1) Detection on dashboards (Grafana/Zabbix)\n2) Triage with ipconfig, ping, logs and SQL\n3) Jira/Redmine ticket with priority, impact and evidence\n4) Escalation to L2/L3 via chat and follow-up until closure within SLA.'), chips: [chip.sim(), chip.exp()] }) },
    { keys: ['caso', 'casos', 'ejemplo', 'case', 'cases', 'example'],
      answer: () => { setTimeout(() => scrollToEl($('#casos')), 900); return { text: L('Algunos casos reales: el servidor de Holters de Cardiología, la memoria y caché de las APIs en Otamendi, 50 a 65 casos por día en Medicus (blanqueo de claves, ABM en AD, corrección de DNI/nombre/apellido de pacientes) y validación de APIs con Postman y árboles IVR en Sondeos Global. Te llevo a la sección 👇',
        'Some real cases: the Cardiology Holter server, API memory and cache at Otamendi, 50 to 65 cases per day at Medicus (password resets, AD provisioning, fixing patient ID/name records) and API checks with Postman plus IVR trees at Sondeos Global. Taking you there 👇') }; } },
    { keys: ['medicus', 'volumen', 'blanqueo', 'clave', 'password', 'dni', 'paciente', 'patient', 'documenta'],
      answer: () => ({ text: L('En Medicus resuelve entre 50 y 65 casos por día. Los más típicos: blanqueo de claves y ABM en Active Directory, y corrección de datos de pacientes mal cargados (DNI, nombre, apellido). Además documenta todo lo que pasa en cada jornada, para auditoría y futuras prácticas.',
        'At Medicus he resolves 50 to 65 cases per day. Most common: password resets and Active Directory provisioning, and fixing patient records loaded with errors (ID number, first and last name). He also documents everything that happens each shift, for audits and future reference.') }) },
    { keys: ['postman', 'renaper', 'ivr', 'sondeos', 'llamad', 'cobranza', 'api'],
      answer: () => ({ text: L('En Sondeos Global hacía y verificaba consultas a servicios externos como RENAPER con Postman, revisaba los logs de llamadas de cada ruta y armaba árboles IVR para los llamadores hacia consultoras y estudios de cobranza.',
        'At Sondeos Global he ran and verified queries against external services such as RENAPER with Postman, reviewed call logs for each route and built IVR trees for callers to consulting firms and collection agencies.') }) },
    { keys: ['memoria', 'cache', 'memory', 'otamendi'],
      answer: () => ({ text: L('En Sanatorio Otamendi monitorea paneles con el estado de las APIs y el porcentaje de memoria y caché. Cuando hace falta, hace la limpieza para que no se sature el sistema hospitalario. También verifica las señales de equipos médicos como los Holters.',
        'At Sanatorio Otamendi he monitors dashboards with API status and memory and cache usage. When needed, he runs the cleanup so the hospital system does not get saturated. He also checks signals from medical equipment such as Holters.'), chips: [chip.holter(), chip.cases()] }) },
    { keys: ['experiencia', 'trabajo', 'trayectoria', 'empresa', 'claro', 'beretta', 'anos', 'experience', 'work', 'career', 'years', 'job history'],
      answer: () => ({ text: L('Más de 7 años en IT. Hoy es Operador de Monitoreo en Sanatorio Otamendi e IT Analyst en Medicus. Antes: Sondeos Global, Beretta Galarce & Asociados y Claro Argentina.',
        '7+ years in IT. Currently Monitoring Operator at Sanatorio Otamendi and IT Analyst at Medicus. Before: Sondeos Global, Beretta Galarce & Asociados and Claro Argentina.'), chips: [chip.cases(), chip.stack()] }) },
    { keys: ['formacion', 'estudi', 'educacion', 'titulo', 'carrera', 'curso', 'utn', 'iutai', 'data science', 'ingles', 'idioma', 'education', 'degree', 'english', 'language'],
      answer: () => ({ text: L('Técnico Superior en Informática (IUTAI). En curso: Automatización con IA (UTN), Data Science y Redes (EducaciónIT). Idiomas: español nativo e inglés B1 orientado a documentación técnica 🎓',
        'Higher Technical Degree in Computer Science (IUTAI). In progress: Automation with AI (UTN), Data Science and Networking (EducaciónIT). Languages: native Spanish and B1 English focused on technical documentation 🎓') }) },
    { keys: ['n8n', 'automatiz', 'automation', 'whatsapp bot', 'bot de whatsapp', 'control-m', 'control m', 'batch'],
      answer: () => ({ text: L('En Medicus Manuel participa en una automatización con IA hecha en n8n: un bot de WhatsApp crea el ticket en Jira con el resumen del caso, y hoy lo usa el equipo de soporte. Además tiene 2 años de experiencia con BMC Control-M y se está formando en automatización con IA (UTN).',
        'At Medicus Manuel takes part in an AI automation built in n8n: a WhatsApp bot creates the Jira ticket with a summary of the case, and the support team uses it today. He also has 2 years of experience with BMC Control-M and is studying AI automation (UTN).'), chips: [chip.cases(), chip.contact()] }) },
    { keys: ['stack', 'habilidad', 'skill', 'sabe', 'herramienta', 'redmine', 'active directory', 'grafana', 'zabbix', 'monitoreo', 'sql', 'mongo', 'tecnologia', 'tools', 'monitoring', 'tech'],
      answer: () => ({ text: L('Monitoreo con Grafana, Zabbix, Nagios y Dynatrace, BMC Control-M (2 años), incidentes ITIL con Jira, Redmine y ServiceNow, automatización con n8n, SQL Server y MongoDB, Postman, Windows Server, Active Directory y PowerShell, Application Support (Thinksoft, Biocom, Binary), IVR, redes (TCP/IP, DNS, DHCP, VPN, ipconfig, ping, tracert) y Teams/Slack.',
        'Monitoring with Grafana, Zabbix, Nagios and Dynatrace, BMC Control-M (2 years), ITIL incidents with Jira, Redmine and ServiceNow, automation with n8n, SQL Server and MongoDB, Postman, Windows Server, Active Directory and PowerShell, Application Support (Thinksoft, Biocom, Binary), IVR, networking (TCP/IP, DNS, DHCP, VPN, ipconfig, ping, tracert) and Teams/Slack.'), chips: [chip.sim()] }) },
    { keys: ['servicio', 'ofrece', 'independiente', 'freelance', 'services', 'offer'],
      answer: () => ({ text: L('Además de buscar un puesto estable, toma proyectos freelance de monitoreo y operaciones IT, mesa de ayuda L1/L2 y gestión de accesos en Active Directory. Podés consultarle desde el formulario 📋',
        'Besides looking for a stable role, he takes freelance projects in monitoring and IT operations, L1/L2 help desk and Active Directory access management. You can ask him through the form 📋'), chips: [chip.contact()] }) },
    { keys: ['cv', 'curriculum', 'descargar', 'pdf', 'resume', 'download'], answer: () => { setTimeout(downloadCV, 500); return { text: L('¡Claro! Ya se está descargando el CV de Manuel en PDF 📄', 'Sure! Manuel\'s CV is downloading as a PDF 📄') }; } },
    { keys: ['precio', 'costo', 'cotiz', 'presupuesto', 'cuanto', 'tarifa', 'valor', 'price', 'quote', 'cost', 'rate'],
      answer: () => { setTimeout(() => scrollToEl($('#contacto')), 700); return { text: L('Depende del proyecto. Te llevo al formulario: contale qué necesitás y Manuel te responde a la brevedad 💬', 'It depends on the project. Taking you to the form: tell him what you need and Manuel will reply shortly 💬') }; } },
    { keys: ['proyecto', 'project', 'github', 'portal', 'mecontaron', 'noticias', 'news', 'programa', 'desarroll', 'develop'],
      answer: () => { setTimeout(() => scrollToEl($('#proyectos')), 900); return { text: L('Fuera del trabajo Manuel mantiene MeContaron, un portal de noticias de Argentina con panel de administración propio, hecho con Next.js, TypeScript y PostgreSQL. Está en producción y publicando. Te llevo a la sección 👇', 'Outside work Manuel runs MeContaron, a news portal for Argentina with its own admin panel, built with Next.js, TypeScript and PostgreSQL. It is in production and publishing. Taking you to the section 👇'), link: { href: 'https://github.com/ThePantera', text: 'github.com/ThePantera' } }; } },
    { keys: ['linkedin', 'perfil', 'profile'], answer: () => ({ text: L('Acá tenés el LinkedIn de Manuel 👉', 'Here is Manuel\'s LinkedIn 👉'), link: { href: LINKEDIN_URL, text: 'linkedin.com/in/manuelmolina01' } }) },
    { keys: ['contact', 'mail', 'correo', 'hablar', 'escrib', 'whatsapp', 'telefono', 'email', 'talk', 'reach'],
      answer: () => { setTimeout(() => scrollToEl($('#contacto')), 900); return { text: L('Podés escribirle por email, desde el formulario de contacto o por LinkedIn. ¡Te llevo al formulario! 📲', 'You can email him, use the contact form or reach him on LinkedIn. Taking you to the form! 📲'), link: { href: 'mailto:' + EMAIL, text: EMAIL } }; } },
    { keys: ['disponib', 'busca', 'empleo', 'freelance', 'auditoria', 'audit', 'propuesta', 'contrat', 'remoto', 'hibrido', 'puesto', 'rol', 'available', 'hire', 'hiring', 'remote', 'role', 'position'],
      answer: () => ({ text: L('Sí: Manuel busca un rol de Operador de Monitoreo / NOC / Command Center, remoto, híbrido o presencial en Buenos Aires, con interés especial en fintech y banca. También toma proyectos freelance y de auditoría. Elegí "Propuesta laboral" o "Freelance / Auditoría" en el formulario 🚀', 'Yes: Manuel is looking for a Monitoring / NOC / Command Center Operator role, remote, hybrid or on-site in Buenos Aires, with a special interest in fintech and banking. He also takes freelance and audit projects. Choose "Job offer" or "Freelance / Audit" in the form 🚀'), chips: [chip.contact(), chip.cv()] }) },
    { keys: ['hola', 'buenas', 'hey', 'buen dia', 'que tal', 'hello', 'hi', 'good morning'], answer: () => ({ text: L('¡Hola! Soy Abi 🤖. Puedo contarte sobre Manuel o guiarte en el LAB de Monitoreo.', 'Hi! I am Abi 🤖. I can tell you about Manuel or guide you through the Monitoring LAB.'), chips: [chip.lab(), chip.exp(), chip.cases()] }) },
    { keys: ['gracias', 'genial', 'buenisimo', 'excelente', 'thanks', 'thank you', 'great', 'awesome'], answer: () => ({ text: L('¡De nada! Si te sirvió el perfil, Manuel estaría feliz de hablar con vos 😊', 'You are welcome! If the profile was useful, Manuel would be happy to talk 😊'), chips: [chip.contact(), chip.linkedin()] }) },
    { keys: ['quien sos', 'que sos', 'abi', 'bot', 'ia', 'who are you', 'ai'], answer: () => ({ text: L('Soy Abi, un asistente hecho en JavaScript vanilla (sin servidores ni APIs). Conozco el perfil de Manuel, sigo en tiempo real lo que pasa en el LAB y te explico el dashboard de Observabilidad, los comandos de la consola y el semáforo de escalamiento 😄', 'I am Abi, an assistant built with vanilla JavaScript (no servers or APIs). I know Manuel\'s profile, follow what happens in the LAB in real time and can explain the Observability dashboard, the console commands and the escalation traffic light 😄'), chips: [chip.why(), chip.lab()] }) }
  ];

  // Puntúa cada respuesta por la cantidad de coincidencias (al inicio de palabra) y elige la mejor.
  let lastQuery = '';
  function findAnswer(query) {
    const q = normalize(query);
    lastQuery = q;
    const cmds = findCmds(q);
    if (cmds.length && (CMD_INTENT.test(q) || q.replace(/[^a-z0-9 -]/g, ' ').trim().split(/\s+/).length <= 2)) {
      return { answer: () => cmdAnswer(cmds, q) };
    }
    let best = null;
    let bestScore = 0;
    abiKnowledge.forEach(item => {
      const score = item.keys.reduce((acc, k) => acc + (new RegExp(`\\b${k}`).test(q) ? k.length : 0), 0);
      if (score > bestScore) { best = item; bestScore = score; }
    });
    return best;
  }

  function addAbiMsg(who, text, link) {
    const div = document.createElement('div');
    div.className = `abi-msg ${who}`;
    div.textContent = text;
    if (link) {
      const a = document.createElement('a');
      a.href = link.href;
      a.textContent = ` ${link.text}`;
      if (!link.href.startsWith('mailto:')) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      div.appendChild(a);
    }
    abiLog.appendChild(div);
    abiLog.scrollTop = abiLog.scrollHeight;
    return div;
  }

  const defaultChips = () => [chip.lab(), chip.sim(), chip.sema(), chip.obs(), chip.cases(), chip.exp(), chip.cv(), chip.contact()];
  let currentChips = null;
  function renderChips(list) {
    currentChips = list && list.length ? list : null;
    abiChips.innerHTML = '';
    (currentChips || defaultChips()).forEach(label => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ai-chip';
      b.textContent = label;
      b.addEventListener('click', () => askAbi(label));
      abiChips.appendChild(b);
    });
  }

  let abiBusy = false;
  function askAbi(query) {
    query = (query || '').trim();
    if (!query || abiBusy) return;
    abiBusy = true;
    addAbiMsg('user', query);
    const typing = addAbiMsg('bot', '');
    typing.innerHTML = '<span class="abi-typing" aria-label="Abi..."><span></span><span></span><span></span></span>';
    setTimeout(() => {
      typing.remove();
      const match = findAnswer(query);
      const res = match ? match.answer() : {
        text: L('Esa no la sé 🤔. Probá preguntar por "experiencia", "casos", "stack", "qué hago en el LAB", "dashboard", "semáforo" o "contacto". Y si es algo puntual, Manuel te responde por el formulario.',
          'I do not know that one 🤔. Try asking about "experience", "cases", "stack", "what do I do in the LAB", "dashboard", "traffic light" or "contact". For anything specific, Manuel will reply through the form.')
      };
      addAbiMsg('bot', res.text, res.link);
      renderChips(res.chips);
      abiBusy = false;
    }, prefersReducedMotion ? 100 : 650);
  }

  const abiGreeting = () => L('¡Hola! Soy Abi 🤖, la asistente del Command Center. Te puedo contar sobre la experiencia de Manuel o guiarte paso a paso en el LAB. ¿Por dónde empezamos?',
    'Hi! I am Abi 🤖, the Command Center assistant. I can tell you about Manuel\'s experience or guide you step by step through the LAB. Where do we start?');

  if (abiLog && abiForm) {
    abiForm.addEventListener('submit', (e) => {
      e.preventDefault();
      askAbi(abiInput.value);
      abiInput.value = '';
    });
  }

  const abiFab = $('#abiFab');
  if (abiFab) {
    abiFab.addEventListener('click', () => {
      gotoTab('abi');
      scrollToEl($('#lab'));
      setTimeout(() => abiInput && abiInput.focus({ preventScroll: true }), 600);
    });
  }

  // ==========================================================
  // 8. CONTACTO
  // ==========================================================
  // Preselección de servicio desde las tarjetas
  const serviceSelect = $('#service_type');
  $$('.service-cta[data-service]').forEach(link => {
    link.addEventListener('click', () => { if (serviceSelect) serviceSelect.value = link.dataset.service; });
  });

  // Envío y validación del formulario (Formspree)
  const form = $('#portfolioForm');
  const fullname = $('#fullname');
  const email = $('#email');
  const message = $('#message');
  const formAlert = $('#formAlert');
  const submitText = () => $('#submitBtn .btn-text');
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  function setError(inputElement) {
    inputElement.closest('.form-group').classList.add('error');
    inputElement.setAttribute('aria-invalid', 'true');
  }

  [fullname, email, message].forEach(input => {
    if (!input) return;
    input.addEventListener('input', () => {
      input.closest('.form-group').classList.remove('error');
      input.removeAttribute('aria-invalid');
    });
  });

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let isValid = true;

      $$('.form-group', form).forEach(group => group.classList.remove('error'));
      formAlert.className = 'form-alert';
      formAlert.innerText = '';

      if (fullname.value.trim().length < 3) { setError(fullname); isValid = false; }
      if (!emailRegex.test(email.value.trim())) { setError(email); isValid = false; }
      if (message.value.trim().length < 5) { setError(message); isValid = false; }

      if (!isValid) {
        form.querySelector('.form-group.error input, .form-group.error textarea')?.focus();
        return;
      }

      const submitBtn = $('#submitBtn');
      submitBtn.disabled = true;
      submitText().innerText = L('Enviando mensaje...', 'Sending message...');

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
          formAlert.classList.add('success');
          formAlert.innerText = L(`¡Muchas gracias, ${fullname.value.trim()}! Tu mensaje fue enviado con éxito. Te responderé a la brevedad.`,
            `Thank you, ${fullname.value.trim()}! Your message was sent successfully. I will get back to you shortly.`);
          form.reset();
        } else {
          const data = await response.json().catch(() => null);
          throw new Error(data && data.errors
            ? data.errors.map(error => error.message).join(', ')
            : L('Ocurrió un error al enviar el formulario.', 'There was an error sending the form.'));
        }
      } catch (err) {
        formAlert.classList.add('error');
        formAlert.innerText = err.message || L('Error de conexión. Intentalo nuevamente.', 'Connection error. Please try again.');
      } finally {
        submitBtn.disabled = false;
        submitText().innerText = L('Enviar Mensaje', 'Send Message');
      }
    });
  }

  // 8b. DESCARGA DEL CV: directa, sin pedir datos.
  function saveCvFile() {
    const link = document.createElement('a');
    link.href = ROOT + 'Manuel_Molina_CV.pdf';
    link.download = 'Manuel_Molina_CV.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  // Enlaces a las políticas: abren el bloque desplegable del pie
  document.addEventListener('click', (e) => {
    const link = e.target.closest('.open-policies');
    if (!link) return;
    e.preventDefault();
    const det = $('#politicas');
    det.open = true;
    scrollToEl(det);
  });

  // 8c. STACK TÉCNICO: carga animada al entrar en pantalla
  const stackPanel = $('.stack-panel');
  if (stackPanel) {
    const total = $$('.stack-chip', stackPanel).length;
    const stackCount = $('#stackCount');
    const load = () => {
      stackPanel.classList.add('loaded');
      if (prefersReducedMotion) { stackCount.textContent = total; return; }
      let n = 0;
      const t = setInterval(() => { stackCount.textContent = ++n; if (n >= total) clearInterval(t); }, 55);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries, obs) => {
        if (entries.some(en => en.isIntersecting)) { load(); obs.disconnect(); }
      }, { threshold: 0.2 }).observe(stackPanel);
    } else load();
  }

  // 9. HEADER, "VOLVER ARRIBA" Y AÑO DEL FOOTER
  const header = $('#header');
  const backToTop = $('#backToTop');
  const onScroll = () => {
    const y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 30);
    if (backToTop) backToTop.classList.toggle('show', y > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const currentYear = $('#currentYear');
  if (currentYear) currentYear.textContent = new Date().getFullYear();

  // 10. TEXTOS QUE DEPENDEN DEL IDIOMA Y ARRANQUE
  langListeners.push(() => {
    renderDashHint();
    updateGlobal();
    if (lab.phase !== 'idle') {
      const scen = sc();
      const s = svcBy(scen.svc);
      if (s.card.dataset.state !== 'ok') setServiceState(s, s.card.dataset.state);
      renderTicket();
    }
    if (submitText() && !$('#submitBtn').disabled) submitText().innerText = L('Enviar Mensaje', 'Send Message');
    if (abiChips) renderChips();
    // Si todavía no hubo conversación, el saludo de Abi cambia de idioma
    if (abiLog && abiLog.children.length === 1) abiLog.firstElementChild.textContent = abiGreeting();
    if (backToTop) backToTop.setAttribute('aria-label', L('Volver arriba', 'Back to top'));
  });

  applyLang(lang);
  if (abiLog) addAbiMsg('bot', abiGreeting());
  updateSteps();
  addEvent('OK', L('Monitoreo iniciado · 6 servicios en producción OK', 'Monitoring started · 6 production services OK'));
});
