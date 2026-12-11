# Portafolio · Manuel Molina

Sitio personal de **Manuel Molina**, IT Monitoring & Command Center Operator en Buenos Aires.

🔗 **https://thepantera.github.io/mi-portfolio/**

## Qué tiene

- **Proyecto propio:** MeContaron, portal de noticias de Argentina (Next.js, TypeScript, PostgreSQL), con demo y código.
- **Experiencia** en Sanatorio Otamendi, Medicus, Sondeos Global, Beretta Galarce & Asociados y Claro Argentina.
- **Flujo de trabajo** y **casos reales** de monitoreo y Application Support (datos anonimizados).
- **LAB de Monitoreo:** un simulador de Command Center para vivir un incidente de punta a punta (detección, diagnóstico, ticket y escalamiento). Es una simulación: no se conecta a ningún sistema real.
- **Observabilidad:** dashboard estilo Grafana dentro del LAB, conectado en vivo al simulador.
- **Semáforo de escalamiento:** matriz ITIL de impacto × urgencia con tiempos de SLA, animada.
- **Abi:** asistente que responde por palabras clave, hecho en JavaScript.
- Versión en **español e inglés**, descarga directa del **CV** y formulario de **contacto**.

## Guía de las secciones interactivas

Esta guía es también la base de conocimiento de **Abi**: lo que dice cada respuesta sale de acá. Si cambia una sección, hay que actualizar esta tabla y la respuesta de Abi en `script.js` (`abiKnowledge`).

| Sección | Cómo se usa | Para qué sirve | Por qué importa en un NOC |
| --- | --- | --- | --- |
| **LAB · 1 Dashboard** | Elegir un escenario y tocar "Simular Evento de Caída"; hacer clic en la tarjeta en alerta. | Detectar el evento en un panel estilo Grafana con 6 servicios. | La detección temprana baja el MTTA. |
| **LAB · 2 Tickets** | Completar prioridad, impacto y equipo, y "Escalar Ticket". Si se elige mal el equipo, el ticket rebota. | Registrar el incidente con evidencia y escalarlo al equipo correcto por Teams o Slack. | Un ticket completo evita idas y vueltas; elegir bien el equipo ahorra tiempo de resolución. |
| **LAB · 3 Diagnóstico** | Botones o comandos escritos (`help`, `ping`, `nslookup`, `tracert`, `Test-NetConnection`, `curl`…). Después de escalar, "Simular resolución del equipo (consola)" deja el comando del runbook escrito y se ejecuta con **Enter**. | Validar el evento, adjuntar evidencia y ejecutar el runbook aprobado. | N1 descarta falsos positivos y solo ejecuta runbooks aprobados, sin improvisar en producción. |
| **LAB · 4 Observabilidad** | Variable `servicio`, selector de tiempo, filas plegables, tooltips, tabla ordenable y "Modo TV". | Disponibilidad vs SLO, presupuesto de error, SLA cumplido, MTTA/MTTR con tendencia, latencia con anotaciones, estado por servicio y downtime. | Es lo que se mira y se reporta en un NOC. Los 60 días de historia son **datos de demostración**; lo simulado en el LAB entra en vivo. |
| **LAB · Event Log y línea de tiempo** | Se completan solos. | Registro con hora de cada alerta, ticket, escalamiento y resolución. | Documentar permite auditar y mejorar. |
| **Semáforo de escalamiento** | Tocar una luz o una celda de la matriz; P1 y P2 se prueban en el LAB. | Matriz ITIL impacto × urgencia con tiempos de SLA, acciones de N1 y escalamiento funcional/jerárquico. | Escalar tarde rompe el SLA; escalar todo satura a N2. Los tiempos son de referencia (cada empresa fija los suyos). |

**Tiempos del semáforo (referencia ITIL):** P1 Crítico 15 min / 1 h · P2 Alto 30 min / 4 h · P3 Medio 2 h / 24 h · P4 Bajo 8 h / 72 h. El dashboard usa los mismos objetivos de resolución para calcular el SLA.

### Cómo funciona Abi

