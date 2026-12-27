const supabaseClient = window.supabaseClient;
const form = document.querySelector('#product-form');
const inventory = document.querySelector('#admin-inventory');
const formMessage = document.querySelector('#form-message');
const photoInput = document.querySelector('#product-photo');
const imageUrlInput = document.querySelector('#product-image-url');
const previewWrap = document.querySelector('#image-preview-wrap');
const previewImage = document.querySelector('#image-preview');
const cropModal = document.querySelector('#photo-crop-modal');
const cropStage = document.querySelector('#photo-crop-stage');
const cropImage = document.querySelector('#photo-crop-image');
const cropFrame = document.querySelector('#photo-crop-frame');
const cancelEditButton = document.querySelector('#cancel-edit');
const loginForm = document.querySelector('#login-form');
const loginMessage = document.querySelector('#login-message');
const loginButton = document.querySelector('#login-button');
const loginPanel = document.querySelector('#admin-login-panel');
const adminApp = document.querySelector('#admin-app');
let products = [];
let currentImage = '';
let previewObjectUrl = '';
let cropObjectUrl = '';
let croppedPhotoFile = null;
let cropImageBounds = null;
let cropSelection = null;
let cropDrag = null;
let cropRequestId = 0;

const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function formatPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount)
    : 'Preço não informado';
}

function setMessage(element, message, type = 'success') {
  element.textContent = message;
  element.className = `admin-message${message ? ` is-${type}` : ''}`;
}

function setAdminVisible(isVisible) {
  loginPanel.hidden = isVisible;
  adminApp.hidden = !isVisible;
  if (!isVisible) {
    products = [];
    inventory.innerHTML = '';
  }
}

