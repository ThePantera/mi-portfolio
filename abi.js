/* Abi: la guía del sitio. Busca palabras en la pregunta y contesta con textos
   preparados. No usa ningún servicio externo: lo que se escribe no sale del navegador. */
(() => {
const clean = (s) => ' ' + s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ/+.-]+/g, ' ').replace(/[.-](?= |$)/g, '').trim() + ' ';

/* ---------- Lo que sabe ---------- */
const go = (id, es, en) => ({ label: t(es, en), href: '#' + id });
const CV = { label: t('Descargar CV', 'Download CV'), href: document.querySelector('a[download]')?.getAttribute('href'), download: true };
const OUT = (label, href) => ({ label, href, out: true });
const Q = {
  exp: t('¿Qué experiencia tiene?', 'What experience does Manuel have?'),
  tools: t('¿Qué herramientas usa?', 'Which tools does Manuel use?'),
  job: t('¿Qué puesto busca?', 'What role is Manuel looking for?'),
  contact: t('¿Cómo lo contacto?', 'How do I get in touch?'),
  why: t('¿Cuál es su fuerte?', 'What are Manuel’s strengths?'),
  study: t('¿Qué estudió?', 'What did Manuel study?'),
  lab: t('¿Qué hay en el laboratorio?', 'What’s in the lab?'),
  show: t('Mostrame un incidente', 'Show me an incident'),
  here: t('¿Qué estoy viendo?', 'What am I looking at?'),
  hint: t('Dame una pista', 'Give me a hint'),
  state: t('¿Cómo está el tablero ahora?', 'How is the dashboard right now?'),
  project: t('Contame de MeContaron', 'Tell me about MeContaron'),
  mttd: t('¿Qué es MTTD?', 'What is MTTD?')
};

// [grupo, herramientas]; la primera palabra de cada una es la que se muestra
const TOOLS = [
  [t('monitoreo', 'monitoring'), [['Grafana'], ['Zabbix'], ['Nagios'], ['Dynatrace'], ['BMC Control-M', 'control-m', 'control m', 'controlm', 'bmc']]],
  [t('gestión de incidentes', 'incident management'), [['Jira'], ['Redmine'], ['ServiceNow', 'service now'], ['ITIL']]],
  [t('datos y servicios', 'data and services'), [['SQL'], ['MongoDB', 'mongo'], ['Postman']]],
  [t('sistemas y redes', 'systems and networks'), [['Windows Server', 'windows'], ['Active Directory', 'directorio activo'], ['Microsoft 365', 'office 365', 'office'], ['TCP/IP', 'tcp'], ['DNS'], ['DHCP'], ['VPN']]],
  [t('automatización', 'automation'), [['n8n']]]
];
const LEARNING = [['Linux'], [t('virtualización', 'virtualization'), 'virtualizacion', 'virtualization'], [t('nube', 'cloud'), 'nube', 'cloud'], [t('ciberseguridad', 'cybersecurity'), 'ciberseguridad', 'cybersecurity', 'seguridad', 'security']];