- Responde por **palabras clave**, sin servidores ni APIs: cada respuesta de `abiKnowledge` tiene una lista `keys` (en minúsculas y sin tildes) y gana la que suma más caracteres coincidentes.
- Algunas respuestas **hacen cosas**: disparar un escenario, abrir la consola con el runbook, ir al dashboard o al semáforo, descargar el CV.
- Sigue el estado del LAB (`lab.phase`) para decir qué paso viene.
- **Diccionario de comandos** (`CMD_DOCS`): para cada comando de la consola y de los runbooks (CMD, PowerShell, ipconfig, ping, nslookup, tracert, Test-NetConnection, curl, Get-Service, Get-Counter, logs, SQL/sqlcmd, Get-ADUser, cls, Enable-NetFirewallRule, Restart-WebAppPool, Restart-Service, BACKUP LOG/DBCC, kubectl) explica qué es, para qué sirve, un ejemplo y dónde se usa en el LAB. Se activa con preguntas como "¿qué significa…?" o "¿para qué sirve…?", o escribiendo solo el comando. Para sumar uno, agregar un objeto a `CMD_DOCS` con sus alias.
- Temas que cubre: experiencia, casos, stack, formación, automatización, LAB paso a paso, resolución por consola, dashboard, glosario (ITIL, SLA, OLA, SLO, presupuesto de error, MTTA, MTTR), semáforo, para qué sirve cada parte, Event Log, proyecto, disponibilidad, contacto y CV.
- **Para sumar un tema:** agregar un objeto `{ keys, answer }` con texto en `L('español', 'english')`. Si una pregunta cae en otra respuesta, sumar una clave más larga y específica (por ejemplo `'cuando escalas'`), porque gana la que suma más caracteres.
- Nunca inventar datos: solo métricas y experiencia reales de Manuel.

## Estructura

| Archivo | Contenido |
| --- | --- |
| `index.html` | Estructura y textos (cada texto lleva su traducción en `data-en`) |
| `script.js` | LAB, Abi, formulario y comportamiento de la página |
| `style.css` | Estilos propios |
| `en/index.html` | Versión en inglés (estática, para buscadores). **Se genera**: no editar a mano |
| `tools/build-en.html` y `tools/build-en.ps1` | Generador de `en/index.html` a partir de `index.html` |
| `icons.css` | Íconos propios (subset de Font Awesome Free 6.4.0 como máscaras CSS). Para sumar uno: bajar su SVG de `fontawesome-free@6.4.0/svgs/` y agregar una regla igual a las existentes |
| `tailwind.css` | Tailwind compilado a partir de `tailwind.input.css` y `tailwind.config.js` |
| `Manuel_Molina_CV.pdf` | CV que se descarga desde el sitio |
| `og-image.png` | Imagen de vista previa para LinkedIn y otras redes |

## Mantenimiento

- **Actualizar el CV:** reemplazar `Manuel_Molina_CV.pdf` manteniendo el mismo nombre.
- **Recompilar Tailwind** después de usar clases nuevas en `index.html` o `script.js`:

  ```bash
  npx tailwindcss@3 -i tailwind.input.css -o tailwind.css --minify
  ```

- **Evitar caché vieja:** al cambiar CSS o JS, actualizar el `?v=` de los enlaces en `index.html`.
- **Regenerar la versión en inglés:** la página `/en/` se genera a partir de `index.html` (usa las traducciones `data-en`). **Hay que regenerarla después de cualquier cambio en `index.html`** (textos, enlaces o el `?v=`). Desde la carpeta del proyecto:

  ```powershell
  powershell -ExecutionPolicy Bypass -File tools\build-en.ps1
  ```

  Necesita Edge o Chrome instalado. Si agregás un `aria-label` o `title` nuevo en español, sumá su traducción a `ATTR_EN` en `tools/build-en.html`. Después, subir `index.html` y `en/index.html` juntos.
- **Idioma:** el botón ES/EN lleva de una página a la otra. Cada página fija su idioma (`<html lang>`); el navegador del visitante ya no lo cambia solo.

## Publicación

El sitio se publica con GitHub Pages desde la rama `main`: cada merge se publica en uno o dos minutos.

---

© Manuel Molina. El diseño, los textos y el código pertenecen a su autor; no se permite copiarlos para uso comercial sin autorización.
