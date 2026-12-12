import React, { useState } from 'react';
import InstrumentSoundTest from './InstrumentSoundTest';
import soundPacks from '../../data/soundPacks.json';
import { playProductQuickPreview } from '../utils/productVisual';

export default function Product3DViewer({ product }) {
  const [playing, setPlaying] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  if (!product) return null;

  const modelType = product.modelType || 'acoustic';
  const pack = product?.slug ? soundPacks?.products?.[product.slug] : null;

  const handleSoundCheck = () => {
    setPlaying(true);
    playProductQuickPreview(pack, modelType);
    setTimeout(() => setPlaying(false), 1300);
  };

  return (
    <div className="space-y-4">
      {/* Studio Photography Showcase */}
      <div className="rounded-2xl overflow-hidden bg-obsidian-850 border border-white/[0.08]">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-obsidian-950 border-b border-white/[0.08]">
          <span className="text-xs text-ink-secondary">Ảnh studio sản phẩm</span>

          <button
            type="button"
            onClick={handleSoundCheck}
            className="h-8 px-3 rounded-lg bg-obsidian-800 hover:bg-primary-500 text-ink-primary hover:text-obsidian-950 border border-white/[0.1] hover:border-primary-500 text-xs font-medium transition-colors duration-150 flex items-center gap-2 cursor-pointer"
          >
            <i className={`fas ${playing ? 'fa-wave-square' : 'fa-volume-up'} text-[11px]`} />
            <span>{playing ? 'Đang phát mẫu' : 'Nghe thử nhanh'}</span>
          </button>
        </div>

        {/* Dark Gallery Pedestal Official Studio Display */}
        <div
          className="relative h-[380px] sm:h-[460px] gallery-pedestal overflow-hidden flex items-center justify-center p-8 sm:p-10 cursor-pointer"
          onClick={() => setIsZoomed(!isZoomed)}
          title="Nhấp để phóng to hoặc thu nhỏ"
        >
          <img
            src={product.image_url}
            alt={product.name}
            className={`gallery-pedestal-img max-h-full max-w-full object-contain transition-transform duration-200 ease-studio ${
              isZoomed ? 'scale-125 z-20 cursor-zoom-out' : 'cursor-zoom-in'
            }`}
          />

          <div className="pointer-events-none absolute bottom-3 right-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-obsidian-950/85 text-xs text-ink-primary">
              <i className={`fas ${isZoomed ? 'fa-magnifying-glass-minus' : 'fa-magnifying-glass-plus'} text-[11px] text-primary-400`} />
              <span>{isZoomed ? 'Thu nhỏ' : 'Phóng to'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Per-Instrument Interactive Sound Test */}
      <InstrumentSoundTest product={product} />
    </div>
  );
}
