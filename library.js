// library.js - Handles storage and rendering logic for books

class Library {
    constructor() {
        this.STORAGE_KEY = 'bookverse_v2_library';
        this.books = [];
        this.colors = ['#7c3aed', '#00e5ff', '#c9a84c', '#f43f5e', '#4f46e5', '#0891b2'];
        this.load();
        this._bindFilters();
    }

    _bindFilters() {
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.render(e.target.dataset.filter);
            });
        });
    }

    load() {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY);
            if (data) {
                this.books = JSON.parse(data);
                const size = new Blob([data]).size / 1024 / 1024;
                if (size > 4) {
                    console.warn(`Library size: ${size.toFixed(2)} MB — approaching limit`);
                }
            }
        } catch (e) {
            console.error('Library load error:', e);
            this.books = [];
        }
    }

    save() {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.books));
        } catch (e) {
            console.error('Save failed — storage full');
            if (window.showToast) window.showToast('Storage full. Delete old books to free space.', 'error');
        }
    }

    // ─── Add Book ──────────────────────────────────────────────
    async add(file, progressCallback) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onprogress = (e) => {
                if (e.lengthComputable && progressCallback) {
                    progressCallback((e.loaded / e.total) * 40);
                }
            };

            reader.onload = async (e) => {
                try {
                    const arrayBuffer = e.target.result;
                    const uint8 = new Uint8Array(arrayBuffer);

                    // Safe chunked base64 encoding
                    let binary = '';
                    const CHUNK = 8192;
                    for (let i = 0; i < uint8.length; i += CHUNK) {
                        binary += String.fromCharCode.apply(null, uint8.subarray(i, i + CHUNK));
                    }
                    const base64Data = btoa(binary);

                    if (progressCallback) progressCallback(60);

                    // Use PDF.js to count pages
                    const loadingTask = pdfjsLib.getDocument({ data: uint8 });
                    const pdfDoc = await loadingTask.promise;
                    const numPages = pdfDoc.numPages;

                    if (progressCallback) progressCallback(90);

                    const newBook = {
                        id: 'bv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                        name: file.name.replace(/\.pdf$/i, ''),
                        displayName: file.name.replace(/\.pdf$/i, ''),
                        pages: numPages,
                        data: base64Data,
                        addedAt: Date.now(),
                        lastPage: 1,
                        lastReadAt: Date.now(),
                        readingProgress: 0,
                        isUserBook: true,
                        coverColor: this.colors[Math.floor(Math.random() * this.colors.length)],
                        totalReadTime: 0,
                        sessionStart: null
                    };

                    this.books.push(newBook);
                    this.save();
                    this.render('all');

                    if (progressCallback) progressCallback(100);

                    // Scroll library into view so user sees the card
                    setTimeout(() => {
                        const lib = document.getElementById('library');
                        if (lib) lib.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 300);

                    resolve(newBook);
                } catch (err) {
                    console.error('PDF processing error:', err);
                    reject(new Error('File is not a valid PDF or is corrupted. ' + err.message));
                }
            };

            reader.onerror = () => reject(new Error('Error reading file.'));
            reader.readAsArrayBuffer(file);
        });
    }

    remove(id) {
        this.books = this.books.filter(b => b.id !== id);
        this.save();
        this.render('all');
    }

    get(id) {
        return this.books.find(b => b.id === id);
    }

    getDisplayList(filter = 'all') {
        let list = [...this.books];
        if (filter === 'recent') {
            list.sort((a, b) => b.addedAt - a.addedAt);
        } else if (filter === 'progress') {
            list = list.filter(b => b.readingProgress > 0 && b.readingProgress < 1);
            list.sort((a, b) => b.lastReadAt - a.lastReadAt);
        } else {
            list.sort((a, b) => b.lastReadAt - a.lastReadAt);
        }
        return list;
    }

    updateProgress(id, page) {
        const book = this.get(id);
        if (book) {
            book.lastPage = page;
            book.readingProgress = (page - 1) / Math.max(1, book.pages - 1);
            book.lastReadAt = Date.now();
            this.save();
            this._updateCountEl();
        }
    }

    startSession(id) {
        const book = this.get(id);
        if (book) book.sessionStart = Date.now();
    }

    endSession(id) {
        const book = this.get(id);
        if (book && book.sessionStart) {
            book.totalReadTime = (book.totalReadTime || 0) + (Date.now() - book.sessionStart);
            book.sessionStart = null;
            this.save();
        }
    }

    _updateCountEl() {
        const el = document.getElementById('libraryCount');
        if (el) el.textContent = this.books.length;
    }

    // ─── Render ────────────────────────────────────────────────
    render(filter = 'all') {
        const grid = document.getElementById('libraryGrid');
        const emptyState = document.getElementById('libraryEmptyState');
        if (!grid) return;

        const list = this.getDisplayList(filter);
        this._updateCountEl();

        // Remove old cards (keep emptyState)
        Array.from(grid.children).forEach(child => {
            if (child.id !== 'libraryEmptyState') child.remove();
        });

        if (list.length === 0) {
            if (emptyState) emptyState.style.display = 'flex';
        } else {
            if (emptyState) emptyState.style.display = 'none';
            list.forEach((book, index) => {
                const card = this.createCard(book);
                card.style.opacity = '0';
                card.style.transform = 'translateY(30px)';
                grid.appendChild(card);
                // Stagger animate in — no IntersectionObserver needed
                requestAnimationFrame(() => {
                    setTimeout(() => {
                        card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
                        card.style.opacity = '1';
                        card.style.transform = 'translateY(0)';
                    }, index * 80);
                });
            });
        }
    }

    // ─── Card ──────────────────────────────────────────────────
    createCard(book) {
        const div = document.createElement('div');
        div.className = 'book-card interactive';
        div.dataset.bookId = book.id;

        // 3D tilt on hover
        div.addEventListener('mousemove', (e) => {
            const rect = div.getBoundingClientRect();
            const rotX = (((e.clientY - rect.top) / rect.height) - 0.5) * -15;
            const rotY = (((e.clientX - rect.left) / rect.width) - 0.5) * 15;
            const content = div.querySelector('.card-content');
            if (content) content.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
        });
        div.addEventListener('mouseleave', () => {
            const content = div.querySelector('.card-content');
            if (content) content.style.transform = 'rotateX(0deg) rotateY(0deg)';
        });
        div.addEventListener('click', (e) => {
            if (e.target.closest('.card-btn')) return;
            // Scale animation before open
            div.style.transform = 'scale(0.96)';
            setTimeout(() => { div.style.transform = ''; }, 200);
            if (window.openBook) window.openBook(book.id);
        });

        const pct = Math.round((book.readingProgress || 0) * 100);
        const lastDate = new Date(book.lastReadAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const icon = this._bookIcon(book.displayName);

        div.innerHTML = `
            <div class="card-content">
                <div class="card-cover">
                    <div class="cover-gradient" style="background: linear-gradient(135deg, ${book.coverColor}cc, #020208);"></div>
                    <div class="book-title-bg">${book.displayName}</div>
                    <div class="book-icon">${icon}</div>
                    ${pct > 0 ? `<div class="read-badge">Reading</div>` : ''}
                </div>
                <div class="card-info">
                    <h3 class="card-title" title="${book.displayName}">${book.displayName}</h3>
                    <div class="card-meta">
                        <span>${book.pages} pg</span>
                        <span>${lastDate}</span>
                    </div>
                    <div class="card-progress-bar">
                        <div class="card-progress-fill" style="width: ${pct}%"></div>
                    </div>
                    <div class="card-pct-label">${pct}% Read</div>
                    <div class="card-actions">
                        <span class="card-badge ${pct > 0 ? 'resuming' : ''}">${pct > 0 ? '↩ Continue' : '▶ Start'}</span>
                        <button class="card-btn interactive" title="Delete" onclick="event.stopPropagation(); window.deleteBook('${book.id}')">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                        </button>
                    </div>
                </div>
            </div>
        `;
        return div;
    }

    _bookIcon(name) {
        const n = name.toLowerCase();
        if (n.includes('science') || n.includes('physics')) return '🔬';
        if (n.includes('history')) return '🏛️';
        if (n.includes('math')) return '📐';
        if (n.includes('story') || n.includes('tale') || n.includes('novel')) return '📖';
        if (n.includes('art') || n.includes('design')) return '🎨';
        if (n.includes('code') || n.includes('program') || n.includes('tech')) return '💻';
        if (n.includes('cook') || n.includes('recipe')) return '🍳';
        if (n.includes('travel')) return '✈️';
        return ['✦', '✧', '⭑', '◈', '❋'][Math.floor(Math.random() * 5)];
    }
}

// ─── Initialize immediately (not deferred) ─────────────────────────────────
// window.library is set synchronously so any DOMContentLoaded handler can use it
window.library = new Library();
