// featured.js - Curated mock data and grid generation

const featuredBooks = [
    { title: "Dune", author: "Frank Herbert", genre: "Sci-Fi Epic", icon: "⚡", color: "#c9a84c", desc: "A mythic and emotionally charged hero's journey." },
    { title: "The Name of the Wind", author: "Patrick Rothfuss", genre: "Fantasy", icon: "🔮", color: "#f43f5e", desc: "The tale of a hero told in his own voice." },
    { title: "Hitchhiker's Guide", author: "Douglas Adams", genre: "Comedy Sci-Fi", icon: "🌌", color: "#00e5ff", desc: "A towel is about the most massively useful thing an interstellar hitchhiker can have." },
    { title: "Thinking Fast and Slow", author: "Daniel Kahneman", genre: "Psychology", icon: "🧠", color: "#7c3aed", desc: "A tour of the mind and the two systems that drive the way we think." },
    { title: "Atomic Habits", author: "James Clear", genre: "Self-Help", icon: "⚛️", color: "#1a0a2e", desc: "Tiny changes, remarkable results." },
    { title: "The Power of Now", author: "Eckhart Tolle", genre: "Spirituality", icon: "🕯️", color: "#c9a84c", desc: "A guide to spiritual enlightenment." },
    { title: "Sapiens", author: "Yuval Noah Harari", genre: "History", icon: "🏛️", color: "#f0c060", desc: "A brief history of humankind." },
    { title: "Neuromancer", author: "William Gibson", genre: "Cyberpunk", icon: "💻", color: "#00e5ff", desc: "A seminal work in the cyberpunk genre." },
    { title: "The Midnight Library", author: "Matt Haig", genre: "Literary Fiction", icon: "📚", color: "#7c3aed", desc: "Between life and death there is a library." },
    { title: "Project Hail Mary", author: "Andy Weir", genre: "Hard Sci-Fi", icon: "🚀", color: "#f43f5e", desc: "A lone astronaut must save the earth from disaster." },
    { title: "Educated", author: "Tara Westover", genre: "Memoir", icon: "🌄", color: "#c9a84c", desc: "A memoir about a young girl who, kept out of school, leaves her survivalist family." },
    { title: "The Shadow of the Wind", author: "Carlos Ruiz Zafón", genre: "Mystery", icon: "🗝️", color: "#12082a", desc: "A gripping tale of murder, magic, and madness." }
];

const featuresList = [
    { title: "Real Page Flip Physics", desc: "Advanced CSS 3D Transforms married to HTML5 Canvas gives you the authentic feeling of turning a physical page. Shadows bend, corners dog-ear, pages warp—math and art combined.", icon: "📖" },
    { title: "Immersive Sound Design", desc: "Our procedural Web Audio engine calculates the frequency and resonance of paper whooshing and covers creaking in real-time. Unmatched auditory realism with zero audio files.", icon: "🎧" },
    { title: "Persistent Library", desc: "Drop a PDF anywhere. It's stored securely in your browser's local memory. Your reading progress, last session time, and exact page are remembered infinitely.", icon: "🏛️" },
    { title: "Cosmic Aesthetics", desc: "A dark theme that's easier on the eyes. Generative covers, a particle starfield, and gorgeous typography make reading a visual pleasure, not a clinical task.", icon: "🌌" },
    { title: "Smart Zoom & Retina", desc: "Pixel-perfect text rendering at device DPI scales. Tap to zoom intelligently without losing context or muddying the vector text.", icon: "🔍" },
    { title: "Pro Interactions", desc: "Complete keyboard bindings, swipe mechanics, custom scroll physics, and a lag-following cursor. Designed for power users who demand control.", icon: "⌨️" }
];

window.renderFeatured = function() {
    const grid = document.getElementById('featuredGrid');
    if (!grid) return;
    
    featuredBooks.forEach((book, i) => {
        const card = document.createElement('div');
        card.className = 'featured-card interactive';
        card.style.animationDelay = `${i * 100}ms`;
        card.innerHTML = `
            <div class="f-cover" style="background: linear-gradient(180deg, ${book.color}, var(--void));">
                <span class="book-icon">${book.icon}</span>
            </div>
            <div class="f-info">
                <span class="f-genre">${book.genre}</span>
                <h4 class="f-title">${book.title}</h4>
                <div class="f-author">${book.author}</div>
                <div class="f-desc">${book.desc}</div>
                <div style="margin-top: 8px; display: flex; align-items: center; justify-content: space-between;">
                    <div style="color: var(--gold); font-size: 10px;">★★★★★</div>
                    <button class="ghost-btn" style="padding: 4px 8px; font-size: 10px;" onclick="window.showToast('Demo book not included', 'info')">Explore -></button>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
};

window.renderFeatures = function() {
    const grid = document.getElementById('featuresGrid');
    if (!grid) return;
    
    featuresList.forEach((feat, i) => {
        const row = document.createElement('div');
        row.className = 'feature-row section-reveal';
        row.innerHTML = `
            <div class="feat-icon-col">
                <div class="feat-icon-wrap interactive">
                    <span class="feat-icon">${feat.icon}</span>
                </div>
            </div>
            <div class="feat-text-col">
                <div class="feat-num">0${i+1}</div>
                <h3 class="feat-title">${feat.title}</h3>
                <p class="feat-desc">${feat.desc}</p>
            </div>
        `;
        grid.appendChild(row);
    });
};
