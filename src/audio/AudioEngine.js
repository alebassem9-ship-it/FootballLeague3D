export class AudioEngine {
  constructor() { this.context = null; this.master = null; this.ambience = null; }

  unlock() {
    if (!this.context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      this.context = new AudioContextClass();
      this.master = this.context.createGain(); this.master.gain.value = 0.2; this.master.connect(this.context.destination);
      this.startAmbience();
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  tone(frequency, duration, type = 'sine', volume = 0.18, endFrequency = frequency) {
    if (!this.context) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, this.context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), this.context.currentTime + duration);
    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + duration);
    oscillator.connect(gain); gain.connect(this.master);
    oscillator.start(); oscillator.stop(this.context.currentTime + duration);
  }

  startAmbience() {
    if (!this.context || this.ambience) return;
    const buffer = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.12;
    const source = this.context.createBufferSource(); source.buffer = buffer; source.loop = true;
    const filter = this.context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 440;
    const volume = this.context.createGain(); volume.gain.value = 0.12;
    source.connect(filter); filter.connect(volume); volume.connect(this.master); source.start();
    this.ambience = volume;
    this.tone(82, 0.8, 'triangle', 0.03, 110);
  }

  kick() { this.tone(95, 0.12, 'triangle', 0.3, 36); this.tone(640, 0.035, 'sine', 0.05, 180); }
  goal() {
    this.tone(440, 0.35, 'sawtooth', 0.13, 880);
    setTimeout(() => this.tone(660, 0.55, 'triangle', 0.14, 990), 120);
    setTimeout(() => this.tone(880, 0.7, 'triangle', 0.13, 1200), 250);
    if (this.ambience && this.context) {
      this.ambience.gain.cancelScheduledValues(this.context.currentTime);
      this.ambience.gain.setTargetAtTime(0.32, this.context.currentTime, 0.2);
      this.ambience.gain.setTargetAtTime(0.12, this.context.currentTime + 2, 1);
    }
  }

  whistle() { this.tone(1700, 0.55, 'sine', 0.2, 1550); }
}
