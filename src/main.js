/**
 * DevCommentor — Entry Point
 *
 * Drop this one script into any page:
 *   <script src="dev-commentor.js"></script>
 *
 * Comment it out to disable:
 *   <!-- <script src="dev-commentor.js"></script> -->
 *
 * That's it. Zero config.
 */
import { App } from './App.js';
import styles from './ui/styles.css?inline';

let app = null;

function init() {
    // Prevent double-init
    if (document.getElementById('dev-commentor-host')) return;

    // Create shadow DOM host
    const host = document.createElement('div');
    host.id = 'dev-commentor-host';
    host.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483645;pointer-events:none;';
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: 'open' });

    // Inject styles into shadow root
    const styleEl = document.createElement('style');
    styleEl.textContent = styles;
    shadow.appendChild(styleEl);

    // Make shadow children clickable
    const wrapper = document.createElement('div');
    wrapper.style.pointerEvents = 'auto';
    shadow.appendChild(wrapper);

    // Start app
    app = new App(shadow);
    app.init().catch(err => {
        console.error('[DevCommentor] Failed to initialize:', err);
    });

    // Expose global API for programmatic control
    window.DevCommentor = {
        destroy: () => {
            if (app) {
                app.destroy();
                app = null;
            }
        },
        app,
    };
}

// Auto-init when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
