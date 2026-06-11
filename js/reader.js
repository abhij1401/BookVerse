// reader.js - PDF.js renderer and UI controller

class BookReader {
    constructor() {
        this.modal = document.getElementById('readerModal');
        this.ctxLeft = document.getElementById('canvasLeft')?.getContext('2d');
        this.ctxRight = document.getElementById('canvasRight')?.getContext('2d');
        this.numLeft = document.getElementById('pageNumLeft');
        this.numRight = document.getElementById('pageNumRight');
        this.progBar = document.getElementById('readerProgressBar');
        this.pageCountDisp = document.getElementById('readerPageCount');
        
        this.pdfDoc = null;
        this.bookId = null;
        this.currentPage = 1;
        this.totalPages = 0;
        this.isMobile = window.innerWidth <= 768;
        
        this.flipEngine = null;
        this.isRendering = false;
        
        this.thumbnailObserver = null;
    }

    init() {
        if (!this.modal) return;
        
        // Init 3D Flip Engine
        if (window.PageFlipEngine) {
            const container = document.getElementById('flip3DContainer');
            if (container) this.flipEngine = new window.PageFlipEngine(container);
        }

        // Bind Controls
        document.getElementById('btnCloseReader')?.addEventListener('click', () => this.close());
        document.getElementById('btnNextPage')?.addEventListener('click', () => this.nextPage());
        document.getElementById('btnPrevPage')?.addEventListener('click', () => this.prevPage());
        document.getElementById('btnFullscreen')?.addEventListener('click', () => this.toggleFullscreen());
        
        const btnThumbs = document.getElementById('btnToggleThumbs');
        btnThumbs?.addEventListener('click', () => {
            const strip = document.getElementById('thumbnailStrip');
            if (strip.classList.contains('hidden')) {
                strip.classList.remove('hidden');
                btnThumbs.style.color = 'var(--gold)';
                // Scroll current into view
                const act = strip.querySelector('.active');
                if (act) act.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            } else {
                strip.classList.add('hidden');
                btnThumbs.style.color = '';
            }
        });

        // Keyboard
        document.addEventListener('keydown', (e) => {
            if (!this.modal.classList.contains('open')) return;
            if (e.key === 'ArrowRight' || e.key === ' ') this.nextPage();
            if (e.key === 'ArrowLeft' || e.key === 'Backspace') this.prevPage();
            if (e.key === 'Escape') this.close();
        });

        // Resize
        window.addEventListener('resize', () => {
            const newMobile = window.innerWidth <= 768;
            if (newMobile !== this.isMobile) {
                this.isMobile = newMobile;
                this.renderSpread();
            } else {
                // Debounced render on pure resize
                clearTimeout(this.resizeTimer);
                this.resizeTimer = setTimeout(() => this.renderSpread(), 300);
            }
        });
        
        // Touch Swipe
        let touchStartX = 0;
        this.modal.addEventListener('touchstart', e => touchStartX = e.changedTouches[0].screenX, {passive: true});
        this.modal.addEventListener('touchend', e => {
            const dropX = e.changedTouches[0].screenX;
            if (touchStartX - dropX > 50) this.nextPage();
            if (dropX - touchStartX > 50) this.prevPage();
        }, {passive: true});
    }

    async open(id) {
        const book = window.library.get(id);
        if (!book) return window.showToast("Book not found", "error");

        this.bookId = id;
        this.currentPage = book.lastPage || 1;
        
        document.getElementById('readerBookTitle').textContent = book.displayName;
        this.modal.classList.remove('hidden');
        
        // Wait sequence for wipe
        setTimeout(() => this.modal.classList.add('open'), 50);
        
        try {
            const rawData = atob(book.data);
            const pdfData = new Uint8Array(rawData.length);
            for (let i = 0; i < rawData.length; i++) pdfData[i] = rawData.charCodeAt(i);
            
            const loadingTask = pdfjsLib.getDocument({data: pdfData});
            this.pdfDoc = await loadingTask.promise;
            this.totalPages = this.pdfDoc.numPages;
            
            window.library.startSession(id);
            if (window.soundEngine) window.soundEngine.playBookOpen();
            
            await this.renderSpread();
            this.buildThumbnails();
            
            // Show hint once
            if (!localStorage.getItem('bv_hint_shown')) {
                setTimeout(() => window.showToast('Use ← → or Space to flip pages', 'info', 5000), 1000);
                localStorage.setItem('bv_hint_shown', 'true');
            }
            
        } catch (err) {
            console.error(err);
            window.showToast("Failed to render PDF", "error");
            this.close();
        }
    }

