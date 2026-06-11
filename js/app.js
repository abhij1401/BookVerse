// app.js - Main Orchestrator

window.addEventListener('DOMContentLoaded', () => {
    // All modules are initialized synchronously via their own files.
    // We just wire them up here after DOM is ready.

    // ─── Init systems ──────────────────────────────────────
    if (window.ParticleSystem) {
        window.particles = new ParticleSystem();
        particles.init();
    }
    if (window.ThreeSceneManager) {
        window.threeScene = new ThreeSceneManager();
        threeScene.initAll();
    }
    if (window.CustomCursor) {
        window.cursor = new CustomCursor();
    }
    if (window.Transitions) {
        window.transitions = new Transitions();
        transitions.initPageLoad();
    }
    if (window.SoundEngine) {
        window.soundEngine = new SoundEngine();
    }
    if (window.BookReader) {
        window.bookReader = new BookReader();
        bookReader.init();
    }

    // ─── Library is already instantiated synchronously (window.library = new Library()) ──
    if (window.library) {
        library.render('all');
    }

    // ─── Page content ──────────────────────────────────────
    if (window.renderFeatured) renderFeatured();
    if (window.renderFeatures) renderFeatures();

    // ─── UI Setup ──────────────────────────────────────────
    setupUploadZone();
    setupNavScrollProgress();
    setupSmoothScroll();
    setupSoundToggle();
    setupScrollReveal();

    window.addEventListener('resize', debounce(handleResize, 300));
});

// ─── Utilities ──────────────────────────────────────────────────
function debounce(func, wait) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => func(...args), wait); };
}

function handleResize() {
    if (window.threeScene) threeScene.onWindowResize();
    if (window.particles) particles.onResize();
}

// ─── Scroll Reveal via IntersectionObserver ────────────────────
function setupScrollReveal() {
    const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                // Trigger count-up for any .count-up inside
                entry.target.querySelectorAll('.count-up:not(.counted)').forEach(el => {
                    el.classList.add('counted');
                    const target = parseInt(el.getAttribute('data-target'));
                    countUp(el, target, 2000);
                });
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });

    document.querySelectorAll('.section-reveal').forEach(el => io.observe(el));
}

function countUp(el, target, duration) {
    let start = 0;
    const inc = target / (duration / 16);
    const run = () => {
        start += inc;
        if (start >= target) { el.textContent = target.toLocaleString(); return; }
        el.textContent = Math.floor(start).toLocaleString();
        requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
}

// ─── Global API ─────────────────────────────────────────────────
window.openBook = function(id) {
    if (window.bookReader) bookReader.open(id);
};

window.deleteBook = function(id) {
    if (!confirm('Delete this book from your library?')) return;
    if (window.library) library.remove(id);
};

window.scrollToSection = function(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
};

// ─── Toast ──────────────────────────────────────────────────────
window.showToast = function(msg, type = 'success', duration = 3500) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = {
        success: `<svg class="t-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>`,
        error:   `<svg class="t-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6m0-6l6 6"/></svg>`,
        info:    `<svg class="t-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4m0-4h.01"/></svg>`,
        warning: `<svg class="t-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `${icons[type] || ''}<span>${msg}</span>`;
    container.appendChild(toast);

    const dismiss = () => {
        if (!toast.parentNode) return;
        toast.classList.add('hiding');
        setTimeout(() => toast.remove(), 400);
    };

    toast.addEventListener('click', dismiss);
    setTimeout(dismiss, duration);
};

// ─── File Upload ────────────────────────────────────────────────
function setupUploadZone() {
    const uploadZone = document.getElementById('uploadZone');
    const fileInput  = document.getElementById('fileInput');
    if (!uploadZone || !fileInput) return;

    fileInput.addEventListener('change', (e) => {
        if (e.target.files[0]) handleFileUpload(e.target.files[0]);
    });

    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('drag-over');
    });
    uploadZone.addEventListener('dragleave', () => {
        uploadZone.classList.remove('drag-over');
    });
    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('drag-over');
        if (e.dataTransfer.files[0]) handleFileUpload(e.dataTransfer.files[0]);
    });
}

async function handleFileUpload(file) {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
        window.showToast('Please upload a valid PDF file.', 'error');
        return;
    }

    const progCont = document.querySelector('.upload-progress-container');
    const progFill  = document.getElementById('uploadProgress');
    if (progCont) progCont.style.display = 'block';

    // Show uploading state in zone
    const uploadZone = document.getElementById('uploadZone');
    if (uploadZone) uploadZone.classList.add('uploading');

    try {
        if (progFill) progFill.style.width = '10%';

        await window.library.add(file, (progress) => {
            if (progFill) progFill.style.width = `${Math.max(10, progress)}%`;
        });

        window.showToast(`"${file.name.replace(/\.pdf$/i, '')}" added to your library!`, 'success');
        if (window.soundEngine) soundEngine.playUploadSuccess();

    } catch (err) {
        console.error('Upload error:', err);
        window.showToast(err.message || 'Failed to process PDF.', 'error');
        if (window.soundEngine) soundEngine.playError();
    } finally {
        setTimeout(() => {
            if (progCont) progCont.style.display = 'none';
            if (progFill)  progFill.style.width = '0%';
            if (uploadZone) uploadZone.classList.remove('uploading');
        }, 800);
        const fi = document.getElementById('fileInput');
        if (fi) fi.value = '';
    }
}

// ─── Nav Scroll Progress ────────────────────────────────────────
function setupNavScrollProgress() {
    const prog   = document.getElementById('scrollProgress');
    const nav    = document.getElementById('mainNav');
    const scroller = document.body; // body scrolls on this site

    window.addEventListener('scroll', () => {
        const st = window.scrollY;
        const sh = document.body.scrollHeight - window.innerHeight;
        if (prog && sh > 0) prog.style.width = `${(st / sh) * 100}%`;

        if (nav) {
            if (st > 50) {
                nav.style.background = 'rgba(2,2,8,0.96)';
                nav.style.boxShadow = '0 4px 30px rgba(0,0,0,0.6)';
            } else {
                nav.style.background = 'linear-gradient(to bottom, rgba(2,2,8,0.9), transparent)';
                nav.style.boxShadow = 'none';
            }
        }
    });
}

// ─── Smooth Scroll ──────────────────────────────────────────────
function setupSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(a => {
        a.addEventListener('click', function(e) {
            e.preventDefault();
            const id = this.getAttribute('href').slice(1);
            const dest = document.getElementById(id);
            if (dest) {
                const top = dest.getBoundingClientRect().top + window.scrollY - 80;
                window.scrollTo({ top, behavior: 'smooth' });
            }
        });
    });
}

// ─── Sound Toggle ───────────────────────────────────────────────
function setupSoundToggle() {
    const btn = document.getElementById('soundToggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
        if (window.soundEngine) {
            const on = soundEngine.toggle();
            btn.classList.toggle('sound-active', on);
            btn.title = on ? 'Mute Sound' : 'Enable Sound';
        }
    });
}
