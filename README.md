# Premium Windows-Style Alarms & Clock Web Application

A beautiful, premium, and feature-rich **Windows 11 Fluent Design-inspired Alarms & Clock application** optimized for desktop and mobile web experiences. Built using pure HTML, Vanilla CSS, and modular Vanilla JavaScript.

## 🌟 Key Features

1. **Fluent Acrylic UI**: Styled to mimic Windows 11 Fluent design tokens, showcasing deep, glassmorphic card containers (`backdrop-filter`), smooth hover/press animations, active tab selectors, and sleek glowing accents.
2. **Dynamic Custom Themes**: Includes standard **Dark Mode** and **Light Mode** pickers, alongside a **Windows Accent Color Palette** (Cobalt, Mint, Orange, Purple, Teal, Hot Pink, Gold, and Sky Blue) that instantly synchronizes across all progress rings, toggles, borders, and buttons.
3. **Robust Alarm Clock**:
   - Create, edit, toggle, and delete alarms with ease.
   - Choose customized repeat schedules (weekdays, weekends, custom repeat patterns) and select separate snooze intervals.
   - Includes an **Acrylic Ringing Overlay** which slides up when alarms are triggered, featuring high-contrast "Dismiss" and "Snooze" actions.
4. **Native Sound Synthesizer (Web Audio API)**:
   - Uses zero external media files to guarantee bulletproof audio alerts directly synthesized in the browser using custom oscillator nodes and gain envelopes.
   - Includes 4 distinct alarm types:
     - 🔔 *Classic Chime*: Soft, resonant bells.
     - 📟 *Digital Beep*: Crisp, pulsing high-frequency tone.
     - 🎵 *Ambient Melody*: Harmonious, escalating synthesizer chords.
     - 🚨 *Urgent Alert*: Fast frequency-swept siren pulses.
5. **World Clock Dashboard**:
   - Compare times across global cities in clean grids with dynamic day/night style representations.
   - Allows users to search and add custom time zones.
6. **Circular SVG Timer**:
   - Set a countdown timer with smooth SVG-based circular borders ticking down.
   - Includes high-precision custom setup selectors, quick-presets (Tea Brewing, Quick Nap, Pomodoro, etc.), and sound alerts.
7. **Performance-Grade Split Stopwatch**:
   - High-precision split timing using `performance.now()` rendered on `requestAnimationFrame` for stutter-free millisecond counters.
   - Complete lap tracking tables with split times, lap times, and dynamic highlighting for the **Fastest** and **Slowest** laps compared side-by-side.
8. **HTML5 LocalStorage Persistence**: All active settings, configured alarms, world cities, active themes, and color options are cached locally so they survive browser refreshes.

---

## 🛠️ Technical Stack & Architecture

- **Structure**: Semantic HTML5 (`index.html`) using Google Fonts (Outfit, Inter, JetBrains Mono for perfect stopwatch alignment) and Material Icons.
- **Styling**: Modern Vanilla CSS (`style.css`) using CSS variables for theme and accent-color binding, acrylic overlays, keyframe animations, and adaptive layouts (responsive sidebar for wide screens transitioning to a native mobile tab bar on mobile viewports).
- **Behavior**: Pure JS (`app.js`) organized under clean, isolated functional managers utilizing standard, safe browser APIs (`Intl.DateTimeFormat` for timezone offsets, `requestAnimationFrame` for stopwatch ticks, and `AudioContext` for synthesis).

---

## 🚀 How to Run Locally

Since this app is built purely on vanilla web technologies with no build steps or heavy dependencies, you can open it in any standard browser immediately!

### Option 1: Direct File Open
Simply double-click the `index.html` file or drag it directly into any modern web browser (Chrome, Safari, Firefox, Edge).

### Option 2: Live Dev Server (Recommended)
For the best experience, run it using a simple local developer server:
```bash
# Using Python
python3 -m http.server 8000

# Using Node (npx)
npx serve .
```
Then navigate to `http://localhost:8000` (or the port specified by serve) in your browser.