const GLOSSARY = [
  [['mttd'], t('MTTD es el tiempo medio de detección: cuánto pasa desde que algo falla hasta que alguien, o una alerta, se da cuenta. El juego de la portada mide justo eso.', 'MTTD is mean time to detect: how long it takes from something failing until someone, or an alert, notices. The game on the home page measures exactly that.')],
  [['mttr'], t('MTTR es el tiempo medio de resolución: cuánto pasa desde que algo falla hasta que vuelve a funcionar. Cada informe del laboratorio lo incluye.', 'MTTR is mean time to resolve: how long it takes from something failing until it works again. Every lab report includes it.')],
  [['p1', 'p2', 'prioridad', 'severidad', 'priority', 'severity'], t('Es la prioridad de un incidente. Un P1 frena algo importante y se atiende ya; un P2 molesta o demora, pero deja seguir trabajando.', 'It’s an incident’s priority. A P1 stops something important and gets handled right away; a P2 is a nuisance or a delay, but work can go on.')],
  [['noc', 'command center'], t('Un NOC, o Command Center, es el equipo que mira los sistemas todo el día, detecta las fallas y avisa a quien las resuelve. Es el tipo de puesto que busca Manuel.', 'A NOC, or Command Center, is the team that watches systems around the clock, spots failures and alerts whoever fixes them. It’s the kind of role Manuel is looking for.')],
  [['sla'], t('Un SLA es un acuerdo sobre el servicio, por ejemplo cuánto tiempo por mes puede estar caído. En Métricas, la pestaña Disponibilidad muestra cuántos minutos significa cada porcentaje.', 'An SLA is an agreement about a service, such as how long it can be down each month. In Metrics, the Availability tab shows how many minutes each percentage means.')],
  [['ping'], t('Ping le manda paquetes a un equipo y mide si vuelven y cuánto tardan. Sirve para saber si hay conexión y si se pierden datos. Podés probarlo en la consola del laboratorio.', 'Ping sends packets to a machine and measures whether they come back and how long they take. It tells you if there’s a connection and if data is being lost. You can try it in the lab console.')],
  [['traceroute', 'tracert', 'traza'], t('Traceroute muestra cada tramo del camino hasta un equipo. Si algo se corta, te dice en qué punto.', 'Traceroute shows every hop on the way to a machine. If something breaks, it tells you where.')],
  [['503', '409', '404', '500', 'codigo http', 'http code', 'status code'], t('Son respuestas de un servicio web. 503 es “no puedo atenderte ahora”, 409 es “choca con algo que ya está en curso”, 404 es “eso no existe” y 500 es “fallé yo”.', 'Those are web service responses. 503 means “I can’t serve you right now”, 409 “this clashes with something already running”, 404 “that doesn’t exist” and 500 “I failed”.')],
  [['api', 'apis'], t('Una API es la puerta por la que un programa le pide algo a otro, como cobrar un pago. En el laboratorio podés probar siete pedidos y ver qué responden.', 'An API is how one program asks another for something, like charging a payment. In the lab you can try seven requests and see what comes back.')],
  [['sql'], t('SQL es el lenguaje para consultar bases de datos. En el laboratorio hay una consola donde podés escribir consultas de verdad sobre datos inventados.', 'SQL is the language for querying databases. The lab has a console where you can write real queries against made-up data.')],
  [['postman'], t('Postman es un programa para probar API: armás el pedido, lo mandás y revisás la respuesta. La pestaña Pruebas de API del laboratorio funciona parecido.', 'Postman is a program for testing APIs: you build a request, send it and check the response. The lab’s API tests tab works in a similar way.')],
  [['grafana', 'zabbix', 'nagios', 'dynatrace', 'dashboard', 'tablero'], t('Es una herramienta de monitoreo: junta mediciones de los sistemas, las muestra en gráficos y avisa cuando algo se sale de lo normal. La sección Métricas es un ejemplo hecho a mano.', 'It’s a monitoring tool: it gathers measurements from systems, charts them and warns you when something goes out of range. The Metrics section is a hand-built example.')],
  [['control-m', 'control m', 'proceso batch', 'batch job'], t('Control-M programa y vigila procesos automáticos, como un cierre diario, y avisa si alguno falla o se demora.', 'Control-M schedules and watches automated jobs, such as a daily close, and warns you if one fails or runs late.')],
  [['ticket', 'tickets'], t('Un ticket es el registro de un problema: qué pasa, a quién afecta, qué se probó y quién lo sigue.', 'A ticket is the record of a problem: what’s happening, who it affects, what’s been tried and who’s on it.')],
  [['escalar', 'escalamiento', 'escalation', 'escalate', 'l1', 'l2', 'primer nivel', 'segundo nivel'], t('Primer nivel es quien atiende y resuelve lo conocido. Si hace falta más profundidad se escala, o sea, pasa a segundo nivel con toda la información reunida.', 'First level answers and solves what’s known. If it needs more depth it gets escalated: passed to second level with all the information gathered.')],
  [['itil'], t('ITIL es un conjunto de buenas prácticas para dar servicios de IT: cómo registrar, priorizar, resolver y aprender de cada incidente.', 'ITIL is a set of good practices for running IT services: how to log, prioritize, resolve and learn from each incident.')],
  [['incidente', 'incident'], t('Un incidente es cualquier corte o empeoramiento de un servicio que la gente usa. En el laboratorio hay cuatro para resolver.', 'An incident is any outage or degradation of a service people use. The lab has four for you to solve.')],
  [['ivr'], t('Un IVR es el menú de voz que te atiende por teléfono: “para ventas, marque 1”.', 'An IVR is the voice menu that answers the phone: “for sales, press 1”.')],
  [['pasarela', 'gateway'], t('Una pasarela es el servicio que conecta una venta con el banco o la tarjeta para cobrarla.', 'A gateway is the service that connects a sale to the bank or card that pays for it.')]
];

const HERE = {
  inicio: t('Es la portada. La ciudad de atrás está viva: cada tanto un edificio se queda sin luz y la gente corre a otro hasta que se arregla. Con “Empezar la guardia” jugás a encontrar la ventana que falla.', 'This is the home page. The city behind it is alive: every so often a building loses power and people run to another until it’s fixed. “Start the shift” is a game where you find the window that’s failing.'),
  perfil: t('Acá está quién es Manuel, qué busca y qué estudió.', 'This is who Manuel is, what kind of role comes next and what Manuel has studied.'),
  experiencia: t('Es el recorrido laboral desde 2019. En los trabajos anteriores, “Ver más” abre el detalle.', 'This is the work history since 2019. On past jobs, “See more” opens the details.'),
  herramientas: t('Son las herramientas que Manuel aprendió trabajando y estudiando, y su proyecto propio, MeContaron.', 'These are the tools Manuel learned at work and while studying, plus a personal project, MeContaron.'),
  metricas: t('Es un tablero en vivo de una empresa inventada. Si un número se pone coral, está fuera de rango. Podés provocar una falla con el botón de arriba y pasar el cursor por los gráficos para ver cada momento.', 'It’s a live dashboard for a made-up company. If a number turns coral, it’s out of range. You can trigger a failure with the button at the top and hover over the charts to inspect any moment.'),
  laboratorio: t('Elegís una falla, esperás la alerta, juntás evidencia y decidís el arreglo. También hay pruebas de API, una consola SQL, una consola de comandos y casos para decidir.', 'You pick a failure, wait for the alert, gather evidence and choose the fix. There are also API tests, a SQL console, a command console and cases to decide.'),
  contacto: t('Desde acá le escribís a Manuel. Completá nombre, correo y mensaje; la empresa es opcional.', 'This is where you write to Manuel. Fill in your name, email and message; company is optional.')
};

const LINK = () => window.labLink;
const narrow = () => innerWidth <= 640;
const openLab = (i) => ({ label: [t('Ir a los incidentes', 'Go to incidents'), t('Probar las API', 'Try the APIs'), t('Abrir la consola SQL', 'Open the SQL console'), t('Abrir la consola', 'Open the console'), t('Ver los casos', 'See the cases')][i], run() { LINK().tab(i); move('laboratorio'); } });
const play = { label: t('Verlo en automático', 'Watch it run itself'), run() { LINK().tab(0); move('laboratorio'); LINK().auto(); } };

/* Cada tema: palabras que lo activan (en los dos idiomas) y la respuesta.
   Las de cuatro letras o más valen también como comienzo de palabra. */
