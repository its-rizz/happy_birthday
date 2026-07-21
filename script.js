document.addEventListener('DOMContentLoaded', () => {

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- stars ---------- */
  const starsWrap = document.getElementById('stars');
  for(let i=0;i<70;i++){
    const s = document.createElement('span');
    s.style.left = Math.random()*100 + 'vw';
    s.style.top = Math.random()*100 + 'vh';
    s.style.animationDelay = (Math.random()*3) + 's';
    s.style.width = s.style.height = (Math.random()*2+1) + 'px';
    starsWrap.appendChild(s);
  }

  /* ---------- balloons (poppable) ---------- */
  const balloonWrap = document.getElementById('balloons');
  const BALLOON_COLORS = ['#ff8fb3','#ffd479','#c9a7ff','#7ee6c0','#ff9d6a'];
  function spawnBalloon(i){
    const b = document.createElement('div');
    b.className = 'balloon';
    b.style.left = Math.random()*90 + 'vw';
    const color = BALLOON_COLORS[i % BALLOON_COLORS.length];
    b.style.background = `radial-gradient(circle at 35% 30%, #fff8, ${color})`;
    const dur = 14 + Math.random()*10;
    b.style.animationDuration = dur + 's';
    b.style.animationDelay = (Math.random()*dur) + 's';
    b.dataset.color = color;
    b.addEventListener('click', (e) => popBalloon(b, e, color));
    balloonWrap.appendChild(b);
  }
  for(let i=0;i<9;i++) spawnBalloon(i);

  function popBalloon(b, e, color){
    if(b.classList.contains('pop')) return;
    b.classList.add('pop');
    BdayAudio.playPop();
    const r = b.getBoundingClientRect();
    burstParticles(r.left + r.width/2, r.top + r.height/2, 26, [color, '#fff', '#ffd479']);
    setTimeout(() => { b.remove(); spawnBalloon(Math.floor(Math.random()*BALLOON_COLORS.length)); }, 300);
  }

  /* ---------- particle engine (confetti + fireworks + sparks) ---------- */
  const canvas = document.getElementById('confetti-canvas');
  const cctx = canvas.getContext('2d');
  function resizeCanvas(){ canvas.width = innerWidth; canvas.height = innerHeight; }
  resizeCanvas();
  addEventListener('resize', resizeCanvas);

  const PALETTE = ['#ffd479','#ff8fb3','#c9a7ff','#7ee6c0','#ffffff','#ff9d6a'];
  let particles = [];
  let running = false;

  function burstParticles(x, y, count, colors){
    colors = colors || PALETTE;
    for(let i=0;i<count;i++){
      const a = Math.random()*Math.PI*2, sp = 3 + Math.random()*7;
      particles.push({
        type:'confetti', x, y,
        vx:Math.cos(a)*sp, vy:Math.sin(a)*sp - 4,
        gravity:0.18+Math.random()*0.08,
        size:5+Math.random()*6,
        color:colors[Math.floor(Math.random()*colors.length)],
        rot:Math.random()*6.28, rotSpeed:(Math.random()-0.5)*0.3,
        life:0, maxLife:90+Math.random()*40
      });
    }
    ensureLoop();
  }

  function launchFirework(targetX, targetY){
    // rocket rises to target, then explodes
    particles.push({
      type:'rocket',
      x:targetX, y:canvas.height,
      vx:(Math.random()-0.5)*1.2, vy:-(9+Math.random()*2),
      targetY:targetY, color:PALETTE[Math.floor(Math.random()*PALETTE.length)],
      life:0, maxLife:200
    });
    BdayAudio.playFirework();
    ensureLoop();
  }

  function explode(x, y, color){
    const n = 46 + Math.floor(Math.random()*24);
    const hue = color;
    for(let i=0;i<n;i++){
      const a = (Math.PI*2*i)/n + Math.random()*0.1;
      const sp = 2.5 + Math.random()*4.5;
      particles.push({
        type:'spark2', x, y,
        vx:Math.cos(a)*sp, vy:Math.sin(a)*sp,
        gravity:0.05, size:2.5+Math.random()*2,
        color: Math.random()<0.3 ? '#fff' : hue,
        life:0, maxLife:60+Math.random()*30, trail:true
      });
    }
  }

  function ensureLoop(){ if(!running) loop(); }
  function loop(){
    running = true;
    cctx.clearRect(0,0,canvas.width,canvas.height);
    for(const p of particles){
      p.life++;
      if(p.type === 'rocket'){
        p.x += p.vx; p.y += p.vy; p.vy += 0.12;
        cctx.save();
        cctx.globalAlpha = 1;
        cctx.fillStyle = p.color;
        cctx.beginPath(); cctx.arc(p.x, p.y, 2.5, 0, 6.28); cctx.fill();
        // spark tail
        cctx.globalAlpha = .4;
        cctx.fillRect(p.x-1, p.y, 2, 8);
        cctx.restore();
        if(p.y <= p.targetY || p.vy >= 0){ explode(p.x, p.y, p.color); p.life = p.maxLife; }
      } else if(p.type === 'confetti'){
        p.vy += p.gravity; p.x += p.vx; p.y += p.vy; p.rot += p.rotSpeed;
        const alpha = Math.max(0, 1 - p.life/p.maxLife);
        cctx.save(); cctx.globalAlpha = alpha; cctx.translate(p.x,p.y); cctx.rotate(p.rot);
        cctx.fillStyle = p.color; cctx.fillRect(-p.size/2,-p.size/4,p.size,p.size/2); cctx.restore();
      } else if(p.type === 'spark2'){
        p.vy += p.gravity; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy;
        const alpha = Math.max(0, 1 - p.life/p.maxLife);
        cctx.save(); cctx.globalAlpha = alpha;
        cctx.fillStyle = p.color;
        cctx.shadowBlur = 8; cctx.shadowColor = p.color;
        cctx.beginPath(); cctx.arc(p.x,p.y,p.size,0,6.28); cctx.fill();
        cctx.restore();
      }
    }
    particles = particles.filter(p => p.life < p.maxLife && p.y < canvas.height + 60);
    if(particles.length){ requestAnimationFrame(loop); }
    else { running = false; cctx.clearRect(0,0,canvas.width,canvas.height); }
  }

  function finaleFireworks(){
    let n = 0;
    const iv = setInterval(() => {
      launchFirework(canvas.width*(0.2+Math.random()*0.6), canvas.height*(0.2+Math.random()*0.3));
      if(++n >= 6) clearInterval(iv);
    }, 350);
  }

  /* ---------- tap-anywhere fireworks ---------- */
  function isInteractive(el){
    return el.closest('button, a, .candle, .balloon, .envelope, .reason-card, .gift, .carousel, .polaroid, .lightbox, input, .sound-toggle');
  }
  document.addEventListener('click', (e) => {
    if(document.getElementById('intro').classList.contains('hide') === false) return;
    if(isInteractive(e.target)) return;
    launchFirework(e.clientX, e.clientY);
  });

  /* ---------- sparkle cursor trail ---------- */
  const trailWrap = document.getElementById('cursor-trail');
  let lastSpark = 0;
  function addSpark(x, y){
    const now = performance.now();
    if(now - lastSpark < 40) return;
    lastSpark = now;
    const s = document.createElement('span');
    s.className = 'spark';
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    s.style.background = `radial-gradient(circle, #fff, ${PALETTE[Math.floor(Math.random()*PALETTE.length)]} 55%, transparent 72%)`;
    trailWrap.appendChild(s);
    setTimeout(() => s.remove(), 800);
  }
  if(!reduceMotion){
    addEventListener('pointermove', (e) => addSpark(e.clientX, e.clientY), {passive:true});
  }

  /* ---------- intro gift ---------- */
  const intro = document.getElementById('intro');
  const gift = document.getElementById('gift');
  let opened = false;
  function openGift(){
    if(opened) return;
    opened = true;
    gift.classList.add('opening');
    const r = gift.getBoundingClientRect();
    burstParticles(r.left + r.width/2, r.top + r.height/2, 160);
    // auto-start music on this user gesture
    const on = BdayAudio.toggleMusic();
    soundBtn.classList.toggle('on', on);
    soundBtn.querySelector('.sound-icon').textContent = on ? '🔊' : '🔈';
    setTimeout(() => { launchFirework(canvas.width*0.35, canvas.height*0.3); }, 250);
    setTimeout(() => { launchFirework(canvas.width*0.65, canvas.height*0.28); }, 550);
    setTimeout(() => intro.classList.add('hide'), 850);
  }
  gift.addEventListener('click', openGift);
  gift.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' ') openGift(); });

  /* ---------- sound toggle ---------- */
  const soundBtn = document.getElementById('sound-toggle');
  soundBtn.addEventListener('click', () => {
    const on = BdayAudio.toggleMusic();
    soundBtn.classList.toggle('on', on);
    soundBtn.querySelector('.sound-icon').textContent = on ? '🔊' : '🔈';
  });

  /* ---------- scroll cta ---------- */
  document.getElementById('scroll-cta').addEventListener('click', () => {
    document.getElementById('cake-section').scrollIntoView({behavior:'smooth'});
  });

  /* ---------- candles ---------- */
  const CANDLE_COUNT = 5;
  const candlesWrap = document.getElementById('candles');
  const cakeHint = document.getElementById('cake-hint');
  const wishReveal = document.getElementById('wish-reveal');
  let litCount = CANDLE_COUNT;

  function buildCandles(){
    candlesWrap.innerHTML = '';
    litCount = CANDLE_COUNT;
    wishReveal.classList.remove('show');
    cakeHint.textContent = 'touch each flame to blow it out';
    for(let i=0;i<CANDLE_COUNT;i++){
      const candle = document.createElement('div');
      candle.className = 'candle';
      candle.innerHTML = `
        <div class="wick"></div>
        <div class="candle-glow"></div>
        <div class="flame-wrap"><div class="flame"></div></div>`;
      candle.addEventListener('click', () => extinguish(candle));
      candlesWrap.appendChild(candle);
    }
  }

  function extinguish(candle){
    if(candle.classList.contains('out')) return;
    candle.classList.add('out');
    BdayAudio.playBlow();
    const smoke = document.createElement('div');
    smoke.className = 'smoke';
    candle.appendChild(smoke);
    setTimeout(() => smoke.remove(), 1200);
    litCount--;
    if(litCount === 0){
      cakeHint.textContent = 'all candles out — wish made! 🎆';
      setTimeout(() => {
        wishReveal.classList.add('show');
        const rect = candlesWrap.getBoundingClientRect();
        burstParticles(rect.left + rect.width/2, rect.top + window.scrollY, 140);
        BdayAudio.playCheer();
        finaleFireworks();
      }, 300);
    }
  }
  document.getElementById('relight-btn').addEventListener('click', buildCandles);
  buildCandles();

  /* ---------- cake pointer tilt ---------- */
  const cake = document.getElementById('cake');
  const cakeStage = cake.closest('.cake-stage');
  if(!reduceMotion){
    cakeStage.addEventListener('pointermove', (e) => {
      const r = cakeStage.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width/2)) / r.width;
      const dy = (e.clientY - (r.top + r.height/2)) / r.height;
      cake.style.transform = `rotateY(${dx*12}deg) rotateX(${-dy*10}deg)`;
    });
    cakeStage.addEventListener('pointerleave', () => { cake.style.transform = ''; });
  }

  /* ---------- reasons cards ---------- */
  const REASONS = [
    {emoji:'😊', label:'your smile', back:'It lights up every room and makes everyone around you feel at home.'},
    {emoji:'💛', label:'your heart', back:'So kind and caring — you always know exactly what to say.'},
    {emoji:'✨', label:'your spirit', back:'You bring magic and laughter into the most ordinary days.'},
    {emoji:'🌸', label:'your grace', back:'You handle everything with such warmth and strength.'},
    {emoji:'🎵', label:'your energy', back:'Being around you is like a favorite song on repeat.'},
    {emoji:'🌟', label:'just you', back:'Simply being you is more than enough. Never change.'}
  ];
  const reasonsGrid = document.getElementById('reasons-grid');
  REASONS.forEach((r) => {
    const card = document.createElement('div');
    card.className = 'reason-card';
    card.innerHTML = `
      <div class="reason-inner">
        <div class="reason-face reason-front">
          <div class="reason-emoji">${r.emoji}</div>
          <div class="reason-label">${r.label}</div>
        </div>
        <div class="reason-face reason-back">${r.back}</div>
      </div>`;
    card.addEventListener('click', () => { card.classList.toggle('flipped'); BdayAudio.playPop(); });
    reasonsGrid.appendChild(card);
  });

  /* ---------- reveal-on-scroll for reason cards ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry, idx) => {
      if(entry.isIntersecting){
        const cards = [...reasonsGrid.children];
        cards.forEach((c, i) => { c.style.animationDelay = (i*0.09) + 's'; c.classList.add('in'); });
        io.disconnect();
      }
    });
  }, {threshold:0.2});
  io.observe(reasonsGrid);

  /* ---------- gallery / carousel ---------- */
  const track = document.getElementById('carousel-track');
  const dotsWrap = document.getElementById('carousel-dots');
  const carousel = document.getElementById('carousel');
  const emptyMsg = document.getElementById('carousel-empty');
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const images = (typeof BDAY_IMAGES !== 'undefined') ? BDAY_IMAGES : [];
  let current = 0, autoTimer = null;
  let goTo = () => {};

  if(images.length === 0){
    carousel.style.display = 'none';
    emptyMsg.style.display = 'block';
  } else {
    images.forEach((src) => {
      const slide = document.createElement('div');
      slide.className = 'carousel-slide';
      const img = document.createElement('img');
      img.src = src; img.alt = 'Sakshi'; img.loading = 'lazy';
      slide.appendChild(img); track.appendChild(slide);
      dotsWrap.appendChild(document.createElement('span'));
    });
    goTo = (index) => {
      current = (index + images.length) % images.length;
      track.style.transform = `translateX(-${current*100}%)`;
      [...dotsWrap.children].forEach((d,i) => d.classList.toggle('active', i === current));
    };
    goTo(0);
    const resetAuto = () => {
      if(images.length <= 1) return;
      clearInterval(autoTimer);
      autoTimer = setInterval(() => goTo(current+1), 4000);
    };
    prevBtn.addEventListener('click', () => { goTo(current-1); resetAuto(); });
    nextBtn.addEventListener('click', () => { goTo(current+1); resetAuto(); });
    [...dotsWrap.children].forEach((d,i) => d.addEventListener('click', () => { goTo(i); resetAuto(); }));
    if(images.length > 1) autoTimer = setInterval(() => goTo(current+1), 4000);

    let touchStartX = 0, touchDeltaX = 0, dragging = false;
    track.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; dragging = true; track.style.transition = 'none'; }, {passive:true});
    track.addEventListener('touchmove', (e) => {
      if(!dragging) return;
      touchDeltaX = e.touches[0].clientX - touchStartX;
      track.style.transform = `translateX(calc(-${current*100}% + ${touchDeltaX}px))`;
    }, {passive:true});
    track.addEventListener('touchend', () => {
      dragging = false; track.style.transition = '';
      if(Math.abs(touchDeltaX) > 50) goTo(touchDeltaX < 0 ? current+1 : current-1);
      else goTo(current);
      touchDeltaX = 0; resetAuto();
    });
  }

  /* ---------- photo album + lightbox ---------- */
  const albumGrid = document.getElementById('album-grid');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbCap = document.getElementById('lightbox-caption');
  let lbIndex = 0;

  const showLightbox = (i) => {
    lbIndex = (i + images.length) % images.length;
    lbImg.src = images[lbIndex];
    lbCap.textContent = `${lbIndex + 1} of ${images.length}`;
    if(!lightbox.classList.contains('open')){
      lightbox.classList.add('open');
      setTimeout(() => lightbox.classList.add('visible'), 20);
      document.body.style.overflow = 'hidden';
      clearInterval(autoTimer);
    }
  };
  const hideLightbox = () => {
    lightbox.classList.remove('visible');
    setTimeout(() => lightbox.classList.remove('open'), 300);
    document.body.style.overflow = '';
    if(images.length > 1) autoTimer = setInterval(() => goTo(current+1), 4000);
  };

  if(images.length === 0){
    albumGrid.style.display = 'none';
    document.querySelector('.album-title').style.display = 'none';
  } else {
    images.forEach((src, i) => {
      const card = document.createElement('div');
      card.className = 'polaroid';
      card.tabIndex = 0;
      card.setAttribute('role','button');
      card.setAttribute('aria-label', `Open photo ${i+1}`);
      card.style.setProperty('--tilt', ((i % 2 ? 1 : -1) * (1 + (i % 3))) + 'deg');
      card.style.transitionDelay = Math.min(i * 60, 600) + 'ms';

      const img = document.createElement('img');
      img.src = src; img.alt = `Sakshi, photo ${i+1}`; img.loading = 'lazy';

      const cap = document.createElement('span');
      cap.className = 'polaroid-cap';
      cap.textContent = `moment ${i+1}`;

      card.append(img, cap);
      card.addEventListener('click', () => showLightbox(i));
      card.addEventListener('keydown', (e) => {
        if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); showLightbox(i); }
      });
      albumGrid.appendChild(card);
    });

    const albumIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if(entry.isIntersecting){
          entry.target.classList.add('in');
          albumIO.unobserve(entry.target);
        }
      });
    }, {threshold:0.15});
    [...albumGrid.children].forEach((c) => albumIO.observe(c));

    document.getElementById('lightbox-close').addEventListener('click', hideLightbox);
    document.getElementById('lightbox-prev').addEventListener('click', () => showLightbox(lbIndex-1));
    document.getElementById('lightbox-next').addEventListener('click', () => showLightbox(lbIndex+1));
    lightbox.addEventListener('click', (e) => { if(e.target === lightbox) hideLightbox(); });
    document.addEventListener('keydown', (e) => {
      if(!lightbox.classList.contains('open')) return;
      if(e.key === 'Escape') hideLightbox();
      else if(e.key === 'ArrowLeft') showLightbox(lbIndex-1);
      else if(e.key === 'ArrowRight') showLightbox(lbIndex+1);
    });

    let lbStartX = 0;
    lightbox.addEventListener('touchstart', (e) => { lbStartX = e.touches[0].clientX; }, {passive:true});
    lightbox.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - lbStartX;
      if(Math.abs(dx) > 60) showLightbox(dx < 0 ? lbIndex+1 : lbIndex-1);
    });
  }

  /* ---------- shooting stars ---------- */
  const shootWrap = document.getElementById('shooting-stars');
  function shootStar(){
    const s = document.createElement('div');
    s.className = 'shooting-star';
    s.style.left = (30 + Math.random()*60) + 'vw';
    s.style.top = (Math.random()*40) + 'vh';
    shootWrap.appendChild(s);
    setTimeout(() => s.remove(), 1300);
  }
  if(!reduceMotion){
    const scheduleStar = () => {
      shootStar();
      setTimeout(scheduleStar, 2500 + Math.random()*4500);
    };
    setTimeout(scheduleStar, 2000);
  }

  /* ---------- countdown to birthday ---------- */
  const cdSection = document.getElementById('countdown-section');
  const cdSub = document.getElementById('countdown-sub');
  const cdDone = document.getElementById('countdown-done');
  const elDays = document.getElementById('cd-days');
  const elHours = document.getElementById('cd-hours');
  const elMins = document.getElementById('cd-mins');
  const elSecs = document.getElementById('cd-secs');
  // Birthday: 22 July. Target the next 22 July midnight from "now".
  function birthdayTarget(){
    const now = new Date();
    let year = now.getFullYear();
    let t = new Date(year, 6, 22, 0, 0, 0, 0); // month 6 = July
    // if this year's birthday midnight already passed by more than the day itself, roll to next year
    const endOfBirthday = new Date(year, 6, 23, 0, 0, 0, 0);
    if(now >= endOfBirthday){ t = new Date(year+1, 6, 22, 0, 0, 0, 0); }
    return t;
  }
  const target = birthdayTarget();
  let celebrated = false;
  const pad = (n) => String(n).padStart(2,'0');
  function setNum(el, val){
    const v = pad(val);
    if(el.textContent !== v){ el.textContent = v; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
  }
  function tickCountdown(){
    const now = new Date();
    // "It's your day" window: from birthday midnight through end of the 22nd
    const isBirthdayNow = now >= target && now < new Date(target.getFullYear(), 6, 23, 0,0,0,0);
    let diff = target - now;
    if(diff <= 0 || isBirthdayNow){
      cdSection.classList.add('done');
      if(!celebrated){
        celebrated = true;
        cdSub.textContent = '';
        setTimeout(() => {
          const r = cdDone.getBoundingClientRect();
          burstParticles(innerWidth/2, r.top + window.scrollY + 40, 150);
          finaleFireworks();
        }, 400);
      }
      return;
    }
    const secs = Math.floor(diff/1000);
    setNum(elDays, Math.floor(secs/86400));
    setNum(elHours, Math.floor((secs%86400)/3600));
    setNum(elMins, Math.floor((secs%3600)/60));
    setNum(elSecs, secs%60);
  }
  tickCountdown();
  setInterval(tickCountdown, 1000);

  /* ---------- wish lanterns ---------- */
  const lanternWrap = document.getElementById('lanterns');
  const wishInput = document.getElementById('wish-input');
  const wishRelease = document.getElementById('wish-release');
  const lanternNote = document.getElementById('lantern-note');
  const LANTERN_EMOJIS = ['🏮','🎈','🪔','✨','💫'];
  function releaseLantern(){
    const text = (wishInput.value || '').trim();
    const lantern = document.createElement('div');
    lantern.className = 'lantern';
    lantern.style.left = (12 + Math.random()*76) + 'vw';
    const dur = 9 + Math.random()*4;
    lantern.style.animationDuration = dur + 's';
    const emoji = LANTERN_EMOJIS[Math.floor(Math.random()*2)]; // mostly 🏮/🎈
    lantern.innerHTML = `<span class="lantern-glow">🏮</span>${text ? `<span class="lantern-text">${text.replace(/</g,'&lt;')}</span>` : ''}`;
    lanternWrap.appendChild(lantern);
    setTimeout(() => lantern.remove(), dur*1000);
    BdayAudio.playPop();
    lanternNote.textContent = text ? '🌙 Your wish is drifting up to the stars…' : '🌙 A lantern floats up into the night…';
    lanternNote.classList.add('show');
    wishInput.value = '';
  }
  wishRelease.addEventListener('click', releaseLantern);
  wishInput.addEventListener('keydown', (e) => { if(e.key === 'Enter') releaseLantern(); });

  /* ---------- envelope / letter (typewriter) ---------- */
  const envelope = document.getElementById('envelope');
  const letter = document.getElementById('letter');
  const letterText = document.getElementById('letter-text');
  const fullText = letterText.textContent;
  letterText.textContent = '';
  let typed = false;
  envelope.addEventListener('click', () => {
    const opening = !envelope.classList.contains('open');
    envelope.classList.toggle('open');
    letter.classList.toggle('show');
    if(opening){
      BdayAudio.playPop();
      letter.scrollIntoView({behavior:'smooth', block:'center'});
      if(!typed){
        typed = true;
        let i = 0;
        const type = () => {
          if(i <= fullText.length){
            letterText.textContent = fullText.slice(0, i);
            i++;
            setTimeout(type, reduceMotion ? 0 : 22);
          }
        };
        setTimeout(type, 500);
      }
    }
  });

});
