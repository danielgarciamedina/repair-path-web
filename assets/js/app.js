/* ==========================================================================
   Repair Path - Lógica interactiva
   Gestión de citas en el navegador y botones de copiado rápido.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'repair_path_reservas_v5';

  const CATALOGO_SERVICIOS = {
    diagnostico: {
      id: 'diagnostico',
      nombre: 'Diagnóstico integral de portátil',
      precio: 40000,
      precioTexto: 'COP 40.000',
      duracion: '30 minutos'
    },
    mantenimiento: {
      id: 'mantenimiento',
      nombre: 'Mantenimiento preventivo y cambio de pasta térmica',
      precio: 95000,
      precioTexto: 'COP 95.000',
      duracion: '90 minutos'
    },
    pantalla: {
      id: 'pantalla',
      nombre: 'Reemplazo de pantalla LED / IPS',
      precio: 280000,
      precioTexto: 'COP 280.000',
      duracion: '120 minutos'
    },
    actualizacion: {
      id: 'actualizacion',
      nombre: 'Actualización de disco SSD NVMe y memoria RAM',
      precio: 120000,
      precioTexto: 'COP 120.000',
      duracion: '60 minutos'
    },
    datos: {
      id: 'datos',
      nombre: 'Respaldo y recuperación lógica de archivos',
      precio: 150000,
      precioTexto: 'COP 150.000',
      duracion: '180 minutos'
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
    cliente: 'Camila Restrepo Gómez',
    correo: 'camila.restrepo@correo.co',
    equipo: 'Lenovo ThinkPad E14 · No enciende con batería',
    estado: 'Confirmada'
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

    const sumServicio = document.getElementById('sum-servicio');
    const sumPrecio = document.getElementById('sum-precio');
    const sumDuracion = document.getElementById('sum-duracion');
    const sumFecha = document.getElementById('sum-fecha');
    const sumHora = document.getElementById('sum-hora');
    const sumEstado = document.getElementById('sum-estado');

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

    form.addEventListener('submit', function (evt) {
      evt.preventDefault();
      if (!hiddenSlot.value) {
        errorBox.textContent = 'Selecciona un horario disponible antes de confirmar tu cita.';
        errorBox.classList.remove('d-none');
        errorBox.focus();
        return;
      }
      if (!clienteInput.value.trim() || !correoInput.value.trim() || !equipoInput.value.trim()) {
        errorBox.textContent = 'Completa tu nombre, correo electrónico y la descripción breve del portátil.';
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

  function initBookingManager() {
    const container = document.getElementById('reservas-lista');
    if (!container) return;

    const searchInput = document.getElementById('buscar-codigo');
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
          '<div class="callout-sand"><strong>Sin coincidencias.</strong> No encontramos una cita con ese código o nombre. Verifica tu referencia o agenda una nueva visita.</div>';
        return;
      }

      container.innerHTML = filtradas
        .map(function (r) {
          const esCancelada = r.estado === 'Cancelada';
          const badgeCls = esCancelada ? 'rp-badge rp-badge-danger' : 'rp-badge';
          const acciones = esCancelada
            ? '<a href="reservar.html?servicio=' + encodeURIComponent(r.servicioId) + '" class="btn-rp-primary btn-sm">Volver a agendar</a>'
            : '<button type="button" class="btn-rp-secondary btn-reprogramar" data-codigo="' + r.codigo + '">Cambiar horario</button>' +
              '<button type="button" class="btn-rp-danger btn-cancelar" data-codigo="' + r.codigo + '">Cancelar cita</button>';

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
              statusBanner.textContent = 'Horario de la cita ' + codigo + ' actualizado a ' + item.hora + ' (UTC-5).';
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
              statusBanner.textContent = 'La cita ' + codigo + ' ha sido cancelada y el horario quedó libre.';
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
    initBookingForm();
    initBookingManager();
  });
})();
