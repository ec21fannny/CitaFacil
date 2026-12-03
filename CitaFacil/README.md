# CitaFácil 2.0

Sistema web para administrar citas en negocios pequeños (barberías, estéticas, consultorios). Proyecto universitario.

## Objetivo

Reemplazar el prototipo de un solo archivo por una versión organizada, con almacenamiento que no se pierde al recargar, validaciones, control de horarios y documentación.

## Tecnologías utilizadas

- HTML5
- CSS3 (variables, Grid, Flexbox, diseño responsive)
- JavaScript puro (sin frameworks, sin Node.js, sin librerías)
- `localStorage` del navegador

No usa cuentas, contraseñas, pagos ni servicios externos. No necesita internet.

## Estructura de carpetas

```
CitaFacil/
├── index.html            Estructura de la página
├── css/
│   └── styles.css        Estilos y paleta de colores
├── js/
│   ├── validation.js     Validación de datos y utilidades de fecha
│   ├── storage.js        Lectura y escritura en localStorage
│   ├── appointments.js   Reglas: servicios, horarios, traslapes, crear y cancelar
│   └── app.js            Conecta la interfaz (DOM) con los demás módulos
├── assets/
│   └── logo.svg          Logotipo (se usa en el encabezado y como ícono)
└── README.md
```

Orden de carga de los scripts (importa, cada uno usa a los anteriores):
`validation.js` → `storage.js` → `appointments.js` → `app.js`.

## Requisitos

Un navegador moderno (Chrome, Edge, Firefox o Safari recientes). Se usa la etiqueta `<dialog>`, disponible en todos ellos.

## Instrucciones para ejecutar

**Opción A:** haz doble clic en `index.html`.

**Opción B (Windsurf / VS Code):** instala la extensión *Live Server*, clic derecho sobre `index.html` → *Open with Live Server*.

## Funcionalidades

- **Página principal:** nombre, barra de navegación, presentación y accesos a servicios, agendar y consultar citas.
- **Servicios:** Corte ($100, 30 min), Barba ($60, 30 min), Corte + Barba ($150, 60 min), Tinte ($250, 90 min). Cada tarjeta tiene un botón que preselecciona el servicio en el formulario.
- **Formulario:** nombre, teléfono, servicio, fecha y horario. Los errores aparecen junto a cada campo y como aviso.
- **Validaciones:** campos obligatorios; nombre solo con letras; teléfono de 10 dígitos (acepta espacios o guiones al escribirlo); fecha real y no anterior a hoy; servicio y horario seleccionados.
- **Horarios:** de 9:00 a 18:00 cada 30 minutos. Solo se muestran los que alcanzan a terminar antes de las 18:00 (por ejemplo, un Tinte de 90 min empieza como máximo a las 16:30). Los ocupados o que se traslapan aparecen tachados y deshabilitados. Si la fecha es hoy, no se muestran horas que ya pasaron.
- **Resumen:** antes de guardar se muestra una ventana con todos los datos para confirmar.
- **Citas registradas:** nombre, teléfono, servicio, precio, fecha, hora y duración, ordenadas por fecha y hora.
- **Cancelar:** pide confirmación, actualiza la lista y libera el horario.
- **Avisos:** cita registrada, datos incompletos, teléfono inválido, fecha inválida, horario ocupado, cita cancelada, lista vacía y error de almacenamiento.

### Cómo se evitan los traslapes

Cada cita ocupa el intervalo `[hora de inicio, hora de inicio + duración)`. Dos citas se traslapan cuando cada una empieza antes de que la otra termine. Una cita que empieza justo cuando otra termina (por ejemplo, un Corte de 9:30 a 10:00 y un Tinte que empieza a las 10:00) **no** se considera traslape. La comprobación se hace al mostrar los horarios y otra vez al guardar.

## Almacenamiento local

Las citas se guardan en `localStorage` bajo la clave `citafacil.citas`.

- La información queda **solo en el navegador y el dispositivo donde se usa**. No se envía a ningún servidor y **no equivale a una base de datos en la nube**.
- Otro navegador, otro equipo o el modo incógnito verán una lista distinta (vacía).
- Borrar los datos del sitio o la caché del navegador elimina las citas.
- Al abrir la página se leen los registros, se descartan los que estén dañados o repetidos (mismo `id`) y no se duplica nada.
- Si el JSON guardado está dañado, se conserva una copia en `citafacil.citas.respaldo-corrupto` y se empieza con una lista vacía, avisando a la persona.
- Si no se puede guardar (almacenamiento lleno o bloqueado), se muestra un error y **no** se cambia la lista en pantalla, para que lo que se ve coincida con lo guardado.
- Cada cita guarda una copia del nombre, precio y duración del servicio al momento de agendarse.

## Seguridad y calidad del código

- Los datos escritos por la persona se muestran con `textContent` y elementos creados con `createElement`. No se usa `innerHTML` con datos de usuario.
- Los datos se validan antes de guardarse y también al leerse de `localStorage`.
- Cada archivo tiene una sola responsabilidad (ver estructura).

## Limitaciones conocidas

