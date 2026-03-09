/**
 * Store — Central state management with command-pattern undo/redo.
 * Emits 'change' events on every mutation for UI/canvas re-render.
 */

const MAX_HISTORY = 5;

export class Store {
    constructor() {
        this.state = {
            comments: [],
            annotations: [],
            activeTool: 'select',
            activeColor: '#EF4444',
            strokeWidth: 3,
            sidebarOpen: false,
        };

        this._undoStack = [];
        this._redoStack = [];
        this._listeners = new Set();
        this._nextCommentId = 1;
        this._nextAnnotationId = 1;
    }

    /* ---- Event system ---- */
    on(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); }
    _emit() { this._listeners.forEach(fn => fn(this.state)); }

    /* ---- Non-undoable state setters ---- */
    setTool(tool) { this.state.activeTool = tool; this._emit(); }
    setColor(color) { this.state.activeColor = color; this._emit(); }
    setStrokeWidth(w) { this.state.strokeWidth = w; this._emit(); }
    setSidebarOpen(open) { this.state.sidebarOpen = open; this._emit(); }

    /* ---- Command-pattern actions (undoable) ---- */
    execute(command) {
        command.execute();
        this._undoStack.push(command);
        if (this._undoStack.length > MAX_HISTORY) this._undoStack.shift();
        this._redoStack = [];
        this._emit();
    }

    undo() {
        const cmd = this._undoStack.pop();
        if (!cmd) return;
        cmd.undo();
        this._redoStack.push(cmd);
        this._emit();
    }

    redo() {
        const cmd = this._redoStack.pop();
        if (!cmd) return;
        cmd.execute();
        this._undoStack.push(cmd);
        this._emit();
    }

    get canUndo() { return this._undoStack.length > 0; }
    get canRedo() { return this._redoStack.length > 0; }

    /* ---- Annotation commands ---- */
    addAnnotation(annotation) {
        const id = this._nextAnnotationId++;
        const ann = { ...annotation, id };
        this.execute({
            execute: () => { this.state.annotations.push(ann); },
            undo: () => { this.state.annotations = this.state.annotations.filter(a => a.id !== id); },
        });
        return id;
    }

    /* ---- Comment commands ---- */
    addComment(comment) {
        const id = this._nextCommentId++;
        const c = { ...comment, id, timestamp: Date.now() };
        this.execute({
            execute: () => { this.state.comments.push(c); },
            undo: () => { this.state.comments = this.state.comments.filter(x => x.id !== id); },
        });
        return id;
    }

    deleteComment(id) {
        const existing = this.state.comments.find(c => c.id === id);
        if (!existing) return;
        const relatedAnns = this.state.annotations.filter(a => a.commentId === id);
        this.execute({
            execute: () => {
                this.state.comments = this.state.comments.filter(c => c.id !== id);
                this.state.annotations = this.state.annotations.filter(a => a.commentId !== id);
            },
            undo: () => {
                this.state.comments.push(existing);
                this.state.annotations.push(...relatedAnns);
            },
        });
    }

    /* ---- Bulk hydrate (for restore from DB — not undoable) ---- */
    hydrate(saved) {
        if (saved.comments) {
            this.state.comments = saved.comments;
            this._nextCommentId = Math.max(1, ...saved.comments.map(c => c.id + 1));
        }
        if (saved.annotations) {
            this.state.annotations = saved.annotations;
            this._nextAnnotationId = Math.max(1, ...saved.annotations.map(a => a.id + 1));
        }
        this._emit();
    }

    /* ---- Serialise for persistence ---- */
    toJSON() {
        return {
            comments: this.state.comments,
            annotations: this.state.annotations,
        };
    }
}
