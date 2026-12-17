/**
 * KeyFret — Main Application Controller
 * Orchestrates Guitar ↔ Piano mapping, Scale Extension, All-Octave Note Names,
 * Chord Hold & Detection, Scale Playback, Keyboard Shortcuts, and Bilingual UI.
 */
(function (global) {
  'use strict';

  const Theory = global.KeyFret.Theory;
  const I18n = global.KeyFret.I18n;
  const AudioEngine = global.KeyFret.Audio;
  const FretboardView = global.KeyFret.FretboardView;
  const PianoView = global.KeyFret.PianoView;
  const FretQuiz = global.KeyFret.FretQuiz;
  const KEYBOARD_MAP = global.KeyFret.KEYBOARD_MAP;

  const state = {
    mode: 'guitar-to-piano', // 'guitar-to-piano' | 'piano-to-guitar'
    tuningId: 'standard',
    flipped: false,
    accidental: 'sharp',     // 'sharp' | 'flat'
    labelMode: 'note',       // 'note' | 'interval' | 'solfege'
    scaleEnabled: false,
    scaleId: 'major',
    scaleLocked: false,
    lockedScaleRootPc: null,
    lockedScaleRootMidi: null,
    showAllOctaves: false,   // Active in Piano -> Guitar mode (e.g. C4 lights all C on fretboard)
    holdMode: false,         // Multi-note Chord Hold mode
    showKeyHints: false,
    muted: false,

    // Active musical selection
    primaryMidi: null,
    clickedFretKey: null,    // `${stringIndex}-${fret}`
    heldNotes: new Set(),    // Set<number> of MIDI notes when holdMode is ON
    heldFretKeys: new Set(), // Set<string> of exact clicked frets in holdMode
    playingMidi: null,       // Transient animated note during scale/chord playback
    isPlayingSequence: false,
  };

  let fretboard = null;
  let piano = null;
  let quiz = null;
  let playbackTimers = [];
  const activeComputerKeys = new Set();

  // Cached DOM references
  const dom = {};

  function cacheDom() {
    dom.subtitle = document.getElementById('app-subtitle');
    dom.modeGuitarBtn = document.getElementById('mode-guitar-btn');
    dom.modePianoBtn = document.getElementById('mode-piano-btn');
    dom.langToggleBtn = document.getElementById('lang-toggle-btn');
    dom.muteBtn = document.getElementById('mute-btn');
    dom.quizToggleBtn = document.getElementById('quiz-toggle-btn');

    // Control bar
    dom.scaleToggleBtn = document.getElementById('scale-toggle-btn');
    dom.scaleSelect = document.getElementById('scale-select');
    dom.scaleSelectWrap = document.getElementById('scale-select-wrap');
    dom.scaleLockBtn = document.getElementById('scale-lock-btn');
    dom.sameNoteWrap = document.getElementById('same-note-wrap');
    dom.sameNoteBtn = document.getElementById('same-note-btn');
    dom.holdModeBtn = document.getElementById('hold-mode-btn');
    dom.playActionBtn = document.getElementById('play-action-btn');
    dom.clearBtn = document.getElementById('clear-btn');

    // Display & utility controls
    dom.labelBtns = document.querySelectorAll('[data-label-mode]');
    dom.tuningSelect = document.getElementById('tuning-select');
    dom.flipBtn = document.getElementById('flip-btn');
    dom.accidentalBtn = document.getElementById('accidental-btn');
    dom.keyHintsBtn = document.getElementById('key-hints-btn');

    // Quiz drawer
    dom.quizBanner = document.getElementById('quiz-banner');
    dom.quizTargetNote = document.getElementById('quiz-target-note');
    dom.quizPromptLabel = document.getElementById('quiz-prompt-label');
    dom.quizScopeNameBtn = document.getElementById('quiz-scope-name');
    dom.quizScopeExactBtn = document.getElementById('quiz-scope-exact');
    dom.quizReplayBtn = document.getElementById('quiz-replay-btn');
    dom.quizNextBtn = document.getElementById('quiz-next-btn');
    dom.quizScore = document.getElementById('quiz-score');
    dom.quizStreak = document.getElementById('quiz-streak');
    dom.quizFeedback = document.getElementById('quiz-feedback');

    // Inspector bar
    dom.inspectorContent = document.getElementById('inspector-content');
    dom.modeHint = document.getElementById('mode-hint');

    // Section headers & badges
    dom.guitarCard = document.getElementById('guitar-card');
    dom.pianoCard = document.getElementById('piano-card');
    dom.guitarTitle = document.getElementById('guitar-section-title');
    dom.guitarMeta = document.getElementById('guitar-section-meta');
    dom.pianoTitle = document.getElementById('piano-section-title');
    dom.pianoMeta = document.getElementById('piano-section-meta');
    dom.guitarRoleBadge = document.getElementById('guitar-role-badge');
    dom.pianoRoleBadge = document.getElementById('piano-role-badge');

    // Instrument containers
    dom.fretboardContainer = document.getElementById('fretboard-container');
    dom.pianoContainer = document.getElementById('piano-container');

    // Legend & Footer
    dom.legendExact = document.getElementById('legend-exact');
    dom.legendOctave = document.getElementById('legend-octave');
    dom.legendRoot = document.getElementById('legend-root');
    dom.legendScale = document.getElementById('legend-scale');
    dom.footerTip = document.getElementById('footer-tip');
  }

  function stopSequencePlayback() {
    playbackTimers.forEach((id) => clearTimeout(id));
    playbackTimers = [];
    state.playingMidi = null;
    state.isPlayingSequence = false;
  }

  function getActiveMidis() {
    if (state.holdMode) {
      return new Set(state.heldNotes);
    }
    const set = new Set();
    if (state.primaryMidi !== null) set.add(state.primaryMidi);
    return set;
  }

  /**
   * Handle click on a guitar fret.
   */
  function handleFretClick({ stringIndex, fret, midi }) {
    stopSequencePlayback();
    AudioEngine.playGuitar(midi, 0, 0.88);

    // If Quiz mode is active, grade the fretboard click
    if (quiz.active) {
      quiz.checkFretAnswer({ stringIndex, fret, midi }, state.accidental, state.tuningId);
      return;
    }

    // Automatically align mode to Guitar -> Piano when clicking fretboard in single-note mode
    if (state.mode !== 'guitar-to-piano' && !state.holdMode) {
      state.mode = 'guitar-to-piano';
    }

    const fretKey = `${stringIndex}-${fret}`;

    if (state.holdMode) {
      if (state.heldFretKeys.has(fretKey)) {
        state.heldFretKeys.delete(fretKey);
        // Remove MIDI only if no other held fret shares the same MIDI
        const stillHasMidi = [...state.heldFretKeys].some((k) => {
          const [sIdx, fIdx] = k.split('-').map(Number);
          return Theory.TUNINGS[state.tuningId].strings[sIdx] + fIdx === midi;
        });
        if (!stillHasMidi) state.heldNotes.delete(midi);
      } else {
        state.heldFretKeys.add(fretKey);
        state.heldNotes.add(midi);
      }
      state.primaryMidi = state.heldNotes.size > 0 ? midi : null;
      state.clickedFretKey = state.heldFretKeys.has(fretKey) ? fretKey : null;
    } else {
      state.primaryMidi = midi;
      state.clickedFretKey = fretKey;
    }

    piano.triggerPressPulse(midi);
    syncUI();
  }

  /**
   * Handle click / key press on a piano key.
   */
  function handlePianoKeyPress(midi) {
    stopSequencePlayback();
    AudioEngine.playPiano(midi, 0, 0.86);

    if (quiz.active) {
      // Auditioning piano during quiz simply plays the key without disrupting quiz state
      return;
    }

    if (state.mode !== 'piano-to-guitar' && !state.holdMode) {
      state.mode = 'piano-to-guitar';
    }

    if (state.holdMode) {
      if (state.heldNotes.has(midi)) {
        state.heldNotes.delete(midi);
        // Also remove any fret keys matching this MIDI
        [...state.heldFretKeys].forEach((k) => {
          const [sIdx, fIdx] = k.split('-').map(Number);
          if (Theory.TUNINGS[state.tuningId].strings[sIdx] + fIdx === midi) {
            state.heldFretKeys.delete(k);
          }
        });
      } else {
        state.heldNotes.add(midi);
      }
      state.primaryMidi = state.heldNotes.size > 0 ? midi : null;
      state.clickedFretKey = null;
    } else {
      state.primaryMidi = midi;
      state.clickedFretKey = null;
    }

    syncUI();
  }

  /**
   * Play active chord (in Hold mode) or active scale (when Scale Extension is ON).
   */
  function getActiveScaleRoot() {
    if (!state.scaleEnabled) return { pc: null, midi: null };
    if (state.scaleLocked && state.lockedScaleRootPc !== null) {
      return { pc: state.lockedScaleRootPc, midi: state.lockedScaleRootMidi };
    }
    if (state.primaryMidi !== null) {
      return { pc: Theory.midiToPitchClass(state.primaryMidi), midi: state.primaryMidi };
    }
    return { pc: null, midi: null };
  }

  function unlockScale() {
    state.scaleLocked = false;
    state.lockedScaleRootPc = null;
    state.lockedScaleRootMidi = null;
  }

  function handlePlayAction() {
    stopSequencePlayback();
    const instrument = state.mode === 'piano-to-guitar' ? 'piano' : 'guitar';

    if (state.holdMode && state.heldNotes.size > 0) {
      const sorted = [...state.heldNotes].sort((a, b) => a - b);
      state.isPlayingSequence = true;
      AudioEngine.playChord(sorted, instrument, 0.055);
      sorted.forEach((m, idx) => {
        const tId = setTimeout(() => {
          state.playingMidi = m;
          piano.triggerPressPulse(m);
          renderHighlights();
        }, idx * 55);
        playbackTimers.push(tId);
      });
      const endId = setTimeout(() => {
        state.playingMidi = null;
        state.isPlayingSequence = false;
        renderHighlights();
      }, sorted.length * 55 + 320);
      playbackTimers.push(endId);
      return;
    }

    const scaleRoot = getActiveScaleRoot();
    if (state.scaleEnabled && scaleRoot.midi !== null) {
      const range = Theory.getTuningRange(state.tuningId);
      // Ensure 1-octave ascending scale fits inside the piano/guitar range
      const startMidi = scaleRoot.midi + 12 <= range.maxMidi
        ? scaleRoot.midi
        : scaleRoot.midi - 12;
      const sequence = Theory.getScaleNoteSequence(startMidi, state.scaleId, 1);
      const stepMs = 230;
      state.isPlayingSequence = true;

      sequence.forEach((m, idx) => {
        const tId = setTimeout(() => {
          state.playingMidi = m;
          if (instrument === 'piano') {
            AudioEngine.playPiano(m, 0, 0.8);
          } else {
            AudioEngine.playGuitar(m, 0, 0.8);
          }
          piano.triggerPressPulse(m);
          renderHighlights();
        }, idx * stepMs);
        playbackTimers.push(tId);
      });

      const endId = setTimeout(() => {
        state.playingMidi = null;
        state.isPlayingSequence = false;
        renderHighlights();
      }, sequence.length * stepMs + 280);
      playbackTimers.push(endId);
      return;
    }

    // Fallback: replay currently selected note
    if (state.primaryMidi !== null) {
      if (instrument === 'piano') {
        AudioEngine.playPiano(state.primaryMidi, 0, 0.85);
      } else {
        AudioEngine.playGuitar(state.primaryMidi, 0, 0.85);
      }
      piano.triggerPressPulse(state.primaryMidi);
    }
  }

  function clearSelection() {
    stopSequencePlayback();
    state.primaryMidi = null;
    state.clickedFretKey = null;
    state.heldNotes.clear();
    state.heldFretKeys.clear();
    unlockScale();
    syncUI();
  }

  function rebuildInstruments() {
    const range = Theory.getTuningRange(state.tuningId);
    fretboard.renderStructure(state.tuningId, state.flipped);
    piano.renderStructure(range.minMidi, range.maxMidi);
    piano.setShowKeyHints(state.showKeyHints);
    piano.setGlissandoEnabled(!state.holdMode);
    syncUI();
  }

  function renderHighlights() {
    const exactMidis = getActiveMidis();
    const octavePitchClasses = new Set();

    // "Show All Same Note Names" highlights all octaves on fretboard in Piano -> Guitar mode
    if (state.mode === 'piano-to-guitar' && state.showAllOctaves && !quiz.active) {
      exactMidis.forEach((m) => octavePitchClasses.add(Theory.midiToPitchClass(m)));
    }

    let scalePitchClasses = null;
    let scaleRootPc = null;
    const scaleRoot = getActiveScaleRoot();

    if (state.scaleEnabled && scaleRoot.pc !== null && !quiz.active) {
      scaleRootPc = scaleRoot.pc;
      scalePitchClasses = Theory.getScalePitchClasses(scaleRootPc, state.scaleId);
    }

    const highlightPayload = {
      exactMidis: quiz.active ? new Set() : exactMidis,
      octavePitchClasses,
      clickedFretKey: quiz.active ? null : state.clickedFretKey,
      heldFretKeys: quiz.active ? new Set() : state.heldFretKeys,
      scalePitchClasses,
      scaleRootPc,
      playingMidi: state.playingMidi,
      accidental: state.accidental,
      labelMode: state.labelMode,
      quizFeedback: quiz.active ? quiz.feedback : null,
    };

    fretboard.updateHighlights(highlightPayload);
    piano.updateHighlights({
      ...highlightPayload,
      // On piano keyboard, keep exact pressed keys crisp without cluttering other octaves unless scale is active
      octavePitchClasses: new Set(),
    });
  }

  function renderInspector() {
    const activeMidis = [...getActiveMidis()].sort((a, b) => a - b);

    if (activeMidis.length === 0) {
      dom.inspectorContent.innerHTML = `<span class="inspector-placeholder">${I18n.t('inspectorEmpty')}</span>`;
      return;
    }

    const chips = [];

    if (state.holdMode && activeMidis.length >= 2) {
      const chord = Theory.detectChord(activeMidis, state.accidental);
      const noteNames = activeMidis.map((m) => Theory.midiToNoteName(m, state.accidental, true)).join(' · ');

      if (chord) {
        chips.push(`
          <div class="inspector-item is-accent">
            <span class="inspector-k">${I18n.t('inspectorChord')}</span>
            <span class="inspector-v">${chord.symbol} <small class="inspector-sub">${I18n.t(chord.nameKey)}</small></span>
          </div>
        `);
      } else {
        chips.push(`
          <div class="inspector-item">
            <span class="inspector-k">${I18n.t('inspectorChord')}</span>
            <span class="inspector-v"><small class="inspector-sub">${I18n.t('inspectorNoChord')}</small></span>
          </div>
        `);
      }

      chips.push(`
        <div class="inspector-item">
          <span class="inspector-k">${I18n.t('inspectorNotesSelected', { n: activeMidis.length })}</span>
          <span class="inspector-v is-mono">${noteNames}</span>
        </div>
      `);
    } else {
      const m = state.primaryMidi !== null ? state.primaryMidi : activeMidis[0];
      const noteFull = Theory.midiToNoteName(m, state.accidental, true);
      const enharmonic = Theory.getEnharmonicPair(m);
      const freq = Theory.midiToFreq(m).toFixed(2);
      const positions = Theory.findFretPositions(
        state.tuningId,
        m,
        state.mode === 'piano-to-guitar' && state.showAllOctaves
      );

      chips.push(`
        <div class="inspector-item is-accent">
          <span class="inspector-k">${I18n.t('inspectorNote')}</span>
          <span class="inspector-v is-mono">${noteFull}${enharmonic ? ` <small class="inspector-sub">(${enharmonic})</small>` : ''}</span>
        </div>
      `);

      chips.push(`
        <div class="inspector-item">
          <span class="inspector-k">${I18n.t('inspectorFreq')}</span>
          <span class="inspector-v is-mono">${freq} Hz</span>
        </div>
      `);

      chips.push(`
        <div class="inspector-item">
          <span class="inspector-k">${I18n.t('inspectorPositions')}</span>
          <span class="inspector-v">${I18n.t('inspectorPositionsCount', { n: positions.length })}</span>
        </div>
      `);
    }

    const scaleRoot = getActiveScaleRoot();
    if (state.scaleEnabled && scaleRoot.pc !== null) {
      const rootPc = scaleRoot.pc;
      const rootName = Theory.pitchClassToName(rootPc, state.accidental);
      const scaleLabel = I18n.t(`scale_${state.scaleId}`);
      const formula = Theory.getScaleFormulaNames(rootPc, state.scaleId, state.accidental).join(' ');
      const lockBadge = state.scaleLocked ? ' 🔒' : '';
      chips.push(`
        <div class="inspector-item is-scale">
          <span class="inspector-k">${I18n.t('inspectorActiveScale')}${lockBadge}</span>
          <span class="inspector-v">${rootName} ${scaleLabel} <small class="inspector-sub is-mono">${formula}</small></span>
        </div>
      `);
    }

    dom.inspectorContent.innerHTML = chips.join('');
  }

  function renderQuizBanner() {
    dom.quizBanner.hidden = !quiz.active;
    dom.quizToggleBtn.classList.toggle('is-active', quiz.active);
    dom.quizToggleBtn.querySelector('.btn-text').textContent = quiz.active
      ? I18n.t('quizBtnActive')
      : I18n.t('quizBtn');

    if (!quiz.active || quiz.targetMidi === null) return;

    const showOctave = quiz.scope === 'exact';
    dom.quizTargetNote.textContent = Theory.midiToNoteName(quiz.targetMidi, state.accidental, showOctave);
    dom.quizPromptLabel.textContent = `${I18n.t('quizPromptFret')} (${I18n.t(showOctave ? 'quizPromptExact' : 'quizPromptAnyOctave')})`;
    dom.quizScopeNameBtn.classList.toggle('is-active', quiz.scope === 'name');
    dom.quizScopeExactBtn.classList.toggle('is-active', quiz.scope === 'exact');
    dom.quizScore.textContent = I18n.t('quizScore', { correct: quiz.correctCount, total: quiz.totalCount });
    dom.quizStreak.textContent = I18n.t('quizStreak', { streak: quiz.streak });

    if (quiz.feedback) {
      dom.quizFeedback.textContent = quiz.feedback.message;
      dom.quizFeedback.className = `quiz-feedback ${quiz.feedback.correct ? 'is-correct' : 'is-wrong'}`;
    } else {
      dom.quizFeedback.textContent = '';
      dom.quizFeedback.className = 'quiz-feedback';
    }
  }

  function applyTranslations() {
    dom.subtitle.textContent = I18n.t('appSubtitle');
    dom.modeGuitarBtn.textContent = I18n.t('modeGuitarToPiano');
    dom.modePianoBtn.textContent = I18n.t('modePianoToGuitar');
    dom.langToggleBtn.textContent = I18n.getLang() === 'zh' ? 'EN' : '中文';

    dom.scaleToggleBtn.querySelector('.switch-label').textContent = I18n.t('scaleLabel');
    dom.scaleToggleBtn.querySelector('.switch-state').textContent = state.scaleEnabled
      ? I18n.t('scaleOn')
      : I18n.t('scaleOff');

    // Update scale dropdown options preserving current selection
    const currentScale = state.scaleId;
    dom.scaleSelect.innerHTML = '';
    Theory.SCALES.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = I18n.t(`scale_${s.id}`);
      dom.scaleSelect.appendChild(opt);
    });
    dom.scaleSelect.value = currentScale;

    if (state.scaleLocked && state.lockedScaleRootPc !== null) {
      const rootName = Theory.pitchClassToName(state.lockedScaleRootPc, state.accidental);
      dom.scaleLockBtn.querySelector('.btn-text').textContent = I18n.t('scaleLockedLabel', { root: rootName });
    } else {
      dom.scaleLockBtn.querySelector('.btn-text').textContent = I18n.t('scaleLockLabel');
    }
    dom.scaleLockBtn.title = I18n.t('scaleLockTooltip');

    dom.sameNoteBtn.querySelector('.switch-label').textContent = I18n.t('sameNoteLabel');
    dom.sameNoteBtn.querySelector('.switch-state').textContent = state.showAllOctaves
      ? I18n.t('scaleOn')
      : I18n.t('scaleOff');
    dom.sameNoteBtn.title = I18n.t('sameNoteTooltip');

    dom.holdModeBtn.querySelector('.switch-label').textContent = I18n.t('holdModeLabel');
    dom.holdModeBtn.querySelector('.switch-state').textContent = state.holdMode
      ? I18n.t('scaleOn')
      : I18n.t('scaleOff');
    dom.holdModeBtn.title = I18n.t('holdModeTooltip');

    dom.playActionBtn.querySelector('.btn-text').textContent = state.holdMode
      ? I18n.t('strumBtn')
      : I18n.t('playScaleBtn');
    dom.clearBtn.querySelector('.btn-text').textContent = I18n.t('clearBtn');

    dom.labelBtns.forEach((btn) => {
      const mode = btn.dataset.labelMode;
      btn.textContent = I18n.t(`display_${mode}`);
    });

    // Tuning select
    const currentTuning = state.tuningId;
    dom.tuningSelect.innerHTML = '';
    Object.keys(Theory.TUNINGS).forEach((id) => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = I18n.t(`tuning_${id}`);
      dom.tuningSelect.appendChild(opt);
    });
    dom.tuningSelect.value = currentTuning;

    dom.flipBtn.querySelector('.btn-text').textContent = I18n.t('flipBtn');
    dom.flipBtn.title = state.flipped ? I18n.t('flipTitleFlipped') : I18n.t('flipTitleStandard');
    dom.accidentalBtn.title = I18n.t('accidentalBtnTitle');
    dom.keyHintsBtn.querySelector('.btn-text').textContent = I18n.t('keyHintsBtn');
    dom.keyHintsBtn.title = I18n.t('keyHintsTitle');

    // Section headers
    const range = Theory.getTuningRange(state.tuningId);
    const rangeStr = `${Theory.midiToNoteName(range.minMidi, 'sharp', true)} – ${Theory.midiToNoteName(range.maxMidi, 'sharp', true)}`;
    const keyCount = range.maxMidi - range.minMidi + 1;

    dom.guitarTitle.textContent = I18n.t('guitarSectionTitle');
    dom.guitarMeta.textContent = I18n.t('guitarSectionMeta', {
      tuning: I18n.t(`tuning_${state.tuningId}`),
      range: rangeStr,
    });
    dom.pianoTitle.textContent = I18n.t('pianoSectionTitle');
    dom.pianoMeta.textContent = I18n.t('pianoSectionMeta', {
      count: keyCount,
      range: rangeStr,
    });

    const isG2P = state.mode === 'guitar-to-piano';
    dom.guitarRoleBadge.textContent = isG2P
      ? (I18n.getLang() === 'zh' ? '输入 · 拨弦' : 'INPUT · PLUCK')
      : (I18n.getLang() === 'zh' ? '映射 · 高亮' : 'MAPPED');
    dom.pianoRoleBadge.textContent = isG2P
      ? (I18n.getLang() === 'zh' ? '映射 · 高亮' : 'MAPPED')
      : (I18n.getLang() === 'zh' ? '输入 · 弹奏' : 'INPUT · PLAY');

    dom.modeHint.textContent = isG2P ? I18n.t('modeGuitarHint') : I18n.t('modePianoHint');

    // Quiz buttons
    dom.quizScopeNameBtn.textContent = I18n.t('quizScopeName');
    dom.quizScopeExactBtn.textContent = I18n.t('quizScopeExact');
    dom.quizReplayBtn.textContent = I18n.t('quizReplay');
    dom.quizNextBtn.textContent = I18n.t('quizNext');

    // Legend
    dom.legendExact.textContent = I18n.t('legendExact');
    dom.legendOctave.textContent = I18n.t('legendOctave');
    dom.legendRoot.textContent = I18n.t('legendRoot');
    dom.legendScale.textContent = I18n.t('legendScale');
    dom.footerTip.textContent = I18n.t('footerTip');

    fretboard.updateLabelsOnly();
  }

  function syncUI() {
    const isG2P = state.mode === 'guitar-to-piano';

    dom.modeGuitarBtn.classList.toggle('is-active', isG2P);
    dom.modePianoBtn.classList.toggle('is-active', !isG2P);
    dom.guitarCard.classList.toggle('is-source-panel', isG2P);
    dom.pianoCard.classList.toggle('is-source-panel', !isG2P);

    dom.scaleToggleBtn.classList.toggle('is-on', state.scaleEnabled);
    dom.scaleSelectWrap.classList.toggle('is-disabled', !state.scaleEnabled);
    dom.scaleSelect.disabled = !state.scaleEnabled;

    const scaleRoot = getActiveScaleRoot();
    const canLockScale = state.scaleEnabled && scaleRoot.pc !== null;
    dom.scaleLockBtn.disabled = !canLockScale;
    dom.scaleLockBtn.classList.toggle('is-locked', state.scaleLocked && canLockScale);

    // Highlight "Show All Same Note Names" prominently in Piano -> Guitar mode
    dom.sameNoteWrap.classList.toggle('is-hidden-mode', isG2P);
    dom.sameNoteBtn.classList.toggle('is-on', state.showAllOctaves);

    dom.holdModeBtn.classList.toggle('is-on', state.holdMode);
    dom.flipBtn.classList.toggle('is-active', state.flipped);
    dom.keyHintsBtn.classList.toggle('is-active', state.showKeyHints);
    dom.muteBtn.classList.toggle('is-muted', state.muted);
    dom.accidentalBtn.textContent = state.accidental === 'sharp' ? '♯' : '♭';

    dom.labelBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.labelMode === state.labelMode);
    });

    const canPlay = (state.holdMode && state.heldNotes.size > 0) ||
      (state.scaleEnabled && scaleRoot.midi !== null);
    dom.playActionBtn.disabled = !canPlay;

    const hasSelection = state.primaryMidi !== null || state.heldNotes.size > 0 || state.scaleLocked;
    dom.clearBtn.disabled = !hasSelection;

    piano.setGlissandoEnabled(!state.holdMode);

    applyTranslations();
    renderHighlights();
    renderInspector();
    renderQuizBanner();
  }

  function bindEvents() {
    dom.modeGuitarBtn.addEventListener('click', () => {
      state.mode = 'guitar-to-piano';
      syncUI();
    });

    dom.modePianoBtn.addEventListener('click', () => {
      state.mode = 'piano-to-guitar';
      syncUI();
    });

    dom.langToggleBtn.addEventListener('click', () => {
      I18n.setLang(I18n.getLang() === 'zh' ? 'en' : 'zh');
      syncUI();
    });

    dom.muteBtn.addEventListener('click', () => {
      state.muted = !state.muted;
      AudioEngine.setMuted(state.muted);
      syncUI();
    });

    dom.scaleToggleBtn.addEventListener('click', () => {
      state.scaleEnabled = !state.scaleEnabled;
      if (!state.scaleEnabled) {
        unlockScale();
      }
      syncUI();
    });

    dom.scaleSelect.addEventListener('change', (e) => {
      state.scaleId = e.target.value;
      syncUI();
    });

    dom.scaleLockBtn.addEventListener('click', () => {
      if (!state.scaleEnabled) return;
      if (state.scaleLocked) {
        unlockScale();
      } else if (state.primaryMidi !== null) {
        state.scaleLocked = true;
        state.lockedScaleRootPc = Theory.midiToPitchClass(state.primaryMidi);
        state.lockedScaleRootMidi = state.primaryMidi;
      }
      syncUI();
    });

    dom.sameNoteBtn.addEventListener('click', () => {
      state.showAllOctaves = !state.showAllOctaves;
      syncUI();
    });

    dom.holdModeBtn.addEventListener('click', () => {
      state.holdMode = !state.holdMode;
      if (state.holdMode && state.primaryMidi !== null) {
        state.heldNotes.add(state.primaryMidi);
        if (state.clickedFretKey) state.heldFretKeys.add(state.clickedFretKey);
      } else if (!state.holdMode) {
        state.heldNotes.clear();
        state.heldFretKeys.clear();
      }
      syncUI();
    });

    dom.playActionBtn.addEventListener('click', handlePlayAction);
    dom.clearBtn.addEventListener('click', clearSelection);

    dom.labelBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.labelMode = btn.dataset.labelMode;
        syncUI();
      });
    });

    dom.tuningSelect.addEventListener('change', (e) => {
      state.tuningId = e.target.value;
      clearSelection();
      rebuildInstruments();
      if (quiz.active) quiz.nextQuestion(state.tuningId);
    });

    dom.flipBtn.addEventListener('click', () => {
      state.flipped = !state.flipped;
      fretboard.renderStructure(state.tuningId, state.flipped);
      syncUI();
    });

    dom.accidentalBtn.addEventListener('click', () => {
      state.accidental = state.accidental === 'sharp' ? 'flat' : 'sharp';
      syncUI();
    });

    dom.keyHintsBtn.addEventListener('click', () => {
      state.showKeyHints = !state.showKeyHints;
      piano.setShowKeyHints(state.showKeyHints);
      syncUI();
    });

    // Quiz events
    dom.quizToggleBtn.addEventListener('click', () => {
      if (quiz.active) {
        quiz.stop();
      } else {
        clearSelection();
        quiz.start(state.tuningId);
      }
      syncUI();
    });

    dom.quizScopeNameBtn.addEventListener('click', () => {
      quiz.setScope('name', state.tuningId);
      syncUI();
    });

    dom.quizScopeExactBtn.addEventListener('click', () => {
      quiz.setScope('exact', state.tuningId);
      syncUI();
    });

    dom.quizReplayBtn.addEventListener('click', () => quiz.replay());
    dom.quizNextBtn.addEventListener('click', () => quiz.nextQuestion(state.tuningId));

    // Computer keyboard shortcuts for playing piano + Space / Escape
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Escape') {
        e.preventDefault();
        clearSelection();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handlePlayAction();
        return;
      }

      const mapped = KEYBOARD_MAP[e.code];
      if (mapped && !activeComputerKeys.has(e.code)) {
        e.preventDefault();
        activeComputerKeys.add(e.code);
        piano.triggerPressPulse(mapped.midi);
        handlePianoKeyPress(mapped.midi);
      }
    });

    window.addEventListener('keyup', (e) => {
      activeComputerKeys.delete(e.code);
    });
  }

  function init() {
    cacheDom();
    fretboard = new FretboardView(dom.fretboardContainer, handleFretClick);
    piano = new PianoView(dom.pianoContainer, handlePianoKeyPress);
    quiz = new FretQuiz(() => syncUI());

    bindEvents();
    rebuildInstruments();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
