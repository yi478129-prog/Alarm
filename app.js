/* ==========================================================================
   Fluent Alarms & Clock - Primary Logic Layer
   ========================================================================== */

/**
 * ==========================================================================
 * 1. SOUND SYNTHESIZER (Native Web Audio API)
 * ==========================================================================
 */
class SoundSynth {
  constructor() {
    this.ctx = null;
    this.intervalId = null;
  }
  
  initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  play(toneType) {
    this.initContext();
    this.stop(); // Clear any existing playing loops

    let pulseIndex = 0;
    
    const playPulse = () => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      
      switch(toneType) {
        case 'digital':
          // Clean double digital high pulse
          this.beep(880, now, 0.08);
          this.beep(880, now + 0.15, 0.08);
          break;
        case 'classic':
          // Harmonious church bell style chiming
          this.bell(440, now, 0.6);
          this.bell(554.37, now + 0.18, 0.4);
          break;
        case 'melody':
          // Flowing calm arpeggio
          const chord = [293.66, 369.99, 440.00, 587.33]; // D, F#, A, D
          const freq = chord[pulseIndex % chord.length];
          this.synthChord(freq, now, 0.35);
          pulseIndex++;
          break;
        case 'alert':
          // High intensity double sweep pulse
          this.siren(700, 1000, now, 0.18);
          this.siren(1000, 700, now + 0.2, 0.18);
          break;
        default:
          this.beep(880, now, 0.1);
      }
    };

    playPulse(); // Trigger immediately
    
    const intervalMs = toneType === 'melody' ? 220 : (toneType === 'alert' ? 450 : 1000);
    this.intervalId = setInterval(playPulse, intervalMs);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  beep(freq, startTime, duration) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    
    gain.gain.setValueAtTime(0.12, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  bell(freq, startTime, duration) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);
    
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 1.5, startTime);
    
    gain.gain.setValueAtTime(0.15, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration);
    osc2.stop(startTime + duration);
  }

  synthChord(freq, startTime, duration) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, startTime);
    filter.frequency.exponentialRampToValueAtTime(250, startTime + duration);
    
    gain.gain.setValueAtTime(0.08, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  siren(freqStart, freqEnd, startTime, duration) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, startTime + duration);
    
    gain.gain.setValueAtTime(0.08, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(startTime);
    osc.stop(startTime + duration);
  }
}

const synth = new SoundSynth();

/**
 * ==========================================================================
 * 2. STATE MANAGER & PERSISTENCE
 * ==========================================================================
 */
const AppState = {
  theme: 'dark',
  accentColor: '#0078d4',
  defaultTone: 'classic',
  alarms: [],
  worldClockCities: ['Asia/Seoul', 'America/New_York', 'Europe/London', 'Asia/Tokyo'],
  activeAlarm: null,
  
  load() {
    const storedTheme = localStorage.getItem('fluent_alarm_theme');
    if (storedTheme) this.theme = storedTheme;
    
    const storedAccent = localStorage.getItem('fluent_alarm_accent');
    if (storedAccent) this.accentColor = storedAccent;
    
    const storedTone = localStorage.getItem('fluent_alarm_default_tone');
    if (storedTone) this.defaultTone = storedTone;

    const storedAlarms = localStorage.getItem('fluent_alarm_items');
    if (storedAlarms) {
      this.alarms = JSON.parse(storedAlarms);
    } else {
      // Seed default alarm for rich initial visual state
      this.alarms = [
        {
          id: 1,
          hour: 7,
          minute: 30,
          period: 'AM',
          name: 'Morning Wakeup',
          enabled: true,
          repeatDays: [1, 2, 3, 4, 5], // Weekdays
          sound: 'melody',
          snoozeDuration: 10
        },
        {
          id: 2,
          hour: 10,
          minute: 0,
          period: 'AM',
          name: 'Weekend Chill',
          enabled: false,
          repeatDays: [0, 6], // Weekends
          sound: 'classic',
          snoozeDuration: 15
        }
      ];
      this.saveAlarms();
    }

    const storedCities = localStorage.getItem('fluent_alarm_cities');
    if (storedCities) {
      this.worldClockCities = JSON.parse(storedCities);
    } else {
      this.saveCities();
    }
  },

  saveAlarms() {
    localStorage.setItem('fluent_alarm_items', JSON.stringify(this.alarms));
  },

  saveCities() {
    localStorage.setItem('fluent_alarm_cities', JSON.stringify(this.worldClockCities));
  },

  saveSettings() {
    localStorage.setItem('fluent_alarm_theme', this.theme);
    localStorage.setItem('fluent_alarm_accent', this.accentColor);
    localStorage.setItem('fluent_alarm_default_tone', this.defaultTone);
  }
};

/**
 * ==========================================================================
 * 3. GLOBAL UI HELPER FUNCTIONS
 * ==========================================================================
 */
function applyAccentColor(hex) {
  AppState.accentColor = hex;
  AppState.saveSettings();
  
  const root = document.documentElement;
  root.style.setProperty('--accent-color', hex);
  
  // Calculate dynamic lighter RGB colors for translucent elements
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  root.style.setProperty('--accent-color-rgb', `${r}, ${g}, ${b}`);

  // Update active selector rings in settings Accent Picker
  document.querySelectorAll('.accent-circle').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-color') === hex);
  });
}

