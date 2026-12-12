import React, { useState, useEffect, useCallback } from 'react';
import { soundEngine } from '../audio/soundEngine';

const WHITE_KEYS = [
  { note: 'C4', freq: 261.63, idx: 0, key: 'A' },
  { note: 'D4', freq: 293.66, idx: 1, key: 'S' },
  { note: 'E4', freq: 329.63, idx: 2, key: 'D' },
  { note: 'F4', freq: 349.23, idx: 3, key: 'F' },
  { note: 'G4', freq: 392.00, idx: 4, key: 'G' },
  { note: 'A4', freq: 440.00, idx: 5, key: 'H' },
  { note: 'B4', freq: 493.88, idx: 6, key: 'J' },
  { note: 'C5', freq: 523.25, idx: 7, key: 'K' },
];

// Positioned over the exact seams of the 8-white-key octave (in % of keybed width)
const BLACK_KEYS = [
  { note: 'C#4', freq: 277.18, idx: 0, key: 'W', leftPct: 12.5 },
  { note: 'D#4', freq: 311.13, idx: 1, key: 'E', leftPct: 25.0 },
  { note: 'F#4', freq: 369.99, idx: 3, key: 'T', leftPct: 50.0 },
  { note: 'G#4', freq: 415.30, idx: 4, key: 'Y', leftPct: 62.5 },
  { note: 'A#4', freq: 466.16, idx: 5, key: 'U', leftPct: 75.0 },
];

const GUITAR_CHORDS = [
  { name: 'Em9', voicing: 'E · G · B · D · F#', desc: 'Ấm áp — Acoustic Dreadnought', freq: '164.8 Hz' },
  { name: 'Cmaj7', voicing: 'C · E · G · B', desc: 'Trong trẻo — Acoustic & Strat', freq: '261.6 Hz' },
  { name: 'G6', voicing: 'G · B · D · E', desc: 'Vang sáng — Folk & Ballad', freq: '196.0 Hz' },
  { name: 'Am9', voicing: 'A · C · E · G · B', desc: 'Sâu lắng — Modern Jazz', freq: '220.0 Hz' },
];

const DRUM_PADS = [
  { part: 'kick', label: 'Kick Bass', code: 'BD-22', sub: 'Trống cái 22 inch · Sub Punch', freq: '58.0 Hz' },
  { part: 'snare', label: 'Snare', code: 'SD-14', sub: 'Trống lẫy 14 inch · Crisp Wire', freq: '210.0 Hz' },
  { part: 'tom', label: 'Rack Tom', code: 'TM-12', sub: 'Vỏ gỗ Maple 6 lớp · Warm Decay', freq: '132.0 Hz' },
  { part: 'cymbal', label: 'Crash Cymbal', code: 'CY-18', sub: 'Hợp kim đồng B20 · Shimmer', freq: '4.2 kHz' },
];

