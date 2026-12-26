'use strict';
/*
 * The walkthrough: a short film drawn in HTML, played like a video.
 *
 * Every frame is a pure function of the clock: render(t) places everything for second t.
 * There are no per-scene timers or CSS animations, so pausing, seeking and replaying
 * always control everything on screen. To retime a moment, change its seconds below.
 */
(() => {
  const DURATION = 47;
  const POSTER_TIME = 12;
  // The silent preview on the entry page: the documents are read and their key details sorted.
  const PREVIEW = {from:23.8, to:31.8};
  // The only sentences in the film. While one is up, nothing else on screen moves.
  const LINES = [
    {from:.5,   to:4.6,  at:'top',    text:"A doctor sends patient records to the hospital online."},
    {from:10.4, to:14, at:'top',    text:'The details are spread across many documents.'},
    {from:14.4, to:17.6, at:'top',    text:'This app brings them together.'},
    {from:43.4, to:46.8, at:'middle', text:'The clinician still makes the decision.'}
  ];
  // Spoken by screen readers in place of the pictures.
  const NARRATION = [
    ...LINES.map(line => ({at:line.from, text:line.text})),
    {at:4.8,  text:"A visit note, blood test results and a medicine list are sent from the doctor's computer to the hospital's computer."},
    {at:18.2, text:'The documents are added to the app as one PDF, and the analysis is run.'},
    {at:26.4, text:'Key details are sorted. Findings: tired for two months, hemoglobin 10.1, low. Possible cause: ibuprofen every day. Still missing: iron level not tested.'},
    {at:32.6, text:'The review says the case is semi-urgent: low blood count, but stable.'},
    {at:35.4, text:'Possible conditions: iron deficiency anemia, high likelihood. Stomach ulcer, moderate. Celiac disease, low.'},
    {at:39.3, text:'Next steps: test iron level, plan an endoscopy. Missing: iron level, stool test.'}
  ].sort((a, b) => a.at - b.at);
  const narrationAt = t => NARRATION.reduce((found, item) => t >= item.at ? item.text : found, '');

  function createClock(duration, now = () => performance.now()) {
    let base = 0, startedAt = null;
    const time = () => Math.min(duration, base + (startedAt === null ? 0 : (now() - startedAt) / 1000));
    return {
      time,
      get playing() { return startedAt !== null; },
      play() { if (startedAt === null) startedAt = now(); },
      pause() { base = time(); startedAt = null; },
      seek(value) { base = Math.max(0, Math.min(duration, value)); if (startedAt !== null) startedAt = now(); }
    };
  }

  // Three documents a family doctor already holds. Only the details that matter are written out in full;
  // the rest starts, then trails off, so they read as real documents without asking to be read.
  const PHRASES = {
    tired:{group:'finding', text:'Tired for two months'},
    hemoglobin:{group:'finding', text:'Hemoglobin 10.1, low'},
    ibuprofen:{group:'clue', text:'Ibuprofen every day'},
    iron:{group:'missing', text:'Iron level not tested'}
  };
  const ORDER = Object.keys(PHRASES);
  const mark = key => `<span class="wt-phrase wt-${PHRASES[key].group}" data-phrase="${key}">${PHRASES[key].text}</span>`;
  const faint = (start, ...widths) => `<p class="wt-faint">${start}…</p>${widths.map(width => `<i class="wt-line" style="width:${width}%"></i>`).join('')}`;
  const row = (name, value) => `<p class="wt-faint wt-row"><span>${name}</span><span>${value}</span></p>`;
  const DOCUMENTS = [
    `<header><strong>Visit note</strong><span>Riverside Family Practice</span></header><h4>Reason for visit</h4><p>${mark('tired')}</p><h4>History</h4>${faint('High blood pressure', 92, 64)}<h4>Examination</h4>${faint('Blood pressure 128/76', 84, 90, 48)}<svg class="wt-signature" viewBox="0 0 110 34"><path d="M4 24C14 2 20 4 17 20s8 6 14-6 8 12 14 4 9-10 13-2 12 4 18-2 14 2 28-6" fill="none" stroke="#1f3f8f" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    `<header><strong>Blood test results</strong><span>City Laboratory</span></header><p class="wt-first">${mark('hemoglobin')}</p>${row('White cells', '6.2')}${row('Platelets', '310')}${row('Sodium', '139')}${row('Creatinine', '0.8')}${row('Glucose', '5.1')}<h4>Comments</h4><p>${mark('iron')}</p><i class="wt-line" style="width:72%"></i>`,
    `<header><strong>Medicine list</strong><span>Riverside Family Practice</span></header><h4>Current</h4><p>${mark('ibuprofen')}</p>${faint('Amlodipine 5 mg', 76)}<h4>Past</h4>${faint('Amoxicillin', 88, 57)}<h4>Allergies</h4>${faint('None known', 69)}`
  ];
  const bars = level => `<span class="wt-bars">${[1, 2, 3].map(n => `<i class="${n <= level ? 'on' : ''}"></i>`).join('')}</span>`;
  const group = (key, title) => `<div class="wt-group"><h3>${title}</h3>${ORDER.filter(k => PHRASES[k].group === key).map(k => `<span class="wt-chip wt-${key}" data-chip="${k}">${PHRASES[k].text}</span>`).join('')}</div>`;
  const condition = (name, level, word) => `<div class="wt-condition"><strong>${name}</strong><span>${bars(level)}${word}</span></div>`;

  const STAGE = `
    <div class="wt-scene" data-el="journey">
      <div class="wt-wire" data-el="wire"></div>
      <div class="wt-computer wt-sender"><div class="wt-screen">${'<i class="wt-sheet-icon"></i>'.repeat(3)}<span class="wt-status" data-el="sending"></span></div></div>
      <div class="wt-computer wt-receiver"><div class="wt-screen"><span class="wt-status" data-el="received"></span></div></div>
      <div class="wt-place wt-from"><svg viewBox="0 20 230 200"><path d="M20 92h190v128H20z" fill="#f3dfc1"/><path d="M4 96 115 26l111 70z" fill="#b5533c"/><path d="M92 150h46v70H92z" fill="#7a4a2e"/><circle cx="129" cy="187" r="3" fill="#f2c14e"/><path d="M36 146h40v36H36zM154 146h40v36h-40z" fill="#a9d3ec" stroke="#fff" stroke-width="4"/></svg>Doctor's office</div>
      <div class="wt-place wt-to"><svg viewBox="0 0 290 280"><path d="M0 110h290v170H0z" fill="#e3e5e8"/><path d="M60 30h170v250H60z" fill="#f7f7f8"/><rect x="118" y="6" width="54" height="54" rx="5" fill="#1f62b5"/><path d="M132 17v32M158 17v32M132 33h26" stroke="#fff" stroke-width="7"/><g fill="#9ccbe8"><path d="M78 118h34v28H78zM128 118h34v28h-34zM178 118h34v28h-34zM78 160h34v28H78zM128 160h34v28h-34zM178 160h34v28h-34zM14 130h32v28H14zM14 176h32v28H14zM244 130h32v28h-32zM244 176h32v28h-32z"/></g><path d="M96 220h98v60H96z" fill="#5f7383"/><path d="M144 220h3v60h-3z" fill="#f7f7f8"/><path d="M84 204h122v18H84z" fill="#d23b33"/></svg>Hospital</div>
    </div>
    <div class="wt-window" data-el="window"><div class="wt-window-bar">Clinical Decision Support</div><div class="wt-drop"><span data-el="file">patient-records.pdf</span></div><div class="wt-run" data-el="run"><span data-el="runLabel">Run live analysis</span></div></div>
    ${DOCUMENTS.map(page => `<div class="wt-page" data-doc>${page}<div class="wt-scan"></div></div>`).join('')}
    <div class="wt-veil" data-el="veil"></div>
    <div class="wt-groups" data-el="groups">${group('finding', 'What is wrong')}${group('clue', 'Possible cause')}${group('missing', 'Still missing')}</div>
    <div class="wt-review" data-el="review">
      <div class="wt-sheet" data-shows="35.3"></div>
      <div class="wt-urgent" data-shows="32.6"><strong>Semi-urgent</strong><span>Low blood count, but stable</span></div>
      <div class="wt-conditions" data-shows="35.4"><h3>Possible conditions</h3>${condition('Iron deficiency anemia', 3, 'High')}${condition('Stomach ulcer', 2, 'Moderate')}${condition('Celiac disease', 1, 'Low')}</div>
      <div class="wt-side" data-shows="39.3"><div><h3>Next steps</h3><ul><li>Test iron level</li><li>Plan an endoscopy</li></ul></div><div><h3>Still missing</h3><ul><li>Iron level</li><li>Stool test</li></ul></div></div>
    </div>
    ${LINES.map(line => `<p class="wt-say wt-say-${line.at}" data-line>${line.text}</p>`).join('')}
    <svg class="wt-cursor" data-el="cursor" viewBox="0 0 32 40"><path d="M3 2v29l8-7 6 13 6-3-6-12 11-1Z" fill="#fff" stroke="#1c1f23" stroke-width="2"/></svg>`;

  // Logical canvas sizes. The stage is laid out at this size, then scaled to fit its box.
  // Document positions are [centre x, centre y, scale], one per document.
  const LAYOUTS = {
    wide:{w:960, h:540, cursor:[640, 330], sent:[[125, 240, .22], [215, 240, .22], [305, 240, .22]], arrived:[[655, 240, .22], [745, 240, .22], [835, 240, .22]],
      poster:[[640, 250, .62], [752, 285, .62], [864, 320, .62]], read:[[185, 335, .92], [480, 335, .92], [775, 335, .92]],
      drop:[[464, 218, .62], [472, 226, .62], [480, 234, .62]], sort:[[180, 172, .78], [480, 172, .78], [780, 172, .78]]},
    tall:{w:480, h:560, cursor:[330, 330], sent:[[85, 193, .19], [160, 193, .19], [235, 193, .19]], arrived:[[85, 420, .19], [160, 420, .19], [235, 420, .19]],
      poster:[[125, 190, .7], [240, 215, .7], [355, 240, .7]], read:[[140, 300, .72], [240, 345, .72], [340, 390, .72]],
      drop:[[228, 222, .7], [236, 230, .7], [244, 238, .7]], sort:[[84, 122, .5], [240, 122, .5], [396, 122, .5]]}
  };
  const clamp = value => Math.max(0, Math.min(1, value));
  const span = (t, from, to) => clamp((t - from) / (to - from));
  const smooth = p => p * p * (3 - 2 * p);
  const mix = (a, b, p) => a + (b - a) * p;
  // Fade in over `edge` seconds at `from`, out again before `to`.
  const during = (t, from, to, edge = .5) => Math.min(span(t, from, from + edge), 1 - span(t, to - edge, to));
  const stamp = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds) % 60).padStart(2, '0')}`;

  // Draws the film into `stage`, scaled to fit `box`. Shared by the player and the entry-page preview.
  function createFilm(stage, box, onResize) {
    const el = {};
    stage.innerHTML = STAGE;
    stage.querySelectorAll('[data-el]').forEach(node => { el[node.dataset.el] = node; });
    const parts = [...stage.querySelectorAll('[data-shows]')].map(node => ({node, at:Number(node.dataset.shows)}));
    const lines = [...stage.querySelectorAll('[data-line]')].map((node, index) => ({node, ...LINES[index]}));
    const phrases = ORDER.map(key => ({mark:stage.querySelector(`[data-phrase="${key}"]`), chip:stage.querySelector(`[data-chip="${key}"]`)}));
    const documents = [...stage.querySelectorAll('[data-doc]')].map(node => ({node, scan:node.querySelector('.wt-scan')}));
    phrases.forEach(item => { item.page = documents.findIndex(page => page.node.contains(item.mark)); });
    const stillMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let layout = LAYOUTS.wide;

    // With reduced motion, objects cut to their new place instead of travelling; fades remain.
    const travel = (t, from, to) => stillMotion.matches ? Number(t >= (from + to) / 2) : smooth(span(t, from, to));
    const place = (node, x, y, scale = 1, extra = '') => { node.style.transform = `translate(${x}px,${y}px) scale(${scale})${extra}`; };
    const fade = (node, value) => { node.style.opacity = value; node.style.visibility = value > 0 ? 'visible' : 'hidden'; };
    const offsetIn = (node, ancestor) => {
      let x = 0, y = 0;
      for (let item = node; item && item !== ancestor; item = item.offsetParent) { x += item.offsetLeft; y += item.offsetTop; }
      return {x, y};
    };

    // Positions are measured in logical pixels, which CSS transforms do not affect.
    function measure() {
      const width = box.clientWidth, height = box.clientHeight;
      if (!width || !height) return;
      layout = width < 600 && height > width * .8 ? LAYOUTS.tall : LAYOUTS.wide;
      stage.classList.toggle('wt-tall', layout === LAYOUTS.tall);
      const scale = Math.min(width / layout.w, height / layout.h);
      stage.style.transform = `translate(${(width - layout.w * scale) / 2}px,${(height - layout.h * scale) / 2}px) scale(${scale})`;
      phrases.forEach(item => { item.from = offsetIn(item.mark, documents[item.page].node); item.to = offsetIn(item.chip, stage); });
      const run = offsetIn(el.run, stage);
      layout.button = [run.x + el.run.offsetWidth * .6, run.y + el.run.offsetHeight * .55];
      onResize();
    }

    const between = (a, b, p) => a.map((value, i) => mix(value, b[i], p));
    function pagePose(t, index, started) {
      if (!started) return layout.poster[index];
      const {sent, arrived, read, drop, sort} = layout, leave = 4.9 + (2 - index) * .5;
      if (t < 8.6) return between(sent[index], arrived[index], travel(t, leave, leave + 1.5));
      if (t < 18) return between(arrived[index], read[index], travel(t, 8.8, 10));
      if (t < 22.5) return between(read[index], drop[index], travel(t, 18.4, 19.6));
      return between(drop[index], sort[index], travel(t, 22.8, 23.8));
    }

    function render(t, started) {
      lines.forEach(line => fade(line.node, started ? during(t, line.from, line.to, .4) : 0));
      const reading = Math.max(during(t, 10.4, 14, .4), during(t, 14.4, 17.6, .4));
      fade(el.veil, started ? .55 * reading : 0);

      // The records are sent from one computer to the other. A faint copy stays behind.
      fade(el.journey, started ? 1 - span(t, 8.8, 9.5) : 0);
      const sending = t < 4.7 ? 'Send to hospital' : t < 7.4 ? 'Sending…' : 'Sent';
      if (el.sending.textContent !== sending) el.sending.textContent = sending;
      el.sending.classList.toggle('wt-ready', t < 4.7);
      const received = t < 7.4 ? '' : '✓ 3 documents received';
      if (el.received.textContent !== received) el.received.textContent = received;
      el.wire.style.backgroundPosition = `${stillMotion.matches ? 0 : Math.max(0, Math.min(t, 7.4) - 4.7) * 60}px 0`;
      const poses = documents.map((page, index) => {
        const pose = pagePose(t, index, started), [x, y, scale] = pose, {offsetWidth:width, offsetHeight:height} = page.node;
        fade(page.node, 1 - span(t, 32, 32.5));
        place(page.node, x - width / 2, y - height / 2, scale);
        fade(page.scan, during(t, 24, 26.6, .2));
        page.scan.style.transform = `translateY(${span(t, 24.1, 26.4) * (height - 40)}px)`;
        return {x, y, scale, width, height};
      });

      // Drop the records into the app as one file and click the button.
      fade(el.window, during(t, 18, 23.2, .5));
      fade(el.file, span(t, 19.6, 19.9));
      const move = travel(t, 20.2, 21.3), button = layout.button || layout.cursor;
      fade(el.cursor, during(t, 20, 22.6, .3));
      place(el.cursor, mix(layout.cursor[0], button[0], move), mix(layout.cursor[1], button[1], move));
      const press = during(t, 21.5, 21.9, .15);
      el.run.style.transform = `scale(${1 - .06 * press})`;
      const busy = t >= 21.8;
      el.run.classList.toggle('wt-busy', busy);
      if (el.runLabel.textContent !== (busy ? 'Reading…' : 'Run live analysis')) el.runLabel.textContent = busy ? 'Reading…' : 'Run live analysis';

      // The scan passes down every document and marks each detail; then they are sorted one at a time.
      fade(el.groups, during(t, 26.3, 32.5, .5));
      phrases.forEach((item, index) => {
        if (!item.from) return;
        const {x, y, scale, width, height} = poses[item.page];
        const lit = 24.1 + 2.3 * item.from.y / (height - 40);
        item.mark.style.backgroundSize = `${span(t, lit, lit + .3) * 100}% 100%`;
        const leave = 27 + index * .95, p = travel(t, leave, leave + .85);
        fade(item.chip, span(t, leave, leave + .15));
        item.chip.style.transform = `translate(${mix(x + (item.from.x - width / 2) * scale - item.to.x, 0, p)}px,${mix(y + (item.from.y - height / 2) * scale - item.to.y, 0, p)}px)`;
      });

      // The review builds up one part at a time, with a pause to read each.
      fade(el.review, Math.min(span(t, 32.5, 32.9), 1 - span(t, 43, 43.4)));
      parts.forEach(part => { part.node.style.opacity = span(t, part.at, part.at + .4); });
    }
    new ResizeObserver(measure).observe(box);
    document.fonts?.ready.then(measure);
    return {measure, render};
  }

  // A silent moving thumbnail. It plays once, then rests on its last picture until replayed.
  function preview(stage) {
    const clock = createClock(PREVIEW.to), stillMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const film = createFilm(stage, stage.parentElement, () => film?.render(clock.time(), true));
    const tick = () => {
      frame = 0;
      if (!stage.isConnected) return;
      film.render(clock.time(), true);
      if (clock.time() >= PREVIEW.to) clock.pause(); else if (clock.playing) frame = requestAnimationFrame(tick);
    };
    const play = () => {
      if (stillMotion.matches || clock.playing) return;
      clock.seek(PREVIEW.from); clock.play();
      if (!frame) frame = requestAnimationFrame(tick);
    };
    clock.seek(PREVIEW.to);
    film.measure();
    return {play, stop:() => clock.pause()};
  }

  function create({onTryExample = () => {}, isWaiting = () => false} = {}) {
    const dialog = document.createElement('dialog');
    dialog.id = 'walkthrough';
    dialog.className = 'wt';
    dialog.setAttribute('aria-labelledby', 'wt-title');
    dialog.innerHTML = `<div class="wt-frame">
      <div class="wt-top"><span>Fictional patient</span><button type="button" data-ui="close">Close</button></div>
      <div class="wt-box" data-ui="box"><div class="wt-stage" data-ui="stage" aria-hidden="true"></div>
        <div class="wt-poster" data-ui="poster"><h2 id="wt-title">See how this app makes sense of a patient's records</h2><p>Made for hospital clinicians. ${DURATION} seconds, no sound.</p><div><button type="button" class="wt-solid" data-ui="start"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7Z" fill="currentColor"/></svg>Watch the walkthrough</button><button type="button" data-ui="skip">Explore on my own</button></div></div>
        <div class="wt-end" data-ui="end" hidden><h2 data-ui="endTitle">Try it with this patient</h2><div><button type="button" class="wt-solid" data-ui="example">Load this example</button><button type="button" data-ui="own">Use my own case</button></div></div>
      </div>
      <p class="sr-only" data-ui="narration" aria-live="polite"></p>
      <div class="wt-controls"><button type="button" data-ui="toggle"></button><input type="range" data-ui="seek" min="0" max="${DURATION}" step="0.1" value="0" aria-label="Walkthrough position"><span class="wt-time" data-ui="time"></span><button type="button" data-ui="replay">Replay</button><button type="button" data-ui="enlarge">Enlarge</button></div>
    </div>`;
    document.body.append(dialog);
    const ui = {};
    dialog.querySelectorAll('[data-ui]').forEach(node => { ui[node.dataset.ui] = node; });
    const clock = createClock(DURATION);
    let frame = 0, resumeAfterSeek = false, started = false;
    const film = createFilm(ui.stage, ui.box, () => draw());

    function draw() {
      const t = started ? clock.time() : POSTER_TIME, ended = started && t >= DURATION;
      if (ended && clock.playing) clock.pause();
      film.render(t, started);
      const spoken = started ? narrationAt(t) : '';
      if (ui.narration.textContent !== spoken) ui.narration.textContent = spoken;
      ui.end.hidden = !ended;
      if (ended) {
        // Watched while a case is being analyzed: go back to it rather than starting another.
        const waiting = isWaiting();
        ui.example.hidden = waiting;
        ui.endTitle.textContent = waiting ? 'Your own case is being analyzed' : 'Try it with this patient';
        ui.own.textContent = waiting ? 'Back to my case' : 'Use my own case';
      }
      const shown = started ? t : 0;
      ui.seek.value = shown;
      ui.seek.style.setProperty('--played', shown / DURATION * 100 + '%');
      const label = `${stamp(shown)} / ${stamp(DURATION)}`;
      if (ui.time.textContent !== label) { ui.time.textContent = label; ui.seek.setAttribute('aria-valuetext', `${Math.floor(shown)} of ${DURATION} seconds`); }
      const action = clock.playing ? 'Pause' : 'Play';
      if (ui.toggle.textContent !== action) ui.toggle.textContent = action;
    }
    function tick() {
      draw();
      frame = clock.playing ? requestAnimationFrame(tick) : 0;
    }
    function begin() {
      if (started) return;
      started = true; ui.poster.hidden = true; dialog.classList.remove('wt-waiting');
    }
    function play() {
      begin();
      if (clock.time() >= DURATION) clock.seek(0);
      clock.play();
      draw();
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function pause() { clock.pause(); draw(); }
    function toggle() { clock.playing ? pause() : play(); }
    function seek(value) { begin(); clock.seek(value); draw(); }
    function open({play:startNow = false} = {}) {
      if (dialog.open) return;
      clock.pause(); clock.seek(0);
      started = false; ui.poster.hidden = false; dialog.classList.add('wt-waiting');
      dialog.showModal();
      film.measure();
      if (startNow) { play(); ui.toggle.focus(); } else ui.start.focus();
    }

    ui.start.addEventListener('click', () => { play(); ui.toggle.focus(); });
    ui.toggle.addEventListener('click', toggle);
    ui.stage.addEventListener('click', toggle);
    ui.replay.addEventListener('click', () => { seek(0); play(); });
    ui.seek.addEventListener('input', () => {
      const value = Number(ui.seek.value);
      if (clock.playing) { resumeAfterSeek = true; clock.pause(); }
      seek(value);
    });
    ui.seek.addEventListener('change', () => { if (resumeAfterSeek && clock.time() < DURATION) play(); resumeAfterSeek = false; });
    ['close', 'skip', 'own'].forEach(name => ui[name].addEventListener('click', () => dialog.close()));
    ui.example.addEventListener('click', () => { dialog.close(); onTryExample(); });
    const shell = dialog.firstElementChild;
    ui.enlarge.hidden = !document.fullscreenEnabled;
    ui.enlarge.addEventListener('click', () => { (document.fullscreenElement ? document.exitFullscreen() : shell.requestFullscreen()).catch(() => {}); });
    document.addEventListener('fullscreenchange', () => { ui.enlarge.textContent = document.fullscreenElement ? 'Shrink' : 'Enlarge'; });
    dialog.addEventListener('close', () => { pause(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); });
    dialog.addEventListener('keydown', event => {
      if (event.key === ' ' && event.target.tagName !== 'BUTTON') { event.preventDefault(); toggle(); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && clock.playing) pause(); });
    return {open};
  }

  globalThis.CaseWalkthrough = {create, preview, createClock, narrationAt, LINES, DURATION};
})();
