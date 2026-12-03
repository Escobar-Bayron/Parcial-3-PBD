'use strict';

const API = '/api';
const content = document.querySelector('#page-content');
const modal = document.querySelector('#form-modal');
const modalFields = document.querySelector('#modal-fields');
const recordForm = document.querySelector('#record-form');
const toastRegion = document.querySelector('#toast-region');

const state = {
  view: 'dashboard',
  clients: [],
  shipments: [],
  drivers: []
};

const collections = {
  clientes: {
    title: 'Clientes',
    singular: 'cliente',
    endpoint: '/clientes',
    stateKey: 'clients',
    fields: [
      { name: 'nombre_completo', label: 'Nombre completo', required: true },
      { name: 'dui', label: 'DUI', required: true, placeholder: '12345678-9', inputMode: 'numeric', pattern: '[0-9]{8}-[0-9]', maxLength: 10 },
      { name: 'telefono', label: 'Teléfono', required: true, type: 'tel', inputMode: 'numeric', phone: true },
      { name: 'correo', label: 'Correo electrónico', type: 'email' },
      { name: 'direccion', label: 'Dirección', type: 'textarea', full: true }
    ],
    columns: [
      { label: 'Cliente', value: item => `<strong>${escapeHtml(item.nombre_completo || 'Sin nombre')}</strong><span class="cell-secondary">${escapeHtml(item.correo || 'Sin correo')}</span>` },
      { label: 'DUI', value: item => escapeHtml(item.dui || '—') },
      { label: 'Teléfono', value: item => escapeHtml(formatPhoneDisplay(item.telefono)) },
      { label: 'Dirección', value: item => escapeHtml(item.direccion || '—') }
    ],
    search: item => `${item.nombre_completo || ''} ${item.dui || ''} ${item.correo || ''} ${item.telefono || ''}`
  },
  envios: {
    title: 'Envíos',
    singular: 'envío',
    endpoint: '/envios',
    stateKey: 'shipments',
    columns: [
      { label: 'Código', value: item => `<strong>${escapeHtml(item.codigo_rastreo || 'Sin código')}</strong><span class="cell-secondary">${escapeHtml(shortId(item._id))}</span>` },
      { label: 'Cliente', value: item => escapeHtml(clientName(item.id_cliente)) },
      { label: 'Destino', value: item => escapeHtml(destinationText(item.direccion_destino)) },
      { label: 'Fecha', value: item => escapeHtml(formatDate(item.fecha_envio)) },
      { label: 'Costo', value: item => escapeHtml(formatMoney(item.costo)) },
      { label: 'Estado', value: item => statusBadge(item.estado) }
    ],
    search: item => `${item.codigo_rastreo || ''} ${clientName(item.id_cliente)} ${destinationText(item.direccion_destino)} ${item.estado || ''}`
  },
  repartidores: {
    title: 'Repartidores',
    singular: 'repartidor',
    endpoint: '/repartidores',
    stateKey: 'drivers',
    fields: [
      { name: 'nombre', label: 'Nombre completo', required: true },
      { name: 'licencia', label: 'Licencia', required: true },
      { name: 'telefono', label: 'Teléfono', required: true, type: 'tel', inputMode: 'numeric', phone: true },
      { name: 'departamentos', label: 'Departamentos asignados', full: true, placeholder: 'San Salvador, La Libertad', hint: 'Escribe los departamentos separados por comas.' },
      { name: 'activo', label: 'Repartidor activo', type: 'checkbox' },
      { name: 'disponible', label: 'Disponible para asignación', type: 'checkbox' }
    ],
    columns: [
      { label: 'Repartidor', value: item => `<strong>${escapeHtml(item.nombre || 'Sin nombre')}</strong><span class="cell-secondary">${escapeHtml(item.licencia || 'Sin licencia')}</span>` },
      { label: 'Teléfono', value: item => escapeHtml(formatPhoneDisplay(item.telefono)) },
      { label: 'Zonas', value: item => escapeHtml(driverZones(item.zonas_asignadas)) },
      { label: 'Estado', value: item => statusBadge(item.activo === false ? 'inactivo' : 'activo') },
      { label: 'Disponibilidad', value: item => statusBadge(item.disponible === false ? 'no disponible' : 'disponible') }
    ],
    search: item => `${item.nombre || ''} ${item.licencia || ''} ${item.telefono || ''} ${driverZones(item.zonas_asignadas)}`
  }
};