function applyTheme(theme) {
  AppState.theme = theme;
  AppState.saveSettings();
  
  document.documentElement.setAttribute('data-theme', theme);
  
  // Update Radio input display in settings
  const checkedRadio = document.querySelector(`input[name="app-theme"][value="${theme}"]`);
  if (checkedRadio) checkedRadio.checked = true;
}

function formatTwoDigits(num) {
  return String(num).padStart(2, '0');
}

function getDayLabel(dayIndex) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[dayIndex];
}

function getRepeatSummary(repeatDays) {
  if (repeatDays.length === 0) return 'Once';
  if (repeatDays.length === 7) return 'Every day';
  if (repeatDays.length === 5 && !repeatDays.includes(0) && !repeatDays.includes(6)) return 'Weekdays';
  if (repeatDays.length === 2 && repeatDays.includes(0) && repeatDays.includes(6)) return 'Weekends';
  
  return repeatDays.map(d => getDayLabel(d)).join(', ');
}

/**
 * ==========================================================================
 * 4. TAB VIEW SYSTEM
 * ==========================================================================
 */
function initTabNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const tabViews = document.querySelectorAll('.tab-view');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const tabName = item.getAttribute('data-tab');
      if (!tabName) return;

      // Update active nav item
      navItems.forEach(nav => nav.classList.remove('active'));
      item.classList.add('active');

      // Show requested tab view
      tabViews.forEach(view => {
        if (view.id === `view-${tabName}`) {
          view.classList.add('active');
        } else {
          view.classList.remove('active');
        }
      });
      
      // Perform tab-specific refreshes
      if (tabName === 'world-clock') {
        updateWorldClockView();
      }
    });
  });
}

/**
 * ==========================================================================
 * 5. ALARM SYSTEM (SCHEDULER & CRUD)
 * ==========================================================================
 */
let lastCheckedMinute = -1;