    close() {
        this.modal.classList.remove('open');
        if (window.soundEngine) window.soundEngine.playBookClose();
        if (this.bookId) window.library.endSession(this.bookId);
        
        setTimeout(() => {
            this.modal.classList.add('hidden');
            // Cleanup
            if (this.ctxLeft) this.ctxLeft.clearRect(0, 0, this.ctxLeft.canvas.width, this.ctxLeft.canvas.height);
            if (this.ctxRight) this.ctxRight.clearRect(0, 0, this.ctxRight.canvas.width, this.ctxRight.canvas.height);
            this.pdfDoc = null;
            this.bookId = null;
            document.getElementById('thumbnailScroll').innerHTML = '';
        }, 600);
    }

    async renderSpread() {
        if (!this.pdfDoc || this.isRendering) return;
        this.isRendering = true;
        
        // Mobile uses 1 page per view, Desktop uses 2
        let leftPageNum, rightPageNum;
        if (this.isMobile) {
            leftPageNum = this.currentPage; // Only rendering right div on mobile fallback, we'll map to right canvas
            // actually on mobile, .page-left is hidden in CSS. We'll render left on the right container? 
            // Better: Render current on right canvas since it's the solid one.
            rightPageNum = this.currentPage;
            leftPageNum = null;
        } else {
            // Desktop: left is even (except page 1, which sits on right, left is blank)
            if (this.currentPage === 1) {
                leftPageNum = null;
                rightPageNum = 1;
            } else {
                leftPageNum = this.currentPage % 2 === 0 ? this.currentPage : this.currentPage - 1;
                rightPageNum = leftPageNum + 1 <= this.totalPages ? leftPageNum + 1 : null;
            }
        }
        
        // UI Updates
        this.currentPage = this.isMobile ? rightPageNum : (leftPageNum || 1);
        if (this.bookId) window.library.updateProgress(this.bookId, this.currentPage);
        
        if (this.numLeft) this.numLeft.textContent = leftPageNum || '';
        if (this.numRight) this.numRight.textContent = rightPageNum || '';
        
        const prog = (this.currentPage / this.totalPages) * 100;
        if (this.progBar) this.progBar.style.width = `${prog}%`;
        if (this.pageCountDisp) this.pageCountDisp.textContent = `Page ${this.currentPage} of ${this.totalPages}`;
        
        document.getElementById('readerPositionInfo').textContent = `${Math.round(prog)}% Completed`;

        // Render Canvas
        try {
            if (leftPageNum) await this.renderPage(leftPageNum, this.ctxLeft);
            else if (this.ctxLeft) this.ctxLeft.clearRect(0, 0, this.ctxLeft.canvas.width, this.ctxLeft.canvas.height);

            if (rightPageNum) await this.renderPage(rightPageNum, this.ctxRight);
            else if (this.ctxRight) this.ctxRight.clearRect(0, 0, this.ctxRight.canvas.width, this.ctxRight.canvas.height);
        } catch (e) {
            console.error(e);
        }
        
        this.updateThumbHighlight();
        this.isRendering = false;
    }