const pageNames = {
  dashboard: 'Resumen',
  envios: 'Envíos',
  clientes: 'Clientes',
  repartidores: 'Repartidores',
  reportes: 'Consultas'
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function recordId(record) {
  const id = record && record._id;
  return id && typeof id === 'object' && id.$oid ? id.$oid : String(id || '');
}

function shortId(id) {
  return id ? String(id).slice(-8) : '—';
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('es-SV', { dateStyle: 'medium' }).format(date);
}

function formatMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' }).format(amount)
    : '—';
}

function statusBadge(value) {
  const status = String(value || 'sin estado').toLowerCase();
  const cssStatus = status.replace(/\s+/g, '-').replace(/[^a-z-]/g, '');
  const known = ['pendiente', 'fallido', 'en-ruta', 'entregado', 'activo', 'inactivo', 'cancelado'];
  return `<span class="status-badge ${known.includes(cssStatus) ? `status-${cssStatus}` : 'status-default'}">${escapeHtml(status)}</span>`;
}

function destinationText(destination) {
  if (!destination) return '—';
  if (typeof destination === 'string') return destination;
  return [
    destination.detalle,
    destination.municipio,
    destination.departamento
  ].filter(Boolean).join(', ') || '—';
}

function clientName(id) {
  const normalizedId = String(id && typeof id === 'object' && id.$oid ? id.$oid : id || '');
  const client = state.clients.find(item => recordId(item) === normalizedId);
  return client ? client.nombre_completo : shortId(normalizedId);
}

function driverZones(zones) {
  if (!Array.isArray(zones) || !zones.length) return 'Sin zonas asignadas';
  return zones.map(zone => {
    if (typeof zone === 'string') return zone;
    return [zone.departamento, Array.isArray(zone.municipios) ? zone.municipios.join(', ') : '']
      .filter(Boolean).join(' · ');
  }).filter(Boolean).join('; ') || 'Sin zonas asignadas';
}

function departmentInputValue(zones) {
  if (!Array.isArray(zones)) return '';
  return zones.map(zone => typeof zone === 'string' ? zone : zone.departamento)
    .filter(Boolean)
    .join(', ');
}

function departmentsToZones(value, existingZones) {
  const departments = [...new Set(String(value || '').split(/[,\n]/).map(name => name.trim()).filter(Boolean))];
  return departments.map(department => {
    const existing = existingZones.find(zone => {
      const name = typeof zone === 'string' ? zone : zone.departamento;
      return name && name.toLocaleLowerCase() === department.toLocaleLowerCase();
    });
    return existing && typeof existing === 'object'
      ? existing
      : { departamento: department, municipios: [] };
  });
}

async function apiRequest(path, options = {}) {
  const requestOptions = { ...options, headers: { ...(options.headers || {}) } };
  if (requestOptions.body && typeof requestOptions.body !== 'string') {
    requestOptions.headers['Content-Type'] = 'application/json';
    requestOptions.body = JSON.stringify(requestOptions.body);
  }

  let response;
  try {
    response = await fetch(`${API}${path}`, requestOptions);
  } catch {
    throw new Error('No se pudo conectar con la API. Comprueba que el servidor esté iniciado.');
  }

  const responseText = await response.text();
  let data = {};
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { mensaje: responseText };
    }
  }
  if (!response.ok) {
    throw new Error(data.mensaje || `La solicitud falló (${response.status}).`);
  }
  return data;
}

function notify(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 4200);
}

function setLoading(message = 'Cargando información...') {
  content.innerHTML = `<div class="loading-state"><span class="spinner"></span>${escapeHtml(message)}</div>`;
}

