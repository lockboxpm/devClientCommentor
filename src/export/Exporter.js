/**
 * Exporter — Packages comments + media into a downloadable ZIP.
 */
import JSZip from 'jszip';

export class Exporter {
    constructor(store, db) {
        this.store = store;
        this.db = db;
    }

    async downloadReport() {
        const zip = new JSZip();
        const mediaFolder = zip.folder('media');

        // Build report data
        const report = {
            exportedAt: new Date().toISOString(),
            pageUrl: window.location.href,
            userAgent: navigator.userAgent,
            screenSize: `${window.innerWidth}x${window.innerHeight}`,
            comments: [],
            annotations: this.store.state.annotations,
        };

        // Process each comment
        for (const comment of this.store.state.comments) {
            const entry = { ...comment };

            // Attach media file to ZIP
            if (comment.mediaId) {
                try {
                    const blob = await this.db.getMedia(comment.mediaId);
                    if (blob) {
                        const ext = this._getExtension(blob.type);
                        const filename = `${comment.mediaId}.${ext}`;
                        mediaFolder.file(filename, blob);
                        entry.mediaFile = `media/${filename}`;
                    }
                } catch (e) {
                    console.warn('[DevCommentor] Could not retrieve media:', comment.mediaId);
                }
            }

            // Remove blob-related data from JSON (thumbnails are data URLs, keep them)
            delete entry.mediaId;
            report.comments.push(entry);
        }

        // Add report JSON
        zip.file('report.json', JSON.stringify(report, null, 2));

        // Generate and download
        const content = await zip.generateAsync({ type: 'blob' });
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const filename = `devcommentor-report-${timestamp}.zip`;

        const a = document.createElement('a');
        a.href = URL.createObjectURL(content);
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(a.href);

        return filename;
    }

    openEmailWithSummary() {
        const comments = this.store.state.comments;
        const count = comments.length;
        const url = window.location.href;
        const subject = encodeURIComponent(`DevCommentor Feedback — ${count} comment(s)`);
        const body = encodeURIComponent(
            `Feedback report for: ${url}\n\n` +
            `Total comments: ${count}\n\n` +
            comments.map((c, i) =>
                `#${i + 1} [${c.type}] ${new Date(c.timestamp).toLocaleString()}\n${c.text || '(media only)'}`
            ).join('\n\n') +
            '\n\n---\nFull report with screenshots/recordings attached as ZIP.'
        );
        window.open(`mailto:?subject=${subject}&body=${body}`);
    }

    _getExtension(mimeType) {
        if (mimeType.includes('png')) return 'png';
        if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return 'jpg';
        if (mimeType.includes('webm')) return 'webm';
        if (mimeType.includes('mp4')) return 'mp4';
        if (mimeType.includes('ogg')) return 'ogg';
        return 'bin';
    }
}
