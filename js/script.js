(() => {
  'use strict';

  const CART_KEY = 'luxeBistroCart';
  const WHATSAPP_NUMBER = '212600000000';

  const $  = (sel, parent = document) => parent.querySelector(sel);
  const $$ = (sel, parent = document) => [...parent.querySelectorAll(sel)];
  const formatMAD = (n) => `${n} MAD`;
  const escapeHTML = (str) =>
    String(str).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let cart = loadCart();

  function loadCart() {
    try {
      const data = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {}
  }

  const cartCount = () => cart.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = () => cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  function addToCart(product) {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ ...product, qty: 1 });
    }
    saveCart();
    renderCart();
    bumpCount();
  }

  function changeQty(id, delta) {
    const item = cart.find((i) => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter((i) => i.id !== id);
    saveCart();
    renderCart();
  }

  function removeItem(id) {
    cart = cart.filter((i) => i.id !== id);
    saveCart();
    renderCart();
  }

  function clearCart() {
    cart = [];
    saveCart();
    renderCart();
  }

  const overlay = document.createElement('div');
  overlay.className = 'cart-overlay';

  const drawer = document.createElement('aside');
  drawer.className = 'cart-drawer';
  drawer.setAttribute('aria-label', 'Shopping cart');
  drawer.innerHTML = `
    <div class="cart-header">
      <h3>Your Order</h3>
      <button class="cart-close" type="button" aria-label="Close cart">&times;</button>
    </div>
    <div class="cart-items"></div>
    <div class="cart-footer">
      <div class="cart-total"><span>Total</span><strong>0 MAD</strong></div>
      <button class="btn btn-whatsapp btn-block" type="button" data-cart="order">Order via WhatsApp</button>
      <button class="btn btn-outline btn-block" type="button" data-cart="clear">Clear Cart</button>
    </div>`;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');

  document.body.append(overlay, drawer, toast);

  const itemsBox   = $('.cart-items', drawer);
  const totalBox   = $('.cart-total strong', drawer);
  const countBadge = $('#cart-count');

  function renderCart() {
    if (countBadge) countBadge.textContent = cartCount();
    totalBox.textContent = formatMAD(cartTotal());

    if (cart.length === 0) {
      itemsBox.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🍽️</div>
          <p>Your cart is empty.</p>
        </div>`;
      return;
    }

    itemsBox.innerHTML = cart.map((item) => `
      <div class="cart-item">
        <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}">
        <div class="cart-item-info">
          <h4>${escapeHTML(item.name)}</h4>
          <div class="cart-item-price">${formatMAD(item.price)} × ${item.qty} = ${formatMAD(item.price * item.qty)}</div>
          <div class="qty-controls">
            <button type="button" data-action="minus" data-id="${escapeHTML(item.id)}" aria-label="Decrease quantity">−</button>
            <span>${item.qty}</span>
            <button type="button" data-action="plus" data-id="${escapeHTML(item.id)}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <button class="remove-btn" type="button" data-action="remove" data-id="${escapeHTML(item.id)}" aria-label="Remove item">&times;</button>
      </div>`).join('');
  }

  function openCart() {
    overlay.classList.add('open');
    drawer.classList.add('open');
    document.body.classList.add('no-scroll');
  }

  function closeCart() {
    overlay.classList.remove('open');
    drawer.classList.remove('open');
    document.body.classList.remove('no-scroll');
  }

  function bumpCount() {
    if (!countBadge) return;
    countBadge.classList.remove('bump');
    void countBadge.offsetWidth;
    countBadge.classList.add('bump');
  }

  let toastTimer;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  const cartToggle = $('#cart-toggle');
  if (cartToggle) cartToggle.addEventListener('click', openCart);
  overlay.addEventListener('click', closeCart);
  $('.cart-close', drawer).addEventListener('click', closeCart);

  itemsBox.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === 'plus') changeQty(id, 1);
    if (action === 'minus') changeQty(id, -1);
    if (action === 'remove') removeItem(id);
  });

  drawer.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cart]');
    if (!btn) return;

    if (btn.dataset.cart === 'clear') {
      clearCart();
      showToast('Cart cleared');
    }

    if (btn.dataset.cart === 'order') {
      if (cart.length === 0) {
        showToast('Your cart is empty');
        return;
      }
      const lines = cart.map((i) => `• ${i.qty} × ${i.name} — ${formatMAD(i.price * i.qty)}`);
      const message = `Hello LUXE BISTRO, I would like to order:\n\n${lines.join('\n')}\n\nTotal: ${formatMAD(cartTotal())}`;
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    }
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-to-cart');
    if (!btn) return;

    addToCart({
      id: btn.dataset.id,
      name: btn.dataset.name,
      price: Number(btn.dataset.price),
      image: btn.dataset.image
    });

    showToast(`${btn.dataset.name} added to cart`);

    if (!btn.dataset.label) btn.dataset.label = btn.textContent.trim();
    btn.textContent = 'Added ✓';
    btn.classList.add('added');
    setTimeout(() => {
      btn.textContent = btn.dataset.label;
      btn.classList.remove('added');
    }, 1200);
  });

  window.addEventListener('storage', (e) => {
    if (e.key === CART_KEY) {
      cart = loadCart();
      renderCart();
    }
  });

  const header = $('#header');
  const onScroll = () => {
    if (header) header.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger  = $('#burger');
  const navMenu = $('#nav-menu');

  function setMenu(open) {
    if (!burger || !navMenu) return;
    navMenu.classList.toggle('open', open);
    burger.classList.toggle('active', open);
    burger.setAttribute('aria-expanded', String(open));
  }

  if (burger && navMenu) {
    burger.addEventListener('click', () => setMenu(!navMenu.classList.contains('open')));
    $$('.nav-link', navMenu).forEach((link) =>
      link.addEventListener('click', () => setMenu(false)));
    window.addEventListener('resize', () => {
      if (window.innerWidth > 992) setMenu(false);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCart();
      setMenu(false);
    }
  });

  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('visible'));
  }

  const tabs = $$('.tab-btn');
  if (tabs.length) {
    const setActiveTab = (id) => {
      tabs.forEach((t) => t.classList.toggle('active', t.dataset.target === id));
      const active = tabs.find((t) => t.dataset.target === id);
      if (active) active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = document.getElementById(tab.dataset.target);
        if (!target) return;
        const top = target.getBoundingClientRect().top + window.scrollY - 150;
        window.scrollTo({ top, behavior: 'smooth' });
      });
    });

    if ('IntersectionObserver' in window) {
      const spy = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveTab(entry.target.id);
        });
      }, { rootMargin: '-30% 0px -60% 0px' });
      $$('.menu-category').forEach((section) => spy.observe(section));
    }
  }

  const form = $('#reservation-form');

  if (form) {
    const success = $('#form-success');
    const dateInput = $('#res-date');

    if (dateInput) {
      const now = new Date();
      const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString().split('T')[0];
      dateInput.min = today;
    }

    const showError = (id, message) => {
      const field = $('#' + id);
      const box = $(`[data-error-for="${id}"]`);
      if (field) field.classList.add('invalid');
      if (box) box.textContent = message;
    };

    const clearError = (id) => {
      const field = $('#' + id);
      const box = $(`[data-error-for="${id}"]`);
      if (field) field.classList.remove('invalid');
      if (box) box.textContent = '';
    };

    $$('input, select, textarea', form).forEach((field) => {
      const handler = () => clearError(field.id);
      field.addEventListener('input', handler);
      field.addEventListener('change', handler);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      ['res-name', 'res-phone', 'res-date', 'res-time', 'res-guests'].forEach(clearError);
      let valid = true;

      const name   = $('#res-name').value.trim();
      const phone  = $('#res-phone').value.replace(/[\s.\-()]/g, '');
      const date   = $('#res-date').value;
      const time   = $('#res-time').value;
      const guests = $('#res-guests').value;

      if (name.length < 3) {
        showError('res-name', 'Please enter your full name.');
        valid = false;
      }

      if (!/^(?:\+212|00212|0)[5-7]\d{8}$/.test(phone)) {
        showError('res-phone', 'Enter a valid phone number (e.g. +212 6 12 34 56 78).');
        valid = false;
      }

      if (!date) {
        showError('res-date', 'Please choose a date.');
        valid = false;
      } else if (dateInput.min && date < dateInput.min) {
        showError('res-date', 'The date cannot be in the past.');
        valid = false;
      }

      if (!time) {
        showError('res-time', 'Please choose a time.');
        valid = false;
      } else if (time < '12:00' || time > '22:30') {
        showError('res-time', 'We take reservations from 12:00 to 22:30.');
        valid = false;
      }

      if (!guests) {
        showError('res-guests', 'Please select the number of guests.');
        valid = false;
      }

      if (!valid) {
        const firstInvalid = $('.invalid', form);
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      success.textContent =
        `Thank you, ${name}! Your table for ${guests} on ${date} at ${time} is reserved. We look forward to welcoming you.`;
      success.classList.add('show');
      form.reset();
      setTimeout(() => success.classList.remove('show'), 9000);
    });
  }

  renderCart();
})();