function setPage(view) {
  state.view = view;
  document.querySelectorAll('.nav-link').forEach(button => {
    button.classList.toggle('active', button.dataset.view === view);
  });
  document.querySelector('#page-title').textContent = pageNames[view];
  document.querySelector('#sidebar').classList.remove('open');
  if (view === 'dashboard') return renderDashboard();
  if (view === 'reportes') return renderReports();
  return renderCollection(view);
}

async function refreshBaseData() {
  const [clients, shipments, drivers] = await Promise.all([
    apiRequest('/clientes'),
    apiRequest('/envios'),
    apiRequest('/repartidores')
  ]);
  state.clients = clients.clientes || [];
  state.shipments = shipments.envios || [];
  state.drivers = drivers.repartidores || [];
}

function pageHeading(title, description, button = '') {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${button}</div>`;
}

function statCard(label, value, icon, caption) {
  return `<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon" aria-hidden="true">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-caption">${caption}</div></article>`;
}

async function renderDashboard() {
  setLoading();
  try {
    await refreshBaseData();
    const pending = state.shipments.filter(item => item.estado === 'pendiente' || item.estado === 'en ruta').length;
    const availableDrivers = state.drivers.filter(item => item.activo !== false && item.disponible !== false).length;
    const recent = [...state.shipments].sort((a, b) => new Date(b.fecha_envio || 0) - new Date(a.fecha_envio || 0)).slice(0, 5);
    content.innerHTML = `
      ${pageHeading('Resumen general', 'Bienvenido al centro de operaciones de RapidExpress.')}
      <section class="stats-grid" aria-label="Indicadores">
        ${statCard('Envíos registrados', state.shipments.length, '▣', 'Total de envíos en el sistema')}
        ${statCard('En tránsito', pending, '↗', 'Pendientes o en ruta')}
        ${statCard('Clientes', state.clients.length, '♙', 'Clientes registrados')}
        ${statCard('Repartidores disponibles', availableDrivers, '♧', 'Activos y disponibles')}
      </section>
      <div class="content-grid">
        <section class="panel">
          <div class="panel-heading"><h2>Envíos recientes</h2><button class="subtle-link" type="button" data-view="envios">Ver todos →</button></div>
          <div class="activity-list">
            ${recent.length ? recent.map(item => `<div class="activity-row"><span class="activity-symbol" aria-hidden="true">▣</span><div class="activity-copy"><strong>${escapeHtml(item.codigo_rastreo || `Envío ${shortId(recordId(item))}`)}</strong><small>${escapeHtml(destinationText(item.direccion_destino))} · ${escapeHtml(formatDate(item.fecha_envio))}</small></div><div class="activity-amount">${statusBadge(item.estado)}</div></div>`).join('') : '<div class="empty-state">Todavía no hay envíos registrados.</div>'}
          </div>
        </section>
        <section class="panel">
          <div class="panel-heading"><h2>Accesos rápidos</h2></div>
          <div class="quick-actions">
            <button class="quick-action" type="button" data-create="envios"><span>＋</span>Registrar un envío</button>
            <button class="quick-action" type="button" data-create="clientes"><span>♙</span>Agregar un cliente</button>
            <button class="quick-action" type="button" data-create="repartidores"><span>♧</span>Registrar repartidor</button>
            <button class="quick-action" type="button" data-view="reportes"><span>▤</span>Consultar reportes</button>
          </div>
        </section>
      </div>`;
  } catch (error) {
    showLoadError(error);
  }
}

function showLoadError(error) {
  content.innerHTML = `${pageHeading('No se pudo cargar la información', 'La interfaz se conecta directamente con la API configurada.') }<div class="error-panel">${escapeHtml(error.message)}<br><br>Confirma que MongoDB y el servidor estén disponibles y vuelve a intentar.</div><button class="button button-primary" type="button" id="retry-load" style="margin-top:14px">Reintentar</button>`;
  document.querySelector('#retry-load').addEventListener('click', () => setPage(state.view));
}

async function renderCollection(key) {
  const config = collections[key];
  setLoading(`Cargando ${config.title.toLowerCase()}...`);
  try {
    await refreshBaseData();
    const records = state[config.stateKey];
    const headingButton = `<button class="button button-primary" type="button" data-create="${key}"><span>＋</span> Nuevo ${config.singular}</button>`;
    content.innerHTML = `
      ${pageHeading(config.title, `Administra los ${config.title.toLowerCase()} registrados en la plataforma.`, headingButton)}
      <section class="table-card">
        <div class="table-heading">
          <div class="table-heading-left"><h2>Todos los ${config.title.toLowerCase()}</h2><span class="count-pill">${records.length} registros</span></div>
          <div class="toolbar"><input class="search-input" type="search" id="table-search" placeholder="Buscar ${config.title.toLowerCase()}..." aria-label="Buscar ${config.title.toLowerCase()}"><button class="button button-quiet" type="button" id="refresh-list">↻ Actualizar</button></div>
        </div>
        <div class="table-wrap"><table><thead><tr>${config.columns.map(column => `<th>${column.label}</th>`).join('')}<th>Acciones</th></tr></thead><tbody id="table-body"></tbody></table></div>
        <div class="table-note">Los datos se muestran desde la API RapidExpress.</div>
      </section>`;

    const body = document.querySelector('#table-body');
    const search = document.querySelector('#table-search');
    const drawRows = () => {
      const filtered = records.filter(record => !search.value.trim() || config.search(record).toLowerCase().includes(search.value.trim().toLowerCase()));
      body.innerHTML = filtered.length ? filtered.map(record => `
        <tr>${config.columns.map(column => `<td>${column.value(record)}</td>`).join('')}
          <td><div class="actions-cell"><button class="button button-quiet button-small" type="button" data-edit="${escapeHtml(recordId(record))}">Editar</button><button class="button button-danger button-small" type="button" data-delete="${escapeHtml(recordId(record))}">Eliminar</button></div></td>
        </tr>`).join('') : `<tr><td colspan="${config.columns.length + 1}"><div class="empty-state">${records.length ? 'No hay resultados para esa búsqueda.' : `Aún no hay ${config.title.toLowerCase()} registrados.`}</div></td></tr>`;
    };
    drawRows();
    search.addEventListener('input', drawRows);
    document.querySelector('#refresh-list').addEventListener('click', () => renderCollection(key));
    body.addEventListener('click', event => {
      const editButton = event.target.closest('[data-edit]');
      const deleteButton = event.target.closest('[data-delete]');
      if (editButton) openRecordForm(key, editButton.dataset.edit);
      if (deleteButton) removeRecord(key, deleteButton.dataset.delete);
    });
  } catch (error) {
    showLoadError(error);
  }
}

function renderField(field, value = '') {
  const required = field.required ? ' required' : '';
  const requiredMark = field.required ? ' <span class="required">*</span>' : '';
  const id = `field-${field.name}`;
  const inputMode = field.inputMode ? ` inputmode="${escapeHtml(field.inputMode)}"` : '';
  const pattern = field.pattern ? ` pattern="${escapeHtml(field.pattern)}"` : '';
  const maxLength = field.maxLength ? ` maxlength="${escapeHtml(field.maxLength)}"` : '';
  if (field.type === 'checkbox') {
    return `<div class="field checkbox-field"><input id="${id}" name="${field.name}" type="checkbox"${value ? ' checked' : ''}><label for="${id}">${field.label}</label></div>`;
  }
  if (field.phone) {
    const digits = normalizePhoneDigits(value);
    const formatted = digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
    return `<div class="field${field.full ? ' full' : ''}"><label for="${id}">${field.label}${requiredMark}</label><div class="telephone-input"><span class="telephone-prefix" aria-hidden="true">+503</span><input class="field-control" id="${id}" name="${field.name}" type="tel" value="${escapeHtml(formatted)}"${required}${inputMode} pattern="[0-9]{4}-[0-9]{4}" maxlength="9" placeholder="7080-9091" aria-label="Teléfono, prefijo +503 fijo"></div></div>`;
  }
  const control = field.type === 'textarea'
    ? `<textarea class="field-control" id="${id}" name="${field.name}"${required} placeholder="${escapeHtml(field.placeholder || '')}">${escapeHtml(value)}</textarea>`
    : `<input class="field-control" id="${id}" name="${field.name}" type="${escapeHtml(field.type || 'text')}" value="${escapeHtml(value)}"${required}${inputMode}${pattern}${maxLength}${field.min !== undefined ? ` min="${escapeHtml(field.min)}"` : ''}${field.step ? ` step="${escapeHtml(field.step)}"` : ''} placeholder="${escapeHtml(field.placeholder || '')}">`;
  return `<div class="field${field.full ? ' full' : ''}"><label for="${id}">${field.label}${requiredMark}</label>${control}${field.hint ? `<span class="field-hint">${escapeHtml(field.hint)}</span>` : ''}</div>`;
}

function normalizePhoneDigits(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length > 8 && digits.startsWith('503')) digits = digits.slice(3);
  return digits.slice(0, 8);
}

function formatPhoneDisplay(value) {
  const digits = normalizePhoneDigits(value);
  return digits.length === 8
    ? `+503 ${digits.slice(0, 4)}-${digits.slice(4)}`
    : value || '—';
}

function destinationParts(destination) {
  if (destination && typeof destination === 'object') {
    return {
      detalle: destination.detalle || '',
      municipio: destination.municipio || '',
      departamento: destination.departamento || ''
    };
  }
  return { detalle: typeof destination === 'string' ? destination : '', municipio: '', departamento: '' };
}

function shipmentFields(record) {
  const editing = Boolean(record);
  const destination = destinationParts(record && record.direccion_destino);
  const fields = [];
  if (!editing) {
    fields.push({
      name: 'id_cliente',
      label: 'Cliente',
      required: true,
      type: 'select',
      options: state.clients.map(client => ({ value: recordId(client), label: client.nombre_completo || client.dui || shortId(recordId(client)) }))
    });
    fields.push({ name: 'codigo_rastreo', label: 'Código de rastreo', required: true });
    fields.push({ name: 'fecha_envio', label: 'Fecha de envío', type: 'datetime-local' });
  }
  fields.push(
    { name: 'detalle', label: 'Dirección de destino', required: true, placeholder: 'Calle, número, referencia', full: true, value: destination.detalle },
    { name: 'municipio', label: 'Municipio', value: destination.municipio },
    { name: 'departamento', label: 'Departamento', value: destination.departamento },
    { name: 'peso', label: 'Peso (kg)', required: true, type: 'number', min: '0.01', step: 'any', value: record ? record.peso : '' },
    { name: 'costo', label: 'Costo (USD)', required: true, type: 'number', min: '0.01', step: 'any', value: record ? record.costo : '' }
  );
  if (editing) {
    fields.push({
      name: 'estado',
      label: 'Estado del envío',
      type: 'select',
      value: record.estado || 'pendiente',
      options: ['pendiente', 'en ruta', 'entregado', 'cancelado'].map(status => ({ value: status, label: status }))
    });
  }
  return fields;
}

function renderModalFields(fields, record = {}) {
  return `<div class="field-grid">${fields.map(field => {
    const value = field.name === 'departamentos'
      ? departmentInputValue(record.zonas_asignadas)
      : field.value !== undefined ? field.value : record[field.name];
    if (field.type === 'select') {
      const options = field.options || [];
      const selectOptions = options.map(option => `<option value="${escapeHtml(option.value)}"${String(value || '') === String(option.value) ? ' selected' : ''}>${escapeHtml(option.label)}</option>`).join('');
      const emptyOption = field.required ? '' : '<option value="">Selecciona una opción</option>';
      return `<div class="field${field.full ? ' full' : ''}"><label for="field-${field.name}">${field.label}${field.required ? ' <span class="required">*</span>' : ''}</label><select class="field-control" id="field-${field.name}" name="${field.name}"${field.required ? ' required' : ''}>${emptyOption}${selectOptions}</select></div>`;
    }
    let normalized = value;
    if (field.type === 'datetime-local' && normalized) {
      const date = new Date(normalized);
      normalized = Number.isNaN(date.getTime()) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
    return renderField(field, normalized ?? '');
  }).join('')}</div>`;
}

async function openRecordForm(key, id = '') {
  const config = collections[key];
  let record = null;
  try {
    if (id) {
      record = await apiRequest(`${config.endpoint}/${encodeURIComponent(id)}`);
    } else if (key === 'envios') {
      await refreshBaseData();
      if (!state.clients.length) {
        notify('Primero registra un cliente para poder crear un envío.', 'error');
        return;
      }
    }
    const fields = key === 'envios' ? shipmentFields(record) : config.fields;
    document.querySelector('#modal-title').textContent = `${id ? 'Editar' : 'Nuevo'} ${config.singular}`;
    document.querySelector('#submit-record').textContent = id ? 'Guardar cambios' : 'Guardar registro';
    modalFields.innerHTML = renderModalFields(fields, record || {});
    recordForm.dataset.collection = key;
    recordForm.dataset.id = id;
    recordForm.dataset.originalZones = JSON.stringify(record && Array.isArray(record.zonas_asignadas) ? record.zonas_asignadas : []);
    modal.showModal();
  } catch (error) {
    notify(error.message, 'error');
  }
}

function buildRecordPayload(key, formData, editing) {
  if (key === 'envios') {
    const payload = {
      direccion_destino: {
        detalle: formData.get('detalle').trim(),
        municipio: formData.get('municipio').trim(),
        departamento: formData.get('departamento').trim()
      },
      peso: Number(formData.get('peso')),
      costo: Number(formData.get('costo'))
    };
    if (editing) {
      payload.estado = formData.get('estado');
    } else {
      payload.id_cliente = formData.get('id_cliente');
      payload.codigo_rastreo = formData.get('codigo_rastreo').trim();
      const date = formData.get('fecha_envio');
      if (date) payload.fecha_envio = new Date(date).toISOString();
    }
    return payload;
  }

  const config = collections[key];
  const payload = {};
  for (const field of config.fields) {
    if (field.type === 'checkbox') {
      payload[field.name] = document.querySelector(`#field-${field.name}`).checked;
    } else if (field.name === 'departamentos') {
      const originalZones = JSON.parse(recordForm.dataset.originalZones || '[]');
      payload.zonas_asignadas = departmentsToZones(formData.get(field.name), originalZones);
    } else if (field.phone) {
      payload[field.name] = `+503 ${String(formData.get(field.name) || '').trim()}`;
    } else {
      payload[field.name] = String(formData.get(field.name) || '').trim();
    }
  }
  return payload;
}

