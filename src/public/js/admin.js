/**
 * Melody Music - Admin JavaScript
 * Handles: Sidebar toggle, real DB CRUD (inventory, orders, deletes, vouchers), live DB charts
 */

document.addEventListener('DOMContentLoaded', () => {
  // ===== Sidebar Toggle (Mobile) =====
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('admin-sidebar');
  const sidebarOverlay = document.getElementById('sidebar-overlay');

  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => {
      sidebar.classList.toggle('-translate-x-full');
      sidebarOverlay?.classList.toggle('hidden');
    });

    sidebarOverlay?.addEventListener('click', () => {
      sidebar.classList.add('-translate-x-full');
      sidebarOverlay.classList.add('hidden');
    });
  }

  // ===== Select All Checkbox =====
  const selectAll = document.getElementById('select-all');
  if (selectAll) {
    selectAll.addEventListener('change', () => {
      document.querySelectorAll('.row-checkbox').forEach(cb => {
        cb.checked = selectAll.checked;
      });
    });
  }

  // ===== Inline Edit (Inventory — Real DB PATCH) =====
  document.querySelectorAll('.inline-edit-trigger').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const display = trigger.querySelector('.display-value');
      const editor = trigger.querySelector('.edit-value');
      if (display && editor) {
        display.classList.add('hidden');
        editor.classList.remove('hidden');
        const input = editor.querySelector('input');
        if (input) input.focus();
      }
    });
  });

  document.querySelectorAll('.inline-edit-save').forEach(btn => {
    btn.addEventListener('click', async () => {
      const productId = btn.dataset.productId;
      const editor = btn.closest('.edit-value');
      const display = editor?.previousElementSibling || editor?.parentElement.querySelector('.display-value');
      const input = editor?.querySelector('input');
      const qty = Math.max(0, parseInt(input?.value || '0', 10));

      if (!productId) return;

      try {
        const res = await fetch(`/admin/inventory/${productId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ quantity: qty }),
        });
        const data = await res.json();
        if (data.ok) {
          if (display?.querySelector('span')) {
            const badge = display.querySelector('span');
            badge.textContent = data.quantity;
            badge.className = `px-2.5 py-1 rounded-lg text-xs font-bold ${data.lowStock ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`;
          }
          const row = btn.closest('tr');
          const statusCell = row?.lastElementChild;
          if (statusCell) {
            statusCell.innerHTML = data.lowStock
              ? '<span class="badge-warning">Sắp hết</span>'
              : '<span class="badge-success">Đủ hàng</span>';
          }
          editor.classList.add('hidden');
          display.classList.remove('hidden');
          showToast('Đã cập nhật tồn kho vào cơ sở dữ liệu', 'success');
        } else {
          showToast(data.message || 'Cập nhật thất bại', 'error');
        }
      } catch {
        showToast('Lỗi kết nối máy chủ', 'error');
      }
    });
  });

  // ===== Order Status Update (Real DB POST) =====
  document.querySelectorAll('.status-update-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const orderId = btn.dataset.orderId;
      const select = btn.previousElementSibling;
      if (!orderId || !select) return;

      try {
        const res = await fetch(`/admin/orders/${orderId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ status: select.value }),
        });
        const data = await res.json();
        if (data.ok) {
          showToast('Đã cập nhật trạng thái đơn hàng', 'success');
          setTimeout(() => window.location.reload(), 500);
        } else {
          showToast(data.message || 'Không thể cập nhật trạng thái', 'error');
        }
      } catch {
        showToast('Lỗi kết nối máy chủ', 'error');
      }
    });
  });

  // ===== Delete Confirmation (Real DB DELETE) =====
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const itemName = btn.dataset.name || 'mục này';
      const deleteUrl = btn.dataset.deleteUrl;
      if (!confirm(`Bạn có chắc chắn muốn xóa "${itemName}"?`)) return;

      if (!deleteUrl) return;
      try {
        const res = await fetch(deleteUrl, {
          method: 'DELETE',
          headers: { Accept: 'application/json' },
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          showToast('Đã xóa khỏi cơ sở dữ liệu', 'success');
          const row = btn.closest('tr') || btn.closest('.card');
          if (row) {
            row.style.opacity = '0';
            row.style.transform = 'translateX(20px)';
            row.style.transition = 'all 0.25s';
            setTimeout(() => row.remove(), 260);
          }
        } else {
          showToast(data.message || 'Không thể xóa mục này', 'error');
        }
      } catch {
        showToast('Lỗi kết nối máy chủ', 'error');
      }
    });
  });

  // ===== Toggle Voucher Status (Real DB PATCH) =====
  document.querySelectorAll('.voucher-status-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.voucherId;
      if (!id) return;
      try {
        const res = await fetch(`/admin/vouchers/${id}/toggle`, {
          method: 'PATCH',
          headers: { Accept: 'application/json' },
        });
        const data = await res.json();
        if (data.ok) {
          const active = data.status === 'active';
          btn.className = `cursor-pointer voucher-status-btn ${active ? 'badge-success' : 'badge-danger'}`;
          btn.textContent = active ? 'Kích hoạt' : 'Tạm ngưng';
          showToast(active ? 'Đã kích hoạt voucher' : 'Đã tạm ngưng voucher', active ? 'success' : 'info');
        }
      } catch {
        showToast('Không thể đổi trạng thái voucher', 'error');
      }
    });
  });

  // ===== Revenue Bar Chart (Live DB Data) =====
  const revenueChart = document.getElementById('revenue-chart');
  if (revenueChart) {
    let parsed = [];
    try {
      parsed = JSON.parse(revenueChart.dataset.revenue || '[]');
    } catch {}

    const series = parsed.length > 0
      ? parsed
      : [{ label: 'Hôm nay', valueMillions: 0 }];
    const maxVal = Math.max(1, ...series.map((d) => Number(d.valueMillions || 0)));

    revenueChart.innerHTML = `
      <div class="relative pt-4">
        <div class="pointer-events-none absolute inset-x-0 top-4 bottom-8 flex flex-col justify-between">
          <div class="border-b border-dashed border-white/[0.06]"></div>
          <div class="border-b border-dashed border-white/[0.06]"></div>
          <div class="border-b border-dashed border-white/[0.06]"></div>
          <div class="border-b border-white/[0.08]"></div>
        </div>
        <div class="relative flex items-end justify-between gap-4 h-64 px-2">
          ${series.map((item) => {
            const val = Number(item.valueMillions || 0);
            const isPeak = val === maxVal && val > 0;
            const pctHeight = Math.max(4, Math.round((val / maxVal) * 76));
            return `
              <div class="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span class="text-xs font-mono tnum ${isPeak ? 'text-primary-400 font-medium' : 'text-ink-muted'}">${val} tr</span>
                <div class="w-full max-w-[44px] rounded-t-md transition-[background-color] duration-150 ${
                  isPeak ? 'bg-primary-500 hover:bg-primary-400' : 'bg-[#262626] hover:bg-[#333333]'
                }" style="height: ${pctHeight}%"></div>
                <span class="text-xs font-mono ${isPeak ? 'text-ink-primary' : 'text-ink-muted'} mt-1">${item.label}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // ===== Order Status Ranked Breakdown (Live DB Data) =====
  const statusChart = document.getElementById('status-chart');
  if (statusChart) {
    let statuses = [];
    try {
      statuses = JSON.parse(statusChart.dataset.status || '[]');
    } catch {}
    const total = statuses.reduce((s, item) => s + Number(item.count || 0), 0);

    statusChart.innerHTML = `
      <div class="space-y-5 pt-2">
        <div class="flex items-baseline justify-between pb-3 border-b border-white/[0.08]">
          <span class="text-xs text-ink-muted">Tổng đơn trong hệ thống</span>
          <span class="text-2xl font-heading font-medium text-ink-primary tnum">${total}</span>
        </div>
        <div class="space-y-4">
          ${statuses.map(item => {
            const count = Number(item.count || 0);
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return `
              <div class="space-y-1.5">
                <div class="flex items-center justify-between text-sm">
                  <span class="${item.highlight ? 'text-ink-primary font-medium' : 'text-ink-secondary'}">${item.label}</span>
                  <span class="font-mono text-xs tnum ${item.highlight ? 'text-primary-400' : 'text-ink-muted'}">${count} · ${pct}%</span>
                </div>
                <div class="h-1.5 w-full rounded-sm bg-obsidian-950 overflow-hidden">
                  <div class="h-full rounded-sm ${item.highlight ? 'bg-primary-500' : 'bg-[#383838]'}" style="width: ${pct}%"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // ===== Inquiry Status Update (Real DB PATCH) =====
  document.querySelectorAll('.inquiry-status-select').forEach(select => {
    select.addEventListener('change', async () => {
      const id = select.dataset.inquiryId;
      if (!id) return;
      try {
        const res = await fetch(`/admin/inquiries/${id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ status: select.value }),
        });
        const data = await res.json();
        if (data.ok) {
          showToast('Đã cập nhật trạng thái yêu cầu tư vấn', 'success');
        } else {
          showToast(data.message || 'Không thể cập nhật trạng thái', 'error');
        }
      } catch {
        showToast('Lỗi kết nối máy chủ', 'error');
      }
    });
  });

  // ===== Print Invoice =====
  const printBtn = document.getElementById('print-order');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }
});