function initAlarmManager() {
  const alarmsGrid = document.getElementById('alarms-grid');
  const emptyState = document.getElementById('alarm-empty-state');
  const modal = document.getElementById('modal-alarm');
  const addBtn = document.getElementById('btn-add-alarm');
  const closeBtn = document.getElementById('btn-close-alarm-modal');
  const cancelBtn = document.getElementById('btn-cancel-alarm');
  const saveBtn = document.getElementById('btn-save-alarm');
  const form = document.getElementById('form-alarm');
  
  // Populate minutes spinner dynamically
  const minSelect = document.getElementById('alarm-picker-minutes');
  minSelect.innerHTML = '';
  for (let i = 0; i < 60; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = formatTwoDigits(i);
    if (i === 0) opt.selected = true;
    minSelect.appendChild(opt);
  }

  // Day picker modal chips logic
  const dayChips = document.querySelectorAll('.day-chip');
  dayChips.forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('active');
      
      // Update help text repeat summary on modal
      const activeDays = getSelectedRepeatDays();
      document.getElementById('alarm-repeat-summary').textContent = getRepeatSummary(activeDays);
    });
  });

  // Modal handlers
  let editingAlarmId = null;

  function openAlarmModal(alarm = null) {
    modal.classList.add('active');
    
    if (alarm) {
      document.getElementById('modal-alarm-title').textContent = 'Edit Alarm';
      editingAlarmId = alarm.id;
      document.getElementById('alarm-picker-hours').value = formatTwoDigits(alarm.hour);
      document.getElementById('alarm-picker-minutes').value = alarm.minute;
      document.getElementById('alarm-picker-period').value = alarm.period;
      document.getElementById('alarm-input-name').value = alarm.name;
      document.getElementById('alarm-select-sound').value = alarm.sound;
      document.getElementById('alarm-select-snooze').value = alarm.snoozeDuration;
      
      dayChips.forEach(chip => {
        const day = parseInt(chip.getAttribute('data-day'));
        chip.classList.toggle('active', alarm.repeatDays.includes(day));
      });
    } else {
      document.getElementById('modal-alarm-title').textContent = 'Add New Alarm';
      editingAlarmId = null;
      document.getElementById('alarm-picker-hours').value = '07';
      document.getElementById('alarm-picker-minutes').value = '0';
      document.getElementById('alarm-picker-period').value = 'AM';
      document.getElementById('alarm-input-name').value = '';
      document.getElementById('alarm-select-sound').value = AppState.defaultTone;
      document.getElementById('alarm-select-snooze').value = '10';
      
      dayChips.forEach(chip => chip.classList.remove('active'));
    }
    document.getElementById('alarm-repeat-summary').textContent = getRepeatSummary(getSelectedRepeatDays());
  }

  function closeAlarmModal() {
    modal.classList.remove('active');
    form.reset();
    editingAlarmId = null;
  }

  function getSelectedRepeatDays() {
    const days = [];
    document.querySelectorAll('.day-chip.active').forEach(chip => {
      days.push(parseInt(chip.getAttribute('data-day')));
    });
    return days.sort();
  }

  addBtn.addEventListener('click', () => openAlarmModal());
  closeBtn.addEventListener('click', closeAlarmModal);
  cancelBtn.addEventListener('click', closeAlarmModal);

  saveBtn.addEventListener('click', () => {
    const hour = parseInt(document.getElementById('alarm-picker-hours').value);
    const minute = parseInt(document.getElementById('alarm-picker-minutes').value);
    const period = document.getElementById('alarm-picker-period').value;
    
    // Safely retrieve & sanitize name input (prevent script injection)
    const nameInput = document.getElementById('alarm-input-name').value.trim();
    const name = nameInput !== '' ? nameInput : 'Alarm';
    
    const sound = document.getElementById('alarm-select-sound').value;
    const snoozeDuration = parseInt(document.getElementById('alarm-select-snooze').value);
    const repeatDays = getSelectedRepeatDays();

    if (editingAlarmId) {
      // Modify existing alarm
      const alarmIdx = AppState.alarms.findIndex(a => a.id === editingAlarmId);
      if (alarmIdx !== -1) {
        AppState.alarms[alarmIdx] = {
          ...AppState.alarms[alarmIdx],
          hour, minute, period, name, sound, snoozeDuration, repeatDays, enabled: true
        };
      }
    } else {
      // Create new alarm
      const newAlarm = {
        id: Date.now(),
        hour, minute, period, name, sound, snoozeDuration, repeatDays, enabled: true
      };
      AppState.alarms.push(newAlarm);
    }

    AppState.saveAlarms();
    renderAlarms();
    closeAlarmModal();
  });

  // Render list function
  function renderAlarms() {
    alarmsGrid.innerHTML = '';
    
    if (AppState.alarms.length === 0) {
      emptyState.style.display = 'flex';
      return;
    }
    
    emptyState.style.display = 'none';
    
    // Sort alarms chronologically for elegant presentation
    const sortedAlarms = [...AppState.alarms].sort((a, b) => {
      const getVal = (alarm) => {
        let h = alarm.hour % 12;
        if (alarm.period === 'PM') h += 12;
        return h * 60 + alarm.minute;
      };
      return getVal(a) - getVal(b);
    });

    sortedAlarms.forEach(alarm => {
      const card = document.createElement('div');
      card.className = `alarm-card card ${alarm.enabled ? '' : 'disabled'}`;
      card.setAttribute('data-id', alarm.id);

      // Safe representation using DOM text nodes
      const header = document.createElement('div');
      header.className = 'alarm-card-header';
      
      const timeWrap = document.createElement('div');
      timeWrap.className = 'alarm-time-wrapper';
      
      const timeSpan = document.createElement('span');
      timeSpan.className = 'alarm-time';
      timeSpan.textContent = `${formatTwoDigits(alarm.hour)}:${formatTwoDigits(alarm.minute)}`;
      
      const periodSpan = document.createElement('span');
      periodSpan.className = 'alarm-period';
      periodSpan.textContent = alarm.period;
      
      timeWrap.appendChild(timeSpan);
      timeWrap.appendChild(periodSpan);

      // Toggle Switch
      const toggleLabel = document.createElement('label');
      toggleLabel.className = 'toggle-switch';
      
      const toggleInput = document.createElement('input');
      toggleInput.type = 'checkbox';
      toggleInput.checked = alarm.enabled;
      toggleInput.addEventListener('change', () => {
        alarm.enabled = toggleInput.checked;
        card.classList.toggle('disabled', !alarm.enabled);
        AppState.saveAlarms();
      });
      
      const toggleSlider = document.createElement('span');
      toggleSlider.className = 'toggle-slider';
      
      toggleLabel.appendChild(toggleInput);
      toggleLabel.appendChild(toggleSlider);
      
      header.appendChild(timeWrap);
      header.appendChild(toggleLabel);

      const meta = document.createElement('div');
      meta.className = 'alarm-meta';
      
      const nameH4 = document.createElement('h4');
      nameH4.className = 'alarm-name';
      nameH4.textContent = alarm.name;
      
      const daysP = document.createElement('p');
      daysP.className = 'alarm-days';
      daysP.textContent = getRepeatSummary(alarm.repeatDays);

      meta.appendChild(nameH4);
      meta.appendChild(daysP);

      const footer = document.createElement('div');
      footer.className = 'alarm-card-footer';

      const summary = document.createElement('div');
      summary.className = 'alarm-settings-summary';
      
      const soundSpan = document.createElement('span');
      soundSpan.className = 'material-symbols-outlined';
      soundSpan.textContent = 'music_note';
      const soundText = document.createTextNode(
        alarm.sound === 'melody' ? 'Melody' : alarm.sound === 'digital' ? 'Digital' : alarm.sound === 'alert' ? 'Siren' : 'Classic'
      );
      
      const snoozeSpan = document.createElement('span');
      snoozeSpan.className = 'material-symbols-outlined';
      snoozeSpan.textContent = 'snooze';
      const snoozeText = document.createTextNode(`${alarm.snoozeDuration}m`);

      soundSpan.appendChild(soundText);
      snoozeSpan.appendChild(snoozeText);
      summary.appendChild(soundSpan);
      summary.appendChild(snoozeSpan);

      const actionHover = document.createElement('div');
      actionHover.className = 'alarm-actions-hover';

      const editBtn = document.createElement('button');
      editBtn.className = 'btn-delete-alarm';
      editBtn.title = 'Edit Alarm';
      editBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size: 18px">edit</span>';
      editBtn.addEventListener('click', () => openAlarmModal(alarm));

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-delete-alarm';
      delBtn.title = 'Delete Alarm';
      delBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size: 18px">delete</span>';
      delBtn.addEventListener('click', () => {
        AppState.alarms = AppState.alarms.filter(a => a.id !== alarm.id);
        AppState.saveAlarms();
        renderAlarms();
      });

      actionHover.appendChild(editBtn);
      actionHover.appendChild(delBtn);

      footer.appendChild(summary);
      footer.appendChild(actionHover);

      card.appendChild(header);
      card.appendChild(meta);
      card.appendChild(footer);

      alarmsGrid.appendChild(card);
    });
  }

  // Active check loop (runs every second)
  setInterval(() => {
    const now = new Date();
    const currentMin = now.getMinutes();
    
    // Only check once per minute to avoid re-triggering
    if (currentMin === lastCheckedMinute) return;
    
    const curHour24 = now.getHours();
    const curHour = curHour24 % 12 === 0 ? 12 : curHour24 % 12;
    const curPeriod = curHour24 >= 12 ? 'PM' : 'AM';
    const curDay = now.getDay(); // 0 is Sunday, 1 is Monday...

    AppState.alarms.forEach(alarm => {
      if (!alarm.enabled) return;

      // Time match check
      const matchesTime = (alarm.hour === curHour && alarm.minute === currentMin && alarm.period === curPeriod);
      if (!matchesTime) return;

      // Schedule repeat match check
      let matchesDay = true;
      if (alarm.repeatDays.length > 0) {
        matchesDay = alarm.repeatDays.includes(curDay);
      }

      if (matchesDay) {
        triggerAlarmRinging(alarm);
        lastCheckedMinute = currentMin;
      }
    });
  }, 1000);

  // Initialize view list
  renderAlarms();
}

