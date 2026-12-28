// Hybrid Real MP3 + 1930s Ragtime Web Audio Engine
// Uses user-uploaded Studio MP3 audio files for Music & core SFX, with Web Audio Buffer low-latency decoding
// plus synthesized 1930s cartoon foley & fallback tracks when loading or for specialized boss cues.

export type MusicTrack =
  | 'none'
  | 'title'
  | 'map'
  | 'shop'
  | 'carnival'
  | 'kettleton'
  | 'velvet'
  | 'barnacle'
  | 'ringmaster'
  | 'clockmaster'
  | 'mausoleum_1'
  | 'mausoleum_2'
  | 'rungun_1'
  | 'rungun_2';

const MUSIC_URLS: Partial<Record<Exclude<MusicTrack, 'none'>, string>> = {
  title: '/assets/aistudio/06_-inkwell-isle-one_a68f30f5.mp3',
  map: '/assets/aistudio/06_-inkwell-isle-one_a68f30f5.mp3',
  shop: '/assets/aistudio/cuphead_35._Kristofer_Maddigan_-_Porkrinds_Shop_de38d188.mp3',
  carnival: '/assets/aistudio/11_-treetop-trouble_d8d7ff1d.mp3',
  rungun_1: '/assets/aistudio/11_-treetop-trouble_d8d7ff1d.mp3',
  rungun_2: '/assets/aistudio/11_-treetop-trouble_d8d7ff1d.mp3',
  kettleton: '/assets/aistudio/07_-botanic-panic_6e53565f.mp3',
  velvet: '/assets/aistudio/07_-botanic-panic_6e53565f.mp3',
  barnacle: '/assets/aistudio/07_-botanic-panic_6e53565f.mp3',
  ringmaster: '/assets/aistudio/07_-botanic-panic_6e53565f.mp3',
  clockmaster: '/assets/aistudio/07_-botanic-panic_6e53565f.mp3',
};

const SFX_URLS: Record<string, string> = {
  shoot: '/assets/aistudio/peashooter-cuphead-made-with-Voicemod_4a335b8b.mp3',
  parry: '/assets/aistudio/cuphead-parry-sound-effect_54aadd18.mp3',
  parry_revive: '/assets/aistudio/cuphead-parry-sound-effect_54aadd18.mp3',
  jump: '/assets/aistudio/cuphead-jump_737ffb7a.mp3',
  defeat: '/assets/aistudio/Voicy_Player_death_SFX_1dc10aee.mp3',
  knockout: '/assets/aistudio/cuphead-a-knockout-sound_47eb20ae.mp3',
};

const NOTE_FREQ: Record<string, number> = {
  C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.5, G2: 98.0, Ab2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5,
};

interface TrackDef {
  bpm: number;
  bass: string[];
  melody: string[];
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  swing: boolean;
}

