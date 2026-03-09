/**
 * Sidebar — Main UI panel with toolbar, comment feed, and action buttons.
 * All DOM is built in JS and injected into the shadow root.
 */
import { CommentCard } from './CommentCard.js';

// SVG icon paths (inline for zero-dependency)
const ICONS = {
    select: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="M13 13l6 6"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/></svg>',
    rect: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>',
    ellipse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="12" rx="10" ry="8"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9.5" y1="20" x2="14.5" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    screenshot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    record: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
    voice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>',
    undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>',
};

const COLORS = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#FFFFFF', '#F97316'];

const TOOLS = [
    { id: 'select', label: 'Select', icon: 'select' },
    { id: 'pen', label: 'Pen', icon: 'pen' },
    { id: 'rect', label: 'Rectangle', icon: 'rect' },
    { id: 'ellipse', label: 'Ellipse', icon: 'ellipse' },
    { id: 'arrow', label: 'Arrow', icon: 'arrow' },
    { id: 'text', label: 'Text', icon: 'text' },
    { id: 'pin', label: 'Pin Comment', icon: 'pin' },
    { id: 'screenshot', label: 'Screenshot', icon: 'screenshot' },
    { id: 'record', label: 'Screen Record', icon: 'record' },
    { id: 'voice', label: 'Voice Note', icon: 'voice' },
];

export class Sidebar {
    constructor(shadowRoot, store, db, handlers) {
        this.shadowRoot = shadowRoot;
        this.store = store;
        this.db = db;
        this.handlers = handlers; // { onScreenshot, onToggleRecord, onToggleVoice, onExport, onClearAll }
        this._settingsOpen = false;
    }

