// cursor.js - Custom pure JS/CSS cursor system

class CustomCursor {
    constructor() {
        this.outer = document.getElementById('cursorOuter');
        this.inner = document.getElementById('cursorInner');
        this.trailContainer = document.getElementById('cursorTrail');
        
        if (!this.outer || !this.inner || !this.trailContainer) return;
        
        this.mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        this.outerPos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        
        this.trails = [];
        this.numTrails = 8;
        this.trailHistory = [];
        this.lerpAmt = 0.12;
        
        this.isHovering = false;
        
        this.init();
    }
    
    init() {
        // Create trail elements
        for (let i = 0; i < this.numTrails; i++) {
            const dot = document.createElement('div');
            dot.className = 'trail-dot';
            this.trailContainer.appendChild(dot);
            this.trails.push(dot);
            this.trailHistory.push({ x: this.mouse.x, y: this.mouse.y });
        }
        
        // Track mouse
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            
            // Instant inner follow
            this.inner.style.transform = `translate(${this.mouse.x}px, ${this.mouse.y}px) translate(-50%, -50%)`;
        });
        
        window.addEventListener('mousedown', () => {
            this.outer.classList.add('click');
        });
        
        window.addEventListener('mouseup', () => {
            this.outer.classList.remove('click');
        });
        
        // Setup Hover Elements
        this.setupHoverElements();
        
        // MutationObserver to attach to dynamically added interactive elements
        this.observer = new MutationObserver((mutations) => {
            let shouldRebind = false;
            mutations.forEach((m) => {
                if (m.addedNodes.length) shouldRebind = true;
            });
            if (shouldRebind) this.setupHoverElements();
        });
        
        this.observer.observe(document.body, { childList: true, subtree: true });
        
        // Start Loop
        this.render();
    }
    
    setupHoverElements() {
        const interactives = document.querySelectorAll('a, button, input, select, .interactive, [role="button"]');
        interactives.forEach(el => {
            if (el.dataset.cursorBound) return;
            el.dataset.cursorBound = "true";
            
            el.addEventListener('mouseenter', () => {
                this.isHovering = true;
                this.outer.classList.add('hover');
                this.inner.classList.add('hover');
            });
            
            el.addEventListener('mouseleave', () => {
                this.isHovering = false;
                this.outer.classList.remove('hover');
                this.inner.classList.remove('hover');
            });
        });
    }
    
    render() {
        // Lerp outer cursor
        this.outerPos.x += (this.mouse.x - this.outerPos.x) * this.lerpAmt;
        this.outerPos.y += (this.mouse.y - this.outerPos.y) * this.lerpAmt;
        this.outer.style.transform = `translate(${this.outerPos.x}px, ${this.outerPos.y}px) translate(-50%, -50%)`;
        
        // Update Trail history
        this.trailHistory.push({ x: this.outerPos.x, y: this.outerPos.y });
        if (this.trailHistory.length > this.numTrails) {
            this.trailHistory.shift();
        }
        
        // Apply Trail
        for (let i = 0; i < this.trails.length; i++) {
            const p = this.trailHistory[i] || this.trailHistory[0];
            const el = this.trails[i];
            el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
            // Opacity decreses for older history (smaller i)
            // But if hovering or uploading, hide trail
            
            const isUpl = this.outer.classList.contains('drag-upload');
            
            if (this.isHovering || isUpl) {
                el.style.opacity = '0';
            } else {
                // Fading tail
                const alpha = (i / this.numTrails) * 0.4;
                el.style.opacity = alpha.toString();
            }
        }
        
        requestAnimationFrame(() => this.render());
    }
}

// Expose class for app.js to instantiate
window.CustomCursor = CustomCursor;
