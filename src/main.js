import './styles.css';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { createIcons, Download, ImagePlus, Trash2 } from 'lucide';

const PREVIEW_PAGE_WIDTH = 794;

const moneyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const defaultState = {
  fecha: new Date().toISOString().slice(0, 10),
  cliente: 'Monica',
  consorcio: 'Pedro Lozano',
  direccion: 'Pedro Lozano 2838 - CABA',
  asunto:
    'Limpieza, sanitizacion y desinfeccion de tanques de agua potable con analisis bacteriologico',
  validez: '10 dias',
  informe:
    'PH de 12 unidades funcionales que cuenta con 2 tanques de 1000 lts y 6 tanques de 600 lts.',
  introduccion:
    'Acercamos nuestra propuesta para realizar la limpieza, sanitizacion y desinfeccion de los tanques de agua potable, con entrega de certificados y analisis bacteriologico y fisicoquimico segun Ord. Municipal 45.593 / Ley 6040 GCBA.',
  alcance:
    'El servicio se realiza mediante vaciado, limpieza manual, desinfeccion por pulverizacion y aplicacion de hipoclorito de sodio en dosis tecnica, dejando actuar el producto sobre paredes, piso y techo para eliminar hongos, algas, sarro, restos ferrosos y sedimentacion.',
  operativa:
    'El vaciado se realiza con mangas, bombas propias de inmersion y desagotes naturales. Cuando la instalacion lo permite, se trabaja de forma alternada para reducir interrupciones del suministro. En caso de requerirse corte de agua, se informa con anticipacion.',
  seguridad:
    'El equipo cuenta con herramientas adecuadas, seguros, ART, elementos de proteccion personal y capacitacion para tareas en espacios confinados. Por cada servicio se entrega la documentacion correspondiente.',
  demoraAnalisis: 'Los resultados de los analisis tienen una demora estimada de 10 dias habiles.',
  items: [
    { detalle: 'Tanques de 1000 lts', cantidad: 2, unitario: 150000 },
    { detalle: 'Tanques de 600 lts', cantidad: 6, unitario: 120000 },
    { detalle: 'Analisis bacteriologico con certificado', cantidad: 1, unitario: 60000 },
  ],
  ivaIncluido: true,
  modalidadPago:
    'Se solicita abonar el 50% para reservar dia y horario del servicio. El 50% restante se abona contra entrega de protocolos y certificado.',
  titular: 'Gustavo Luis Vallazza',
  cuit: '20-16974595-2',
  banco: 'BBVA',
  cuenta: 'Caja de Ahorro CA $ No 38-101858/2',
  cbu: '0170038140000010185827',
  alias: 'urbeco.gus.vallazza',
  observaciones: '',
  fotos: [],
};

let state = structuredClone(defaultState);

const $app = document.querySelector('#app');

function subtotal() {
  return state.items.reduce((sum, item) => {
    return sum + Number(item.cantidad || 0) * Number(item.unitario || 0);
  }, 0);
}

