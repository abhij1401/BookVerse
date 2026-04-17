// three-scene.js - Three.js WebGL systems for Hero, Background, Constellation, and Reader Flip

class ThreeSceneManager {
    constructor() {
        this.scenes = [];
        this.mouseX = parseInt(window.innerWidth / 2);
        this.mouseY = parseInt(window.innerHeight / 2);
        
        window.addEventListener('mousemove', (e) => {
            this.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
        });
    }

    initAll() {
        if (!window.THREE) {
            console.error("Three.js not loaded");
            return;
        }
        
        // Hide background scenes on mobile for performance
        const isMobile = window.innerWidth <= 768;
        
        this.initHeroBook();
        
        if (!isMobile) {
            this.initBgBooks();
        }
        
        this.initConstellation();
        
        this.animate();
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        this.scenes.forEach(s => s.tick());
    }

    onWindowResize() {
        this.scenes.forEach(s => s.resize());
    }

    // ============================================
    // SCENE 1: HERO 3D BOOK
    // ============================================
    initHeroBook() {
        const canvas = document.getElementById('heroBookCanvas');
        if (!canvas) return;
        
        const container = canvas.parentElement;
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.shadowMap.enabled = true;
        
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
        camera.position.set(0, 2, 7);
        camera.lookAt(0, 0, 0);

        // Lighting
        const ambient = new THREE.AmbientLight('#ffe08a', 0.3);
        scene.add(ambient);
        
        const pointLight = new THREE.PointLight('#ffe08a', 1.5, 20);
        pointLight.position.set(2, 3, 2);
        pointLight.castShadow = true;
        scene.add(pointLight);
        
        const rimLight = new THREE.PointLight('#00e5ff', 0.8, 10);
        rimLight.position.set(-3, 1, -2);
        scene.add(rimLight);

        // Build Book Mesh Object
        const bookGroup = new THREE.Group();
        
        // Materials
        const coverTexCanvas = document.createElement('canvas');
        coverTexCanvas.width = 512; coverTexCanvas.height = 512;
        const ctx = coverTexCanvas.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, 512, 512);
        grad.addColorStop(0, '#1a0a2e');
        grad.addColorStop(1, '#05050f');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 512);
        ctx.strokeStyle = '#c9a84c';
        ctx.lineWidth = 10;
        ctx.strokeRect(20, 20, 472, 472);
        ctx.fillStyle = '#c9a84c';
        ctx.font = 'bold 60px "Cinzel Decorative"';
        ctx.textAlign = 'center';
        ctx.fillText('BookVerse', 256, 150);
        
        const coverTex = new THREE.CanvasTexture(coverTexCanvas);
        const coverMat = new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.6 });
        const pageMat = new THREE.MeshStandardMaterial({ color: '#f7f2e8', roughness: 0.9 });
        
        // Left Page
        const leftGeom = new THREE.BoxGeometry(2, 2.8, 0.05);
        const leftPage = new THREE.Mesh(leftGeom, pageMat);
        leftPage.position.set(-1, 0, 0);
        
        // Right Page Cover
        const rightGeom = new THREE.BoxGeometry(2, 2.8, 0.05);
        const materialsRight = [
            pageMat, // right
            pageMat, // left
            pageMat, // top
            pageMat, // bottom
            coverMat, // front
            pageMat  // back
        ];
        // Rotate right page cover slightly open
        const rightPivot = new THREE.Group();
        rightPivot.position.set(0, 0, 0);
        const rightCover = new THREE.Mesh(rightGeom, materialsRight);
        rightCover.position.set(1, 0, 0);
        rightCover.castShadow = true;
        rightPivot.add(rightCover);
        
        // Pages block right
        const pagesBlockGeom = new THREE.BoxGeometry(1.8, 2.7, 0.3);
        const pagesBlock = new THREE.Mesh(pagesBlockGeom, pageMat);
        pagesBlock.position.set(0.9, 0, -0.15);
        rightPivot.add(pagesBlock);
        
        // Spine
        const spineGeom = new THREE.CylinderGeometry(0.1, 0.1, 2.8, 16, 1, false, Math.PI, Math.PI);
        const spineMat = new THREE.MeshStandardMaterial({ color: '#1a0a2e', roughness: 0.8 });
        const spine = new THREE.Mesh(spineGeom, spineMat);
        spine.rotation.z = Math.PI / 2;
        spine.rotation.y = Math.PI / 2;
        spine.position.set(0, 0, -0.05);

        bookGroup.add(leftPage);
        bookGroup.add(rightPivot);
        bookGroup.add(spine);
        
        // Initial book rotation
        bookGroup.rotation.x = 0.5;
        bookGroup.rotation.y = -0.5;
        scene.add(bookGroup);
        
        // Add to animated scenes
        let time = 0;
        let targetRightAngle = -0.1;
        
        // Hover Detection
        const raycaster = new THREE.Raycaster();
        
        this.scenes.push({
            tick: () => {
                time += 0.01;
                // Bobbing & Rotation Y oscillation
                const baseX = 0.5;
                const baseY = -0.6 + Math.sin(time * 0.5) * 0.1;
                
                // Mouse Parallax 
                bookGroup.rotation.x = baseX - this.mouseY * 0.1;
                bookGroup.rotation.y = baseY + this.mouseX * 0.2;
                bookGroup.position.y = Math.sin(time * 1.5) * 0.1;
                
                // Hover Book Open Logic
                raycaster.setFromCamera(new THREE.Vector2(this.mouseX, this.mouseY), camera);
                const intersects = raycaster.intersectObject(bookGroup, true);
                
                if (intersects.length > 0) targetRightAngle = Math.PI * 0.8; // Open 144 deg
                else targetRightAngle = -0.1; // closed resting state
                
                rightPivot.rotation.y += (targetRightAngle - rightPivot.rotation.y) * 0.05;
                
                renderer.render(scene, camera);
            },
            resize: () => {
                camera.aspect = container.clientWidth / container.clientHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(container.clientWidth, container.clientHeight);
            }
        });
    }

    // ============================================
    // SCENE 2: BACKGROUND BOOKS
    // ============================================
    initBgBooks() {
        const canvas = document.getElementById('bgBooksCanvas');
        if (!canvas) return;
        
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.setSize(window.innerWidth, window.innerHeight);
        
        const scene = new THREE.Scene();
        // Fog to fade them out smoothly at distance
        scene.fog = new THREE.Fog('#020208', 5, 12);
        
        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 20);
        camera.position.z = 2;
        
        scene.add(new THREE.AmbientLight('#ffffff', 0.2));
        
        const pointLights = [
            new THREE.PointLight('#7c3aed', 1, 10),
            new THREE.PointLight('#00e5ff', 0.8, 10),
            new THREE.PointLight('#c9a84c', 1, 10)
        ];
        pointLights[0].position.set(-3, 2, -2);
        pointLights[1].position.set(3, -2, -4);
        pointLights[2].position.set(0, 3, -6);
        pointLights.forEach(pl => scene.add(pl));
        
        const books = [];
        const geom = new THREE.BoxGeometry(0.6, 0.9, 0.08);
        const colors = ['#1a0a2e', '#05050f', '#12082a', '#08081a'];
        
        for (let i = 0; i < 8; i++) {
            const mat = new THREE.MeshStandardMaterial({ 
                color: colors[Math.floor(Math.random() * colors.length)],
                roughness: 0.7, metalness: 0.2
            });
            const mesh = new THREE.Mesh(geom, mat);
            
            // Random depth and position
            mesh.position.z = -2 - Math.random() * 6;
            mesh.position.x = (Math.random() - 0.5) * 8;
            mesh.position.y = (Math.random() - 0.5) * 6;
            
            // Random rotation
            mesh.rotation.x = Math.random() * Math.PI;
            mesh.rotation.y = Math.random() * Math.PI;
            
            // Store properties
            mesh.userData = {
                rx: (Math.random() - 0.5) * 0.01,
                ry: (Math.random() - 0.5) * 0.01,
                rz: (Math.random() - 0.5) * 0.01,
                px: mesh.position.x,
                py: mesh.position.y,
                parallaxAmt: (mesh.position.z + 8) / 10 * 0.5 // closer moves more
            };
            
            // Apply depth transparency
            const opacity = Math.max(0.1, (mesh.position.z + 8) / 8);
            mat.transparent = true;
            mat.opacity = opacity;
            
            scene.add(mesh);
            books.push(mesh);
        }
        
        this.scenes.push({
            tick: () => {
                books.forEach(b => {
                    b.rotation.x += b.userData.rx;
                    b.rotation.y += b.userData.ry;
                    b.rotation.z += b.userData.rz;
                    
                    // Mouse Parallax
                    b.position.x = b.userData.px + this.mouseX * b.userData.parallaxAmt;
                    b.position.y = b.userData.py + this.mouseY * b.userData.parallaxAmt;
                });
                renderer.render(scene, camera);
            },
            resize: () => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            }
        });
    }

    // ============================================
    // SCENE 3: CONSTELLATION LIBRARY
    // ============================================
    initConstellation() {
        const canvas = document.getElementById('constellationCanvas');
        if (!canvas) return;
        
        // This is 2D but the prompt mentions it as Scene 3 "constellationCanvas" logic 
        // We can do it in THREE.js to stay consistent with the "3D Scenes" request
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        renderer.setPixelRatio(window.devicePixelRatio);
        const section = canvas.parentElement;
        
        renderer.setSize(section.clientWidth, section.clientHeight);
        
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(
            section.clientWidth / -2, section.clientWidth / 2, 
            section.clientHeight / 2, section.clientHeight / -2, 
            1, 10
        );
        camera.position.z = 5;
        
        const nodes = [];
        const numNodes = window.innerWidth > 768 ? 60 : 30; // Scale nodes for mobile
        const w = section.clientWidth;
        const h = section.clientHeight;
        
        const colors = ['#c9a84c', '#00e5ff', '#7c3aed'];
        const group = new THREE.Group();
        
        const geom = new THREE.CircleGeometry(3, 16);
        
        for (let i = 0; i < numNodes; i++) {
            const mat = new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)] });
            const mesh = new THREE.Mesh(geom, mat);
            
            mesh.position.x = (Math.random() - 0.5) * w;
            mesh.position.y = (Math.random() - 0.5) * h;
            
            mesh.userData = {
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5
            };
            
            nodes.push(mesh);
            group.add(mesh);
        }
        
        // Lines
        const lineMaterial = new THREE.LineBasicMaterial({
            color: '#c9a84c', transparent: true, opacity: 0.15
        });
        const lineGeom = new THREE.BufferGeometry();
        // pre-allocate max lines array (numNodes * numNodes)
        const maxLines = numNodes * numNodes;
        const positions = new Float32Array(maxLines * 6); // 2 points * 3 dims
        lineGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const lines = new THREE.LineSegments(lineGeom, lineMaterial);
        group.add(lines);
        
        scene.add(group);
        
        this.scenes.push({
            tick: () => {
                // Bounds and velocity
                nodes.forEach(n => {
                    n.position.x += n.userData.vx;
                    n.position.y += n.userData.vy;
                    
                    if (Math.abs(n.position.x) > w/2) n.userData.vx *= -1;
                    if (Math.abs(n.position.y) > h/2) n.userData.vy *= -1;
                    
                    // Mouse attract (simplified conversion from -1/1 mouse space to orthographic)
                    const mPosX = this.mouseX * w/2;
                    const mPosY = this.mouseY * h/2;
                    const dx = mPosX - n.position.x;
                    const dy = mPosY - n.position.y;
                    const dist = Math.sqrt(dx*dx + dy*dy);
                    
                    if (dist < 150) {
                        n.userData.vx += dx * 0.0001;
                        n.userData.vy += dy * 0.0001;
                    }
                    
                    // Damping limit speed
                    const speed = Math.sqrt(n.userData.vx**2 + n.userData.vy**2);
                    if (speed > 1.5) {
                        n.userData.vx *= 0.95;
                        n.userData.vy *= 0.95;
                    }
                });
                
                // Update Lines connecting
                let vertexIndex = 0;
                for (let i = 0; i < numNodes; i++) {
                    for (let j = i + 1; j < numNodes; j++) {
                        const n1 = nodes[i].position;
                        const n2 = nodes[j].position;
                        const dist = Math.sqrt((n2.x - n1.x)**2 + (n2.y - n1.y)**2);
                        
                        if (dist < 120) {
                            positions[vertexIndex++] = n1.x;
                            positions[vertexIndex++] = n1.y;
                            positions[vertexIndex++] = 0;
                            positions[vertexIndex++] = n2.x;
                            positions[vertexIndex++] = n2.y;
                            positions[vertexIndex++] = 0;
                        }
                    }
                }
                
                // Hide rest
                for (let i = vertexIndex; i < maxLines * 6; i++) {
                    positions[i] = 0;
                }
                
                lineGeom.attributes.position.needsUpdate = true;
                
                renderer.render(scene, camera);
            },
            resize: () => {
                const nw = section.clientWidth;
                const nh = section.clientHeight;
                camera.left = nw / -2;
                camera.right = nw / 2;
                camera.top = nh / 2;
                camera.bottom = nh / -2;
                camera.updateProjectionMatrix();
                renderer.setSize(nw, nh);
            }
        });
    }
}

