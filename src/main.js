import './styles.css';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { createIcons, Download, ImagePlus, Plus, Trash2 } from 'lucide';

const PREVIEW_PAGE_WIDTH = 794;

const moneyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const company = {
  activities: [
    'Limpieza y desinfección de tanques de agua potable (Registro de Actividades N.º 043 GCBA).',
    'Reparación de tanques de agua.',
    'Control de plagas (Registro de Actividades N.º 337 GCBA).',
  ],
  contact: {
    name: 'Gustavo Luis Vallazza',
    phone: '011-5719-0450',
    personalEmail: 'gustavo@urbeco.ar',
    generalEmail: 'info@urbeco.ar',
  },
};

const sharedState = {
  fecha: new Date().toISOString().slice(0, 10),
  cliente: 'Monica',
  consorcio: 'Pedro Lozano',
  direccion: 'Pedro Lozano 2838 - CABA',
  validez: '10 días',
  ivaIncluido: true,
  titular: 'Gustavo Luis Vallazza',
  cuit: '20-16974595-2',
  banco: 'BBVA',
  cuenta: 'Caja de Ahorro CA $ N.º 38-101858/2',
  cbu: '0170038140000010185827',
  alias: 'urbeco.gus.vallazza',
  observaciones: '',
  fotos: [],
};

const generatorDefinitions = {
  limpieza: {
    tabLabel: 'Limpieza y desinfección',
    title: 'Presupuesto de limpieza y desinfección de tanques de agua potable',
    detailLegend: 'Detalle del servicio',
    proposalTitle: 'Propuesta de servicio',
    valueTitle: 'Valor del servicio',
    totalLabel: 'Total del servicio',
    finalTotalLabel: 'Total final del servicio con IVA incluido',
    deliveryLabel: 'Entrega de análisis',
    photoLabel: 'Agregar fotos del servicio',
    exportSlug: 'limpieza',
    state: {
      ...sharedState,
      informe:
        'PH de 12 unidades funcionales que cuenta con 2 tanques de 1000 lts y 6 tanques de 600 lts.',
      introduccion:
        'Acercamos nuestra propuesta para realizar la limpieza, sanitización y desinfección de los tanques de agua potable, con entrega de certificados y análisis bacteriológico y fisicoquímico según Ord. Municipal 45.593 / Ley 6040 GCBA.',
      alcance:
        'El servicio se realiza mediante vaciado, limpieza manual, desinfección por pulverización y aplicación de hipoclorito de sodio en dosis técnica, dejando actuar el producto sobre paredes, piso y techo para eliminar hongos, algas, sarro, restos ferrosos y sedimentación.',
      operativa:
        'El vaciado se realiza con mangas, bombas propias de inmersión y desagotes naturales. Cuando la instalación lo permite, se trabaja de forma alternada para reducir interrupciones del suministro. En caso de requerirse corte de agua, se informa con anticipación.',
      seguridad:
        'El equipo cuenta con herramientas adecuadas, previo a cada servicio emitimos seguros con cláusula de no repetición exclusiva para cada cliente.',
      entrega:
        'Entrega de análisis: Los resultados de los protocolos de los análisis tienen una demora de 7 días hábiles.',
      items: [
        { detalle: 'Tanques de 1000 lts', cantidad: 2, unitario: 150000 },
        { detalle: 'Tanques de 600 lts', cantidad: 6, unitario: 120000 },
        { detalle: 'Análisis bacteriológico con certificado', cantidad: 1, unitario: 60000 },
      ],
      modalidadPago:
        'Se solicita abonar el 50% para reservar día y horario del servicio. El 50% restante se abona contra entrega de protocolos y certificado.',
    },
  },
  reparacion: {
    tabLabel: 'Reparación de tanques',
    title: 'Presupuesto de reparación de tanques de agua potable',
    detailLegend: 'Detalle del trabajo',
    proposalTitle: 'Propuesta de trabajo',
    valueTitle: 'Valor del trabajo',
    totalLabel: 'Total de los trabajos',
    finalTotalLabel: 'Total final de los trabajos con IVA incluido',
    deliveryLabel: 'Plazo de ejecución',
    photoLabel: 'Agregar fotos del trabajo',
    exportSlug: 'reparacion',
    state: {
      ...sharedState,
      informe:
        'Tanque de agua potable a reparar. El alcance definitivo se ajustará luego de verificar el estado de las superficies y los sectores afectados.',
      introduccion:
        'Acercamos nuestra propuesta para realizar los trabajos de reparación necesarios en los tanques de agua potable indicados, contemplando mano de obra, materiales y tareas complementarias según el alcance detallado.',
      alcance:
        'Los trabajos podrán incluir preparación de superficies, apertura y saneamiento de fisuras, sellado, reparación de sectores deteriorados e impermeabilización. El detalle definitivo se ajustará a las condiciones verificadas en obra.',
      operativa:
        'Los trabajos se coordinarán previamente con la administración. Se informarán con anticipación los tiempos de intervención, las condiciones de acceso y cualquier interrupción del suministro que resulte necesaria.',
      seguridad:
        'El equipo cuenta con herramientas adecuadas, previo a cada trabajo emitimos seguros con cláusula de no repetición exclusiva para cada cliente.',
      entrega:
        'Plazo de ejecución: A coordinar según el alcance y las condiciones de los trabajos presupuestados.',
      items: [
        { detalle: 'Reparación de tanque', cantidad: 1, unitario: '' },
        { detalle: 'Materiales', cantidad: 1, unitario: '' },
        { detalle: 'Mano de obra', cantidad: 1, unitario: '' },
      ],
      modalidadPago:
        'Se solicita abonar el 50% para reservar la fecha de inicio de los trabajos. El 50% restante se abona contra finalización de las tareas presupuestadas.',
    },
  },
};

