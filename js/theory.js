/**
 * KeyFret — Music Theory Engine
 * Pitch/MIDI calculations, guitar tunings, scales, intervals, solfege, and chord recognition.
 */
(function (global) {
  'use strict';

  const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

  const SOLFEGE_SHARP = ['Do', 'Di', 'Re', 'Ri', 'Mi', 'Fa', 'Fi', 'Sol', 'Si', 'La', 'Li', 'Ti'];
  const SOLFEGE_FLAT = ['Do', 'Ra', 'Re', 'Me', 'Mi', 'Fa', 'Se', 'Sol', 'Le', 'La', 'Te', 'Ti'];

  const INTERVAL_LABELS = ['R', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

  const FRET_COUNT = 24;
  const SINGLE_DOT_FRETS = new Set([3, 5, 7, 9, 15, 17, 19, 21]);
  const DOUBLE_DOT_FRETS = new Set([12, 24]);

  /**
   * Guitar tunings defined from String 6 (lowest) to String 1 (highest).
   * Standard 24-fret tuning spans E2 (MIDI 40) to E6 (MIDI 88).
   */
  const TUNINGS = {
    standard: {
      id: 'standard',
      strings: [40, 45, 50, 55, 59, 64], // E2, A2, D3, G3, B3, E4
      stringLabels: ['E', 'A', 'D', 'G', 'B', 'e'],
    },
    dropD: {
      id: 'dropD',
      strings: [38, 45, 50, 55, 59, 64], // D2, A2, D3, G3, B3, E4
      stringLabels: ['D', 'A', 'D', 'G', 'B', 'e'],
    },
    ebStandard: {
      id: 'ebStandard',
      strings: [39, 44, 49, 54, 58, 63], // Eb2, Ab2, Db3, Gb3, Bb3, Eb4
      stringLabels: ['Eb', 'Ab', 'Db', 'Gb', 'Bb', 'eb'],
    },
  };

  /**
   * Supported scales (intervals in semitones from root).
   */
  const SCALES = [
    { id: 'major', intervals: [0, 2, 4, 5, 7, 9, 11], group: 'core' },
    { id: 'minor', intervals: [0, 2, 3, 5, 7, 8, 10], group: 'core' },
    { id: 'majorPentatonic', intervals: [0, 2, 4, 7, 9], group: 'core' },
    { id: 'minorPentatonic', intervals: [0, 3, 5, 7, 10], group: 'core' },
    { id: 'blues', intervals: [0, 3, 5, 6, 7, 10], group: 'extended' },
    { id: 'dorian', intervals: [0, 2, 3, 5, 7, 9, 10], group: 'extended' },
    { id: 'mixolydian', intervals: [0, 2, 4, 5, 7, 9, 10], group: 'extended' },
  ];

  const SCALE_MAP = Object.fromEntries(SCALES.map((s) => [s.id, s]));

  /**
   * Chord templates sorted by specificity for real-time recognition.
   */
  const CHORD_TEMPLATES = [
    { suffix: '', nameKey: 'chord_major', intervals: [0, 4, 7] },
    { suffix: 'm', nameKey: 'chord_minor', intervals: [0, 3, 7] },
    { suffix: '5', nameKey: 'chord_power', intervals: [0, 7] },
    { suffix: 'dim', nameKey: 'chord_dim', intervals: [0, 3, 6] },
    { suffix: 'aug', nameKey: 'chord_aug', intervals: [0, 4, 8] },
    { suffix: 'sus2', nameKey: 'chord_sus2', intervals: [0, 2, 7] },
    { suffix: 'sus4', nameKey: 'chord_sus4', intervals: [0, 5, 7] },
    { suffix: '6', nameKey: 'chord_6', intervals: [0, 4, 7, 9] },
    { suffix: 'm6', nameKey: 'chord_m6', intervals: [0, 3, 7, 9] },
    { suffix: '7', nameKey: 'chord_7', intervals: [0, 4, 7, 10] },
    { suffix: 'maj7', nameKey: 'chord_maj7', intervals: [0, 4, 7, 11] },
    { suffix: 'm7', nameKey: 'chord_m7', intervals: [0, 3, 7, 10] },
    { suffix: 'mMaj7', nameKey: 'chord_mMaj7', intervals: [0, 3, 7, 11] },
    { suffix: 'dim7', nameKey: 'chord_dim7', intervals: [0, 3, 6, 9] },
    { suffix: 'm7b5', nameKey: 'chord_m7b5', intervals: [0, 3, 6, 10] },
    { suffix: 'add9', nameKey: 'chord_add9', intervals: [0, 2, 4, 7] },
    { suffix: 'madd9', nameKey: 'chord_madd9', intervals: [0, 2, 3, 7] },
    { suffix: '9', nameKey: 'chord_9', intervals: [0, 2, 4, 7, 10] },
    { suffix: 'maj9', nameKey: 'chord_maj9', intervals: [0, 2, 4, 7, 11] },
    { suffix: 'm9', nameKey: 'chord_m9', intervals: [0, 2, 3, 7, 10] },
  ];

  function midiToPitchClass(midi) {
    return ((midi % 12) + 12) % 12;
  }

  function midiToOctave(midi) {
    return Math.floor(midi / 12) - 1;
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function isBlackKey(midi) {
    const pc = midiToPitchClass(midi);
    return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
  }

  function pitchClassToName(pc, accidental = 'sharp') {
    const idx = ((pc % 12) + 12) % 12;
    return accidental === 'flat' ? NOTE_NAMES_FLAT[idx] : NOTE_NAMES_SHARP[idx];
  }

  function midiToNoteName(midi, accidental = 'sharp', withOctave = true) {
    const name = pitchClassToName(midiToPitchClass(midi), accidental);
    return withOctave ? `${name}${midiToOctave(midi)}` : name;
  }

  function getEnharmonicPair(midi) {
    const pc = midiToPitchClass(midi);
    const oct = midiToOctave(midi);
    const sharp = NOTE_NAMES_SHARP[pc];
    const flat = NOTE_NAMES_FLAT[pc];
    if (sharp === flat) return null;
    return `${sharp}${oct} / ${flat}${oct}`;
  }

  function getIntervalLabel(midi, rootPitchClass) {
    const semitones = ((midiToPitchClass(midi) - rootPitchClass) % 12 + 12) % 12;
    return INTERVAL_LABELS[semitones];
  }

  function getSolfegeLabel(midi, rootPitchClass = null, accidental = 'sharp') {
    const idx = rootPitchClass === null
      ? midiToPitchClass(midi)
      : ((midiToPitchClass(midi) - rootPitchClass) % 12 + 12) % 12;
    return accidental === 'flat' ? SOLFEGE_FLAT[idx] : SOLFEGE_SHARP[idx];
  }

  /**
   * Format display badge label on fretboard or piano based on user label mode.
   */
  function formatNoteBadge(midi, options = {}) {
    const {
      labelMode = 'note',
      accidental = 'sharp',
      rootPitchClass = null,
      withOctave = false,
    } = options;

    if (labelMode === 'interval' && rootPitchClass !== null) {
      return getIntervalLabel(midi, rootPitchClass);
    }
    if (labelMode === 'solfege') {
      return getSolfegeLabel(midi, rootPitchClass, accidental);
    }
    return midiToNoteName(midi, accidental, withOctave);
  }

  function getScalePitchClasses(rootPitchClass, scaleId) {
    const scale = SCALE_MAP[scaleId] || SCALE_MAP.major;
    const set = new Set();
    for (const interval of scale.intervals) {
      set.add((rootPitchClass + interval) % 12);
    }
    return set;
  }

  function getScaleNoteSequence(rootMidi, scaleId, octaves = 1) {
    const scale = SCALE_MAP[scaleId] || SCALE_MAP.major;
    const notes = [];
    for (let o = 0; o < octaves; o++) {
      for (const interval of scale.intervals) {
        notes.push(rootMidi + o * 12 + interval);
      }
    }
    notes.push(rootMidi + octaves * 12);
    return notes;
  }

  function getScaleFormulaNames(rootPitchClass, scaleId, accidental = 'sharp') {
    const scale = SCALE_MAP[scaleId] || SCALE_MAP.major;
    return scale.intervals.map((iv) => pitchClassToName((rootPitchClass + iv) % 12, accidental));
  }

  function getTuningRange(tuningId) {
    const tuning = TUNINGS[tuningId] || TUNINGS.standard;
    const minMidi = Math.min(...tuning.strings);
    const maxMidi = Math.max(...tuning.strings) + FRET_COUNT;
    return { minMidi, maxMidi };
  }

  /**
   * Find all fretboard positions matching a MIDI note (exact pitch) or pitch class (all octaves).
   */
  function findFretPositions(tuningId, targetMidi, allOctaves = false) {
    const tuning = TUNINGS[tuningId] || TUNINGS.standard;
    const targetPc = midiToPitchClass(targetMidi);
    const positions = [];
    tuning.strings.forEach((openMidi, stringIndex) => {
      for (let fret = 0; fret <= FRET_COUNT; fret++) {
        const midi = openMidi + fret;
        if (midi === targetMidi) {
          positions.push({ stringIndex, fret, midi, exact: true });
        } else if (allOctaves && midiToPitchClass(midi) === targetPc) {
          positions.push({ stringIndex, fret, midi, exact: false });
        }
      }
    });
    return positions;
  }

  /**
   * Identify chord from a set/array of MIDI notes.
   */
  function detectChord(midiNotes, accidental = 'sharp') {
    if (!midiNotes || midiNotes.length < 2) return null;
    const sorted = [...new Set(midiNotes)].sort((a, b) => a - b);
    const bassPc = midiToPitchClass(sorted[0]);
    const uniquePcs = [...new Set(sorted.map(midiToPitchClass))];
    if (uniquePcs.length < 2) return null;

    let bestMatch = null;
    let bestScore = -1;

    for (const rootPc of uniquePcs) {
      const relSet = new Set(uniquePcs.map((pc) => ((pc - rootPc) % 12 + 12) % 12));
      for (const tpl of CHORD_TEMPLATES) {
        if (tpl.intervals.length !== relSet.size) continue;
        const allMatch = tpl.intervals.every((iv) => relSet.has(iv));
        if (!allMatch) continue;

        let score = 10;
        if (rootPc === bassPc) score += 5; // Prefer root-position bass
        if (tpl.intervals.length >= 3) score += 2;
        if (score > bestScore) {
          bestScore = score;
          const rootName = pitchClassToName(rootPc, accidental);
          const bassName = pitchClassToName(bassPc, accidental);
          const symbol = rootPc === bassPc
            ? `${rootName}${tpl.suffix}`
            : `${rootName}${tpl.suffix}/${bassName}`;
          bestMatch = {
            symbol,
            rootPc,
            bassPc,
            rootName,
            nameKey: tpl.nameKey,
            isInversion: rootPc !== bassPc,
          };
        }
      }
    }
    return bestMatch;
  }

  global.KeyFret = global.KeyFret || {};
  global.KeyFret.Theory = {
    FRET_COUNT,
    SINGLE_DOT_FRETS,
    DOUBLE_DOT_FRETS,
    TUNINGS,
    SCALES,
    SCALE_MAP,
    midiToPitchClass,
    midiToOctave,
    midiToFreq,
    isBlackKey,
    pitchClassToName,
    midiToNoteName,
    getEnharmonicPair,
    getIntervalLabel,
    getSolfegeLabel,
    formatNoteBadge,
    getScalePitchClasses,
    getScaleNoteSequence,
    getScaleFormulaNames,
    getTuningRange,
    findFretPositions,
    detectChord,
  };
})(window);
