/**
 * KeyFret — Interactive Piano Keyboard Component
 * Covers the exact pitch range of the guitar fretboard (E2–E6, 49 keys in Standard Tuning).
 */
(function (global) {
  'use strict';

  const Theory = global.KeyFret.Theory;

  // Slightly asymmetric real-piano black key offsets relative to the boundary before each black key
  const BLACK_KEY_OFFSETS = {
    1: 0.58, // C#
    3: 0.42, // D#
    6: 0.60, // F#
    8: 0.50, // G#
    10: 0.40, // A#
  };

  // Computer keyboard mapping covering C4 (60) through F5 (77)
  const KEYBOARD_MAP = {
    KeyA: { midi: 60, label: 'A' }, // C4
    KeyW: { midi: 61, label: 'W' }, // C#4
    KeyS: { midi: 62, label: 'S' }, // D4
    KeyE: { midi: 63, label: 'E' }, // D#4
    KeyD: { midi: 64, label: 'D' }, // E4
    KeyF: { midi: 65, label: 'F' }, // F4
    KeyT: { midi: 66, label: 'T' }, // F#4
    KeyG: { midi: 67, label: 'G' }, // G4
    KeyY: { midi: 68, label: 'Y' }, // G#4
    KeyH: { midi: 69, label: 'H' }, // A4
    KeyU: { midi: 70, label: 'U' }, // A#4
    KeyJ: { midi: 71, label: 'J' }, // B4
    KeyK: { midi: 72, label: 'K' }, // C5
    KeyO: { midi: 73, label: 'O' }, // C#5
    KeyL: { midi: 74, label: 'L' }, // D5
    KeyP: { midi: 75, label: 'P' }, // D#5
    Semicolon: { midi: 76, label: ';' }, // E5
    Quote: { midi: 77, label: "'" }, // F5
  };

  const MIDI_TO_KEY_HINT = Object.fromEntries(
    Object.values(KEYBOARD_MAP).map((entry) => [entry.midi, entry.label])
  );

  class PianoView {
    constructor(container, onKeyPress) {
      this.container = container;
      this.onKeyPress = onKeyPress;
      this.keyMap = new Map(); // midi -> { el, badgeEl, noteEl, isBlack }
      this.minMidi = 40;
      this.maxMidi = 88;
      this.isPointerDown = false;
      this.lastDraggedMidi = null;
      this.allowGlissando = true;

      window.addEventListener('pointerup', () => {
        this.isPointerDown = false;
        this.lastDraggedMidi = null;
      });
    }

    renderStructure(minMidi, maxMidi) {
      this.minMidi = minMidi;
      this.maxMidi = maxMidi;
      this.keyMap.clear();
      this.container.innerHTML = '';

      const whiteMidis = [];
      for (let m = minMidi; m <= maxMidi; m++) {
        if (!Theory.isBlackKey(m)) whiteMidis.push(m);
      }

      const whiteCount = whiteMidis.length;
      const whiteWidthPct = 100 / whiteCount;
      const blackWidthPct = whiteWidthPct * 0.62;

      const scrollWrap = document.createElement('div');
      scrollWrap.className = 'piano-scroll';

      const keyboardEl = document.createElement('div');
      keyboardEl.className = 'piano-keyboard';
      keyboardEl.style.setProperty('--white-count', String(whiteCount));

      // White keys row
      const whiteLayer = document.createElement('div');
      whiteLayer.className = 'piano-white-layer';

      // Black keys absolute overlay
      const blackLayer = document.createElement('div');
      blackLayer.className = 'piano-black-layer';

      let whiteIndex = 0;

      for (let m = minMidi; m <= maxMidi; m++) {
        const isBlack = Theory.isBlackKey(m);
        const pc = Theory.midiToPitchClass(m);
        const oct = Theory.midiToOctave(m);
        const keyBtn = document.createElement('button');
        keyBtn.type = 'button';
        keyBtn.className = isBlack ? 'piano-key is-black' : 'piano-key is-white';
        keyBtn.dataset.midi = String(m);
        keyBtn.setAttribute('aria-label', Theory.midiToNoteName(m, 'sharp', true));

        if (!isBlack) {
          keyBtn.style.width = `${whiteWidthPct}%`;

          // Active/scale highlight pill inside key
          const badgeEl = document.createElement('span');
          badgeEl.className = 'piano-key-badge';
          keyBtn.appendChild(badgeEl);

          // Optional computer keyboard shortcut hint
          if (MIDI_TO_KEY_HINT[m]) {
            const kbdEl = document.createElement('span');
            kbdEl.className = 'piano-kbd-hint';
            kbdEl.textContent = MIDI_TO_KEY_HINT[m];
            keyBtn.appendChild(kbdEl);
          }

          // Bottom reference label for C octaves (especially C4 Middle C) & boundary notes
          const noteEl = document.createElement('span');
          noteEl.className = 'piano-key-label';
          if (pc === 0 || m === minMidi || m === maxMidi) {
            noteEl.textContent = `${Theory.pitchClassToName(pc)}${oct}`;
            noteEl.classList.add('is-landmark');
            if (m === 60) noteEl.classList.add('is-middle-c');
          }
          keyBtn.appendChild(noteEl);

          whiteLayer.appendChild(keyBtn);
          this.keyMap.set(m, { el: keyBtn, badgeEl, noteEl, isBlack: false });
          whiteIndex++;
        } else {
          // Position black key between the previous white key (whiteIndex - 1) and current whiteIndex
          const offsetRatio = BLACK_KEY_OFFSETS[pc] || 0.5;
          const leftPct = whiteIndex * whiteWidthPct - blackWidthPct * offsetRatio;
          keyBtn.style.left = `${leftPct}%`;
          keyBtn.style.width = `${blackWidthPct}%`;

          const badgeEl = document.createElement('span');
          badgeEl.className = 'piano-key-badge';
          keyBtn.appendChild(badgeEl);

          if (MIDI_TO_KEY_HINT[m]) {
            const kbdEl = document.createElement('span');
            kbdEl.className = 'piano-kbd-hint';
            kbdEl.textContent = MIDI_TO_KEY_HINT[m];
            keyBtn.appendChild(kbdEl);
          }

          blackLayer.appendChild(keyBtn);
          this.keyMap.set(m, { el: keyBtn, badgeEl, noteEl: null, isBlack: true });
        }

        keyBtn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this.isPointerDown = true;
          this.lastDraggedMidi = m;
          this.triggerPressPulse(m);
          this.onKeyPress(m);
        });

        keyBtn.addEventListener('pointerenter', () => {
          if (this.isPointerDown && this.allowGlissando && this.lastDraggedMidi !== m) {
            this.lastDraggedMidi = m;
            this.triggerPressPulse(m);
            this.onKeyPress(m);
          }
        });
      }

      keyboardEl.appendChild(whiteLayer);
      keyboardEl.appendChild(blackLayer);
      scrollWrap.appendChild(keyboardEl);
      this.container.appendChild(scrollWrap);
    }

    setGlissandoEnabled(enabled) {
      this.allowGlissando = Boolean(enabled);
    }

    setShowKeyHints(show) {
      this.container.classList.toggle('show-kbd-hints', Boolean(show));
    }

    triggerPressPulse(midi) {
      const entry = this.keyMap.get(midi);
      if (!entry) return;
      entry.el.classList.add('is-pressed');
      clearTimeout(entry.el._pressTimer);
      entry.el._pressTimer = setTimeout(() => {
        entry.el.classList.remove('is-pressed');
      }, 220);
    }

    updateHighlights(state) {
      const {
        exactMidis,
        octavePitchClasses,
        scalePitchClasses,
        scaleRootPc,
        playingMidi,
        accidental,
        labelMode,
      } = state;

      const effectiveRootPc = scaleRootPc !== null
        ? scaleRootPc
        : (exactMidis.size > 0 ? Theory.midiToPitchClass([...exactMidis][0]) : null);

      this.keyMap.forEach(({ el, badgeEl, isBlack }, midi) => {
        const pc = Theory.midiToPitchClass(midi);
        const isExact = exactMidis.has(midi);
        const isOctave = !isExact && octavePitchClasses && octavePitchClasses.has(pc);
        const isInScale = scalePitchClasses && scalePitchClasses.has(pc);
        const isScaleRoot = isInScale && scaleRootPc === pc;
        const isPlaying = playingMidi === midi;

        el.classList.remove(
          'state-exact',
          'state-octave',
          'state-scale-root',
          'state-scale',
          'state-playing'
        );

        let showBadge = false;

        if (isExact) {
          el.classList.add('state-exact');
          showBadge = true;
        } else if (isOctave) {
          el.classList.add('state-octave');
          showBadge = true;
        } else if (isScaleRoot) {
          el.classList.add('state-scale-root');
          showBadge = true;
        } else if (isInScale) {
          el.classList.add('state-scale');
          showBadge = true;
        }

        if (isPlaying) {
          el.classList.add('state-playing');
          showBadge = true;
        }

        if (showBadge) {
          const text = Theory.formatNoteBadge(midi, {
            labelMode,
            accidental,
            rootPitchClass: effectiveRootPc,
            withOctave: isExact && labelMode === 'note' && !isBlack,
          });
          badgeEl.textContent = text;
        } else {
          badgeEl.textContent = '';
        }
      });
    }
  }

  global.KeyFret = global.KeyFret || {};
  global.KeyFret.PianoView = PianoView;
  global.KeyFret.KEYBOARD_MAP = KEYBOARD_MAP;
})(window);