const generatorStates = Object.fromEntries(
  Object.entries(generatorDefinitions).map(([key, definition]) => [key, structuredClone(definition.state)]),
);

let activeGenerator = 'limpieza';
let state = generatorStates[activeGenerator];

const $app = document.querySelector('#app');

function currentDefinition() {
  return generatorDefinitions[activeGenerator];
}

function hasNumericValue(value) {
  return value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value));
}

function visibleItems() {
  return state.items.filter((item) => String(item.detalle || '').trim());
}

function itemTotal(item) {
  if (!hasNumericValue(item.cantidad) || !hasNumericValue(item.unitario)) return null;
  return Number(item.cantidad) * Number(item.unitario);
}

function pricedItems() {
  return visibleItems().filter((item) => itemTotal(item) !== null);
}

function subtotal() {
  return pricedItems().reduce((sum, item) => sum + itemTotal(item), 0);
}

function total() {
  return state.ivaIncluido ? Math.round(subtotal() * 1.21) : subtotal();
}

function formatOptionalMoney(value) {
  return hasNumericValue(value) ? moneyFormatter.format(Number(value)) : '';
}

function formatDate(dateValue) {
  if (!dateValue) return '';
  const [year, month, day] = dateValue.split('-').map(Number);
  return new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

function textToParagraphs(text) {
  return String(text || '')
    .split('\n')
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
}

function securityToParagraphs(text) {
  const normalizedHighlight = 'clausula de no repeticion exclusiva para cada cliente';
  return String(text || '')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const normalizedLine = line.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const index = normalizedLine.indexOf(normalizedHighlight);
      if (index === -1) return `<p>${escapeHtml(line)}</p>`;

      const before = line.slice(0, index);
      const phrase = line.slice(index, index + normalizedHighlight.length);
      const after = line.slice(index + normalizedHighlight.length);
      return `<p>${escapeHtml(before)}<strong class="underline-emphasis">${escapeHtml(phrase)}</strong>${escapeHtml(after)}</p>`;
    })
    .join('');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function renderCompanyIdentity(variant = 'editor') {
  return `
    <div class="company-identity ${variant}">
      <img src="/assets/urbeco-logo.png" alt="URBECO Ecología Urbana" />
      <div class="company-details">
        <ul class="company-activities">
          ${company.activities.map((activity) => `<li>${escapeHtml(activity)}</li>`).join('')}
        </ul>
        <div class="company-contact">
          <strong>${escapeHtml(company.contact.name)}</strong>
          <span>Tel.: ${escapeHtml(company.contact.phone)}</span>
          <span>${escapeHtml(company.contact.personalEmail)}</span>
          <span>${escapeHtml(company.contact.generalEmail)}</span>
        </div>
      </div>
    </div>
  `;
}

