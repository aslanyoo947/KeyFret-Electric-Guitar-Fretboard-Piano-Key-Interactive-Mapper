/**
 * KeyFret — Interactive 24-Fret Electric Guitar Fretboard Component
 */
(function (global) {
  'use strict';

  const Theory = global.KeyFret.Theory;
  const I18n = global.KeyFret.I18n;

  /**
   * Compute damped logarithmic fret column weights so upper frets (18–24)
   * remain visually authentic yet comfortable to click.
   */
  function buildGridTemplateColumns() {
    const weights = [0.92]; // Column 0: open string zone left of nut
    for (let f = 1; f <= Theory.FRET_COUNT; f++) {
      // Gentle taper from fret 1 to fret 24
      weights.push(Number((Math.pow(0.968, f - 1) * 1.18).toFixed(4)));
    }
    const total = weights.reduce((acc, w) => acc + w, 0);
    return weights.map((w) => `${((w / total) * 100).toFixed(4)}%`).join(' ');
  }

  class FretboardView {
    constructor(container, onFretClick) {
      this.container = container;
      this.onFretClick = onFretClick;
      this.gridTemplate = buildGridTemplateColumns();
      this.tuningId = 'standard';
      this.flipped = false;
      this.cellMap = new Map(); // key: `${stringIndex}-${fret}` -> { cell, dot, label }
      this.stringElMap = new Map(); // stringIndex -> string line element
    }

    /**
     * Build the full 6-string × 25-column (Open + 24 frets) DOM structure.
     */
    renderStructure(tuningId, flipped) {
      this.tuningId = tuningId;
      this.flipped = flipped;
      this.cellMap.clear();
      this.stringElMap.clear();

      const tuning = Theory.TUNINGS[tuningId] || Theory.TUNINGS.standard;
      // Display order: Standard TAB puts String 1 (index 5, high e) on top, String 6 (index 0, low E) on bottom.
      // Flipped (player POV) puts String 6 (index 0) on top, String 1 (index 5) on bottom.
      const stringOrder = flipped ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];

      this.container.innerHTML = '';

      const wrapper = document.createElement('div');
      wrapper.className = 'fretboard-scroll';

      const boardWrap = document.createElement('div');
      boardWrap.className = 'fretboard-inner';

      // Top fret numbers bar
      const topNumbers = this.createFretNumberRow('top');
      boardWrap.appendChild(topNumbers);

      // Main rosewood/ebony neck surface
      const neck = document.createElement('div');
      neck.className = 'fretboard-neck';
      neck.style.gridTemplateColumns = this.gridTemplate;

      // Fret wires & inlay markers background layer
      const inlaysLayer = document.createElement('div');
      inlaysLayer.className = 'fretboard-inlays-layer';
      inlaysLayer.style.gridTemplateColumns = this.gridTemplate;

      for (let f = 0; f <= Theory.FRET_COUNT; f++) {
        const col = document.createElement('div');
        col.className = 'fret-bg-col';
        if (f === 0) col.classList.add('is-open-col');
        if (f === 1) col.classList.add('is-after-nut');

        if (Theory.SINGLE_DOT_FRETS.has(f)) {
          const inlay = document.createElement('span');
          inlay.className = 'fret-inlay-dot';
          col.appendChild(inlay);
        } else if (Theory.DOUBLE_DOT_FRETS.has(f)) {
          const inlayTop = document.createElement('span');
          inlayTop.className = 'fret-inlay-dot is-double-top';
          const inlayBot = document.createElement('span');
          inlayBot.className = 'fret-inlay-dot is-double-bottom';
          col.appendChild(inlayTop);
          col.appendChild(inlayBot);
        }
        inlaysLayer.appendChild(col);
      }
      neck.appendChild(inlaysLayer);

      // Strings & interactive fret cells
      stringOrder.forEach((stringIndex, visualRow) => {
        const openMidi = tuning.strings[stringIndex];
        // Realistic string gauge: stringIndex 0 (low E) is thickest, 5 (high e) is thinnest
        const gaugePx = [3.1, 2.6, 2.15, 1.75, 1.4, 1.15][stringIndex];
        const isWound = stringIndex <= 2;

        const rowEl = document.createElement('div');
        rowEl.className = 'fret-string-row';
        rowEl.style.gridTemplateColumns = this.gridTemplate;
        rowEl.dataset.stringIndex = String(stringIndex);

        // Continuous metallic string visual line
        const stringLine = document.createElement('div');
        stringLine.className = `guitar-string-line${isWound ? ' is-wound' : ''}`;
        stringLine.style.height = `${gaugePx}px`;
        rowEl.appendChild(stringLine);
        this.stringElMap.set(stringIndex, stringLine);

        for (let fret = 0; fret <= Theory.FRET_COUNT; fret++) {
          const midi = openMidi + fret;
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = `fret-cell${fret === 0 ? ' is-open' : ''}`;
          cell.dataset.string = String(stringIndex);
          cell.dataset.fret = String(fret);
          cell.dataset.midi = String(midi);

          const stringNum = 6 - stringIndex;
          const noteLabel = Theory.midiToNoteName(midi, 'sharp', true);
          cell.setAttribute('aria-label', `String ${stringNum}, Fret ${fret}, ${noteLabel}`);

          const dot = document.createElement('span');
          dot.className = 'fret-note-dot';

          if (fret === 0) {
            // Subtle open-string label when idle
            const openTag = document.createElement('span');
            openTag.className = 'open-string-idle';
            openTag.textContent = tuning.stringLabels[stringIndex];
            cell.appendChild(openTag);
          }

          cell.appendChild(dot);

          cell.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            this.pluckStringAnimation(stringIndex);
            this.onFretClick({ stringIndex, fret, midi, visualRow });
          });

          rowEl.appendChild(cell);
          this.cellMap.set(`${stringIndex}-${fret}`, { cell, dot, midi, stringIndex, fret });
        }

        neck.appendChild(rowEl);
      });

      boardWrap.appendChild(neck);

      // Bottom fret numbers bar
      const bottomNumbers = this.createFretNumberRow('bottom');
      boardWrap.appendChild(bottomNumbers);

      wrapper.appendChild(boardWrap);
      this.container.appendChild(wrapper);
    }

    createFretNumberRow(pos) {
      const row = document.createElement('div');
      row.className = `fret-numbers-row is-${pos}`;
      row.style.gridTemplateColumns = this.gridTemplate;

      for (let f = 0; f <= Theory.FRET_COUNT; f++) {
        const span = document.createElement('span');
        span.className = 'fret-number-item';
        if (f === 0) {
          span.textContent = pos === 'top' ? I18n.t('openStringLabel') : '0';
          span.classList.add('is-open-label');
        } else {
          span.textContent = String(f);
          if (Theory.DOUBLE_DOT_FRETS.has(f)) {
            span.classList.add('is-octave-marker');
          } else if (Theory.SINGLE_DOT_FRETS.has(f)) {
            span.classList.add('is-dot-marker');
          }
        }
        row.appendChild(span);
      }
      return row;
    }

    updateLabelsOnly() {
      const openLabels = this.container.querySelectorAll('.fret-numbers-row.is-top .is-open-label');
      openLabels.forEach((el) => {
        el.textContent = I18n.t('openStringLabel');
      });
    }

    pluckStringAnimation(stringIndex) {
      const line = this.stringElMap.get(stringIndex);
      if (!line) return;
      line.classList.remove('is-vibrating');
      // Force reflow so rapid re-plucks animate cleanly
      void line.offsetWidth;
      line.classList.add('is-vibrating');
      clearTimeout(line._vibTimer);
      line._vibTimer = setTimeout(() => {
        line.classList.remove('is-vibrating');
      }, 420);
    }

    /**
     * Apply visual highlight state across all 6×25 cells.
     */
    updateHighlights(state) {
      const {
        exactMidis,       // Set<number>
        octavePitchClasses, // Set<number> (same note name across other octaves)
        clickedFretKey,   // `${stringIndex}-${fret}` or null
        heldFretKeys,     // Set<string>
        scalePitchClasses, // Set<number> or null
        scaleRootPc,      // number or null
        playingMidi,      // number or null
        accidental,
        labelMode,
        quizFeedback,     // { key, correct } or null
      } = state;

      const effectiveRootPc = scaleRootPc !== null
        ? scaleRootPc
        : (exactMidis.size > 0 ? Theory.midiToPitchClass([...exactMidis][0]) : null);

      this.cellMap.forEach(({ cell, dot, midi, stringIndex, fret }, key) => {
        const pc = Theory.midiToPitchClass(midi);
        const isClicked = clickedFretKey === key;
        const isHeldFret = heldFretKeys && heldFretKeys.has(key);
        const isExact = exactMidis.has(midi);
        const isSameNameOtherOctave = !isExact && octavePitchClasses && octavePitchClasses.has(pc);
        const isInScale = scalePitchClasses && scalePitchClasses.has(pc);
        const isScaleRoot = isInScale && scaleRootPc === pc;
        const isPlaying = playingMidi === midi;

        cell.classList.remove(
          'state-exact',
          'state-clicked',
          'state-octave',
          'state-scale-root',
          'state-scale',
          'state-playing',
          'state-quiz-hit',
          'state-quiz-miss'
        );

        let visible = false;
        let showOctaveNum = false;

        if (isClicked || isHeldFret) {
          cell.classList.add('state-exact', 'state-clicked');
          visible = true;
          showOctaveNum = labelMode === 'note';
        } else if (isExact) {
          cell.classList.add('state-exact');
          visible = true;
          showOctaveNum = labelMode === 'note';
        } else if (isSameNameOtherOctave) {
          cell.classList.add('state-octave');
          visible = true;
          showOctaveNum = labelMode === 'note';
        } else if (isScaleRoot) {
          cell.classList.add('state-scale-root');
          visible = true;
        } else if (isInScale) {
          cell.classList.add('state-scale');
          visible = true;
        }

        if (isPlaying) {
          cell.classList.add('state-playing');
          visible = true;
        }

        if (quizFeedback && quizFeedback.key === key) {
          cell.classList.add(quizFeedback.correct ? 'state-quiz-hit' : 'state-quiz-miss');
          visible = true;
        }

        // Always set hover text and active badge text cleanly
        const badgeText = Theory.formatNoteBadge(midi, {
          labelMode,
          accidental,
          rootPitchClass: effectiveRootPc,
          withOctave: showOctaveNum,
        });

        dot.textContent = badgeText;
        // Hover tooltip shows concise note name + octave
        const hoverNote = Theory.midiToNoteName(midi, accidental, true);
        cell.dataset.hoverNote = hoverNote;
        cell.classList.toggle('has-active-dot', visible);
      });
    }
  }

  global.KeyFret = global.KeyFret || {};
  global.KeyFret.FretboardView = FretboardView;
})(window);
