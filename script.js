const STORAGE_KEYS = {
  company: 'invoiceCraft_company',
  clients: 'invoiceCraft_clients',
  products: 'invoiceCraft_products',
  invoices: 'invoiceCraft_invoices',
  settings: 'invoiceCraft_settings'
};

const defaultCompany = {
  name: '',
  email: '',
  phone: '',
  website: '',
  address: '',
  paymentDetails: ''
};

const defaultSettings = {
  primaryColor: '#0d6efd',
  accentColor: '#6610f2',
  backgroundColor: '#f5f7fb',
  fontFamily: 'Inter, sans-serif',
  accentStyle: 'solid',
  layoutDensity: 'cozy'
};

let company = loadJSON(STORAGE_KEYS.company, defaultCompany);
let clients = loadJSON(STORAGE_KEYS.clients, []);
let products = loadJSON(STORAGE_KEYS.products, []);
let invoices = loadJSON(STORAGE_KEYS.invoices, []);
let templateSettings = loadJSON(STORAGE_KEYS.settings, defaultSettings);

let currentInvoice = createEmptyInvoice();

document.addEventListener('DOMContentLoaded', init);

function init() {
  bindCompanyForm();
  bindClientForm();
  bindProductForm();
  bindInvoiceForm();
  bindTemplateSettings();
  bindDataControls();
  bindGlobalButtons();

  populateCompanyForm();
  renderClients();
  renderProducts();
  populateInvoiceClientOptions();
  populateProductSelector();
  applyTemplateSettings();
  renderHistory();
  refreshRecentInvoices();
  renderLineItems();
  updatePreview();
}