/**
 * ==========================================================================
 * 6. ALARM TRIGGER & RING OVERLAY SYSTEM
 * ==========================================================================
 */
function triggerAlarmRinging(alarm) {
  AppState.activeAlarm = alarm;
  
  // Update Overlay UI
  const timeStr = `${formatTwoDigits(alarm.hour)}:${formatTwoDigits(alarm.minute)} ${alarm.period}`;
  document.getElementById('ringing-current-time').textContent = timeStr;
  document.getElementById('ringing-alarm-name').textContent = alarm.name;
  
  const toneNames = { classic: 'Classic Chime', digital: 'Digital Beep', melody: 'Ambient Melody', alert: 'Urgent Alert' };
  document.getElementById('ringing-alarm-sound').textContent = toneNames[alarm.sound] || 'Alarm Sound';
  document.getElementById('btn-ring-snooze-time').textContent = `${alarm.snoozeDuration}m`;
  
  const overlay = document.getElementById('ringing-overlay');
  overlay.classList.add('active');

  // Trigger Sound Loops
  synth.play(alarm.sound);
}

function dismissRinging() {
  const overlay = document.getElementById('ringing-overlay');
  overlay.classList.remove('active');
  
  synth.stop();

  const alarm = AppState.activeAlarm;
  if (alarm) {
    // If it was a one-off (non-repeating) alarm, disable it automatically
    if (alarm.repeatDays.length === 0) {
      const idx = AppState.alarms.findIndex(a => a.id === alarm.id);
      if (idx !== -1) {
        AppState.alarms[idx].enabled = false;
        AppState.saveAlarms();
        // Re-render to show disabled state in main dashboard
        const alarmCards = document.querySelectorAll('.alarm-card');
        alarmCards.forEach(card => {
          if (parseInt(card.getAttribute('data-id')) === alarm.id) {
            card.classList.add('disabled');
            const chk = card.querySelector('input[type="checkbox"]');
            if (chk) chk.checked = false;
          }
        });
      }
    }
  }
  
  AppState.activeAlarm = null;
}

function snoozeRinging() {
  const alarm = AppState.activeAlarm;
  if (!alarm) return;
  
  overlayDismissNoSound();
  
  // Calculate snooze alert times
  const targetTime = new Date();
  targetTime.setMinutes(targetTime.getMinutes() + alarm.snoozeDuration);
  
  const targetHour24 = targetTime.getHours();
  const targetHour = targetHour24 % 12 === 0 ? 12 : targetHour24 % 12;
  const targetMin = targetTime.getMinutes();
  const targetPeriod = targetHour24 >= 12 ? 'PM' : 'AM';
  
  // Create a temporary one-off alarm in our alarm stack
  const snoozedAlarm = {
    id: Date.now() + 999, // Unique Temp Id
    hour: targetHour,
    minute: targetMin,
    period: targetPeriod,
    name: `${alarm.name} (Snoozed)`,
    enabled: true,
    repeatDays: [], // One off alarm
    sound: alarm.sound,
    snoozeDuration: alarm.snoozeDuration
  };
  
  AppState.alarms.push(snoozedAlarm);
  AppState.saveAlarms();
  
  // Re-render
  const alarmsGrid = document.getElementById('alarms-grid');
  if (alarmsGrid) {
    // Dynamically trigger renderAlarms
    const emptyState = document.getElementById('alarm-empty-state');
    if (emptyState) emptyState.style.display = 'none';
  }
  
  // Alert visual cues
  const chgLabel = document.getElementById('alarm-repeat-summary');
  if (chgLabel) chgLabel.textContent = `Snoozed until ${formatTwoDigits(targetHour)}:${formatTwoDigits(targetMin)} ${targetPeriod}`;
}

