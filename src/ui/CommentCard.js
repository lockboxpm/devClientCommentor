/**
 * CommentCard — Renders a single comment in the sidebar feed.
 */

export class CommentCard {
    constructor(comment, db, onDelete) {
        this.comment = comment;
        this.db = db;
        this.onDelete = onDelete;
    }

    render() {
        const c = this.comment;
        const el = document.createElement('div');
        el.className = 'dc-comment';
        el.dataset.commentId = c.id;

        const timeStr = this._timeAgo(c.timestamp);

        let mediaHTML = '';
        if (c.thumbnailUrl) {
            if (c.type === 'recording') {
                mediaHTML = `<div class="dc-comment-thumb"><img src="${c.thumbnailUrl}" alt="Recording thumbnail" /><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;"><span style="font-size:24px;">▶</span></div></div>`;
            } else {
                mediaHTML = `<div class="dc-comment-thumb"><img src="${c.thumbnailUrl}" alt="Screenshot" /></div>`;
            }
        }

        let audioHTML = '';
        if (c.type === 'voice' && c.mediaId) {
            audioHTML = `
        <div class="dc-comment-audio">
          <button class="dc-play-btn" data-media-id="${c.mediaId}" data-media-type="audio">
            <svg viewBox="0 0 24 24"><polygon points="5,3 19,12 5,21" /></svg>
          </button>
          <div class="dc-waveform">
            <div class="dc-waveform-bar"></div>
            <div class="dc-waveform-bar"></div>
            <div class="dc-waveform-bar"></div>
            <div class="dc-waveform-bar"></div>
            <div class="dc-waveform-bar"></div>
          </div>
        </div>
      `;
        }

        let transcriptHTML = '';
        if (c.transcript) {
            transcriptHTML = `<div class="dc-comment-transcript">"${c.transcript}"</div>`;
        }

        let durationHTML = '';
        if (c.duration) {
            durationHTML = `<span style="font-size:11px;color:var(--dc-text-muted);margin-left:8px;">${this._formatDuration(c.duration)}</span>`;
        }

        let bodyHTML = '';
        if (c.text && c.type !== 'voice') {
            bodyHTML = `<div class="dc-comment-body">${this._escapeHtml(c.text)}</div>`;
        }

        const typeIcon = {
            pin: '📌',
            screenshot: '📸',
            recording: '🎥',
            voice: '🎤',
        }[c.type] || '💬';

        el.innerHTML = `
      <div class="dc-comment-header">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="dc-comment-num">${c.id}</span>
          <span style="font-size:14px;">${typeIcon}</span>
          ${durationHTML}
        </div>
        <div style="display:flex;align-items:center;gap:4px;">
          <span class="dc-comment-time">${timeStr}</span>
          <button class="dc-comment-delete" title="Delete">×</button>
        </div>
      </div>
      ${mediaHTML}
      ${audioHTML}
      ${bodyHTML}
      ${transcriptHTML}
    `;

        // Delete handler
        el.querySelector('.dc-comment-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            if (this.onDelete) this.onDelete(c.id);
        });

        // Play media handler
        const playBtn = el.querySelector('.dc-play-btn');
        if (playBtn) {
            playBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this._playMedia(playBtn.dataset.mediaId, playBtn.dataset.mediaType);
            });
        }

        // Play recording on thumbnail click
        const thumb = el.querySelector('.dc-comment-thumb');
        if (thumb && c.type === 'recording') {
            thumb.style.cursor = 'pointer';
            thumb.addEventListener('click', (e) => {
                e.stopPropagation();
                this._playMedia(c.mediaId, 'video');
            });
        }

        return el;
    }

    async _playMedia(mediaId, type) {
        try {
            const blob = await this.db.getMedia(mediaId);
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            if (type === 'audio') {
                const audio = new Audio(url);
                audio.play();
                audio.onended = () => URL.revokeObjectURL(url);
            } else {
                // Open video in a simple overlay
                const overlay = document.createElement('div');
                overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.85);display:flex;align-items:center;justify-content:center;cursor:pointer;';
                const video = document.createElement('video');
                video.src = url;
                video.controls = true;
                video.autoplay = true;
                video.style.cssText = 'max-width:90vw;max-height:90vh;border-radius:12px;';
                overlay.appendChild(video);
                overlay.addEventListener('click', (e) => {
                    if (e.target === overlay) { overlay.remove(); URL.revokeObjectURL(url); }
                });
                document.body.appendChild(overlay);
            }
        } catch (e) {
            console.warn('[DevCommentor] Could not play media:', e);
        }
    }

    _timeAgo(ts) {
        const diff = Date.now() - ts;
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return 'just now';
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        return new Date(ts).toLocaleDateString();
    }

    _formatDuration(ms) {
        const secs = Math.floor(ms / 1000);
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    }

    _escapeHtml(text) {
        const d = document.createElement('div');
        d.textContent = text;
        return d.innerHTML;
    }
}