- Sin base de datos: los datos no se comparten entre dispositivos ni personas.
- Sin autenticación: cualquiera que abra la página ve y puede cancelar todas las citas. No hay modo cliente/administrador.
- No hay edición ni reprogramación de citas (solo crear y cancelar).
- El horario de atención (9:00–18:00) y el catálogo están fijos en `js/appointments.js`.
- No hay días de descanso: se pueden agendar domingos y festivos.
- El navegador no envía recordatorios ni confirmaciones por SMS o correo.
- La zona horaria es la del dispositivo.
- Si se abren dos pestañas a la vez, se vuelve a leer `localStorage` antes de guardar para detectar choques, pero no hay bloqueo real entre pestañas.

## Casos de prueba

### Pruebas funcionales

| # | Caso | Pasos | Resultado esperado | Estado |
|---|------|-------|--------------------|--------|
| F1 | Registrar cita válida | Llenar todo con datos correctos → *Revisar y confirmar* → *Confirmar cita* | Aparece el aviso y la cita en la lista | Ejecutada (Chromium): correcta |
| F2 | Campos vacíos | Pulsar *Revisar y confirmar* sin llenar nada | Error en cada campo, no se abre el resumen | Ejecutada (Chromium): correcta |
| F3 | Horario ocupado o traslapado | Con un Corte+Barba a las 10:00, intentar Tinte a las 9:00, 9:30, 10:00 o 10:30, y Corte a las 10:00 | Esos horarios aparecen deshabilitados; la lógica también los rechaza | Ejecutada (Chromium y lógica en Node): correcta |
| F4 | Consultar citas | Ir a *Consultar citas*; recargar la página | Se ven nombre, teléfono, servicio, precio, fecha, hora y duración; siguen ahí tras recargar | Ejecutada (Chromium): correcta |
| F5 | Cancelar y liberar | Cancelar una cita → confirmar | La cita desaparece y su horario vuelve a estar disponible, también tras recargar | Ejecutada (Chromium): correcta |
| F6 | Teléfono inválido | Escribir `12345` | Mensaje de 10 dígitos | Ejecutada (Chromium): correcta |
| F7 | Fecha pasada | Escribir una fecha anterior a hoy | Mensaje de error | Ejecutada (Chromium): correcta |
| F8 | Datos dañados en localStorage | Guardar texto no JSON en `citafacil.citas` y recargar | Aviso de error, lista vacía, sin caída, copia de respaldo | Ejecutada (Chromium y Node): correcta |

### Pruebas no funcionales

| # | Caso | Cómo probar | Estado |
|---|------|-------------|--------|
| N1 | Usabilidad | Pedir a 3–5 personas que agenden y cancelen una cita sin ayuda; anotar dudas y tiempo | **Pendiente (manual)** |
| N2 | Rendimiento | Chrome DevTools → pestaña *Performance* o *Network*; recargar y medir. En una medición propia (Chromium sin interfaz, archivo local, equipo de pruebas) la carga fue de unos 45 ms y registrar una cita tomó unos 60 ms. Son cifras de referencia, no garantizadas en otros equipos | Medición inicial realizada; repetir en tu equipo |
| N3a | Compatibilidad: tamaños de pantalla | DevTools → modo dispositivo (F12 → Ctrl+Shift+M) a 390, 768 y 1280 px | Ejecutada con capturas en 390, 768 y 1280 px: sin desbordamiento horizontal. Revisión en dispositivos reales **pendiente** |
| N3b | Compatibilidad: navegadores | Abrir en Firefox, Edge y Safari y repetir F1–F5 | Probado solo en Chromium. Firefox, Edge y Safari **pendientes (manual)** |

## Plan de resiliencia

| Posible fallo | Cómo prevenirlo | Cómo recuperarse |
|---|---|---|
| **Pérdida de datos de localStorage** (limpiar caché, otro navegador, modo incógnito) | Avisar a quien use el sistema que los datos viven solo en ese navegador; no limpiar datos del sitio; usar siempre el mismo navegador | Hoy no hay exportación: se pierde la información. Mejora futura: botón para exportar/importar JSON |
| **Error al cargar la página** (archivo movido, ruta mal escrita) | Mantener la estructura de carpetas tal cual; abrir `index.html` desde la carpeta del proyecto | Revisar en DevTools → *Console* qué archivo no cargó; restaurar la copia del proyecto |
| **Fallo de hosting** | Hoy no hay hosting: la app corre localmente, por lo que no depende de un servidor | Si se publica en el futuro, conservar una copia local y repositorio con respaldo |
| **Problemas de almacenamiento** (lleno, bloqueado, datos dañados) | Se valida al leer; se descartan registros inválidos o repetidos; solo se actualiza la pantalla si el guardado funcionó | Aviso en pantalla; si el JSON está dañado se conserva copia en `citafacil.citas.respaldo-corrupto` (se puede revisar en DevTools → *Application* → *Local Storage*) |
| **Errores de JavaScript** | Código dividido por responsabilidad, validación antes de guardar, `try/catch` en lecturas y escrituras | Abrir DevTools → *Console*, identificar el archivo y la línea; recargar la página (los datos guardados se conservan) |

### Mejoras futuras (no implementadas)

Estas funciones **no existen** en la versión actual:

- Base de datos y servidor para compartir citas entre dispositivos.
- Hosting para publicar la aplicación.
- Autenticación (por ejemplo, acceso de administrador).
- Exportar e importar citas.
- Editar o reprogramar citas, y configurar días de descanso.