function overlayDismissNoSound() {
  const overlay = document.getElementById('ringing-overlay');
  overlay.classList.remove('active');
  synth.stop();
  AppState.activeAlarm = null;
}

function initOverlayEvents() {
  document.getElementById('btn-ring-dismiss').addEventListener('click', dismissRinging);
  document.getElementById('btn-ring-snooze').addEventListener('click', snoozeRinging);
}

/**
 * ==========================================================================
 * 7. WORLD CLOCK SYSTEM
 * ==========================================================================
 */
function initWorldClockManager() {
  const grid = document.getElementById('world-clock-grid');
  const addCityBtn = document.getElementById('btn-add-city');
  const modal = document.getElementById('modal-city');
  const closeBtn = document.getElementById('btn-close-city-modal');
  const cancelBtn = document.getElementById('btn-cancel-city');
  const saveBtn = document.getElementById('btn-save-city');
  const select = document.getElementById('city-select');

  // Local Clock updater loop (every second)
  setInterval(() => {
    const now = new Date();
    
    // Main local visual panel
    const localTimeEl = document.getElementById('local-time');
    const localDateEl = document.getElementById('local-date');
    
    if (localTimeEl) {
      localTimeEl.textContent = now.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    if (localDateEl) {
      localDateEl.textContent = now.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }

    // Tick the active world clocks on screen
    updateWorldClockTimes();
  }, 1000);

  // Modal controllers
  addCityBtn.addEventListener('click', () => modal.classList.add('active'));
  
  const closeModal = () => modal.classList.remove('active');
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  
  saveBtn.addEventListener('click', () => {
    const timezone = select.value;
    if (timezone && !AppState.worldClockCities.includes(timezone)) {
      AppState.worldClockCities.push(timezone);
      AppState.saveCities();
      updateWorldClockView();
    }
    closeModal();
  });
}

function updateWorldClockView() {
  const grid = document.getElementById('world-clock-grid');
  if (!grid) return;
  
  grid.innerHTML = '';
  
  AppState.worldClockCities.forEach(timezone => {
    const card = document.createElement('div');
    card.className = 'world-card card';
    card.setAttribute('data-timezone', timezone);

    // Header section
    const header = document.createElement('div');
    header.className = 'world-card-header';
    
    const nameWrap = document.createElement('div');
    const cityName = timezone.split('/').pop().replace('_', ' ');
    const cityTitle = document.createElement('h4');
    cityTitle.className = 'world-city-name';
    cityTitle.textContent = cityName;
    
    const regionP = document.createElement('p');
    regionP.className = 'world-region';
    regionP.textContent = timezone.split('/')[0] || '';
    
    nameWrap.appendChild(cityTitle);
    nameWrap.appendChild(regionP);
    
    const diffSpan = document.createElement('span');
    diffSpan.className = 'world-time-diff';
    diffSpan.textContent = 'Calculating...';
    
    header.appendChild(nameWrap);
    header.appendChild(diffSpan);

    // Body section
    const body = document.createElement('div');
    body.className = 'world-card-body';
    
    const timeWrap = document.createElement('div');
    const timeSpan = document.createElement('span');
    timeSpan.className = 'world-time';
    timeSpan.textContent = '--:--';
    
    const periodSpan = document.createElement('span');
    periodSpan.className = 'world-time-period';
    periodSpan.textContent = '';
    
    const dateDiv = document.createElement('div');
    dateDiv.className = 'world-date';
    dateDiv.textContent = 'Calculating...';

    timeWrap.appendChild(timeSpan);
    timeWrap.appendChild(periodSpan);
    timeWrap.appendChild(dateDiv);

    const indicator = document.createElement('div');
    indicator.className = 'world-indicator';
    
    body.appendChild(timeWrap);
    body.appendChild(indicator);

    // Delete Button on hover
    const delBtn = document.createElement('button');
    delBtn.className = 'btn-delete-alarm btn-delete-city';
    delBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size: 18px">close</span>';
    delBtn.title = 'Remove City';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      AppState.worldClockCities = AppState.worldClockCities.filter(tz => tz !== timezone);
      AppState.saveCities();
      updateWorldClockView();
    });
    
    card.appendChild(header);
    card.appendChild(body);
    card.appendChild(delBtn);

    grid.appendChild(card);
  });

  updateWorldClockTimes();
}

