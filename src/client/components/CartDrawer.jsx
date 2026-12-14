import React, { useEffect, useState, useCallback } from 'react';

export default function CartDrawer() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [voucher, setVoucher] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [subtotal, setSubtotal] = useState(0);
  const [total, setTotal] = useState(0);

  const syncHeaderBadge = (count) => {
    document.querySelectorAll('[data-cart-badge]').forEach((el) => {
      el.textContent = count;
    });
    window.dispatchEvent(new CustomEvent('melody:cart-sync', { detail: { count } }));
  };

  const applyCartState = useCallback((data) => {
    if (!data || !data.ok) return;
    const nextItems = Array.isArray(data.items) ? data.items : [];
    setItems(nextItems);
    setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
    setSubtotal(Number(data.subtotal || 0));
    setDiscount(Number(data.discount || 0));
    setTotal(Number(data.total || 0));
    setAppliedVoucher(data.voucher || null);
    if (data.voucher?.code) setVoucher(data.voucher.code);
    syncHeaderBadge(Number(data.count || 0));
  }, []);

  const fetchCart = useCallback(async () => {
    try {
      const res = await fetch('/api/cart', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const data = await res.json();
      applyCartState(data);
    } catch {
      // Ignore transient network errors
    }
  }, [applyCartState]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addProductById = useCallback(
    async (productId, name, quantity = 1, openDrawer = true) => {
      try {
        const res = await fetch('/api/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ productId, quantity }),
        });
        const data = await res.json();
        if (data.ok) {
          applyCartState(data);
          if (openDrawer) setOpen(true);
          if (window.showToast) window.showToast(`Đã thêm "${name}" vào giỏ`, 'success');
        } else if (window.showToast) {
          window.showToast(data.message || 'Không thể thêm vào giỏ', 'error');
        }
      } catch {
        if (window.showToast) window.showToast('Lỗi kết nối máy chủ', 'error');
      }
    },
    [applyCartState]
  );

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      fetchCart();
    };
    const onAdd = (e) => {
      const { product, quantity = 1 } = e.detail || {};
      if (!product || !product.id) return;
      addProductById(product.id, product.name, quantity, true);
    };

    window.addEventListener('melody:open-cart', onOpen);
    window.addEventListener('melody:add-to-cart', onAdd);
    return () => {
      window.removeEventListener('melody:open-cart', onOpen);
      window.removeEventListener('melody:add-to-cart', onAdd);
    };
  }, [addProductById, fetchCart]);

  const updateQty = async (productId, nextQty) => {
    try {
      const res =
        nextQty <= 0
          ? await fetch(`/api/cart/items/${productId}`, {
              method: 'DELETE',
              headers: { Accept: 'application/json' },
            })
          : await fetch(`/api/cart/items/${productId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({ quantity: nextQty }),
            });
      const data = await res.json();
      if (data.ok) applyCartState(data);
    } catch {
      window.showToast?.('Không thể cập nhật giỏ hàng', 'error');
    }
  };

  const applyVoucher = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/cart/voucher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ code: voucher.trim() }),
      });
      const data = await res.json();
      if (data.ok) {
        applyCartState(data);
        window.showToast?.(data.message || 'Áp dụng mã thành công', 'success');
      } else {
        window.showToast?.(data.message || 'Mã giảm giá không hợp lệ', 'error');
      }
    } catch {
      window.showToast?.('Lỗi áp dụng mã giảm giá', 'error');
    }
  };

  const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0) + 'đ';

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <aside className="relative z-10 w-full max-w-md h-full glass-panel border-l border-white/15 flex flex-col bg-obsidian-900/95">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-500/20 text-primary-400 flex items-center justify-center">
              <i className="fas fa-shopping-bag" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-ink-primary text-lg">Giỏ hàng của bạn</h3>
              <p className="text-xs text-ink-secondary">{items.reduce((s, i) => s + i.quantity, 0)} sản phẩm</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-ink-secondary flex items-center justify-center"
          >
            <i className="fas fa-times" />
          </button>
        </div>

        {/* Items + Smart Accessory Suggestions */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-white/5 flex items-center justify-center text-ink-muted text-2xl">
                <i className="fas fa-shopping-cart" />
              </div>
              <p className="text-ink-secondary text-sm">Giỏ hàng đang trống</p>
              <a href="/products" onClick={() => setOpen(false)} className="btn-primary btn-sm">
                Khám phá nhạc cụ
              </a>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex gap-3.5 p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="w-20 h-20 rounded-xl gallery-pedestal p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="gallery-pedestal-img w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <a href={`/product/${item.slug}`} className="text-sm font-semibold text-ink-primary hover:text-primary-400 line-clamp-1">
                    {item.name}
                  </a>
                  <p className="text-xs text-ink-secondary mt-0.5">{item.brand}</p>
                  <p className="text-sm font-bold text-primary-400 mt-1 tnum">{fmt(item.price)}</p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center rounded-lg bg-obsidian-950 border border-white/10">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.quantity - 1)}
                        className="w-7 h-7 text-xs text-ink-secondary hover:text-ink-primary"
                      >
                        -
                      </button>
                      <span className="w-7 text-center text-xs font-semibold text-ink-primary tnum">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.quantity + 1)}
                        className="w-7 h-7 text-xs text-ink-secondary hover:text-ink-primary"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 0)}
                      className="text-xs text-ink-muted hover:text-red-400"
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}

          {/* Smart Accessory Cross-sell (only shown when cart has items) */}
          {items.length > 0 && suggestions.length > 0 && (
            <div className="pt-4 mt-2 border-t border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-primary-400">Phụ kiện khuyên dùng đi kèm</p>
                <a href="/category/phu-kien" onClick={() => setOpen(false)} className="text-[11px] text-ink-muted hover:text-ink-primary">
                  Xem thêm
                </a>
              </div>
              <div className="space-y-2">
                {suggestions.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-obsidian-950/80 border border-white/[0.07] hover:border-primary-500/35 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-lg gallery-pedestal p-1 shrink-0 flex items-center justify-center overflow-hidden">
                      <img src={acc.image_url} alt={acc.name} className="gallery-pedestal-img w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <a href={`/product/${acc.slug}`} className="text-xs font-medium text-ink-primary hover:text-primary-400 line-clamp-1">
                        {acc.name}
                      </a>
                      <p className="text-xs font-mono text-primary-400 mt-0.5 tnum">{fmt(acc.price)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addProductById(acc.id, acc.name, 1, true)}
                      className="h-7 px-2.5 rounded-lg bg-obsidian-800 hover:bg-primary-500 text-ink-primary hover:text-obsidian-950 border border-white/[0.1] hover:border-primary-500 text-[11px] font-medium transition-colors shrink-0"
                    >
                      + Thêm
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-white/10 bg-obsidian-950/80 space-y-4">
            <form onSubmit={applyVoucher} className="flex gap-2">
              <input
                type="text"
                value={voucher}
                onChange={(e) => setVoucher(e.target.value)}
                placeholder="Mã giảm giá (MELODY10)"
                className="form-input py-2 text-xs"
              />
              <button type="submit" className="btn-outline btn-sm shrink-0">
                Áp dụng
              </button>
            </form>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-secondary">
                <span>Tạm tính</span>
                <span className="tnum">{fmt(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Giảm giá {appliedVoucher ? `(${appliedVoucher.code})` : ''}</span>
                  <span className="tnum">-{fmt(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-ink-primary pt-2 border-t border-white/10">
                <span>Tổng cộng</span>
                <span className="text-primary-400 tnum">{fmt(total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <a href="/cart" className="btn-glass text-center">
                Xem giỏ hàng
              </a>
              <a href="/checkout" className="btn-primary text-center">
                Thanh toán
              </a>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
