/**
 * App — Orchestrator that wires together all modules.
 * Manages tool switching, keyboard shortcuts, and cross-module communication.
 */
import { Store } from './state/Store.js';
import { Database } from './storage/Database.js';
import { CanvasOverlay } from './canvas/CanvasOverlay.js';
import { Sidebar } from './ui/Sidebar.js';
import { Screenshot } from './capture/Screenshot.js';
import { ScreenRecorder } from './capture/ScreenRecorder.js';
import { VoiceRecorder } from './capture/VoiceRecorder.js';
import { Exporter } from './export/Exporter.js';

export class App {
    constructor(shadowRoot) {
        this.shadowRoot = shadowRoot;
        this.store = new Store();
        this.db = new Database();
        this.canvas = new CanvasOverlay(shadowRoot, this.store);
        this.screenshot = new Screenshot(this.store, this.db);
        this.screenRecorder = new ScreenRecorder(this.store, this.db);
        this.voiceRecorder = new VoiceRecorder(this.store, this.db);
        this.exporter = new Exporter(this.store, this.db);

        this.sidebar = new Sidebar(shadowRoot, this.store, this.db, {
            onScreenshot: () => this._takeScreenshot(),
            onToggleRecord: () => this._toggleScreenRecord(),
            onToggleVoice: () => this._toggleVoice(),
            onExport: () => this._exportReport(),
            onClearAll: () => this._clearAll(),
        });

        this._pinPopup = null;
        this._onKeyDown = this._onKeyDown.bind(this);
    }

    async init() {
        // Open database
        await this.db.open();

        // Restore state
        const savedState = await this.db.loadState();
        if (savedState) {
            this.store.hydrate(savedState);
        }

        // Mount UI
        const { toggleBtn } = this.sidebar.render();

        // Toggle button must be in document.body (light DOM) for visibility
        document.body.appendChild(toggleBtn);

        this.canvas.mount();

        // Pin click handler
        this.canvas._onPinClick = (x, y) => this._showPinPopup(x, y);

        // Listen to state changes
        this.store.on((state) => {
            this.sidebar.updateComments(state.comments);
            this.sidebar.updateUndoRedo();
            this.canvas.render();
            this.canvas.renderPins(state.comments);

            // Auto-save to IndexedDB
            this.db.scheduleSave(this.store.toJSON());
        });

        // Listen to sidebar open/close
        this.store.on((state) => {
            this.sidebar.setSidebarOpen(state.sidebarOpen);
        });

        // Listen to tool changes
        this.store.on((state) => {
            this.canvas.setTool(state.activeTool);
        });

        // Initial render
        this.sidebar.updateComments(this.store.state.comments);
        this.sidebar.updateUndoRedo();
        this.canvas.render();
        this.canvas.renderPins(this.store.state.comments);

        // Keyboard shortcuts
        document.addEventListener('keydown', this._onKeyDown);
    }

    destroy() {
        this.canvas.unmount();
        document.removeEventListener('keydown', this._onKeyDown);
        const toggleBtn = document.getElementById('dc-toggle-btn');
        if (toggleBtn) toggleBtn.remove();
        const host = document.getElementById('dev-commentor-host');
        if (host) host.remove();
    }

