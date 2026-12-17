/**
 * KeyFret — Bilingual Localization (Simplified Chinese & English)
 */
(function (global) {
  'use strict';

  const DICTIONARY = {
    zh: {
      appTitle: 'KeyFret',
      appSubtitle: '电吉他指板 ↔ 钢琴琴键映射',
      modeGuitarToPiano: '吉他 → 钢琴',
      modePianoToGuitar: '钢琴 → 吉他',
      modeGuitarHint: '点击指板品格，听吉他拨弦并高亮对应音高琴键',
      modePianoHint: '点击钢琴琴键，听钢琴音色并高亮指板对应品格',

      scaleLabel: '音阶扩展',
      scaleOff: '关',
      scaleOn: '开',
      scaleLockLabel: '锁定',
      scaleLockedLabel: '已锁 {root}',
      scaleLockTooltip: '锁定当前音阶主音，方便照着音阶自由点选其他音练习而不切换音阶',
      scaleTypeLabel: '音阶',
      scale_major: '自然大调',
      scale_minor: '自然小调',
      scale_majorPentatonic: '大调五声',
      scale_minorPentatonic: '小调五声',
      scale_blues: '布鲁斯音阶',
      scale_dorian: '多利亚调式',
      scale_mixolydian: '混合利底亚',

      sameNoteLabel: '同音名高亮',
      sameNoteTooltip: '按 C4 时高亮指板上所有八度的 C 品格',
      holdModeLabel: '和弦模式',
      holdModeTooltip: '开启后可同时点选多个音符组成和弦并实时识别',
      playScaleBtn: '试听音阶',
      strumBtn: '扫弦试听',
      clearBtn: '清除',

      displayLabel: '记号',
      display_note: '音名',
      display_interval: '级数',
      display_solfege: '唱名',

      tuningLabel: '调弦',
      tuning_standard: '标准 E',
      tuning_dropD: 'Drop D',
      tuning_ebStandard: '降半音 Eb',

      flipBtn: '翻转视角',
      flipTitleStandard: '当前：六线谱视角（高音 1 弦在上）',
      flipTitleFlipped: '当前：俯视视角（低音 6 弦在上）',
      accidentalBtnTitle: '切换升号 ♯ / 降号 ♭ 记法',
      keyHintsBtn: '键位',
      keyHintsTitle: '在钢琴白键/黑键上显示电脑键盘快捷键',
      quizBtn: '找音练习',
      quizBtnActive: '退出练习',

      guitarSectionTitle: '电吉他指板',
      guitarSectionMeta: '24 品 · {tuning} ({range})',
      pianoSectionTitle: '钢琴键盘',
      pianoSectionMeta: '{count} 键 · {range}',
      openStringLabel: '空弦',

      legendExact: '当前音 / 精确音高',
      legendOctave: '同音名（其他八度）',
      legendRoot: '音阶主音 (R)',
      legendScale: '音阶内音',

      inspectorEmpty: '点击任意品格或琴键开始探索 · 也可用电脑键盘 A–K 弹奏中央八度',
      inspectorNote: '当前音',
      inspectorFreq: '频率',
      inspectorActiveScale: '当前音阶',
      inspectorPositions: '指板位置',
      inspectorPositionsCount: '{n} 处',
      inspectorChord: '识别和弦',
      inspectorNotesSelected: '已选 {n} 个音',
      inspectorNoChord: '继续添加音符以识别和弦',

      chord_major: '大三和弦',
      chord_minor: '小三和弦',
      chord_power: '强力和弦',
      chord_dim: '减三和弦',
      chord_aug: '增三和弦',
      chord_sus2: '挂二和弦',
      chord_sus4: '挂四和弦',
      chord_6: '大六和弦',
      chord_m6: '小六和弦',
      chord_7: '属七和弦',
      chord_maj7: '大七和弦',
      chord_m7: '小七和弦',
      chord_mMaj7: '小大七和弦',
      chord_dim7: '减七和弦',
      chord_m7b5: '半减七和弦',
      chord_add9: '加九和弦',
      chord_madd9: '小加九和弦',
      chord_9: '属九和弦',
      chord_maj9: '大九和弦',
      chord_m9: '小九和弦',

      quizPromptFret: '请在吉他指板上找到音符',
      quizPromptExact: '精确音高',
      quizPromptAnyOctave: '任意八度同名音',
      quizReplay: '重听提示音',
      quizNext: '下一题',
      quizScopeExact: '精确音高',
      quizScopeName: '仅认音名',
      quizScore: '得分 {correct}/{total}',
      quizStreak: '连对 {streak}',
      quizCorrectMsg: '准确！{note} 就在这里',
      quizWrongMsg: '你点的是 {clicked}，目标音是 {target}，再试一次',

      footerTip: '快捷键：电脑键盘 A S D F G H J K（含黑键 W E T Y U）可直接弹奏钢琴 · Space 试听音阶/和弦 · Esc 清除',
    },

    en: {
      appTitle: 'KeyFret',
      appSubtitle: 'Electric Guitar Fretboard ↔ Piano Key Mapper',
      modeGuitarToPiano: 'Guitar → Piano',
      modePianoToGuitar: 'Piano → Guitar',
      modeGuitarHint: 'Click any fret to pluck guitar and highlight the exact piano key',
      modePianoHint: 'Press any piano key to hear piano and highlight matching frets',

      scaleLabel: 'Scale Ext.',
      scaleOff: 'OFF',
      scaleOn: 'ON',
      scaleLockLabel: 'Lock',
      scaleLockedLabel: 'Locked {root}',
      scaleLockTooltip: 'Lock the current scale root so you can play any note along the scale without shifting it',
      scaleTypeLabel: 'Scale',
      scale_major: 'Natural Major',
      scale_minor: 'Natural Minor',
      scale_majorPentatonic: 'Major Pentatonic',
      scale_minorPentatonic: 'Minor Pentatonic',
      scale_blues: 'Blues',
      scale_dorian: 'Dorian',
      scale_mixolydian: 'Mixolydian',

      sameNoteLabel: 'All Octaves',
      sameNoteTooltip: 'Highlight all frets sharing the same note name across every octave (e.g. all C notes)',
      holdModeLabel: 'Chord Hold',
      holdModeTooltip: 'Toggle multiple notes to build chords and identify them live',
      playScaleBtn: 'Play Scale',
      strumBtn: 'Strum',
      clearBtn: 'Clear',

      displayLabel: 'Labels',
      display_note: 'Note',
      display_interval: 'Degree',
      display_solfege: 'Solfege',

      tuningLabel: 'Tuning',
      tuning_standard: 'Standard E',
      tuning_dropD: 'Drop D',
      tuning_ebStandard: 'Eb Standard',

      flipBtn: 'Flip View',
      flipTitleStandard: 'Current: TAB view (High e string on top)',
      flipTitleFlipped: 'Current: Player view (Low E string on top)',
      accidentalBtnTitle: 'Switch between Sharp ♯ and Flat ♭ notation',
      keyHintsBtn: 'Keys',
      keyHintsTitle: 'Show computer keyboard shortcuts on piano keys',
      quizBtn: 'Fret Quiz',
      quizBtnActive: 'Exit Quiz',

      guitarSectionTitle: 'Electric Guitar Fretboard',
      guitarSectionMeta: '24 Frets · {tuning} ({range})',
      pianoSectionTitle: 'Piano Keyboard',
      pianoSectionMeta: '{count} Keys · {range}',
      openStringLabel: 'Open',

      legendExact: 'Selected / Exact Pitch',
      legendOctave: 'Same Note (Other Octaves)',
      legendRoot: 'Scale Root (R)',
      legendScale: 'Scale Tone',

      inspectorEmpty: 'Click any fret or piano key to begin · Play middle octave with computer keys A–K',
      inspectorNote: 'Note',
      inspectorFreq: 'Freq',
      inspectorActiveScale: 'Scale',
      inspectorPositions: 'Fret Positions',
      inspectorPositionsCount: '{n}',
      inspectorChord: 'Chord',
      inspectorNotesSelected: '{n} notes held',
      inspectorNoChord: 'Add notes to detect chord',

      chord_major: 'Major',
      chord_minor: 'Minor',
      chord_power: 'Power',
      chord_dim: 'Diminished',
      chord_aug: 'Augmented',
      chord_sus2: 'Sus2',
      chord_sus4: 'Sus4',
      chord_6: 'Major 6th',
      chord_m6: 'Minor 6th',
      chord_7: 'Dominant 7th',
      chord_maj7: 'Major 7th',
      chord_m7: 'Minor 7th',
      chord_mMaj7: 'Minor Major 7th',
      chord_dim7: 'Diminished 7th',
      chord_m7b5: 'Half-Diminished',
      chord_add9: 'Add 9',
      chord_madd9: 'Minor Add 9',
      chord_9: 'Dominant 9th',
      chord_maj9: 'Major 9th',
      chord_m9: 'Minor 9th',

      quizPromptFret: 'Find this note on the fretboard',
      quizPromptExact: 'Exact pitch',
      quizPromptAnyOctave: 'Any octave',
      quizReplay: 'Replay Sound',
      quizNext: 'Next',
      quizScopeExact: 'Exact Pitch',
      quizScopeName: 'Note Name Only',
      quizScore: 'Score {correct}/{total}',
      quizStreak: 'Streak {streak}',
      quizCorrectMsg: 'Spot on! {note} is right there',
      quizWrongMsg: 'You clicked {clicked} — target is {target}, try again',

      footerTip: 'Shortcuts: Keyboard A S D F G H J K (sharps W E T Y U) play piano · Space plays scale/chord · Esc clears',
    },
  };

  let currentLang = 'zh';

  function detectInitialLang() {
    try {
      const saved = localStorage.getItem('keyfret_lang');
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (_) {
      // Ignore storage errors
    }
    const nav = (navigator.language || '').toLowerCase();
    return nav.startsWith('zh') ? 'zh' : 'en';
  }

  function setLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
    try {
      localStorage.setItem('keyfret_lang', currentLang);
    } catch (_) {
      // Ignore storage errors
    }
  }

  function getLang() {
    return currentLang;
  }

  function t(key, params = {}) {
    const dict = DICTIONARY[currentLang] || DICTIONARY.zh;
    let text = dict[key] !== undefined ? dict[key] : (DICTIONARY.en[key] || key);
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
    return text;
  }

  currentLang = detectInitialLang();

  global.KeyFret = global.KeyFret || {};
  global.KeyFret.I18n = {
    t,
    setLang,
    getLang,
  };
})(window);