function renderApp() {
  const definition = currentDefinition();
  $app.innerHTML = `
    <main class="shell">
      <section class="editor-panel" aria-label="Editor de presupuesto">
        <div class="brand-bar">
          ${renderCompanyIdentity('editor-company')}
        </div>

        <div class="generator-selector" role="tablist" aria-label="Tipo de presupuesto">
          ${Object.entries(generatorDefinitions)
            .map(
              ([key, item]) => `
                <button
                  type="button"
                  role="tab"
                  aria-selected="${key === activeGenerator}"
                  class="generator-tab ${key === activeGenerator ? 'is-active' : ''}"
                  data-generator="${key}"
                >
                  ${escapeHtml(item.tabLabel)}
                </button>
              `,
            )
            .join('')}
        </div>

        <div class="active-generator-title">
          <span>Generador interno activo</span>
          <strong>${escapeHtml(definition.title)}</strong>
        </div>

        ${renderForm()}

        <p class="app-credit">
          Desarrollado por <a href="https://www.nodvanta.com" target="_blank" rel="noopener noreferrer">Nodvanta</a>
        </p>
      </section>

      <section class="preview-panel" aria-label="Vista previa del presupuesto">
        <div class="preview-toolbar">
          <div>
            <span>Vista previa</span>
            <strong>${pricedItems().length ? moneyFormatter.format(total()) : 'Sin total calculado'}</strong>
          </div>
          <button class="primary-button" type="button" data-action="download">
            <i data-lucide="download"></i>
            Descargar PDF
          </button>
        </div>

        <div class="document-stack" id="document">
          ${renderDocument()}
        </div>
      </section>
    </main>
  `;

  bindEvents();
  createIcons({ icons: { Download, ImagePlus, Plus, Trash2 } });
  requestAnimationFrame(updatePreviewScale);
}

function updatePreviewOnly() {
  const documentStack = document.querySelector('#document');
  const totalLabel = document.querySelector('.preview-toolbar strong');
  if (documentStack) documentStack.innerHTML = renderDocument();
  if (totalLabel) {
    totalLabel.textContent = pricedItems().length ? moneyFormatter.format(total()) : 'Sin total calculado';
  }
}

function updatePreviewScale() {
  const documentStack = document.querySelector('.document-stack');
  const availableWidth = documentStack?.clientWidth || window.innerWidth - 24;
  const maxScale = window.innerWidth >= 1180 ? 0.68 : window.innerWidth >= 620 ? 0.72 : 1;
  const scale = Math.min(maxScale, Math.max(0.34, (availableWidth - 6) / PREVIEW_PAGE_WIDTH));
  document.documentElement.style.setProperty('--preview-scale', String(scale));
}