    _onKeyDown(e) {
        // Don't interfere with input fields
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;

        if (e.key === 'z' && (e.ctrlKey || e.metaKey) && e.shiftKey) {
            e.preventDefault();
            this.store.redo();
        } else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            this.store.undo();
        } else if (e.key === 'Escape') {
            this.store.setTool('select');
            this.sidebar.updateToolHighlight('select');
            if (this._pinPopup) {
                this._pinPopup.remove();
                this._pinPopup = null;
            }
        }
    }

    async _takeScreenshot() {
        try {
            await this.screenshot.capture();
        } catch (err) {
            console.error('[DevCommentor] Screenshot failed:', err);
        }
    }

    async _toggleScreenRecord() {
        if (this.screenRecorder.recording) {
            this.screenRecorder.stop();
            this.sidebar.setRecording(false);
        } else {
            this.screenRecorder.onTick = (elapsed) => {
                const secs = Math.floor(elapsed / 1000);
                const m = Math.floor(secs / 60);
                const s = secs % 60;
                this.sidebar.setRecording(true, `Recording... ${m}:${s.toString().padStart(2, '0')}`);
            };
            const started = await this.screenRecorder.start();
            if (started) {
                this.sidebar.setRecording(true, 'Recording... 0:00');
            }
        }
    }

    async _toggleVoice() {
        if (this.voiceRecorder.recording) {
            this.voiceRecorder.stop();
            this.sidebar.setVoiceRecording(false);
        } else {
            const started = await this.voiceRecorder.start();
            if (started) {
                this.sidebar.setVoiceRecording(true);
            }
        }
    }

    async _exportReport() {
        try {
            await this.exporter.downloadReport();
        } catch (err) {
            console.error('[DevCommentor] Export failed:', err);
        }
    }

    async _clearAll() {
        if (confirm('Clear all DevCommentor comments and data? This cannot be undone.')) {
            await this.db.clearAll();
            this.store.hydrate({ comments: [], annotations: [] });
            this.store._undoStack = [];
            this.store._redoStack = [];
        }
    }

    _showPinPopup(x, y) {
        // Remove existing popup
        if (this._pinPopup) this._pinPopup.remove();

        const popup = document.createElement('div');
        Object.assign(popup.style, {
            position: 'fixed', zIndex: '2147483647',
            left: Math.min(x, window.innerWidth - 300) + 'px',
            top: Math.min(y + 20, window.innerHeight - 160) + 'px',
            width: '280px',
            background: 'rgba(15,15,25,0.92)',
            backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px', padding: '14px',
            boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
            fontFamily: 'Inter, sans-serif',
        });

        const textarea = document.createElement('textarea');
        textarea.placeholder = 'Add your comment...';
        Object.assign(textarea.style, {
            width: '100%', minHeight: '60px', boxSizing: 'border-box',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '8px', padding: '8px 10px',
            color: '#f1f1f4', fontFamily: 'inherit', fontSize: '13px',
            resize: 'vertical', outline: 'none',
        });

        const actions = document.createElement('div');
        actions.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;margin-top:8px;';

        const cancelBtn = document.createElement('button');
        cancelBtn.textContent = 'Cancel';
        Object.assign(cancelBtn.style, {
            padding: '6px 14px', borderRadius: '8px', border: 'none',
            fontSize: '12px', fontWeight: '600', cursor: 'pointer',
            background: 'rgba(255,255,255,0.06)', color: '#9ca3af',
        });

        const saveBtn = document.createElement('button');
        saveBtn.textContent = 'Save';
        Object.assign(saveBtn.style, {
            padding: '6px 14px', borderRadius: '8px', border: 'none',
            fontSize: '12px', fontWeight: '600', cursor: 'pointer',
            background: '#7C3AED', color: '#fff',
        });

        actions.appendChild(cancelBtn);
        actions.appendChild(saveBtn);
        popup.appendChild(textarea);
        popup.appendChild(actions);
        const save = () => {
            const text = textarea.value.trim();
            if (text) {
                this.store.addComment({
                    type: 'pin',
                    text,
                    pinX: x,
                    pinY: y,
                    pageUrl: window.location.href,
                });
            }
            popup.remove();
            this._pinPopup = null;
        };

        saveBtn.addEventListener('click', save);
        cancelBtn.addEventListener('click', () => {
            popup.remove();
            this._pinPopup = null;
        });
        textarea.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); }
            if (e.key === 'Escape') { popup.remove(); this._pinPopup = null; }
        });

        document.body.appendChild(popup);
        this._pinPopup = popup;
        setTimeout(() => textarea.focus(), 50);
    }
}