function loadJSON(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : structuredClone(fallback);
  } catch (error) {
    console.error(`Failed to parse storage for ${key}`, error);
    return structuredClone(fallback);
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function createEmptyInvoice() {
  return {
    id: null,
    title: '',
    number: `INV-${Date.now()}`,
    clientId: '',
    currency: 'USD',
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
    taxRate: 0,
    discount: 0,
    notes: '',
    lineItems: []
  };
}

function bindCompanyForm() {
  const form = document.getElementById('companyForm');
  form.addEventListener('input', () => {
    company = {
      name: document.getElementById('companyName').value.trim(),
      email: document.getElementById('companyEmail').value.trim(),
      phone: document.getElementById('companyPhone').value.trim(),
      website: document.getElementById('companyWebsite').value.trim(),
      address: document.getElementById('companyAddress').value.trim(),
      paymentDetails: document.getElementById('companyPaymentDetails').value.trim()
    };
    saveJSON(STORAGE_KEYS.company, company);
    updatePreview();
  });
}

function populateCompanyForm() {
  document.getElementById('companyName').value = company.name;
  document.getElementById('companyEmail').value = company.email;
  document.getElementById('companyPhone').value = company.phone;
  document.getElementById('companyWebsite').value = company.website;
  document.getElementById('companyAddress').value = company.address;
  document.getElementById('companyPaymentDetails').value = company.paymentDetails;
}

function bindClientForm() {
  const form = document.getElementById('clientForm');
  const addBtn = document.getElementById('addClientBtn');
  const resetBtn = document.getElementById('resetClientBtn');

  addBtn.addEventListener('click', () => {
    document.getElementById('clientForm').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('clientName').focus();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const id = document.getElementById('clientId').value;
    const payload = {
      id: id || `client-${Date.now()}`,
      name: document.getElementById('clientName').value.trim(),
      email: document.getElementById('clientEmail').value.trim(),
      phone: document.getElementById('clientPhone').value.trim(),
      website: document.getElementById('clientWebsite').value.trim(),
      address: document.getElementById('clientAddress').value.trim()
    };

    if (!payload.name) {
      return;
    }

    const idx = clients.findIndex((client) => client.id === payload.id);
    if (idx > -1) {
      clients[idx] = payload;
    } else {
      clients.push(payload);
    }

    saveJSON(STORAGE_KEYS.clients, clients);
    renderClients();
    populateInvoiceClientOptions();
    form.reset();
    document.getElementById('clientId').value = '';
  });

  resetBtn.addEventListener('click', () => {
    form.reset();
    document.getElementById('clientId').value = '';
  });
}

function renderClients() {
  const list = document.getElementById('clientsList');
  list.innerHTML = '';
  clients.forEach((client) => {
    const li = document.createElement('li');
    const meta = document.createElement('div');
    meta.className = 'item-meta';
    meta.innerHTML = `
      <strong>${client.name}</strong>
      <span>${[client.email, client.phone].filter(Boolean).join(' • ')}</span>
    `;
    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'secondary small';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => editClient(client.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'secondary small';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteClient(client.id));

    actions.append(editBtn, deleteBtn);
    li.append(meta, actions);
    list.appendChild(li);
  });
}

function editClient(id) {
  const client = clients.find((item) => item.id === id);
  if (!client) return;

  document.getElementById('clientId').value = client.id;
  document.getElementById('clientName').value = client.name;
  document.getElementById('clientEmail').value = client.email;
  document.getElementById('clientPhone').value = client.phone;
  document.getElementById('clientWebsite').value = client.website;
  document.getElementById('clientAddress').value = client.address;
}

function deleteClient(id) {
  if (!confirm('Remove this client?')) return;
  clients = clients.filter((client) => client.id !== id);
  saveJSON(STORAGE_KEYS.clients, clients);
  renderClients();
  populateInvoiceClientOptions();
}

function bindProductForm() {
  const form = document.getElementById('productForm');
  const addBtn = document.getElementById('addProductBtn');
  const resetBtn = document.getElementById('resetProductBtn');

  addBtn.addEventListener('click', () => {
    document.getElementById('productForm').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('productTitle').focus();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const id = document.getElementById('productId').value;
    const payload = {
      id: id || `product-${Date.now()}`,
      title: document.getElementById('productTitle').value.trim(),
      rate: Number(document.getElementById('productRate').value) || 0,
      unit: document.getElementById('productUnit').value.trim(),
      description: document.getElementById('productDescription').value.trim()
    };

    if (!payload.title) {
      return;
    }

    const idx = products.findIndex((product) => product.id === payload.id);
    if (idx > -1) {
      products[idx] = payload;
    } else {
      products.push(payload);
    }

    saveJSON(STORAGE_KEYS.products, products);
    renderProducts();
    populateProductSelector();
    form.reset();
    document.getElementById('productId').value = '';
  });

  resetBtn.addEventListener('click', () => {
    form.reset();
    document.getElementById('productId').value = '';
  });
}

function renderProducts() {
  const list = document.getElementById('productsList');
  list.innerHTML = '';
  products.forEach((product) => {
    const li = document.createElement('li');
    const meta = document.createElement('div');
    meta.className = 'item-meta';
    meta.innerHTML = `
      <strong>${product.title}</strong>
      <span>${formatCurrency(product.rate, currentInvoice.currency)} ${product.unit ? `/ ${product.unit}` : ''}</span>
    `;
    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'secondary small';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => editProduct(product.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'secondary small';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteProduct(product.id));

    actions.append(editBtn, deleteBtn);
    li.append(meta, actions);
    list.appendChild(li);
  });
}

function editProduct(id) {
  const product = products.find((item) => item.id === id);
  if (!product) return;

  document.getElementById('productId').value = product.id;
  document.getElementById('productTitle').value = product.title;
  document.getElementById('productRate').value = product.rate;
  document.getElementById('productUnit').value = product.unit;
  document.getElementById('productDescription').value = product.description;
}

function deleteProduct(id) {
  if (!confirm('Remove this product or service?')) return;
  products = products.filter((product) => product.id !== id);
  saveJSON(STORAGE_KEYS.products, products);
  renderProducts();
  populateProductSelector();
}

function bindInvoiceForm() {
  const form = document.getElementById('invoiceForm');

  form.addEventListener('input', handleInvoiceFormChange);

  document.getElementById('addLineItemBtn').addEventListener('click', () => {
    addLineItem();
  });

  document.getElementById('productSelector').addEventListener('change', (event) => {
    const productId = event.target.value;
    if (!productId) return;
    const product = products.find((item) => item.id === productId);
    if (product) {
      const detailParts = [
        product.description,
        product.unit ? `Unit: ${product.unit}` : '',
        `Rate ${formatCurrency(product.rate, currentInvoice.currency)}`
      ].filter(Boolean);
      addLineItem({
        description: product.title,
        details: detailParts.join(' • '),
        qty: 1,
        rate: product.rate
      });
    }
    event.target.value = '';
  });
}

function handleInvoiceFormChange(event) {
  const target = event.target;
  switch (target.id) {
    case 'invoiceTitle':
      currentInvoice.title = target.value;
      break;
    case 'invoiceNumber':
      currentInvoice.number = target.value;
      break;
    case 'invoiceClient':
      currentInvoice.clientId = target.value;
      break;
    case 'invoiceCurrency':
      currentInvoice.currency = target.value.toUpperCase().slice(0, 3) || 'USD';
      target.value = currentInvoice.currency;
      renderProducts();
      break;
    case 'invoiceIssueDate':
      currentInvoice.issueDate = target.value;
      break;
    case 'invoiceDueDate':
      currentInvoice.dueDate = target.value;
      break;
    case 'invoiceTaxRate':
      currentInvoice.taxRate = Number(target.value) || 0;
      break;
    case 'invoiceDiscount':
      currentInvoice.discount = Number(target.value) || 0;
      break;
    case 'invoiceNotes':
      currentInvoice.notes = target.value;
      break;
    default:
      break;
  }
  updatePreview();
}

function renderLineItems() {
  const container = document.getElementById('lineItemsContainer');
  container.innerHTML = '';
  currentInvoice.lineItems.forEach((item) => {
    const node = createLineItemNode(item);
    container.appendChild(node);
  });
  updatePreview();
}

function createLineItemNode(item) {
  const template = document.getElementById('lineItemTemplate');
  const fragment = template.content.cloneNode(true);
  const root = fragment.querySelector('.line-item');
  const descriptionInput = fragment.querySelector('.line-description');
  const detailsInput = fragment.querySelector('.line-details');
  const qtyInput = fragment.querySelector('.line-qty-input');
  const rateInput = fragment.querySelector('.line-rate-input');
  const duplicateBtn = fragment.querySelector('.duplicate');
  const removeBtn = fragment.querySelector('.remove');

  descriptionInput.value = item.description;
  detailsInput.value = item.details || '';
  qtyInput.value = item.qty;
  rateInput.value = item.rate;

  descriptionInput.addEventListener('input', () => {
    item.description = descriptionInput.value;
    updatePreview();
  });

  detailsInput.addEventListener('input', () => {
    item.details = detailsInput.value;
    updatePreview();
  });

  qtyInput.addEventListener('input', () => {
    item.qty = Number(qtyInput.value) || 0;
    updatePreview();
  });

  rateInput.addEventListener('input', () => {
    item.rate = Number(rateInput.value) || 0;
    updatePreview();
  });

  duplicateBtn.addEventListener('click', () => {
    const clone = structuredClone(item);
    clone.id = `line-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    currentInvoice.lineItems.push(clone);
    renderLineItems();
  });

  removeBtn.addEventListener('click', () => {
    currentInvoice.lineItems = currentInvoice.lineItems.filter((line) => line.id !== item.id);
    renderLineItems();
  });

  return root;
}

function addLineItem(initial = {}) {
  const item = {
    id: `line-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    description: initial.description || '',
    details: initial.details || '',
    qty: Number(initial.qty) || 1,
    rate: Number(initial.rate) || 0
  };
  currentInvoice.lineItems.push(item);
  renderLineItems();
}

function bindTemplateSettings() {
  document.getElementById('primaryColor').value = templateSettings.primaryColor;
  document.getElementById('accentColor').value = templateSettings.accentColor;
  document.getElementById('backgroundColor').value = templateSettings.backgroundColor;
  document.getElementById('fontFamily').value = templateSettings.fontFamily;
  document.getElementById('accentStyle').value = templateSettings.accentStyle;
  document.getElementById('layoutDensity').value = templateSettings.layoutDensity;

  document.getElementById('primaryColor').addEventListener('input', (event) => {
    templateSettings.primaryColor = event.target.value;
    persistSettings();
  });
  document.getElementById('accentColor').addEventListener('input', (event) => {
    templateSettings.accentColor = event.target.value;
    persistSettings();
  });
  document.getElementById('backgroundColor').addEventListener('input', (event) => {
    templateSettings.backgroundColor = event.target.value;
    persistSettings();
  });
  document.getElementById('fontFamily').addEventListener('change', (event) => {
    templateSettings.fontFamily = event.target.value;
    persistSettings();
  });
  document.getElementById('accentStyle').addEventListener('change', (event) => {
    templateSettings.accentStyle = event.target.value;
    persistSettings();
  });
  document.getElementById('layoutDensity').addEventListener('change', (event) => {
    templateSettings.layoutDensity = event.target.value;
    persistSettings();
  });
}

function persistSettings() {
  saveJSON(STORAGE_KEYS.settings, templateSettings);
  applyTemplateSettings();
  updatePreview();
}

function applyTemplateSettings() {
  const preview = document.getElementById('invoicePreview');
  preview.style.setProperty('--primary-color', templateSettings.primaryColor);
  preview.style.setProperty('--accent-color', templateSettings.accentColor);
  preview.style.setProperty('--background-color', templateSettings.backgroundColor);
  preview.style.fontFamily = templateSettings.fontFamily;
  preview.style.background = templateSettings.backgroundColor;

  const header = preview.querySelector('.preview-header');
  const accentBarHeight = templateSettings.layoutDensity === 'compact' ? '4px' : templateSettings.layoutDensity === 'spacious' ? '8px' : '6px';
  header.style.borderBottomWidth = accentBarHeight;

  if (templateSettings.accentStyle === 'gradient') {
    header.style.borderBottom = `solid ${accentBarHeight} ${templateSettings.primaryColor}`;
    header.style.boxShadow = `inset 0 -${accentBarHeight} 0 0 ${templateSettings.primaryColor}, inset 0 -${parseInt(accentBarHeight, 10) * 2}px 0 0 ${templateSettings.accentColor}`;
  } else if (templateSettings.accentStyle === 'minimal') {
    header.style.borderBottom = `1px solid ${templateSettings.primaryColor}`;
    header.style.boxShadow = 'none';
  } else {
    header.style.borderBottom = `solid ${accentBarHeight} ${templateSettings.primaryColor}`;
    header.style.boxShadow = 'none';
  }

  const previewPanel = document.querySelector('.preview-panel');
  previewPanel.style.background = `linear-gradient(180deg, ${templateSettings.backgroundColor} 0%, rgba(255,255,255,0.9) 100%)`;
}

function bindDataControls() {
  document.getElementById('exportDataBtn').addEventListener('click', exportAllData);
  document.getElementById('importDataInput').addEventListener('change', importData);
  document.getElementById('clearDataBtn').addEventListener('click', clearAllData);
}

function bindGlobalButtons() {
  document.getElementById('newInvoiceBtn').addEventListener('click', () => {
    currentInvoice = createEmptyInvoice();
    populateInvoiceForm();
    renderLineItems();
    updatePreview();
  });

  document.getElementById('saveInvoiceBtn').addEventListener('click', saveCurrentInvoice);
  document.getElementById('exportPdfBtn').addEventListener('click', () => window.print());
  document.getElementById('downloadInvoiceBtn').addEventListener('click', downloadInvoiceJson);
}

function populateInvoiceForm() {
  document.getElementById('invoiceTitle').value = currentInvoice.title;
  document.getElementById('invoiceNumber').value = currentInvoice.number;
  document.getElementById('invoiceClient').value = currentInvoice.clientId;
  document.getElementById('invoiceCurrency').value = currentInvoice.currency;
  document.getElementById('invoiceIssueDate').value = currentInvoice.issueDate || '';
  document.getElementById('invoiceDueDate').value = currentInvoice.dueDate || '';
  document.getElementById('invoiceTaxRate').value = currentInvoice.taxRate;
  document.getElementById('invoiceDiscount').value = currentInvoice.discount;
  document.getElementById('invoiceNotes').value = currentInvoice.notes;
}

function populateInvoiceClientOptions() {
  const select = document.getElementById('invoiceClient');
  select.innerHTML = `<option value="">Select client…</option>`;
  clients.forEach((client) => {
    const option = document.createElement('option');
    option.value = client.id;
    option.textContent = client.name;
    select.appendChild(option);
  });
  select.value = currentInvoice.clientId || '';
}

function populateProductSelector() {
  const select = document.getElementById('productSelector');
  select.innerHTML = `<option value="">Add from products…</option>`;
  products.forEach((product) => {
    const option = document.createElement('option');
    option.value = product.id;
    option.textContent = `${product.title} (${formatCurrency(product.rate, currentInvoice.currency)})`;
    select.appendChild(option);
  });
}

function updatePreview() {
  const previewTitle = document.getElementById('previewTitle');
  const previewCompany = document.getElementById('previewCompany');
  const previewDetails = document.getElementById('previewDetails');
  const previewClient = document.getElementById('previewClient');
  const previewLineItems = document.getElementById('previewLineItems');
  const previewNotes = document.getElementById('previewNotes');
  const previewPaymentDetails = document.getElementById('previewPaymentDetails');
  const previewSubtotal = document.getElementById('previewSubtotal');
  const previewDiscount = document.getElementById('previewDiscount');
  const previewTax = document.getElementById('previewTax');
  const previewTotal = document.getElementById('previewTotal');

  previewTitle.textContent = currentInvoice.title || 'Invoice';

  const companyRows = [];
  if (company.name) companyRows.push(`<strong>${company.name}</strong>`);
  if (company.email) companyRows.push(company.email);
  if (company.phone) companyRows.push(company.phone);
  if (company.website) companyRows.push(company.website);
  if (company.address) companyRows.push(company.address.replace(/\n/g, '<br>'));

  previewCompany.innerHTML = companyRows.map((row) => `<div>${row}</div>`).join('');

  const detailRows = [];
  if (currentInvoice.number) detailRows.push(`<div><strong>No:</strong> ${currentInvoice.number}</div>`);
  if (currentInvoice.issueDate) detailRows.push(`<div><strong>Issued:</strong> ${formatDate(currentInvoice.issueDate)}</div>`);
  if (currentInvoice.dueDate) detailRows.push(`<div><strong>Due:</strong> ${formatDate(currentInvoice.dueDate)}</div>`);

  previewDetails.innerHTML = detailRows.join('');

  const client = clients.find((item) => item.id === currentInvoice.clientId);
  if (client) {
    previewClient.innerHTML = `
      <h3>Bill To</h3>
      <p>
        <strong>${client.name}</strong><br>
        ${[client.email, client.phone].filter(Boolean).join('<br>')}
        ${client.address ? `<br>${client.address.replace(/\n/g, '<br>')}` : ''}
      </p>
    `;
  } else {
    previewClient.innerHTML = `<h3>Bill To</h3><p>Select a client to personalize this invoice.</p>`;
  }

  previewLineItems.innerHTML = '';
  currentInvoice.lineItems.forEach((item) => {
    const row = document.createElement('tr');
    const amount = item.qty * item.rate;
    row.innerHTML = `
      <td>
        <strong>${item.description || 'Untitled line'}</strong>
        ${item.details ? `<div style="color: #6b7280; font-size: 0.85rem; margin-top: 0.25rem;">${item.details}</div>` : ''}
      </td>
      <td>${formatQuantity(item.qty)}</td>
      <td>${formatCurrency(item.rate, currentInvoice.currency)}</td>
      <td>${formatCurrency(amount, currentInvoice.currency)}</td>
    `;
    previewLineItems.appendChild(row);
  });

  previewNotes.textContent = currentInvoice.notes || 'Add project notes or next steps.';
  previewPaymentDetails.textContent = company.paymentDetails || 'Set your preferred payment instructions.';

  const summary = calculateTotals();
  previewSubtotal.textContent = formatCurrency(summary.subtotal, currentInvoice.currency);
  previewDiscount.textContent = summary.discount ? `- ${formatCurrency(summary.discount, currentInvoice.currency)}` : formatCurrency(0, currentInvoice.currency);
  previewTax.textContent = summary.tax ? formatCurrency(summary.tax, currentInvoice.currency) : formatCurrency(0, currentInvoice.currency);
  previewTotal.textContent = formatCurrency(summary.total, currentInvoice.currency);
}

function calculateTotals() {
  const subtotal = currentInvoice.lineItems.reduce((sum, item) => sum + (item.qty * item.rate || 0), 0);
  const discount = currentInvoice.discount ? subtotal * (currentInvoice.discount / 100) : 0;
  const taxableAmount = subtotal - discount;
  const tax = currentInvoice.taxRate ? taxableAmount * (currentInvoice.taxRate / 100) : 0;
  const total = taxableAmount + tax;
  return { subtotal, discount, tax, total };
}

function formatCurrency(amount, currency) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount || 0);
  } catch {
    return `${currency || 'USD'} ${Number(amount || 0).toFixed(2)}`;
  }
}

