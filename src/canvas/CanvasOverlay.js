/**
 * CanvasOverlay — Full-viewport transparent drawing surface.
 * Delegates mouse/touch events to the active tool.
 */

export class CanvasOverlay {
    constructor(container, store) {
        this.store = store;
        this.container = container;
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'dc-canvas-overlay';
        // Inline styles because canvas lives in light DOM (outside shadow root)
        Object.assign(this.canvas.style, {
            position: 'fixed', top: '0', left: '0',
            width: '100vw', height: '100vh',
            zIndex: '2147483644',
            pointerEvents: 'none',
        });
        this.ctx = this.canvas.getContext('2d');

        // Pin markers live outside the canvas (as DOM elements)
        this.pinContainer = document.createElement('div');

        this._activeTool = null;
        this._isDrawing = false;
        this._currentShape = null;

        this._onMouseDown = this._onMouseDown.bind(this);
        this._onMouseMove = this._onMouseMove.bind(this);
        this._onMouseUp = this._onMouseUp.bind(this);
        this._onResize = this._onResize.bind(this);

        this.canvas.addEventListener('mousedown', this._onMouseDown);
        this.canvas.addEventListener('mousemove', this._onMouseMove);
        this.canvas.addEventListener('mouseup', this._onMouseUp);
        this.canvas.addEventListener('mouseleave', this._onMouseUp);

        // Touch support
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this._onMouseDown(this._touchToMouse(e));
        }, { passive: false });
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            this._onMouseMove(this._touchToMouse(e));
        }, { passive: false });
        this.canvas.addEventListener('touchend', (e) => {
            this._onMouseUp(this._touchToMouse(e));
        });

        window.addEventListener('resize', this._onResize);
    }

    mount() {
        // Canvas goes into the regular DOM (not shadow) so it sits over the host page
        document.body.appendChild(this.canvas);
        document.body.appendChild(this.pinContainer);
        this._onResize();
    }

    unmount() {
        this.canvas.remove();
        this.pinContainer.remove();
        window.removeEventListener('resize', this._onResize);
    }

    setTool(toolName) {
        if (['pen', 'rect', 'ellipse', 'arrow'].includes(toolName)) {
            this.canvas.style.pointerEvents = 'all';
            this.canvas.style.cursor = 'crosshair';
        } else if (toolName === 'text') {
            this.canvas.style.pointerEvents = 'all';
            this.canvas.style.cursor = 'text';
        } else if (toolName === 'pin') {
            this.canvas.style.pointerEvents = 'all';
            this.canvas.style.cursor = 'copy';
        } else {
            this.canvas.style.pointerEvents = 'none';
            this.canvas.style.cursor = 'default';
        }
    }

    _onResize() {
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = window.innerWidth * dpr;
        this.canvas.height = window.innerHeight * dpr;
        this.canvas.style.width = window.innerWidth + 'px';
        this.canvas.style.height = window.innerHeight + 'px';
        this.ctx.scale(dpr, dpr);
        this.render();
    }

    _touchToMouse(e) {
        const t = e.touches[0] || e.changedTouches[0];
        return { clientX: t.clientX, clientY: t.clientY, preventDefault: () => { } };
    }

    _onMouseDown(e) {
        const tool = this.store.state.activeTool;
        const x = e.clientX;
        const y = e.clientY;

        if (tool === 'pen') {
            this._isDrawing = true;
            this._currentShape = {
                type: 'pen',
                points: [{ x, y }],
                color: this.store.state.activeColor,
                strokeWidth: this.store.state.strokeWidth,
            };
        } else if (['rect', 'ellipse', 'arrow'].includes(tool)) {
            this._isDrawing = true;
            this._currentShape = {
                type: tool,
                startX: x, startY: y,
                endX: x, endY: y,
                color: this.store.state.activeColor,
                strokeWidth: this.store.state.strokeWidth,
            };
        } else if (tool === 'text') {
            this._placeTextInput(x, y);
        } else if (tool === 'pin') {
            if (this._onPinClick) this._onPinClick(x, y);
        }
    }

    _onMouseMove(e) {
        if (!this._isDrawing || !this._currentShape) return;
        const x = e.clientX;
        const y = e.clientY;

        if (this._currentShape.type === 'pen') {
            this._currentShape.points.push({ x, y });
        } else {
            this._currentShape.endX = x;
            this._currentShape.endY = y;
        }
        this.render();
        this._drawShape(this._currentShape); // live preview
    }

    _onMouseUp() {
        if (!this._isDrawing || !this._currentShape) return;
        this._isDrawing = false;
        const shape = this._currentShape;
        this._currentShape = null;

        // Only add if it has substance
        if (shape.type === 'pen' && shape.points.length < 2) return;
        if (shape.type !== 'pen') {
            const dx = Math.abs(shape.endX - shape.startX);
            const dy = Math.abs(shape.endY - shape.startY);
            if (dx < 3 && dy < 3) return;
        }

        this.store.addAnnotation(shape);
    }

    _placeTextInput(x, y) {
        const input = document.createElement('textarea');
        Object.assign(input.style, {
            position: 'fixed', zIndex: '2147483647',
            left: x + 'px', top: y + 'px',
            minWidth: '100px', minHeight: '24px',
            padding: '4px 8px',
            background: 'rgba(0,0,0,0.7)',
            border: '2px solid #7C3AED',
            borderRadius: '6px',
            color: '#fff', fontFamily: 'Inter, sans-serif', fontSize: '14px',
            outline: 'none', resize: 'both',
        });
        document.body.appendChild(input);
        input.focus();

        const finish = () => {
            const text = input.value.trim();
            input.remove();
            if (text) {
                this.store.addAnnotation({
                    type: 'text',
                    x, y, text,
                    color: this.store.state.activeColor,
                    fontSize: 14,
                });
            }
        };

        input.addEventListener('blur', finish);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); finish(); }
            if (e.key === 'Escape') { input.value = ''; finish(); }
        });
    }

    /* ---- Rendering ---- */
    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        for (const ann of this.store.state.annotations) {
            this._drawShape(ann);
        }
    }

    _drawShape(shape) {
        const ctx = this.ctx;
        ctx.strokeStyle = shape.color;
        ctx.fillStyle = shape.color;
        ctx.lineWidth = shape.strokeWidth || 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        switch (shape.type) {
            case 'pen':
                if (shape.points.length < 2) return;
                ctx.beginPath();
                ctx.moveTo(shape.points[0].x, shape.points[0].y);
                for (let i = 1; i < shape.points.length; i++) {
                    const prev = shape.points[i - 1];
                    const curr = shape.points[i];
                    const mx = (prev.x + curr.x) / 2;
                    const my = (prev.y + curr.y) / 2;
                    ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
                }
                ctx.stroke();
                break;

            case 'rect':
                ctx.strokeRect(shape.startX, shape.startY,
                    shape.endX - shape.startX, shape.endY - shape.startY);
                break;

            case 'ellipse':
                const cx = (shape.startX + shape.endX) / 2;
                const cy = (shape.startY + shape.endY) / 2;
                const rx = Math.abs(shape.endX - shape.startX) / 2;
                const ry = Math.abs(shape.endY - shape.startY) / 2;
                ctx.beginPath();
                ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
                ctx.stroke();
                break;

            case 'arrow':
                const dx = shape.endX - shape.startX;
                const dy = shape.endY - shape.startY;
                const angle = Math.atan2(dy, dx);
                const headLen = Math.max(12, ctx.lineWidth * 4);
                ctx.beginPath();
                ctx.moveTo(shape.startX, shape.startY);
                ctx.lineTo(shape.endX, shape.endY);
                ctx.stroke();
                // arrowhead
                ctx.beginPath();
                ctx.moveTo(shape.endX, shape.endY);
                ctx.lineTo(
                    shape.endX - headLen * Math.cos(angle - Math.PI / 6),
                    shape.endY - headLen * Math.sin(angle - Math.PI / 6)
                );
                ctx.moveTo(shape.endX, shape.endY);
                ctx.lineTo(
                    shape.endX - headLen * Math.cos(angle + Math.PI / 6),
                    shape.endY - headLen * Math.sin(angle + Math.PI / 6)
                );
                ctx.stroke();
                break;

            case 'text':
                ctx.font = `${shape.fontSize || 14}px Inter, sans-serif`;
                ctx.fillText(shape.text, shape.x, shape.y);
                break;
        }
    }

    /* ---- Pin markers ---- */
    renderPins(comments) {
        this.pinContainer.innerHTML = '';
        comments.forEach(c => {
            if (!c.pinX || !c.pinY) return;
            const pin = document.createElement('div');
            Object.assign(pin.style, {
                position: 'fixed', zIndex: '2147483644',
                left: c.pinX + 'px', top: c.pinY + 'px',
                width: '28px', height: '28px',
                borderRadius: '50%',
                background: '#7C3AED', color: '#fff',
                fontSize: '12px', fontWeight: '700', fontFamily: 'Inter, sans-serif',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 12px rgba(124,58,237,0.4)',
                pointerEvents: 'all', cursor: 'pointer',
                transform: 'translate(-50%, -50%)',
            });
            pin.textContent = c.id;
            pin.title = c.text || 'Comment #' + c.id;
            this.pinContainer.appendChild(pin);
        });
    }
}