function total() {
  return state.ivaIncluido ? Math.round(subtotal() * 1.21) : subtotal();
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

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function renderApp() {
  $app.innerHTML = `
    <main class="shell">
      <section class="editor-panel" aria-label="Editor de presupuesto">
        <div class="brand-bar">
          <img src="/assets/urbeco-logo.png" alt="URBECO Ecologia Urbana" />
          <div>
            <span>Generador interno</span>
            <strong>Presupuesto comercial</strong>
          </div>
        </div>

        ${renderForm()}
      </section>

      <section class="preview-panel" aria-label="Vista previa del presupuesto">
        <div class="preview-toolbar">
          <div>
            <span>Vista previa</span>
            <strong>${moneyFormatter.format(total())}</strong>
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
  createIcons({ icons: { Download, ImagePlus, Trash2 } });
  requestAnimationFrame(updatePreviewScale);
}

function updatePreviewOnly() {
  const documentStack = document.querySelector('#document');
  const totalLabel = document.querySelector('.preview-toolbar strong');
  if (documentStack) documentStack.innerHTML = renderDocument();
  if (totalLabel) totalLabel.textContent = moneyFormatter.format(total());
}

function updatePreviewScale() {
  const documentStack = document.querySelector('.document-stack');
  const availableWidth = documentStack?.clientWidth || window.innerWidth - 24;
  const maxScale = window.innerWidth >= 1180 ? 0.68 : window.innerWidth >= 620 ? 0.72 : 1;
  const scale = Math.min(maxScale, Math.max(0.34, (availableWidth - 6) / PREVIEW_PAGE_WIDTH));
  document.documentElement.style.setProperty('--preview-scale', String(scale));
}

function renderForm() {
  return `
    <form class="form-grid">
      <fieldset>
        <legend>Datos del cliente</legend>
        ${input('fecha', 'Fecha', 'date')}
        ${input('cliente', 'Cliente')}
        ${input('consorcio', 'Consorcio')}
        ${input('direccion', 'Direccion')}
        ${input('asunto', 'Asunto')}
        ${input('validez', 'Validez del presupuesto')}
      </fieldset>

      <fieldset>
        <legend>Detalle del servicio</legend>
        ${textarea('informe', 'Informe tecnico')}
        ${textarea('introduccion', 'Presentacion')}
        ${textarea('alcance', 'Alcance')}
        ${textarea('operativa', 'Operativa')}
        ${textarea('seguridad', 'Seguridad y documentacion')}
        ${textarea('demoraAnalisis', 'Demora de analisis')}
      </fieldset>

      <fieldset>
        <legend>Valores</legend>
        <div class="items-editor">
          ${state.items
            .map(
              (item, index) => `
                <div class="item-row">
                  <label>
                    <span>Detalle</span>
                    <input data-item="${index}" data-item-field="detalle" value="${escapeHtml(item.detalle)}" />
                  </label>
                  <label>
                    <span>Cant.</span>
                    <input type="number" min="0" data-item="${index}" data-item-field="cantidad" value="${item.cantidad}" />
                  </label>
                  <label>
                    <span>Unitario</span>
                    <input type="number" min="0" step="100" data-item="${index}" data-item-field="unitario" value="${item.unitario}" />
                  </label>
                </div>
              `,
            )
            .join('')}
        </div>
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
            <span>${state.fotos.length >= 5 ? 'Maximo 5 fotos cargadas' : 'Agregar fotos del trabajo'}</span>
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
      <span>${label}</span>
      <input type="${type}" data-field="${field}" value="${escapeHtml(state[field])}" />
    </label>
  `;
}

function textarea(field, label) {
  return `
    <label>
      <span>${label}</span>
      <textarea data-field="${field}">${escapeHtml(state[field])}</textarea>
    </label>
  `;
}

function renderDocument() {
  return `
    <article class="pdf-page">
      <header class="doc-header">
        <img class="doc-logo" src="/assets/urbeco-logo.png" alt="URBECO" />
        <div class="doc-meta">
          <span>Presupuesto</span>
          <strong>Limpieza de tanques</strong>
          <small>${escapeHtml(formatDate(state.fecha))}</small>
        </div>
      </header>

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
          <span>Direccion</span>
          <strong>${escapeHtml(state.direccion)}</strong>
        </div>
      </section>

      <section class="doc-section hero-section">
        <span class="eyebrow">Asunto</span>
        <h1>${escapeHtml(state.asunto)}</h1>
        <p>Validez de la propuesta: ${escapeHtml(state.validez)}.</p>
      </section>

      <section class="doc-section">
        <h2>Propuesta de servicio</h2>
        ${textToParagraphs(state.introduccion)}
        <div class="highlight-box">
          <span>Informe tecnico suministrado</span>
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
        <h2>Seguridad y documentacion</h2>
        ${textToParagraphs(state.seguridad)}
      </section>

      <footer class="doc-footer">
        <span>URBECO Ecologia Urbana</span>
        <span>Presupuesto generado para ${escapeHtml(state.consorcio || state.cliente)}</span>
      </footer>
    </article>

    <article class="pdf-page">
      <header class="doc-header compact">
        <img class="doc-logo small" src="/assets/urbeco-logo.png" alt="URBECO" />
        <div class="doc-meta">
          <span>Detalle economico</span>
          <strong>${escapeHtml(state.consorcio || state.cliente)}</strong>
        </div>
      </header>

      <section class="doc-section">
        <h2>Valor del servicio</h2>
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
            ${state.items
              .map(
                (item) => `
                <tr>
                  <td>${escapeHtml(item.detalle)}</td>
                  <td>${Number(item.cantidad || 0)}</td>
                  <td>${moneyFormatter.format(Number(item.unitario || 0))}</td>
                  <td>${moneyFormatter.format(Number(item.cantidad || 0) * Number(item.unitario || 0))}</td>
                </tr>
              `,
              )
              .join('')}
          </tbody>
        </table>

        <div class="total-card">
          <span>${state.ivaIncluido ? 'Subtotal sin IVA' : 'Total del servicio'}</span>
          <strong>${moneyFormatter.format(subtotal())}</strong>
          ${
            state.ivaIncluido
              ? `<small>Total final IVA incluido: <b>${moneyFormatter.format(total())}</b></small>`
              : '<small>Importes expresados sin IVA.</small>'
          }
        </div>
      </section>

      <section class="doc-section">
        <h2>Modalidad de pago</h2>
        ${textToParagraphs(state.modalidadPago)}
        <p class="important-note">${escapeHtml(state.demoraAnalisis)}</p>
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
          <strong>Quedamos a disposicion.</strong>
          <span>Saludos atentamente, URBECO Ecologia Urbana.</span>
        </div>
      </section>

      <footer class="doc-footer">
        <span>URBECO Ecologia Urbana</span>
        <span>${escapeHtml(formatDate(state.fecha))}</span>
      </footer>
    </article>

    ${
      state.fotos.length
        ? `
      <article class="pdf-page photo-page">
        <header class="doc-header compact">
          <img class="doc-logo small" src="/assets/urbeco-logo.png" alt="URBECO" />
          <div class="doc-meta">
            <span>Anexo fotografico</span>
            <strong>${state.fotos.length} foto${state.fotos.length === 1 ? '' : 's'}</strong>
          </div>
        </header>
        <section class="photo-grid-doc">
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
        </section>
        <footer class="doc-footer">
          <span>URBECO Ecologia Urbana</span>
          <span>Anexo del presupuesto</span>
        </footer>
      </article>
    `
        : ''
    }
  `;
}

function payment(label, value) {
  return `
    <div>
      <span>${label}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `;
}

function bindEvents() {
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
      state.items[index][key] = key === 'detalle' ? event.target.value : Number(event.target.value);
      updatePreviewOnly();
    });
  });

  document.querySelector('[data-action="download"]').addEventListener('click', downloadPdf);

  const photoInput = document.querySelector('[data-action="photos"]');
  if (photoInput) {
    photoInput.addEventListener('change', handlePhotos);
  }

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

    pdf.save(`presupuesto-urbeco-${safeName || 'cliente'}.pdf`);
  } finally {
    document.body.classList.remove('exporting');
    renderApp();
  }
}

renderApp();

window.addEventListener('resize', updatePreviewScale);