async function submitRecord(event) {
  event.preventDefault();
  const submitButton = document.querySelector('#submit-record');
  if (!recordForm.reportValidity()) return;

  const key = recordForm.dataset.collection;
  const id = recordForm.dataset.id;
  const config = collections[key];
  submitButton.disabled = true;
  try {
    const payload = buildRecordPayload(key, new FormData(recordForm), Boolean(id));
    await apiRequest(id ? `${config.endpoint}/${encodeURIComponent(id)}` : config.endpoint, {
      method: id ? 'PUT' : 'POST',
      body: payload
    });
    modal.close();
    notify(`${config.singular[0].toUpperCase()}${config.singular.slice(1)} ${id ? 'actualizado' : 'registrado'} correctamente.`);
    setPage(state.view);
  } catch (error) {
    notify(error.message, 'error');
  } finally {
    submitButton.disabled = false;
  }
}

async function removeRecord(key, id) {
  const config = collections[key];
  if (!window.confirm(`¿Seguro que deseas eliminar este ${config.singular}? Esta acción no se puede deshacer.`)) return;
  try {
    const result = await apiRequest(`${config.endpoint}/${encodeURIComponent(id)}`, { method: 'DELETE' });
    notify(result.mensaje || `${config.singular} eliminado correctamente.`);
    setPage(state.view);
  } catch (error) {
    notify(error.message, 'error');
  }
}

