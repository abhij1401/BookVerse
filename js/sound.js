// sound.js - Procedural Web Audio API Sound Engine

class SoundEngine {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.connect(this.ctx.destination);
        this.masterGain.gain.value = 0.5; // Default volume
        
        this.enabled = true;
    }

    // Must be called on user interaction to unlock audio context in some browsers
    resume() {
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        this.masterGain.gain.value = this.enabled ? 0.5 : 0;
        return this.enabled;
    }

    setVolume(v) {
        if (this.enabled) {
            this.masterGain.gain.value = Math.max(0, Math.min(1, v));
        }
    }

    playPageFlip(direction = 'forward') {
        if (!this.enabled) return;
        this.resume();
        
        const now = this.ctx.currentTime;
        
        // Panner for directional sound
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = direction === 'forward' ? 0.3 : -0.3;
        panner.connect(this.masterGain);

        // Layer 1: Paper Whoosh (Oscillators)
        const freqs = [180, 320, 580];
        const types = ['sawtooth', 'triangle', 'sine'];
        const delays = [0, 0.015, 0.030];
        
        freqs.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();
            
            osc.type = types[i];
            
            // Sweep
            if (direction === 'forward') {
                osc.frequency.setValueAtTime(freq * 0.8, now + delays[i]);
                osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + delays[i] + 0.4);
            } else {
                osc.frequency.setValueAtTime(freq * 1.5, now + delays[i]);
                osc.frequency.exponentialRampToValueAtTime(freq * 0.8, now + delays[i] + 0.4);
            }
            
            filter.type = 'bandpass';
            filter.frequency.value = freq;
            filter.Q.value = 0.4;
            
            gain.gain.setValueAtTime(0, now + delays[i]);
            gain.gain.linearRampToValueAtTime(0.05, now + delays[i] + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delays[i] + 0.3);
            
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(panner);
            
            osc.start(now + delays[i]);
            osc.stop(now + delays[i] + 0.4);
        });

        // Layer 2: Paper Texture (Noise)
        const bufferSize = this.ctx.sampleRate * 0.45;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            const env = Math.pow(1 - i / bufferSize, 0.6);
            data[i] = (Math.random() * 2 - 1) * env;
        }
        
        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = buffer;
        
        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.value = 1800;
        
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0, now);
        noiseGain.gain.linearRampToValueAtTime(0.14, now + 0.005);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        
        noiseSource.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(panner);
        
        noiseSource.start(now);
        noiseSource.stop(now + 0.45);

        // Layer 3: Spine Thump
        const thump = this.ctx.createOscillator();
        const thumpGain = this.ctx.createGain();
        
        thump.type = 'sine';
        thump.frequency.setValueAtTime(75, now);
        thump.frequency.exponentialRampToValueAtTime(28, now + 0.18);
        
        thumpGain.gain.setValueAtTime(0.25, now);
        thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        
        thump.connect(thumpGain);
        thumpGain.connect(panner);
        
        thump.start(now);
        thump.stop(now + 0.2);
    }

    playBookOpen() {
        if (!this.enabled) return;
        this.resume();
        const now = this.ctx.currentTime;
        
        // Hardcover thud
        const thud = this.ctx.createOscillator();
        const thudGain = this.ctx.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(60, now);
        thud.frequency.exponentialRampToValueAtTime(20, now + 0.3);
        thudGain.gain.setValueAtTime(0.35, now);
        thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        thud.connect(thudGain);
        thudGain.connect(this.masterGain);
        thud.start(now);
        thud.stop(now + 0.3);

        // Leather creak
        const creak = this.ctx.createOscillator();
        const creakGain = this.ctx.createGain();
        creak.type = 'sawtooth';
        creak.frequency.setValueAtTime(150, now);
        creak.frequency.linearRampToValueAtTime(80, now + 0.6);
        creakGain.gain.setValueAtTime(0, now);
        creakGain.gain.linearRampToValueAtTime(0.08, now + 0.2);
        creakGain.gain.linearRampToValueAtTime(0, now + 0.6);
        creak.connect(creakGain);
        creakGain.connect(this.masterGain);
        creak.start(now);
        creak.stop(now + 0.6);
        
        // Page settle (3 quick noise bursts)
        [0.2, 0.35, 0.48].forEach((delay, i) => {
            setTimeout(() => this.playPageFlip('forward'), delay * 1000);
        });
    }

    playBookClose() {
        if (!this.enabled) return;
        this.resume();
        const now = this.ctx.currentTime;
        
        // Reverse of open
        const thud = this.ctx.createOscillator();
        const thudGain = this.ctx.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(40, now);
        thud.frequency.exponentialRampToValueAtTime(80, now + 0.2);
        thudGain.gain.setValueAtTime(0.4, now);
        thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        thud.connect(thudGain);
        thudGain.connect(this.masterGain);
        thud.start(now);
        thud.stop(now + 0.2);
        
        // Latch click
        const click = this.ctx.createOscillator();
        const clickGain = this.ctx.createGain();
        click.type = 'sine';
        click.frequency.setValueAtTime(800, now + 0.15);
        clickGain.gain.setValueAtTime(0.1, now + 0.15);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        click.connect(clickGain);
        clickGain.connect(this.masterGain);
        click.start(now + 0.15);
        click.stop(now + 0.19);
    }

    playUploadSuccess() {
        if (!this.enabled) return;
        this.resume();
        const now = this.ctx.currentTime;
        
        const freqs = [261.63, 329.63, 392.00, 523.25]; // C E G C
        
        freqs.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.value = freq;
            
            const time = now + (i * 0.06);
            gain.gain.setValueAtTime(0, time);
            gain.gain.linearRampToValueAtTime(0.15, time + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
            
            osc.connect(gain);
            gain.connect(this.masterGain);
            
            osc.start(time);
            osc.stop(time + 0.3);
        });
    }

    playError() {
        if (!this.enabled) return;
        this.resume();
        const now = this.ctx.currentTime;
        
        [0, 0.15].forEach((delay) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'square';
            osc.frequency.value = 120;
            
            const time = now + delay;
            gain.gain.setValueAtTime(0, time);
            gain.gain.linearRampToValueAtTime(0.1, time + 0.01);
            gain.gain.linearRampToValueAtTime(0, time + 0.08);
            
            osc.connect(gain);
            gain.connect(this.masterGain);
            
            osc.start(time);
            osc.stop(time + 0.08);
        });
    }
}

window.SoundEngine = SoundEngine;
