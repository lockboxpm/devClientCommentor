/**
 * Screenshot — Captures the host page using html2canvas-pro.
 * Hides the widget during capture so it doesn't appear in the screenshot.
 */
import html2canvas from 'html2canvas-pro';

export class Screenshot {
    constructor(store, db) {
        this.store = store;
        this.db = db;
    }

    async capture() {
        // Hide widget elements during capture
        const widgetEls = document.querySelectorAll(
            '.dc-canvas-overlay, .dc-pin-marker, .dc-text-input, .dc-pin-popup'
        );
        const dcHost = document.getElementById('dev-commentor-host');
        const hidden = [];

        widgetEls.forEach(el => {
            hidden.push({ el, display: el.style.display });
            el.style.display = 'none';
        });
        if (dcHost) {
            hidden.push({ el: dcHost, display: dcHost.style.display });
            dcHost.style.display = 'none';
        }

        try {
            const canvas = await html2canvas(document.body, {
                useCORS: true,
                allowTaint: true,
                scale: window.devicePixelRatio || 1,
                logging: false,
            });

            // Restore visibility
            hidden.forEach(({ el, display }) => { el.style.display = display; });

            // Full-size blob
            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            const mediaId = `screenshot-${Date.now()}`;
            await this.db.saveMedia(mediaId, blob);

            // Thumbnail (200px wide)
            const thumbCanvas = document.createElement('canvas');
            const ratio = 200 / canvas.width;
            thumbCanvas.width = 200;
            thumbCanvas.height = canvas.height * ratio;
            thumbCanvas.getContext('2d').drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
            const thumbUrl = thumbCanvas.toDataURL('image/png', 0.7);

            // Create comment
            this.store.addComment({
                type: 'screenshot',
                text: '',
                mediaId,
                thumbnailUrl: thumbUrl,
                pageUrl: window.location.href,
            });

            return mediaId;
        } catch (err) {
            hidden.forEach(({ el, display }) => { el.style.display = display; });
            console.error('[DevCommentor] Screenshot failed:', err);
            throw err;
        }
    }
}
