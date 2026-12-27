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

const shopCarousel = document.querySelector('#shop-banner-carousel');
if (shopCarousel) {
  const slideContainer = shopCarousel.querySelector('.shop-banner-slides');
  const indicatorContainer = shopCarousel.querySelector('.shop-slide-indicators');
  let slides = [...slideContainer.querySelectorAll('.shop-banner-slide')];
  let indicators = [...indicatorContainer.querySelectorAll('[data-slide-to]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeSlide = 0;
  let slideTimer;

  const showSlide = (index) => {
    activeSlide = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const isActive = slideIndex === activeSlide;
      slide.classList.toggle('is-active', isActive);
      slide.setAttribute('aria-hidden', String(!isActive));
      indicators[slideIndex].classList.toggle('is-active', isActive);
      if (isActive) indicators[slideIndex].setAttribute('aria-current', 'true');
      else indicators[slideIndex].removeAttribute('aria-current');
    });
  };

  const loadLocalSlides = async () => {
    const extensions = ['jpg', 'jpeg', 'png', 'webp'];
    const findSlideImage = async (number) => {
      for (const extension of extensions) {
        const src = `assets/images/slide${number}.${extension}`;
        const isAvailable = await new Promise((resolve) => {
          const image = new Image();
          image.onload = () => resolve(true);
          image.onerror = () => resolve(false);
          image.src = src;
        });
        if (isAvailable) return { number, src };
      }
      return null;
    };
    const candidates = Array.from({ length: 10 }, (_, index) => {
      return findSlideImage(index + 1);
    });
    const localSlides = (await Promise.all(candidates)).filter(Boolean);
    if (!localSlides.length) return;

    slideContainer.replaceChildren();
    indicatorContainer.replaceChildren();
    localSlides.forEach(({ number, src }, index) => {
      const slide = document.createElement('figure');
      slide.className = `shop-banner-slide${index === 0 ? ' is-active' : ''}`;
      slide.setAttribute('role', 'group');
      slide.setAttribute('aria-roledescription', 'slide');
      slide.setAttribute('aria-label', `${index + 1} de ${localSlides.length}`);
      slide.setAttribute('aria-hidden', String(index !== 0));

      const image = document.createElement('img');
      image.src = src;
      image.alt = `Eletrodoméstico para venda, foto ${number}`;
      image.loading = 'lazy';
      slide.append(image);

      slideContainer.append(slide);

      const indicator = document.createElement('button');
      indicator.type = 'button';
      indicator.className = index === 0 ? 'is-active' : '';
      indicator.dataset.slideTo = String(index);
      indicator.setAttribute('aria-label', `Mostrar foto ${index + 1}`);
      if (index === 0) indicator.setAttribute('aria-current', 'true');
      indicatorContainer.append(indicator);
    });
    slides = [...slideContainer.querySelectorAll('.shop-banner-slide')];
    indicators = [...indicatorContainer.querySelectorAll('[data-slide-to]')];
    activeSlide = 0;
    showSlide(activeSlide);
    startSlideTimer();
  };

  const stopSlideTimer = () => window.clearInterval(slideTimer);
  const startSlideTimer = () => {
    stopSlideTimer();
    if (reducedMotion.matches || document.hidden || shopCarousel.matches(':hover') || shopCarousel.contains(document.activeElement)) return;
    slideTimer = window.setInterval(() => showSlide(activeSlide + 1), 5000);
  };

  shopCarousel.addEventListener('click', (event) => {
    const stepButton = event.target.closest('[data-slide-step]');
    const indicator = event.target.closest('[data-slide-to]');
    if (stepButton) showSlide(activeSlide + Number(stepButton.dataset.slideStep));
    if (indicator) showSlide(Number(indicator.dataset.slideTo));
    if (stepButton || indicator) startSlideTimer();
  });
  shopCarousel.addEventListener('pointerenter', stopSlideTimer);
  shopCarousel.addEventListener('pointerleave', startSlideTimer);
  shopCarousel.addEventListener('focusin', stopSlideTimer);
  shopCarousel.addEventListener('focusout', (event) => {
    if (!shopCarousel.contains(event.relatedTarget)) startSlideTimer();
  });
  document.addEventListener('visibilitychange', startSlideTimer);
  reducedMotion.addEventListener('change', startSlideTimer);
  loadLocalSlides();
  startSlideTimer();
}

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
