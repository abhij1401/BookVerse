// particles.js - Complex multi-layer particle system

class ParticleSystem {
    constructor() {
        this.starCanvas = document.getElementById('starfieldCanvas');
        this.dustCanvas = document.getElementById('dustCanvas');
        
        if (!this.starCanvas || !this.dustCanvas) return;
        
        this.sCtx = this.starCanvas.getContext('2d', { alpha: false });
        this.dCtx = this.dustCanvas.getContext('2d');
        
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        
        this.stars = [];
        this.dust = [];
        this.shootingStar = null;
        
        this.mouseX = this.width / 2;
        this.mouseY = this.height / 2;
        
        this.isSwirling = false;
        
        this.colors = ['#c9a84c', '#00e5ff', '#7c3aed'];
    }
    
    init() {
        this.onResize();
        window.addEventListener('resize', () => this.onResize());
        window.addEventListener('mousemove', (e) => {
            this.mouseX = e.clientX;
            this.mouseY = e.clientY;
        });
        
        this.createStars();
        this.createDust();
        
        this.render();
    }
    
    onResize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        const dpr = window.devicePixelRatio || 1;
        
        this.starCanvas.width = this.width * dpr;
        this.starCanvas.height = this.height * dpr;
        this.dustCanvas.width = this.width * dpr;
        this.dustCanvas.height = this.height * dpr;
        
