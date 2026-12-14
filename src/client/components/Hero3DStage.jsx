import React, { useState, useEffect, useRef, useCallback } from 'react';
import InstrumentScene from '../three/InstrumentScene';
import { soundEngine } from '../audio/soundEngine';

// Flagship 4-Guitar Lineup — Each wired to its own distinct real 3D GLB model in assetRegistry.json
// Cart & Catalog continue using official 2D studioImage photos (/images/instruments/...)
const FLAGSHIP_GUITARS = [
  {
    id: 6,
    slug: 'gibson-les-paul-standard-50s',
    brandWatermark: 'GIBSON',
    brand: 'Gibson',
    shortLabel: "Les Paul '50s",
    titleLines: ['Gibson', 'Les Paul', "Standard '50s"],
    finishName: 'Heritage Cherry Sunburst',
    rating: 5.0,
    reviewCount: 37,
    price: '58.900.000đ',
    priceRaw: 58900000,
    heroImage: '/images/hero-guitars/gibson-lp50s.png',
    studioImage: '/images/instruments/gibson-lp50s.jpg',
    assetId: 'gibson-les-paul',
    modelType: 'electric',
    modelScale: 2.26,
    soundChord: 'Em9',
    shortDesc:
      'Chế tác thủ công tại USA với thân Mahogany nguyên khối, mặt Maple vân hổ AA cùng cặp pickup Burstbucker 1 & 2 giàu nội lực.',
    specs: [
      { label: 'Xuất xứ', value: 'Made in USA (Nashville)' },
      { label: 'Thân đàn', value: 'Solid Mahogany / AA Figured Maple Top' },
      { label: 'Cần đàn', value: "Vintage '50s Mahogany, Rosewood Fingerboard" },
      { label: 'Pickup', value: 'Burstbucker 1 (Neck) & Burstbucker 2 (Bridge)' },
      { label: 'Ngựa đàn', value: 'ABR-1 Tune-O-Matic & Aluminum Stop Bar' },
      { label: 'Lớp sơn', value: 'Gloss Nitrocellulose — Heritage Cherry Sunburst' },
    ],
  },
  {
    id: 2,
    slug: 'fender-player-stratocaster',
    brandWatermark: 'FENDER',
    brand: 'Fender',
    shortLabel: 'Stratocaster',
    titleLines: ['Fender', 'Player', 'Stratocaster'],
    finishName: '3-Color Sunburst',
    rating: 4.9,
    reviewCount: 64,
    price: '18.500.000đ',
    priceRaw: 18500000,
    heroImage: '/images/hero-guitars/fender-strat.png',
    studioImage: '/images/instruments/fender-strat.jpg',
    assetId: 'fender-stratocaster',
    modelType: 'electric',
    modelScale: 2.24,
    soundChord: 'Cmaj7',
    shortDesc:
      'Biểu tượng guitar điện với thân gỗ Alder, cần đàn Modern C mượt mà và bộ 3 pickup Player Series Alnico 5 sắc nét.',
    specs: [
      { label: 'Dáng đàn', value: 'Stratocaster Solid Body' },
      { label: 'Thân đàn', value: 'Alder — Gloss Polyester' },
      { label: 'Cần đàn', value: 'Maple Modern "C", 22 Medium Jumbo Frets' },
      { label: 'Pickup', value: '3x Player Series Alnico 5 Single-Coil' },
      { label: 'Ngựa đàn', value: '2-Point Synchronized Tremolo' },
      { label: 'Màu sắc', value: '3-Color Sunburst' },
    ],
  },
  {
    id: 7,
    slug: 'taylor-214ce',
    brandWatermark: 'TAYLOR',
    brand: 'Taylor',
    shortLabel: 'Taylor 214ce',
    titleLines: ['Taylor', '214ce', 'Grand Auditorium'],
    finishName: 'Natural Sitka Spruce',
    rating: 4.9,
    reviewCount: 53,
    price: '24.500.000đ',
    priceRaw: 24500000,
    heroImage: '/images/hero-guitars/taylor-214ce.png',
    studioImage: '/images/instruments/taylor-214ce.jpg',
    assetId: 'taylor-214ce',
    modelType: 'acoustic',
    modelScale: 2.3,
    soundChord: 'G6',
    shortDesc:
      'Dáng khuyết Grand Auditorium thanh lịch với mặt gỗ Sitka Spruce nguyên tấm, lưng hông Rosewood và hệ thống EQ ES2 sân khấu.',
    specs: [
      { label: 'Dáng đàn', value: 'Grand Auditorium Cutaway' },
      { label: 'Mặt đàn', value: 'Solid Sitka Spruce' },
      { label: 'Lưng & Hông', value: 'Layered Indian Rosewood' },
      { label: 'Hệ thống EQ', value: 'Taylor Expression System 2 (ES2)' },
      { label: 'Phím đàn', value: 'West African Crelicam Ebony' },
      { label: 'Phụ kiện', value: 'Taylor Structured Gig Bag' },
    ],
  },
  {
    id: 1,
    slug: 'yamaha-f310-acoustic-guitar',
    brandWatermark: 'YAMAHA',
    brand: 'Yamaha',
    shortLabel: 'Yamaha F310',
    titleLines: ['Yamaha', 'F310', 'Acoustic Classic'],
    finishName: 'Natural Gloss',
    rating: 4.8,
    reviewCount: 128,
    price: '3.590.000đ',
    priceRaw: 3590000,
    heroImage: '/images/hero-guitars/yamaha-f310.png',
    studioImage: '/images/instruments/yamaha-f310.jpg',
    assetId: 'yamaha-f310',
    modelType: 'acoustic',
    modelScale: 2.3,
    soundChord: 'Am9',
    shortDesc:
      'Đàn guitar acoustic dáng Dreadnought dây thép với mặt gỗ Spruce chọn lọc mang dải âm cân bằng, vang ấm và dễ bấm.',
    specs: [
      { label: 'Loại đàn', value: 'Acoustic Dreadnought 6 dây thép' },
      { label: 'Mặt đàn', value: 'Spruce chọn lọc' },
      { label: 'Hông & Lưng', value: 'Meranti tự nhiên' },
      { label: 'Cần & Phím', value: 'Nato / Rosewood' },
      { label: 'Scale Length', value: '634 mm (25")' },
      { label: 'Hoàn thiện', value: 'Natural Gloss' },
    ],
  },
];

