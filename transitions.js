// transitions.js - Page load, scroll reveals, and wipes

class Transitions {
    constructor() {
        this.observer = null;
    }
    
    initPageLoad() {
        // Staggered Hero Entrance
        setTimeout(() => {
            const nav = document.getElementById('mainNav');
            if (nav) nav.style.transform = 'translateY(0)'; // Assuming it might be hidden, actually css sets it fine
            
            const badge = document.querySelector('.hero-badge');
            if (badge) {
                badge.style.opacity = '0';
                badge.style.transform = 'translateY(20px)';
                setTimeout(() => {
                    badge.style.transition = 'all 0.8s ease';
                    badge.style.opacity = '1';
                    badge.style.transform = 'translateY(0)';
                }, 400);
            }

            // Word split logic
            const words = document.querySelectorAll('.word-split');
            words.forEach((w, i) => {
                const text = w.textContent;
                w.textContent = '';
                [...text].forEach((char, j) => {
                    const span = document.createElement('span');
                    span.textContent = char === ' ' ? '\u00A0' : char;
                    span.className = 'char';
                    w.appendChild(span);
                    
                    setTimeout(() => {
                        span.classList.add('visible');
                    }, 600 + (i * 200) + (j * 40));
                });
            });
            
            const sub = document.querySelector('.hero-subtitle');
            if (sub) {
                sub.style.opacity = '0';
                sub.style.transform = 'translateY(20px)';
                setTimeout(() => {
                    sub.style.transition = 'all 0.8s ease';
                    sub.style.opacity = '1';
                    sub.style.transform = 'translateY(0)';
                }, 900);
            }
            
            const btns = document.querySelectorAll('.hero-actions button, .hero-actions a');
            btns.forEach((b, i) => {
                b.style.opacity = '0';
                b.style.transform = 'scale(0.9)';
                setTimeout(() => {
                    b.style.transition = 'all 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)';
                    b.style.opacity = '1';
                    b.style.transform = 'scale(1)';
                }, 1100 + (i * 100));
            });

        }, 100);
        
        this.setupScrollReveal();
        this.setupMagneticButtons();
    }
    
    setupScrollReveal() {
        const options = {
            root: null,
            rootMargin: '0px 0px -100px 0px',
            threshold: 0.1
        };
        
        this.observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    
                    // Trigger number counts
                    const nums = entry.target.querySelectorAll('.count-up:not(.counted)');
                    nums.forEach(n => {
                        n.classList.add('counted');
                        const target = parseInt(n.getAttribute('data-target'));
                        this.countUp(n, target, 2000);
                    });
                    
                    obs.unobserve(entry.target);
                }
            });
        }, options);
        
        document.querySelectorAll('.section-reveal').forEach(el => {
            this.observer.observe(el);
        });
    }
    
    countUp(el, target, duration) {
        let start = 0;
        const inc = target / (duration / 16);
        const loop = () => {
            start += inc;
            if (start > target) {
                el.textContent = target.toLocaleString();
            } else {
                el.textContent = Math.floor(start).toLocaleString();
                requestAnimationFrame(loop);
            }
        };
        requestAnimationFrame(loop);
    }

    setupMagneticButtons() {
        const magnetics = document.querySelectorAll('.magnetic');
        
        magnetics.forEach(btn => {
            btn.addEventListener('mousemove', (e) => {
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                
                // Pull heavily within the element 
                btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
            });
            
            btn.addEventListener('mouseleave', () => {
                btn.style.transform = 'translate(0px, 0px)';
            });
        });
    }
}

window.Transitions = Transitions;
