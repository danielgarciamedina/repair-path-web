# Repair Path — Sitio Web

Sitio web de **Repair Path** (taller técnico especializado en diagnóstico, mantenimiento térmico y actualización de portátiles en Medellín), desarrollado en HTML5, CSS3, Bootstrap 5 y JavaScript y alojado en GitHub Pages.

- **Sitio en vivo:** https://danielgarciamedina.github.io/repair-path-web/
- **Seguimiento de incidencias y mejoras ágiles:** https://github.com/danielgarciamedina/repair-path-web/issues

## Páginas del sitio
1. `index.html` — Inicio, propuesta de servicio, pasos de atención y tabla de tarifas.
2. `servicios.html` — Orientador interactivo por síntoma, catálogo de 5 servicios técnicos, protocolo y matriz de garantías.
3. `reservar.html` — Agendamiento interactivo en 3 pasos (zona horaria Colombia UTC-5) con validación accesible por campo y bloqueo de domingos.
4. `mi-reserva.html` — Consulta, reprogramación explícita de fecha y bloque horario, y cancelación en dos pasos con opción de deshacer.
5. `glosario-ayuda.html` — Buscador instantáneo del glosario técnico de hardware, comparativa de mejoras y preguntas frecuentes.
6. `nosotros.html` — Laboratorio técnico, estándares de calidad y acceso al vídeo demostrativo.

## Mejoras de accesibilidad y usabilidad (Iteración ágil v2 — WCAG 2.2)
- Transcripciones textuales desplegables y `aria-label` en los 6 reproductores de audio HTML5 (WCAG 1.2.1).
- Barra persistente de accesibilidad visual: modo **Alto contraste AAA** (`>= 7:1`), ajuste de tamaño de texto (`A- / A / A+`) y soporte `prefers-reduced-motion` (WCAG 1.4.3, 1.4.4, 2.3.3).
- Confirmación en dos pasos y botón **Deshacer cancelación** en `mi-reserva.html` (WCAG 3.3.4).
- Reprogramación explícita de fecha hábil y bloque horario UTC-5 en `mi-reserva.html`.
- Validación de correo, fechas pasadas/domingos y estados `aria-invalid` + `aria-describedby` + `aria-current="step"` en `reservar.html` (WCAG 3.3.1, 3.3.3).
- Orientador interactivo por síntoma en `servicios.html` y filtro instantáneo accesible en `glosario-ayuda.html`.
- Objetivos táctiles `>= 44 px` en controles principales y botones de copiado (WCAG 2.5.8).