const TOPICS = {
  hi: { keys: ['hola', 'buenas', 'buen dia', 'buenos dias', 'que tal', 'como estas', 'saludos', 'hello', 'hi', 'hey', 'good morning', 'how are you'],
    text: t('¡Hola! Preguntame por la experiencia de Manuel o por cualquier parte del sitio.', 'Hi! Ask me about Manuel’s experience or about any part of the site.'), next: ['exp', 'job', 'show'] },
  thanks: { keys: ['gracias', 'genial', 'buenisimo', 'excelente', 'perfecto', 'thanks', 'thank you', 'great', 'awesome', 'perfect'],
    text: t('De nada. Si querés seguir la charla con Manuel, el formulario está en Contacto.', 'You’re welcome. If you’d like to carry on with Manuel, the form is in Contact.'), acts: [go('contacto', 'Ir a Contacto', 'Go to Contact')] },
  bye: { keys: ['chau', 'adios', 'hasta luego', 'nos vemos', 'bye', 'goodbye', 'see you'], text: t('¡Chau! Gracias por pasar.', 'Bye! Thanks for stopping by.') },
  abi: { keys: ['abi', 'quien te', 'who made you', 'quien sos', 'que sos', 'como funcionas', 'sos una ia', 'sos un bot', 'sos real', 'sos humana', 'inteligencia artificial', 'chatgpt', 'who are you', 'what are you', 'are you an ai', 'are you a bot', 'are you real', 'chatbot'],
    text: t('Soy Abi, la guía de este sitio. No soy una inteligencia artificial: busco palabras en tu pregunta y te contesto con textos ya preparados. Lo que escribís acá no sale de tu navegador.', 'I’m Abi, this site’s guide. I’m not an artificial intelligence: I look for words in your question and answer with prepared text. What you type here never leaves your browser.'), next: ['here', 'exp', 'lab'] },
  privacy: { keys: ['mis datos', 'guardas', 'privacidad', 'cookies', 'rastre', 'my data', 'privacy', 'track'],
    text: t('Lo que me escribís a mí no se guarda ni se envía. El sitio solo recuerda si elegiste la versión clara u oscura. El formulario de Contacto sí manda tus datos a Manuel, a través de Formspree.', 'What you type to me isn’t stored or sent. The site only remembers whether you picked the light or dark version. The Contact form does send your details to Manuel, through Formspree.') },
  who: { keys: ['quien es', 'manuel molina', 'que hace manuel', 'de que trabaja', 'a que se dedica', 'what does manuel do', 'what does he do', 'perfil', 'sobre el', 'resumen', 'presentame', 'who is', 'about him', 'profile', 'summary'],
    text: t('Manuel Molina es analista de monitoreo y soporte IT en Buenos Aires. Trabaja en esto desde 2019: empezó atendiendo llamados y pasó por pruebas de software, soporte de aplicaciones y monitoreo.', 'Manuel Molina is an IT monitoring and support analyst in Buenos Aires, working in the field since 2019: from support calls to software testing, application support and monitoring.'), acts: [go('perfil', 'Ver el perfil', 'See the profile'), CV], next: ['exp', 'why', 'job'] },
  why: { keys: ['fuerte', 'fortaleza', 'por que contratar', 'por que deberia', 'es bueno', 'is he good', 'is manuel good', 'virtud', 'destaca', 'se diferencia', 'aporta', 'strength', 'why hire', 'why should', 'stand out', 'good at', 'soft skill', 'habilidades blandas'],
    text: t('Distinguir una molestia de una urgencia. Después de tantos años cerca de los usuarios, Manuel ordena el problema, lo escribe claro para quien lo tiene que resolver y lo sigue hasta que se cierra.', 'Telling a nuisance from an emergency. After years close to users, Manuel sorts out the problem, writes it down clearly for whoever has to fix it and follows it until it’s closed.'), next: ['exp', 'show', 'contact'] },
  exp: { keys: ['experiencia', 'trabajo antes', 'trabajos', 'trayectoria', 'donde trabajo', 'empleos', 'laboral', 'cuantos años', 'cuanto tiempo', 'antiguedad', 'recorrido', 'experience', 'worked', 'work history', 'career', 'how many years', 'how long', 'background', 'previous jobs'],
    text: t('Más de siete años en IT, desde 2019. Pasó por Claro Argentina en atención técnica, por Beretta Galarce & Asociados en soporte y pruebas de software, y por Sondeos Global en monitoreo y soporte. Hoy trabaja en el sector salud.', 'Over seven years in IT, since 2019: technical support at Claro Argentina, support and software testing at Beretta Galarce & Asociados, and monitoring and support at Sondeos Global. Today Manuel works in the healthcare sector.'), acts: [go('experiencia', 'Ver la experiencia', 'See the experience'), CV], next: ['tools', 'why', 'job'] },
  monitoring: { keys: ['monitoreo', 'monitorear', 'operaciones', 'guardia', 'alertas', 'monitoring', 'operations', 'on-call', 'on call', 'alerts'],
    text: t('Monitoreo es lo que hace hoy y lo que quiere seguir haciendo. En Sondeos Global siguió llamadas, pagos y conexiones, y detectaba caídas de red. En herramientas suma Grafana, Zabbix, Nagios, Dynatrace y Control-M.', 'Monitoring is Manuel’s job today and the path ahead. At Sondeos Global that meant watching calls, payments and connections, and catching network outages. Tools include Grafana, Zabbix, Nagios, Dynatrace and Control-M.'), acts: [go('metricas', 'Ver el tablero de ejemplo', 'See the sample dashboard')], next: ['show', 'tools', 'job'] },
  sondeos: { keys: ['sondeos', 'sondeo', 'sondeos global'],
    text: t('En Sondeos Global, de febrero de 2025 a enero de 2026, Manuel siguió llamadas y pagos hechos por API, detectó caídas de red, rastreó casos con SQL, probó servicios con Postman y dio soporte de primer y segundo nivel.', 'At Sondeos Global, from February 2025 to January 2026, Manuel tracked calls and API payments, caught network outages, traced cases with SQL, tested services with Postman and gave first and second level support.'), acts: [go('experiencia', 'Ver la experiencia', 'See the experience')], next: ['lab', 'tools'] },
  beretta: { keys: ['beretta', 'galarce', 'testing', 'tester', 'qa', 'pruebas de software', 'pruebas funcionales'],
    text: t('En Beretta Galarce & Asociados, de mayo de 2022 a febrero de 2025, ayudó a usuarios internos, hizo pruebas funcionales manuales y siguió cada error hasta su corrección.', 'At Beretta Galarce & Asociados, from May 2022 to February 2025, Manuel supported internal users, ran manual functional tests and followed every bug until it was fixed.'), acts: [go('experiencia', 'Ver la experiencia', 'See the experience')] },
  claro: { keys: ['claro', 'claro argentina', 'mesa de ayuda', 'help desk', 'helpdesk', 'service desk', 'soporte', 'atencion al cliente', 'support', 'customer'],
    text: t('El soporte es la base de Manuel. En Claro Argentina, de marzo de 2019 a abril de 2022, atendió fallas de equipos, programas y conexión por teléfono y medios digitales, con objetivos de tiempo de respuesta. Siguió dando soporte en todos sus trabajos.', 'Support is where Manuel comes from. At Claro Argentina, from March 2019 to April 2022, that meant handling hardware, software and connectivity faults by phone and online, against response time targets. Every job since has included support.'), acts: [go('experiencia', 'Ver la experiencia', 'See the experience')], next: ['exp', 'tools'] },
  current: { keys: ['trabajo actual', 'trabajos actuales', 'donde trabaja', 'trabaja hoy', 'trabaja ahora', 'empleador', 'empresa actual', 'actualmente', 'actualidad', 'sector salud', 'salud', 'hospital', 'clinic', 'su empresa', 'la empresa', 'confidencial', 'secreto', 'current job', 'current employer', 'current company', 'currently', 'where does he work', 'where does manuel work', 'works now', 'his company', 'the company', 'healthcare', 'confidential', 'employer'],
    text: t('Hoy Manuel trabaja en el sector salud, en monitoreo y soporte de aplicaciones. Por respeto a la confidencialidad de esas empresas, acá no se publican sus nombres ni cómo trabajan. Yo tampoco tengo esa información.', 'Today Manuel works in the healthcare sector, in monitoring and application support. Out of respect for those companies’ confidentiality, their names and how they work aren’t published here. I don’t have that information either.'), next: ['exp', 'job', 'contact'] },
  left: { keys: ['por que se fue', 'por que dejo', 'por que renuncio', 'lo echaron', 'why did he leave', 'why did manuel leave', 'fired'],
    text: t('Eso no está en el sitio y no quiero inventarlo. Preguntáselo a Manuel.', 'That isn’t on the site, and I don’t want to make it up. Please ask Manuel.'), acts: [go('contacto', 'Ir a Contacto', 'Go to Contact')] },
  tools: { keys: ['herramienta', 'stack', 'tecnologias', 'programas usa', 'que sabe', 'que maneja', 'conocimientos', 'skills', 'habilidades', 'redes', 'tools', 'technologies', 'software', 'networking'],
    text: t('Monitoreo: Grafana, Zabbix, Nagios, Dynatrace y Control-M. Incidentes: Jira, Redmine y ServiceNow. Datos y servicios: SQL, MongoDB y Postman. Sistemas y redes: Windows Server, Active Directory, Microsoft 365, TCP/IP, DNS, DHCP y VPN. Automatización: n8n.', 'Monitoring: Grafana, Zabbix, Nagios, Dynatrace and Control-M. Incidents: Jira, Redmine and ServiceNow. Data and services: SQL, MongoDB and Postman. Systems and networks: Windows Server, Active Directory, Microsoft 365, TCP/IP, DNS, DHCP and VPN. Automation: n8n.'), acts: [go('herramientas', 'Ver las herramientas', 'See the tools')], next: ['exp', 'study', 'project'] },
  study: { keys: ['estudi', 'formacion', 'titulo', 'carrera', 'universidad', 'curso', 'certifica', 'utn', 'educacionit', 'iutai', 'tecnico superior', 'study', 'studied', 'education', 'degree', 'course', 'university', 'certificate', 'certification'],
    text: t('Es Técnico Superior en Informática (IUTAI, 2017 a 2022). Ahora cursa Infraestructura y Ciberseguridad en EducacionIT y Automatización con Inteligencia Artificial en la UTN. En 2026 hizo dos cursos de Claude Academy.', 'Manuel holds a Higher Technical Degree in Computing (IUTAI, 2017 to 2022) and is now studying Infrastructure and Cybersecurity at EducacionIT and Automation with Artificial Intelligence at UTN. In 2026 Manuel also took two Claude Academy courses.'), acts: [go('perfil', 'Ver la formación', 'See the education')], next: ['tools', 'exp'] },
  lang: { keys: ['idioma', 'ingles', 'habla', 'bilingue', 'language', 'english', 'speak', 'spanish', 'español', 'portugues', 'portuguese'],
    text: t('Español nativo e inglés B1. Se maneja cómodo con documentación técnica en inglés.', 'Native Spanish and B1 English, comfortable with technical documentation.'), next: ['job', 'study'] },
  job: { keys: ['puesto', 'busca', 'rol', 'propuesta', 'disponible', 'disponibilidad', 'vacante', 'oferta', 'contratar', 'necesito un', 'necesito una', 'need a', 'need an', 'incorporacion', 'cuando puede empezar', 'cuando empieza', 'freelance', 'auditoria', 'role', 'looking for', 'available', 'availability', 'hire', 'hiring', 'vacancy', 'position', 'job offer', 'start date', 'when can', 'audit'],
    text: t('Busca un puesto de monitoreo IT, NOC o Command Center. También toma trabajos freelance y de auditoría. La fecha de ingreso la hablan directamente.', 'Manuel is looking for an IT monitoring, NOC or Command Center role, and also takes freelance and audit work. The start date is best discussed directly.'), acts: [go('contacto', 'Hacerle una propuesta', 'Make an offer')], next: ['why', 'exp'] },
  mode: { keys: ['remoto', 'hibrido', 'presencial', 'home office', 'turno', 'horario', 'noche', 'fin de semana', 'fines de semana', 'rotativo', 'ubicacion', 'donde vive', 'donde esta', 'buenos aires', 'argentina', 'ciudad vive', 'mudar', 'viajar', 'remote', 'hybrid', 'on-site', 'onsite', 'shift', 'schedule', 'night', 'weekend', 'location', 'where is', 'based', 'live', 'relocate'],
    text: t('Está en Buenos Aires. Puede trabajar presencial, híbrido o remoto, y tiene disponibilidad para turnos rotativos.', 'Manuel is in Buenos Aires, open to on-site, hybrid or remote work, and available for rotating shifts.'), acts: [go('contacto', 'Ir a Contacto', 'Go to Contact')], next: ['job', 'exp'] },
  money: { keys: ['sueldo', 'salario', 'remuneracion', 'pretension', 'cuanto cobra', 'cuanto gana', 'tarifa', 'precio', 'presupuesto', 'salary', 'pay', 'rate', 'how much', 'budget', 'compensation'],
    text: t('Eso prefiero que lo hablen directamente. Contale el puesto o el proyecto y te responde.', 'That’s best discussed directly. Tell Manuel about the role or the project and you’ll get a reply.'), acts: [go('contacto', 'Escribirle', 'Write a message')] },
  contact: { keys: ['contact', 'correo', 'mail', 'email', 'escribir', 'escribirle', 'hablar con', 'comunicar', 'entrevista', 'reunion', 'mensaje',  'get in touch', 'reach', 'talk to', 'write to', 'interview', 'meeting', 'message'],
    text: () => t(`Lo más directo es el formulario de Contacto, que le llega por correo. También podés escribirle a ${$('mail').textContent} o por LinkedIn.`, `The Contact form is the quickest way, and it goes straight to Manuel’s inbox. You can also write to ${$('mail').textContent} or use LinkedIn.`), acts: [go('contacto', 'Ir al formulario', 'Go to the form'), OUT('LinkedIn', 'https://www.linkedin.com/in/manuelmolina01')] },
  phone: { keys: ['telefono', 'whatsapp', 'celular', 'numero', 'llamarlo', 'wsp', 'phone', 'call him', 'phone number', 'cell'],
    text: t('El teléfono no está publicado. Dejale el tuyo en el formulario y te contacta.', 'The phone number isn’t published. Leave yours in the form and Manuel will get back to you.'), acts: [go('contacto', 'Ir al formulario', 'Go to the form')] },
  linkedin: { keys: ['linkedin', 'redes sociales', 'social media'], text: t('Este es el perfil de Manuel en LinkedIn.', 'This is Manuel’s LinkedIn profile.'), acts: [OUT('LinkedIn', 'https://www.linkedin.com/in/manuelmolina01')] },
  cv: { keys: ['cv', 'curriculum', 'curriculo', 'resume', 'hoja de vida', 'pdf'], text: t('Acá está. Es una sola página. Si lo necesitás en inglés, está en la versión en inglés del sitio.', 'Here it is. It’s one page, in English. The Spanish version is on the Spanish side of the site.'), acts: [CV], next: ['exp', 'contact'] },
  project: { keys: ['mecontaron', 'me contaron', 'proyecto', 'portal', 'noticias', 'github', 'codigo', 'programar', 'programa', 'desarrolla', 'desarrollo', 'next.js', 'nextjs', 'typescript', 'postgresql', 'postgres', 'project', 'news', 'code', 'coding', 'developer', 'development'],
    text: t('MeContaron es un portal de noticias de Argentina que Manuel mantiene por su cuenta, con un panel propio para escribir, programar y publicar notas. Usa Next.js, TypeScript y PostgreSQL, y está en línea.', 'MeContaron is an Argentine news site Manuel runs independently, with its own panel for writing, scheduling and publishing stories. It uses Next.js, TypeScript and PostgreSQL, and it’s live.'), acts: [OUT('MeContaron', 'https://portal-noticias-zeta.vercel.app'), OUT(t('Ver el código', 'See the code'), 'https://github.com/ThePantera/portal-noticias')], next: ['tools', 'exp'] },
  site: { keys: ['esta pagina', 'este sitio', 'este portafolio', 'como esta hecho', 'como esta hecha', 'con que esta hecho', 'con que esta hecha', 'como se hizo', 'this page', 'this site', 'this website', 'portfolio', 'how was this', 'built with', 'made with'],
    text: t('El sitio usa HTML, CSS y JavaScript, sin librerías. La ciudad, los gráficos y las consolas se dibujan en tu navegador. En Métricas, la pestaña “Este sitio” mide de verdad cuánto tarda en responderte.', 'The site uses HTML, CSS and JavaScript, with no libraries. The city, the charts and the consoles are drawn in your browser. In Metrics, the “This site” tab really measures how fast it responds to you.'), acts: [{ label: t('Medir el sitio', 'Measure the site'), run() { move('metricas'); LINK().metrics(2); } }] },
  lab: { keys: ['laboratorio', 'lab', 'demo', 'que puedo probar', 'que puedo hacer', 'interactivo', 'laboratory', 'what can i try', 'what can i do', 'interactive'],
    text: t('Cuatro fallas para resolver de principio a fin, siete pruebas de API, una consola SQL, una consola de comandos y casos para decidir. Todo pasa en la Central Lapacho, una empresa inventada.', 'Four failures to solve from start to finish, seven API tests, a SQL console, a command console and cases to decide. It all happens at Lapacho Center, a made-up company.'), acts: [play, openLab(0)], next: ['state', 'mttd'] },
  show: { keys: ['mostrame un incidente', 'mostrar un incidente', 'simul', 'simulacro', 'en automatico', 'provoca', 'incidentes', 'incidente', 'falla', 'fallas', 'show me an incident', 'incident', 'failure', 'drill', 'trigger', 'watch it'],
    text: t('Puedo provocar una falla y mostrarte cómo se resuelve paso a paso, sin que toques nada. Tarda unos veinte segundos. O la resolvés vos.', 'I can trigger a failure and show you how it gets solved step by step, hands off. It takes about twenty seconds. Or you can solve one yourself.'), acts: [play, { label: t('La resuelvo yo', 'I’ll solve it'), run() { LINK().tab(0); move('laboratorio'); } }] },
  api: { keys: ['api', 'apis', 'pruebas de api', 'api tests', 'servicios web', 'web services', 'endpoint'], text: t('En la pestaña Pruebas de API elegís un pedido, lo mandás y ves la respuesta con sus comprobaciones. Si hay una falla en curso, el resultado cambia.', 'In the API tests tab you pick a request, send it and see the response with its checks. If a failure is running, the result changes.'), acts: [openLab(1)] },
  sql: { keys: ['consulta', 'consultas', 'consola sql', 'base de datos', 'bases de datos', 'query', 'queries', 'sql console', 'database'], text: t('Manuel usa SQL para rastrear casos. En el laboratorio hay una consola para probarlo: escribí \\dt para ver las tablas y terminá cada consulta con punto y coma.', 'Manuel uses SQL to trace cases. The lab has a console to try it: type \\dt to list the tables and end each query with a semicolon.'), acts: [openLab(2)] },
  shell: { keys: ['consola', 'comando', 'terminal', 'console', 'command'], text: t('En la consola escribís comandos como estado, ping sede-2 o falla red. Con ayuda ves todos.', 'In the console you type commands like status or ping site-2. Type help to see them all.'), acts: [openLab(3)] },
  cases: { keys: ['decision', 'decisiones', 'casos', 'cases', 'decisions'], text: t('Son situaciones de guardia con varias salidas posibles. Elegís una y te cuento qué consecuencia tiene.', 'They’re on-call situations with several ways out. Pick one and you’ll see what it leads to.'), acts: [openLab(4)] },
  metrics: { keys: ['metrica', 'metricas', 'grafico', 'graficos', 'tablero', 'dashboard', 'metric', 'metrics', 'chart', 'charts'], text: () => HERE.metricas, acts: [go('metricas', 'Ir a Métricas', 'Go to Metrics')], next: ['state', 'mttd'] },
  city: { keys: ['ciudad', 'edificio', 'ventana', 'juego', 'jugar', 'gente', 'corre', 'luces', 'city', 'building', 'window', 'game', 'play', 'people running', 'lights'],
    text: t('La ciudad reacciona a las fallas: el edificio afectado se queda sin luz, la gente corre a los vecinos y vuelve caminando cuando se resuelve. En la portada, “Empezar la guardia” mide cuánto tardás en ver una ventana que titila.', 'The city reacts to failures: the affected building goes dark, people run to the neighbors and walk back once it’s solved. On the home page, “Start the shift” measures how fast you spot a flickering window.'), acts: [go('inicio', 'Ir a la portada', 'Go to the home page')], next: ['show', 'mttd'] },
  state: { keys: ['como esta el tablero', 'como esta todo', 'estado', 'como estan los sistemas', 'todo bien', 'esta caido', 'how is the dashboard', 'status', 'how are the systems', 'everything ok', 'is anything down'],
    text: () => LINK().status(), acts: [go('metricas', 'Ver el tablero', 'See the dashboard')] },
  hint: { keys: ['pista', 'ayuda', 'ayudame', 'no entiendo', 'que hago', 'como sigo', 'trabado', 'no se que', 'como resuelvo', 'como se resuelve', 'hint', 'help', 'stuck', 'what do i do', 'what now', 'how do i solve', 'dont understand'],
    text: () => LINK().hint() || HERE[document.body.dataset.view] + ' ' + t('Si buscás algo puntual, preguntame.', 'If you’re after something specific, just ask.'), next: ['here', 'show', 'contact'] },
  here: { keys: ['que estoy viendo', 'que es esto', 'que hay aca', 'para que sirve esto', 'esta seccion', 'what am i looking at', 'what is this', 'this section', 'whats here', 'what s this'],
    text: () => HERE[document.body.dataset.view], next: ['exp', 'lab', 'contact'] },
  theme: { keys: ['modo oscuro', 'modo claro', 'version clara', 'version oscura', 'tema', 'colores', 'dark mode', 'light mode', 'theme', 'colors'],
    text: t('Podés cambiar entre la versión oscura y la clara cuando quieras.', 'You can switch between the dark and light versions any time.'), acts: [{ label: t('Cambiar ahora', 'Switch now'), stay: true, run() { $('theme').click(); } }] },
  personal: { keys: ['edad', 'cuantos años tiene', 'casado', 'hijos', 'dni', 'direccion', 'nacionalidad', 'religion', 'pareja', 'how old', 'married', 'children', 'home address', 'nationality'],
    text: t('No tengo datos personales, solo lo que está publicado en el sitio. Sobre el trabajo sí te puedo contar.', 'I don’t have personal details, only what’s published on the site. I can tell you about the work, though.'), next: ['exp', 'job'] }
};

