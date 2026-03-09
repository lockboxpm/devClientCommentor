/**
 * ScreenRecorder — Screen + audio recording via getDisplayMedia + MediaRecorder.
 */

export class ScreenRecorder {
    constructor(store, db) {
        this.store = store;
        this.db = db;
        this._mediaRecorder = null;
        this._chunks = [];
        this._stream = null;
        this._startTime = 0;
        this.recording = false;
        this.onTick = null; // callback for timer updates
        this._timer = null;
    }

    async start() {
        try {
            this._stream = await navigator.mediaDevices.getDisplayMedia({
                video: { cursor: 'always' },
                audio: true,
            });
        } catch (err) {
            console.warn('[DevCommentor] Screen recording cancelled or denied:', err);
            return false;
        }

        this._chunks = [];
        this._mediaRecorder = new MediaRecorder(this._stream, {
            mimeType: this._getSupportedMime(),
        });

        this._mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) this._chunks.push(e.data);
        };

        this._mediaRecorder.onstop = () => this._onStop();

        // If user stops sharing via browser UI
        this._stream.getVideoTracks()[0].onended = () => this.stop();

        this._mediaRecorder.start(1000); // collect chunks every second
        this.recording = true;
        this._startTime = Date.now();

        // Timer callback
        this._timer = setInterval(() => {
            if (this.onTick) this.onTick(Date.now() - this._startTime);
        }, 1000);

        return true;
    }

    stop() {
        if (this._mediaRecorder && this._mediaRecorder.state !== 'inactive') {
            this._mediaRecorder.stop();
        }
        if (this._stream) {
            this._stream.getTracks().forEach(t => t.stop());
        }
        clearInterval(this._timer);
        this.recording = false;
    }

    async _onStop() {
        const blob = new Blob(this._chunks, { type: this._chunks[0]?.type || 'video/webm' });
        const duration = Date.now() - this._startTime;
        const mediaId = `recording-${Date.now()}`;

        await this.db.saveMedia(mediaId, blob);

        // Create thumbnail from first frame
        let thumbUrl = '';
        try {
            const video = document.createElement('video');
            video.muted = true;
            video.src = URL.createObjectURL(blob);
            await new Promise((res) => { video.onloadeddata = res; video.load(); });
            video.currentTime = 0.1;
            await new Promise((res) => { video.onseeked = res; });
            const c = document.createElement('canvas');
            c.width = 200;
            c.height = (video.videoHeight / video.videoWidth) * 200;
            c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
            thumbUrl = c.toDataURL('image/png', 0.7);
            URL.revokeObjectURL(video.src);
        } catch (e) { /* thumbnail generation is best-effort */ }

        this.store.addComment({
            type: 'recording',
            text: '',
            mediaId,
            thumbnailUrl: thumbUrl,
            duration,
            pageUrl: window.location.href,
        });
    }

    _getSupportedMime() {
        const types = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
        for (const t of types) {
            if (MediaRecorder.isTypeSupported(t)) return t;
        }
        return 'video/webm';
    }
}