async function loadProducts() {
  inventory.innerHTML = '<p class="inventory-description">Carregando inventário…</p>';
  const { data, error } = await supabaseClient
    .from('products')
    .select('id, name, category, condition, price, description, image, available, created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  products = data || [];
  renderInventory();
}

function renderInventory() {
  const count = document.querySelector('#inventory-count');
  count.textContent = `${products.length} ${products.length === 1 ? 'item' : 'itens'}`;

  if (!products.length) {
    inventory.innerHTML = '<div class="inventory-empty"><span>⌂</span><strong>Nenhuma máquina cadastrada ainda</strong><p>Use o formulário para adicionar seu primeiro produto.</p></div>';
    return;
  }

  inventory.innerHTML = products.map((product) => {
    const image = product.image ? `<img src="${escapeHTML(product.image)}" alt="">` : '<span class="inventory-no-image">⌂</span>';
    const status = product.available ? 'Publicada' : 'Oculta';
    const statusClass = product.available ? 'is-published' : 'is-hidden';
    return `<article class="inventory-item"><div class="inventory-thumb">${image}</div><div class="inventory-item-copy"><div class="inventory-title-row"><h3>${escapeHTML(product.name)}</h3><span class="inventory-status ${statusClass}">${status}</span></div><p>${escapeHTML(product.category)} · ${escapeHTML(product.condition)}</p><strong>${formatPrice(product.price)}</strong></div><div class="inventory-actions"><button type="button" class="text-button" data-action="edit" data-id="${escapeHTML(product.id)}">Editar</button><button type="button" class="text-button" data-action="toggle" data-id="${escapeHTML(product.id)}">${product.available ? 'Ocultar' : 'Publicar'}</button><button type="button" class="text-button danger-button" data-action="delete" data-id="${escapeHTML(product.id)}">Excluir</button></div></article>`;
  }).join('');
}

function showPreview(source) {
  if (!source) {
    previewWrap.hidden = true;
    previewImage.removeAttribute('src');
    return;
  }
  previewImage.src = source;
  previewWrap.hidden = false;
}

function initializeCrop() {
  const stageWidth = cropStage.clientWidth;
  const stageHeight = cropStage.clientHeight;
  const scale = Math.min(stageWidth / cropImage.naturalWidth, stageHeight / cropImage.naturalHeight);
  const width = cropImage.naturalWidth * scale;
  const height = cropImage.naturalHeight * scale;
  const left = (stageWidth - width) / 2;
  const top = (stageHeight - height) / 2;
  cropImageBounds = { left, top, width, height, scale };
  cropImage.style.width = `${width}px`;
  cropImage.style.height = `${height}px`;
  cropImage.style.left = `${left}px`;
  cropImage.style.top = `${top}px`;

  const size = Math.min(width, height) * 0.9;
  cropSelection = {
    left: left + (width - size) / 2,
    top: top + (height - size) / 2,
    size
  };
  renderCropSelection();
  cropModal.hidden = false;
  document.body.classList.add('crop-modal-open');
  document.querySelector('#close-photo-crop').focus();
}

function renderCropSelection() {
  cropFrame.style.left = `${cropSelection.left}px`;
  cropFrame.style.top = `${cropSelection.top}px`;
  cropFrame.style.width = `${cropSelection.size}px`;
  cropFrame.style.height = `${cropSelection.size}px`;
}

function closeCropModal() {
  cropModal.hidden = true;
  document.body.classList.remove('crop-modal-open');
}

function releasePhotoUrls() {
  if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
  if (cropObjectUrl) URL.revokeObjectURL(cropObjectUrl);
  previewObjectUrl = '';
  cropObjectUrl = '';
}

function clearFormMessage() {
  setMessage(formMessage, '');
}

function resetForm() {
  form.reset();
  document.querySelector('#product-id').value = '';
  document.querySelector('#product-available').checked = true;
  document.querySelector('#form-title').textContent = 'Adicionar máquina';
  document.querySelector('#save-product').innerHTML = 'Adicionar máquina <span>→</span>';
  cancelEditButton.hidden = true;
  currentImage = '';
  croppedPhotoFile = null;
  closeCropModal();
  releasePhotoUrls();
  showPreview('');
  clearFormMessage();
}

function loadProductForEditing(product) {
  document.querySelector('#product-id').value = product.id;
  document.querySelector('#product-name').value = product.name || '';
  document.querySelector('#product-category').value = product.category || '';
  document.querySelector('#product-condition').value = product.condition || '';
  document.querySelector('#product-price').value = product.price ?? '';
  document.querySelector('#product-description').value = product.description || '';
  document.querySelector('#product-available').checked = product.available;
  photoInput.value = '';
  imageUrlInput.value = '';
  croppedPhotoFile = null;
  closeCropModal();
  releasePhotoUrls();
  currentImage = product.image || '';
  showPreview(currentImage);
  document.querySelector('#form-title').textContent = 'Editar máquina';
  document.querySelector('#save-product').innerHTML = 'Salvar alterações <span>→</span>';
  cancelEditButton.hidden = false;
  clearFormMessage();
  document.querySelector('#form-title').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function getStoragePath(imageUrl) {
  if (!imageUrl) return null;
  try {
    const url = new URL(imageUrl);
    const marker = '/storage/v1/object/public/product-images/';
    const markerIndex = url.pathname.indexOf(marker);
    return markerIndex < 0 ? null : decodeURIComponent(url.pathname.slice(markerIndex + marker.length));
  } catch {
    return null;
  }
}

async function removeStoredImage(imageUrl) {
  const path = getStoragePath(imageUrl);
  if (!path) return;
  const { error } = await supabaseClient.storage.from('product-images').remove([path]);
  if (error) console.warn('Não foi possível remover um arquivo antigo:', error.message);
}

async function uploadImage(file) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('A foto deve estar no formato JPEG, PNG ou WebP.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('A foto deve ter no máximo 5 MB.');
  }
  const randomId = window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const extension = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp';
  const path = `${randomId}.${extension}`;
  const { error } = await supabaseClient.storage.from('product-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type
  });
  if (error) throw error;
  const { data } = supabaseClient.storage.from('product-images').getPublicUrl(path);
  return { path, url: data.publicUrl };
}

photoInput.addEventListener('change', () => {
  clearFormMessage();
  const file = photoInput.files?.[0];
  if (!file) return;
  cropRequestId += 1;
  croppedPhotoFile = null;
  closeCropModal();
  releasePhotoUrls();
  showPreview(imageUrlInput.value.trim() || currentImage);
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    photoInput.value = '';
    setMessage(formMessage, 'A foto deve estar no formato JPEG, PNG ou WebP.', 'error');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    photoInput.value = '';
    setMessage(formMessage, 'A foto deve ter no máximo 5 MB.', 'error');
    return;
  }
  cropObjectUrl = URL.createObjectURL(file);
  cropImage.onload = () => {
    cropModal.hidden = false;
    document.body.classList.add('crop-modal-open');
    window.requestAnimationFrame(initializeCrop);
  };
  cropImage.onerror = () => {
    closeCropModal();
    setMessage(formMessage, 'Não foi possível abrir esta imagem. Tente outro arquivo.', 'error');
  };
  cropImage.src = cropObjectUrl;
});

cropFrame.addEventListener('pointerdown', (event) => {
  const stageRect = cropStage.getBoundingClientRect();
  const handle = event.target.closest('[data-handle]');
  cropDrag = {
    pointerX: event.clientX - stageRect.left,
    pointerY: event.clientY - stageRect.top,
    left: cropSelection.left,
    top: cropSelection.top,
    size: cropSelection.size,
    handle: handle?.dataset.handle || ''
  };
  cropFrame.setPointerCapture(event.pointerId);
  event.preventDefault();
});

