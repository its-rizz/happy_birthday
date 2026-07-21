// Procedurally synthesized audio (no external files needed) using the Web Audio API.
const BdayAudio = (() => {
  let ctx = null;
  let musicTimer = null;
  let musicOn = false;
  let masterGain = null;

  function ensureCtx(){
    if(!ctx){
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.18;
      masterGain.connect(ctx.destination);
    }
    if(ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type='sine', gainPeak=0.5){
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gainPeak, start + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    o.connect(g);
    g.connect(masterGain);
    o.start(start);
    o.stop(start + dur + 0.05);
  }

  // "Happy Birthday" melody, gentle music-box style
  const MELODY = [
    [0,'C4',0.35],[0.35,'C4',0.2],[0.55,'D4',0.5],[1.05,'C4',0.5],[1.55,'F4',0.5],[2.05,'E4',0.9],
    [3.0,'C4',0.35],[3.35,'C4',0.2],[3.55,'D4',0.5],[4.05,'C4',0.5],[4.55,'G4',0.5],[5.05,'F4',0.9],
    [6.0,'C4',0.35],[6.35,'C4',0.2],[6.55,'C5',0.5],[7.05,'A4',0.5],[7.55,'F4',0.5],[8.05,'E4',0.5],[8.55,'D4',0.9],
    [9.5,'A#4',0.35],[9.85,'A#4',0.2],[10.05,'A4',0.5],[10.55,'F4',0.5],[11.05,'G4',0.5],[11.55,'F4',1.1]
  ];
  const NOTE_FREQ = {C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392.0,A4:440.0,'A#4':466.16,C5:523.25};
  const LOOP_LEN = 13.0;

  function scheduleLoop(){
    const now = ctx.currentTime + 0.1;
    MELODY.forEach(([t,note,dur])=>{
      tone(NOTE_FREQ[note], now + t, dur, 'triangle', 0.4);
      tone(NOTE_FREQ[note]/2, now + t, dur, 'sine', 0.15);
    });
    musicTimer = setTimeout(scheduleLoop, LOOP_LEN * 1000);
  }

  function startMusic(){
    ensureCtx();
    if(musicOn) return;
    musicOn = true;
    scheduleLoop();
  }
  function stopMusic(){
    musicOn = false;
    clearTimeout(musicTimer);
  }
  function toggleMusic(){
    if(musicOn){ stopMusic(); return false; }
    startMusic(); return true;
  }

  // Candle blow-out "whoosh": filtered noise burst
  function playBlow(){
    ensureCtx();
    const dur = 0.35;
    const bufferSize = ctx.sampleRate * dur;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for(let i=0;i<bufferSize;i++){
      data[i] = (Math.random()*2-1) * (1 - i/bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    noise.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    noise.start();
  }

  // Cheerful chime for "all candles out"
  function playCheer(){
    ensureCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f,i)=>{
      tone(f, now + i*0.09, 0.5, 'triangle', 0.35);
    });
  }

  function playPop(){
    ensureCtx();
    const now = ctx.currentTime;
    tone(880, now, 0.12, 'sine', 0.25);
    tone(1320, now+0.05, 0.12, 'sine', 0.18);
  }

  // Firework: rising whistle then a soft boom
  function playFirework(){
    ensureCtx();
    const now = ctx.currentTime;
    // whistle
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(500, now);
    o.frequency.exponentialRampToValueAtTime(1400, now + 0.4);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    o.connect(g); g.connect(masterGain);
    o.start(now); o.stop(now + 0.5);
    // boom
    const dur = 0.4;
    const buf = ctx.createBuffer(1, ctx.sampleRate*dur, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for(let i=0;i<d.length;i++){ d[i] = (Math.random()*2-1) * (1 - i/d.length); }
    const noise = ctx.createBufferSource(); noise.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=700;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.35, now+0.42);
    bg.gain.exponentialRampToValueAtTime(0.001, now+0.42+dur);
    noise.connect(lp); lp.connect(bg); bg.connect(masterGain);
    noise.start(now+0.42);
  }

  return { startMusic, stopMusic, toggleMusic, playBlow, playCheer, playPop, playFirework };
})();
