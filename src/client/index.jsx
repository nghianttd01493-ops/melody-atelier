import React from 'react';
import { createRoot } from 'react-dom/client';
import Hero3DStage from './components/Hero3DStage';
import Product3DViewer from './components/Product3DViewer';
import SoundLabSection from './components/SoundLabSection';
import CartDrawer from './components/CartDrawer';

function mountIsland(id, Component, propsFn) {
  const el = document.getElementById(id);
  if (!el) return;
  const props = propsFn ? propsFn(el) : {};
  createRoot(el).render(<Component {...props} />);
}

document.addEventListener('DOMContentLoaded', () => {
  mountIsland('hero-3d-stage', Hero3DStage, (el) => {
    let currentUser = null;
    try {
      currentUser = JSON.parse(el.dataset.user || 'null');
    } catch {
      currentUser = null;
    }
    return {
      currentUser,
      initialCartCount: Number(el.dataset.cartCount || 0),
    };
  });
  mountIsland('sound-lab-root', SoundLabSection);
  mountIsland('product-3d-viewer', Product3DViewer, (el) => {
    try {
      return { product: JSON.parse(el.dataset.product || '{}') };
    } catch {
      return { product: {} };
    }
  });
  mountIsland('cart-drawer-root', CartDrawer);

  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-cart-product]');
    if (addBtn) {
      e.preventDefault();
      e.stopPropagation();
      try {
        const product = JSON.parse(addBtn.dataset.addCartProduct);
        const qtyInput = document.querySelector('[data-input="quantity"]');
        const quantity = qtyInput ? Math.max(1, parseInt(qtyInput.value, 10) || 1) : 1;
        window.dispatchEvent(new CustomEvent('melody:add-to-cart', { detail: { product, quantity } }));
      } catch {}
    }

    const cartTrigger = e.target.closest('[data-open-cart-drawer]');
    if (cartTrigger) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('melody:open-cart'));
    }
  });
});