cropFrame.addEventListener('pointermove', (event) => {
  if (!cropDrag) return;
  const stageRect = cropStage.getBoundingClientRect();
  const pointerX = event.clientX - stageRect.left;
  const pointerY = event.clientY - stageRect.top;
  const deltaX = pointerX - cropDrag.pointerX;
  const deltaY = pointerY - cropDrag.pointerY;
  const bounds = cropImageBounds;

  if (!cropDrag.handle) {
    cropSelection.left = Math.min(
      bounds.left + bounds.width - cropSelection.size,
      Math.max(bounds.left, cropDrag.left + deltaX)
    );
    cropSelection.top = Math.min(
      bounds.top + bounds.height - cropSelection.size,
      Math.max(bounds.top, cropDrag.top + deltaY)
    );
  } else {
    const hasLeft = cropDrag.handle.includes('w');
    const hasTop = cropDrag.handle.includes('n');
    const anchorX = hasLeft ? cropDrag.left + cropDrag.size : cropDrag.left;
    const anchorY = hasTop ? cropDrag.top + cropDrag.size : cropDrag.top;
    const signedX = deltaX * (hasLeft ? -1 : 1);
    const signedY = deltaY * (hasTop ? -1 : 1);
    const sizeChange = Math.abs(signedX) >= Math.abs(signedY) ? signedX : signedY;
    const maxWidth = hasLeft ? anchorX - bounds.left : bounds.left + bounds.width - anchorX;
    const maxHeight = hasTop ? anchorY - bounds.top : bounds.top + bounds.height - anchorY;
    const minSize = Math.min(48, maxWidth, maxHeight);
    cropSelection.size = Math.min(maxWidth, maxHeight, Math.max(minSize, cropDrag.size + sizeChange));
    cropSelection.left = hasLeft ? anchorX - cropSelection.size : anchorX;
    cropSelection.top = hasTop ? anchorY - cropSelection.size : anchorY;
  }
  renderCropSelection();
});

cropFrame.addEventListener('pointerup', () => { cropDrag = null; });
cropFrame.addEventListener('pointercancel', () => { cropDrag = null; });

document.querySelector('#apply-photo-crop').addEventListener('click', async () => {
  const requestId = ++cropRequestId;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1200;
  const context = canvas.getContext('2d');
  if (!context) {
    setMessage(formMessage, 'Não foi possível processar o recorte desta foto.', 'error');
    return;
  }
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  const sourceX = (cropSelection.left - cropImageBounds.left) / cropImageBounds.scale;
  const sourceY = (cropSelection.top - cropImageBounds.top) / cropImageBounds.scale;
  const sourceSize = cropSelection.size / cropImageBounds.scale;
  context.drawImage(cropImage, sourceX, sourceY, sourceSize, sourceSize, 0, 0, canvas.width, canvas.height);

  try {
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error('Não foi possível gerar a foto recortada.'));
      }, 'image/jpeg', 0.9);
    });
    if (requestId !== cropRequestId) return;
    croppedPhotoFile = new File([blob], 'product-photo.jpg', { type: 'image/jpeg' });
    closeCropModal();
    releasePhotoUrls();
    previewObjectUrl = URL.createObjectURL(croppedPhotoFile);
    showPreview(previewObjectUrl);
    setMessage(formMessage, '');
  } catch (error) {
    if (requestId !== cropRequestId) return;
    setMessage(formMessage, error.message || 'Não foi possível processar o recorte desta foto.', 'error');
  }
});

document.querySelector('#cancel-photo-crop').addEventListener('click', () => {
  cropRequestId += 1;
  photoInput.value = '';
  croppedPhotoFile = null;
  closeCropModal();
  cropImage.onload = null;
  cropImage.onerror = null;
  cropImage.removeAttribute('src');
  releasePhotoUrls();
  showPreview(imageUrlInput.value.trim() || currentImage);
  clearFormMessage();
});

document.querySelector('#close-photo-crop').addEventListener('click', () => {
  document.querySelector('#cancel-photo-crop').click();
});

cropModal.addEventListener('click', (event) => {
  if (event.target === cropModal) document.querySelector('#cancel-photo-crop').click();
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !cropModal.hidden) {
    document.querySelector('#cancel-photo-crop').click();
  }
});

imageUrlInput.addEventListener('input', () => {
  const value = imageUrlInput.value.trim();
  if (value && !croppedPhotoFile) showPreview(value);
  else if (!photoInput.files.length) showPreview(currentImage);
});