export default function Hero3DStage({ currentUser = null, initialCartCount = 0 }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [viewMode, setViewMode] = useState('3d'); // Default to real-time 360° interactive 3D showcase
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSpecsOpen, setIsSpecsOpen] = useState(false);
  const [isAuthMenuOpen, setIsAuthMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(Number(initialCartCount) || 0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isDragging3D, setIsDragging3D] = useState(false);
  const [eqTick, setEqTick] = useState(0);

  const playTimerRef = useRef(null);
  const eqIntervalRef = useRef(null);
  const turntableArcRef = useRef(null);
  const authCloseTimerRef = useRef(null);

  const total = FLAGSHIP_GUITARS.length;
  const current = FLAGSHIP_GUITARS[activeIdx];
  const prevIdx = (activeIdx - 1 + total) % total;
  const nextIdx = (activeIdx + 1) % total;
  const prevGuitar = FLAGSHIP_GUITARS[prevIdx];
  const nextGuitar = FLAGSHIP_GUITARS[nextIdx];

  // Sync segmented brass-yellow turntable ring rotation with 3D guitar Y angle (zero React re-renders)
  const handleRotateY = useCallback((radians) => {
    if (turntableArcRef.current) {
      const deg = (radians * 180) / Math.PI;
      turntableArcRef.current.setAttribute('transform', `rotate(${deg.toFixed(2)})`);
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (playTimerRef.current) clearTimeout(playTimerRef.current);
    if (eqIntervalRef.current) clearInterval(eqIntervalRef.current);
    playTimerRef.current = null;
    eqIntervalRef.current = null;
    setIsPlaying(false);
  }, []);

  const handleSelectGuitar = useCallback(
    (idx) => {
      stopAudio();
      setActiveIdx((idx + total) % total);
      setIsFavorited(false);
      setIsDragging3D(false);
    },
    [stopAudio, total]
  );

  // Scroll detection for sticky header
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 140);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Keyboard arrows & Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        setIsSpecsOpen(false);
      } else if (!isMenuOpen && !isSpecsOpen && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        if (e.key === 'ArrowRight') handleSelectGuitar(activeIdx + 1);
        if (e.key === 'ArrowLeft') handleSelectGuitar(activeIdx - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, handleSelectGuitar, isMenuOpen, isSpecsOpen]);

  // Cart badge sync & click-outside auth dropdown
  useEffect(() => {
    const onCartSync = (e) => {
      if (e.detail && typeof e.detail.count === 'number') {
        setCartCount(e.detail.count);
      }
    };
    const onDocClick = (e) => {
      if (!e.target.closest?.('[data-hero-auth-menu]')) {
        setIsAuthMenuOpen(false);
      }
    };
    window.addEventListener('melody:cart-sync', onCartSync);
    document.addEventListener('click', onDocClick);
    return () => {
      window.removeEventListener('melody:cart-sync', onCartSync);
      document.removeEventListener('click', onDocClick);
      if (authCloseTimerRef.current) clearTimeout(authCloseTimerRef.current);
      stopAudio();
    };
  }, [stopAudio]);

  const renderAuthControl = () => {
    const handleMouseEnter = () => {
      if (authCloseTimerRef.current) clearTimeout(authCloseTimerRef.current);
    };
    const handleMouseLeave = () => {
      authCloseTimerRef.current = setTimeout(() => setIsAuthMenuOpen(false), 240);
    };

    if (currentUser) {
      const initial = (currentUser.name || 'U').charAt(0).toUpperCase();
      return (
        <div
          className="relative"
          data-hero-auth-menu="true"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsAuthMenuOpen((v) => !v);
            }}
            className="h-9 px-2.5 rounded-lg border border-white/[0.1] bg-[#161513]/80 hover:border-primary-500/50 flex items-center gap-2 text-ink-primary transition-colors cursor-pointer"
          >
            <span className="w-6 h-6 rounded bg-obsidian-800 border border-white/[0.12] text-primary-400 flex items-center justify-center text-xs font-medium">
              {initial}
            </span>
            <span className="hidden sm:inline text-xs font-medium text-ink-primary max-w-[110px] truncate">
              {currentUser.name}
            </span>
            <i className="fas fa-chevron-down text-[10px] text-ink-muted" />
          </button>

          {isAuthMenuOpen && (
            <div className="absolute right-0 top-full pt-2 w-56 z-50">
              <div className="rounded-xl bg-[#161513] border border-white/[0.12] py-2 shadow-elevated text-left">
                <div className="px-4 py-2.5 border-b border-white/[0.08]">
                  <p className="font-medium text-sm text-ink-primary truncate">{currentUser.name}</p>
                  <p className="text-xs text-ink-muted truncate mt-0.5">{currentUser.email}</p>
                </div>
                <a href="/profile" className="flex items-center gap-2.5 px-4 py-2 text-sm text-ink-secondary hover:bg-white/[0.06] hover:text-ink-primary transition-colors">
                  <i className="fas fa-user w-4 text-center text-xs text-ink-muted" />
                  <span>Tài khoản</span>
                </a>
                <a href="/orders" className="flex items-center gap-2.5 px-4 py-2 text-sm text-ink-secondary hover:bg-white/[0.06] hover:text-ink-primary transition-colors">
                  <i className="fas fa-box w-4 text-center text-xs text-ink-muted" />
                  <span>Đơn hàng</span>
                </a>
                <a href="/favorites" className="flex items-center gap-2.5 px-4 py-2 text-sm text-ink-secondary hover:bg-white/[0.06] hover:text-ink-primary transition-colors">
                  <i className="fas fa-heart w-4 text-center text-xs text-ink-muted" />
                  <span>Yêu thích</span>
                </a>
                {(currentUser.role === 'admin' || currentUser.role === 'staff') && (
                  <a href="/admin" className="flex items-center gap-2.5 px-4 py-2 text-sm text-primary-400 hover:bg-white/[0.06] transition-colors">
                    <i className="fas fa-gauge-high w-4 text-center text-xs" />
                    <span>Trang quản trị</span>
                  </a>
                )}
                <div className="border-t border-white/[0.08] mt-1 pt-1">
                  <a href="/logout" className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#f28487] hover:bg-[#e5484d]/10 transition-colors">
                    <i className="fas fa-sign-out-alt w-4 text-center text-xs" />
                    <span>Đăng xuất</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        className="relative"
        data-hero-auth-menu="true"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsAuthMenuOpen((v) => !v);
          }}
          className="h-9 px-3.5 rounded-lg bg-primary-500 hover:bg-primary-400 text-obsidian-950 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <i className="fas fa-user text-[11px]" />
          <span>Đăng nhập</span>
          <i className="fas fa-chevron-down text-[10px] opacity-80" />
        </button>

        {isAuthMenuOpen && (
          <div className="absolute right-0 top-full pt-2 w-56 z-50">
            <div className="rounded-xl bg-[#161513] border border-white/[0.12] py-2 shadow-elevated text-left">
              <a
                href="/login"
                className="flex items-start gap-3 px-4 py-2.5 text-sm text-ink-primary hover:bg-white/[0.06] transition-colors"
              >
                <i className="fas fa-sign-in-alt w-4 text-center text-primary-400 mt-0.5" />
                <div>
                  <p className="font-medium text-sm text-ink-primary leading-tight">Đăng nhập</p>
                  <p className="text-[11px] text-ink-muted mt-0.5">Đã có tài khoản thành viên</p>
                </div>
              </a>
              <div className="border-t border-white/[0.08] my-1" />
              <a
                href="/register"
                className="flex items-start gap-3 px-4 py-2.5 text-sm text-ink-primary hover:bg-white/[0.06] transition-colors"
              >
                <i className="fas fa-user-plus w-4 text-center text-primary-400 mt-0.5" />
                <div>
                  <p className="font-medium text-sm text-ink-primary leading-tight">Đăng ký</p>
                  <p className="text-[11px] text-ink-muted mt-0.5">Tạo tài khoản mới miễn phí</p>
                </div>
              </a>
            </div>
          </div>
        )}
      </div>
    );
  };

  const handleToggleAudio = () => {
    if (isPlaying) {
      stopAudio();
      return;
    }
    setIsPlaying(true);
    soundEngine.playGuitarStrum(current.soundChord);

    let step = 0;
    const progression = [current.soundChord, 'G6', 'Am9', 'Cmaj7'];
    eqIntervalRef.current = setInterval(() => {
      step += 1;
      setEqTick(step);
      if (step % 14 === 0 && step < 48) {
        soundEngine.playGuitarStrum(progression[(step / 14) % progression.length]);
      }
    }, 140);

    playTimerRef.current = setTimeout(() => {
      stopAudio();
    }, 6800);
  };

  // Cart ALWAYS receives official 2D studioImage photo (never 3D)
  const handleAddToCart = () => {
    const product = {
      id: current.id,
      name: current.titleLines.join(' '),
      brand: current.brand,
      price: current.priceRaw,
      image_url: current.studioImage,
      slug: current.slug,
    };
    window.dispatchEvent(new CustomEvent('melody:add-to-cart', { detail: { product, quantity: 1 } }));
    window.dispatchEvent(new CustomEvent('melody:open-cart'));
  };

  const handleToggleFavorite = () => {
    const next = !isFavorited;
    setIsFavorited(next);
    if (window.showToast) {
      window.showToast(next ? `Đã lưu ${current.titleLines.join(' ')} vào yêu thích` : 'Đã bỏ khỏi yêu thích', next ? 'success' : 'info');
    }
  };

  return (
    <section className="relative w-full min-h-screen bg-[#0a0a09] text-ink-primary overflow-hidden flex flex-col justify-between select-none">
      {/* STICKY SCROLLED HEADER */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-[opacity,transform] duration-200 ease-studio ${
          isScrolled
            ? 'bg-obsidian-950/95 backdrop-blur-md border-b border-white/[0.08] h-16 flex items-center opacity-100 translate-y-0'
            : 'opacity-0 -translate-y-2 pointer-events-none h-16 flex items-center'
        }`}
      >
        <div className="container flex items-center justify-between gap-4">
          <a href="/" className="font-serif tracking-[0.24em] text-sm font-medium text-primary-400 hover:text-ink-primary transition-colors">
            MELODY • ATELIER
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm text-ink-secondary">
            <a href="/products" className="hover:text-ink-primary transition-colors">Bộ sưu tập</a>
            <a href="#editorial-categories" className="hover:text-ink-primary transition-colors">Danh mục</a>
            <a href="#sound-lab-root" className="hover:text-ink-primary transition-colors">Phòng thử âm</a>
            <a href="/contact" className="hover:text-ink-primary transition-colors">Showroom</a>
          </nav>

          <div className="flex items-center gap-3">
            <a href="/products" className="text-ink-secondary hover:text-ink-primary transition-colors" aria-label="Tìm kiếm">
              <i className="fas fa-search text-xs" />
            </a>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('melody:open-cart'))}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 border border-white/[0.1] text-sm text-ink-primary transition-colors cursor-pointer"
            >
              <i className="fas fa-shopping-bag text-xs text-primary-400" />
              <span className="font-mono text-xs text-primary-400 tnum">{cartCount}</span>
            </button>
            {renderAuthControl()}
          </div>
        </div>
      </header>

      {/* BACKGROUND AMBIENT RADIAL STUDIO SPOTLIGHT (Warm Brass-Gold on True Black) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 56% 62% at 45% 46%, rgba(234, 179, 8, 0.20) 0%, rgba(161, 98, 7, 0.08) 42%, rgba(10, 10, 9, 0.96) 78%)',
        }}
      />

      {/* MONUMENTAL DYNAMIC BRAND WATERMARK BEHIND 3D GUITAR */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <span
          key={current.brandWatermark}
          className="font-serif font-medium text-[24vw] lg:text-[260px] tracking-[-0.04em] leading-none text-[#f4f1ea]/[0.05] -translate-y-8 -translate-x-6 whitespace-nowrap transition-opacity duration-500"
        >
          {current.brandWatermark}
        </span>
      </div>

      {/* PERSPECTIVE STUDIO STAGE FLOOR */}
      <div
        aria-hidden="true"
        className="stage-floor-perspective pointer-events-none absolute inset-x-0 bottom-0 h-[35vh] min-h-[220px] z-0"
      >
        <div className="stage-floor-plane w-[160%] -ml-[30%] h-[520px] border-t border-primary-500/20" />
      </div>

      {/* TOP NAVIGATION BAR */}
      <div className="relative z-30 container pt-6 sm:pt-7 pb-2 flex items-center justify-between gap-4">
        <a href="/" className="font-serif tracking-[0.26em] text-sm sm:text-base font-medium text-primary-400 hover:text-ink-primary transition-colors">
          MELODY • ATELIER
        </a>

        <div className="flex items-center gap-6 sm:gap-8">
          <nav className="hidden lg:flex items-center gap-7 text-xs font-medium text-ink-secondary">
            <a href="/products" className="hover:text-primary-400 transition-colors">Bộ sưu tập</a>
            <a href="#editorial-categories" className="hover:text-primary-400 transition-colors">Danh mục</a>
            <a href="#sound-lab-root" className="hover:text-primary-400 transition-colors">Phòng thử âm</a>
            <a href="/contact" className="hover:text-primary-400 transition-colors">Showroom</a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="/products"
              className="w-9 h-9 rounded-lg border border-white/[0.1] bg-[#161513]/80 hover:border-primary-500/50 text-ink-secondary hover:text-ink-primary flex items-center justify-center transition-colors"
              aria-label="Tìm kiếm nhạc cụ"
            >
              <i className="fas fa-search text-xs" />
            </a>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('melody:open-cart'))}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-white/[0.1] bg-[#161513]/80 hover:border-primary-500/50 text-ink-primary transition-colors cursor-pointer"
              aria-label="Mở giỏ hàng"
            >
              <i className="fas fa-shopping-bag text-xs text-primary-400" />
              <span className="font-mono text-xs text-primary-400 tnum">{cartCount}</span>
            </button>
            {renderAuthControl()}
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              className="lg:hidden w-9 h-9 rounded-lg border border-white/[0.1] bg-[#161513]/80 text-primary-400 flex items-center justify-center cursor-pointer"
              aria-label="Mở menu"
            >
              <i className="fas fa-bars text-xs" />
            </button>
          </div>
        </div>
      </div>

      {/* MAIN 360° 3D INTERACTIVE SHOWCASE STAGE */}
      <div className="relative z-20 flex-1 container flex items-center py-4 lg:py-0">
        {/* LEFT FLANKING GHOST GUITAR (Clickable Previous Model) */}
        <button
          type="button"
          onClick={() => handleSelectGuitar(prevIdx)}
          aria-label={`Xem ${prevGuitar.titleLines.join(' ')}`}
          className="hidden xl:flex flex-col items-center absolute left-2 top-1/2 -translate-y-1/2 z-10 opacity-20 hover:opacity-60 transition-[opacity,transform] duration-300 ease-studio hover:scale-[1.04] cursor-pointer group"
        >
          <img
            src={prevGuitar.heroImage}
            alt={prevGuitar.titleLines.join(' ')}
            className="h-[270px] w-auto object-contain -rotate-[8deg] drop-shadow-[0_24px_24px_rgba(0,0,0,0.85)]"
          />
          <span className="mt-3 text-[11px] font-mono text-ink-muted group-hover:text-primary-400 transition-colors">
            ← {prevGuitar.shortLabel}
          </span>
        </button>

        {/* RIGHT FLANKING GHOST GUITAR (Clickable Next Model) */}
        <button
          type="button"
          onClick={() => handleSelectGuitar(nextIdx)}
          aria-label={`Xem ${nextGuitar.titleLines.join(' ')}`}
          className="hidden 2xl:flex flex-col items-center absolute right-14 top-1/2 -translate-y-1/2 z-10 opacity-15 hover:opacity-55 transition-[opacity,transform] duration-300 ease-studio hover:scale-[1.04] cursor-pointer group"
        >
          <img
            src={nextGuitar.heroImage}
            alt={nextGuitar.titleLines.join(' ')}
            className="h-[255px] w-auto object-contain rotate-[9deg] drop-shadow-[0_24px_24px_rgba(0,0,0,0.85)]"
          />
          <span className="mt-3 text-[11px] font-mono text-ink-muted group-hover:text-primary-400 transition-colors">
            {nextGuitar.shortLabel} →
          </span>
        </button>

        {/* CENTER + RIGHT EDITORIAL GRID */}
        <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-6 items-center">
          {/* CENTERPIECE 360° 3D GUITAR + SEGMENTED BRASS-YELLOW TURNTABLE RING */}
          <div className="lg:col-span-7 relative flex flex-col items-center justify-center min-h-[430px] sm:min-h-[510px] lg:min-h-[570px]">
            <div className="relative flex flex-col items-center justify-center w-full">
              {viewMode === '3d' ? (
                /* Real-Time 360° Interactive 3D Model Stage (DEFAULT) */
                <div className="relative z-20 w-full h-[380px] sm:h-[465px] lg:h-[520px]">
                  <InstrumentScene
                    key={`${current.id}-${current.assetId}`}
                    assetId={current.assetId}
                    type={current.modelType}
                    lighting="studio"
                    zoomLevel={1}
                    modelScale={current.modelScale}
                    displayTilt={-0.16}
                    autoRotate={autoRotate}
                    showPedestalRings={false}
                    showParticles={true}
                    onRotateY={handleRotateY}
                    onDragStateChange={setIsDragging3D}
                    fallbackImage={current.heroImage}
                    missingLabel={current.titleLines.join(' ')}
                  />
                </div>
              ) : (
                /* Optional 2D Studio Cutout Showcase */
                <div
                  key={current.id}
                  className="relative z-20 flex items-center justify-center h-[380px] sm:h-[465px] lg:h-[520px] transition-transform duration-500 ease-studio"
                >
                  <img
                    src={current.heroImage}
                    alt={current.titleLines.join(' ')}
                    className="h-[340px] sm:h-[430px] lg:h-[490px] w-auto object-contain rotate-[10deg] drop-shadow-[0_32px_34px_rgba(0,0,0,0.92)]"
                  />
                </div>
              )}

              {/* Segmented Circular Brass-Yellow Turntable Ring (Synced 1:1 with 360° 3D Guitar Spin!) */}
              <div className="relative -mt-14 sm:-mt-16 z-10 flex flex-col items-center justify-center pointer-events-none">
                {/* Soft Studio Floor Contact Shadow */}
                <div
                  className="absolute top-5 w-48 sm:w-60 h-8 rounded-full"
                  style={{
                    background:
                      'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0, 0, 0, 0.94) 0%, rgba(0, 0, 0, 0.48) 55%, transparent 100%)',
                  }}
                />
                {/* Perspective-Projected Segmented Brass-Yellow Turntable SVG */}
                <svg
                  viewBox="0 0 320 96"
                  className="w-64 sm:w-80 h-auto overflow-visible"
                  aria-hidden="true"
                >
                  {/* Base subtle full orbit hairline */}
                  <ellipse
                    cx="160"
                    cy="48"
                    rx="132"
                    ry="32"
                    fill="none"
                    stroke="#eab308"
                    strokeOpacity="0.22"
                    strokeWidth="1.5"
                  />
                  {/* Rotating Segmented Brass-Yellow Arcs in True Elliptical Perspective */}
                  <g transform="translate(160 48) scale(1 0.242)">
                    <g ref={turntableArcRef}>
                      <circle
                        cx="0"
                        cy="0"
                        r="132"
                        fill="none"
                        stroke="#facc15"
                        strokeWidth="11"
                        strokeLinecap="round"
                        strokeDasharray="190 55 155 62 140 55"
                        strokeOpacity={isDragging3D ? '1' : '0.92'}
                      />
                      <circle
                        cx="0"
                        cy="0"
                        r="96"
                        fill="none"
                        stroke="#f4f1ea"
                        strokeOpacity="0.14"
                        strokeWidth="3.5"
                        strokeDasharray="12 18"
                      />
                    </g>
                  </g>
                </svg>
              </div>

              {/* Subtle 360° Interaction Cue + Auto-Rotate Toggle */}
              {viewMode === '3d' && (
                <div className="relative z-30 -mt-1 flex items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-mono transition-colors ${
                      isDragging3D
                        ? 'bg-primary-500/15 border-primary-400/60 text-primary-400'
                        : 'bg-[#161513]/85 border-white/[0.08] text-ink-muted'
                    }`}
                  >
                    <i className="fas fa-arrows-left-right text-[10px] text-primary-400" />
                    <span>{isDragging3D ? 'Đang xoay 360°' : 'Kéo xoay 360°'}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setAutoRotate((v) => !v)}
                    aria-label={autoRotate ? 'Tạm dừng tự xoay 3D' : 'Bật tự xoay 3D'}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#161513]/85 border border-white/[0.08] hover:border-primary-500/50 text-[11px] font-mono text-ink-secondary hover:text-primary-400 transition-colors cursor-pointer"
                  >
                    <i className={`fas ${autoRotate ? 'fa-pause' : 'fa-rotate'} text-[9px] text-primary-400`} />
                    <span>{autoRotate ? 'Tự xoay' : 'Đã dừng'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT EDITORIAL SPEC & PRICE COLUMN */}
          <div className="lg:col-span-5 flex flex-col items-start text-left z-20 lg:pl-2">
            {/* 5-Star Rating */}
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center gap-1 text-primary-400 text-xs">
                {[1, 2, 3, 4, 5].map((s) => (
                  <i key={s} className="fas fa-star" />
                ))}
              </div>
              <span className="font-mono text-xs text-ink-muted tnum">
                {current.rating.toFixed(1)} · {current.reviewCount} đánh giá
              </span>
            </div>

            {/* Stacked Display Model Name */}
            <h1 className="font-serif font-medium text-4xl sm:text-5xl lg:text-[54px] text-ink-primary leading-[1.04] tracking-[-0.02em]">
              <span className="block">{current.titleLines[0]}</span>
              <span className="block">{current.titleLines[1]}</span>
              <span className="block text-primary-400">{current.titleLines[2]}</span>
            </h1>

            {/* Craft Description */}
            <p className="mt-4 text-sm text-ink-secondary leading-relaxed max-w-sm">
              {current.shortDesc}
            </p>

            {/* Finish Line + Prominent Price */}
            <div className="mt-5">
              <p className="text-xs text-ink-muted mb-1">Hoàn thiện: {current.finishName}</p>
              <p className="text-3xl sm:text-4xl font-heading font-medium text-ink-primary tnum">
                {current.price}
              </p>
            </div>

            {/* Quiet Secondary Mode & Info Controls */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
                className={`h-9 px-3.5 rounded-lg border text-xs font-medium transition-colors inline-flex items-center gap-2 cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-primary-500/15 border-primary-500/50 text-primary-400'
                    : 'bg-[#161513]/90 border-white/[0.1] text-ink-secondary hover:text-ink-primary hover:border-white/[0.2]'
                }`}
              >
                <i className={`fas ${viewMode === '3d' ? 'fa-cube' : 'fa-image'} text-[11px]`} />
                <span>{viewMode === '3d' ? 'Chế độ 3D 360°' : 'Quay lại 3D 360°'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSpecsOpen(true)}
                className="h-9 px-3.5 rounded-lg bg-[#161513]/90 border border-white/[0.1] text-xs font-medium text-ink-secondary hover:text-ink-primary hover:border-white/[0.2] transition-colors cursor-pointer"
              >
                Thông số
              </button>

              <a
                href={`/product/${current.slug}`}
                className="h-9 px-3 rounded-lg text-xs font-medium text-primary-400 hover:text-primary-300 inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Chi tiết</span>
                <i className="fas fa-arrow-right text-[10px]" />
              </a>
            </div>
          </div>
        </div>

        {/* FAR-RIGHT VERTICAL GALLERY PROGRESS RAIL */}
        <div className="hidden lg:flex flex-col items-center gap-3 absolute right-5 xl:right-8 top-1/2 -translate-y-1/2 z-30">
          <span className="font-mono text-[10px] tracking-[0.22em] text-ink-muted mb-1">GALLERY</span>
          {FLAGSHIP_GUITARS.map((g, idx) => (
            <button
              key={g.id}
              type="button"
              onClick={() => handleSelectGuitar(idx)}
              aria-label={`Chọn ${g.titleLines.join(' ')}`}
              title={g.titleLines.join(' ')}
              className={`transition-[width,height,background-color] duration-200 rounded-full cursor-pointer ${
                activeIdx === idx
                  ? 'w-2.5 h-2.5 bg-primary-400 ring-4 ring-primary-400/20'
                  : 'w-1.5 h-1.5 bg-white/25 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
      </div>

      {/* BOTTOM STAGE DOCK — Explicit Model Navigation (Zero Misleading Color Swatch Dots) */}
      <div className="relative z-30 container pb-6 sm:pb-8 pt-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
          {/* Bottom-Left: Prev / Next + Index Counter */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectGuitar(prevIdx)}
              aria-label="Mẫu guitar trước"
              className="w-9 h-9 rounded-lg border border-white/[0.1] bg-[#161513]/90 hover:border-primary-500/60 text-ink-secondary hover:text-primary-400 flex items-center justify-center transition-colors cursor-pointer"
            >
              <i className="fas fa-chevron-left text-xs" />
            </button>
            <button
              type="button"
              onClick={() => handleSelectGuitar(nextIdx)}
              aria-label="Mẫu guitar tiếp theo"
              className="w-9 h-9 rounded-lg border border-white/[0.1] bg-[#161513]/90 hover:border-primary-500/60 text-ink-secondary hover:text-primary-400 flex items-center justify-center transition-colors cursor-pointer"
            >
              <i className="fas fa-chevron-right text-xs" />
            </button>
            <span className="font-mono text-xs text-ink-muted ml-1 tnum">
              <span className="text-primary-400 font-medium">0{activeIdx + 1}</span> / 0{total}
            </span>
          </div>

          {/* Bottom-Center: Explicit 4-Guitar Model Tabs + Web Audio Tone Preview */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <div
              role="tablist"
              aria-label="Chọn mẫu guitar trưng bày"
              className="flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl bg-[#161513]/90 border border-white/[0.08]"
            >
              {FLAGSHIP_GUITARS.map((g, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <button
                    key={g.id}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => handleSelectGuitar(idx)}
                    className={`h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-primary-500/15 border border-primary-500/45 text-primary-400'
                        : 'border border-transparent text-ink-secondary hover:text-ink-primary hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className={`font-mono text-[10px] tnum ${isActive ? 'text-primary-400' : 'text-ink-muted'}`}>
                      0{idx + 1}
                    </span>
                    <span>{g.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleToggleAudio}
              className={`h-10 px-4 rounded-lg border text-xs font-medium inline-flex items-center gap-2.5 transition-colors cursor-pointer ${
                isPlaying
                  ? 'bg-primary-500/15 border-primary-400 text-primary-400'
                  : 'bg-[#161513]/90 border-white/[0.12] text-ink-primary hover:border-primary-500/60 hover:text-primary-400'
              }`}
            >
              <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play'} text-[10px]`} />
              <span>{isPlaying ? 'Đang phát mẫu âm' : 'Nghe thử âm sắc'}</span>
              {isPlaying && (
                <span className="flex items-end gap-[2px] h-3 ml-0.5">
                  {[0, 1, 2, 3].map((b) => (
                    <span
                      key={b}
                      className="w-[2px] bg-primary-400 rounded-sm transition-[height] duration-100"
                      style={{ height: `${35 + ((eqTick * 29 + b * 41) % 65)}%` }}
                    />
                  ))}
                </span>
              )}
            </button>
          </div>

          {/* Bottom-Right: Favorite + Primary Brass-Yellow Add-to-Cart CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-label="Lưu vào yêu thích"
              className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                isFavorited
                  ? 'border-primary-500/60 bg-primary-500/15 text-primary-400'
                  : 'border-white/[0.12] bg-[#161513]/90 text-ink-secondary hover:text-ink-primary hover:border-white/[0.24]'
              }`}
            >
              <i className={`${isFavorited ? 'fas' : 'far'} fa-heart text-sm`} />
            </button>

            <button
              type="button"
              onClick={handleAddToCart}
              className="h-10 px-5 rounded-lg bg-primary-500 hover:bg-primary-400 text-obsidian-950 font-semibold text-sm inline-flex items-center gap-2.5 transition-colors active:scale-[0.98] cursor-pointer"
            >
              <i className="fas fa-shopping-bag text-xs" />
              <span>Thêm vào giỏ</span>
            </button>
          </div>
        </div>

        {/* Subtle Scroll Indicator to Categories & Other Products */}
        <div className="mt-4 flex justify-center">
          <a
            href="#editorial-categories"
            className="inline-flex items-center gap-2 text-[11px] font-mono text-ink-muted hover:text-primary-400 transition-colors"
          >
            <span>Lướt xuống xem danh mục & sản phẩm khác</span>
            <i className="fas fa-chevron-down text-[10px]" />
          </a>
        </div>
      </div>

      {/* MOBILE MENU MODAL */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="relative w-full max-w-md border border-white/[0.1] p-6 rounded-2xl bg-[#161513]">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/[0.08]">
              <span className="font-serif tracking-[0.22em] text-sm text-primary-400">MELODY • ATELIER</span>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                className="text-xs text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>
            <nav className="flex flex-col gap-2">
              {[
                { label: 'Tất cả nhạc cụ', href: '/products' },
                { label: 'Guitar', href: '/category/guitar' },
                { label: 'Piano & Keyboard', href: '/category/piano-keyboard' },
                { label: 'Trống & Bộ gõ', href: '/category/trong' },
                { label: 'Phụ kiện', href: '/category/phu-kien' },
                { label: 'Thiết bị âm thanh', href: '/category/thiet-bi-am-thanh' },
                { label: 'Phòng thử âm', href: '#sound-lab-root' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className="py-2.5 px-3 rounded-lg text-sm text-ink-primary hover:bg-white/[0.05] hover:text-primary-400 transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* SPECS DRAWER */}
      {isSpecsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-lg h-full border-l border-white/[0.1] bg-[#161513] p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-start justify-between border-b border-white/[0.08] pb-4 mb-6">
                <div>
                  <span className="text-xs text-primary-400 block">Thông số kỹ thuật</span>
                  <h3 className="text-2xl font-serif text-ink-primary mt-0.5">
                    {current.titleLines.join(' ')}
                  </h3>
                  <p className="text-sm font-medium text-primary-400 mt-1 tnum">{current.price}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSpecsOpen(false)}
                  className="text-xs text-ink-secondary hover:text-ink-primary flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Đóng</span>
                  <i className="fas fa-times" />
                </button>
              </div>

              <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {current.specs.map((spec, i) => (
                  <div key={i} className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-sm">
                    <span className="text-ink-muted">{spec.label}</span>
                    <span className="font-medium text-ink-primary sm:text-right max-w-xs">{spec.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center gap-3 mt-6">
              <button type="button" onClick={handleAddToCart} className="btn-primary btn-lg w-full sm:flex-1">
                Thêm vào giỏ hàng
              </button>
              <a href={`/product/${current.slug}`} className="btn-secondary btn-lg w-full sm:w-auto text-center">
                Xem chi tiết
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