const TRACKS: Record<Exclude<MusicTrack, 'none'>, TrackDef> = {
  title: {
    bpm: 138,
    swing: true,
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    bass: ['C3', 'G2', 'A2', 'E2', 'F2', 'C3', 'G2', 'G2', 'C3', 'G2', 'E2', 'A2', 'D2', 'G2', 'C3', 'G2'],
    melody: ['C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'C5', '_', 'F5', 'A5', 'G5', 'E5', 'D5', 'F5', 'E5', 'G5',
             'C5', 'Eb5', 'E5', 'G5', 'A5', 'G5', 'E5', 'C5', 'D5', 'Fs5', 'A5', 'G5', 'E5', 'D5', 'C5', '_'],
  },
  map: {
    bpm: 112,
    swing: true,
    leadWave: 'triangle',
    bassWave: 'triangle',
    bass: ['F2', 'C3', 'D2', 'A2', 'Bb2', 'F2', 'C3', 'G2', 'F2', 'C3', 'A2', 'D2', 'G2', 'C3', 'F2', 'C3'],
    melody: ['A4', 'C5', 'D5', 'C5', 'A4', 'F4', 'G4', '_', 'Bb4', 'D5', 'C5', 'A4', 'G4', 'A4', 'C5', '_',
             'F4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4', 'G4', 'Bb4', 'A4', 'G4', 'F4', '_', 'C5', '_'],
  },
  shop: {
    bpm: 122,
    swing: true,
    leadWave: 'square',
    bassWave: 'triangle',
    bass: ['G2', 'D3', 'E2', 'B2', 'C3', 'G2', 'D3', 'D3', 'G2', 'D3', 'C3', 'A2', 'D2', 'G2', 'D3', 'G2'],
    melody: ['B4', 'D5', 'G5', 'D5', 'E5', 'D5', 'B4', '_', 'C5', 'E5', 'A5', 'G5', 'Fs5', 'E5', 'D5', '_',
             'B4', 'C5', 'D5', 'G5', 'A5', 'G5', 'E5', 'C5', 'D5', 'B4', 'A4', 'Fs4', 'G4', '_', '_', '_'],
  },
  carnival: {
    bpm: 154,
    swing: false,
    leadWave: 'square',
    bassWave: 'triangle',
    bass: ['C3', 'G2', 'C3', 'G2', 'F2', 'C3', 'F2', 'C3', 'G2', 'D3', 'G2', 'D3', 'C3', 'G2', 'C3', 'G2'],
    melody: ['G4', 'C5', 'E5', 'G5', 'E5', 'C5', 'G4', 'E5', 'F5', 'A5', 'F5', 'C5', 'D5', 'F5', 'A5', 'G5',
             'B4', 'D5', 'G5', 'F5', 'E5', 'D5', 'C5', 'B4', 'C5', 'E5', 'G5', 'E5', 'C5', '_', 'G5', '_'],
  },
  kettleton: {
    bpm: 164,
    swing: true,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    bass: ['D3', 'A2', 'D3', 'A2', 'G2', 'D3', 'A2', 'E2', 'D3', 'A2', 'F2', 'C3', 'G2', 'A2', 'D3', 'A2'],
    melody: ['D5', 'F5', 'A5', 'D5', 'Cs5', 'E5', 'A5', 'E5', 'G5', 'Bb5', 'A5', 'G5', 'F5', 'E5', 'D5', '_',
             'A4', 'D5', 'F5', 'A5', 'G5', 'F5', 'E5', 'Cs5', 'D5', 'F5', 'A5', 'G5', 'F5', 'E5', 'D5', 'A4'],
  },
  velvet: {
    bpm: 148,
    swing: true,
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    bass: ['A2', 'E3', 'A2', 'E3', 'F2', 'C3', 'E2', 'B2', 'D2', 'A2', 'G2', 'D3', 'C3', 'G2', 'E2', 'B2'],
    melody: ['E5', 'C5', 'A4', 'B4', 'C5', 'Eb5', 'E5', '_', 'F5', 'E5', 'D5', 'C5', 'B4', 'Ab4', 'E4', '_',
             'A4', 'C5', 'E5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5', 'E5', 'B4', 'Ab4', 'A4', 'B4', 'C5', 'E5'],
  },
  barnacle: {
    bpm: 150,
    swing: false,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    bass: ['G2', 'D3', 'G2', 'D3', 'C3', 'G2', 'D3', 'A2', 'E2', 'B2', 'C3', 'G2', 'D3', 'A2', 'G2', 'D3'],
    melody: ['G4', 'Bb4', 'D5', 'G5', 'F5', 'Eb5', 'D5', 'Bb4', 'C5', 'Eb5', 'G5', 'F5', 'D5', 'A4', 'C5', 'D5',
             'G4', 'A4', 'Bb4', 'D5', 'G5', 'F5', 'Eb5', 'D5', 'C5', 'D5', 'Eb5', 'Fs5', 'G5', 'D5', 'Bb4', 'G4'],
  },
  ringmaster: {
    bpm: 162,
    swing: false,
    leadWave: 'square',
    bassWave: 'sawtooth',
    bass: ['F2', 'C3', 'F2', 'C3', 'Bb2', 'F2', 'C3', 'G2', 'A2', 'E3', 'D3', 'A2', 'G2', 'C3', 'F2', 'C3'],
    melody: ['F5', 'A5', 'C6', 'A5', 'F5', 'E5', 'D5', 'C5', 'Bb4', 'D5', 'F5', 'D5', 'C5', 'E5', 'G5', 'E5',
             'A4', 'Cs5', 'E5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5', 'G5', 'F5', 'E5', 'F5', '_', 'C5', '_'],
  },
  clockmaster: {
    bpm: 158,
    swing: true,
    leadWave: 'sawtooth',
    bassWave: 'square',
    bass: ['E2', 'B2', 'E2', 'B2', 'C3', 'G2', 'B2', 'Fs2', 'E2', 'B2', 'A2', 'E3', 'D3', 'A2', 'B2', 'E2'],
    melody: ['E5', 'B4', 'G5', 'B4', 'Fs5', 'B4', 'E5', 'D5', 'C5', 'E5', 'G5', 'Fs5', 'E5', 'Eb5', 'B4', '_',
             'G4', 'B4', 'E5', 'G5', 'A5', 'G5', 'Fs5', 'E5', 'B4', 'D5', 'Fs5', 'E5', 'Eb5', 'B4', 'E5', '_'],
  },
  mausoleum_1: {
    bpm: 118,
    swing: false,
    leadWave: 'sine',
    bassWave: 'triangle',
    bass: ['A2', 'E2', 'A2', 'E2', 'F2', 'C3', 'E2', 'B2', 'D2', 'A2', 'E2', 'B2', 'A2', 'E2', 'A2', '_'],
    melody: ['A4', 'C5', 'E5', 'Eb5', 'D5', 'C5', 'B4', '_', 'A4', 'C5', 'F5', 'E5', 'Eb5', 'C5', 'B4', '_',
             'E5', 'Eb5', 'D5', 'C5', 'B4', 'Ab4', 'A4', '_', 'E5', 'C5', 'B4', 'Ab4', 'A4', '_', '_', '_'],
  },
  mausoleum_2: {
    bpm: 132,
    swing: false,
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    bass: ['D2', 'A2', 'D2', 'A2', 'Bb2', 'F2', 'A2', 'E2', 'G2', 'D3', 'A2', 'E2', 'D2', 'A2', 'D2', '_'],
    melody: ['D5', 'F5', 'A5', 'Ab5', 'G5', 'F5', 'E5', '_', 'D5', 'F5', 'Bb5', 'A5', 'G5', 'F5', 'E5', '_',
             'A5', 'Ab5', 'G5', 'F5', 'E5', 'Cs5', 'D5', '_', 'A5', 'F5', 'E5', 'Cs5', 'D5', '_', '_', '_'],
  },
  rungun_1: {
    bpm: 150,
    swing: true,
    leadWave: 'square',
    bassWave: 'triangle',
    bass: ['C3', 'G2', 'C3', 'G2', 'A2', 'E2', 'F2', 'G2', 'C3', 'G2', 'F2', 'C3', 'G2', 'D3', 'G2', 'C3'],
    melody: ['E5', 'G5', 'A5', 'G5', 'E5', 'C5', 'D5', 'E5', 'F5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5', '_',
             'C5', 'E5', 'G5', 'C6', 'B5', 'A5', 'G5', 'E5', 'F5', 'D5', 'E5', 'C5', 'D5', 'G5', 'C5', '_'],
  },
  rungun_2: {
    bpm: 160,
    swing: false,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    bass: ['A2', 'E3', 'A2', 'E3', 'G2', 'D3', 'F2', 'C3', 'D2', 'A2', 'E2', 'B2', 'A2', 'E3', 'A2', '_'],
    melody: ['A4', 'C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'C5', 'G4', 'B4', 'D5', 'F5', 'G5', 'F5', 'D5', 'B4',
             'F4', 'A4', 'C5', 'F5', 'E5', 'D5', 'C5', 'B4', 'A4', 'E5', 'C5', 'B4', 'A4', '_', 'E5', '_'],
  },
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentTrack: MusicTrack = 'none';
  private currentMusicUrl: string | null = null;
  private musicAudio: HTMLAudioElement | null = null;
  private musicAudioCache = new Map<string, HTMLAudioElement>();
  private sfxBuffers = new Map<string, AudioBuffer>();
  private sfxLoadStarted = false;
  private stepIndex = 0;
  private timerId: number | null = null;
  private musicVol = 0.78;
  private sfxVol = 0.9;
  private lastStepTime = 0;
  private unlocked = false;
  private shootActive = false;
  private shootWeaponKey = 'peashooter';
  private shootSource: AudioBufferSourceNode | null = null;
  private shootFallbackTimer: number | null = null;

  isAudioRunning(): boolean {
    const htmlPlaying = this.musicAudio !== null && !this.musicAudio.paused;
    return htmlPlaying || (this.ctx !== null && this.ctx.state === 'running');
  }

  unlock(): boolean {
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.005;
        comp.release.value = 0.14;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 1.1;
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicVol * 0.42;
        this.sfxGain.gain.value = this.sfxVol * 0.85;

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(comp);
        comp.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
        this.ctx.resume().catch(() => {});
      }

      // iOS Safari / embedded iFrame silent pulse unlock
      if (!this.unlocked && this.ctx) {
        const buf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
        this.unlocked = true;
      }

      // Preload real MP3 SFX into AudioBuffers once unlocked
      if (!this.sfxLoadStarted && this.ctx) {
        this.preloadSfxBuffers();
      }

      // Resume active HTML5 MP3 track if browser autoplay blocked it earlier
      if (this.musicAudio && this.currentTrack !== 'none' && this.musicVol > 0.01 && this.musicAudio.paused) {
        this.musicAudio.volume = this.musicVol * 0.58;
        this.musicAudio.play().catch(() => {});
      }

      // Kickstart queued synth track if timer stalled
      if (this.currentTrack !== 'none' && !this.currentMusicUrl && this.timerId === null) {
        this.startLoop(this.currentTrack);
      }

      return this.ctx.state === 'running';
    } catch {
      return false;
    }
  }

  private preloadSfxBuffers(): void {
    this.sfxLoadStarted = true;
    const seen = new Map<string, Promise<AudioBuffer | null>>();

    Object.entries(SFX_URLS).forEach(([key, url]) => {
      let prom = seen.get(url);
      if (!prom) {
        prom = fetch(url)
          .then((res) => {
            if (!res.ok) throw new Error('SFX load failed');
            return res.arrayBuffer();
          })
          .then((arr) => {
            if (!this.ctx) return null;
            return this.ctx.decodeAudioData(arr);
          })
          .catch(() => null);
        seen.set(url, prom);
      }
      prom.then((decoded) => {
        if (decoded) this.sfxBuffers.set(key, decoded);
      });
    });
  }

  private playBufferSfx(key: string, gainScale = 1, playbackRate = 1): boolean {
    if (!this.ctx || !this.sfxGain || this.sfxVol <= 0.01) return false;
    const buf = this.sfxBuffers.get(key);
    if (!buf) return false;
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
      return false;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = playbackRate;
    const g = this.ctx.createGain();
    g.gain.value = gainScale;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start(0);
    return true;
  }

  setShootingSound(active: boolean, weapon = 'peashooter'): void {
    this.shootWeaponKey = weapon;
    if (!active) {
      this.stopShootSound();
      return;
    }
    this.unlock();
    if (this.sfxVol <= 0.01) {
      this.stopShootSound();
      return;
    }
    if (this.shootActive) return; // Never overlap! Let current clip finish and chain the next.
    this.shootActive = true;
    this.triggerNextShootClip();
  }

  stopShootSound(): void {
    this.shootActive = false;
    if (this.shootFallbackTimer !== null) {
      window.clearTimeout(this.shootFallbackTimer);
      this.shootFallbackTimer = null;
    }
    if (this.shootSource) {
      try {
        this.shootSource.onended = null;
        this.shootSource.stop();
        this.shootSource.disconnect();
      } catch {
        // already stopped
      }
      this.shootSource = null;
    }
  }

  private triggerNextShootClip(): void {
    if (!this.shootActive || this.sfxVol <= 0.01) {
      this.stopShootSound();
      return;
    }

    const buf = this.sfxBuffers.get('shoot');
    if (buf && this.ctx && this.sfxGain && this.ctx.state === 'running') {
      const rate =
        this.shootWeaponKey === 'spread'
          ? 0.88
          : this.shootWeaponKey === 'chaser'
          ? 1.18
          : this.shootWeaponKey === 'roundabout'
          ? 0.94
          : this.shootWeaponKey === 'lobber'
          ? 0.72
          : 1.0;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      g.gain.value = 0.52;
      src.connect(g);
      g.connect(this.sfxGain);
      this.shootSource = src;
      src.onended = () => {
        if (this.shootSource === src) {
          this.shootSource = null;
          if (this.shootActive) {
            this.triggerNextShootClip();
          }
        }
      };
      src.start(0);
      return;
    }

    // Non-overlapping fallback pulse while MP3 buffer is decoding
    this.tone(760, 260, 0.08, 'square', 0.16);
    this.shootFallbackTimer = window.setTimeout(() => {
      this.shootFallbackTimer = null;
      if (this.shootActive) this.triggerNextShootClip();
    }, 150);
  }

  testSound(): void {
    this.unlock();
    if (!this.playBufferSfx('parry', 0.9)) {
      this.tone(523.25, 659.25, 0.12, 'triangle', 0.48, 0);
      this.tone(659.25, 783.99, 0.14, 'triangle', 0.48, 0.1);
      this.tone(783.99, 1046.5, 0.24, 'sine', 0.52, 0.2);
    }
    if (this.musicAudio && this.currentTrack !== 'none' && this.musicAudio.paused && this.musicVol > 0.01) {
      this.musicAudio.play().catch(() => {});
    }
  }

  setVolumes(music: number, sfx: number): void {
    this.musicVol = Math.max(0, Math.min(1, music));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    if (this.musicAudio) {
      this.musicAudio.volume = this.musicVol * 0.58;
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVol * 0.42, this.ctx.currentTime, 0.04);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.85, this.ctx.currentTime, 0.04);
    }
  }

  playMusic(track: MusicTrack): void {
    this.unlock();
    if (track === 'none') {
      this.stopMusic();
      return;
    }

    const nextUrl = MUSIC_URLS[track] ?? null;

    // Seamless continuation when switching between screens sharing the same MP3 (e.g. title <-> map)
    if (nextUrl && nextUrl === this.currentMusicUrl && this.musicAudio) {
      this.currentTrack = track;
      this.musicAudio.volume = this.musicVol * 0.58;
      if (this.musicAudio.paused && this.musicVol > 0.01) {
        this.musicAudio.play().catch(() => {});
      }
      return;
    }

    if (track === this.currentTrack && (this.timerId !== null || (this.musicAudio && !this.musicAudio.paused))) {
      return;
    }

    this.stopMusic();
    this.currentTrack = track;

    if (nextUrl) {
      this.currentMusicUrl = nextUrl;
      let el = this.musicAudioCache.get(nextUrl);
      if (!el) {
        el = new Audio(nextUrl);
        el.loop = true;
        el.preload = 'auto';
        this.musicAudioCache.set(nextUrl, el);
      }
      el.currentTime = 0;
      el.volume = this.musicVol * 0.58;
      this.musicAudio = el;
      if (this.musicVol > 0.01) {
        el.play().catch(() => {
          // Will resume automatically on next user click/keydown inside unlock()
        });
      }
      return;
    }

    // Fallback ragtime synth (used for Mausoleum I & II haunting organ loops)
    this.startLoop(track);
  }

  private startLoop(track: Exclude<MusicTrack, 'none'>): void {
    const def = TRACKS[track];
    const stepMs = (60000 / def.bpm) / 2;
    this.stepIndex = 0;

    const tick = () => {
      if (this.currentTrack !== track) return;
      this.scheduleMusicStep(def, this.stepIndex);
      const nextDelay =
        def.swing && this.stepIndex % 2 === 0
          ? stepMs * 1.22
          : def.swing
          ? stepMs * 0.78
          : stepMs;
      this.stepIndex++;
      this.timerId = window.setTimeout(tick, nextDelay);
    };
    this.timerId = window.setTimeout(tick, 20);
  }

  stopMusic(): void {
    this.stopShootSound();
    this.currentTrack = 'none';
    this.currentMusicUrl = null;
    if (this.musicAudio) {
      this.musicAudio.pause();
      this.musicAudio.currentTime = 0;
      this.musicAudio = null;
    }
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleMusicStep(def: TrackDef, step: number): void {
    if (!this.ctx || !this.musicGain || this.musicVol <= 0.01) return;
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
      return;
    }
    const now = this.ctx.currentTime;

    if (step % 2 === 0) {
      const bassNote = def.bass[Math.floor(step / 2) % def.bass.length];
      const bf = NOTE_FREQ[bassNote];
      if (bf) {
        const osc = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = def.bassWave;
        osc.frequency.setValueAtTime(bf, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(520, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.55, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(flt);
        flt.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.24);
      }
      if (step % 4 === 0) {
        const k = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        k.type = 'sine';
        k.frequency.setValueAtTime(124, now);
        k.frequency.exponentialRampToValueAtTime(42, now + 0.09);
        kg.gain.setValueAtTime(0.38, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        k.connect(kg);
        kg.connect(this.musicGain);
        k.start(now);
        k.stop(now + 0.12);
      }
    } else {
      this.playBrushHat(now, step % 4 === 3 ? 0.22 : 0.13);
    }

    const mNote = def.melody[step % def.melody.length];
    if (mNote && mNote !== '_') {
      const mf = NOTE_FREQ[mNote];
      if (mf) {
        const osc = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = def.leadWave;
        osc.frequency.setValueAtTime(mf, now);
        osc.frequency.linearRampToValueAtTime(mf * 1.007, now + 0.08);
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(mf * 1.65, now);
        flt.Q.value = 0.65;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.36, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(flt);
        flt.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.22);
      }
    }
  }

  private playBrushHat(time: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const bufLen = Math.floor(this.ctx.sampleRate * 0.05);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(time);
  }

  private tone(
    freq1: number,
    freq2: number,
    dur: number,
    type: OscillatorType,
    vol = 0.45,
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxGain || this.sfxVol <= 0.01) return;
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
      return;
    }
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq1, now);
    if (freq2 !== freq1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), now + dur);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noise(
    dur: number,
    freq: number,
    vol = 0.36,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxGain || this.sfxVol <= 0.01 || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const bufLen = Math.max(100, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 1.3);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(flt);
    flt.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  playSfx(name: string): void {
    this.unlock();
    switch (name) {
      case 'footstep': {
        const now = performance.now();
        if (now - this.lastStepTime < 150) return;
        this.lastStepTime = now;
        this.tone(210 + Math.random() * 55, 85, 0.05, 'triangle', 0.22);
        this.noise(0.036, 1200, 0.16, 'bandpass');
        break;
      }
      case 'shoot':
      case 'shoot_spread':
      case 'shoot_chaser':
      case 'shoot_roundabout':
      case 'shoot_lobber': {
        // Delegated to non-overlapping sequential setShootingSound loop
        break;
      }
      case 'jump':
        if (!this.playBufferSfx('jump', 0.85)) {
          this.tone(210, 580, 0.17, 'triangle', 0.42);
          this.tone(310, 760, 0.12, 'sine', 0.24, 0.02);
        }
        break;
      case 'land':
        this.noise(0.08, 290, 0.34, 'lowpass');
        this.tone(120, 62, 0.085, 'triangle', 0.28);
        break;
      case 'dash':
        this.noise(0.16, 1500, 0.42, 'bandpass');
        this.tone(440, 160, 0.13, 'sine', 0.25);
        break;
      case 'parry':
        if (!this.playBufferSfx('parry', 0.95)) {
          this.tone(659, 1318, 0.25, 'triangle', 0.62);
          this.tone(987, 1975, 0.34, 'sine', 0.5);
          this.tone(1318, 2093, 0.28, 'sine', 0.38, 0.04);
          this.noise(0.06, 2600, 0.36, 'highpass');
        }
        break;
      case 'parry_revive':
        if (!this.playBufferSfx('parry_revive', 0.98, 1.12)) {
          this.tone(523, 1046, 0.25, 'triangle', 0.6);
          this.tone(659, 1318, 0.3, 'sine', 0.52, 0.06);
          this.tone(784, 1568, 0.4, 'sine', 0.54, 0.12);
        }
        break;
      case 'ex':
        this.tone(180, 880, 0.28, 'sawtooth', 0.46);
        this.tone(520, 260, 0.4, 'triangle', 0.48);
        this.noise(0.3, 950, 0.4, 'bandpass');
        break;
      case 'hurt':
        this.tone(280, 88, 0.26, 'sawtooth', 0.54);
        this.noise(0.2, 420, 0.44, 'lowpass');
        break;
      case 'hit':
        this.tone(520, 240, 0.04, 'triangle', 0.11);
        break;
      case 'phase':
        this.tone(220, 620, 0.35, 'sawtooth', 0.38);
        this.tone(330, 880, 0.42, 'triangle', 0.32);
        break;
      case 'bell':
        this.tone(1046, 1040, 0.65, 'sine', 0.58);
        this.tone(1568, 1558, 0.55, 'triangle', 0.36);
        break;
      case 'knockout':
        if (!this.playBufferSfx('knockout', 1.0)) {
          this.tone(1046, 1036, 0.95, 'sine', 0.7);
          this.tone(1318, 1308, 0.85, 'triangle', 0.48);
          this.tone(1568, 1558, 0.85, 'sine', 0.36, 0.14);
          this.noise(0.95, 780, 0.54, 'bandpass', 0.05);
        }
        break;
      case 'tally_tick':
        this.tone(740, 920, 0.08, 'triangle', 0.4);
        break;
      case 'grade_stamp':
        this.tone(180, 72, 0.22, 'sawtooth', 0.5);
        this.tone(523, 523, 0.45, 'triangle', 0.48, 0.04);
        this.tone(659, 659, 0.45, 'triangle', 0.44, 0.08);
        this.tone(784, 1046, 0.55, 'sine', 0.52, 0.12);
        break;
      case 'coin':
        this.tone(987, 1318, 0.16, 'sine', 0.5);
        this.tone(1318, 1568, 0.22, 'triangle', 0.4, 0.07);
        break;
      case 'victory':
        this.tone(523, 523, 0.16, 'triangle', 0.48, 0);
        this.tone(659, 659, 0.16, 'triangle', 0.48, 0.12);
        this.tone(784, 784, 0.16, 'triangle', 0.48, 0.24);
        this.tone(1046, 1046, 0.52, 'triangle', 0.56, 0.36);
        break;
      case 'defeat':
        if (!this.playBufferSfx('defeat', 0.95)) {
          this.tone(392, 370, 0.22, 'sawtooth', 0.35, 0);
          this.tone(349, 329, 0.22, 'sawtooth', 0.35, 0.22);
          this.tone(311, 293, 0.22, 'sawtooth', 0.35, 0.44);
          this.tone(261, 185, 0.65, 'sawtooth', 0.38, 0.66);
        }
        break;
      case 'click':
        this.tone(640, 420, 0.055, 'triangle', 0.34);
        break;
      case 'ghost_hit':
        this.tone(420, 140, 0.28, 'sawtooth', 0.46);
        break;
      case 'super_art':
        this.tone(261, 523, 0.22, 'sawtooth', 0.48);
        this.tone(392, 784, 0.35, 'triangle', 0.44, 0.08);
        this.tone(523, 1046, 0.45, 'sine', 0.5, 0.16);
        break;
      case 'kettle_whistle':
        this.tone(920, 1480, 0.48, 'sine', 0.44);
        this.noise(0.45, 2800, 0.3, 'bandpass');
        break;
      case 'kettle_clang':
        this.tone(420, 180, 0.2, 'square', 0.38);
        this.tone(640, 290, 0.22, 'triangle', 0.34);
        break;
      case 'kettle_steam':
        this.noise(0.35, 1900, 0.36, 'highpass');
        break;
      case 'velvet_chime':
        this.tone(880, 1175, 0.28, 'sine', 0.4);
        this.tone(1318, 987, 0.28, 'triangle', 0.28);
        break;
      case 'velvet_fan':
        this.noise(0.18, 2200, 0.3, 'bandpass');
        this.tone(587, 392, 0.14, 'triangle', 0.26);
        break;
      case 'velvet_opera':
        this.tone(523, 784, 0.42, 'sine', 0.4);
        this.tone(526, 788, 0.42, 'triangle', 0.26);
        break;
      case 'velvet_bonk':
        this.tone(240, 90, 0.22, 'triangle', 0.5);
        this.noise(0.12, 340, 0.34, 'lowpass');
        break;
      case 'barnacle_horn':
        this.tone(110, 96, 0.65, 'sawtooth', 0.46);
        this.tone(165, 144, 0.62, 'triangle', 0.34);
        break;
      case 'barnacle_cannon':
        this.tone(150, 48, 0.32, 'triangle', 0.56);
        this.noise(0.32, 380, 0.48, 'lowpass');
        break;
      case 'barnacle_clack':
        this.tone(680, 260, 0.08, 'square', 0.34);
        break;
      case 'barnacle_bubble':
        this.tone(240, 660, 0.12, 'sine', 0.34);
        break;
      case 'duck_hit':
        this.tone(587, 880, 0.09, 'triangle', 0.4);
        this.tone(880, 1175, 0.1, 'sine', 0.26);
        break;
      case 'clock_tick':
        this.tone(920, 680, 0.06, 'square', 0.28);
        break;
      case 'clock_gong':
        this.tone(196, 192, 0.9, 'sine', 0.6);
        this.tone(294, 290, 0.7, 'triangle', 0.4);
        break;
      case 'shatter_crash':
        this.tone(260, 58, 0.24, 'sawtooth', 0.58);
        this.noise(0.32, 340, 0.58, 'lowpass', 0.05);
        this.noise(0.45, 3200, 0.52, 'highpass', 0.08);
        this.tone(1840, 920, 0.14, 'triangle', 0.38, 0.09);
        this.tone(2420, 1180, 0.12, 'sine', 0.32, 0.14);
        this.tone(1520, 740, 0.16, 'square', 0.22, 0.2);
        this.tone(2120, 880, 0.14, 'triangle', 0.28, 0.26);
        break;
      case 'fire_burn':
        this.noise(0.75, 620, 0.55, 'bandpass', 0);
        this.noise(0.55, 2200, 0.38, 'highpass', 0.08);
        this.tone(160, 480, 0.45, 'sawtooth', 0.34, 0.02);
        this.tone(320, 110, 0.5, 'triangle', 0.32, 0.25);
        break;
    }
  }
}