document.querySelector('#remove-image').addEventListener('click', () => {
  photoInput.value = '';
  imageUrlInput.value = '';
  currentImage = '';
  croppedPhotoFile = null;
  closeCropModal();
  releasePhotoUrls();
  showPreview('');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFormMessage();
  const submitButton = document.querySelector('#save-product');
  const id = document.querySelector('#product-id').value;
  const previousProduct = products.find((product) => product.id === id);
  let newUpload = null;
  let savedToDatabase = false;
  submitButton.disabled = true;
  submitButton.textContent = 'Salvando…';

  try {
    if (photoInput.files?.length && !croppedPhotoFile) {
      throw new Error('Ajuste o recorte da foto antes de salvar.');
    }
    const selectedFile = croppedPhotoFile;
    let image = currentImage || null;
    const imageUrl = imageUrlInput.value.trim();
    if (selectedFile) {
      newUpload = await uploadImage(selectedFile);
      image = newUpload.url;
    } else if (imageUrl) {
      const parsedUrl = new URL(imageUrl);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('O link da foto precisa começar com http:// ou https://.');
      image = parsedUrl.href;
    }

    const payload = {
      name: document.querySelector('#product-name').value.trim(),
      category: document.querySelector('#product-category').value,
      condition: document.querySelector('#product-condition').value,
      price: Number(document.querySelector('#product-price').value),
      description: document.querySelector('#product-description').value.trim(),
      image,
      available: document.querySelector('#product-available').checked
    };

    let result;
    if (id) {
      result = await supabaseClient.from('products').update(payload).eq('id', id).select().single();
    } else {
      result = await supabaseClient.from('products').insert(payload).select().single();
    }
    if (result.error) throw result.error;
    savedToDatabase = true;
    if (previousProduct?.image && previousProduct.image !== image) await removeStoredImage(previousProduct.image);
    await loadProducts();
    resetForm();
    setMessage(formMessage, id ? 'Alterações salvas no banco de dados.' : 'Máquina cadastrada no banco de dados.');
  } catch (error) {
    console.error('Erro ao salvar a máquina:', error);
    if (newUpload && !savedToDatabase) await removeStoredImage(newUpload.url);
    setMessage(formMessage, error.message || 'Não foi possível salvar. Confira sua conexão e tente novamente.', 'error');
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = document.querySelector('#product-id').value
      ? 'Salvar alterações <span>→</span>'
      : 'Adicionar máquina <span>→</span>';
  }
});

cancelEditButton.addEventListener('click', resetForm);

inventory.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;
  const product = products.find((item) => item.id === id);
  if (!product) return;

  if (action === 'edit') {
    loadProductForEditing(product);
    return;
  }

  button.disabled = true;
  try {
    if (action === 'toggle') {
      const { error } = await supabaseClient.from('products').update({ available: !product.available }).eq('id', id);
      if (error) throw error;
      setMessage(formMessage, product.available ? 'Máquina ocultada da vitrine.' : 'Máquina publicada na vitrine.');
    } else if (action === 'delete' && window.confirm(`Excluir “${product.name}” do inventário?`)) {
      const { error } = await supabaseClient.from('products').delete().eq('id', id);
      if (error) throw error;
      await removeStoredImage(product.image);
      if (document.querySelector('#product-id').value === id) resetForm();
      setMessage(formMessage, 'Máquina removida do inventário.');
    }
    await loadProducts();
  } catch (error) {
    console.error('Erro ao atualizar inventário:', error);
    setMessage(formMessage, error.message || 'Não foi possível atualizar o cadastro.', 'error');
  } finally {
    button.disabled = false;
  }
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginButton.disabled = true;
  loginButton.textContent = 'Entrando…';
  setMessage(loginMessage, '');
  try {
    const { error } = await supabaseClient.auth.signInWithPassword({
      email: document.querySelector('#login-email').value.trim(),
      password: document.querySelector('#login-password').value
    });
    if (error) throw error;
    loginForm.reset();
  } catch (error) {
    setMessage(loginMessage, error.message || 'Não foi possível entrar. Confira o e-mail e a senha.', 'error');
  } finally {
    loginButton.disabled = false;
    loginButton.innerHTML = 'Entrar <span>→</span>';
  }
});

document.querySelector('#logout-button').addEventListener('click', async () => {
  const { error } = await supabaseClient.auth.signOut();
  if (error) setMessage(formMessage, error.message, 'error');
});

supabaseClient.auth.onAuthStateChange((_event, session) => {
  setAdminVisible(Boolean(session));
  if (session) {
    setMessage(loginMessage, '');
    window.setTimeout(() => {
      loadProducts().catch((error) => {
        console.error('Erro ao carregar o inventário:', error);
        inventory.innerHTML = '<p class="admin-message is-error">Não foi possível carregar as máquinas. Confira se o arquivo SQL foi executado no Supabase.</p>';
      });
    }, 0);
  }
});