function formatQuantity(value) {
  if (!value && value !== 0) return '0';
  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  });
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function saveCurrentInvoice() {
  const summary = calculateTotals();
  const toSave = {
    ...currentInvoice,
    id: currentInvoice.id || `invoice-${Date.now()}`,
    summary
  };

  const idx = invoices.findIndex((invoice) => invoice.id === toSave.id);
  const now = new Date().toISOString();
  const baseRecord = {
    ...toSave,
    createdAt: idx > -1 ? invoices[idx].createdAt : now,
    updatedAt: now
  };

  if (idx > -1) {
    invoices[idx] = baseRecord;
  } else {
    invoices.push(baseRecord);
  }

  saveJSON(STORAGE_KEYS.invoices, invoices);
  renderHistory();
  refreshRecentInvoices();
  currentInvoice = structuredClone(baseRecord);
  populateInvoiceForm();
  alert('Invoice saved locally.');
}

function renderHistory() {
  const list = document.getElementById('invoiceHistoryList');
  list.innerHTML = '';

  const sorted = [...invoices].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
  sorted.forEach((invoice) => {
    const li = document.createElement('li');
    const meta = document.createElement('div');
    meta.className = 'item-meta';
    const client = clients.find((item) => item.id === invoice.clientId);
    meta.innerHTML = `
      <strong>${invoice.title || invoice.number}</strong>
      <span>${client ? client.name : 'No client'} • ${invoice.updatedAt ? formatDate(invoice.updatedAt) : ''}</span>
    `;

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'secondary small';
    loadBtn.textContent = 'Load';
    loadBtn.addEventListener('click', () => loadInvoice(invoice.id));

    const duplicateBtn = document.createElement('button');
    duplicateBtn.type = 'button';
    duplicateBtn.className = 'secondary small';
    duplicateBtn.textContent = 'Duplicate';
    duplicateBtn.addEventListener('click', () => duplicateInvoice(invoice.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'secondary small';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteInvoice(invoice.id));

    actions.append(loadBtn, duplicateBtn, deleteBtn);
    li.append(meta, actions);
    list.appendChild(li);
  });
}

function refreshRecentInvoices() {
  const container = document.getElementById('recentInvoices');
  container.innerHTML = '';
  const sorted = [...invoices].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)).slice(0, 3);
  sorted.forEach((invoice) => {
    const card = document.createElement('div');
    card.className = 'recent-invoice-card';
    const client = clients.find((item) => item.id === invoice.clientId);
    card.innerHTML = `
      <div>
        <strong>${invoice.title || invoice.number}</strong>
        <div style="font-size: 0.85rem; color: #6b7280;">${client ? client.name : 'No client selected'}</div>
      </div>
      <div style="text-align: right;">
        <div>${formatCurrency(invoice.summary?.total || 0, invoice.currency)}</div>
        <div style="font-size: 0.8rem; color: #9ca3af;">${formatDate(invoice.updatedAt || invoice.createdAt)}</div>
      </div>
    `;
    card.addEventListener('click', () => loadInvoice(invoice.id));
    container.appendChild(card);
  });
}

