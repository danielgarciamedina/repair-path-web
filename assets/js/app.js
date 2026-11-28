/* ==========================================================================
   Repair Path - Lógica interactiva (Actividad 4)
   Gestión de reservas en localStorage, botones de copiado y capítulos de vídeo.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'repair_path_reservas_v4';

  const CATALOGO_SERVICIOS = {
    diagnostico: {
      id: 'diagnostico',
      nombre: 'Diagnóstico integral de portátil',
      precio: 40000,
      precioTexto: 'COP 40.000',
      duracion: '30 minutos',
      garantia: 'Informe técnico por escrito (válido 15 días)'
    },
    mantenimiento: {
      id: 'mantenimiento',
      nombre: 'Mantenimiento preventivo y cambio de pasta térmica',
      precio: 95000,
      precioTexto: 'COP 95.000',
      duracion: '90 minutos',
      garantia: '60 días en mano de obra'
    },
    pantalla: {
      id: 'pantalla',
      nombre: 'Reemplazo de pantalla LED / IPS',
      precio: 280000,
      precioTexto: 'COP 280.000',
      duracion: '120 minutos',
      garantia: '90 días sobre el repuesto e instalación'
    },
    actualizacion: {
      id: 'actualizacion',
      nombre: 'Actualización de disco SSD NVMe y memoria RAM',
      precio: 120000,
      precioTexto: 'COP 120.000',
      duracion: '60 minutos',
      garantia: '90 días en instalación y migración'
    },
    datos: {
      id: 'datos',
      nombre: 'Respaldo y recuperación lógica de archivos',
      precio: 150000,
      precioTexto: 'COP 150.000',
      duracion: '180 minutos',
      garantia: 'Confidencialidad verificada y entrega en medio externo'
    }
  };

  const RESERVA_INICIAL = {
    codigo: 'RP-2026-0104',
    servicioId: 'diagnostico',
    servicioNombre: 'Diagnóstico integral de portátil',
    precioTexto: 'COP 40.000',
    duracion: '30 minutos',
    fecha: '2026-12-04',
    hora: '09:00 - 09:30',
    zonaHoraria: 'Colombia (UTC-5)',
    cliente: 'Daniel García Medina (Ejemplo académico)',
    correo: 'contacto.ejemplo@repairpath.co',
    equipo: 'Portátil Lenovo ThinkPad E14 · No enciende con batería',
    estado: 'Confirmada',
    creadaEn: '2026-11-28 15:30 UTC-5'
  };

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
      /* En entornos restringidos usar estado en memoria */
    }
    return [Object.assign({}, RESERVA_INICIAL)];
  }

  function guardarReservas(lista) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    } catch (err) {
      /* Ignorar si el almacenamiento local está deshabilitado */
    }
  }

  function reproducirTonoConfirmacion() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch (err) {
      /* Audio opcional */
    }
  }

  /* ------------------------------------------------------------------------
     1. Botones de copiado rápido (facilidad para copiar cuando sea necesario)
     ------------------------------------------------------------------------ */
  function initCopyButtons() {
    const liveRegion = document.getElementById('copy-live-region');
    document.querySelectorAll('.copy-btn').forEach(function (btn) {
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
          if (liveRegion) {
            liveRegion.textContent = 'Texto copiado al portapapeles.';
          }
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
     2. Controles de capítulos para el vídeo demostrativo
     ------------------------------------------------------------------------ */
  function initVideoChapters() {
    document.querySelectorAll('[data-video-jump]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const videoId = btn.getAttribute('data-video-target') || 'demo-video';
        const seconds = Number(btn.getAttribute('data-video-jump') || 0);
        const video = document.getElementById(videoId);
        if (!video) return;
        video.currentTime = seconds;
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {});
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Flujo interactivo de reserva (reservar.html)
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
    const ejemploBtn = document.getElementById('btn-cargar-ejemplo');
    const errorBox = document.getElementById('booking-error');
    const confirmCard = document.getElementById('booking-confirmation');
    const formSection = document.getElementById('booking-form-section');

    /* Resumen en vivo */
    const sumServicio = document.getElementById('sum-servicio');
    const sumPrecio = document.getElementById('sum-precio');
    const sumDuracion = document.getElementById('sum-duracion');
    const sumFecha = document.getElementById('sum-fecha');
    const sumHora = document.getElementById('sum-hora');
    const sumEstado = document.getElementById('sum-estado');

    /* Leer parámetro ?servicio= de la URL */
    const params = new URLSearchParams(window.location.search);
    const paramServ = params.get('servicio');
    if (paramServ && CATALOGO_SERVICIOS[paramServ]) {
      serviceSelect.value = paramServ;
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

    function actualizarPasos() {
      const p1 = document.getElementById('step-1');
      const p2 = document.getElementById('step-2');
      const p3 = document.getElementById('step-3');
      if (!p1 || !p2 || !p3) return;
      p1.className = 'done';
      if (hiddenSlot.value) {
        p2.className = 'done';
        p3.className = 'active';
      } else {
        p2.className = 'active';
        p3.className = '';
      }
    }

    serviceSelect.addEventListener('change', actualizarResumen);
    dateInput.addEventListener('change', actualizarResumen);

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
        if (errorBox) errorBox.classList.add('d-none');
        actualizarResumen();
      });
    });

    if (ejemploBtn) {
      ejemploBtn.addEventListener('click', function () {
        serviceSelect.value = 'diagnostico';
        dateInput.value = '2026-12-05';
        const firstAvailable = document.querySelector('.slot-btn[data-slot]:not(:disabled)');
        if (firstAvailable) firstAvailable.click();
        clienteInput.value = 'Laura Restrepo Montoya';
        correoInput.value = 'laura.ejemplo@repairpath.co';
        equipoInput.value = 'Portátil Asus ZenBook 14 · Sobrecalentamiento al abrir varias aplicaciones';
        actualizarResumen();
      });
    }

    form.addEventListener('submit', function (evt) {
      evt.preventDefault();
      if (!hiddenSlot.value) {
        errorBox.textContent = 'Por favor, selecciona un horario disponible antes de confirmar la cita.';
        errorBox.classList.remove('d-none');
        errorBox.focus();
        return;
      }
      if (!clienteInput.value.trim() || !correoInput.value.trim() || !equipoInput.value.trim()) {
        errorBox.textContent = 'Completa el nombre, el correo de contacto y la descripción breve del equipo.';
        errorBox.classList.remove('d-none');
        errorBox.focus();
        return;
      }

      errorBox.classList.add('d-none');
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
        estado: 'Confirmada',
        creadaEn: new Date().toLocaleString('es-CO')
      };

      const lista = cargarReservas();
      lista.unshift(nuevaReserva);
      guardarReservas(lista);

      /* Mostrar confirmación */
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
      reproducirTonoConfirmacion();
    });

    const nuevaCitaBtn = document.getElementById('btn-nueva-reserva');
    if (nuevaCitaBtn) {
      nuevaCitaBtn.addEventListener('click', function () {
        confirmCard.classList.add('d-none');
        formSection.classList.remove('d-none');
        form.reset();
        hiddenSlot.value = '';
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
     4. Gestión y cancelación de reservas (mi-reserva.html)
     ------------------------------------------------------------------------ */
  function initBookingManager() {
    const container = document.getElementById('reservas-lista');
    if (!container) return;

    const searchInput = document.getElementById('buscar-codigo');
    const resetBtn = document.getElementById('btn-restaurar-ejemplo');
    const statusBanner = document.getElementById('manager-status');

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
          '<div class="callout-sand"><strong>Sin coincidencias.</strong> No encontramos una reserva con ese código o nombre. Puedes consultar el código <span class="font-mono">RP-2026-0104</span> o agendar una cita nueva.</div>';
        return;
      }

      container.innerHTML = filtradas
        .map(function (r) {
          const esCancelada = r.estado === 'Cancelada';
          const badgeCls = esCancelada ? 'rp-badge rp-badge-danger' : 'rp-badge';
          const acciones = esCancelada
            ? '<a href="reservar.html?servicio=' + encodeURIComponent(r.servicioId) + '" class="btn-rp-primary btn-sm">Volver a agendar</a>'
            : '<button type="button" class="btn-rp-secondary btn-reprogramar" data-codigo="' + r.codigo + '">Cambiar horario (+2 h)</button>' +
              '<button type="button" class="btn-rp-danger btn-cancelar" data-codigo="' + r.codigo + '">Cancelar reserva</button>';

          return (
            '<article class="rp-card mb-3 ' + (esCancelada ? '' : 'rp-card-accent') + '">' +
              '<div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">' +
                '<div>' +
                  '<span class="' + badgeCls + '">' + escapeHtml(r.estado) + '</span>' +
                  '<h3 class="mt-2 mb-1">' + escapeHtml(r.servicioNombre) + '</h3>' +
                  '<p class="mb-0 font-mono small text-secondary">Código: <strong>' + escapeHtml(r.codigo) + '</strong></p>' +
                '</div>' +
                '<button type="button" class="copy-btn" data-copy-text="' + escapeHtml(r.codigo + ' - ' + r.servicioNombre + ' - ' + r.fecha + ' ' + r.hora) + '">Copiar referencia</button>' +
              '</div>' +
              '<div class="row g-3 mb-3">' +
                '<div class="col-md-4"><div class="small text-secondary">Fecha y horario</div><strong>' + escapeHtml(r.fecha) + ' · ' + escapeHtml(r.hora) + '</strong><div class="small text-secondary">' + escapeHtml(r.zonaHoraria) + '</div></div>' +
                '<div class="col-md-4"><div class="small text-secondary">Tarifa estimada</div><strong class="font-mono">' + escapeHtml(r.precioTexto) + '</strong><div class="small text-secondary">Duración: ' + escapeHtml(r.duracion) + '</div></div>' +
                '<div class="col-md-4"><div class="small text-secondary">Cliente y equipo</div><strong>' + escapeHtml(r.cliente) + '</strong><div class="small text-secondary">' + escapeHtml(r.equipo) + '</div></div>' +
              '</div>' +
              '<div class="d-flex flex-wrap gap-2">' + acciones + '</div>' +
            '</article>'
          );
        })
        .join('');

      initCopyButtons();

      container.querySelectorAll('.btn-reprogramar').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const codigo = btn.getAttribute('data-codigo');
          const all = cargarReservas();
          const horarios = ['09:00 - 09:30', '11:00 - 11:30', '14:00 - 14:30', '16:00 - 16:30'];
          const item = all.find(function (x) { return x.codigo === codigo; });
          if (item) {
            const idx = horarios.indexOf(item.hora);
            item.hora = horarios[(idx + 1) % horarios.length];
            guardarReservas(all);
            if (statusBanner) {
              statusBanner.textContent = 'Horario de la reserva ' + codigo + ' actualizado a ' + item.hora + ' (UTC-5).';
              statusBanner.classList.remove('d-none');
            }
            renderLista(searchInput ? searchInput.value : '');
          }
        });
      });

      container.querySelectorAll('.btn-cancelar').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const codigo = btn.getAttribute('data-codigo');
          const all = cargarReservas();
          const item = all.find(function (x) { return x.codigo === codigo; });
          if (item) {
            item.estado = 'Cancelada';
            guardarReservas(all);
            if (statusBanner) {
              statusBanner.textContent = 'La reserva ' + codigo + ' cambió a estado Cancelada y el cupo quedó liberado.';
              statusBanner.classList.remove('d-none');
            }
            renderLista(searchInput ? searchInput.value : '');
          }
        });
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        renderLista(searchInput.value);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        const iniciales = [Object.assign({}, RESERVA_INICIAL)];
        guardarReservas(iniciales);
        if (searchInput) searchInput.value = '';
        if (statusBanner) {
          statusBanner.textContent = 'Se restauró la reserva de demostración RP-2026-0104 en estado Confirmada.';
          statusBanner.classList.remove('d-none');
        }
        renderLista('');
      });
    }

    renderLista('');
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
    initCopyButtons();
    initVideoChapters();
    initBookingForm();
    initBookingManager();
  });
})();
