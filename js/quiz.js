/**
 * KeyFret — Optional Lightweight Fretboard Note-Finder Quiz
 */
(function (global) {
  'use strict';

  const Theory = global.KeyFret.Theory;
  const I18n = global.KeyFret.I18n;
  const AudioEngine = global.KeyFret.Audio;

  class FretQuiz {
    constructor(onStateChange) {
      this.active = false;
      this.scope = 'name'; // 'name' (any octave) | 'exact' (exact pitch)
      this.targetMidi = null;
      this.correctCount = 0;
      this.totalCount = 0;
      this.streak = 0;
      this.feedback = null; // { key, correct, message }
      this.onStateChange = onStateChange;
      this._nextTimer = null;
    }

    start(tuningId) {
      this.active = true;
      this.correctCount = 0;
      this.totalCount = 0;
      this.streak = 0;
      this.feedback = null;
      this.nextQuestion(tuningId);
    }

    stop() {
      this.active = false;
      this.targetMidi = null;
      this.feedback = null;
      clearTimeout(this._nextTimer);
      this.onStateChange();
    }

    setScope(scope, tuningId) {
      this.scope = scope === 'exact' ? 'exact' : 'name';
      if (this.active) {
        this.nextQuestion(tuningId);
      }
    }

    nextQuestion(tuningId) {
      clearTimeout(this._nextTimer);
      this.feedback = null;
      const range = Theory.getTuningRange(tuningId);
      // Keep quiz notes within practical frets 0–15 range (minMidi to minMidi + 39)
      const maxQuizMidi = Math.min(range.maxMidi, range.minMidi + 36);
      let nextMidi = this.targetMidi;
      let guard = 0;
      while (nextMidi === this.targetMidi && guard < 12) {
        nextMidi = range.minMidi + Math.floor(Math.random() * (maxQuizMidi - range.minMidi + 1));
        guard++;
      }
      this.targetMidi = nextMidi;
      AudioEngine.playPiano(this.targetMidi, 0.05, 0.8);
      this.onStateChange();
    }

    replay() {
      if (this.targetMidi !== null) {
        AudioEngine.playPiano(this.targetMidi, 0, 0.85);
      }
    }

    checkFretAnswer({ stringIndex, fret, midi }, accidental, tuningId) {
      if (!this.active || this.targetMidi === null) return;
      const key = `${stringIndex}-${fret}`;
      const isMatch = this.scope === 'exact'
        ? midi === this.targetMidi
        : Theory.midiToPitchClass(midi) === Theory.midiToPitchClass(this.targetMidi);

      this.totalCount++;
      const clickedLabel = Theory.midiToNoteName(midi, accidental, this.scope === 'exact');
      const targetLabel = Theory.midiToNoteName(this.targetMidi, accidental, this.scope === 'exact');

      if (isMatch) {
        this.correctCount++;
        this.streak++;
        this.feedback = {
          key,
          correct: true,
          message: I18n.t('quizCorrectMsg', { note: targetLabel }),
        };
        this.onStateChange();
        clearTimeout(this._nextTimer);
        this._nextTimer = setTimeout(() => {
          if (this.active) this.nextQuestion(tuningId);
        }, 950);
      } else {
        this.streak = 0;
        this.feedback = {
          key,
          correct: false,
          message: I18n.t('quizWrongMsg', { clicked: clickedLabel, target: targetLabel }),
        };
        this.onStateChange();
      }
    }
  }

  global.KeyFret = global.KeyFret || {};
  global.KeyFret.FretQuiz = FretQuiz;
})(window);