export default function SoundLabSection() {
  const [activeNote, setActiveNote] = useState(null);
  const [activeFreq, setActiveFreq] = useState('440.0 Hz');
  const [activeTab, setActiveTab] = useState('piano');
  const [signalLit, setSignalLit] = useState(false);

  const flashSignal = useCallback((label, freqText, duration = 260) => {
    setActiveNote(label);
    setActiveFreq(freqText);
    setSignalLit(true);
    setTimeout(() => {
      setActiveNote((curr) => (curr === label ? null : curr));
      setSignalLit(false);
    }, duration);
  }, []);

  const triggerPiano = useCallback((k) => {
    soundEngine.playPianoNote(k.freq, 1.5, 0, k.idx);
    flashSignal(k.note, `${k.freq.toFixed(1)} Hz`, 240);
  }, [flashSignal]);

  const triggerChord = useCallback((c) => {
    soundEngine.playGuitarStrum(c.name);
    flashSignal(c.name, c.freq, 460);
  }, [flashSignal]);

  const triggerDrum = useCallback((pad) => {
    soundEngine.playDrumHit(pad.part);
    flashSignal(pad.label, pad.freq, 200);
  }, [flashSignal]);

  // Computer keyboard support for Piano mode (A–K white, W/E/T/Y/U black)
  useEffect(() => {
    if (activeTab !== 'piano') return undefined;
    const allKeys = [...WHITE_KEYS, ...BLACK_KEYS];
    const onKeyDown = (e) => {
      if (e.repeat || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const hit = allKeys.find((k) => k.key === e.key.toUpperCase());
      if (hit) triggerPiano(hit);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, triggerPiano]);

  const engineLabel = activeTab === 'piano' ? 'CONCERT GRAND PCM' : activeTab === 'guitar' ? 'RESONANT STRING' : 'STUDIO KIT B20';

  return (
    <section className="py-24 lg:py-28 border-t border-white/[0.08] bg-obsidian-950">
      <div className="container">
        {/* Editorial Intro */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-primary-400 mb-2">Phòng thử âm trực tiếp</p>
            <h2 className="text-3xl sm:text-4xl font-heading font-medium text-ink-primary leading-tight">
              Cảm nhận âm sắc ngay trên bàn phím
            </h2>
          </div>
          <p className="text-sm text-ink-secondary max-w-md leading-relaxed">
            Nhấn trực tiếp các phím đàn, hợp âm hoặc gõ phím máy tính <span className="font-mono text-ink-primary">A–K</span> để kiểm tra độ ngân thực tế của Web Audio Engine.
          </p>
        </div>

        {/* TACTILE HARDWARE SYNTHESIZER CHASSIS (Teenage Engineering / Roland Inspired) */}
        <div className="synth-chassis rounded-2xl border border-white/[0.1] p-5 sm:p-7 lg:p-8 relative overflow-hidden">
          {/* Machined Corner Screw Details */}
          <span aria-hidden="true" className="hidden sm:block absolute top-3 left-3 w-2 h-2 rounded-full bg-[#0a0a09] border border-white/[0.12]" />
          <span aria-hidden="true" className="hidden sm:block absolute top-3 right-3 w-2 h-2 rounded-full bg-[#0a0a09] border border-white/[0.12]" />
          <span aria-hidden="true" className="hidden sm:block absolute bottom-3 left-3 w-2 h-2 rounded-full bg-[#0a0a09] border border-white/[0.12]" />
          <span aria-hidden="true" className="hidden sm:block absolute bottom-3 right-3 w-2 h-2 rounded-full bg-[#0a0a09] border border-white/[0.12]" />

          {/* TOP CONTROL DECK: Silkscreen Brand + OLED Readout + Hardware Mode Switches */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pb-6 mb-6 border-b border-white/[0.08]">
            {/* Left: Model Silkscreen + Power/Signal LED */}
            <div className="lg:col-span-3 flex items-center justify-between lg:justify-start gap-4">
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-center gap-1">
                  <span className={`synth-led ${signalLit ? 'is-lit' : ''}`} />
                  <span className="font-mono text-[9px] text-ink-muted">SIG</span>
                </div>
                <div>
                  <p className="font-mono text-xs text-ink-primary tracking-wider">MELODY · MK-01</p>
                  <p className="font-mono text-[10px] text-ink-muted mt-0.5">48kHz / 24-BIT ENGINE</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 lg:hidden">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-400" />
                <span className="font-mono text-[10px] text-primary-400">ON</span>
              </div>
            </div>

            {/* Center: Recessed OLED Hardware Screen */}
            <div className="lg:col-span-5 rounded-lg bg-[#090908] border border-white/[0.09] px-4 py-3 shadow-[inset_0_2px_10px_rgba(0,0,0,0.9)] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] text-ink-muted tracking-wide">{engineLabel}</p>
                <p className="font-mono text-lg sm:text-xl text-primary-400 font-medium mt-0.5 tnum truncate">
                  {activeNote ? activeNote : 'READY'}
                </p>
              </div>
              <div className="text-right shrink-0 border-l border-white/[0.08] pl-4">
                <p className="font-mono text-[10px] text-ink-muted">FREQ</p>
                <p className="font-mono text-sm text-ink-primary mt-0.5 tnum">{activeFreq}</p>
              </div>
            </div>

            {/* Right: Hardware Mode Toggle Buttons */}
            <div className="lg:col-span-4 flex items-center justify-start lg:justify-end gap-2">
              {[
                { id: 'piano', label: 'Piano', num: '01' },
                { id: 'guitar', label: 'Guitar', num: '02' },
                { id: 'drums', label: 'Drums', num: '03' },
              ].map((m) => {
                const isOn = activeTab === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveTab(m.id)}
                    className={`synth-pad flex-1 lg:flex-none px-3.5 py-2.5 rounded-lg flex items-center gap-2.5 cursor-pointer ${
                      isOn ? 'is-pressed' : ''
                    }`}
                  >
                    <span className={`synth-led ${isOn ? 'is-lit' : ''}`} />
                    <div className="text-left leading-none">
                      <span className="block font-mono text-[9px] text-ink-muted tnum">{m.num}</span>
                      <span className={`block text-xs mt-0.5 font-medium ${isOn ? 'text-primary-400' : 'text-ink-secondary'}`}>
                        {m.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PLAYABLE HARDWARE BED */}
          {activeTab === 'piano' && (
            <div className="rounded-xl bg-[#090908] p-3 sm:p-4 border border-white/[0.08] shadow-[inset_0_4px_18px_rgba(0,0,0,0.9)]">
              {/* Classic Crimson-Ebony Piano Felt Rail */}
              <div className="h-1.5 w-full rounded-t-sm bg-gradient-to-r from-[#2c1210] via-[#4a1c17] to-[#2c1210] mb-1 border-b border-black/60" />

              {/* Authentic Layered 2-Tier Keybed */}
              <div className="relative h-52 sm:h-60 select-none">
                {/* White Keys Row */}
                <div className="grid grid-cols-8 gap-1 sm:gap-1.5 h-full">
                  {WHITE_KEYS.map((k) => {
                    const pressed = activeNote === k.note;
                    return (
                      <button
                        key={k.note}
                        type="button"
                        onMouseDown={() => triggerPiano(k)}
                        onTouchStart={(e) => {
                          e.preventDefault();
                          triggerPiano(k);
                        }}
                        className={`synth-key-white relative rounded-b-lg flex flex-col justify-end items-center pb-3.5 cursor-pointer focus:outline-none ${
                          pressed ? 'is-pressed' : ''
                        }`}
                      >
                        <span className={`font-mono text-[10px] mb-1 px-1.5 py-0.5 rounded bg-black/10 ${pressed ? 'text-obsidian-950 font-semibold' : 'text-black/45'}`}>
                          {k.key}
                        </span>
                        <span className={`font-mono text-xs font-medium ${pressed ? 'text-obsidian-950' : 'text-[#24211c]'}`}>
                          {k.note}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Black Keys Physically Overlaid on Seams */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[58%]">
                  {BLACK_KEYS.map((k) => {
                    const pressed = activeNote === k.note;
                    return (
                      <button
                        key={k.note}
                        type="button"
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          triggerPiano(k);
                        }}
                        onTouchStart={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          triggerPiano(k);
                        }}
                        style={{ left: `calc(${k.leftPct}% - 4.4%)`, width: '8.8%' }}
                        className={`synth-key-black pointer-events-auto absolute top-0 h-full rounded-b-md flex flex-col justify-end items-center pb-2.5 cursor-pointer focus:outline-none ${
                          pressed ? 'is-pressed' : ''
                        }`}
                      >
                        <span className={`font-mono text-[9px] mb-0.5 ${pressed ? 'text-obsidian-950 font-semibold' : 'text-ink-muted'}`}>
                          {k.key}
                        </span>
                        <span className={`font-mono text-[10px] hidden sm:inline ${pressed ? 'text-obsidian-950 font-semibold' : 'text-ink-secondary'}`}>
                          {k.note}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'guitar' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {GUITAR_CHORDS.map((c, idx) => {
                const pressed = activeNote === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onMouseDown={() => triggerChord(c)}
                    className={`synth-pad rounded-xl p-5 text-left cursor-pointer flex flex-col justify-between min-h-[152px] ${
                      pressed ? 'is-pressed' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-mono text-[11px] text-ink-muted tnum">PAD 0{idx + 1}</span>
                      <span className={`synth-led ${pressed ? 'is-lit' : ''}`} />
                    </div>
                    <div className="mt-4">
                      <p className={`text-3xl font-heading font-medium ${pressed ? 'text-primary-400' : 'text-ink-primary'}`}>
                        {c.name}
                      </p>
                      <p className="font-mono text-[11px] text-primary-400/80 mt-1">{c.voicing}</p>
                      <p className="text-xs text-ink-secondary mt-2">{c.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'drums' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {DRUM_PADS.map((pad) => {
                const pressed = activeNote === pad.label;
                return (
                  <button
                    key={pad.part}
                    type="button"
                    onMouseDown={() => triggerDrum(pad)}
                    className={`synth-pad rounded-xl p-5 text-left cursor-pointer flex flex-col justify-between min-h-[152px] ${
                      pressed ? 'is-pressed' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-mono text-[11px] text-ink-muted">{pad.code}</span>
                      <span className={`synth-led ${pressed ? 'is-lit' : ''}`} />
                    </div>
                    <div className="mt-4">
                      <p className={`text-2xl font-heading font-medium ${pressed ? 'text-primary-400' : 'text-ink-primary'}`}>
                        {pad.label}
                      </p>
                      <p className="text-xs text-ink-secondary mt-2">{pad.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