function renderForm() {
  const definition = currentDefinition();
  return `
    <form class="form-grid">
      <fieldset>
        <legend>Datos del cliente</legend>
        ${input('fecha', 'Fecha', 'date')}
        ${input('cliente', 'Cliente')}
        ${input('consorcio', 'Consorcio')}
        ${input('direccion', 'Dirección')}
        ${input('validez', 'Validez del presupuesto')}
      </fieldset>

      <fieldset>
        <legend>${escapeHtml(definition.detailLegend)}</legend>
        ${textarea('informe', 'Informe técnico')}
        ${textarea('introduccion', 'Presentación')}
        ${textarea('alcance', 'Alcance')}
        ${textarea('operativa', 'Operativa')}
        ${textarea('seguridad', 'Seguridad y documentación')}
        ${textarea('entrega', definition.deliveryLabel)}
      </fieldset>

      <fieldset>
        <legend>Valores</legend>
        <div class="items-editor">
          ${state.items
            .map(
              (item, index) => `
                <div class="item-row">
                  <label>
                    <span>Concepto</span>
                    <input data-item="${index}" data-item-field="detalle" value="${escapeHtml(item.detalle)}" />
                  </label>
                  <label>
                    <span>Cant.</span>
                    <input type="number" min="0" data-item="${index}" data-item-field="cantidad" value="${escapeHtml(item.cantidad)}" />
                  </label>
                  <label>
                    <span>Unitario</span>
                    <input type="number" min="0" step="100" data-item="${index}" data-item-field="unitario" value="${escapeHtml(item.unitario)}" />
                  </label>
                  <button class="icon-button" type="button" data-action="remove-item" data-item-remove="${index}" aria-label="Eliminar concepto">
                    <i data-lucide="trash-2"></i>
                  </button>
                </div>
              `,
            )
            .join('')}
        </div>
        <button class="secondary-button" type="button" data-action="add-item">
          <i data-lucide="plus"></i>
          Agregar concepto
        </button>
        <label class="switch-row">
          <input type="checkbox" data-field="ivaIncluido" ${state.ivaIncluido ? 'checked' : ''} />
          <span>Total con IVA incluido</span>
        </label>
      </fieldset>

      <fieldset>
        <legend>Pago</legend>
        ${textarea('modalidadPago', 'Modalidad de pago')}
        ${input('titular', 'Titular')}
        ${input('cuit', 'CUIT')}
        ${input('banco', 'Banco')}
        ${input('cuenta', 'Cuenta')}
        ${input('cbu', 'CBU')}
        ${input('alias', 'Alias')}
        ${textarea('observaciones', 'Observaciones')}
      </fieldset>

      <fieldset>
        <legend>Fotos</legend>
        <div class="photo-uploader">
          <label class="upload-zone ${state.fotos.length >= 5 ? 'is-disabled' : ''}">
            <i data-lucide="image-plus"></i>
            <span>${state.fotos.length >= 5 ? 'Máximo 5 fotos cargadas' : escapeHtml(definition.photoLabel)}</span>
            <input type="file" accept="image/*" multiple data-action="photos" ${state.fotos.length >= 5 ? 'disabled' : ''} />
          </label>
          <div class="photo-list">
            ${state.fotos
              .map(
                (foto, index) => `
                <div class="photo-chip">
                  <img src="${foto.src}" alt="${escapeHtml(foto.name)}" />
                  <span>${escapeHtml(foto.name)}</span>
                  <button type="button" data-action="remove-photo" data-photo="${index}" aria-label="Eliminar foto">
                    <i data-lucide="trash-2"></i>
                  </button>
                </div>
              `,
              )
              .join('')}
          </div>
        </div>
      </fieldset>
    </form>
  `;
}

function input(field, label, type = 'text') {
  return `
    <label>
      <span>${escapeHtml(label)}</span>
      <input type="${type}" data-field="${field}" value="${escapeHtml(state[field])}" />
    </label>
  `;
}

function textarea(field, label) {
  return `
    <label>
      <span>${escapeHtml(label)}</span>
      <textarea data-field="${field}">${escapeHtml(state[field])}</textarea>
    </label>
  `;
}