        this.sCtx.scale(dpr, dpr);
        this.dCtx.scale(dpr, dpr);
    }
    
    createStars() {
        // 3 Tiers: Tiny (200), Med (80), Large (20)
        for (let i = 0; i < 200; i++) this.stars.push(this.makeStar('tiny'));
        for (let i = 0; i < 80; i++) this.stars.push(this.makeStar('med'));
        for (let i = 0; i < 20; i++) this.stars.push(this.makeStar('large'));
    }
    
    makeStar(tier) {
        let size, driftSpeed, parallax;
        if (tier === 'tiny') { size = 0.3 + Math.random() * 0.5; driftSpeed = 0.05; parallax = 0.02; }
        else if (tier === 'med') { size = 0.8 + Math.random() * 0.7; driftSpeed = 0.1; parallax = 0.035; }
        else { size = 1.5 + Math.random() * 1.5; driftSpeed = 0.2; parallax = 0.05; }
        
        return {
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            size: size,
            tier: tier,
            baseAlpha: 0.2 + Math.random() * 0.8,
            twinkleSpeed: 0.02 + Math.random() * 0.03,
            twinklePhase: Math.random() * Math.PI * 2,
            dx: (Math.random() - 0.5) * driftSpeed,
            dy: (Math.random() - 0.5) * driftSpeed,
            parallaxFactor: parallax
        };
    }
    
    createDust() {
        for (let i = 0; i < 40; i++) {
            this.dust.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: 1 + Math.random() * 2,
                color: this.colors[Math.floor(Math.random() * this.colors.length)],
                speedY: -0.2 - Math.random() * 0.5,
                angle: Math.random() * Math.PI * 2,
                angleSpeed: 0.01 + Math.random() * 0.02,
                amp: 0.5 + Math.random() * 1.5,
                alpha: Math.random()
            });
        }
    }
    
    swirl(active) {
        this.isSwirling = active;
    }
    
    spawnShootingStar() {
        if (Math.random() < 0.005 && !this.shootingStar) {
            this.shootingStar = {
                x: Math.random() * this.width,
                y: 0,
                length: 40 + Math.random() * 60,
                speed: 15 + Math.random() * 10,
                angle: Math.PI / 4 + (Math.random() - 0.5) * 0.5,
                opacity: 1
            };
        }
    }
    
    render() {
        // Clear Starfield (draw dark bg)
        this.sCtx.fillStyle = '#020208';
        this.sCtx.fillRect(0, 0, this.width, this.height);
        
        // Clear Dust (transparent)
        this.dCtx.clearRect(0, 0, this.width, this.height);
        
        const centerX = this.width / 2;
        const centerY = this.height / 2;
        
        // Determine mouse offset for parallax
        const mouseOffX = (this.mouseX - centerX);
        const mouseOffY = (this.mouseY - centerY);
        
        // Render Stars
        for (let s of this.stars) {
            s.twinklePhase += s.twinkleSpeed;
            const alpha = s.baseAlpha * (0.5 + 0.5 * Math.sin(s.twinklePhase));
            
            s.x += s.dx;
            s.y += s.dy;
            
            // Wrap around
            if (s.x < 0) s.x = this.width;
            if (s.x > this.width) s.x = 0;
            if (s.y < 0) s.y = this.height;
            if (s.y > this.height) s.y = 0;
            
            const px = s.x - mouseOffX * s.parallaxFactor;
            const py = s.y - mouseOffY * s.parallaxFactor;
            
            this.sCtx.fillStyle = `rgba(232, 213, 163, ${alpha})`;
            this.sCtx.beginPath();
            this.sCtx.arc(px, py, s.size, 0, Math.PI * 2);
            this.sCtx.fill();
            
            // Subtle flare for large
            if (s.tier === 'large') {
                this.sCtx.strokeStyle = `rgba(201, 168, 76, ${alpha * 0.3})`;
                this.sCtx.lineWidth = 0.5;
                this.sCtx.beginPath();
                this.sCtx.moveTo(px - s.size*3, py);
                this.sCtx.lineTo(px + s.size*3, py);
                this.sCtx.moveTo(px, py - s.size*3);
                this.sCtx.lineTo(px, py + s.size*3);
                this.sCtx.stroke();
            }
        }
        
        // Render Shooting Star
        this.spawnShootingStar();
        if (this.shootingStar) {
            const ss = this.shootingStar;
            ss.x += Math.cos(ss.angle) * ss.speed;
            ss.y += Math.sin(ss.angle) * ss.speed;
            ss.opacity -= 0.015;
            
            if (ss.opacity <= 0) {
                this.shootingStar = null;
            } else {
                const tailX = ss.x - Math.cos(ss.angle) * ss.length;
                const tailY = ss.y - Math.sin(ss.angle) * ss.length;
                
                const grad = this.sCtx.createLinearGradient(ss.x, ss.y, tailX, tailY);
                grad.addColorStop(0, `rgba(255, 255, 255, ${ss.opacity})`);
                grad.addColorStop(0.1, `rgba(201, 168, 76, ${ss.opacity})`);
                grad.addColorStop(1, 'rgba(201, 168, 76, 0)');
                
                this.sCtx.strokeStyle = grad;
                this.sCtx.lineWidth = 2;
                this.sCtx.beginPath();
                this.sCtx.moveTo(ss.x, ss.y);
                this.sCtx.lineTo(tailX, tailY);
                this.sCtx.stroke();
            }
        }
        
        // Render Dust
        for (let d of this.dust) {
            d.angle += d.angleSpeed;
            
            if (this.isSwirling) {
                // Suck into center of screen (upload zone approximation)
                const dx = centerX - d.x;
                const dy = centerY - d.y;
                d.x += dx * 0.05;
                d.y += dy * 0.05;
                d.alpha = Math.min(1, d.alpha + 0.05);
            } else {
                d.x += Math.sin(d.angle) * d.amp;
                d.y += d.speedY;
                
                // Fade at top/bot
                if (d.y < 100) d.alpha -= 0.01;
                else if (d.alpha < 0.6) d.alpha += 0.01;
            }
            
            // Reset
            if (d.y < 0 || (this.isSwirling && Math.abs(centerX - d.x) < 10 && Math.abs(centerY - d.y) < 10)) {
                d.y = this.height + 10;
                d.x = Math.random() * this.width;
                d.alpha = 0;
            }
            
            this.dCtx.fillStyle = d.color;
            this.dCtx.globalAlpha = Math.max(0, d.alpha);
            this.dCtx.beginPath();
            this.dCtx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
            this.dCtx.fill();
        }
        this.dCtx.globalAlpha = 1.0;
        
        requestAnimationFrame(() => this.render());
    }
}

window.ParticleSystem = ParticleSystem;