function loadInvoice(id) {
  const invoice = invoices.find((item) => item.id === id);
  if (!invoice) return;
  currentInvoice = structuredClone(invoice);
  populateInvoiceForm();
  renderLineItems();
  updatePreview();
}

function duplicateInvoice(id) {
  const invoice = invoices.find((item) => item.id === id);
  if (!invoice) return;
  const clone = structuredClone(invoice);
  clone.id = null;
  clone.number = `${invoice.number || 'INV'}-COPY`;
  clone.title = `${invoice.title || 'Invoice'} (Copy)`;
  clone.lineItems = clone.lineItems.map((item) => ({ ...item, id: `line-${Date.now()}-${Math.random().toString(16).slice(2, 6)}` }));
  currentInvoice = clone;
  populateInvoiceForm();
  renderLineItems();
  updatePreview();
  alert('Invoice duplicated. You can now adjust and save it as a new entry.');
}

function deleteInvoice(id) {
  if (!confirm('Delete this invoice from local history?')) return;
  invoices = invoices.filter((invoice) => invoice.id !== id);
  saveJSON(STORAGE_KEYS.invoices, invoices);
  renderHistory();
  refreshRecentInvoices();
}

function exportAllData() {
  const payload = {
    exportedAt: new Date().toISOString(),
    company,
    clients,
    products,
    invoices,
    settings: templateSettings
  };
  downloadJSON(payload, 'invoiceCraft-data.json');
}

