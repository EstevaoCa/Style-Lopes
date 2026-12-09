const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');

if (menuToggle && mainNav) {
  const closeMenu = () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menu');
    mainNav.classList.remove('is-open');
  };

  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Abrir menu' : 'Fechar menu');
    mainNav.classList.toggle('is-open', !isOpen);
  });

  mainNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });
  document.addEventListener('click', (event) => {
    if (!mainNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });
}

const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const productGrid = document.querySelector('#product-grid');

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function showProductMessage(title, description, isError = false) {
  if (!productGrid) return;
  productGrid.innerHTML = `<div class="product-empty${isError ? ' is-error' : ''}"><span class="product-empty-icon">${isError ? '!' : '⌂'}</span><h3>${escapeHTML(title)}</h3><p>${escapeHTML(description)}</p><a class="text-link" href="https://wa.me/5511943488398?text=Ol%C3%A1!%20Quero%20consultar%20as%20m%C3%A1quinas%20dispon%C3%ADveis." target="_blank" rel="noopener">Consultar pelo WhatsApp <span>↗</span></a></div>`;
}

function renderProducts(products) {
  if (!productGrid) return;
  if (!products.length) {
    showProductMessage('Em breve, novas máquinas por aqui', 'Estamos preparando nossa seleção. Fale com a gente para consultar as opções disponíveis.');
    return;
  }

  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  productGrid.innerHTML = products.map((product) => {
    const name = escapeHTML(product.name);
    const description = escapeHTML(product.description);
    const category = escapeHTML(product.category || 'Eletrodoméstico');
    const condition = escapeHTML(product.condition || 'Consulte o estado');
    const amount = Number(product.price);
    const priceLabel = Number.isFinite(amount) ? money.format(amount) : 'Consulte o preço';
    const image = product.image
      ? `<img src="${escapeHTML(product.image)}" alt="${name}" loading="lazy">`
      : '<span class="product-no-image">Foto não disponível</span>';
    const message = encodeURIComponent(`Olá! Tenho interesse na máquina: ${product.name} — ${priceLabel}.`);
    return `<article class="product-card"><div class="product-image">${image}<span class="product-condition">${condition}</span></div><div class="product-info"><span class="product-category">${category}</span><h3>${name}</h3><p class="product-description">${description}</p><strong class="product-price">${priceLabel}</strong><a class="button product-contact" href="https://wa.me/5511943488398?text=${message}" target="_blank" rel="noopener">Tenho interesse <span>↗</span></a></div></article>`;
  }).join('');
}

async function loadProducts() {
  if (!productGrid) return;
  productGrid.innerHTML = '<div class="product-empty"><span class="product-empty-icon">…</span><h3>Carregando máquinas</h3><p>Estamos buscando os anúncios disponíveis.</p></div>';
  try {
    const { data, error } = await window.supabaseClient
      .from('products')
      .select('id, name, category, condition, price, description, image, available, created_at')
      .eq('available', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    renderProducts(data || []);
  } catch (error) {
    console.error('Falha ao carregar máquinas do Supabase:', error);
    showProductMessage('Não foi possível carregar os anúncios', 'Tente novamente mais tarde ou fale com a gente pelo WhatsApp.', true);
  }
}

loadProducts();