const reportDefinitions = [
  {
    key: 'shipments',
    title: 'Buscar envíos',
    description: 'Filtra envíos por estado, departamento y rango de costo.',
    endpoint: '/busquedas/buscar',
    fields: [
      { name: 'estado', label: 'Estado', type: 'select', options: [['', 'Todos'], ['pendiente', 'Pendiente'], ['en ruta', 'En ruta']] },
      { name: 'departamento', label: 'Departamento', placeholder: 'Ej. San Salvador' },
      { name: 'costoMin', label: 'Costo mínimo', type: 'number', min: '0', step: 'any' },
      { name: 'costoMax', label: 'Costo máximo', type: 'number', min: '0', step: 'any' }
    ],
    keyPath: 'envios',
    columns: [
      ['Código', item => item.codigo_rastreo || shortId(recordId(item))],
      ['Estado', item => item.estado || '—'],
      ['Destino', item => destinationText(item.direccion_destino)],
      ['Costo', item => formatMoney(item.costo)]
    ]
  },
  {
    key: 'drivers',
    title: 'Repartidores disponibles',
    description: 'Encuentra repartidores activos y disponibles por zona.',
    endpoint: '/busquedas/repartidores',
    fields: [
      { name: 'departamento', label: 'Departamento', placeholder: 'Ej. San Salvador' },
      { name: 'municipio', label: 'Municipio', placeholder: 'Ej. San Salvador' }
    ],
    keyPath: 'repartidores',
    columns: [
      ['Nombre', item => item.nombre || '—'],
      ['Teléfono', item => formatPhoneDisplay(item.telefono)],
      ['Zonas', item => driverZones(item.zonas_asignadas)]
    ]
  },
  {
    key: 'payments',
    title: 'Pagos en revisión',
    description: 'Consulta pagos pendientes o fallidos por método y monto.',
    endpoint: '/busquedas/pagos',
    fields: [
      { name: 'estado', label: 'Estado', type: 'select', options: [['', 'Pendiente o fallido'], ['pendiente', 'Pendiente'], ['fallido', 'Fallido']] },
      { name: 'metodo_pago', label: 'Método de pago', type: 'select', options: [['', 'Todos'], ['tarjeta', 'Tarjeta'], ['efectivo', 'Efectivo'], ['contra entrega', 'Contra entrega']] },
      { name: 'montoMin', label: 'Monto mínimo', type: 'number', min: '0', step: 'any' },
      { name: 'montoMax', label: 'Monto máximo', type: 'number', min: '0', step: 'any' }
    ],
    keyPath: 'pagos',
    columns: [
      ['Estado', item => item.estado || '—'],
      ['Método', item => item.metodo_pago || '—'],
      ['Monto', item => formatMoney(item.monto)],
      ['Envío', item => item.id_envio || '—']
    ]
  },
  {
    key: 'top-clients',
    title: 'Clientes con mayor actividad',
    description: 'Ordena clientes según cantidad de envíos y costo acumulado.',
    endpoint: '/busquedas/clientes-mas-envios',
    fields: [],
    keyPath: 'clientes',
    columns: [
      ['Cliente', item => item.nombre_completo || '—'],
      ['DUI', item => item.dui || '—'],
      ['Envíos', item => item.totalEnvios ?? 0],
      ['Costo acumulado', item => formatMoney(item.costoAcumulado)]
    ]
  },
  {
    key: 'top-drivers',
    title: 'Repartidores con más entregas',
    description: 'Muestra repartidores con entregas completadas desde el mínimo indicado.',
    endpoint: '/busquedas/repartidores-mayor-volumen',
    fields: [{ name: 'minEntregas', label: 'Mínimo de entregas', type: 'number', min: '1', step: '1', value: '1' }],
    keyPath: 'repartidores',
    columns: [
      ['Repartidor', item => item.nombre || '—'],
      ['Teléfono', item => formatPhoneDisplay(item.telefono)],
      ['Entregas completadas', item => item.totalEntregas ?? 0]
    ]
  }
];

