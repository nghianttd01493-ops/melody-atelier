import { resolveAssetEntry } from '../../config/assetRegistry';
import { resolveNoteSampleUrl, soundEngine } from '../audio/soundEngine';

// Products for sale use authentic 2D high-resolution studio photography
export function has3DShowcase() {
  return false;
}

export function getDefaultShowcaseMode() {
  return 'image';
}

export function playProductQuickPreview(pack, modelType = 'acoustic') {
  if (!pack) {
    if (modelType === 'piano' || modelType === 'digital_piano' || modelType === 'keyboard') {
      soundEngine.playPianoArpeggio();
    } else if (modelType === 'drums' || modelType === 'edrums') {
      soundEngine.playDrumGroove();
    } else if (modelType === 'violin') {
      soundEngine.playViolinPhrase();
    } else {
      soundEngine.playGuitarStrum(modelType === 'electric' ? 'Cmaj7' : 'Em9');
    }
    return;
  }

  const { uiType, notes, chords, pads, tests, channels } = pack;

  if (uiType === 'guitar' && Array.isArray(chords) && chords.length > 0 && notes) {
    const chord = chords[0];
    const urls = (chord.notes || []).map((n) => resolveNoteSampleUrl(notes, n)).filter(Boolean);
    if (urls.length > 0) {
      soundEngine.playSampleChord(urls, { strumMs: 32, gain: 0.72, chordId: chord.id });
      return;
    }
  }

  if ((uiType === 'piano' || uiType === 'violin') && notes) {
    const phrase = Array.isArray(pack.demoPhrase) && pack.demoPhrase.length > 0
      ? pack.demoPhrase.slice(0, 6)
      : uiType === 'violin'
      ? ['G3', 'D4', 'A4', 'E5']
      : ['C4', 'E4', 'G4', 'B4', 'C5'];
    const steps = phrase
      .map((n, idx) => {
        const url = resolveNoteSampleUrl(notes, n);
        return url ? { timeMs: idx * 140, url, gain: 0.85, duration: 1.6, meta: { note: n } } : null;
      })
      .filter(Boolean);
    if (steps.length > 0) {
      soundEngine.scheduleSequence(steps);
      return;
    }
  }

  if (uiType === 'drums' && Array.isArray(pads) && pads.length > 0) {
    const findPad = (id) =>
      pads.find((p) => p.id === id) ||
      pads.find((p) => p.id.toLowerCase().includes(id.split('-')[0])) ||
      null;
    const kick = findPad('kick');
    const snare = findPad('snare');
    const hihat = findPad('hihat-closed');
    const crash = findPad('crash');
    const steps = [
      kick && { timeMs: 0, url: kick.file, gain: 0.9 },
      crash && { timeMs: 0, url: crash.file, gain: 0.6 },
      hihat && { timeMs: 180, url: hihat.file, gain: 0.65 },
      snare && { timeMs: 360, url: snare.file, gain: 0.85 },
      kick && { timeMs: 540, url: kick.file, gain: 0.9 },
      hihat && { timeMs: 720, url: hihat.file, gain: 0.65 },
      snare && { timeMs: 900, url: snare.file, gain: 0.85 },
    ].filter(Boolean);
    if (steps.length > 0) {
      soundEngine.scheduleSequence(steps);
      return;
    }
  }

  if (uiType === 'monitor' && Array.isArray(tests) && tests.length > 0) {
    soundEngine.playSample(tests[0].file, { gain: 0.85, duration: 2.2 });
    return;
  }

  if (uiType === 'mixer' && Array.isArray(channels) && channels.length > 0) {
    channels.slice(0, 3).forEach((ch, idx) => {
      if (ch.file) soundEngine.playSample(ch.file, { gain: 0.55, delay: idx * 0.04, duration: 2.2 });
    });
  }
}