/* ---------- Cómo elige la respuesta ---------- */
Object.values(TOPICS).forEach((x) => { x.keys = x.keys.map((k) => clean(k).trim()); });
const has = (q, k) => q.includes(' ' + k + (k.length > 3 && !k.includes(' ') ? '' : ' '));
const near = (a, b) => { // ¿una sola letra de diferencia?
  if (Math.abs(a.length - b.length) > 1 || a === b) return a === b;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let x = a.length - 1, y = b.length - 1;
  while (x >= i && y >= i && a[x] === b[y]) { x--; y--; }
  return (x <= i && y <= i) || (x === i + 1 && y === i + 1 && a[i] === b[i + 1] && a[i + 1] === b[i]);
};
const best = (q, test, skip) => {
  let top = null, most = 0;
  for (const [id, { keys }] of Object.entries(TOPICS)) {
    if (id === skip) continue;
    const n = keys.reduce((a, k) => a + (test(q, k) ? k.length + (k.includes(' ') ? 4 : 0) : 0), 0);
    if (n > most) { top = id; most = n; }
  }
  return top;
};
const loose = (q, k) => k.length > 4 && !k.includes(' ') && q.trim().split(' ').some((w) => w.length > 4 && (near(w, k) || near(w.replace(/s$/, ''), k)));
const DEFINE = /^ (y )?(que|cual) (es|son|significa|quiere decir)( (un|una|el|la|los|las))? |para que sirve|definicion|^ (and )?what (is|are|does)( (a|an|the))? |what s |whats |meaning|define /;
const KNOWS = / (?:sabe|maneja|usa|uso|conoce|domina|trabajo con|experiencia (?:con|en)|know|knows|use|uses|used|worked with|familiar with|experience (?:with|in|using))(?: (?:de|usar|manejar|how to|about|about using|use|to))* ([a-z0-9ñ+#./-]+(?: [a-z0-9ñ+#./-]+)?)/;
const FILLER = /^(en|de|con|la|el|los|las|algo|mas|esto|eso|it|this|that|any|the|a|an|to|y|o|and|or)$/;

function find(question) {
  const q = clean(question);
  const words = q.trim().split(' ').length;
  const term = GLOSSARY.find(([keys]) => keys.some((k) => q.includes(' ' + k + ' ')));
  const inLab = (id) => ['here', 'hint', 'abi', 'show', 'who', 'state'].includes(id);
  if (term && DEFINE.test(q)) return { text: term[1], next: ['lab', 'show'] };

  // Nada sobre los trabajos de hoy, aunque la pregunta nombre una herramienta
  if (TOPICS.current.keys.some((k) => has(q, k)) || / (usan|utilizan|they use|do they|their) /.test(q)) return TOPICS.current;

  const tools = TOOLS.flatMap(([group, list]) => list.filter((x) => x.some((k) => q.includes(' ' + k.toLowerCase() + ' '))).map(([name]) => [name, group]));
  const learning = LEARNING.filter((x) => x.some((k) => q.includes(' ' + k.toLowerCase() + ' '))).map(([name]) => name);
  const topic = best(q, has, KNOWS.test(q) ? 'exp' : '');
  if ((tools.length || learning.length) && !inLab(topic) && !(topic === 'sql' && / consola | console /.test(q)) && topic !== 'sondeos') {
    const yes = tools.length ? t(`Sí. ${tools.map(([n, g]) => `${n} (${g})`).join(', ')} ${tools.length > 1 ? 'están' : 'está'} entre sus herramientas.`, `Yes. ${tools.map(([n, g]) => `${n} (${g})`).join(', ')} ${tools.length > 1 ? 'are' : 'is'} on Manuel’s list of tools.`) : '';
    const soon = learning.length ? t(`${tools.length ? 'Además, está' : 'Está'} estudiando ${learning.join(', ')}.`, `Manuel is ${tools.length ? 'also ' : ''}studying ${learning.join(', ')} right now.`) : '';
    return { text: [yes, soon, t('La lista es de toda su carrera y no describe a ninguna empresa. El nivel en cada una conviene hablarlo con Manuel.', 'The list covers a whole career and doesn’t describe any company. The level in each is best discussed with Manuel.')].filter(Boolean).join(' '), acts: [go('herramientas', 'Ver las herramientas', 'See the tools')], next: ['exp', tools.some(([n]) => n === 'SQL') ? 'lab' : 'show', 'contact'] };
  }
  if (term && words < 4 && !topic) return { text: term[1], next: ['lab', 'show'] };
  if (topic) return TOPICS[topic];

  const asked = q.match(KNOWS);
  if (asked) {
    const typo = best(q, loose, 'exp');
    if (typo) return TOPICS[typo];
    const what = asked[1].split(' ').filter((w) => !FILLER.test(w)).join(' ');
    if (what) return { text: t(`En el sitio no figura “${what}”, así que no te lo puedo confirmar. Preguntáselo a Manuel, o mirá la lista de herramientas que sí están.`, `The site doesn’t mention “${what}”, so I can’t confirm it. You can ask Manuel, or see the tools that are listed.`), acts: [forward(question), go('herramientas', 'Ver las herramientas', 'See the tools')] };
    return TOPICS.exp;
  }
  if (term) return { text: term[1], next: ['lab', 'show'] };
  const guess = best(q, loose, '');
  if (!guess && / (trabaja|trabajas|works?|working) /.test(q)) return TOPICS.current;
  return guess ? TOPICS[guess] : words < 3 && q.includes(' manuel ') ? TOPICS.who : null;
}
const forward = (question) => ({ label: t('Preguntárselo a Manuel', 'Ask Manuel'), run() { // la deja escrita en el formulario; la persona decide si la envía
  move('contacto');
  const box = $('message');
  if (!box.value.trim()) box.value = question;
  setTimeout(() => $('fullname').focus({ preventScroll: true }), 150); // después de que cambie la sección
} });

/* ---------- Ventana ---------- */
const face = () => { // una ventana encendida con alguien adentro, como las de la ciudad
  const s = svgEl('svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true', class: 'abi-face' });
  svgEl('rect', { x: 4, y: 3, width: 24, height: 24, rx: 3, class: 'lit' }, s);
  svgEl('circle', { cx: 16, cy: 13.5, r: 4.4, class: 'body' }, s);
  svgEl('path', { d: 'M7.5 27c0-5 3.6-7.6 8.5-7.6s8.5 2.6 8.5 7.6z', class: 'body' }, s);
  svgEl('path', { d: 'M2 28.5h28', class: 'sill' }, s);
  return s;
};
const open = el('button', { type: 'button', className: 'abi-open' }, face(), el('span', { textContent: t('Preguntale a Abi', 'Ask Abi') }));
open.setAttribute('aria-expanded', 'false');
const log = el('div', { className: 'abi-log', tabIndex: 0 });
log.setAttribute('role', 'log');
log.setAttribute('aria-label', t('Conversación con Abi', 'Conversation with Abi'));
const chips = el('div', { className: 'abi-chips' });
const input = el('input', { type: 'text', maxLength: 160, autocomplete: 'off', enterKeyHint: 'send', placeholder: t('Escribí tu pregunta', 'Type your question') });
input.setAttribute('aria-label', t('Tu pregunta para Abi', 'Your question for Abi'));
const send2 = el('button', { type: 'button', className: 'btn', textContent: t('Enviar', 'Send') });
const shut = el('button', { type: 'button', className: 'x', textContent: '×' });
shut.setAttribute('aria-label', t('Cerrar a Abi', 'Close Abi'));
const box = el('section', { className: 'abi', hidden: true },
  el('header', {}, face(), el('div', {}, el('h2', { textContent: 'Abi', id: 'abiTitle' }), el('p', { textContent: t('Guía de este sitio', 'This site’s guide') })), shut),
  log, chips, el('div', { className: 'abi-ask' }, input, send2));
box.setAttribute('aria-labelledby', 'abiTitle');
document.body.append(open, box);

function toggle(on) {
  box.hidden = !on;
  open.hidden = on;
  open.setAttribute('aria-expanded', on);
  document.body.classList.toggle('abi-on', on);
  if (!on) return;
  if (!log.children.length) say({ text: t('Hola, soy Abi, la guía de este sitio. Preguntame por la experiencia de Manuel o por lo que ves en pantalla. Contesto con textos preparados y nada de lo que escribas sale de tu navegador.', 'Hi, I’m Abi, this site’s guide. Ask me about Manuel’s experience or about what’s on screen. I answer with prepared text, and nothing you type leaves your browser.') });
  suggest();
  if (!narrow()) input.focus({ preventScroll: true }); // en el celular no se abre el teclado de golpe
  else shut.focus({ preventScroll: true });
  log.scrollTop = log.scrollHeight;
}
function move(id) {
  if (narrow() || id === 'contacto') toggle(false); // para no tapar el formulario
  if (location.hash.slice(1) !== id) location.hash = id;
}
let offered = [];
function suggest(next) {
  const view = document.body.dataset.view;
  const list = next || (LINK() && LINK().hint() ? ['hint', 'state', 'here']
    : view === 'metricas' ? ['here', 'state', 'mttd'] : view === 'laboratorio' ? ['here', 'show', 'mttd']
    : view === 'experiencia' ? ['why', 'tools', 'job'] : view === 'herramientas' ? ['project', 'exp', 'study'] : ['exp', 'job', 'show']);
  offered = list.map((k) => Q[k]);
  chips.replaceChildren(...offered.map((s) => {
    const b = el('button', { type: 'button', className: 'chip', textContent: s });
    b.addEventListener('click', () => ask(s));
    return b;
  }));
}
function say({ text, acts, next }) {
  const n = el('div', { className: 'abi-msg' }, el('p', { textContent: typeof text === 'function' ? text() : text }));
  if (acts) n.append(el('p', { className: 'abi-acts' }, ...acts.map((a) => {
    if (a.href) {
      const link = el('a', { className: 'link', textContent: a.label, href: a.href });
      if (a.download) link.download = '';
      else if (a.out) Object.assign(link, { target: '_blank', rel: 'noopener' });
      else link.addEventListener('click', () => move(a.href.slice(1)));
      return link;
    }
    const b = el('button', { type: 'button', className: 'link', textContent: a.label });
    b.addEventListener('click', a.run);
    return b;
  })));
  log.append(n);
  while (log.children.length > 60) log.firstChild.remove();
  suggest(next);
  log.scrollTop = Math.min(log.scrollHeight, n.offsetTop - 60);
}
let busy = 0;
function ask(question) {
  question = question.trim();
  if (!question || busy) return;
  log.append(el('p', { className: 'abi-you', textContent: question }));
  const dots = el('div', { className: 'abi-msg wait' }, el('i'), el('i'), el('i'));
  dots.setAttribute('aria-hidden', 'true');
  log.append(dots);
  log.scrollTop = log.scrollHeight;
  if (/^ (si|dale|ok|oka|bueno|claro que si|yes|sure|go ahead) $/.test(clean(question)) && offered[0]) question = offered[0];
  busy = setTimeout(() => {
    busy = 0;
    dots.remove();
    say(find(question) || { text: t('No tengo una respuesta preparada para eso, y prefiero no inventar. Podés preguntarlo de otra forma o dejarle la pregunta a Manuel.', 'I don’t have a prepared answer for that, and I’d rather not make one up. Try asking another way, or leave the question for Manuel.'), acts: [forward(question)], next: ['exp', 'tools', 'contact'] });
  }, still.matches ? 0 : 420);
}
const submit = () => { const s = input.value; if (busy) return; input.value = ''; ask(s); };
open.addEventListener('click', () => toggle(true));
shut.addEventListener('click', () => { toggle(false); open.focus({ preventScroll: true }); });
send2.addEventListener('click', submit);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(); } });
box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { toggle(false); open.focus({ preventScroll: true }); } });
addEventListener('hashchange', () => { if (!box.hidden && !busy) suggest(); });

// En el celular, el botón se corre al bajar y el panel sube con el teclado
let lastY = 0;
addEventListener('scroll', () => { open.classList.toggle('away', scrollY > lastY && scrollY > 40); lastY = scrollY; }, { passive: true });
if (window.visualViewport) visualViewport.addEventListener('resize', () => {
  const kb = innerHeight - visualViewport.height;
  box.style.bottom = kb > 120 ? kb + 8 + 'px' : '';
  box.style.maxHeight = kb > 120 ? visualViewport.height - 16 + 'px' : '';
  log.scrollTop = log.scrollHeight;
});
})();
