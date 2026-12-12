import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import soundPacks from '../../data/soundPacks.json';
import { resolveNoteSampleUrl, soundEngine } from '../audio/soundEngine';

const SOLFEGE_MAP = {
  C: 'Đô', 'C#': 'Đô#', Db: 'Rêb',
  D: 'Rê', 'D#': 'Rê#', Eb: 'Mib',
  E: 'Mi',
  F: 'Fa', 'F#': 'Fa#', Gb: 'Solb',
  G: 'Sol', 'G#': 'Sol#', Ab: 'Lab',
  A: 'La', 'A#': 'La#', Bb: 'Sib',
  B: 'Si',
};

function getNoteViLabel(noteName) {
  const m = /^([A-G][#b]?)(\d+)$/.exec(noteName);
  if (!m) return noteName;
  return `${SOLFEGE_MAP[m[1]] || m[1]}${m[2]}`;
}

const WHITE_KEY_DEFS = [
  { name: 'C3', step: 'C', oct: 3 },
  { name: 'D3', step: 'D', oct: 3 },
  { name: 'E3', step: 'E', oct: 3 },
  { name: 'F3', step: 'F', oct: 3 },
  { name: 'G3', step: 'G', oct: 3 },
  { name: 'A3', step: 'A', oct: 3 },
  { name: 'B3', step: 'B', oct: 3 },
  { name: 'C4', step: 'C', oct: 4, keyHint: 'A' },
  { name: 'D4', step: 'D', oct: 4, keyHint: 'S' },
  { name: 'E4', step: 'E', oct: 4, keyHint: 'D' },
  { name: 'F4', step: 'F', oct: 4, keyHint: 'F' },
  { name: 'G4', step: 'G', oct: 4, keyHint: 'G' },
  { name: 'A4', step: 'A', oct: 4, keyHint: 'H' },
  { name: 'B4', step: 'B', oct: 4, keyHint: 'J' },
  { name: 'C5', step: 'C', oct: 5, keyHint: 'K' },
];

const BLACK_KEY_DEFS = [
  { name: 'C#3', afterWhiteIdx: 0 },
  { name: 'D#3', afterWhiteIdx: 1 },
  { name: 'F#3', afterWhiteIdx: 3 },
  { name: 'G#3', afterWhiteIdx: 4 },
  { name: 'A#3', afterWhiteIdx: 5 },
  { name: 'C#4', afterWhiteIdx: 7, keyHint: 'W' },
  { name: 'D#4', afterWhiteIdx: 8, keyHint: 'E' },
  { name: 'F#4', afterWhiteIdx: 10, keyHint: 'T' },
  { name: 'G#4', afterWhiteIdx: 11, keyHint: 'Y' },
  { name: 'A#4', afterWhiteIdx: 12, keyHint: 'U' },
];

const PIANO_DEMO_PHRASES = {
  'concert-grand-piano': [
    { note: 'C3', t: 0 }, { note: 'G3', t: 180 }, { note: 'E4', t: 360 },
    { note: 'G4', t: 540 }, { note: 'C5', t: 720 }, { note: 'B4', t: 980 },
    { note: 'G4', t: 1180 }, { note: 'E4', t: 1380 }, { note: 'C4', t: 1580 },
  ],
  'roland-fp-30x-digital-piano': [
    { note: 'F3', t: 0 }, { note: 'C4', t: 170 }, { note: 'A4', t: 340 },
    { note: 'G4', t: 520 }, { note: 'E4', t: 700 }, { note: 'D4', t: 900 },
    { note: 'C4', t: 1100 }, { note: 'E4', t: 1300 }, { note: 'G4', t: 1500 },
  ],
  'yamaha-psr-e373-keyboard': [
    { note: 'C4', t: 0 }, { note: 'D4', t: 160 }, { note: 'E4', t: 320 },
    { note: 'G4', t: 480 }, { note: 'A4', t: 660 }, { note: 'G4', t: 840 },
    { note: 'E4', t: 1020 }, { note: 'D4', t: 1200 }, { note: 'C4', t: 1380 },
  ],
  'casio-ct-s300': [
    { note: 'E4', t: 0 }, { note: 'G4', t: 160 }, { note: 'A4', t: 320 },
    { note: 'C5', t: 480 }, { note: 'B4', t: 680 }, { note: 'G4', t: 880 },
    { note: 'E4', t: 1080 }, { note: 'C4', t: 1280 },
  ],
};

function LiveAnalyserBars({ active, barCount = 16 }) {
  const [levels, setLevels] = useState(() => Array(barCount).fill(8));

  useEffect(() => {
    if (!active) {
      setLevels(Array(barCount).fill(8));
      return undefined;
    }
    let rafId = 0;
    const analyser = soundEngine.getAnalyser();
    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    const tick = () => {
      if (analyser && data) {
        analyser.getByteFrequencyData(data);
        const next = [];
        for (let i = 0; i < barCount; i++) {
          const binIdx = Math.min(data.length - 1, Math.floor((i / barCount) * data.length));
          const pct = Math.max(8, Math.min(100, Math.round((data[binIdx] / 255) * 100)));
          next.push(pct);
        }
        setLevels(next);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, barCount]);

  return (
    <div className="flex items-end gap-1 h-10 px-3 py-1.5 rounded-xl bg-obsidian-950/90 border border-white/10">
      {levels.map((val, idx) => (
        <div
          key={idx}
          className="flex-1 rounded-sm transition-colors duration-75"
          style={{
            height: `${val}%`,
            background: val > 72
              ? '#facc15'
              : '#eab308',
          }}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------
// 1. PIANO / KEYBOARD INTERACTIVE SOUND TEST
// ---------------------------------------------------------
function PianoSoundTest({ pack, slug, compact }) {
  const [activeNotes, setActiveNotes] = useState(new Set());
  const [lastNote, setLastNote] = useState(null);
  const [sustain, setSustain] = useState(true);
  const [volume, setVolume] = useState(0.85);
  const [demoPlaying, setDemoPlaying] = useState(false);

  const whiteKeys = useMemo(
    () => (compact ? WHITE_KEY_DEFS.filter((k) => k.oct >= 4) : WHITE_KEY_DEFS),
    [compact]
  );
  const blackKeys = useMemo(() => {
    if (!compact) return BLACK_KEY_DEFS;
    return BLACK_KEY_DEFS
      .filter((k) => k.afterWhiteIdx >= 7)
      .map((k) => ({ ...k, afterWhiteIdx: k.afterWhiteIdx - 7 }));
  }, [compact]);

  const flashNote = useCallback((noteName) => {
    setLastNote(noteName);
    setActiveNotes((prev) => {
      const next = new Set(prev);
      next.add(noteName);
      return next;
    });
    setTimeout(() => {
      setActiveNotes((prev) => {
        const next = new Set(prev);
        next.delete(noteName);
        return next;
      });
    }, 240);
  }, []);

  const triggerNote = useCallback(
    (noteName) => {
      const url = resolveNoteSampleUrl(pack.notes, noteName);
      if (!url) return;
      flashNote(noteName);
      soundEngine.playSample(url, {
        gain: volume,
        duration: sustain ? 2.4 : 0.65,
        eventMeta: { type: 'piano', note: noteName },
      });
    },
    [pack.notes, volume, sustain, flashNote]
  );

  // Computer keyboard shortcuts (A-K white, W/E/T/Y/U black)
  useEffect(() => {
    const keyToNote = {};
    WHITE_KEY_DEFS.forEach((k) => {
      if (k.keyHint) keyToNote[k.keyHint.toLowerCase()] = k.name;
    });
    BLACK_KEY_DEFS.forEach((k) => {
      if (k.keyHint) keyToNote[k.keyHint.toLowerCase()] = k.name;
    });

    const onKeyDown = (e) => {
      if (e.repeat) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const noteName = keyToNote[e.key.toLowerCase()];
      if (noteName) {
        triggerNote(noteName);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerNote]);

  const handleDemo = () => {
    if (demoPlaying) {
      soundEngine.stopSequence();
      setDemoPlaying(false);
      return;
    }
    const rawPhrase = Array.isArray(pack.demoPhrase) && pack.demoPhrase.length > 0
      ? pack.demoPhrase.map((note, idx) => ({ note, t: idx * 200 }))
      : (PIANO_DEMO_PHRASES[slug] || PIANO_DEMO_PHRASES['concert-grand-piano']);
    const steps = rawPhrase
      .map((item) => {
        const noteName = compact && item.note.endsWith('3') ? item.note.replace('3', '4') : item.note;
        const url = resolveNoteSampleUrl(pack.notes, noteName);
        return url
          ? { timeMs: item.t, url, gain: volume, duration: 1.8, note: noteName }
          : null;
      })
      .filter(Boolean);

    if (steps.length === 0) return;
    setDemoPlaying(true);
    soundEngine.scheduleSequence(
      steps,
      (step) => flashNote(step.note),
      () => setDemoPlaying(false)
    );
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDemo}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
              demoPlaying
                ? 'bg-primary-500 text-obsidian-950'
                : 'bg-primary-500/15 hover:bg-primary-500/25 text-primary-300 border border-primary-500/40'
            }`}
          >
            <i className={`fas ${demoPlaying ? 'fa-stop' : 'fa-play'} text-[10px]`} />
            <span>{demoPlaying ? 'Dừng giai điệu' : 'Nghe thử giai điệu'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSustain((s) => !s)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition ${
              sustain
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-white/5 text-ink-secondary border-white/10'
            }`}
          >
            <i className="fas fa-shoe-prints mr-1 text-[10px]" />
            Sustain {sustain ? 'Bật' : 'Tắt'}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-primary-400">
            {lastNote ? `${lastNote} (${getNoteViLabel(lastNote)})` : 'Nhấn phím hoặc gõ A–K'}
          </span>
          {!compact && (
            <label className="hidden sm:flex items-center gap-1.5 text-[11px] text-ink-secondary">
              <i className="fas fa-volume-low" />
              <input
                type="range"
                min="0.2"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-16 accent-amber-400"
              />
            </label>
          )}
        </div>
      </div>

      {/* Piano Keyboard */}
      <div className="overflow-x-auto pb-1">
        <div
          className="relative select-none rounded-2xl bg-obsidian-950 p-2 border border-white/10"
          style={{ minWidth: compact ? '380px' : '640px' }}
        >
          {/* White Keys */}
          <div className="flex gap-1">
            {whiteKeys.map((k) => {
              const isActive = activeNotes.has(k.name);
              const available = Boolean(resolveNoteSampleUrl(pack.notes, k.name));
              return (
                <button
                  key={k.name}
                  type="button"
                  disabled={!available}
                  onMouseDown={() => triggerNote(k.name)}
                  className={`relative flex-1 rounded-b-lg border transition-colors duration-75 flex flex-col justify-end items-center pb-2 ${
                    compact ? 'h-28' : 'h-36 sm:h-40'
                  } ${
                    !available
                      ? 'bg-slate-800/40 border-white/5 text-ink-muted cursor-not-allowed'
                      : isActive
                      ? 'bg-primary-400 border-primary-500 text-obsidian-950 translate-y-0.5'
                      : 'bg-gradient-to-b from-slate-50 to-slate-200 hover:from-white hover:to-slate-100 border-slate-300 text-obsidian-950'
                  }`}
                >
                  {k.keyHint && (
                    <span className="text-[9px] font-mono font-bold px-1 rounded bg-black/10 text-ink-muted mb-0.5">
                      {k.keyHint}
                    </span>
                  )}
                  <span className="text-[11px] font-mono font-bold leading-tight">{k.name}</span>
                  {!compact && (
                    <span className="text-[9px] text-ink-muted font-medium">{SOLFEGE_MAP[k.step]}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Black Keys */}
          <div className="pointer-events-none absolute top-2 left-2 right-2 flex">
            {blackKeys.map((bk) => {
              const isActive = activeNotes.has(bk.name);
              const available = Boolean(resolveNoteSampleUrl(pack.notes, bk.name));
              const totalWhite = whiteKeys.length;
              const leftPct = ((bk.afterWhiteIdx + 0.68) / totalWhite) * 100;
              const widthPct = (0.62 / totalWhite) * 100;
              return (
                <button
                  key={bk.name}
                  type="button"
                  disabled={!available}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    triggerNote(bk.name);
                  }}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  className={`pointer-events-auto absolute top-0 z-10 rounded-b-md border transition-colors duration-75 flex flex-col justify-end items-center pb-1.5 ${
                    compact ? 'h-16' : 'h-20 sm:h-24'
                  } ${
                    !available
                      ? 'bg-slate-900/50 border-white/5 text-ink-muted cursor-not-allowed'
                      : isActive
                      ? 'bg-primary-500 border-primary-400 text-obsidian-950 translate-y-0.5'
                      : 'bg-gradient-to-b from-[#1d2030] to-[#0b0d14] hover:from-[#282c42] border-white/15 text-ink-secondary shadow-lg'
                  }`}
                >
                  {bk.keyHint && !compact && (
                    <span className="text-[8px] font-mono text-ink-secondary mb-0.5">{bk.keyHint}</span>
                  )}
                  <span className="text-[9px] font-mono font-semibold">{bk.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// 2. GUITAR INTERACTIVE SOUND TEST (CHORDS + 6 OPEN STRINGS + FRET NOTES)
// ---------------------------------------------------------
const OPEN_STRINGS = [
  { stringNo: 6, note: 'E2', label: 'Dây 6 • E2 (Mì)', gauge: 'h-[3px]' },
  { stringNo: 5, note: 'A2', label: 'Dây 5 • A2 (Là)', gauge: 'h-[2.5px]' },
  { stringNo: 4, note: 'D3', label: 'Dây 4 • D3 (Rê)', gauge: 'h-[2px]' },
  { stringNo: 3, note: 'G3', label: 'Dây 3 • G3 (Sol)', gauge: 'h-[1.5px]' },
  { stringNo: 2, note: 'B3', label: 'Dây 2 • B3 (Si)', gauge: 'h-[1.5px]' },
  { stringNo: 1, note: 'E4', label: 'Dây 1 • E4 (Mí)', gauge: 'h-[1px]' },
];

function GuitarSoundTest({ pack, compact }) {
  const [activeChord, setActiveChord] = useState(null);
  const [activeNote, setActiveNote] = useState(null);
  const [strumMode, setStrumMode] = useState('strum'); // 'strum' (28ms) | 'arp' (95ms)
  const [demoPlaying, setDemoPlaying] = useState(false);

  const chords = useMemo(() => pack.chords || [], [pack.chords]);

  const extraFretNotes = useMemo(() => {
    const openSet = new Set(OPEN_STRINGS.map((s) => s.note));
    return Object.keys(pack.notes || {}).filter((n) => !openSet.has(n));
  }, [pack.notes]);

  const triggerChord = (chord) => {
    const urls = (chord.notes || [])
      .map((n) => resolveNoteSampleUrl(pack.notes, n))
      .filter(Boolean);
    if (urls.length === 0) return;

    setActiveChord(chord.id);
    soundEngine.playSampleChord(urls, {
      strumMs: strumMode === 'arp' ? 95 : 28,
      gain: 0.68,
      duration: 2.8,
      chordId: chord.id,
    });
    setTimeout(() => setActiveChord((curr) => (curr === chord.id ? null : curr)), 450);
  };

  const triggerSingleNote = (noteName) => {
    const url = resolveNoteSampleUrl(pack.notes, noteName);
    if (!url) return;
    setActiveNote(noteName);
    soundEngine.playSample(url, {
      gain: 0.85,
      duration: 2.4,
      eventMeta: { type: 'guitar', note: noteName },
    });
    setTimeout(() => setActiveNote((curr) => (curr === noteName ? null : curr)), 320);
  };

  const handleProgressionDemo = () => {
    if (demoPlaying) {
      soundEngine.stopSequence();
      setDemoPlaying(false);
      return;
    }
    const seqChords = chords.slice(0, 4);
    const steps = seqChords
      .map((ch, idx) => {
        const urls = (ch.notes || [])
          .map((n) => resolveNoteSampleUrl(pack.notes, n))
          .filter(Boolean);
        return urls.length > 0
          ? { timeMs: idx * 950, urls, id: ch.id, strumMs: 30, gain: 0.65 }
          : null;
      })
      .filter(Boolean);

    if (steps.length === 0) return;
    setDemoPlaying(true);
    soundEngine.scheduleSequence(
      steps,
      (step) => {
        setActiveChord(step.id);
        setTimeout(() => setActiveChord((c) => (c === step.id ? null : c)), 450);
      },
      () => setDemoPlaying(false)
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleProgressionDemo}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
              demoPlaying
                ? 'bg-primary-500 text-obsidian-950'
                : 'bg-primary-500/15 hover:bg-primary-500/25 text-primary-300 border border-primary-500/40'
            }`}
          >
            <i className={`fas ${demoPlaying ? 'fa-stop' : 'fa-play'} text-[10px]`} />
            <span>{demoPlaying ? 'Dừng vòng hợp âm' : 'Nghe vòng hợp âm'}</span>
          </button>

          <div className="inline-flex rounded-xl bg-white/5 border border-white/10 p-0.5">
            <button
              type="button"
              onClick={() => setStrumMode('strum')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                strumMode === 'strum' ? 'bg-primary-500 text-obsidian-950 font-bold' : 'text-ink-secondary'
              }`}
            >
              Quạt chả
            </button>
            <button
              type="button"
              onClick={() => setStrumMode('arp')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                strumMode === 'arp' ? 'bg-primary-500 text-obsidian-950 font-bold' : 'text-ink-secondary'
              }`}
            >
              Rải chậm
            </button>
          </div>
        </div>

        <span className="text-xs font-mono text-primary-400">
          {activeChord ? `Hợp âm: ${activeChord}` : activeNote ? `Nốt: ${activeNote}` : 'Chọn hợp âm hoặc gảy dây'}
        </span>
      </div>

      {/* Chord Buttons */}
      <div>
        <p className="text-[11px] uppercase tracking-wider text-ink-secondary font-semibold mb-2">
          Hợp âm có sẵn (bấm để quạt đúng tiếng đàn này)
        </p>
        <div className={`grid gap-2 ${compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-6'}`}>
          {chords.map((ch) => {
            const isActive = activeChord === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => triggerChord(ch)}
                className={`group px-3 py-2.5 rounded-xl border text-left transition-colors ${
                  isActive
                    ? 'bg-primary-500/25 border-primary-400  scale-[0.98]'
                    : 'bg-obsidian-950/80 border-white/10 hover:border-primary-400/50 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-heading font-medium text-ink-primary group-hover:text-primary-400">
                    {ch.label}
                  </span>
                  <i
                    className={`fas fa-guitar text-[11px] ${
                      isActive ? 'text-primary-400 ' : 'text-ink-muted group-hover:text-primary-400'
                    }`}
                  />
                </div>
                {!compact && (
                  <p className="text-[10px] font-mono text-ink-secondary mt-1 truncate">
                    {(ch.notes || []).join(' ')}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6 Open Strings */}
      <div className="rounded-2xl bg-obsidian-950/90 border border-white/10 p-3 space-y-1.5">
        <p className="text-[11px] uppercase tracking-wider text-ink-secondary font-semibold mb-1.5">
          6 Dây đàn buông (nhấn vào dây để gảy từng nốt)
        </p>
        {OPEN_STRINGS.map((str) => {
          const isActive = activeNote === str.note;
          const available = Boolean(resolveNoteSampleUrl(pack.notes, str.note));
          return (
            <button
              key={str.note}
              type="button"
              disabled={!available}
              onClick={() => triggerSingleNote(str.note)}
              className={`w-full flex items-center gap-3 px-2.5 py-1.5 rounded-lg transition ${
                isActive ? 'bg-primary-500/15' : 'hover:bg-white/[0.04]'
              }`}
            >
              <span className="w-28 text-left text-[11px] font-mono font-semibold text-ink-secondary shrink-0">
                {str.label}
              </span>
              <div className="flex-1 flex items-center">
                <div
                  className={`w-full rounded-full transition-colors duration-150 ${str.gauge} ${
                    isActive
                      ? 'bg-primary-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] scale-y-150'
                      : 'bg-gradient-to-r from-primary-500/30 via-white/40 to-primary-500/30'
                  }`}
                />
              </div>
            </button>
          );
        })}

        {!compact && extraFretNotes.length > 0 && (
          <div className="pt-2 mt-2 border-t border-white/10 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-ink-secondary mr-1">Nốt bấm thêm:</span>
            {extraFretNotes.slice(0, 12).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => triggerSingleNote(n)}
                className={`px-2 py-1 rounded-md text-[11px] font-mono border transition ${
                  activeNote === n
                    ? 'bg-primary-500 text-obsidian-950 border-primary-400 font-bold'
                    : 'bg-white/5 text-ink-secondary border-white/10 hover:border-primary-400/50'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// 3. DRUMS INTERACTIVE PAD GRID
// ---------------------------------------------------------
function DrumsSoundTest({ pack, compact }) {
  const [activePads, setActivePads] = useState(new Set());
  const [lastPadLabel, setLastPadLabel] = useState(null);
  const [groovePlaying, setGroovePlaying] = useState(false);

  const pads = useMemo(() => pack.pads || [], [pack.pads]);

  const flashPad = useCallback((padId, label) => {
    setLastPadLabel(label);
    setActivePads((prev) => {
      const next = new Set(prev);
      next.add(padId);
      return next;
    });
    setTimeout(() => {
      setActivePads((prev) => {
        const next = new Set(prev);
        next.delete(padId);
        return next;
      });
    }, 170);
  }, []);

  const triggerPad = useCallback(
    (pad) => {
      if (!pad?.file) return;
      flashPad(pad.id, pad.label);
      soundEngine.playSample(pad.file, {
        gain: 0.92,
        eventMeta: { type: 'drum', part: pad.id },
      });
    },
    [flashPad]
  );

  // Keyboard shortcuts Q W E / A S D / Z X C
  useEffect(() => {
    const keyMap = {};
    pads.forEach((p) => {
      if (p.keyHint) keyMap[p.keyHint.toLowerCase()] = p;
    });

    const onKeyDown = (e) => {
      if (e.repeat) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const pad = keyMap[e.key.toLowerCase()];
      if (pad) triggerPad(pad);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pads, triggerPad]);

  const handleGroove = () => {
    if (groovePlaying) {
      soundEngine.stopSequence();
      setGroovePlaying(false);
      return;
    }
    const byId = (id) =>
      pads.find((p) => p.id === id) ||
      pads.find((p) => p.id.toLowerCase().includes(id.split('-')[0])) ||
      null;
    const kick = byId('kick');
    const snare = byId('snare');
    const hhc = byId('hihat-closed');
    const hho = byId('hihat-open');
    const tomH = byId('tom-high');
    const tomM = byId('tom-mid');
    const crash = byId('crash');

    const pattern = [
      { t: 0, pad: kick, gain: 0.95 },
      { t: 0, pad: crash, gain: 0.55 },
      { t: 180, pad: hhc, gain: 0.65 },
      { t: 360, pad: snare, gain: 0.9 },
      { t: 360, pad: hhc, gain: 0.6 },
      { t: 540, pad: hhc, gain: 0.65 },
      { t: 720, pad: kick, gain: 0.95 },
      { t: 900, pad: kick, gain: 0.85 },
      { t: 1080, pad: snare, gain: 0.9 },
      { t: 1260, pad: tomH, gain: 0.8 },
      { t: 1420, pad: tomM, gain: 0.8 },
      { t: 1600, pad: kick, gain: 0.95 },
      { t: 1600, pad: hho, gain: 0.65 },
    ];

    const steps = pattern
      .filter((s) => s.pad?.file)
      .map((s) => ({
        timeMs: s.t,
        url: s.pad.file,
        gain: s.gain,
        pad: s.pad,
        meta: { type: 'drum', part: s.pad.id },
      }));

    if (steps.length === 0) return;
    setGroovePlaying(true);
    soundEngine.scheduleSequence(
      steps,
      (step) => flashPad(step.pad.id, step.pad.label),
      () => setGroovePlaying(false)
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleGroove}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
            groovePlaying
              ? 'bg-primary-500 text-obsidian-950'
              : 'bg-primary-500/15 hover:bg-primary-500/25 text-primary-300 border border-primary-500/40'
          }`}
        >
          <i className={`fas ${groovePlaying ? 'fa-stop' : 'fa-drum'} text-[11px]`} />
          <span>{groovePlaying ? 'Dừng Groove' : 'Nghe thử Groove'}</span>
        </button>

        <span className="text-xs font-mono text-primary-400">
          {lastPadLabel ? `Đã gõ: ${lastPadLabel}` : 'Chạm Pad hoặc phím Q W E / A S D / Z X C'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {pads.map((pad) => {
          const isHit = activePads.has(pad.id);
          return (
            <button
              key={pad.id}
              type="button"
              onMouseDown={() => triggerPad(pad)}
              className={`relative rounded-2xl border text-left transition-colors duration-100 select-none ${
                compact ? 'p-2.5' : 'p-3.5 sm:p-4'
              } ${
                isHit
                  ? 'bg-primary-500/20 border-primary-400 scale-[0.98]'
                  : 'bg-obsidian-950/90 border-white/10 hover:border-primary-400/50 hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    isHit ? 'bg-amber-300 shadow-[0_0_8px_#fbbf24]' : 'bg-emerald-500/40'
                  }`}
                />
                {pad.keyHint && (
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono font-bold text-ink-secondary">
                    {pad.keyHint}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm font-heading font-bold text-ink-primary leading-snug">
                {pad.label}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// 4. VIOLIN 4-STRING & FINGERBOARD NOTE STRIP
// ---------------------------------------------------------
const VIOLIN_STRINGS = [
  { label: 'Dây G (Sol)', notes: ['G3', 'A3', 'B3', 'C4'] },
  { label: 'Dây D (Rê)', notes: ['D4', 'E4', 'F#4', 'G4'] },
  { label: 'Dây A (La)', notes: ['A4', 'B4', 'C#5', 'D5'] },
  { label: 'Dây E (Mi)', notes: ['E5', 'F#5', 'G5'] },
];

function ViolinSoundTest({ pack, compact }) {
  const [activeNote, setActiveNote] = useState(null);
  const [demoPlaying, setDemoPlaying] = useState(false);

  const availableNotes = useMemo(() => Object.keys(pack.notes || {}), [pack.notes]);

  const triggerViolinNote = (noteName) => {
    const url = resolveNoteSampleUrl(pack.notes, noteName);
    if (!url) return;
    setActiveNote(noteName);
    soundEngine.playSample(url, {
      gain: 0.85,
      duration: 1.8,
      eventMeta: { type: 'violin', note: noteName },
    });
    setTimeout(() => setActiveNote((c) => (c === noteName ? null : c)), 350);
  };

  const handleDemo = () => {
    if (demoPlaying) {
      soundEngine.stopSequence();
      setDemoPlaying(false);
      return;
    }
    const phrase = Array.isArray(pack.demoPhrase) && pack.demoPhrase.length > 0
      ? pack.demoPhrase
      : ['G3', 'D4', 'A4', 'B4', 'C#5', 'D5', 'E5', 'A4'];
    const steps = phrase
      .map((n, idx) => {
        const url = resolveNoteSampleUrl(pack.notes, n);
        return url ? { timeMs: idx * 290, url, gain: 0.85, duration: 1.2, note: n } : null;
      })
      .filter(Boolean);

    if (steps.length === 0) return;
    setDemoPlaying(true);
    soundEngine.scheduleSequence(
      steps,
      (step) => setActiveNote(step.note),
      () => {
        setActiveNote(null);
        setDemoPlaying(false);
      }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleDemo}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
            demoPlaying
              ? 'bg-primary-500 text-obsidian-950'
              : 'bg-primary-500/15 hover:bg-primary-500/25 text-primary-300 border border-primary-500/40'
          }`}
        >
          <i className={`fas ${demoPlaying ? 'fa-stop' : 'fa-play'} text-[10px]`} />
          <span>{demoPlaying ? 'Dừng giai điệu' : 'Nghe thử giai điệu Violin'}</span>
        </button>

        <span className="text-xs font-mono text-primary-400">
          {activeNote ? `${activeNote} (${getNoteViLabel(activeNote)})` : 'Chọn nốt trên 4 dây vĩ cầm'}
        </span>
      </div>

      <div className="space-y-2 rounded-2xl bg-obsidian-950/90 border border-white/10 p-3">
        {VIOLIN_STRINGS.map((str) => {
          const notesInRow = str.notes.filter((n) => resolveNoteSampleUrl(pack.notes, n));
          if (notesInRow.length === 0) return null;
          return (
            <div key={str.label} className="flex flex-wrap items-center gap-2">
              <span className="w-24 text-[11px] font-semibold text-primary-400/90 shrink-0">
                {str.label}
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {notesInRow.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => triggerViolinNote(n)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition ${
                      activeNote === n
                        ? 'bg-primary-500 text-obsidian-950 border-primary-400 '
                        : 'bg-white/5 text-ink-primary border-white/10 hover:border-primary-400/50 hover:bg-white/10'
                    }`}
                  >
                    {n}
                    {!compact && <span className="ml-1 text-[10px] opacity-70">{SOLFEGE_MAP[n.replace(/\d+/, '')]}</span>}
                  </button>
                ))}
              </div>
            </div>
          );
        })}

        {!compact && availableNotes.length > 0 && (
          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-ink-secondary mr-1">Tất cả nốt:</span>
            {availableNotes.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => triggerViolinNote(n)}
                className={`px-2 py-1 rounded text-[10px] font-mono border transition ${
                  activeNote === n
                    ? 'bg-primary-500 text-obsidian-950 border-primary-400 font-bold'
                    : 'bg-white/[0.03] text-ink-secondary border-white/10 hover:text-ink-primary'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// 5. STUDIO REFERENCE MONITOR DECK
// ---------------------------------------------------------
function MonitorSoundTest({ pack, compact }) {
  const tests = useMemo(() => pack.tests || [], [pack.tests]);
  const [playingId, setPlayingId] = useState(null);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [pan, setPan] = useState(0);
  const [eq, setEq] = useState({ low: 0, mid: 0, high: 0 });

  useEffect(() => () => soundEngine.stopMonitorTrack(), []);

  const toggleTrack = async (track) => {
    if (playingId === track.id) {
      soundEngine.stopMonitorTrack();
      setPlayingId(null);
      return;
    }
    const ok = await soundEngine.startMonitorTrack(track, { volume, muted, pan, eq, loop: true });
    if (ok) setPlayingId(track.id);
  };

  const updateSetting = (patch) => {
    if (typeof patch.volume === 'number') setVolume(patch.volume);
    if (typeof patch.muted === 'boolean') setMuted(patch.muted);
    if (typeof patch.pan === 'number') setPan(patch.pan);
    if (patch.eq) setEq((prev) => ({ ...prev, ...patch.eq }));
    soundEngine.updateMonitorSettings(patch);
  };

  return (
    <div className="space-y-3">
      {/* Reference Tracks */}
      <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {tests.map((t) => {
          const isPlaying = playingId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => toggleTrack(t)}
              className={`p-3 rounded-xl border text-left transition ${
                isPlaying
                  ? 'bg-primary-500/20 border-primary-400 '
                  : 'bg-obsidian-950/90 border-white/10 hover:border-primary-400/50'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <i className={`fas ${isPlaying ? 'fa-stop text-primary-400' : 'fa-play text-ink-secondary'} text-xs`} />
                {isPlaying && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
              </div>
              <p className="text-xs font-semibold text-ink-primary leading-snug">{t.label}</p>
              {!compact && t.description && (
                <p className="text-[10px] text-ink-secondary mt-1 leading-snug">{t.description}</p>
              )}
            </button>
          );
        })}
      </div>

      {/* Live Spectrum + Reference Controls */}
      <LiveAnalyserBars active={Boolean(playingId) && !muted} barCount={compact ? 12 : 20} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-obsidian-950/90 border border-white/10 p-3">
        {/* Stereo L/R & Volume */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-ink-secondary">Kênh kiểm tra</span>
            <div className="inline-flex rounded-lg bg-white/5 p-0.5 border border-white/10">
              {[
                { label: 'Trái L', val: -1 },
                { label: 'Stereo', val: 0 },
                { label: 'Phải R', val: 1 },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => updateSetting({ pan: b.val })}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition ${
                    pan === b.val ? 'bg-primary-500 text-obsidian-950' : 'text-ink-secondary'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateSetting({ muted: !muted })}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                muted ? 'bg-red-500/20 text-red-300 border-red-500/40' : 'bg-white/5 text-ink-secondary border-white/10'
              }`}
            >
              <i className={`fas ${muted ? 'fa-volume-xmark' : 'fa-volume-high'} mr-1`} />
              {muted ? 'Muted' : `${Math.round(volume * 100)}%`}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => updateSetting({ volume: parseFloat(e.target.value), muted: false })}
              className="flex-1 accent-amber-400"
            />
          </div>
        </div>

        {/* 3-Band EQ */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-ink-secondary">Đáp tuyến EQ kiểm âm</span>
            <button
              type="button"
              onClick={() => updateSetting({ eq: { low: 0, mid: 0, high: 0 } })}
              className="text-[10px] text-primary-400 hover:underline"
            >
              Reset Flat
            </button>
          </div>
          {[
            { key: 'low', label: 'Bass 120Hz' },
            { key: 'mid', label: 'Mid 1.2kHz' },
            { key: 'high', label: 'Treble 6kHz' },
          ].map((band) => (
            <div key={band.key} className="flex items-center gap-2 text-[10px]">
              <span className="w-16 text-ink-secondary">{band.label}</span>
              <input
                type="range"
                min="-12"
                max="12"
                step="1"
                value={eq[band.key]}
                onChange={(e) => updateSetting({ eq: { [band.key]: parseFloat(e.target.value) } })}
                className="flex-1 accent-amber-400"
              />
              <span className="w-9 text-right font-mono text-ink-secondary">
                {eq[band.key] > 0 ? `+${eq[band.key]}` : eq[band.key]}dB
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// 6. 8-CHANNEL MIXING CONSOLE TEST BOARD
// ---------------------------------------------------------
function MixerSoundTest({ pack, compact }) {
  const channels = useMemo(() => pack.channels || [], [pack.channels]);
  const [channelStates, setChannelStates] = useState(() => {
    const init = {};
    (pack.channels || []).forEach((ch) => {
      init[ch.id] = { playing: false, volume: 0.8, muted: false, solo: false, low: 0, mid: 0, high: 0 };
    });
    return init;
  });

  useEffect(() => () => soundEngine.stopAllMixerChannels(), []);

  const activeCount = Object.values(channelStates).filter((s) => s.playing && !s.muted).length;

  const toggleChannelPlay = async (ch) => {
    const curr = channelStates[ch.id] || { playing: false, volume: 0.8, muted: false, solo: false, low: 0, mid: 0, high: 0 };
    if (curr.playing) {
      soundEngine.stopMixerChannel(ch.id);
      setChannelStates((prev) => ({ ...prev, [ch.id]: { ...curr, playing: false } }));
      return;
    }
    const anySolo = Object.values(channelStates).some((s) => s.solo);
    const ok = await soundEngine.startMixerChannel(ch, { ...curr, anySolo });
    if (ok) {
      setChannelStates((prev) => ({ ...prev, [ch.id]: { ...curr, playing: true } }));
    }
  };

  const updateChannel = (id, patch) => {
    setChannelStates((prev) => {
      const next = { ...prev, [id]: { ...prev[id], ...patch } };
      soundEngine.syncMixerChannels(next);
      return next;
    });
  };

  const handlePlayAll = async () => {
    const anyPlaying = Object.values(channelStates).some((s) => s.playing);
    if (anyPlaying) {
      soundEngine.stopAllMixerChannels();
      setChannelStates((prev) => {
        const next = {};
        Object.keys(prev).forEach((k) => {
          next[k] = { ...prev[k], playing: false };
        });
        return next;
      });
      return;
    }

    const anySolo = Object.values(channelStates).some((s) => s.solo);
    const startedIds = new Set();
    await Promise.all(
      channels.map(async (ch) => {
        const st = channelStates[ch.id] || { volume: 0.8, muted: false, solo: false, low: 0, mid: 0, high: 0 };
        const ok = await soundEngine.startMixerChannel(ch, { ...st, anySolo });
        if (ok) startedIds.add(ch.id);
      })
    );
    setChannelStates((prev) => {
      const next = { ...prev };
      startedIds.forEach((id) => {
        next[id] = { ...next[id], playing: true };
      });
      return next;
    });
  };

  const anyPlaying = Object.values(channelStates).some((s) => s.playing);

  return (
    <div className="space-y-3">
      {/* Master Transport */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePlayAll}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
            anyPlaying
              ? 'bg-primary-500 text-obsidian-950'
              : 'bg-primary-500/15 hover:bg-primary-500/25 text-primary-300 border border-primary-500/40'
          }`}
        >
          <i className={`fas ${anyPlaying ? 'fa-stop' : 'fa-play'} text-[10px]`} />
          <span>{anyPlaying ? 'Dừng tất cả kênh' : 'Phát Master Mix (8 kênh)'}</span>
        </button>
        <span className="text-xs font-mono text-primary-400">
          {activeCount}/{channels.length} kênh đang trộn
        </span>
      </div>

      <LiveAnalyserBars active={activeCount > 0} barCount={compact ? 12 : 24} />

      {/* Channel Strips */}
      <div className={`grid gap-2 ${compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {channels.map((ch) => {
          const st = channelStates[ch.id] || { playing: false, volume: 0.8, muted: false, solo: false, low: 0, mid: 0, high: 0 };
          return (
            <div
              key={ch.id}
              className={`rounded-xl border p-2.5 space-y-2 transition ${
                st.playing && !st.muted
                  ? 'bg-obsidian-950 border-primary-400/50'
                  : 'bg-obsidian-950/80 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-ink-primary truncate" title={ch.label}>
                  {ch.label}
                </span>
                <button
                  type="button"
                  onClick={() => toggleChannelPlay(ch)}
                  className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] transition ${
                    st.playing
                      ? 'bg-emerald-500 text-obsidian-950 font-bold'
                      : 'bg-white/10 text-ink-secondary hover:bg-white/20'
                  }`}
                  title={st.playing ? 'Dừng kênh' : 'Phát kênh'}
                >
                  <i className={`fas ${st.playing ? 'fa-stop' : 'fa-play'}`} />
                </button>
              </div>

              {/* Mute / Solo */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateChannel(ch.id, { muted: !st.muted })}
                  className={`flex-1 py-0.5 rounded text-[10px] font-bold border ${
                    st.muted ? 'bg-red-500 text-ink-primary border-red-400' : 'bg-white/5 text-ink-secondary border-white/10'
                  }`}
                >
                  M
                </button>
                <button
                  type="button"
                  onClick={() => updateChannel(ch.id, { solo: !st.solo })}
                  className={`flex-1 py-0.5 rounded text-[10px] font-bold border ${
                    st.solo ? 'bg-primary-400 text-obsidian-950 border-primary-400' : 'bg-white/5 text-ink-secondary border-white/10'
                  }`}
                >
                  S
                </button>
              </div>

              {/* Fader */}
              <div className="flex items-center gap-1.5 text-[10px]">
                <span className="text-ink-secondary w-7">VOL</span>
                <input
                  type="range"
                  min="0"
                  max="1.2"
                  step="0.05"
                  value={st.volume}
                  onChange={(e) => updateChannel(ch.id, { volume: parseFloat(e.target.value) })}
                  className="flex-1 accent-amber-400"
                />
              </div>

              {/* 3-Band EQ */}
              {!compact && (
                <div className="space-y-1 pt-1 border-t border-white/10">
                  {[
                    { k: 'high', label: 'HI' },
                    { k: 'mid', label: 'MID' },
                    { k: 'low', label: 'LO' },
                  ].map((b) => (
                    <div key={b.k} className="flex items-center gap-1 text-[9px]">
                      <span className="text-ink-muted w-6 font-mono">{b.label}</span>
                      <input
                        type="range"
                        min="-12"
                        max="12"
                        step="1"
                        value={st[b.k]}
                        onChange={(e) => updateChannel(ch.id, { [b.k]: parseFloat(e.target.value) })}
                        className="flex-1 accent-primary-400 h-1"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// MAIN COMPONENT: InstrumentSoundTest
// ---------------------------------------------------------
export default function InstrumentSoundTest({ product, compact = false }) {
  const slug = product?.slug;
  const pack = slug ? soundPacks?.products?.[slug] : null;
  const [preloadStatus, setPreloadStatus] = useState('idle');

  useEffect(() => {
    if (!pack) return undefined;
    let active = true;
    setPreloadStatus('loading');
    soundEngine.preloadPack(pack).then(() => {
      if (active) setPreloadStatus('ready');
    });
    return () => {
      active = false;
      soundEngine.stopSequence();
    };
  }, [pack]);

  if (!pack) return null;

  return (
    <div className={`glass-card ${compact ? 'p-3.5' : 'p-4 sm:p-5'} space-y-3 border border-white/15`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-primary-500/20 text-primary-300 text-xs">
              <i className="fas fa-sliders" />
            </span>
            <h3 className="text-sm sm:text-base font-heading font-bold text-ink-primary">
              Thử âm thanh trực tiếp — {pack.instrumentLabel}
            </h3>
          </div>
          {!compact && (
            <p className="text-[11px] text-ink-secondary mt-0.5">
              Mẫu âm thu thực tế: {pack.sourceName} ({pack.license})
            </p>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
            preloadStatus === 'ready'
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-primary-500/15 text-primary-400 border-primary-500/30'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${preloadStatus === 'ready' ? 'bg-emerald-400' : 'bg-primary-400 '}`} />
          {preloadStatus === 'ready' ? 'Mẫu âm sẵn sàng' : 'Đang nạp mẫu âm...'}
        </span>
      </div>

      {pack.uiType === 'piano' && <PianoSoundTest pack={pack} slug={slug} compact={compact} />}
      {pack.uiType === 'guitar' && <GuitarSoundTest pack={pack} compact={compact} />}
      {pack.uiType === 'drums' && <DrumsSoundTest pack={pack} compact={compact} />}
      {pack.uiType === 'violin' && <ViolinSoundTest pack={pack} compact={compact} />}
      {pack.uiType === 'monitor' && <MonitorSoundTest pack={pack} compact={compact} />}
      {pack.uiType === 'mixer' && <MixerSoundTest pack={pack} compact={compact} />}
    </div>
  );
}
