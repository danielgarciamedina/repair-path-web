/* ==========================================================================
   Repair Path - Lógica interactiva y controles de accesibilidad (v2)
   Agendamiento validado, reprogramación flexible, confirmación de cancelación
   con deshacer, asistente por síntoma, buscador del glosario y preferencias WCAG.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'repair_path_reservas_v6';
  const A11Y_KEY = 'repair_path_a11y_v1';
  const HORARIOS_DISPONIBLES = [
    '09:00 - 09:30',
    '11:00 - 11:30',
    '14:00 - 14:30',
    '16:00 - 16:30'
  ];

  const CATALOGO_SERVICIOS = {
    diagnostico: {
      id: 'diagnostico',
      nombre: 'Diagnóstico integral de portátil',
      precio: 40000,
      precioTexto: 'COP 40.000',
      duracion: '30 minutos',
      cardId: 'detalle-diagnostico',
      explicacion: 'Ideal cuando el equipo no enciende, se apaga de forma inesperada o no conoces el origen exacto de la falla. Su valor se abona al mantenimiento si apruebas la reparación.'
    },
    mantenimiento: {
      id: 'mantenimiento',
      nombre: 'Mantenimiento preventivo y cambio de pasta térmica',
      precio: 95000,
      precioTexto: 'COP 95.000',
      duracion: '90 minutos',
      cardId: 'detalle-mantenimiento',
      explicacion: 'Recomendado cuando el ventilador gira con ruido constante o la carcasa se calienta cerca del teclado. Incluye limpieza interna, renovación de pasta térmica y prueba de estrés.'
    },
    actualizacion: {
      id: 'actualizacion',
      nombre: 'Actualización de disco SSD NVMe y memoria RAM',
      precio: 120000,
      precioTexto: 'COP 120.000',
      duracion: '60 minutos',
      cardId: 'detalle-actualizacion',
      explicacion: 'La mejor alternativa si tu portátil tarda más de un minuto en iniciar o se congela al abrir varias pestañas y aplicaciones simultáneamente.'
    },
    pantalla: {
      id: 'pantalla',
      nombre: 'Reemplazo de pantalla LED / IPS',
      precio: 280000,
      precioTexto: 'COP 280.000',
      duracion: '120 minutos',
      cardId: 'detalle-pantalla',
      explicacion: 'Indicado para pantallas fracturadas, manchas oscuras, líneas verticales o parpadeo. Incluye revisión del conector eDP, bisagras y verificación de brillo.'
    },
    datos: {
      id: 'datos',
      nombre: 'Respaldo y recuperación lógica de archivos',
      precio: 150000,
      precioTexto: 'COP 150.000',
      duracion: '180 minutos',
      cardId: 'detalle-datos',
      explicacion: 'Pensado para extraer documentos, fotografías y proyectos importantes cuando el sistema operativo no arranca o presenta fallas lógicas de partición.'
    }
  };

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function getNextBusinessDayISO(daysAhead) {
    const d = new Date();
    d.setDate(d.getDate() + (daysAhead || 1));
    if (d.getDay() === 0) {
      d.setDate(d.getDate() + 1);
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function isSundayISO(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
    const parts = isoDate.split('-').map(Number);
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return dt.getUTCDay() === 0;
  }

  function isPastDateISO(isoDate) {
    if (!isoDate) return true;
    return isoDate < getTodayISO();
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  const RESERVA_INICIAL = {
    codigo: 'RP-2026-0104',
    servicioId: 'diagnostico',
    servicioNombre: 'Diagnóstico integral de portátil',
    precioTexto: 'COP 40.000',
    duracion: '30 minutos',
    fecha: getNextBusinessDayISO(3),
    hora: '09:00 - 09:30',
    zonaHoraria: 'Colombia (UTC-5)',
    cliente: 'Camila Restrepo Gómez',
    correo: 'camila.restrepo@correo.co',
    equipo: 'Lenovo ThinkPad E14 · No enciende con batería',
    estado: 'Confirmada'
  };

  function announce(message) {
    const liveRegion = document.getElementById('copy-live-region');
    if (!liveRegion) return;
    liveRegion.textContent = '';
    setTimeout(function () {
      liveRegion.textContent = message;
    }, 30);
  }

  function cargarReservas() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const iniciales = [Object.assign({}, RESERVA_INICIAL)];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(iniciales));
        return iniciales;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (err) {
      /* Respaldo en memoria si el navegador bloquea el almacenamiento */
    }
    return [Object.assign({}, RESERVA_INICIAL)];
  }

  function guardarReservas(lista) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    } catch (err) {
      /* Silencioso */
    }
  }

  /* ------------------------------------------------------------------------
     1. Controles persistentes de accesibilidad (WCAG 1.4.3 / 1.4.4)
     ------------------------------------------------------------------------ */
  function initA11yControls() {
    const root = document.documentElement;
    let prefs = { contrast: 'normal', scale: 'md' };
    try {
      const saved = JSON.parse(localStorage.getItem(A11Y_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        prefs = Object.assign(prefs, saved);
      }
    } catch (err) {
      /* Valores predeterminados */
    }

    function applyPrefs(notifyMsg) {
      if (prefs.contrast === 'high') {
        root.setAttribute('data-contrast', 'high');
      } else {
        root.removeAttribute('data-contrast');
      }
      root.setAttribute('data-font-scale', prefs.scale);

      const contrastBtn = document.getElementById('btn-toggle-contrast');
      if (contrastBtn) {
        const active = prefs.contrast === 'high';
        contrastBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
        contrastBtn.textContent = active ? 'Contraste AAA ✓' : 'Alto contraste';
      }

      document.querySelectorAll('.a11y-scale-btn').forEach(function (btn) {
        const val = btn.getAttribute('data-scale');
        btn.setAttribute('aria-pressed', val === prefs.scale ? 'true' : 'false');
      });

      try {
        localStorage.setItem(A11Y_KEY, JSON.stringify(prefs));
      } catch (err) {
        /* Silencioso */
      }
      if (notifyMsg) announce(notifyMsg);
    }

    const contrastBtn = document.getElementById('btn-toggle-contrast');
    if (contrastBtn) {
      contrastBtn.addEventListener('click', function () {
        prefs.contrast = prefs.contrast === 'high' ? 'normal' : 'high';
        applyPrefs(
          prefs.contrast === 'high'
            ? 'Modo de alto contraste activado.'
            : 'Modo de contraste estándar restaurado.'
        );
      });
    }

    document.querySelectorAll('.a11y-scale-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const val = btn.getAttribute('data-scale');
        if (!val) return;
        prefs.scale = val;
        const labels = { sm: 'reducido', md: 'normal', lg: 'ampliado' };
        applyPrefs('Tamaño de texto ajustado a ' + (labels[val] || val) + '.');
      });
    });

    applyPrefs('');
  }

  /* ------------------------------------------------------------------------
     2. Botones de copiado rápido con anuncio accesible
     ------------------------------------------------------------------------ */
  function initCopyButtons() {
    document.querySelectorAll('.copy-btn').forEach(function (btn) {
      if (btn.getAttribute('data-copy-bound') === 'true') return;
      btn.setAttribute('data-copy-bound', 'true');

      btn.addEventListener('click', function () {
        let text = btn.getAttribute('data-copy-text') || '';
        const targetId = btn.getAttribute('data-copy-target');
        if (!text && targetId) {
          const el = document.getElementById(targetId);
          if (el) text = el.innerText.trim();
        }
        if (!text) return;

        const original = btn.getAttribute('data-original-label') || btn.textContent;
        btn.setAttribute('data-original-label', original);

        const markCopied = function () {
          btn.textContent = '¡Copiado!';
          btn.classList.add('copied');
          announce('Texto copiado al portapapeles.');
          setTimeout(function () {
            btn.textContent = original;
            btn.classList.remove('copied');
          }, 1800);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(markCopied).catch(function () {
            fallbackCopy(text);
            markCopied();
          });
        } else {
          fallbackCopy(text);
          markCopied();
        }
      });
    });
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
    } catch (err) {
      /* Silencioso */
    }
    document.body.removeChild(ta);
  }

  /* ------------------------------------------------------------------------
     3. Formulario de agendamiento validado y accesible (Issues #4 y #7)
     ------------------------------------------------------------------------ */
  function initBookingForm() {
    const form = document.getElementById('booking-form');
    if (!form) return;

    const serviceSelect = document.getElementById('servicio-select');
    const dateInput = document.getElementById('fecha-input');
    const slotButtons = document.querySelectorAll('.slot-btn[data-slot]');
    const hiddenSlot = document.getElementById('hora-input');
    const clienteInput = document.getElementById('cliente-input');
    const correoInput = document.getElementById('correo-input');
    const equipoInput = document.getElementById('equipo-input');
    const errorBox = document.getElementById('booking-error');
    const confirmCard = document.getElementById('booking-confirmation');
    const formSection = document.getElementById('booking-form-section');

    const errFecha = document.getElementById('err-fecha');
    const errHora = document.getElementById('err-hora');
    const errCliente = document.getElementById('err-cliente');
    const errCorreo = document.getElementById('err-correo');
    const errEquipo = document.getElementById('err-equipo');

    const sumServicio = document.getElementById('sum-servicio');
    const sumPrecio = document.getElementById('sum-precio');
    const sumDuracion = document.getElementById('sum-duracion');
    const sumFecha = document.getElementById('sum-fecha');
    const sumHora = document.getElementById('sum-hora');
    const sumEstado = document.getElementById('sum-estado');

    const defaultDate = getNextBusinessDayISO(1);
    dateInput.min = getTodayISO();
    if (!dateInput.value || isPastDateISO(dateInput.value) || isSundayISO(dateInput.value)) {
      dateInput.value = defaultDate;
    }

    const params = new URLSearchParams(window.location.search);
    const paramServ = params.get('servicio');
    if (paramServ && CATALOGO_SERVICIOS[paramServ]) {
      serviceSelect.value = paramServ;
    }

    function setFieldError(inputEl, errEl, message) {
      if (errEl) {
        errEl.textContent = message || '';
        errEl.classList.toggle('d-none', !message);
      }
      if (inputEl) {
        if (message) {
          inputEl.setAttribute('aria-invalid', 'true');
        } else {
          inputEl.removeAttribute('aria-invalid');
        }
      }
    }

    function clearAllErrors() {
      setFieldError(dateInput, errFecha, '');
      setFieldError(null, errHora, '');
      setFieldError(clienteInput, errCliente, '');
      setFieldError(correoInput, errCorreo, '');
      setFieldError(equipoInput, errEquipo, '');
      if (errorBox) errorBox.classList.add('d-none');
    }

    function actualizarPasos() {
      const p1 = document.getElementById('step-1');
      const p2 = document.getElementById('step-2');
      const p3 = document.getElementById('step-3');
      if (!p1 || !p2 || !p3) return;
      [p1, p2, p3].forEach(function (el) { el.removeAttribute('aria-current'); });
      p1.className = 'done';
      if (hiddenSlot.value && dateInput.value && !isSundayISO(dateInput.value)) {
        p2.className = 'done';
        p3.className = 'active';
        p3.setAttribute('aria-current', 'step');
      } else {
        p2.className = 'active';
        p2.setAttribute('aria-current', 'step');
        p3.className = '';
      }
    }

    function actualizarResumen() {
      const srv = CATALOGO_SERVICIOS[serviceSelect.value] || CATALOGO_SERVICIOS.diagnostico;
      if (sumServicio) sumServicio.textContent = srv.nombre;
      if (sumPrecio) sumPrecio.textContent = srv.precioTexto;
      if (sumDuracion) sumDuracion.textContent = srv.duracion;
      if (sumFecha) sumFecha.textContent = dateInput.value || 'Sin seleccionar';
      if (sumHora) sumHora.textContent = hiddenSlot.value || 'Sin seleccionar';
      if (sumEstado) {
        sumEstado.textContent = hiddenSlot.value ? 'Horario seleccionado ✓' : 'Pendiente de horario';
      }
      actualizarPasos();
    }

    dateInput.addEventListener('change', function () {
      if (isSundayISO(dateInput.value)) {
        setFieldError(dateInput, errFecha, 'El taller no atiende presencialmente los domingos. Selecciona un día de lunes a sábado.');
      } else if (isPastDateISO(dateInput.value)) {
        setFieldError(dateInput, errFecha, 'La fecha debe ser igual o posterior a hoy (' + getTodayISO() + ').');
      } else {
        setFieldError(dateInput, errFecha, '');
      }
      actualizarResumen();
    });

    serviceSelect.addEventListener('change', actualizarResumen);

    [clienteInput, correoInput, equipoInput].forEach(function (inp) {
      inp.addEventListener('input', function () {
        if (inp === clienteInput && inp.value.trim().length >= 3) setFieldError(inp, errCliente, '');
        if (inp === correoInput && isValidEmail(inp.value.trim())) setFieldError(inp, errCorreo, '');
        if (inp === equipoInput && inp.value.trim().length >= 6) setFieldError(inp, errEquipo, '');
      });
    });

    slotButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        slotButtons.forEach(function (other) {
          other.classList.remove('selected');
          other.setAttribute('aria-pressed', 'false');
          const small = other.querySelector('small');
          if (small && !other.disabled) small.textContent = 'Disponible';
        });
        btn.classList.add('selected');
        btn.setAttribute('aria-pressed', 'true');
        const small = btn.querySelector('small');
        if (small) small.textContent = 'Seleccionado ✓';
        hiddenSlot.value = btn.getAttribute('data-slot');
        setFieldError(null, errHora, '');
        if (errorBox) errorBox.classList.add('d-none');
        actualizarResumen();
        announce('Horario ' + hiddenSlot.value + ' seleccionado.');
      });
    });

    form.addEventListener('submit', function (evt) {
      evt.preventDefault();
      clearAllErrors();

      const errores = [];
      let firstFocus = null;

      if (!dateInput.value || isPastDateISO(dateInput.value)) {
        const msg = 'Selecciona una fecha válida igual o posterior a hoy (' + getTodayISO() + ').';
        setFieldError(dateInput, errFecha, msg);
        errores.push(msg);
        firstFocus = firstFocus || dateInput;
      } else if (isSundayISO(dateInput.value)) {
        const msg = 'Los domingos no hay atención presencial. Elige una fecha de lunes a sábado.';
        setFieldError(dateInput, errFecha, msg);
        errores.push(msg);
        firstFocus = firstFocus || dateInput;
      }

      if (!hiddenSlot.value) {
        const msg = 'Selecciona un bloque horario disponible antes de confirmar.';
        setFieldError(null, errHora, msg);
        errores.push(msg);
        firstFocus = firstFocus || slotButtons[0];
      }

      if (clienteInput.value.trim().length < 3) {
        const msg = 'Ingresa tu nombre completo (mínimo 3 caracteres).';
        setFieldError(clienteInput, errCliente, msg);
        errores.push(msg);
        firstFocus = firstFocus || clienteInput;
      }

      if (!isValidEmail(correoInput.value.trim())) {
        const msg = 'Ingresa un correo electrónico con formato válido (por ejemplo: nombre@correo.co).';
        setFieldError(correoInput, errCorreo, msg);
        errores.push(msg);
        firstFocus = firstFocus || correoInput;
      }

      if (equipoInput.value.trim().length < 6) {
        const msg = 'Describe brevemente la marca, modelo y síntoma principal de tu portátil.';
        setFieldError(equipoInput, errEquipo, msg);
        errores.push(msg);
        firstFocus = firstFocus || equipoInput;
      }

      if (errores.length > 0) {
        if (errorBox) {
          errorBox.innerHTML = '<strong>Revisa los siguientes campos antes de continuar:</strong><ul class="mb-0 mt-1">' +
            errores.map(function (e) { return '<li>' + escapeHtml(e) + '</li>'; }).join('') + '</ul>';
          errorBox.classList.remove('d-none');
        }
        if (firstFocus && firstFocus.focus) {
          firstFocus.focus();
        }
        return;
      }

      const srv = CATALOGO_SERVICIOS[serviceSelect.value] || CATALOGO_SERVICIOS.diagnostico;
      const num = String(Math.floor(1000 + Math.random() * 8999));
      const codigo = 'RP-2026-' + num;

      const nuevaReserva = {
        codigo: codigo,
        servicioId: srv.id,
        servicioNombre: srv.nombre,
        precioTexto: srv.precioTexto,
        duracion: srv.duracion,
        fecha: dateInput.value,
        hora: hiddenSlot.value,
        zonaHoraria: 'Colombia (UTC-5)',
        cliente: clienteInput.value.trim(),
        correo: correoInput.value.trim(),
        equipo: equipoInput.value.trim(),
        estado: 'Confirmada'
      };

      const lista = cargarReservas();
      lista.unshift(nuevaReserva);
      guardarReservas(lista);

      document.getElementById('conf-codigo').textContent = nuevaReserva.codigo;
      document.getElementById('conf-servicio').textContent = nuevaReserva.servicioNombre;
      document.getElementById('conf-fecha').textContent = nuevaReserva.fecha + ' · ' + nuevaReserva.hora + ' (UTC-5)';
      document.getElementById('conf-precio').textContent = nuevaReserva.precioTexto;
      document.getElementById('conf-cliente').textContent = nuevaReserva.cliente + ' (' + nuevaReserva.correo + ')';
      document.getElementById('conf-equipo').textContent = nuevaReserva.equipo;

      const copyConfBtn = document.getElementById('btn-copiar-confirmacion');
      if (copyConfBtn) {
        copyConfBtn.setAttribute(
          'data-copy-text',
          'Reserva Repair Path ' + nuevaReserva.codigo + ' | ' + nuevaReserva.servicioNombre + ' | ' + nuevaReserva.fecha + ' ' + nuevaReserva.hora + ' (UTC-5) | ' + nuevaReserva.precioTexto
        );
      }

      formSection.classList.add('d-none');
      confirmCard.classList.remove('d-none');
      confirmCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      announce('Cita confirmada con código ' + nuevaReserva.codigo + '.');
    });

    const nuevaCitaBtn = document.getElementById('btn-nueva-reserva');
    if (nuevaCitaBtn) {
      nuevaCitaBtn.addEventListener('click', function () {
        confirmCard.classList.add('d-none');
        formSection.classList.remove('d-none');
        form.reset();
        dateInput.value = getNextBusinessDayISO(1);
        hiddenSlot.value = '';
        clearAllErrors();
        slotButtons.forEach(function (b) {
          b.classList.remove('selected');
          b.setAttribute('aria-pressed', 'false');
          const small = b.querySelector('small');
          if (small && !b.disabled) small.textContent = 'Disponible';
        });
        actualizarResumen();
      });
    }

    actualizarResumen();
  }

  /* ------------------------------------------------------------------------
     4. Gestor de citas: reprogramación fecha+hora y cancelación segura (#2/#3)
     ------------------------------------------------------------------------ */
  function initBookingManager() {
    const container = document.getElementById('reservas-lista');
    if (!container) return;

    const searchInput = document.getElementById('buscar-codigo');
    const statusBanner = document.getElementById('manager-status');
    let activeRescheduleCode = null;
    let activeCancelCode = null;
    let lastCancelledCode = null;

    function showStatus(htmlContent) {
      if (!statusBanner) return;
      statusBanner.innerHTML = htmlContent;
      statusBanner.classList.remove('d-none');

      const undoBtn = statusBanner.querySelector('#btn-deshacer-cancelacion');
      if (undoBtn) {
        undoBtn.addEventListener('click', function () {
          const code = undoBtn.getAttribute('data-codigo');
          const all = cargarReservas();
          const item = all.find(function (x) { return x.codigo === code; });
          if (item) {
            item.estado = 'Confirmada';
            guardarReservas(all);
            lastCancelledCode = null;
            showStatus('<strong>Cancelación revertida:</strong> la cita <span class="font-mono">' + escapeHtml(code) + '</span> vuelve a estar confirmada.');
            renderLista(searchInput ? searchInput.value : '');
          }
        });
      }
    }

    function renderLista(filtro) {
      const lista = cargarReservas();
      const query = (filtro || '').trim().toLowerCase();
      const filtradas = query
        ? lista.filter(function (r) {
            return (
              r.codigo.toLowerCase().includes(query) ||
              r.servicioNombre.toLowerCase().includes(query) ||
              r.cliente.toLowerCase().includes(query)
            );
          })
        : lista;

      if (filtradas.length === 0) {
        container.innerHTML =
          '<div class="callout-sand"><strong>Sin coincidencias.</strong> No encontramos una cita con ese código o nombre. Verifica tu referencia o agenda una nueva visita.</div>';
        return;
      }

      container.innerHTML = filtradas
        .map(function (r) {
          const esCancelada = r.estado === 'Cancelada';
          const badgeCls = esCancelada ? 'rp-badge rp-badge-danger' : 'rp-badge';
          const openReschedule = !esCancelada && activeRescheduleCode === r.codigo;
          const openCancel = !esCancelada && activeCancelCode === r.codigo;

          const acciones = esCancelada
            ? '<a href="reservar.html?servicio=' + encodeURIComponent(r.servicioId) + '" class="btn-rp-primary">Volver a agendar</a>' +
              '<button type="button" class="btn-rp-secondary btn-reactivar" data-codigo="' + escapeHtml(r.codigo) + '">Reactivar cita</button>'
            : '<button type="button" class="btn-rp-secondary btn-reprogramar" data-codigo="' + escapeHtml(r.codigo) + '" aria-expanded="' + (openReschedule ? 'true' : 'false') + '">Reprogramar fecha u hora</button>' +
              '<button type="button" class="btn-rp-danger btn-cancelar" data-codigo="' + escapeHtml(r.codigo) + '" aria-expanded="' + (openCancel ? 'true' : 'false') + '">Cancelar cita</button>';

          const slotOptions = HORARIOS_DISPONIBLES.map(function (slot) {
            const sel = slot === r.hora ? ' selected' : '';
            return '<option value="' + escapeHtml(slot) + '"' + sel + '>' + escapeHtml(slot) + ' (UTC-5)</option>';
          }).join('');

          const reschedulePanel = openReschedule
            ? '<div class="reschedule-panel" role="region" aria-label="Reprogramar cita ' + escapeHtml(r.codigo) + '">' +
                '<p class="fw-bold mb-2">Elige la nueva fecha y franja horaria (lunes a sábado, UTC-5):</p>' +
                '<div class="row g-2 align-items-end">' +
                  '<div class="col-md-5">' +
                    '<label class="form-label small fw-bold" for="reprog-fecha-' + escapeHtml(r.codigo) + '">Nueva fecha</label>' +
                    '<input type="date" id="reprog-fecha-' + escapeHtml(r.codigo) + '" class="form-control border-secondary" value="' + escapeHtml(r.fecha) + '" min="' + getTodayISO() + '">' +
                  '</div>' +
                  '<div class="col-md-4">' +
                    '<label class="form-label small fw-bold" for="reprog-hora-' + escapeHtml(r.codigo) + '">Nuevo horario</label>' +
                    '<select id="reprog-hora-' + escapeHtml(r.codigo) + '" class="form-select border-secondary">' + slotOptions + '</select>' +
                  '</div>' +
                  '<div class="col-md-3 d-flex gap-2">' +
                    '<button type="button" class="btn-rp-teal w-100 btn-guardar-reprog" data-codigo="' + escapeHtml(r.codigo) + '">Guardar</button>' +
                  '</div>' +
                '</div>' +
                '<div id="reprog-err-' + escapeHtml(r.codigo) + '" class="field-error d-none" role="alert"></div>' +
                '<button type="button" class="btn-rp-secondary mt-2 btn-cerrar-panel">Cerrar sin cambios</button>' +
              '</div>'
            : '';

          const cancelPanel = openCancel
            ? '<div class="cancel-confirm-panel" role="alertdialog" aria-label="Confirmar cancelación de cita ' + escapeHtml(r.codigo) + '">' +
                '<p class="fw-bold mb-2">¿Confirmas cancelar la cita <span class="font-mono">' + escapeHtml(r.codigo) + '</span>?</p>' +
                '<p class="small mb-3">Tu bloque horario quedará libre de inmediato. Si cambias de opinión, podrás deshacer esta acción enseguida.</p>' +
                '<div class="d-flex flex-wrap gap-2">' +
                  '<button type="button" class="btn-rp-danger-solid btn-confirmar-cancelar" data-codigo="' + escapeHtml(r.codigo) + '">Sí, cancelar cita</button>' +
                  '<button type="button" class="btn-rp-secondary btn-cerrar-panel">Mantener cita</button>' +
                '</div>' +
              '</div>'
            : '';

          return (
            '<article class="rp-card mb-3 ' + (esCancelada ? '' : 'rp-card-accent') + '">' +
              '<div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">' +
                '<div>' +
                  '<span class="' + badgeCls + '">' + escapeHtml(r.estado) + '</span>' +
                  '<h3 class="mt-2 mb-1">' + escapeHtml(r.servicioNombre) + '</h3>' +
                  '<p class="mb-0 font-mono small text-secondary">Referencia: <strong>' + escapeHtml(r.codigo) + '</strong></p>' +
                '</div>' +
                '<button type="button" class="copy-btn" data-copy-text="' + escapeHtml(r.codigo + ' - ' + r.servicioNombre + ' - ' + r.fecha + ' ' + r.hora) + '">Copiar referencia</button>' +
              '</div>' +
              '<div class="row g-3 mb-3">' +
                '<div class="col-md-4"><div class="small text-secondary">Fecha y horario</div><strong>' + escapeHtml(r.fecha) + ' · ' + escapeHtml(r.hora) + '</strong><div class="small text-secondary">' + escapeHtml(r.zonaHoraria) + '</div></div>' +
                '<div class="col-md-4"><div class="small text-secondary">Tarifa estimada</div><strong class="font-mono">' + escapeHtml(r.precioTexto) + '</strong><div class="small text-secondary">Duración: ' + escapeHtml(r.duracion) + '</div></div>' +
                '<div class="col-md-4"><div class="small text-secondary">Cliente y equipo</div><strong>' + escapeHtml(r.cliente) + '</strong><div class="small text-secondary">' + escapeHtml(r.equipo) + '</div></div>' +
              '</div>' +
              '<div class="d-flex flex-wrap gap-2">' + acciones + '</div>' +
              reschedulePanel +
              cancelPanel +
            '</article>'
          );
        })
        .join('');

      initCopyButtons();

      container.querySelectorAll('.btn-reprogramar').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const codigo = btn.getAttribute('data-codigo');
          activeCancelCode = null;
          activeRescheduleCode = activeRescheduleCode === codigo ? null : codigo;
          renderLista(searchInput ? searchInput.value : '');
          if (activeRescheduleCode) {
            const dateField = document.getElementById('reprog-fecha-' + codigo);
            if (dateField) dateField.focus();
          }
        });
      });

      container.querySelectorAll('.btn-guardar-reprog').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const codigo = btn.getAttribute('data-codigo');
          const fechaEl = document.getElementById('reprog-fecha-' + codigo);
          const horaEl = document.getElementById('reprog-hora-' + codigo);
          const errEl = document.getElementById('reprog-err-' + codigo);

          const nuevaFecha = fechaEl ? fechaEl.value : '';
          const nuevaHora = horaEl ? horaEl.value : '';

          if (!nuevaFecha || isPastDateISO(nuevaFecha)) {
            if (errEl) {
              errEl.textContent = 'Selecciona una fecha igual o posterior a hoy (' + getTodayISO() + ').';
              errEl.classList.remove('d-none');
            }
            if (fechaEl) fechaEl.focus();
            return;
          }
          if (isSundayISO(nuevaFecha)) {
            if (errEl) {
              errEl.textContent = 'Los domingos no hay atención presencial. Elige una fecha entre lunes y sábado.';
              errEl.classList.remove('d-none');
            }
            if (fechaEl) fechaEl.focus();
            return;
          }

          const all = cargarReservas();
          const item = all.find(function (x) { return x.codigo === codigo; });
          if (item) {
            item.fecha = nuevaFecha;
            item.hora = nuevaHora;
            guardarReservas(all);
            activeRescheduleCode = null;
            showStatus('<strong>Cita reprogramada:</strong> la referencia <span class="font-mono">' + escapeHtml(codigo) + '</span> quedó actualizada para el <strong>' + escapeHtml(nuevaFecha) + ' · ' + escapeHtml(nuevaHora) + ' (UTC-5)</strong>.');
            renderLista(searchInput ? searchInput.value : '');
          }
        });
      });

      container.querySelectorAll('.btn-cancelar').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const codigo = btn.getAttribute('data-codigo');
          activeRescheduleCode = null;
          activeCancelCode = activeCancelCode === codigo ? null : codigo;
          renderLista(searchInput ? searchInput.value : '');
        });
      });

      container.querySelectorAll('.btn-confirmar-cancelar').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const codigo = btn.getAttribute('data-codigo');
          const all = cargarReservas();
          const item = all.find(function (x) { return x.codigo === codigo; });
          if (item) {
            item.estado = 'Cancelada';
            guardarReservas(all);
            activeCancelCode = null;
            lastCancelledCode = codigo;
            showStatus(
              '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">' +
                '<span>La cita <strong class="font-mono">' + escapeHtml(codigo) + '</strong> ha sido cancelada y el horario quedó libre.</span>' +
                '<button type="button" id="btn-deshacer-cancelacion" class="btn-rp-secondary" data-codigo="' + escapeHtml(codigo) + '">Deshacer cancelación</button>' +
              '</div>'
            );
            renderLista(searchInput ? searchInput.value : '');
          }
        });
      });

      container.querySelectorAll('.btn-reactivar').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const codigo = btn.getAttribute('data-codigo');
          const all = cargarReservas();
          const item = all.find(function (x) { return x.codigo === codigo; });
          if (item) {
            item.estado = 'Confirmada';
            guardarReservas(all);
            showStatus('<strong>Cita reactivada:</strong> tu referencia <span class="font-mono">' + escapeHtml(codigo) + '</span> se encuentra nuevamente confirmada.');
            renderLista(searchInput ? searchInput.value : '');
          }
        });
      });

      container.querySelectorAll('.btn-cerrar-panel').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeRescheduleCode = null;
          activeCancelCode = null;
          renderLista(searchInput ? searchInput.value : '');
        });
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        renderLista(searchInput.value);
      });
    }

    renderLista('');
  }

  /* ------------------------------------------------------------------------
     5. Asistente interactivo por síntoma en servicios.html (Issue #6)
     ------------------------------------------------------------------------ */
  function initSymptomHelper() {
    const helper = document.getElementById('asistente-sintomas');
    if (!helper) return;

    const buttons = helper.querySelectorAll('.symptom-btn[data-servicio]');
    const resultBox = document.getElementById('sintoma-resultado');
    const titleEl = document.getElementById('sintoma-titulo');
    const descEl = document.getElementById('sintoma-desc');
    const metaEl = document.getElementById('sintoma-meta');
    const ctaEl = document.getElementById('sintoma-cta');
    const detailEl = document.getElementById('sintoma-detalle');

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const srvId = btn.getAttribute('data-servicio');
        const srv = CATALOGO_SERVICIOS[srvId];
        if (!srv) return;

        buttons.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');

        document.querySelectorAll('.rp-card-recommended').forEach(function (c) {
          c.classList.remove('rp-card-recommended');
        });
        const cardWrap = document.getElementById(srv.cardId);
        if (cardWrap) {
          const card = cardWrap.querySelector('.rp-card');
          if (card) card.classList.add('rp-card-recommended');
        }

        if (titleEl) titleEl.textContent = srv.nombre;
        if (descEl) descEl.textContent = srv.explicacion;
        if (metaEl) metaEl.textContent = srv.precioTexto + ' · Duración estimada: ' + srv.duracion;
        if (ctaEl) ctaEl.setAttribute('href', 'reservar.html?servicio=' + encodeURIComponent(srv.id));
        if (detailEl) detailEl.setAttribute('href', '#' + srv.cardId);
        if (resultBox) resultBox.classList.remove('d-none');

        announce('Servicio recomendado: ' + srv.nombre + ', ' + srv.precioTexto + '.');
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Buscador instantáneo accesible en glosario-ayuda.html (Issue #6)
     ------------------------------------------------------------------------ */
  function initGlossaryFilter() {
    const input = document.getElementById('buscar-termino');
    const status = document.getElementById('glosario-contador');
    const clearBtn = document.getElementById('limpiar-glosario');
    const emptyBox = document.getElementById('glosario-vacio');
    if (!input) return;

    const cards = Array.from(document.querySelectorAll('#glosario-hardware [id^="term-"]'));

    function aplicarFiltro() {
      const q = input.value.trim().toLowerCase();
      let visibles = 0;

      cards.forEach(function (card) {
        const text = card.innerText.toLowerCase();
        const match = !q || text.includes(q);
        card.classList.toggle('d-none', !match);
        if (match) visibles += 1;
      });

      if (status) {
        status.textContent = q
          ? 'Mostrando ' + visibles + ' de ' + cards.length + ' términos para «' + input.value.trim() + '».'
          : 'Mostrando ' + cards.length + ' términos técnicos disponibles.';
      }
      if (emptyBox) {
        emptyBox.classList.toggle('d-none', visibles > 0);
      }
      if (clearBtn) {
        clearBtn.classList.toggle('d-none', !q);
      }
    }

    input.addEventListener('input', aplicarFiltro);
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        input.value = '';
        aplicarFiltro();
        input.focus();
      });
    }
    aplicarFiltro();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  document.addEventListener('DOMContentLoaded', function () {
    initA11yControls();
    initCopyButtons();
    initBookingForm();
    initBookingManager();
    initSymptomHelper();
    initGlossaryFilter();
  });
})();