function updateWorldClockTimes() {
  const cards = document.querySelectorAll('.world-card');
  const now = new Date();

  cards.forEach(card => {
    const timezone = card.getAttribute('data-timezone');
    if (!timezone) return;

    try {
      // Calculate local timezone representations
      const tzTimeFormatter = new Intl.DateTimeFormat([], {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
      
      const tzParts = tzTimeFormatter.formatToParts(now);
      const hourVal = tzParts.find(p => p.type === 'hour').value;
      const minVal = tzParts.find(p => p.type === 'minute').value;
      const periodVal = tzParts.find(p => p.type === 'dayPeriod').value;

      const dateStr = now.toLocaleDateString([], {
        timeZone: timezone,
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      });

      // Update values
      const timeEl = card.querySelector('.world-time');
      const periodEl = card.querySelector('.world-time-period');
      const dateEl = card.querySelector('.world-date');
      const diffEl = card.querySelector('.world-time-diff');
      const indicatorEl = card.querySelector('.world-indicator');

      if (timeEl) timeEl.textContent = `${hourVal}:${minVal}`;
      if (periodEl) periodEl.textContent = ` ${periodVal}`;
      if (dateEl) dateEl.textContent = dateStr;

      // Calculate relative hours difference
      const localTime = new Date();
      
      // Formatter trick to compute relative numeric hour difference
      const localFormatter = new Intl.DateTimeFormat([], { hour: '2-digit', hour12: false });
      const targetFormatter = new Intl.DateTimeFormat([], { timeZone: timezone, hour: '2-digit', hour12: false });
      
      const targetHourStr = targetFormatter.format(now);
      const localHourStr = localFormatter.format(now);
      
      let diff = parseInt(targetHourStr) - parseInt(localHourStr);
      if (diff > 12) diff -= 24;
      if (diff < -12) diff += 24;

      if (diffEl) {
        if (diff === 0) {
          diffEl.textContent = 'Same time';
        } else {
          diffEl.textContent = `${diff > 0 ? '+' : ''}${diff} hrs`;
        }
      }

      // Day / Night state visual adjustments
      // Convert to 24h for background gradients
      const tzFormatter24 = new Intl.DateTimeFormat([], { timeZone: timezone, hour: '2-digit', hour12: false });
      const currentTzHour = parseInt(tzFormatter24.format(now));
      
      const isDay = currentTzHour >= 6 && currentTzHour < 18;
      
      card.classList.toggle('day-time', isDay);
      card.classList.toggle('night-time', !isDay);

      if (indicatorEl) {
        if (isDay) {
          indicatorEl.innerHTML = '<span class="material-symbols-outlined">light_mode</span> Day';
        } else {
          indicatorEl.innerHTML = '<span class="material-symbols-outlined">dark_mode</span> Night';
        }
      }

    } catch (e) {
      console.error('Error formatting timezone: ', timezone, e);
    }
  });
}

/**
 * ==========================================================================
 * 8. TIMER Countdown SYSTEM
 * ==========================================================================
 */
let timerInterval = null;
let timerState = 'STOPPED'; // STOPPED, RUNNING, PAUSED
let timerRemainingSeconds = 0;
let timerTotalDuration = 0;
const STROKE_DASHARRAY = 848.23; // 2 * pi * r = 2 * 3.14159 * 135

function initTimerManager() {
  const display = document.getElementById('timer-display');
  const progressRing = document.getElementById('timer-progress-ring');
  const setupPanel = document.getElementById('timer-setup');
  const playBtn = document.getElementById('btn-timer-play');
  const resetBtn = document.getElementById('btn-timer-reset');
  const playIcon = document.getElementById('timer-play-icon');
  
  const inputH = document.getElementById('timer-hours');
  const inputM = document.getElementById('timer-minutes');
  const inputS = document.getElementById('timer-seconds');
  
  if (progressRing) {
    progressRing.style.strokeDasharray = STROKE_DASHARRAY;
    progressRing.style.strokeDashoffset = STROKE_DASHARRAY;
  }

  function updateTimerRing() {
    if (!progressRing) return;
    if (timerTotalDuration === 0) {
      progressRing.style.strokeDashoffset = STROKE_DASHARRAY;
      return;
    }
    const offset = STROKE_DASHARRAY - (timerRemainingSeconds / timerTotalDuration) * STROKE_DASHARRAY;
    progressRing.style.strokeDashoffset = offset;
  }

  function displayFormattedTime(secTotal) {
    const h = Math.floor(secTotal / 3600);
    const m = Math.floor((secTotal % 3600) / 60);
    const s = secTotal % 60;
    
    display.textContent = `${formatTwoDigits(h)}:${formatTwoDigits(m)}:${formatTwoDigits(s)}`;
  }

  function startCountdown() {
    timerState = 'RUNNING';
    playIcon.textContent = 'pause';
    resetBtn.removeAttribute('disabled');
    setupPanel.style.display = 'none';
    
    timerInterval = setInterval(() => {
      timerRemainingSeconds--;
      displayFormattedTime(timerRemainingSeconds);
      updateTimerRing();

      if (timerRemainingSeconds <= 0) {
        clearInterval(timerInterval);
        timerInterval = null;
        timerState = 'STOPPED';
        
        // Trigger completion sound alerts (digital double beeps)
        synth.play('digital');
        setTimeout(() => synth.stop(), 5000); // Ring alarm for 5 seconds
        
        alert('Timer completed!');
        
        resetTimer();
      }
    }, 1000);
  }

  function pauseCountdown() {
    timerState = 'PAUSED';
    playIcon.textContent = 'play_arrow';
    clearInterval(timerInterval);
    timerInterval = null;
  }

  function resetTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerState = 'STOPPED';
    
    playIcon.textContent = 'play_arrow';
    resetBtn.setAttribute('disabled', 'true');
    setupPanel.style.display = 'block';
    
    // Read input values
    const h = parseInt(inputH.value) || 0;
    const m = parseInt(inputM.value) || 0;
    const s = parseInt(inputS.value) || 0;
    
    timerRemainingSeconds = h * 3600 + m * 60 + s;
    timerTotalDuration = timerRemainingSeconds;
    
    displayFormattedTime(timerRemainingSeconds);
    
    if (progressRing) {
      progressRing.style.strokeDashoffset = STROKE_DASHARRAY;
    }
  }

  playBtn.addEventListener('click', () => {
    if (timerState === 'STOPPED') {
      const h = parseInt(inputH.value) || 0;
      const m = parseInt(inputM.value) || 0;
      const s = parseInt(inputS.value) || 0;
      
      const secs = h * 3600 + m * 60 + s;
      if (secs <= 0) return; // Cannot start 0-time timer
      
      timerRemainingSeconds = secs;
      timerTotalDuration = secs;
      startCountdown();
    } else if (timerState === 'RUNNING') {
      pauseCountdown();
    } else if (timerState === 'PAUSED') {
      startCountdown();
    }
  });

  resetBtn.addEventListener('click', resetTimer);

  // Preset chip triggers
  document.querySelectorAll('.preset-card').forEach(preset => {
    preset.addEventListener('click', () => {
      const seconds = parseInt(preset.getAttribute('data-seconds'));
      if (seconds > 0) {
        // Stop any running timers first
        clearInterval(timerInterval);
        timerInterval = null;
        
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        
        inputH.value = h;
        inputM.value = m;
        inputS.value = s;
        
        resetTimer();
        
        // Auto trigger play!
        playBtn.click();
      }
    });
  });

  // Initial trigger setup
  resetTimer();
}

/**
 * ==========================================================================
 * 9. HIGH-PRECISION STOPWATCH SYSTEM
 * ==========================================================================
 */
let swStartTime = 0;
let swElapsedTime = 0;
let swIntervalId = null;
let swState = 'STOPPED'; // STOPPED, RUNNING, PAUSED
let swLaps = [];
let swLastLapTime = 0;

function initStopwatchManager() {
  const display = document.getElementById('stopwatch-display');
  const playBtn = document.getElementById('btn-stopwatch-play');
  const lapBtn = document.getElementById('btn-stopwatch-lap');
  const resetBtn = document.getElementById('btn-stopwatch-reset');
  const clearLapsBtn = document.getElementById('btn-clear-laps');
  const playIcon = document.getElementById('stopwatch-play-icon');
  
  function formatStopwatchTime(ms) {
    const min = Math.floor(ms / 60000);
    const sec = Math.floor((ms % 60000) / 1000);
    const hundredths = Math.floor((ms % 1000) / 10);
    
    return `${formatTwoDigits(min)}:${formatTwoDigits(sec)}<span class="stopwatch-ms">.${formatTwoDigits(hundredths)}</span>`;
  }

  function formatTimeDiff(ms) {
    if (ms === 0) return '0.00s';
    const s = Math.abs(ms) / 1000;
    return `${ms > 0 ? '+' : '-'}${s.toFixed(2)}s`;
  }

  function updateStopwatchDigits() {
    if (swState === 'RUNNING') {
      const now = performance.now();
      swElapsedTime = now - swStartTime;
    }
    display.innerHTML = formatStopwatchTime(swElapsedTime);
  }

  function stopwatchTick() {
    if (swState === 'RUNNING') {
      updateStopwatchDigits();
      swIntervalId = requestAnimationFrame(stopwatchTick);
    }
  }

  function startStopwatch() {
    swState = 'RUNNING';
    playIcon.textContent = 'pause';
    lapBtn.removeAttribute('disabled');
    resetBtn.removeAttribute('disabled');
    
    // Account for elapsed pauses
    swStartTime = performance.now() - swElapsedTime;
    swIntervalId = requestAnimationFrame(stopwatchTick);
  }

  function pauseStopwatch() {
    swState = 'PAUSED';
    playIcon.textContent = 'play_arrow';
    if (swIntervalId) {
      cancelAnimationFrame(swIntervalId);
      swIntervalId = null;
    }
    updateStopwatchDigits();
  }

  function resetStopwatch() {
    swState = 'STOPPED';
    playIcon.textContent = 'play_arrow';
    if (swIntervalId) {
      cancelAnimationFrame(swIntervalId);
      swIntervalId = null;
    }
    swElapsedTime = 0;
    swLastLapTime = 0;
    swLaps = [];
    
    display.innerHTML = '00:00<span class="stopwatch-ms">.00</span>';
    
    lapBtn.setAttribute('disabled', 'true');
    resetBtn.setAttribute('disabled', 'true');
    
    renderLaps();
  }

  function recordLap() {
    const totalMs = swElapsedTime;
    const lapMs = totalMs - swLastLapTime;
    swLastLapTime = totalMs;

    swLaps.unshift({
      index: swLaps.length + 1,
      split: totalMs,
      lap: lapMs
    });

    renderLaps();
  }

  function renderLaps() {
    const container = document.getElementById('laps-list');
    container.innerHTML = '';

    if (swLaps.length === 0) {
      clearLapsBtn.setAttribute('disabled', 'true');
      container.innerHTML = `
        <tr class="empty-row">
          <td colspan="4">Record laps by clicking the flag button while the stopwatch runs</td>
        </tr>
      `;
      return;
    }

    clearLapsBtn.removeAttribute('disabled');

    // Highlight metrics: compute fastest / slowest lap indices
    let fastestLapIdx = -1;
    let slowestLapIdx = -1;
    let minLap = Infinity;
    let maxLap = -Infinity;
    
    // Only calculate highlighting if we have multiple laps recorded
    if (swLaps.length >= 2) {
      swLaps.forEach((l, idx) => {
        if (l.lap < minLap) {
          minLap = l.lap;
          fastestLapIdx = idx;
        }
        if (l.lap > maxLap) {
          maxLap = l.lap;
          slowestLapIdx = idx;
        }
      });
    }

    // Average lap calculation
    const avgLap = swLaps.reduce((acc, cur) => acc + cur.lap, 0) / swLaps.length;

    swLaps.forEach((lap, idx) => {
      const row = document.createElement('tr');
      
      const tdIdx = document.createElement('td');
      tdIdx.textContent = `#${lap.index}`;
      
      const tdSplit = document.createElement('td');
      tdSplit.innerHTML = formatStopwatchTime(lap.split);
      
      const tdLap = document.createElement('td');
      tdLap.innerHTML = formatStopwatchTime(lap.lap);

      const tdVariance = document.createElement('td');
      
      // Apply beautiful visual highlighting badge for lap speed indicators
      if (idx === fastestLapIdx) {
        tdLap.className = 'lap-fastest';
        tdVariance.innerHTML = '<span class="variance-badge fastest">Fastest</span>';
      } else if (idx === slowestLapIdx) {
        tdLap.className = 'lap-slowest';
        tdVariance.innerHTML = '<span class="variance-badge slowest">Slowest</span>';
      } else {
        // Calculate difference to average lap time
        const diff = lap.lap - avgLap;
        tdVariance.textContent = formatTimeDiff(diff);
        tdVariance.style.color = 'var(--text-muted)';
      }

      row.appendChild(tdIdx);
      row.appendChild(tdSplit);
      row.appendChild(tdLap);
      row.appendChild(tdVariance);
      
      container.appendChild(row);
    });
  }

  playBtn.addEventListener('click', () => {
    if (swState === 'STOPPED' || swState === 'PAUSED') {
      startStopwatch();
    } else {
      pauseStopwatch();
    }
  });

  lapBtn.addEventListener('click', recordLap);
  resetBtn.addEventListener('click', resetStopwatch);
  clearLapsBtn.addEventListener('click', resetStopwatch);
}

/**
 * ==========================================================================
 * 10. SETTINGS & APP INITIALIZATION
 * ==========================================================================
 */
function initSettingsPage() {
  // Theme selection listener
  document.querySelectorAll('input[name="app-theme"]').forEach(input => {
    input.addEventListener('change', () => {
      applyTheme(input.value);
    });
  });

  // Dynamic accent circles selection listener
  const picker = document.getElementById('accent-picker');
  if (picker) {
    picker.addEventListener('click', (e) => {
      const target = e.target.closest('.accent-circle');
      if (target) {
        const hex = target.getAttribute('data-color');
        if (hex) applyAccentColor(hex);
      }
    });
  }

  // Sound Synthesizer Select Option
  const soundSelect = document.getElementById('setting-default-tone');
  if (soundSelect) {
    soundSelect.value = AppState.defaultTone;
    soundSelect.addEventListener('change', () => {
      AppState.defaultTone = soundSelect.value;
      AppState.saveSettings();
      
      // Let user hear the selected synth sound briefly on click!
      synth.play(soundSelect.value);
      setTimeout(() => synth.stop(), 900); // 900ms audio preview chime
    });
  }
}

// Master init launcher
document.addEventListener('DOMContentLoaded', () => {
  // 1. Recover states
  AppState.load();
  
  // 2. Hydrate global visual systems
  applyTheme(AppState.theme);
  applyAccentColor(AppState.accentColor);

  // 3. Launch structural controllers
  initTabNavigation();
  initAlarmManager();
  initOverlayEvents();
  initWorldClockManager();
  initTimerManager();
  initStopwatchManager();
  initSettingsPage();

  // 4. Initial World grid layout trigger
  updateWorldClockView();
});