function reportField(field, reportKey) {
  const id = `filter-${reportKey}-${field.name}`;
  if (field.type === 'select') {
    const options = field.options.map(([value, label]) => `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`).join('');
    return `<div class="field"><label for="${id}">${field.label}</label><select class="field-control" id="${id}" name="${field.name}">${options}</select></div>`;
  }
  return `<div class="field"><label for="${id}">${field.label}</label><input class="field-control" id="${id}" name="${field.name}" type="${field.type || 'text'}"${field.min !== undefined ? ` min="${field.min}"` : ''}${field.step ? ` step="${field.step}"` : ''} value="${escapeHtml(field.value || '')}" placeholder="${escapeHtml(field.placeholder || '')}"></div>`;
}

function renderReports() {
  content.innerHTML = `
    ${pageHeading('Consultas y reportes', 'Explora la información usando las búsquedas disponibles en la API.')}
    <div class="reports-grid">
      ${reportDefinitions.map(report => `
        <section class="report-card">
          <h2>${report.title}</h2><p>${report.description}</p>
          <form class="filter-form" data-report="${report.key}">
            ${report.fields.map(field => reportField(field, report.key)).join('')}
            <button class="button button-primary" type="submit">Consultar</button>
          </form>
          <div class="report-output" id="output-${report.key}"></div>
        </section>`).join('')}
    </div>`;
  content.querySelectorAll('[data-report]').forEach(form => form.addEventListener('submit', runReport));
}

