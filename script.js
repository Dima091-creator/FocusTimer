class FocusTimer {
    constructor() {
        // Timer state
        this.timer = null;
        this.timeLeft = 25 * 60; // 25 minutes in seconds
        this.totalTime = 25 * 60;
        this.isRunning = false;
        this.isBreak = false;
        this.currentMode = 'pomodoro';
        
        // Mode settings (focus, break in minutes)
        this.modes = {
            pomodoro: { focus: 25, break: 5 },
            deep: { focus: 50, break: 10 },
            custom: { focus: 30, break: 5 }
        };
        
        // App data
        this.sessions = [];
        this.stats = {
            today: { focus: 0, sessions: 0, date: null },
            weekly: [],
            totals: { pomodoro: 0, deep: 0, custom: 0 }
        };
        
        // Settings
        this.settings = {
            autoStartBreak: true,
            autoStartFocus: true,
            soundNotifications: true,
            desktopNotifications: false,
            dailyGoal: 2, // hours
            soundType: 'bell'
        };
        
        // DOM Elements
        this.elements = {
            timerDisplay: document.getElementById('timer-display'),
            timerStatus: document.getElementById('timer-status'),
            startBtn: document.getElementById('start-btn'),
            pauseBtn: document.getElementById('pause-btn'),
            resetBtn: document.getElementById('reset-btn'),
            skipBtn: document.getElementById('skip-btn'),
            progressRing: document.querySelector('.progress-ring-fill'),
            modeCards: document.querySelectorAll('.mode-card'),
            focusTimeInput: document.getElementById('focus-time'),
            breakTimeInput: document.getElementById('break-time'),
            todayFocus: document.getElementById('today-focus'),
            todaySessionsCount: document.getElementById('today-sessions-count'),
            todayProductivity: document.getElementById('today-productivity'),
            todayProgress: document.getElementById('today-progress'),
            todayPercentage: document.getElementById('today-percentage'),
            todayGoal: document.getElementById('today-goal'),
            weekChart: document.getElementById('week-chart'),
            weekRange: document.getElementById('week-range'),
            weekTotal: document.getElementById('week-total'),
            weekAverage: document.getElementById('week-average'),
            weekBest: document.getElementById('week-best'),
            historyList: document.getElementById('history-list'),
            timerState: document.getElementById('timer-state'),
            storageStatus: document.getElementById('storage-status')
        };
        
        // Current week for weekly stats
        this.currentWeek = this.getWeekNumber(new Date());
        
        this.init();
    }
    
    init() {
        this.loadData();
        this.setupEventListeners();
        this.updateTimerDisplay();
        this.updateUI();
        this.updateDate();
        this.startClock();
        
        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            setTimeout(() => {
                Notification.requestPermission();
            }, 2000);
        }
        
        // Handle tab visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.isRunning) {
                this.pauseTimer();
                this.elements.timerState.textContent = 'Paused (tab hidden)';
            }
        });
    }
    
    setupEventListeners() {
        // Timer controls
        this.elements.startBtn.addEventListener('click', () => this.startTimer());
        this.elements.pauseBtn.addEventListener('click', () => this.pauseTimer());
        this.elements.resetBtn.addEventListener('click', () => this.resetTimer());
        this.elements.skipBtn.addEventListener('click', () => this.skipSession());
        
        // Mode selection
        this.elements.modeCards.forEach(card => {
            card.addEventListener('click', () => this.selectMode(card.dataset.mode));
        });
        
        // Custom mode inputs
        this.elements.focusTimeInput.addEventListener('change', () => this.updateCustomMode());
        this.elements.breakTimeInput.addEventListener('change', () => this.updateCustomMode());
        
        // Settings
        document.getElementById('auto-start-break').addEventListener('change', (e) => {
            this.settings.autoStartBreak = e.target.checked;
            this.saveData();
        });
        
        document.getElementById('auto-start-focus').addEventListener('change', (e) => {
            this.settings.autoStartFocus = e.target.checked;
            this.saveData();
        });
        
        document.getElementById('sound-notifications').addEventListener('change', (e) => {
            this.settings.soundNotifications = e.target.checked;
            this.saveData();
        });
        
        document.getElementById('desktop-notifications').addEventListener('change', (e) => {
            this.settings.desktopNotifications = e.target.checked;
            this.saveData();
        });
        
        document.getElementById('daily-goal').addEventListener('change', (e) => {
            this.settings.dailyGoal = parseFloat(e.target.value);
            this.saveData();
            this.updateTodayStats();
        });
        
        document.getElementById('sound-select').addEventListener('change', (e) => {
            this.settings.soundType = e.target.value;
            this.saveData();
        });
        
        document.getElementById('test-sound').addEventListener('click', () => this.playSound());
        
        // Stats controls
        document.getElementById('clear-today').addEventListener('click', () => this.clearToday());
        document.getElementById('clear-history').addEventListener('click', () => this.clearHistory());
        document.getElementById('prev-week').addEventListener('click', () => this.changeWeek(-1));
        document.getElementById('next-week').addEventListener('click', () => this.changeWeek(1));
        
        // Data management
        document.getElementById('export-data').addEventListener('click', () => this.exportData());
        document.getElementById('import-data').addEventListener('click', () => this.showImportModal());
        document.getElementById('reset-data').addEventListener('click', () => this.resetAllData());
        
        // Theme toggle
        document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());
        
        // Modal controls
        const modal = document.getElementById('import-modal');
        const closeButtons = document.querySelectorAll('.modal-close');
        const confirmImport = document.getElementById('confirm-import');
        
        closeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.remove('show');
            });
        });
        
        confirmImport.addEventListener('click', () => {
            this.importData();
            modal.classList.remove('show');
        });
        
        // Close modal on outside click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
            }
        });
    }
    
    // Timer Logic
    startTimer() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.elements.startBtn.disabled = true;
        this.elements.pauseBtn.disabled = false;
        this.elements.timerState.textContent = this.isBreak ? 'Break in progress' : 'Focusing';
        
        this.timer = setInterval(() => {
            this.timeLeft--;
            this.updateTimerDisplay();
            
            if (this.timeLeft <= 0) {
                this.completeSession();
            }
        }, 1000);
    }
    
    pauseTimer() {
        if (!this.isRunning) return;
        
        clearInterval(this.timer);
        this.isRunning = false;
        this.elements.startBtn.disabled = false;
        this.elements.pauseBtn.disabled = true;
        this.elements.timerState.textContent = 'Paused';
    }
    
    resetTimer() {
        this.pauseTimer();
        this.isBreak = false;
        const mode = this.modes[this.currentMode];
        this.timeLeft = mode.focus * 60;
        this.totalTime = mode.focus * 60;
        this.updateTimerDisplay();
        this.elements.timerStatus.textContent = 'Ready to Focus';
        this.elements.timerState.textContent = 'Timer is idle';
    }
    
    skipSession() {
        if (this.isRunning) {
            this.pauseTimer();
        }
        
        if (this.isBreak) {
            // Skip to focus session
            this.isBreak = false;
            const mode = this.modes[this.currentMode];
            this.timeLeft = mode.focus * 60;
            this.totalTime = mode.focus * 60;
            this.elements.timerStatus.textContent = 'Ready to Focus';
        } else {
            // Skip to break
            this.isBreak = true;
            const mode = this.modes[this.currentMode];
            this.timeLeft = mode.break * 60;
            this.totalTime = mode.break * 60;
            this.elements.timerStatus.textContent = 'Break Time';
        }
        
        this.updateTimerDisplay();
    }
    
    completeSession() {
        clearInterval(this.timer);
        this.isRunning = false;
        
        // Play sound
        if (this.settings.soundNotifications) {
            this.playSound();
        }
        
        // Show notification
        if (this.settings.desktopNotifications && 'Notification' in window && Notification.permission === 'granted') {
            const title = this.isBreak ? 'Break Complete!' : 'Focus Session Complete!';
            const body = this.isBreak ? 'Time to get back to work!' : 'Take a well-deserved break!';
            new Notification(title, { body, icon: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⏱️</text></svg>' });
        }
        
        // Record session if it was a focus session
        if (!this.isBreak) {
            this.recordSession();
        }
        
        // Switch to break or focus
        if (this.isBreak) {
            // Break completed, start focus if auto-start is enabled
            this.isBreak = false;
            const mode = this.modes[this.currentMode];
            this.timeLeft = mode.focus * 60;
            this.totalTime = mode.focus * 60;
            this.elements.timerStatus.textContent = 'Ready to Focus';
            
            if (this.settings.autoStartFocus) {
                setTimeout(() => this.startTimer(), 1000);
            }
        } else {
            // Focus completed, start break if auto-start is enabled
            this.isBreak = true;
            const mode = this.modes[this.currentMode];
            this.timeLeft = mode.break * 60;
            this.totalTime = mode.break * 60;
            this.elements.timerStatus.textContent = 'Break Time';
            
            if (this.settings.autoStartBreak) {
                setTimeout(() => this.startTimer(), 1000);
            }
        }
        
        this.updateTimerDisplay();
        this.elements.startBtn.disabled = false;
        this.elements.pauseBtn.disabled = true;
        this.elements.timerState.textContent = 'Session completed';
    }
    
    // Mode Management
    selectMode(mode) {
        this.currentMode = mode;
        
        // Update active card
        this.elements.modeCards.forEach(card => {
            card.classList.remove('active');
            if (card.dataset.mode === mode) {
                card.classList.add('active');
            }
        });
        
        // Reset timer with new mode
        this.resetTimer();
        
        // Update mode stats display
        this.updateModeStats();
    }
    
    updateCustomMode() {
        const focusTime = parseInt(this.elements.focusTimeInput.value) || 30;
        const breakTime = parseInt(this.elements.breakTimeInput.value) || 5;
        
        // Validate inputs
        if (focusTime < 5) this.elements.focusTimeInput.value = 5;
        if (focusTime > 120) this.elements.focusTimeInput.value = 120;
        if (breakTime < 1) this.elements.breakTimeInput.value = 1;
        if (breakTime > 30) this.elements.breakTimeInput.value = 30;
        
        this.modes.custom.focus = parseInt(this.elements.focusTimeInput.value);
        this.modes.custom.break = parseInt(this.elements.breakTimeInput.value);
        
        if (this.currentMode === 'custom') {
            this.resetTimer();
        }
    }
    
    // Session Recording
    recordSession() {
        const session = {
            id: Date.now(),
            mode: this.currentMode,
            duration: this.modes[this.currentMode].focus, // in minutes
            timestamp: new Date().toISOString(),
            date: this.formatDate(new Date())
        };
        
        this.sessions.unshift(session); // Add to beginning
        
        // Update stats
        this.updateStats();
        
        // Save data
        this.saveData();
        
        // Update UI
        this.updateSessionHistory();
        this.updateTodayStats();
        this.updateModeStats();
    }
    
    updateStats() {
        const today = this.formatDate(new Date());
        
        // Reset today's stats if it's a new day
        if (this.stats.today.date !== today) {
            this.stats.today = { focus: 0, sessions: 0, date: today };
        }
        
        // Update today's stats
        this.stats.today.sessions++;
        this.stats.today.focus += this.modes[this.currentMode].focus;
        
        // Update totals
        this.stats.totals[this.currentMode]++;
        
        // Update weekly stats
        this.updateWeeklyStats();
    }
    
    updateWeeklyStats() {
        const today = new Date();
        const weekNumber = this.getWeekNumber(today);
        
        // Find or create week entry
        let weekEntry = this.stats.weekly.find(w => w.week === weekNumber);
        
        if (!weekEntry) {
            weekEntry = {
                week: weekNumber,
                year: today.getFullYear(),
                days: {}
            };
            this.stats.weekly.unshift(weekEntry);
            
            // Keep only last 10 weeks
            if (this.stats.weekly.length > 10) {
                this.stats.weekly.pop();
            }
        }
        
        // Update day in week
        const dayName = today.toLocaleDateString('en-US', { weekday: 'short' });
        const dateStr = this.formatDate(today);
        
        if (!weekEntry.days[dateStr]) {
            weekEntry.days[dateStr] = { focus: 0, sessions: 0 };
        }
        
        weekEntry.days[dateStr].focus += this.modes[this.currentMode].focus;
        weekEntry.days[dateStr].sessions++;
    }
    
    // UI Updates
    updateTimerDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        
        this.elements.timerDisplay.textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Update progress ring
        const progress = ((this.totalTime - this.timeLeft) / this.totalTime) * 942;
        this.elements.progressRing.style.strokeDashoffset = 942 - progress;
        
        // Update button states
        this.elements.startBtn.innerHTML = this.isRunning ? 
            '<i class="fas fa-play"></i> Running' : 
            '<i class="fas fa-play"></i> Start';
    }
    
    updateUI() {
        this.updateTodayStats();
        this.updateModeStats();
        this.updateSessionHistory();
        this.updateWeekChart();
        this.updateSettingsUI();
    }
    
    updateTodayStats() {
        const today = this.formatDate(new Date());
        
        // Reset if new day
        if (this.stats.today.date !== today) {
            this.stats.today = { focus: 0, sessions: 0, date: today };
        }
        
        // Update displays
        const focusHours = Math.floor(this.stats.today.focus / 60);
        const focusMinutes = this.stats.today.focus % 60;
        
        this.elements.todayFocus.textContent = `${focusHours}h ${focusMinutes}m`;
        this.elements.todaySessionsCount.textContent = this.stats.today.sessions;
        
        // Calculate productivity (percentage of daily goal)
        const goalMinutes = this.settings.dailyGoal * 60;
        const productivity = goalMinutes > 0 ? 
            Math.min(100, Math.round((this.stats.today.focus / goalMinutes) * 100)) : 0;
        
        this.elements.todayProductivity.textContent = `${productivity}%`;
        this.elements.todayProgress.style.width = `${productivity}%`;
        this.elements.todayPercentage.textContent = `${productivity}%`;
        this.elements.todayGoal.textContent = `${this.settings.dailyGoal}h`;
        
        // Update today's session count in header
        document.getElementById('today-sessions').textContent = this.stats.today.sessions;
    }
    
    updateModeStats() {
        // Update each mode's today and total counts
        const today = this.formatDate(new Date());
        
        ['pomodoro', 'deep', 'custom'].forEach(mode => {
            const todayCount = this.sessions.filter(s => 
                s.mode === mode && s.date === today
            ).length;
            
            const totalCount = this.sessions.filter(s => 
                s.mode === mode
            ).length;
            
            document.getElementById(`${mode}-today`).textContent = todayCount;
            document.getElementById(`${mode}-total`).textContent = totalCount;
        });
    }
    
    updateSessionHistory() {
        const historyList = this.elements.historyList;
        
        if (this.sessions.length === 0) {
            historyList.innerHTML = `
                <div class="empty-history">
                    <i class="fas fa-clock"></i>
                    <p>No sessions yet. Start focusing!</p>
                </div>
            `;
            return;
        }
        
        historyList.innerHTML = this.sessions.slice(0, 10).map(session => {
            const date = new Date(session.timestamp);
            const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const dateString = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
            
            const modeIcons = {
                pomodoro: 'fas fa-tomato',
                deep: 'fas fa-mountain',
                custom: 'fas fa-sliders-h'
            };
            
            return `
                <div class="history-item">
                    <div class="history-mode">
                        <i class="${modeIcons[session.mode]}"></i>
                        <div class="history-details">
                            <div class="history-time">${timeString}</div>
                            <div class="history-date">${dateString}</div>
                        </div>
                    </div>
                    <div class="history-stats">
                        <div class="history-duration">${session.duration}m</div>
                        <div class="history-type">${session.mode}</div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    updateWeekChart() {
        const weekChart = this.elements.weekChart;
        const weekEntry = this.stats.weekly.find(w => w.week === this.currentWeek);
        
        if (!weekEntry) {
            weekChart.innerHTML = '<div class="empty-chart">No data for this week</div>';
            return;
        }
        
        // Get days of current week
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const today = new Date();
        
        // Calculate max focus time for scaling
        let maxFocus = 0;
        Object.values(weekEntry.days).forEach(day => {
            maxFocus = Math.max(maxFocus, day.focus);
        });
        maxFocus = Math.max(maxFocus, 60); // Minimum max of 60 minutes
        
        // Create chart bars
        weekChart.innerHTML = days.map(dayName => {
            // Find data for this day
            const date = this.getDateForDayInWeek(dayName, weekEntry.year, weekEntry.week);
            const dateStr = this.formatDate(date);
            const dayData = weekEntry.days[dateStr] || { focus: 0, sessions: 0 };
            
            // Calculate bar height (max 150px)
            const heightPercent = (dayData.focus / maxFocus) * 100;
            const barHeight = Math.max(10, (heightPercent / 100) * 150);
            
            // Highlight today
            const isToday = this.formatDate(today) === dateStr;
            const barClass = isToday ? 'bar today' : 'bar';
            
            return `
                <div class="chart-bar">
                    <div class="${barClass}">
                        <div class="bar-fill" style="height: ${barHeight}px"></div>
                    </div>
                    <div class="bar-label">${dayName}</div>
                    <div class="bar-value">${dayData.focus}m</div>
                </div>
            `;
        }).join('');
        
        // Update week summary
        const weekDays = Object.values(weekEntry.days);
        const totalFocus = weekDays.reduce((sum, day) => sum + day.focus, 0);
        const avgFocus = weekDays.length > 0 ? Math.round(totalFocus / weekDays.length) : 0;
        const bestFocus = Math.max(...weekDays.map(day => day.focus), 0);
        
        this.elements.weekTotal.textContent = `${Math.round(totalFocus / 60)}h`;
        this.elements.weekAverage.textContent = `${avgFocus}m`;
        this.elements.weekBest.textContent = `${bestFocus}m`;
        
        // Update week range display
        const weekStart = this.getDateForDayInWeek('Mon', weekEntry.year, weekEntry.week);
        const weekEnd = this.getDateForDayInWeek('Sun', weekEntry.year, weekEntry.week);
        const rangeText = `Week ${weekEntry.week} (${this.formatDateShort(weekStart)} - ${this.formatDateShort(weekEnd)})`;
        this.elements.weekRange.textContent = rangeText;
    }
    
    updateSettingsUI() {
        document.getElementById('auto-start-break').checked = this.settings.autoStartBreak;
        document.getElementById('auto-start-focus').checked = this.settings.autoStartFocus;
        document.getElementById('sound-notifications').checked = this.settings.soundNotifications;
        document.getElementById('desktop-notifications').checked = this.settings.desktopNotifications;
        document.getElementById('daily-goal').value = this.settings.dailyGoal;
        document.getElementById('sound-select').value = this.settings.soundType;
    }
    
    // Data Management
    saveData() {
        const data = {
            sessions: this.sessions,
            stats: this.stats,
            settings: this.settings,
            modes: this.modes,
            currentMode: this.currentMode,
            lastSaved: new Date().toISOString()
        };
        
        try {
            localStorage.setItem('focusTimerData', JSON.stringify(data));
            this.elements.storageStatus.textContent = 'Data saved locally';
            this.elements.storageStatus.style.color = 'var(--success)';
            
            // Reset status after 3 seconds
            setTimeout(() => {
                this.elements.storageStatus.textContent = 'Data saved locally';
            }, 3000);
        } catch (e) {
            this.elements.storageStatus.textContent = 'Storage error';
            this.elements.storageStatus.style.color = 'var(--danger)';
            console.error('Failed to save data:', e);
        }
    }
    
    loadData() {
        try {
            const saved = localStorage.getItem('focusTimerData');
            if (!saved) return;
            
            const data = JSON.parse(saved);
            
            // Load sessions
            if (data.sessions) {
                this.sessions = data.sessions.map(s => ({
                    ...s,
                    date: s.date || this.formatDate(new Date(s.timestamp))
                }));
            }
            
            // Load stats
            if (data.stats) {
                this.stats = data.stats;
                
                // Reset today if it's a new day
                const today = this.formatDate(new Date());
                if (this.stats.today.date !== today) {
                    this.stats.today = { focus: 0, sessions: 0, date: today };
                }
            }
            
            // Load settings
            if (data.settings) {
                this.settings = { ...this.settings, ...data.settings };
            }
            
            // Load modes
            if (data.modes) {
                this.modes = { ...this.modes, ...data.modes };
            }
            
            // Load current mode
            if (data.currentMode) {
                this.currentMode = data.currentMode;
            }
            
            // Update custom mode inputs
            this.elements.focusTimeInput.value = this.modes.custom.focus;
            this.elements.breakTimeInput.value = this.modes.custom.break;
            
            this.elements.storageStatus.textContent = 'Data loaded';
            
        } catch (e) {
            console.error('Failed to load data:', e);
            this.elements.storageStatus.textContent = 'Using default settings';
        }
    }
    
    exportData() {
        const data = {
            sessions: this.sessions,
            stats: this.stats,
            settings: this.settings,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
        
        const dataStr = JSON.stringify(data, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `focus-timer-backup-${this.formatDate(new Date())}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.elements.storageStatus.textContent = 'Data exported';
    }
    
    importData() {
        const importText = document.getElementById('import-data-text').value;
        
        if (!importText) {
            alert('Please paste data to import');
            return;
        }
        
        try {
            const data = JSON.parse(importText);
            
            if (confirm('This will replace all current data. Continue?')) {
                if (data.sessions) this.sessions = data.sessions;
                if (data.stats) this.stats = data.stats;
                if (data.settings) this.settings = data.settings;
                
                this.saveData();
                this.updateUI();
                this.resetTimer();
                
                alert('Data imported successfully!');
            }
        } catch (e) {
            alert('Invalid data format. Please check your import data.');
            console.error('Import error:', e);
        }
    }
    
    showImportModal() {
        document.getElementById('import-modal').classList.add('show');
        document.getElementById('import-data-text').value = '';
        document.getElementById('import-data-text').focus();
    }
    
    clearToday() {
        if (confirm('Clear all data for today?')) {
            this.stats.today = { focus: 0, sessions: 0, date: this.formatDate(new Date()) };
            this.saveData();
            this.updateUI();
        }
    }
    
    clearHistory() {
        if (confirm('Clear all session history? This cannot be undone.')) {
            this.sessions = [];
            this.saveData();
            this.updateUI();
        }
    }
    
    resetAllData() {
        if (confirm('Reset all data and settings to defaults? This cannot be undone.')) {
            localStorage.removeItem('focusTimerData');
            location.reload();
        }
    }
    
    // Utilities
    playSound() {
        const soundId = `sound-${this.settings.soundType}`;
        const audio = document.getElementById(soundId);
        
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(e => console.log('Audio play failed:', e));
        }
    }
    
    updateDate() {
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        
        document.getElementById('current-date').textContent = dateStr;
    }
    
    startClock() {
        setInterval(() => {
            const now = new Date();
            const timeStr = now.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit',
                second: '2-digit'
            });
            
            document.getElementById('current-time').textContent = timeStr;
            
            // Update date at midnight
            if (now.getHours() === 0 && now.getMinutes() === 0 && now.getSeconds() === 0) {
                this.updateDate();
                this.updateTodayStats();
            }
        }, 1000);
    }
    
    changeWeek(direction) {
        this.currentWeek += direction;
        
        // Wrap around weeks (simplified)
        if (this.currentWeek < 1) this.currentWeek = 52;
        if (this.currentWeek > 52) this.currentWeek = 1;
        
        this.updateWeekChart();
    }
    
    toggleTheme() {
        // This is a basic theme toggle - you could expand this to include light mode
        const themeToggle = document.getElementById('theme-toggle');
        const icon = themeToggle.querySelector('i');
        
        if (icon.classList.contains('fa-moon')) {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
            document.documentElement.style.setProperty('--bg-primary', '#f8fafc');
            document.documentElement.style.setProperty('--bg-secondary', '#e2e8f0');
            document.documentElement.style.setProperty('--text-primary', '#0f172a');
            document.documentElement.style.setProperty('--text-secondary', '#475569');
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
            themeToggle.innerHTML = '<i class="fas fa-moon"></i> Dark Mode';
            document.documentElement.style.setProperty('--bg-primary', '#0f172a');
            document.documentElement.style.setProperty('--bg-secondary', '#1e293b');
            document.documentElement.style.setProperty('--text-primary', '#f1f5f9');
            document.documentElement.style.setProperty('--text-secondary', '#94a3b8');
        }
    }
    
    // Date helpers
    formatDate(date) {
        return date.toISOString().split('T')[0]; // YYYY-MM-DD
    }
    
    formatDateShort(date) {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    
    getWeekNumber(d) {
        d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
        return weekNo;
    }
    
    getDateForDayInWeek(dayName, year, weekNumber) {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const dayIndex = days.indexOf(dayName);
        
        // Create date for first day of year
        const firstDayOfYear = new Date(year, 0, 1);
        
        // Calculate first Monday of year
        const firstMonday = new Date(firstDayOfYear);
        const dayOfWeek = firstMonday.getDay();
        const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        firstMonday.setDate(firstMonday.getDate() + diffToMonday);
        
        // Calculate date for given week and day
        const targetDate = new Date(firstMonday);
        targetDate.setDate(firstMonday.getDate() + (weekNumber - 1) * 7 + dayIndex);
        
        return targetDate;
    }
}

// Initialize the app when page loads
document.addEventListener('DOMContentLoaded', () => {
    const app = new FocusTimer();
    
    // Make app available globally for debugging
    window.focusTimer = app;
});