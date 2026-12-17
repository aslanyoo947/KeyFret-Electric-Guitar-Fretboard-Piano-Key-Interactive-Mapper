<div align="center">

# KeyFret

**Electric Guitar 24-Fret Fretboard ↔ Piano Key Interactive Mapper**  
**电吉他 24 品指板与钢琴琴键双向交互映射学习工具**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-d9522b?style=flat-square)](https://aslanyoo947.github.io/KeyFret-Electric-Guitar-Fretboard-Piano-Key-Interactive-Mapper/)
![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-1c8e69?style=flat-square)
![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-4a5568?style=flat-square)
![Bilingual](https://img.shields.io/badge/Language-EN%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-2e6fd9?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-555555?style=flat-square)

[**▶ Live Demo / 立即在线体验**](https://aslanyoo947.github.io/KeyFret-Electric-Guitar-Fretboard-Piano-Key-Interactive-Mapper/) · [中文介绍](#-简体中文) · [English](#-english) · [Quick Start / 快速开始](#-quick-start--快速开始)

</div>

---

## 🇨🇳 简体中文

**KeyFret** 是一款面向吉他学习者与音乐爱好者的现代极简网页工具，采用 **Studio Light 工作室浅色风格**，直观打通**电吉他 24 品指板**与**钢琴键盘**之间的音高、音阶与和声联系。无需安装软件、无需外接声卡或麦克风，打开网页即可实时发声与交互练习。

### ✨ 核心功能

- **精确 24 品双视图映射**
  - **上半部分**：24 品电吉他指板，含空弦 `0`、渐变弦径、拨弦震动动效及 `3 / 5 / 7 / 9 / 12(双) / 15 / 17 / 19 / 21 / 24(双)` 品位标记。
  - **下半部分**：49 键钢琴键盘，精准覆盖标准调弦 24 品吉他最低音至最高音（`E2 – E6`，四个完整八度），支持鼠标点击、滑动刮奏以及电脑键盘直弹中央八度。
- **吉他 → 钢琴模式（Guitar → Piano）**
  - 点击任意品格或空弦，实时触发 **Web Audio API（Karplus-Strong 物理建模）** 电吉他清音拨弦声，同时精准高亮钢琴上对应音高的琴键。
  - **音阶扩展（开/关）与音阶锁定**：以所点品格音为主音（Tonic），高亮全指板与钢琴上的音阶内音，清晰区分主音与音阶音；点击 **锁定** 后即可固定当前音阶，照着音阶自由点击练习其他音符而不切调。
- **钢琴 → 吉他模式（Piano → Guitar）**
  - 按下钢琴琴键发出温暖的多泛音合成钢琴声，高亮指板上对应精确音高的所有品格位置。
  - **同音名高亮（开/关）**：例如按下 `C4` 时，精确音高 `C4` 显示为朱红色，指板上其余八度的 `C`（如 `C3 / C5 / C6`）同步以钴蓝色高亮，快速建立全指板音名视野。
  - 同样支持**音阶扩展**，直接将钢琴上的任意音阶映射至指板。
- **进阶乐理与练习工具**
  - **多维记号切换**：品格与琴键标签可在 **音名（`C#4`） / 音程级数（`R · b3 · 5`） / 唱名（`Do · Re · Mi`）** 间一键切换，并支持 `♯ / ♭` 升降号切换。
  - **和弦模式与实时识别**：同时点选多个音符对照吉他指型与钢琴按法，实时识别和弦名称（三和弦、七和弦、挂留、加九及转位和弦等），支持一键 **扫弦试听**。
  - **音阶试听**：按顺序自动弹奏并逐音高亮当前音阶（支持 `Space` 快捷键）。
  - **个性化辅助**：支持 **翻转指板视角**（六线谱高音 1 弦在上 ↔ 低头俯视 6 弦在上）、**调弦切换**（标准 E / Drop D / 降半音 Eb）、内置轻量 **找音练习（Fret Quiz）** 以及 **简体中文 / English 一键切换**。

### 🎨 视觉色彩说明

| 颜色标记 | 含义 |
| :--- | :--- |
| 🔴 **朱红（Vermilion）** | 当前选中音 / 精确音高匹配 |
| 🔵 **钴蓝（Cobalt）** | 同音名但不同八度的品格（开启「同音名高亮」时） |
| ⭕ **朱红白环（Root）** | 音阶主音（Tonic / `R`） |
| 🟢 **祖母绿（Emerald）** | 当前音阶内音 |

---

## 🇬🇧 English

**KeyFret** is a minimalist, Studio Light web application designed to bridge electric guitar fretboard visualization and piano-based music theory. Built with zero external dependencies and real-time Web Audio API synthesis, it runs directly in any modern browser—no installation, audio interface, or microphone required.

### ✨ Key Features

- **Exact 24-Fret Range Dual Layout**
  - **Upper Panel**: Interactive 24-fret electric guitar fretboard with open strings (`0`), graduated string gauges, string pluck vibration animation, and classic inlay markers (`3, 5, 7, 9, 12, 15, 17, 19, 21, 24`).
  - **Lower Panel**: 49-key piano keyboard covering the exact pitch span of a 24-fret standard-tuned guitar (`E2 – E6`, four full octaves), playable via click, drag glissando, or computer keyboard (`A–K` with sharps `W E T Y U`).
- **Guitar → Piano Mode**
  - Click any fret or open string to hear a clean electric guitar pluck (**Karplus-Strong physical modeling**) and highlight the exact matching key on the piano.
  - **Scale Extension (`ON` / `OFF`) & Scale Lock**: Treats the clicked fret as the tonic (root) and highlights scale tones across the entire fretboard and piano. Click **Lock** to freeze the active scale root while freely playing other notes along the scale.
- **Piano → Guitar Mode**
  - Press any piano key to hear a warm multi-harmonic piano tone and highlight every exact-pitch fret position on the guitar neck.
  - **All Octaves (`ON` / `OFF`)**: Pressing a note such as `C4` highlights exact `C4` frets in vermilion and all other-octave `C` frets (`C3`, `C5`, `C6`) in cobalt blue.
  - Full **Scale Extension** support directly from any piano root key.
- **Built-in Theory & Practice Tools**
  - **Flexible Note Labels**: Switch instantly between **Note Names** (`C#4`), **Scale Degrees** (`R · b3 · 5`), and **Solfege** (`Do · Re · Mi`), plus `♯ / ♭` accidental toggle.
  - **Chord Hold & Live Detection**: Toggle multiple notes simultaneously to compare voicings, detect chord symbols in real time (triads, 7ths, sus, add9, slash inversions), and audition with **Strum / Arpeggio**.
  - **Scale Audio Preview**: Audition one ascending octave of the active scale with synchronized highlights (`Space` shortcut).
  - **Customizable & Bilingual**: Includes **Fretboard View Flip** (TAB high-`e`-on-top ↔ Player POV), **Alternate Tunings** (`Standard E`, `Drop D`, `Eb Standard`), a built-in **Fret Quiz** with streak tracking, and one-click **English / Simplified Chinese** switching.

---

### 🎼 Supported Scales & Tunings / 支持的音阶与调弦

| Category / 类别 | Built-in Options / 内置选项 |
| :--- | :--- |
| **Core Scales / 核心音阶** | Natural Major (自然大调) · Natural Minor (自然小调) · Major Pentatonic (大调五声) · Minor Pentatonic (小调五声) |
| **Extended Scales / 扩展音阶** | Blues (布鲁斯音阶) · Dorian (多利亚调式) · Mixolydian (混合利底亚) |
| **Tunings / 吉他调弦** | Standard E (`E2–E6`) · Drop D (`D2–E6`) · Eb Standard (`Eb2–Eb6`) |

---

## 🚀 Quick Start / 快速开始

### 🌐 Online Demo / 在线直接使用（推荐）
Open directly in any desktop or mobile browser—no download required:  
无需下载或配置，点击下方链接即可在电脑或手机浏览器中直接弹奏：

👉 **https://aslanyoo947.github.io/KeyFret-Electric-Guitar-Fretboard-Piano-Key-Interactive-Mapper/**

### 💻 Local Use / 本地离线使用
No Node.js, Python, or build step required:
1. Clone or download this repository.
2. Open `index.html` in Chrome, Edge, Firefox, or Safari (on Windows, right-click `index.html` → **Open with** → Edge / Chrome if `.html` is associated with a code editor).

无需安装任何运行环境或依赖，直接用浏览器打开 `index.html` 即可开始使用。

### 📦 Deploy Your Own Copy / 自行部署 GitHub Pages
1. Fork or push all files in this repository to GitHub.
2. Open **Settings → Pages → Build and deployment**.
3. Under **Branch**, select `main` and `/ (root)`, then click **Save**.
4. Wait ~1 minute for your own live GitHub Pages URL to go online.

---

## ⌨️ Keyboard Shortcuts / 快捷键

| Key / 按键 | Action / 功能 |
| :--- | :--- |
| `A S D F G H J K L ; '` | Play piano white keys (`C4 – F5`) / 弹奏钢琴白键 |
| `W E T Y U O P` | Play piano black keys (`C#4 – D#5`) / 弹奏钢琴黑键 |
| `Space` | Play active scale or strum held chord / 试听音阶或扫弦 |
| `Esc` | Clear active selection / 清除当前选中 |

---

## 📁 Project Structure / 目录结构

```text
KeyFret/
├── index.html          # Main application entry (works via file:// and GitHub Pages)
├── css/
│   └── styles.css      # Studio Light design system, fretboard & piano styles
├── js/
│   ├── theory.js       # Pitch/MIDI math, tunings, scales, intervals, solfege, chord detector
│   ├── i18n.js         # Simplified Chinese & English localization
│   ├── audio.js        # Web Audio API Karplus-Strong guitar + multi-harmonic piano synth
│   ├── fretboard.js    # Interactive 24-fret electric guitar fretboard renderer
│   ├── piano.js        # Interactive E2–E6 piano keyboard & QWERTY mapping
│   ├── quiz.js         # Lightweight fretboard note-finder quiz
│   └── app.js          # Main state controller & event orchestration
├── README.md
└── LICENSE
```

## 📄 License

Released under the [MIT License](LICENSE).