// SCENE 4: 3D PAGE FLIP ENGINE (Extracted for Reader integration)
window.PageFlipEngine = class PageFlipEngine {
    constructor(container) {
        this.container = container;
        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setSize(container.clientWidth, container.clientHeight);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);
        
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 10);
        this.camera.position.z = 2.5;

        // Lighting
        this.scene.add(new THREE.AmbientLight('#ffffff', 0.8));
        const dirLight = new THREE.DirectionalLight('#ffffff', 0.5);
        dirLight.position.set(0, 2, 4);
        dirLight.castShadow = true;
        this.scene.add(dirLight);

        // Geometries
        // High density plane to allow for vertex displacement curling
        this.planeGeom = new THREE.PlaneGeometry(1, 1.4, 32, 32);
        
        this.pageMatFront = new THREE.MeshStandardMaterial({ side: THREE.FrontSide, roughness: 0.9, transparent: true });
        this.pageMatBack = new THREE.MeshStandardMaterial({ color: '#f7f2e8', side: THREE.BackSide, roughness: 0.9, transparent: true });
        
        // Group holds the two sides to rotate from edge
        this.pivot = new THREE.Group();
        this.scene.add(this.pivot);
        
        this.pageMeshFront = new THREE.Mesh(this.planeGeom, this.pageMatFront);
        this.pageMeshBack = new THREE.Mesh(this.planeGeom, this.pageMatBack);
        
        // Offset so pivot point is left edge (x = -0.5 since width = 1)
        this.pageMeshFront.position.set(0.5, 0, 0);
        this.pageMeshBack.position.set(0.5, 0, -0.001);
        
        this.pageMeshFront.castShadow = true;
        
        this.pivot.add(this.pageMeshFront);
        this.pivot.add(this.pageMeshBack);
        
        // Hide by default
        this.renderer.domElement.style.display = 'none';
        
        this.animating = false;
        
        // Ensure resizing works
        window.addEventListener('resize', this.resize.bind(this));
    }
    
    resize() {
        if (!this.container) return;
        this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    }
    
    async flip(canvasFront, isNext = true, duration = 650) {
        if (this.animating) return;
        this.animating = true;
        this.renderer.domElement.style.display = 'block';
        
        // Maps textures
        const frontTex = new THREE.CanvasTexture(canvasFront);
        frontTex.minFilter = THREE.LinearFilter;
        this.pageMatFront.map = frontTex;
        this.pageMatFront.needsUpdate = true;
        
        this.pivot.position.set(isNext ? 0 : -1, 0, 0.05); // Z slightly forward
        this.pivot.rotation.y = isNext ? 0 : Math.PI; // If prev, start flipped left
        
        const startY = this.pivot.rotation.y;
        const targetY = isNext ? Math.PI : 0; // Flip right to left, or left to right
        
        return new Promise(resolve => {
            const start = performance.now();
            
            const animate = (time) => {
                const elapsed = time - start;
                const progress = Math.min(elapsed / duration, 1);
                
                // cubic ease in out
                const ease = progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
                
                // Rotation
                this.pivot.rotation.y = startY + (targetY - startY) * ease;
                
                // Curl Displacement (subtle vertex bending in middle)
                const positionAttribute = this.planeGeom.attributes.position;
                const v = new THREE.Vector3();
                for ( let i = 0; i < positionAttribute.count; i ++ ) {
                    v.fromBufferAttribute( positionAttribute, i );
                    // base position z is 0. Adding a curl max at progress=0.5, near edge
                    const curlAmt = Math.sin(progress * Math.PI) * 0.1;
                    const xAmt = v.x + 0.5; // 0 to 1
                    v.z = Math.sin(xAmt * Math.PI) * curlAmt;
                    positionAttribute.setZ(i, v.z);
                }
                positionAttribute.needsUpdate = true;
                
                this.renderer.render(this.scene, this.camera);
                
                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    this.renderer.domElement.style.display = 'none';
                    this.animating = false;
                    resolve();
                }
            };
            requestAnimationFrame(animate);
        });
    }
};

window.ThreeSceneManager = ThreeSceneManager;