    async renderPage(pageNum, ctx) {
        if (!ctx) return;
        const page = await this.pdfDoc.getPage(pageNum);
        const container = ctx.canvas.parentElement;
        
        const dpr = window.devicePixelRatio || 1;
        // Increase base scale for sharpness
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(
            (container.clientWidth * dpr) / baseViewport.width,
            (container.clientHeight * dpr) / baseViewport.height
        );
        
        const viewport = page.getViewport({ scale });
        
        ctx.canvas.width = viewport.width;
        ctx.canvas.height = viewport.height;
        ctx.canvas.style.width = '100%';
        ctx.canvas.style.height = '100%';
        
        const renderContext = {
            canvasContext: ctx,
            viewport: viewport
        };
        await page.render(renderContext).promise;
    }

    async nextPage() {
        if (this.isRendering) return;
        const jump = this.isMobile ? 1 : 2;
        if (this.currentPage + jump > this.totalPages && (this.currentPage === this.totalPages || this.currentPage + 1 > this.totalPages)) return;
        
        if (window.soundEngine) window.soundEngine.playPageFlip('forward');
        
        // 3D Flip logic
        if (this.flipEngine && !this.isMobile && this.ctxRight) {
            // Visual page curl anticipation
            const rc = document.getElementById('pageRightContainer');
            rc.classList.add('curl-anim');
            setTimeout(() => rc.classList.remove('curl-anim'), 300);
            
            // Start flip (creates illusion by flipping right canvas over to left)
            await this.flipEngine.flip(this.ctxRight.canvas, true, 650);
        }

        this.currentPage += jump;
        await this.renderSpread();
    }

    async prevPage() {
        if (this.isRendering) return;
        const jump = this.isMobile ? 1 : 2;
        if (this.currentPage - jump < 1 && this.currentPage === 1) return;
        
        if (window.soundEngine) window.soundEngine.playPageFlip('backward');

        if (this.flipEngine && !this.isMobile && this.ctxLeft) {
            const lc = document.getElementById('pageLeftContainer');
            lc.classList.add('curl-anim');
            setTimeout(() => lc.classList.remove('curl-anim'), 300);
            
            await this.flipEngine.flip(this.ctxLeft.canvas, false, 650);
        }

        this.currentPage -= jump;
        if (this.currentPage < 1) this.currentPage = 1;
        await this.renderSpread();
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
            });
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            }
        }
    }

    buildThumbnails() {
        const container = document.getElementById('thumbnailScroll');
        container.innerHTML = '';
        
        // Setup observer for lazy render
        if (this.thumbnailObserver) this.thumbnailObserver.disconnect();
        this.thumbnailObserver = new IntersectionObserver((entries) => {
            entries.forEach(async (entry) => {
                if (entry.isIntersecting) {
                    const canvas = entry.target;
                    const pageNum = parseInt(canvas.dataset.page);
                    if (!canvas.dataset.rendered) {
                        canvas.dataset.rendered = "true";
                        const page = await this.pdfDoc.getPage(pageNum);
                        const viewport = page.getViewport({ scale: 0.2 });
                        canvas.width = viewport.width;
                        canvas.height = viewport.height;
                        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
                    }
                }
            });
        }, { root: container, rootMargin: '200px' });

        for (let i = 1; i <= this.totalPages; i++) {
            const canvas = document.createElement('canvas');
            canvas.className = 'thumb-item interactive';
            canvas.dataset.page = i;
            canvas.addEventListener('click', async () => {
                this.currentPage = i;
                if (window.soundEngine) window.soundEngine.playPageFlip();
                await this.renderSpread();
            });
            container.appendChild(canvas);
            this.thumbnailObserver.observe(canvas);
        }
    }

    updateThumbHighlight() {
        const thumbs = document.querySelectorAll('.thumb-item');
        thumbs.forEach(t => t.classList.remove('active'));
        
        const el = document.querySelector(`.thumb-item[data-page="${this.currentPage}"]`);
        if (el) {
            el.classList.add('active');
            if (!document.getElementById('thumbnailStrip').classList.contains('hidden')) {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            }
        }
    }
}

window.BookReader = BookReader;
