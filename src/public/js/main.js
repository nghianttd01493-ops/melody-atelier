/**
 * Melody Music - Main JavaScript
 * Handles: Mobile menu, search, DB-backed cart & favorites, newsletter, flash toasts, modals
 */

document.addEventListener('DOMContentLoaded', () => {
  // ===== Show Server Flash Toast =====
  if (window.__MELODY_FLASH__ && window.__MELODY_FLASH__.message) {
    showToast(window.__MELODY_FLASH__.message, window.__MELODY_FLASH__.type || 'info');
  }

  // ===== User Account Dropdown (Click-Pin + Delayed Close for Smooth Mouse Travel) =====
  document.querySelectorAll('[data-user-dropdown]').forEach((dropdown) => {
    const btn = dropdown.querySelector('[data-user-dropdown-btn]');
    const panel = dropdown.querySelector('[data-user-dropdown-panel]');
    if (!btn || !panel) return;

    let pinned = false;
    let closeTimer = null;

    const showPanel = () => {
      clearTimeout(closeTimer);
      panel.classList.remove('opacity-0', 'invisible', 'pointer-events-none');
      panel.classList.add('opacity-100', 'visible', 'pointer-events-auto');
      btn.setAttribute('aria-expanded', 'true');
    };

    const hidePanel = () => {
      pinned = false;
      panel.classList.add('opacity-0', 'invisible', 'pointer-events-none');
      panel.classList.remove('opacity-100', 'visible', 'pointer-events-auto');
      btn.setAttribute('aria-expanded', 'false');
    };

    dropdown.addEventListener('mouseenter', () => {
      showPanel();
    });

    dropdown.addEventListener('mouseleave', () => {
      if (pinned) return;
      closeTimer = setTimeout(hidePanel, 220);
    });

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pinned) {
        hidePanel();
      } else {
        pinned = true;
        showPanel();
      }
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) hidePanel();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hidePanel();
    });
  });

  // ===== Mobile Search Toggle =====
  const searchToggle = document.getElementById('mobile-search-toggle');
  const mobileSearch = document.getElementById('mobile-search');
  if (searchToggle && mobileSearch) {
    searchToggle.addEventListener('click', () => {
      mobileSearch.classList.toggle('hidden');
      const input = mobileSearch.querySelector('input');
      if (input && !mobileSearch.classList.contains('hidden')) {
        input.focus();
      }
    });
  }

  // ===== Quantity Selector (Product Detail + Cart Page DB Sync) =====
  document.querySelectorAll('.qty-selector').forEach(selector => {
    const minusBtn = selector.querySelector('.qty-minus');
    const plusBtn = selector.querySelector('.qty-plus');
    const input = selector.querySelector('.qty-input');
    const max = parseInt(input?.dataset.max || '99', 10);
    const cartProductId = selector.dataset.cartQtyControl;

    const syncCartPageQty = async (qty) => {
      if (!cartProductId) return;
      try {
        const res = await fetch(`/api/cart/items/${cartProductId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ quantity: qty }),
        });
        if (res.ok) window.location.reload();
      } catch {
        showToast('Không thể cập nhật số lượng', 'error');
      }
    };

    if (minusBtn && plusBtn && input) {
      minusBtn.addEventListener('click', () => {
        const val = parseInt(input.value, 10) || 1;
        if (val > 1) {
          input.value = val - 1;
          input.dispatchEvent(new Event('change'));
        }
      });

      plusBtn.addEventListener('click', () => {
        const val = parseInt(input.value, 10) || 1;
        if (val < max) {
          input.value = val + 1;
          input.dispatchEvent(new Event('change'));
        }
      });

      input.addEventListener('change', () => {
        let val = parseInt(input.value, 10) || 1;
        if (val < 1) val = 1;
        if (val > max) val = max;
        input.value = val;
        if (cartProductId) syncCartPageQty(val);
      });
    }
  });

  // ===== Cart Page Item Remove =====
  document.querySelectorAll('[data-cart-remove]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const productId = btn.dataset.cartRemove;
      if (!productId) return;
      try {
        const res = await fetch(`/api/cart/items/${productId}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' },
        });
        if (res.ok) {
          window.location.reload();
        }
      } catch {
        showToast('Không thể xóa sản phẩm khỏi giỏ', 'error');
      }
    });
  });

  // ===== Quick-Add Accessory on /cart Page =====
  document.querySelectorAll('[data-quick-add-cart]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const productId = Number(btn.dataset.quickAddCart);
      const name = btn.dataset.productName || 'phụ kiện';
      if (!productId) return;
      btn.disabled = true;
      try {
        const res = await fetch('/api/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ productId, quantity: 1 }),
        });
        const data = await res.json();
        if (data.ok) {
          showToast(`Đã thêm "${name}" vào giỏ hàng`, 'success');
          setTimeout(() => window.location.reload(), 300);
        } else {
          showToast(data.message || 'Không thể thêm sản phẩm', 'error');
          btn.disabled = false;
        }
      } catch {
        showToast('Lỗi kết nối máy chủ', 'error');
        btn.disabled = false;
      }
    });
  });

  // ===== Live Search Instant Dropdown =====
  document.querySelectorAll('[data-live-search-wrapper]').forEach(wrapper => {
    const input = wrapper.querySelector('[data-live-search-input]');
    const dropdown = wrapper.querySelector('[data-live-search-dropdown]');
    const spinner = wrapper.querySelector('[data-live-search-spinner]');
    if (!input || !dropdown) return;

    let timer = null;
    let lastQuery = '';

    const hideDropdown = () => dropdown.classList.add('hidden');

    const renderResults = (q, data) => {
      const items = data.items || [];
      if (items.length === 0) {
        dropdown.innerHTML = `
          <div class="p-4 text-center text-xs text-ink-muted">
            Không tìm thấy nhạc cụ phù hợp cho "<span class="text-ink-primary">${escapeHtml(q)}</span>"
          </div>
        `;
      } else {
        const rowsHtml = items.map((item) => `
          <a href="/product/${encodeURIComponent(item.slug)}" class="flex items-center gap-3 px-3.5 py-2.5 hover:bg-white/[0.05] transition-colors border-b border-white/[0.05] last:border-b-0">
            <div class="w-11 h-11 rounded-lg gallery-pedestal p-1 shrink-0 flex items-center justify-center overflow-hidden">
              <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" class="gallery-pedestal-img w-full h-full object-contain" />
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-xs font-medium text-ink-primary truncate">${escapeHtml(item.name)}</p>
              <div class="flex items-center gap-2 mt-0.5 text-[11px] text-ink-muted">
                <span>${escapeHtml(item.brand || item.category || '')}</span>
                <span>·</span>
                <span class="${item.stock > 0 ? 'text-[#6fd4a3]' : 'text-[#f28487]'}">${item.stock > 0 ? 'Còn hàng' : 'Hết hàng'}</span>
              </div>
            </div>
            <span class="text-xs font-mono font-medium text-primary-400 shrink-0 tnum">${formatCurrency(item.price)}</span>
          </a>
        `).join('');

        dropdown.innerHTML = `
          <div class="max-h-80 overflow-y-auto">${rowsHtml}</div>
          <a href="/products?q=${encodeURIComponent(q)}" class="flex items-center justify-between px-4 py-2.5 bg-obsidian-950/90 border-t border-white/[0.08] text-xs text-primary-400 hover:bg-primary-500/10 transition-colors">
            <span>Xem tất cả ${data.total} kết quả cho "${escapeHtml(q)}"</span>
            <i class="fas fa-arrow-right text-[10px]"></i>
          </a>
        `;
      }
      dropdown.classList.remove('hidden');
    };

    const runSearch = async (q) => {
      if (spinner) spinner.classList.remove('hidden');
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(q)}&limit=6`, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (input.value.trim() === q && data.ok) {
          renderResults(q, data);
        }
      } catch {
        // Ignore transient network failures
      } finally {
        if (spinner) spinner.classList.add('hidden');
      }
    };

    input.addEventListener('input', () => {
      const q = input.value.trim();
      clearTimeout(timer);
      if (q.length < 2) {
        lastQuery = '';
        hideDropdown();
        return;
      }
      if (q === lastQuery) return;
      lastQuery = q;
      timer = setTimeout(() => runSearch(q), 220);
    });

    input.addEventListener('focus', () => {
      if (input.value.trim().length >= 2 && dropdown.innerHTML.trim()) {
        dropdown.classList.remove('hidden');
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideDropdown();
    });

    document.addEventListener('click', (e) => {
      if (!wrapper.contains(e.target)) hideDropdown();
    });
  });

  // ===== VietQR Deterministic SVG Renderer =====
  document.querySelectorAll('[data-vietqr-render]').forEach(container => {
    const seedText = container.dataset.vietqrRender || 'MELODY-VIETQR';
    container.innerHTML = buildVietQrSvg(seedText);
  });

  // ===== Checkout VietQR Preview Toggle =====
  const qrCheckoutPreview = document.getElementById('vietqr-checkout-preview');
  const paymentRadios = document.querySelectorAll('input[name="payment_method"]');
  if (qrCheckoutPreview && paymentRadios.length > 0) {
    const syncPaymentPreview = () => {
      const checked = document.querySelector('input[name="payment_method"]:checked');
      if (checked && checked.value === 'bank_qr') {
        qrCheckoutPreview.classList.remove('hidden');
      } else {
        qrCheckoutPreview.classList.add('hidden');
      }
    };
    paymentRadios.forEach(r => r.addEventListener('change', syncPaymentPreview));
    syncPaymentPreview();
  }

  // ===== Order Success VietQR Live Countdown & Confirmation =====
  const qrPanel = document.getElementById('vietqr-payment-panel');
  if (qrPanel && qrPanel.dataset.paid !== '1') {
    const countdownEl = document.getElementById('vietqr-countdown');
    const confirmBtn = document.getElementById('vietqr-confirm-btn');
    let remainingSec = 15 * 60;

    const timerId = setInterval(() => {
      remainingSec = Math.max(0, remainingSec - 1);
      if (countdownEl) {
        const m = String(Math.floor(remainingSec / 60)).padStart(2, '0');
        const s = String(remainingSec % 60).padStart(2, '0');
        countdownEl.textContent = `${m}:${s}`;
      }
      if (remainingSec === 0) clearInterval(timerId);
    }, 1000);

    if (confirmBtn) {
      confirmBtn.addEventListener('click', async () => {
        const orderId = confirmBtn.dataset.orderId;
        if (!orderId) return;
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i><span>Đang kiểm tra giao dịch VietQR...</span>';

        setTimeout(async () => {
          try {
            const res = await fetch(`/orders/${orderId}/confirm-payment`, {
              method: 'POST',
              headers: { Accept: 'application/json' },
            });
            const data = await res.json();
            if (res.ok && data.ok) {
              clearInterval(timerId);
              showToast(data.message || 'Đã xác nhận thanh toán VietQR thành công', 'success');

              const badge = document.getElementById('payment-status-badge');
              if (badge) {
                badge.className = 'mb-3 inline-block badge-success';
                badge.textContent = 'Đã thanh toán VietQR';
              }
              const iconWrap = document.getElementById('payment-icon-wrap');
              const icon = document.getElementById('payment-icon');
              if (iconWrap) iconWrap.className = 'w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center border bg-emerald-500/20 border-emerald-500/40';
              if (icon) icon.className = 'fas text-3xl fa-check text-emerald-400';

              const liveState = document.getElementById('vietqr-live-state');
              if (liveState) {
                liveState.className = 'text-xs font-medium text-emerald-400';
                liveState.textContent = '● Đã nhận thanh toán';
              }
              if (countdownEl?.parentElement) countdownEl.parentElement.remove();

              confirmBtn.outerHTML = `
                <div class="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                  <i class="fas fa-check-circle"></i>
                  <span>Giao dịch VietQR đã được xác nhận thành công. Kỹ thuật viên đang chuẩn bị đàn cho bạn.</span>
                </div>
              `;
            } else {
              showToast(data.message || 'Không thể xác nhận thanh toán', 'error');
              confirmBtn.disabled = false;
              confirmBtn.innerHTML = '<i class="fas fa-shield-check"></i><span>Tôi đã chuyển khoản (Xác nhận ngay)</span>';
            }
          } catch {
            showToast('Lỗi kết nối máy chủ', 'error');
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-shield-check"></i><span>Tôi đã chuyển khoản (Xác nhận ngay)</span>';
          }
        }, 900);
      });
    }
  }

  // ===== Favorite Toggle (Persisted in DB) =====
  document.querySelectorAll('.toggle-favorite').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const productId = btn.dataset.productId;
      if (!productId) return;

      try {
        const res = await fetch('/api/favorites/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ productId: Number(productId) }),
        });
        const data = await res.json();
        if (res.status === 401 && data.loginRequired) {
          showToast(data.message || 'Vui lòng đăng nhập để lưu yêu thích', 'info');
          setTimeout(() => {
            window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
          }, 700);
          return;
        }
        if (data.ok) {
          const icon = btn.querySelector('i');
          if (icon) {
            if (data.favorited) {
              icon.classList.remove('far');
              icon.classList.add('fas', 'text-primary-400');
            } else {
              icon.classList.remove('fas', 'text-primary-400');
              icon.classList.add('far');
            }
          }
          document.querySelectorAll('[data-favorites-badge]').forEach((el) => {
            el.textContent = data.count;
          });
          showToast(data.favorited ? 'Đã lưu vào yêu thích' : 'Đã bỏ khỏi yêu thích', data.favorited ? 'success' : 'info');
        }
      } catch {
        showToast('Không thể cập nhật yêu thích', 'error');
      }
    });
  });

  // ===== Newsletter Form (Persisted in DB) =====
  const newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = newsletterForm.querySelector('input[name="email"]');
      const email = emailInput?.value?.trim();
      if (!email) return;
      try {
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (data.ok) {
          showToast(data.message || 'Đăng ký thành công — mã giảm giá: WELCOME500K', 'success');
          if (emailInput) emailInput.value = '';
        } else {
          showToast(data.message || 'Đăng ký không thành công', 'error');
        }
      } catch {
        showToast('Lỗi kết nối máy chủ', 'error');
      }
    });
  }

  // ===== Password Toggle =====
  document.querySelectorAll('.password-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.closest('.relative').querySelector('input');
      const icon = btn.querySelector('i');
      if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
      } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
      }
    });
  });

  // ===== Tab Navigation =====
  document.querySelectorAll('[data-tab-target]').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tabTarget;
      const group = tab.closest('[data-tab-group]');
      
      if (group) {
        group.querySelectorAll('[data-tab-target]').forEach(t => {
          t.classList.remove('border-primary-500', 'text-primary-500');
          t.classList.add('border-transparent', 'text-dark-400');
        });
        tab.classList.add('border-primary-500', 'text-primary-500');
        tab.classList.remove('border-transparent', 'text-dark-400');
      }

      document.querySelectorAll('[data-tab-content]').forEach(content => {
        content.classList.add('hidden');
      });
      const targetContent = document.querySelector(`[data-tab-content="${target}"]`);
      if (targetContent) {
        targetContent.classList.remove('hidden');
      }
    });
  });

  // ===== Accordion =====
  document.querySelectorAll('.accordion-toggle').forEach(toggle => {
    toggle.addEventListener('click', () => {
      const content = toggle.nextElementSibling;
      const icon = toggle.querySelector('.accordion-icon');
      
      if (content.classList.contains('hidden')) {
        content.classList.remove('hidden');
        if (icon) icon.style.transform = 'rotate(180deg)';
      } else {
        content.classList.add('hidden');
        if (icon) icon.style.transform = 'rotate(0deg)';
      }
    });
  });

  // ===== Copy to Clipboard =====
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.copy;
      navigator.clipboard.writeText(text).then(() => {
        showToast('Đã sao chép', 'success');
      });
    });
  });

  // ===== Form Validation =====
  document.querySelectorAll('form[data-validate]').forEach(form => {
    form.addEventListener('submit', (e) => {
      let isValid = true;
      
      form.querySelectorAll('[required]').forEach(input => {
        if (input.type === 'checkbox' ? !input.checked : !input.value.trim()) {
          isValid = false;
          input.classList.add('border-red-500', 'ring-red-200');
        } else {
          input.classList.remove('border-red-500', 'ring-red-200');
        }
      });

      if (!isValid) {
        e.preventDefault();
        showToast('Vui lòng điền đầy đủ thông tin', 'error');
      }
    });
  });

  // ===== Image Zoom (Product Detail) =====
  const zoomContainer = document.querySelector('.image-zoom-container');
  if (zoomContainer) {
    const img = zoomContainer.querySelector('img');
    zoomContainer.addEventListener('mousemove', (e) => {
      const rect = zoomContainer.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      img.style.transformOrigin = `${x}% ${y}%`;
      img.style.transform = 'scale(1.5)';
    });
    zoomContainer.addEventListener('mouseleave', () => {
      img.style.transform = 'scale(1)';
    });
  }

  // ===== Editorial Category Hover Preview (Cursor-Tracking + Velocity Tilt) =====
  const previewCard = document.getElementById('category-editorial-preview');
  const previewImg = document.getElementById('category-preview-img');
  const previewCaption = document.getElementById('category-preview-caption');
  const previewIdx = document.getElementById('category-preview-idx');
  const catList = document.getElementById('editorial-category-list');

  if (previewCard && previewImg && catList && window.matchMedia('(hover: hover)').matches) {
    let targetX = 0;
    let targetY = 0;
    let currX = 0;
    let currY = 0;
    let currRot = -2.5;
    let visible = false;
    let rafId = null;

    const animatePreview = () => {
      const dx = targetX - currX;
      currX += dx * 0.16;
      currY += (targetY - currY) * 0.16;
      const targetRot = Math.max(-6, Math.min(6, dx * 0.18 - 2));
      currRot += (targetRot - currRot) * 0.14;
      previewCard.style.transform = `translate3d(${currX}px, ${currY}px, 0) rotate(${currRot.toFixed(2)}deg)`;
      if (visible || Math.abs(dx) > 0.3) {
        rafId = requestAnimationFrame(animatePreview);
      } else {
        rafId = null;
      }
    };

    const rows = catList.querySelectorAll('[data-category-preview]');
    rows.forEach((row) => {
      row.addEventListener('mouseenter', (e) => {
        const src = row.dataset.previewImg;
        const cap = row.dataset.previewCaption || '';
        const idx = row.dataset.previewIndex || '';
        if (src && previewImg.getAttribute('src') !== src) {
          previewImg.setAttribute('src', src);
          previewImg.setAttribute('alt', cap);
        }
        if (previewCaption) previewCaption.textContent = cap;
        if (previewIdx) previewIdx.textContent = idx;

        targetX = e.clientX + 28;
        targetY = e.clientY - 140;
        if (!visible) {
          currX = targetX;
          currY = targetY;
        }
        visible = true;
        previewCard.style.opacity = '1';
        if (!rafId) rafId = requestAnimationFrame(animatePreview);
      });

      row.addEventListener('mousemove', (e) => {
        const maxX = window.innerWidth - 268;
        targetX = Math.min(maxX, e.clientX + 28);
        targetY = Math.max(84, Math.min(window.innerHeight - 340, e.clientY - 140));
      });
    });

    catList.addEventListener('mouseleave', () => {
      visible = false;
      previewCard.style.opacity = '0';
    });
  }

  // ===== Smooth scroll to anchors =====
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
});

// ===== Toast Notification (Quiet Obsidian Surface) =====
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  const dotColor = {
    success: 'bg-[#4cc38a]',
    error: 'bg-[#e5484d]',
    info: 'bg-primary-400',
    warning: 'bg-primary-400'
  }[type] || 'bg-primary-400';

  const cleanMsg = String(message || '').replace(/!+$/, '');
  toast.className = 'fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-lg bg-[#161616] border border-white/[0.12] text-[#f4f1ea] text-sm font-normal shadow-elevated transform transition-[transform,opacity] duration-200 ease-studio translate-y-2 opacity-0';
  toast.innerHTML = `<span class="w-2 h-2 rounded-full shrink-0 ${dotColor}"></span><span>${cleanMsg}</span>`;

  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');
  });

  setTimeout(() => {
    toast.classList.remove('translate-y-0', 'opacity-100');
    toast.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => toast.remove(), 220);
  }, 2800);
}

// ===== Modal Functions =====
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
  }
}

// ===== Format Currency Helper =====
function formatCurrency(amount) {
  return new Intl.NumberFormat('vi-VN').format(Number(amount) || 0) + 'đ';
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ===== Deterministic Offline VietQR Matrix SVG Generator (25x25) =====
function buildVietQrSvg(seedText) {
  const size = 25;
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const nextBit = () => {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    return (hash >>> 0) % 2 === 1;
  };

  const grid = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (row0, col0) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = row0 + r;
        const cc = col0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          grid[rr][cc] = false;
        } else if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
          grid[rr][cc] = true;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment pattern at (16, 16)
  for (let r = 16; r <= 20; r += 1) {
    for (let c = 16; c <= 20; c += 1) {
      reserved[r][c] = true;
      grid[r][c] = r === 16 || r === 20 || c === 16 || c === 20 || (r === 18 && c === 18);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Center emblem reserve (10..14)
  for (let r = 10; r <= 14; r += 1) {
    for (let c = 10; c <= 14; c += 1) {
      reserved[r][c] = true;
      grid[r][c] = false;
    }
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (!reserved[r][c]) grid[r][c] = nextBit();
    }
  }

  let rects = '';
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c]) {
        rects += `<rect x="${c + 1}" y="${r + 1}" width="1" height="1" rx="0.16" fill="#0d0d0c" />`;
      }
    }
  }

  return `
    <svg viewBox="0 0 ${size + 2} ${size + 2}" class="w-full h-full" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mã VietQR thanh toán">
      <rect width="${size + 2}" height="${size + 2}" fill="#f7f4ec" rx="1.2" />
      ${rects}
      <rect x="10.8" y="10.8" width="5.4" height="5.4" rx="1" fill="#0d0d0c" stroke="#eab308" stroke-width="0.45" />
      <text x="13.5" y="14.55" text-anchor="middle" fill="#eab308" font-size="3.1" font-family="Georgia, serif" font-weight="600">M</text>
    </svg>
  `;
}
