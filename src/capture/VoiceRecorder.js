/**
 * VoiceRecorder — Mic capture + real-time speech-to-text via Web Speech API.
 */

export class VoiceRecorder {
    constructor(store, db) {
        this.store = store;
        this.db = db;
        this._mediaRecorder = null;
        this._chunks = [];
        this._stream = null;
        this._recognition = null;
        this._transcript = '';
        this._interimTranscript = '';
        this.recording = false;
        this.onTranscriptUpdate = null; // callback for live transcript
    }

    async start() {
        try {
            this._stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (err) {
            console.warn('[DevCommentor] Microphone access denied:', err);
            return false;
        }

        // Audio recording
        this._chunks = [];
        this._mediaRecorder = new MediaRecorder(this._stream, {
            mimeType: this._getSupportedMime(),
        });

        this._mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) this._chunks.push(e.data);
        };

        this._mediaRecorder.onstop = () => this._onStop();
        this._mediaRecorder.start(1000);

        // Speech recognition (parallel)
        this._transcript = '';
        this._interimTranscript = '';
        this._startRecognition();

        this.recording = true;
        return true;
    }

    stop() {
        if (this._mediaRecorder && this._mediaRecorder.state !== 'inactive') {
            this._mediaRecorder.stop();
        }
        if (this._stream) {
            this._stream.getTracks().forEach(t => t.stop());
        }
        if (this._recognition) {
            try { this._recognition.stop(); } catch (e) { }
        }
        this.recording = false;
    }

    _startRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.warn('[DevCommentor] SpeechRecognition not supported in this browser');
            return;
        }

        this._recognition = new SpeechRecognition();
        this._recognition.continuous = true;
        this._recognition.interimResults = true;
        this._recognition.lang = 'en-US';

        this._recognition.onresult = (event) => {
            let interim = '';
            let final = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                if (result.isFinal) {
                    final += result[0].transcript + ' ';
                } else {
                    interim += result[0].transcript;
                }
            }
            if (final) this._transcript += final;
            this._interimTranscript = interim;
            if (this.onTranscriptUpdate) {
                this.onTranscriptUpdate(this._transcript + this._interimTranscript);
            }
        };

        this._recognition.onerror = (e) => {
            if (e.error !== 'aborted') {
                console.warn('[DevCommentor] Speech recognition error:', e.error);
            }
        };

        // Restart if it stops prematurely
        this._recognition.onend = () => {
            if (this.recording) {
                try { this._recognition.start(); } catch (e) { }
            }
        };

        try { this._recognition.start(); } catch (e) { }
    }

    async _onStop() {
        const blob = new Blob(this._chunks, { type: this._chunks[0]?.type || 'audio/webm' });
        const mediaId = `voice-${Date.now()}`;

        await this.db.saveMedia(mediaId, blob);

        this.store.addComment({
            type: 'voice',
            text: this._transcript.trim() || '(No transcript available)',
            transcript: this._transcript.trim(),
            mediaId,
            pageUrl: window.location.href,
        });

        this._transcript = '';
        this._interimTranscript = '';
    }

    _getSupportedMime() {
        const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
        for (const t of types) {
            if (MediaRecorder.isTypeSupported(t)) return t;
        }
        return 'audio/webm';
    }
}