function renderDocument() {
  const definition = currentDefinition();
  const items = visibleItems();
  const hasTotals = pricedItems().length > 0;

  return `
    <article class="pdf-page">
      ${renderDocumentHeader()}

      <section class="client-card">
        <div>
          <span>Cliente</span>
          <strong>${escapeHtml(state.cliente)}</strong>
        </div>
        <div>
          <span>Consorcio</span>
          <strong>${escapeHtml(state.consorcio)}</strong>
        </div>
        <div>
          <span>Dirección</span>
          <strong>${escapeHtml(state.direccion)}</strong>
        </div>
      </section>

      <section class="doc-section hero-section">
        <span class="eyebrow">Presupuesto</span>
        <h1>${escapeHtml(definition.title)}</h1>
        <p>Validez de la propuesta: ${escapeHtml(state.validez)}.</p>
      </section>

      ${renderDocumentPhotos()}

      <section class="doc-section">
        <h2>${escapeHtml(definition.proposalTitle)}</h2>
        ${textToParagraphs(state.introduccion)}
        <div class="highlight-box">
          <span>Informe técnico suministrado</span>
          <p>${escapeHtml(state.informe)}</p>
        </div>
      </section>

      <section class="doc-section two-column">
        <div>
          <h2>Alcance</h2>
          ${textToParagraphs(state.alcance)}
        </div>
        <div>
          <h2>Operativa</h2>
          ${textToParagraphs(state.operativa)}
        </div>
      </section>

      <section class="doc-section">
        <h2>Seguridad y documentación</h2>
        ${securityToParagraphs(state.seguridad)}
      </section>

      <footer class="doc-footer">
        <span>URBECO Ecología Urbana</span>
        <span>Presupuesto generado para ${escapeHtml(state.consorcio || state.cliente)}</span>
      </footer>
    </article>

    <article class="pdf-page">
      ${renderDocumentHeader(true)}

      <section class="doc-section economic-section">
        <h2>${escapeHtml(definition.valueTitle)}</h2>
        ${
          items.length
            ? `
          <table class="price-table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Cant.</th>
                <th>Unitario</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map((item) => {
                  const lineTotal = itemTotal(item);
                  return `
                    <tr>
                      <td>${escapeHtml(item.detalle)}</td>
                      <td>${hasNumericValue(item.cantidad) ? escapeHtml(item.cantidad) : ''}</td>
                      <td>${formatOptionalMoney(item.unitario)}</td>
                      <td>${lineTotal === null ? '' : moneyFormatter.format(lineTotal)}</td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        `
            : ''
        }

        ${
          hasTotals
            ? `
          <div class="total-card">
            <span>${state.ivaIncluido ? 'Subtotal sin IVA' : escapeHtml(definition.totalLabel)}</span>
            <strong>${moneyFormatter.format(subtotal())}</strong>
            ${
              state.ivaIncluido
                ? `<small>${escapeHtml(definition.finalTotalLabel)}: <b>${moneyFormatter.format(total())}</b></small>`
                : '<small>Importes expresados sin IVA.</small>'
            }
          </div>
        `
            : ''
        }
      </section>

      <section class="doc-section">
        <h2>Modalidad de pago</h2>
        ${textToParagraphs(state.modalidadPago)}
        ${state.entrega ? `<p class="important-note">${escapeHtml(state.entrega)}</p>` : ''}
      </section>

      <section class="payment-grid">
        ${payment('Titular', state.titular)}
        ${payment('CUIT', state.cuit)}
        ${payment('Banco', state.banco)}
        ${payment('Cuenta', state.cuenta)}
        ${payment('CBU', state.cbu)}
        ${payment('Alias', state.alias)}
      </section>

      ${
        state.observaciones
          ? `<section class="doc-section"><h2>Observaciones</h2>${textToParagraphs(state.observaciones)}</section>`
          : ''
      }

      <section class="signature-row">
        <div>
          <strong>Quedamos a disposición.</strong>
          <span>Saludos atentamente, URBECO Ecología Urbana.</span>
        </div>
      </section>

      <footer class="doc-footer">
        <span>URBECO Ecología Urbana</span>
        <span>${escapeHtml(formatDate(state.fecha))}</span>
      </footer>
    </article>
  `;
}

function renderDocumentHeader(compact = false) {
  return `
    <header class="doc-company-header ${compact ? 'compact' : ''}">
      ${renderCompanyIdentity('document-company')}
      <time>${escapeHtml(formatDate(state.fecha))}</time>
    </header>
  `;
}

function renderDocumentPhotos() {
  if (!state.fotos.length) return '';

  return `
    <section class="document-photos">
      <span>Fotos</span>
      <div class="document-photo-grid">
        ${state.fotos
          .map(
            (foto, index) => `
            <figure>
              <img src="${foto.src}" alt="${escapeHtml(foto.name)}" />
              <figcaption>Foto ${index + 1}</figcaption>
            </figure>
          `,
          )
          .join('')}
      </div>
    </section>
  `;
}

function payment(label, value) {
  if (!String(value || '').trim()) return '';
  return `
    <div>
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `;
}

function bindEvents() {
  document.querySelectorAll('[data-generator]').forEach((button) => {
    button.addEventListener('click', () => {
      const nextGenerator = button.dataset.generator;
      if (nextGenerator === activeGenerator) return;
      activeGenerator = nextGenerator;
      state = generatorStates[activeGenerator];
      renderApp();
    });
  });

  document.querySelectorAll('[data-field]').forEach((field) => {
    field.addEventListener('input', (event) => {
      const key = event.target.dataset.field;
      state[key] = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
      updatePreviewOnly();
    });
  });

  document.querySelectorAll('[data-item]').forEach((field) => {
    field.addEventListener('input', (event) => {
      const index = Number(event.target.dataset.item);
      const key = event.target.dataset.itemField;
      state.items[index][key] = event.target.value;
      updatePreviewOnly();
    });
  });

  document.querySelector('[data-action="download"]').addEventListener('click', downloadPdf);

  document.querySelector('[data-action="add-item"]').addEventListener('click', () => {
    state.items.push({ detalle: '', cantidad: '', unitario: '' });
    renderApp();
  });

  document.querySelectorAll('[data-action="remove-item"]').forEach((button) => {
    button.addEventListener('click', () => {
      state.items.splice(Number(button.dataset.itemRemove), 1);
      if (!state.items.length) state.items.push({ detalle: '', cantidad: '', unitario: '' });
      renderApp();
    });
  });

  const photoInput = document.querySelector('[data-action="photos"]');
  if (photoInput) photoInput.addEventListener('change', handlePhotos);

  document.querySelectorAll('[data-action="remove-photo"]').forEach((button) => {
    button.addEventListener('click', () => {
      state.fotos.splice(Number(button.dataset.photo), 1);
      renderApp();
    });
  });
}

async function handlePhotos(event) {
  const remaining = 5 - state.fotos.length;
  const files = Array.from(event.target.files || []).slice(0, remaining);
  const loaded = await Promise.all(files.map(readImageFile));
  state.fotos.push(...loaded);
  renderApp();
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, src: reader.result });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function downloadPdf() {
  const button = document.querySelector('[data-action="download"]');
  button.disabled = true;
  button.innerHTML = 'Generando...';

  try {
    document.body.classList.add('exporting');
    await new Promise((resolve) => requestAnimationFrame(resolve));

    const pages = Array.from(document.querySelectorAll('.pdf-page'));
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    for (let index = 0; index < pages.length; index += 1) {
      const canvas = await html2canvas(pages[index], {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const image = canvas.toDataURL('image/jpeg', 0.96);
      if (index > 0) pdf.addPage();
      pdf.addImage(image, 'JPEG', 0, 0, 210, 297);
    }

    const safeName = (state.consorcio || state.cliente || 'presupuesto')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/(^-|-$)/g, '')
      .toLowerCase();

    pdf.save(`presupuesto-urbeco-${currentDefinition().exportSlug}-${safeName || 'cliente'}.pdf`);
  } finally {
    document.body.classList.remove('exporting');
    renderApp();
  }
}

renderApp();

window.addEventListener('resize', updatePreviewScale);