    render() {
        // Toggle button — lives in light DOM so must use inline styles
        this.toggleBtn = document.createElement('button');
        this.toggleBtn.id = 'dc-toggle-btn';
        this.toggleBtn.innerHTML = ICONS.chat;
        this.toggleBtn.title = 'Open DevCommentor';
        Object.assign(this.toggleBtn.style, {
            position: 'fixed', bottom: '24px', right: '24px',
            zIndex: '2147483646',
            width: '56px', height: '56px',
            borderRadius: '50%', border: 'none',
            background: 'linear-gradient(135deg, #7C3AED, #a855f7)',
            color: '#fff', cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(124,58,237,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1), box-shadow 0.3s',
            fontFamily: 'sans-serif',
        });
        // SVG sizing
        const svgEl = this.toggleBtn.querySelector('svg');
        if (svgEl) { svgEl.style.width = '26px'; svgEl.style.height = '26px'; }
        this.toggleBtn.addEventListener('mouseenter', () => {
            this.toggleBtn.style.transform = 'scale(1.08)';
            this.toggleBtn.style.boxShadow = '0 6px 28px rgba(124,58,237,0.55)';
        });
        this.toggleBtn.addEventListener('mouseleave', () => {
            this.toggleBtn.style.transform = 'scale(1)';
            this.toggleBtn.style.boxShadow = '0 4px 20px rgba(124,58,237,0.4)';
        });
        this.toggleBtn.addEventListener('click', () => {
            this.store.setSidebarOpen(!this.store.state.sidebarOpen);
        });

        // Sidebar panel
        this.panel = document.createElement('div');
        this.panel.className = 'dc-sidebar';
        this.panel.innerHTML = `
      <div class="dc-header">
        <span class="dc-header-title">💬 DevCommentor</span>
        <button class="dc-header-close" title="Close">${ICONS.close}</button>
      </div>

      <div class="dc-recording-bar" id="dc-rec-bar">
        <span class="dc-rec-dot"></span>
        <span id="dc-rec-timer">Recording... 0:00</span>
      </div>

      <div class="dc-toolbar" id="dc-toolbar"></div>

      <div class="dc-options">
        <div class="dc-colors" id="dc-colors"></div>
        <div class="dc-stroke-group">
          <span class="dc-stroke-label">Stroke</span>
          <input type="range" class="dc-stroke-slider" id="dc-stroke" min="1" max="8" value="3" />
        </div>
      </div>

      <div class="dc-settings-panel" id="dc-settings-panel">
        <h3>Settings</h3>
        <button class="dc-clear-btn" id="dc-clear-all">🗑 Clear All Comments & Data</button>
      </div>

      <div class="dc-feed" id="dc-feed">
        <div class="dc-empty">
          <div class="dc-empty-icon">💬</div>
          <div class="dc-empty-text">No comments yet.<br/>Use the tools above to start annotating!</div>
        </div>
      </div>

      <div class="dc-footer">
        <div class="dc-undo-redo">
          <button class="dc-action-btn" id="dc-undo" title="Undo (Ctrl+Z)">${ICONS.undo}</button>
          <button class="dc-action-btn" id="dc-redo" title="Redo (Ctrl+Shift+Z)">${ICONS.redo}</button>
        </div>
        <button class="dc-export-btn" id="dc-export">📦 Download Report</button>
        <button class="dc-settings-btn" id="dc-settings-toggle" title="Settings">${ICONS.settings}</button>
      </div>
    `;

        // Build toolbar buttons
        const toolbar = this.panel.querySelector('#dc-toolbar');
        TOOLS.forEach(tool => {
            const btn = document.createElement('button');
            btn.className = 'dc-tool-btn';
            btn.dataset.tool = tool.id;
            btn.dataset.tooltip = tool.label;
            btn.innerHTML = ICONS[tool.icon];
            if (tool.id === this.store.state.activeTool) btn.classList.add('active');
            btn.addEventListener('click', () => this._onToolClick(tool.id));
            toolbar.appendChild(btn);
        });

        // Build color swatches
        const colorsEl = this.panel.querySelector('#dc-colors');
        COLORS.forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'dc-color-swatch';
            swatch.style.backgroundColor = color;
            if (color === this.store.state.activeColor) swatch.classList.add('active');
            swatch.addEventListener('click', () => {
                this.store.setColor(color);
                colorsEl.querySelectorAll('.dc-color-swatch').forEach(s => s.classList.remove('active'));
                swatch.classList.add('active');
            });
            colorsEl.appendChild(swatch);
        });

        // Stroke width
        this.panel.querySelector('#dc-stroke').addEventListener('input', (e) => {
            this.store.setStrokeWidth(parseInt(e.target.value));
        });

        // Close button
        this.panel.querySelector('.dc-header-close').addEventListener('click', () => {
            this.store.setSidebarOpen(false);
        });

        // Undo / Redo
        this.panel.querySelector('#dc-undo').addEventListener('click', () => this.store.undo());
        this.panel.querySelector('#dc-redo').addEventListener('click', () => this.store.redo());

        // Export
        this.panel.querySelector('#dc-export').addEventListener('click', () => {
            if (this.handlers.onExport) this.handlers.onExport();
        });

        // Settings toggle
        this.panel.querySelector('#dc-settings-toggle').addEventListener('click', () => {
            this._settingsOpen = !this._settingsOpen;
            this.panel.querySelector('#dc-settings-panel').classList.toggle('open', this._settingsOpen);
        });

        // Clear all
        this.panel.querySelector('#dc-clear-all').addEventListener('click', () => {
            if (this.handlers.onClearAll) this.handlers.onClearAll();
        });

        // Mount
        this.shadowRoot.appendChild(this.panel);

        return { toggleBtn: this.toggleBtn, panel: this.panel };
    }

    _onToolClick(toolId) {
        // Special tools (screenshot, record, voice) trigger actions
        if (toolId === 'screenshot') {
            if (this.handlers.onScreenshot) this.handlers.onScreenshot();
            return;
        }
        if (toolId === 'record') {
            if (this.handlers.onToggleRecord) this.handlers.onToggleRecord();
            return;
        }
        if (toolId === 'voice') {
            if (this.handlers.onToggleVoice) this.handlers.onToggleVoice();
            return;
        }

        this.store.setTool(toolId);
        this.panel.querySelectorAll('.dc-tool-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === toolId);
        });
    }

    updateToolHighlight(toolId) {
        this.panel.querySelectorAll('.dc-tool-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === toolId);
        });
    }

    updateComments(comments) {
        const feed = this.panel.querySelector('#dc-feed');
        feed.innerHTML = '';

        if (comments.length === 0) {
            feed.innerHTML = `
        <div class="dc-empty">
          <div class="dc-empty-icon">💬</div>
          <div class="dc-empty-text">No comments yet.<br/>Use the tools above to start annotating!</div>
        </div>
      `;
            return;
        }

        // Newest first
        const sorted = [...comments].sort((a, b) => b.timestamp - a.timestamp);
        sorted.forEach(comment => {
            const card = new CommentCard(comment, this.db, (id) => {
                this.store.deleteComment(id);
            });
            feed.appendChild(card.render());
        });
    }

    updateUndoRedo() {
        const undoBtn = this.panel.querySelector('#dc-undo');
        const redoBtn = this.panel.querySelector('#dc-redo');
        if (undoBtn) undoBtn.disabled = !this.store.canUndo;
        if (redoBtn) redoBtn.disabled = !this.store.canRedo;
    }

    setSidebarOpen(open) {
        this.panel.classList.toggle('open', open);
        this.toggleBtn.innerHTML = open ? ICONS.close : ICONS.chat;
        // Re-apply SVG sizing after innerHTML swap
        const svg = this.toggleBtn.querySelector('svg');
        if (svg) { svg.style.width = '26px'; svg.style.height = '26px'; }
    }

    setRecording(isRecording, timerText) {
        const bar = this.panel.querySelector('#dc-rec-bar');
        const timer = this.panel.querySelector('#dc-rec-timer');
        bar.classList.toggle('active', isRecording);
        if (timer && timerText) timer.textContent = timerText;

        // Toggle record button appearance
        const recordBtn = this.panel.querySelector('[data-tool="record"]');
        if (recordBtn) {
            recordBtn.classList.toggle('active', isRecording);
            recordBtn.innerHTML = isRecording ? ICONS.stop : ICONS.record;
        }
    }

    setVoiceRecording(isRecording) {
        const voiceBtn = this.panel.querySelector('[data-tool="voice"]');
        if (voiceBtn) {
            voiceBtn.classList.toggle('active', isRecording);
            voiceBtn.innerHTML = isRecording ? ICONS.stop : ICONS.voice;
        }
    }
}