function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data) throw new Error('Invalid data');

      company = data.company || structuredClone(defaultCompany);
      clients = Array.isArray(data.clients) ? data.clients : [];
      products = Array.isArray(data.products) ? data.products : [];
      invoices = Array.isArray(data.invoices) ? data.invoices : [];
      templateSettings = { ...defaultSettings, ...(data.settings || {}) };
      currentInvoice = createEmptyInvoice();

      saveJSON(STORAGE_KEYS.company, company);
      saveJSON(STORAGE_KEYS.clients, clients);
      saveJSON(STORAGE_KEYS.products, products);
      saveJSON(STORAGE_KEYS.invoices, invoices);
      saveJSON(STORAGE_KEYS.settings, templateSettings);

      populateCompanyForm();
      renderClients();
      renderProducts();
      populateInvoiceClientOptions();
      populateProductSelector();
      applyTemplateSettings();
      renderHistory();
      refreshRecentInvoices();
      renderLineItems();
      updatePreview();
      alert('Data imported successfully.');
    } catch (error) {
      alert('Failed to import data. Please ensure the file is valid.');
      console.error(error);
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file);
}

function clearAllData() {
  if (!confirm('This clears all InvoiceCraft data stored in your browser. Continue?')) return;
  localStorage.removeItem(STORAGE_KEYS.company);
  localStorage.removeItem(STORAGE_KEYS.clients);
  localStorage.removeItem(STORAGE_KEYS.products);
  localStorage.removeItem(STORAGE_KEYS.invoices);
  localStorage.removeItem(STORAGE_KEYS.settings);

  company = structuredClone(defaultCompany);
  clients = [];
  products = [];
  invoices = [];
  templateSettings = structuredClone(defaultSettings);
  currentInvoice = createEmptyInvoice();

  populateCompanyForm();
  renderClients();
  renderProducts();
  populateInvoiceClientOptions();
  populateProductSelector();
  applyTemplateSettings();
  renderHistory();
  refreshRecentInvoices();
  renderLineItems();
  updatePreview();
}

function downloadInvoiceJson() {
  const summary = calculateTotals();
  const payload = {
    company,
    invoice: {
      ...currentInvoice,
      summary,
      generatedAt: new Date().toISOString()
    },
    client: clients.find((item) => item.id === currentInvoice.clientId) || null,
    branding: templateSettings
  };
  downloadJSON(payload, `${currentInvoice.number || 'invoice'}.json`);
}

function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