async function runReport(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const report = reportDefinitions.find(item => item.key === form.dataset.report);
  const output = document.querySelector(`#output-${report.key}`);
  const button = form.querySelector('button[type="submit"]');
  const parameters = new URLSearchParams();
  for (const [name, value] of new FormData(form)) {
    if (String(value).trim()) parameters.set(name, String(value).trim());
  }
  const query = parameters.toString();
  button.disabled = true;
  output.innerHTML = '<div class="loading-state"><span class="spinner"></span>Consultando...</div>';
  try {
    const response = await apiRequest(`${report.endpoint}${query ? `?${query}` : ''}`);
    const records = response[report.keyPath] || [];
    output.innerHTML = records.length
      ? `<table><thead><tr>${report.columns.map(([label]) => `<th>${label}</th>`).join('')}</tr></thead><tbody>${records.map(item => `<tr>${report.columns.map(([, getValue]) => `<td>${escapeHtml(getValue(item))}</td>`).join('')}</tr>`).join('')}</tbody></table>`
      : '<div class="empty-state">No se encontraron resultados.</div>';
  } catch (error) {
    output.innerHTML = `<div class="error-panel">${escapeHtml(error.message)}</div>`;
  } finally {
    button.disabled = false;
  }
}

document.querySelectorAll('[data-view]').forEach(button => {
  button.addEventListener('click', () => setPage(button.dataset.view));
});

document.querySelector('#mobile-menu').addEventListener('click', () => {
  document.querySelector('#sidebar').classList.toggle('open');
});

document.querySelector('#today-label').textContent = new Intl.DateTimeFormat('es-SV', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric'
}).format(new Date());

document.querySelectorAll('[data-close-modal]').forEach(button => button.addEventListener('click', () => modal.close()));
modalFields.addEventListener('input', event => {
  const field = event.target;
  if (!(field instanceof HTMLInputElement)) return;
  if (field.name === 'dui') {
    const digits = field.value.replace(/\D/g, '').slice(0, 9);
    field.value = digits.length > 8 ? `${digits.slice(0, 8)}-${digits[8]}` : digits;
  }
  if (field.name === 'telefono') {
    const digits = normalizePhoneDigits(field.value);
    field.value = digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
  }
});
recordForm.addEventListener('submit', submitRecord);
content.addEventListener('click', event => {
  const viewButton = event.target.closest('[data-view]');
  const createButton = event.target.closest('[data-create]');
  if (viewButton) setPage(viewButton.dataset.view);
  if (createButton) openRecordForm(createButton.dataset.create);
});

setPage('dashboard');
