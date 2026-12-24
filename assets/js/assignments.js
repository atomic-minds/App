/* Assignments: student side. Answer files go to Drive through Apps Script; records stay in Firestore. */
const ASG_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwu0xpUlbo6CwUvc_NIvXUP_5FH9E40OsFVrgEINt6p5zjWqvNzUc6uuQwARwIEk0jDTQ/exec';
const ASG_MAX_BYTES = 10 * 1024 * 1024;

const ASG_PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
function asgScript(src){
  return new Promise((ok,no)=>{ const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = no; document.head.appendChild(t); });
}
let asgMathReady = null;
function asgMath(node){
  if(!asgMathReady){
    window.MathJax = { tex:{ inlineMath:[['$','$'],['\\(','\\)']], displayMath:[['$$','$$'],['\\[','\\]']] }, startup:{ typeset:false } };
    asgMathReady = asgScript('https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js').then(()=> MathJax.startup.promise);
  }
  return asgMathReady.then(()=> MathJax.typesetPromise([node])).catch(e=> console.error(e));
}
// one block per numbered question, with [2M] shown as a marks tag
function asgPaperHtml(text){
  return String(text||'').trim().split(/\n(?=\s*\d+[.)]\s)/).filter(Boolean).map(q=>
    `<div class="asg-q">${esc(q.trim()).replace(/\[(\d+)\s*M\]/, '<span class="asg-mk">$1 marks</span>')}</div>`).join('');
}
async function asgCall(body){
  body.token = await firebase.auth().currentUser.getIdToken();
  const res = await fetch(ASG_SCRIPT_URL, { method:'POST', headers:{'Content-Type':'text/plain'}, body: JSON.stringify(body) });
  const out = await res.json();
  if(!out.ok) throw new Error(out.error);
  return out;
}
async function asgEncode(input){
  const files = Array.from(input.files);
  if(files.reduce((n,f)=> n+f.size, 0) > ASG_MAX_BYTES) throw new Error('Files are over 10 MB');
  return Promise.all(files.map(f=> new Promise((ok,no)=>{
    const type = f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg');
    const r = new FileReader(); r.onload = ()=> ok({ type, data:r.result.split(',')[1] }); r.onerror = no; r.readAsDataURL(f);
  })));
}
async function asgShowFiles(node, files){
  for(const f of files){
    if(f.type !== 'application/pdf'){ node.appendChild(el(`<img alt="Question" src="data:${f.type};base64,${f.data}">`)); continue; }
    if(!window.pdfjsLib) await asgScript(ASG_PDFJS + 'pdf.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = ASG_PDFJS + 'pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(f.data), c=>c.charCodeAt(0)), isEvalSupported:false }).promise;
    for(let n=1; n<=pdf.numPages; n++){
      const page = await pdf.getPage(n), vp = page.getViewport({ scale:2 }), c = document.createElement('canvas');
      c.width = vp.width; c.height = vp.height; node.appendChild(c);
      await page.render({ canvasContext:c.getContext('2d'), viewport:vp }).promise;
    }
  }
}
function asgEnds(a, sub){
  if(a.mode !== 'timed' || !sub || !sub.startedAt) return null;
  const t = sub.startedAt.toMillis(), write = t + a.writeMinutes*60000;
  return { write, upload: write + a.uploadMinutes*60000 };
}
function asgLeft(ms){
  const s = Math.max(0, Math.ceil(ms/1000)), h = Math.floor(s/3600);
  return (h ? h+':' : '') + String(Math.floor(s%3600/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0');
}

function renderAssignmentsTab(container){
  const root = el(`<div><div class="tab-filter"><button data-m="timed" class="active">Tests</button><button data-m="practice">Practice</button></div><div class="asg-list"><div class="spinner"></div></div></div>`);
  container.appendChild(root);
  const list = $('.asg-list', root), uid = firebase.auth().currentUser.uid;
  let mode = 'timed', items = null, subs = null;
  function paint(){
    if(!items || !subs) return;
    const rows = items.filter(a=> a.active !== false && a.mode === mode)
      .sort((a,b)=> (b.createdAt?b.createdAt.seconds:0) - (a.createdAt?a.createdAt.seconds:0));
    list.innerHTML = rows.length ? '' : '<div class="card">No assignments yet.</div>';
    rows.forEach(a=>{
      const s = subs[a.id], done = s && s.status !== 'writing';
      const ends = asgEnds(a, s), over = !done && ends && Date.now() > ends.upload;
      const state = !done ? (over ? '<span class="badge badge-live">Time over</span>' : '')
        : s.status === 'published' ? `<span class="badge badge-free">${s.marks}/${a.totalMarks}</span>` : s.stage === 'checking' ? '<span class="badge badge-paid">Under Evaluation</span>' : s.linesDone || s.sirLines ? '<span class="badge badge-free">Submitted</span>' : '<span class="badge badge-paid">Draw lines</span>';
      const label = done ? 'View' : over ? '' : s ? 'Continue' : 'Start';
      const card = el(`<div class="card asg-card"><div class="asg-main"><div class="asg-title">${esc(a.title)}</div>
        <div class="asg-meta"><span>${esc(a.subject)}</span><span>${a.totalMarks} marks</span>${a.mode==='timed' ? `<span>${a.writeMinutes} min</span>` : ''}${state}</div></div>
        ${label ? `<button class="btn-sm ${done?'btn-ghost':'asg-go'}">${label}</button>` : ''}</div>`);
      const b = $('button', card);
      if(b) b.addEventListener('click', ()=> done ? openCopy(a, s, uid + '_' + a.id) : openAssignment(a, s, uid));
      list.appendChild(card);
    });
  }
  $('.tab-filter', root).addEventListener('click', e=>{
    const b = e.target.closest('button'); if(!b || !b.dataset.m) return;
    mode = b.dataset.m; $all('.tab-filter button', root).forEach(x=> x.classList.toggle('active', x===b)); paint();
  });
  const fail = err=>{ console.error(err); list.innerHTML = '<div class="card">Couldn’t load assignments.</div>'; };
  trackUnsub(db.collection('submissions').where('studentId','==',uid).onSnapshot(snap=>{
    subs = {}; snap.forEach(d=> subs[d.data().assignmentId] = d.data()); paint();
  }, fail));
  syncAndGetMyBatchIds().then(ids=>{
    if(!root.isConnected) return;
    trackUnsub(listenContentByBatchIds('assignments', selectedContentIds(ids), {field:'active', value:true}, x=>{ items = x; paint(); }, fail));
  }).catch(fail);
}

async function openAssignment(a, sub, uid){
  const ref = db.collection('submissions').doc(uid + '_' + a.id);
  try{
    if(!sub) await ref.set({ studentId:uid, assignmentId:a.id, batchId:a.batchId, status:'writing',
      startedAt: firebase.firestore.FieldValue.serverTimestamp() });
    const [s, paper] = await Promise.all([ref.get({source:'server'}), db.collection('assignments').doc(a.id).collection('paper').doc('main').get()]);
    const ends = asgEnds(a, s.data()), p = paper.data();
    const box = el(`<div class="overlay open"><div class="sheet asg-sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
      <div class="asg-title">${esc(a.title)}</div>
      ${ends ? '<div class="asg-timer"><span></span><b></b></div>' : ''}
      <div class="asg-body"><div class="asg-paper">${asgPaperHtml(p.text)}<div class="asg-files"></div></div>
      <label class="asg-pick"><input type="file" accept="application/pdf,image/*" multiple><b>Choose your answers</b><span>One PDF, or photos (up to 10 MB)</span></label>
      <button class="btn btn-primary">Submit answers</button></div></div></div>`);
    document.body.appendChild(box);
    asgMath($('.asg-paper', box));
    if(p.files && p.files.length){
      const holder = $('.asg-files', box); holder.textContent = 'Loading question paper…';
      asgCall({ action:'getpaper', assignmentId:a.id }).then(o=>{ holder.textContent = ''; return asgShowFiles(holder, o.files); })
        .catch(e=>{ console.error(e); holder.textContent = 'Couldn’t load the question paper: ' + e.message; });
    }
    let timer = null, busy = false;
    const send = $('.btn-primary', box), pick = $('input', box);
    function tick(){
      if(!box.isConnected) return clearInterval(timer);
      const now = Date.now(), writing = now < ends.write, bar = $('.asg-timer', box);
      $('span', bar).textContent = writing ? 'Writing time left' : now < ends.upload ? 'Stop writing. Upload now' : 'Time is over';
      $('b', bar).textContent = asgLeft((writing ? ends.write : ends.upload) - now);
      bar.classList.toggle('late', !writing || ends.write - now <= 5*60000);
      const paperBox = $('.asg-paper', box); if(paperBox) paperBox.hidden = !writing;
      if(now >= ends.upload){ clearInterval(timer); if(!busy) $('.asg-body', box).innerHTML = '<div class="card">Time is over. Answers can’t be submitted now.</div>'; }
    }
    if(ends){ timer = setInterval(tick, 1000); tick(); }
    asgAwake(box);
    $('.sheet-close', box).addEventListener('click', ()=>{ clearInterval(timer); box.remove(); });
    pick.addEventListener('change', ()=>{ $('.asg-pick span', box).textContent = Array.from(pick.files).map(f=>f.name).join(', '); });
    send.addEventListener('click', async ()=>{
      if(!pick.files.length) return toast('Choose your answers');
      busy = true; send.disabled = true; send.textContent = 'Uploading…';
      try{
        const out = await asgCall({ action:'upload', assignmentId:a.id, files: await asgEncode(pick) });
        await ref.update({ status:'submitted', fileIds:out.fileIds, submittedAt: firebase.firestore.FieldValue.serverTimestamp() });
        clearInterval(timer); box.remove(); toast('Answers submitted');
        openCopy(a, { status:'submitted' }, uid + '_' + a.id);
      }catch(e){
        console.error(e); busy = false; send.disabled = false; send.textContent = 'Submit answers';
        let msg = $('.asg-err', box); if(!msg){ msg = el('<div class="asg-err"></div>'); send.after(msg); }
        msg.textContent = 'Upload failed: ' + e.message;
      }
    });
  }catch(e){ console.error(e); toast('Couldn’t open it'); }
}

// keeps the screen on while the question sheet is open
function asgAwake(box){
  if(!navigator.wakeLock) return;
  let lock = null;
  const get = ()=>{ if(box.isConnected && !document.hidden) navigator.wakeLock.request('screen').then(l=>{ lock = l; if(!box.isConnected) l.release(); }).catch(()=>{}); };
  document.addEventListener('visibilitychange', get);
  new MutationObserver((_, o)=>{ if(box.isConnected) return; o.disconnect(); document.removeEventListener('visibilitychange', get); if(lock) lock.release().catch(()=>{}); })
    .observe(document.body, { childList:true });
  get();
}

// teacher-only draft: students cannot read it. The stamp drops a draft left over from a deleted copy.
const asgDraftRef = key=> db.collection('submissions').doc(key).collection('private').doc('draft');
const asgStamp = sub=> (sub.submittedAt && sub.submittedAt.seconds) || 0;
const asgDraftFor = (sub, d)=> d && d.stamp === asgStamp(sub) ? d : null;
function asgSaveDraft(box, sub, key){
  const x = box.asg;
  return asgDraftRef(key).set({ stamp:asgStamp(sub), lines:x.lines, ink:x.ink, marks:$('.asg-mark', box).value, comment:$('.asg-comment', box).value, questions:box.aiQuestions || [] });
}

// a submitted copy: the student views it; with admin=true the teacher also marks and publishes
function openCopy(a, sub, key, admin, done){
  const copy = '<div class="asg-down"></div><div class="asg-tools"></div><div class="asg-files">Loading copy…</div>';
  const box = el(`<div class="overlay open"><div class="sheet asg-sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
    <div class="asg-title">${esc(a.title)}${admin ? ', ' + esc(admin) : ''}</div>
    ${admin ? `${copy}<details class="asg-panel"><summary>Marks and AI check</summary>
      <div class="field"><label>Marks out of ${a.totalMarks}</label><input type="number" step="0.5" min="0" class="asg-mark" value="${sub.marks ?? ''}"></div>
      <details class="asg-key"><summary>Marking scheme (only you see it)</summary><textarea rows="6" placeholder="Model answers with marks per question"></textarea>
        <label class="asg-pick"><input type="file" accept="application/pdf,image/*" multiple><b>Upload model answers (PDF or images)</b><span>Once per assignment. A new upload replaces the old one.</span></label></details>
      <button class="btn-sm btn-ghost asg-ai">AI check</button><div class="asg-aiout"></div>
      <div class="field"><label>Comment</label><textarea class="asg-comment" rows="3">${esc(sub.comment || '')}</textarea></div><div class="asg-actions"><button class="btn-sm btn-ghost asg-save" disabled>Save draft</button><button class="btn btn-primary asg-pdf">Preview &amp; publish</button></div></details>`
    : `${sub.status === 'published' ? `<div class="asg-q"><b>${sub.marks}/${a.totalMarks}</b>\n${esc(sub.comment || '')}</div>` : '<div class="asg-q">Waiting to be checked.</div>'}${copy}<div class="asg-foot"></div>`}</div></div>`);
  document.body.appendChild(box);
  $('.sheet-close', box).addEventListener('click', ()=> box.remove());
  if(!admin && sub.status === 'published'){
    const card = el(`<div class="asg-result"><span>Marks obtained</span><b>${esc(sub.marks)} / ${a.totalMarks}</b></div>`);
    $('.asg-title', box).after(card);
    ['.asg-q','.asg-down','.asg-tools','.asg-files','.asg-foot'].forEach(c=> $(c, box).hidden = true);
    if(sub.reportId) asgReportLinks(card, key, a); else card.after(el('<p class="asg-note">The evaluated PDF is not ready yet.</p>'));
    return;
  }
  const holder = $('.asg-files', box);
  let marks = null;
  const save = $('.asg-save', box);
  const draft = !admin ? Promise.resolve() : asgDraftRef(key).get().then(snap=>{
    const d = asgDraftFor(sub, snap.exists ? snap.data() : null);
    if(d){
      sub = Object.assign({}, sub, { lines:d.lines, ink:d.ink });
      $('.asg-mark', box).value = d.marks; $('.asg-comment', box).value = d.comment; box.aiQuestions = d.questions || [];
      asgShowReport(box, a);
      if(sub.status !== 'published') toast('Draft restored');
    }
    return true;
  }).catch(e=>{ console.error(e); toast('Draft not loaded'); return false; });
  if(save) save.addEventListener('click', ()=>{
    save.disabled = true;
    asgSaveDraft(box, sub, key).then(()=> sub.status === 'submitted' && db.collection('submissions').doc(key).update({ stage:'checking' })).then(()=> toast('Draft saved')).catch(e=>{ console.error(e); toast('Couldn’t save draft'); }).then(()=>{ save.disabled = false; });
  });
  Promise.all([asgCall({ action:'getcopy', key }), draft]).then(([o, ok])=>{
    holder.textContent = '';
    if(admin || a.allowPdfDownload) o.files.forEach((f,i)=>{
      const ext = f.type === 'application/pdf' ? 'pdf' : f.type.split('/')[1];
      $('.asg-down', box).appendChild(el(`<a class="btn-sm btn-ghost" download="${esc(a.title)}_${i+1}.${ext}" href="data:${f.type};base64,${f.data}">Download ${ext === 'pdf' ? 'PDF' : 'page ' + (i+1)}</a>`));
    });
    return asgShowFiles(holder, o.files).then(()=> asgAnnotate(box, a, sub, key, !!admin)).then(x=>{ marks = x; if(save) save.disabled = !ok; });
  }).catch(e=>{ console.error(e); holder.textContent = 'Couldn’t load the copy: ' + e.message; });
  if(admin) asgAiPanel(box, a, key);
  // publishing goes only through the preview, so the student gets exactly the PDF that was approved
  const publish = async blob=>{
    if(!marks) throw new Error('copy not loaded');
    const reportId = (await asgCall({ action:'putreport', key, data: await asgBase64(blob) })).id;
    await db.collection('submissions').doc(key).update({ status:'published', marks:+$('.asg-mark', box).value, comment:$('.asg-comment', box).value.trim(), lines:marks.lines, ink:marks.ink, reportId });
    await asgSaveDraft(box, sub, key).catch(e=> console.error(e));
    box.remove(); toast('Published'); done();
  };
  if(admin) $('.asg-pdf', box).addEventListener('click', e=>{
    const b = e.currentTarget; b.disabled = true;
    asgPreviewPdf(box, a, sub, admin, publish).catch(x=>{ console.error(x); toast('Couldn’t make the PDF'); }).then(()=>{ b.disabled = false; });
  });

}

// ---------- answer lines and red pen (positions only; the file is never changed) ----------
const ASG_STAMPS = {   // hand-drawn shapes, centred on the tap
  tick:'M-30 -2C-22 3 -15 13 -9 24C3 -3 21 -29 48 -46',
  cross:'M-25 -27C-8 -8 8 9 27 25M24 -28C9 -12 -9 7 -26 28',
  circle:'M22 -34C-12 -46 -54 -24 -50 6C-46 36 6 46 36 28C64 8 52 -30 8 -38'
};
// text box in page units; wraps by real text width and grows downwards so nothing is clipped
const asgMeasure = document.createElement('canvas').getContext('2d');
const asgFont = k=> `${k.b === false ? 400 : k.b ? 700 : 600} ${k.fs || (k.t === 'note' ? 29 : 46)}px ${k.t === 'note' ? 'system-ui,sans-serif' : 'Caveat,cursive'}`;
function asgTextBox(k){
  const note = k.t === 'note', fs = k.fs || (note ? 29 : 46), lh = Math.round(fs*1.25);
  asgMeasure.font = asgFont(k);
  const wide = t=> asgMeasure.measureText(t).width;
  const w = k.w || (note ? 320 : Math.min(460, Math.ceil(wide(String(k.s))) + 20)), rows = [];
  String(k.s).split('\n').forEach(part=>{
    let row = '';
    part.split(/\s+/).forEach(word=>{
      if(row && wide(row + ' ' + word) <= w - 20){ row += ' ' + word; return; }
      if(row) rows.push(row);
      row = '';
      for(const ch of word){ if(row && wide(row + ch) > w - 20){ rows.push(row); row = ''; } row += ch; }
    });
    rows.push(row);
  });
  const right = note || k.pts[0] > 1000 ? 1335 : 995;
  return { rows, lh, fs, w, h:Math.max(k.h || 0, rows.length*lh + 10), x:k.w ? k.pts[0] : Math.max(5, Math.min(k.pts[0], right - w)), y:k.pts[1] };
}
// selection frame of a mark: text boxes can be resized, tick / cross / circle only moved
const asgFrame = k=>{ if(k.t === 'pen'){ const xs = k.pts.filter((v,i)=> !(i%2)), ys = k.pts.filter((v,i)=> i%2), x = Math.min(...xs), y = Math.min(...ys); return { x:x-15, y:y-15, w:Math.max(...xs)-x+30, h:Math.max(...ys)-y+30 }; } if(k.s === undefined) return { x:k.pts[0]-55, y:k.pts[1]-55, w:110, h:110 }; const b = asgTextBox(k); return { x:b.x, y:b.y - b.fs, w:b.w, h:b.h }; };
const asgOnText = (k, x, y)=>{ const f = asgFrame(k); return x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h; };
function asgAutoFit(k){
  const h = asgFrame(k).h;
  k.h = h;
  for(k.fs = 90; k.fs > 14; k.fs--){ const b = asgTextBox(k); if(b.rows.length*b.lh + 10 <= h) break; }
}

function asgAnnotate(box, a, sub, key, admin){
  if(!document.getElementById('asgHand')) document.head.appendChild(el('<link id="asgHand" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@600&display=swap">'));
  const state = { lines:(sub.lines || []).slice(), ink:(sub.ink || []).slice() };
  const editLines = admin || (sub.status === 'submitted' && !sub.linesDone);
  const tools = $('.asg-tools', box), foot = $('.asg-foot', box), NS = 'http://www.w3.org/2000/svg';
  let tool = admin ? 'scroll' : 'lines', sel = null;
  // the part above the first line also needs a question number
  if(!state.lines.some(l=> l.top)) state.lines.push({ p:0, y:0, top:true });
  const total = a.questionCount || 20;
  const imgs = Array.from($('.asg-files', box).children);
  const vbW = admin || state.ink.some(k=> k.t === 'note' || k.w) ? 1340 : 1000;
  return Promise.all(imgs.map(n=> n.decode ? n.decode().catch(()=>{}) : null)).then(()=>{
    const pages = imgs.map((img, p)=>{
      const wrap = el('<div class="asg-page"><div></div></div>'), svg = document.createElementNS(NS,'svg');
      const H = 1000 * (img.naturalHeight || img.height) / (img.naturalWidth || img.width || 1);
      img.replaceWith(wrap); svg.setAttribute('viewBox', `0 0 ${vbW} ${H}`); img.style.width = 100000/vbW + '%';
      wrap.insertBefore(img, wrap.firstChild); wrap.insertBefore(svg, wrap.lastChild);
      const pos = e=>{ const r = svg.getBoundingClientRect(); return [Math.round((e.clientX-r.left)/r.width*vbW), Math.round((e.clientY-r.top)/r.height*H)]; };
      let from = null, stroke = null;
      wrap.addEventListener('pointerdown', e=>{
        if(e.target.closest('.asg-line, .asg-tag, .asg-box')) return;
        from = pos(e);
        if(tool === 'erase'){ wrap.setPointerCapture(e.pointerId); erase(p, from); }
        if(tool === 'pen'){ stroke = { p, t:'pen', pts:from.slice() }; state.ink.push(stroke); wrap.setPointerCapture(e.pointerId); }
      });
      wrap.addEventListener('pointermove', e=>{ if(tool === 'erase' && from) return erase(p, pos(e)); if(stroke){ stroke.pts.push(...pos(e)); paint(); } });
      wrap.addEventListener('pointercancel', ()=>{ from = stroke = null; });
      wrap.addEventListener('pointerup', e=>{
        if(!from) return;
        const [x,y] = pos(e), dx = x - from[0], dy = y - from[1], tap = Math.abs(dx) < 15 && Math.abs(dy) < 15;
        if(tool === 'lines' && editLines && Math.abs(dx) > 200 && Math.abs(dy) < 80) state.lines.push({ p, y:from[1]/H });
        else if(tap && tool === 'text'){
          const under = state.ink.filter(k=> k.p === p && asgOnText(k, x, y));
          sel = under.filter(k=> k.t !== 'pen').pop() || under.pop() || null;
          const t = $('input.asg-search', tools).value.trim();
          if(!sel){ if(!t) return toast('Tap a mark, or type a remark first'); sel = { p, t:'text', pts:[x,y], s:t }; state.ink.push(sel); $('input.asg-search', tools).value = ''; }
        }
        else if(tool === 'under' && Math.abs(dx) > 30) state.ink.push({ p, t:'pen', pts:[from[0], from[1], x, from[1]] });
        else if(tap && ASG_STAMPS[tool]) state.ink.push({ p, t:tool, pts:[x,y] });
        from = stroke = null; paint();
      });
      return { wrap, svg, holder:wrap.lastChild, img, H };
    });
    // removes any whole mark that the finger touches
    function erase(p, [x,y]){
      const hit = k=>{
        if(k.p !== p) return false;
        if(k.s !== undefined) return asgOnText(k, x, y);
        if(k.t !== 'pen') return Math.hypot(k.pts[0]-x, k.pts[1]-y) < 50;
        for(let i=0; i<k.pts.length; i+=2){
          const ax = k.pts[i], ay = k.pts[i+1], dx = (k.pts[i+2] ?? ax) - ax, dy = (k.pts[i+3] ?? ay) - ay;
          const t = Math.max(0, Math.min(1, ((x-ax)*dx + (y-ay)*dy) / (dx*dx + dy*dy || 1)));
          if(Math.hypot(ax + t*dx - x, ay + t*dy - y) < 20) return true;
        }
        return false;
      };
      const left = state.ink.filter(k=> !hit(k));
      if(left.length !== state.ink.length){ state.ink.splice(0, state.ink.length, ...left); paint(); }
    }
    function draw(pg, p){
      pg.svg.innerHTML = state.ink.filter(k=> k.p === p).map(k=>{
        const [x,y] = k.pts;
        if(k.s !== undefined){
          const b = asgTextBox(k), note = k.t === 'note', al = k.al || 'start';
          const tx = al === 'middle' ? b.x + b.w/2 : al === 'end' ? b.x + b.w - 10 : b.x + 10;
          const col = /^#[0-9a-f]{6}$/i.test(k.c) ? `;fill:${k.c}` : '';
          const spans = b.rows.map((r,i)=>`<tspan x="${tx}" dy="${i?b.lh:0}">${esc(r)}</tspan>`).join('');
          const frame = note ? `${k.pts.length > 3 ? `<path class="lead" d="M${k.pts[2]} ${k.pts[3]}L${b.x} ${b.y - 10}"/>` : ''}<rect x="${b.x}" y="${b.y - b.fs}" width="${b.w}" height="${b.h}" rx="10"/>` : '';
          return `${frame}<text text-anchor="${al}" style="font:${asgFont(k)}${col}" x="${tx}" y="${b.y}">${spans}</text>`;
        }
        if(k.t === 'pen') return `<path d="M${x} ${y}L${k.pts.join(' ')}"/>`;
        return `<path transform="translate(${x} ${y})" d="${ASG_STAMPS[k.t]}"/>`;
      }).join('');
    }
    const place = (node, k, H)=>{ const f = asgFrame(k); Object.assign(node.style, { left:f.x/vbW*100+'%', top:f.y/H*100+'%', width:f.w/vbW*100+'%', height:f.h/H*100+'%' }); };
    function frame(pg){
      const k = sel, node = el('<div class="asg-box">' + (k.s === undefined ? '' : ['n','s','e','w','nw','ne','sw','se'].map(d=>`<i data-d="${d}"></i>`).join('')) + '</div>');
      place(node, k, pg.H); pg.holder.appendChild(node);
      node.addEventListener('pointerdown', e=>{
        e.preventDefault(); e.stopPropagation(); node.setPointerCapture(e.pointerId);
        const d = e.target.dataset.d || '', f = asgFrame(k), r = pg.wrap.getBoundingClientRect(), unit = vbW/r.width, sx = e.clientX, sy = e.clientY, pts = k.pts.slice();
        node.onpointermove = m=>{
          const dx = Math.round((m.clientX-sx)*unit), dy = Math.round((m.clientY-sy)*unit);
          if(!dx && !dy) return;
          delete k.ai;
          if(!d && k.t === 'pen') k.pts = pts.map((v,i)=> v + (i%2 ? dy : dx));
          else if(!d){ k.pts[0] = Math.max(0, Math.min(vbW - f.w, (k.s === undefined ? pts[0] : f.x) + dx)); k.pts[1] = Math.max(0, Math.min(pg.H, pts[1] + dy)); }
          else {
            let x = f.x, y = f.y, w = f.w, h = f.h;
            if(d.includes('e')) w = f.w + dx;
            if(d.includes('s')) h = f.h + dy;
            if(d.includes('w')){ w = f.w - dx; x = f.x + f.w - Math.max(60, w); }
            if(d.includes('n')){ h = f.h - dy; y = f.y + f.h - Math.max(30, h); }
            k.w = Math.max(60, w); k.h = Math.max(30, h); k.pts[0] = x; k.pts[1] = y + asgTextBox(k).fs;
          }
          draw(pg, k.p); place(node, k, pg.H);
        };
        node.onpointerup = node.onpointercancel = ()=>{ node.onpointermove = null; paint(); };
      });
    }
    function panel(){
      const host = $('.asg-sel', tools); if(!host) return;
      if(host.of === sel) return;
      host.of = sel; host.innerHTML = '';
      if(!sel) return;
      const text = sel.s !== undefined;
      host.innerHTML = (text ? '<textarea rows="2"></textarea><button data-a="less">A−</button><button data-a="more">A+</button><button data-a="bold">B</button><button data-a="start">⇤</button><button data-a="middle">↔</button><button data-a="end">⇥</button><button data-a="fit">Auto-fit</button><input type="color">' : '') + '<button data-a="del">Delete</button>';
      const change = f=>{ f(); delete sel.ai; paint(); };
      if(text){
        const t = $('textarea', host), c = $('input', host);
        t.value = sel.s; c.value = sel.c || '#e02424';
        t.addEventListener('input', ()=> change(()=>{ sel.s = t.value; }));
        c.addEventListener('input', ()=> change(()=>{ sel.c = c.value; }));
      }
      host.onclick = e=>{
        const a = e.target.dataset.a; if(!a) return;
        if(a === 'del'){ state.ink.splice(state.ink.indexOf(sel), 1); return paint(); }
        change(()=>{
          if(a === 'less' || a === 'more') sel.fs = Math.max(14, Math.min(90, asgTextBox(sel).fs + (a === 'more' ? 3 : -3)));
          else if(a === 'bold') sel.b = !sel.b;
          else if(a === 'fit') asgAutoFit(sel);
          else sel.al = a;
        });
      };
    }
    function paint(){
      if(sel && (tool !== 'text' || !state.ink.includes(sel))) sel = null;
      panel();
      pages.forEach((pg, p)=>{
        pg.wrap.dataset.tool = tool;
        draw(pg, p);
        pg.holder.innerHTML = '';
        state.lines.filter(l=> l.p === p).forEach(l=>{
          const tag = editLines
            ? el(`<select class="asg-tag${l.q?'':' empty'}"><option value="">Q?</option>${Array.from({length:total}, (_,i)=>`<option value="${i+1}"${l.q===i+1?' selected':''}>Q${i+1}</option>`).join('')}</select>`)
            : l.q ? el(`<span class="asg-tag">Q${l.q}</span>`) : null;
          if(tag){ tag.style.top = l.y*100 + '%'; pg.holder.appendChild(tag); if(editLines) tag.addEventListener('change', ()=>{ l.q = +tag.value || null; paint(); }); }
          if(l.top) return;
          const line = el(`<div class="asg-line" style="top:${l.y*100}%">${editLines ? '<button class="grip" aria-label="Move line">⋮⋮</button><button class="x" aria-label="Remove line">✕</button>' : ''}</div>`);
          if(editLines){
            $('.x', line).addEventListener('click', ()=>{ state.lines.splice(state.lines.indexOf(l),1); paint(); });
            const grip = $('.grip', line);
            grip.addEventListener('pointerdown', e=>{ e.stopPropagation(); grip.setPointerCapture(e.pointerId); });
            grip.addEventListener('pointermove', e=>{
              if(!grip.hasPointerCapture(e.pointerId)) return;
              const r = pg.wrap.getBoundingClientRect(); l.y = Math.min(1, Math.max(0, (e.clientY - r.top)/r.height)); line.style.top = l.y*100 + '%';
            });
          }
          pg.holder.appendChild(line);
        });
        if(sel && sel.p === p) frame(pg);
      });
      const c = $('.asg-count', box);
      if(c && a.questionCount){
        const have = new Set(state.lines.map(l=> l.q));
        const miss = Array.from({length:a.questionCount}, (_,i)=> i+1).filter(n=> !have.has(n));
        c.textContent = miss.length ? 'Not attempted: ' + miss.map(n=>'Q'+n).join(', ') : 'All questions marked';
      }
    }
    if(admin){
      tools.innerHTML = '<div class="tab-filter">' + [['scroll','Scroll'],['pen','Pen'],['under','Underline'],['tick','✓'],['cross','✗'],['circle','◯'],['text','Text'],['lines','Lines'],['erase','Eraser'],['undo','Undo']]
        .map(t=>`<button data-k="${t[0]}" class="${t[0]===tool?'active':''}">${t[1]}</button>`).join('') + '</div><input class="asg-search" placeholder="Remark or marks, then tap the page"><div class="asg-sel"></div>';
      tools.addEventListener('click', e=>{
        const b = e.target.closest('button'); if(!b || !b.dataset.k) return;
        if(b.dataset.k === 'undo'){ state.ink.pop(); return paint(); }
        tool = b.dataset.k; $all('button', tools).forEach(x=> x.classList.toggle('active', x === b)); paint();
      });
    } else if(editLines){
      tools.innerHTML = '<div class="asg-q">Swipe sideways between two answers to draw a line. Then pick the question number of each part.\n<b class="asg-count"></b></div>';
      foot.innerHTML = `<button class="btn btn-primary">Done</button>${sub.sirLines ? '' : '<button class="btn-sm btn-ghost">I can’t, Sir will do it</button>'}`;
      const [ok, sir] = $all('button', foot);
      const save = data=> db.collection('submissions').doc(key).update(data).then(()=>{ box.remove(); toast('Saved'); }).catch(()=> toast('Couldn’t save'));
      ok.addEventListener('click', ()=>{
        if(state.lines.some(l=> !l.q)) return toast('Pick every Q number');
        save({ lines:state.lines, linesDone:true });
      });
      if(sir) sir.addEventListener('click', ()=> save({ sirLines:true }));
    }
    // page pictures for the AI, in the same order as the pages on screen
    state.pictures = ()=> pages.map(({img})=>{
      const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, 1200/w);
      const c = document.createElement('canvas'); c.width = w*k; c.height = h*k;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.8).split(',')[1];
    });
    state.tags = ()=> state.lines.filter(l=> l.q).map(l=> `Q${l.q} starts on page ${l.p+1} at y=${Math.round(l.y*1000)}`).join('; ');
    // replaces earlier AI marks and keeps the teacher's own
    state.addAi = list=>{
      state.ink.splice(0, state.ink.length, ...state.ink.filter(k=> !k.ai));
      const floor = {};
      let n = 0;
      list.slice().sort((a,b)=> a.page - b.page || a.y - b.y).forEach(m=>{
        const p = m.page - 1, pg = pages[p];
        if(!pg) return;
        const x = Math.max(20, Math.min(980, m.x)), y = Math.round(Math.max(20, Math.min(980, m.y))/1000*pg.H), text = String(m.text || '').trim();
        if(ASG_STAMPS[m.type]) state.ink.push({ p, t:m.type, pts:[x,y], ai:true });
        else if(m.type === 'score' && text) state.ink.push({ p, t:'text', pts:[x,y], s:text, ai:true });
        else if(m.type === 'note' && text){
          const note = { p, t:'note', pts:[1010, Math.max(y, floor[p] || 40), x, y], s:text, ai:true };
          floor[p] = note.pts[1] + asgTextBox(note).h + 30;
          state.ink.push(note);
        } else return;
        n++;
      });
      paint();
      return n;
    };
    state.vbW = vbW;
    state.sheets = ()=> pages.map(({img,H})=> ({ img, H }));
    box.asg = state;
    paint();
    return state;
  });
}

// feedback per question or part; a question the teacher has edited survives an AI recheck as a whole (so it is never counted twice)
const asgMain = q=> (String(q.q).match(/\d+/) || [String(q.q)])[0];
function asgMergeReport(old, fresh){
  const mine = new Set(old.filter(q=> q.edited).map(asgMain));
  return old.filter(q=> mine.has(asgMain(q))).concat(fresh.filter(q=> !mine.has(asgMain(q))))
    .sort((a,b)=> String(a.q).localeCompare(String(b.q), undefined, { numeric:true }));
}
const ASG_FIELDS = [['comment','Examiner remark'],['wrote','What you wrote or missed'],['expected','What was expected'],['why','Why marks were cut'],['improve','How to improve']];
function asgShowReport(box, a){
  const out = $('.asg-aiout', box), list = box.aiQuestions || [];
  out.innerHTML = '';
  if(!list.length) return;
  list.forEach(q=>{
    const card = el(`<details class="asg-q"><summary><b></b>${q.unclear ? ' <span class="badge badge-paid">Check this</span>' : ''}</summary><div class="field"><label>Marks out of ${esc(q.max)}</label><input type="number" step="0.5" min="0"></div>${ASG_FIELDS.map(f=>`<div class="field"><label>${f[1]}</label><textarea rows="2" data-f="${f[0]}"></textarea></div>`).join('')}</details>`);
    const head = ()=>{ $('b', card).textContent = `Q${q.q}: ${q.marks}/${q.max}`; };
    const mark = $('input', card);
    mark.value = q.marks; head();
    mark.addEventListener('input', ()=>{ if(mark.value === '') return; q.marks = Math.max(0, Math.min(+q.max, +mark.value)); q.edited = true; head(); });
    $all('textarea', card).forEach(t=>{ t.value = q[t.dataset.f] || ''; t.addEventListener('input', ()=>{ q[t.dataset.f] = t.value; q.edited = true; }); });
    out.appendChild(card);
  });
  const use = el('<button class="btn-sm btn-success">Use total and remarks</button>');
  use.addEventListener('click', ()=>{
    $('.asg-mark', box).value = Math.min(a.totalMarks, list.reduce((n,q)=> n + (+q.marks || 0), 0));
    $('.asg-comment', box).value = list.map(q=> `Q${q.q} (${q.marks}/${q.max}): ${q.comment}`).join('\n');
    toast('Filled in');
  });
  out.appendChild(use);
}

// AI suggestion for the teacher only: nothing is saved until Publish, and then only what the teacher leaves in the fields
function asgAiPanel(box, a, key){
  const doc = db.collection('assignments').doc(a.id).collection('private').doc('key');
  const scheme = $('.asg-key textarea', box), btn = $('.asg-ai', box), out = $('.asg-aiout', box);
  let saved = '';
  const file = $('.asg-key input', box), note = $('.asg-key .asg-pick span', box);
  file.addEventListener('change', async ()=>{
    if(!file.files.length) return;
    btn.disabled = true; note.textContent = 'Uploading…';
    try{ await asgCall({ action:'putkey', assignmentId:a.id, files: await asgEncode(file) }); note.textContent = 'Saved: ' + Array.from(file.files).map(f=>f.name).join(', '); }
    catch(e){ console.error(e); note.textContent = 'Upload failed: ' + e.message; }
    btn.disabled = false; file.value = '';
  });
  const loaded = doc.get().then(d=>{ saved = d.exists ? d.data().text : ''; scheme.value = saved; }).catch(e=> console.error(e));
  btn.addEventListener('click', async ()=>{
    btn.disabled = true; btn.textContent = 'Checking…'; out.innerHTML = '';
    try{
      await loaded;
      const text = scheme.value.trim();
      if(text !== saved){ await doc.set({ text }); saved = text; }
      if(!box.asg) throw new Error('wait for the copy to load');
      const r = (await asgCall({ action:'aicheck', key, pages: box.asg.pictures(), tags: box.asg.tags() })).result;
      const placed = box.asg.addAi(r.marks || []);
      const total = Math.min(a.totalMarks, r.questions.reduce((n,q)=> n + (+q.marks || 0), 0));
      box.aiQuestions = asgMergeReport(box.aiQuestions || [], r.questions || []);
      asgShowReport(box, a);
      out.insertAdjacentHTML('afterbegin', (r.hasScheme ? '' : '<div class="asg-err">No marking scheme: check these marks extra carefully.</div>') + `<p>${placed} marks placed on the pages. Check each one.</p>`);
    }catch(e){ console.error(e); out.innerHTML = `<div class="asg-err">AI check failed: ${esc(e.message)}</div>`; }
    btn.disabled = false; btn.textContent = 'AI check';
  });
}

// ---------- evaluated PDF: A4 pages drawn on canvas (same text boxes as the editor), then wrapped as a PDF ----------
const ASG_W = 1240, ASG_H = 1754, ASG_M = 80;
function asgRows(g, text, w){
  const rows = [];
  String(text || '').split('\n').forEach(part=>{
    let row = '';
    part.split(/\s+/).forEach(word=>{
      if(row && g.measureText(row + ' ' + word).width <= w){ row += ' ' + word; return; }
      if(row) rows.push(row);
      row = '';
      for(const ch of word){ if(row && g.measureText(row + ch).width > w){ rows.push(row); row = ''; } row += ch; }
    });
    rows.push(row);
  });
  return rows;
}
function asgDrawMarks(g, ink){
  g.lineCap = g.lineJoin = 'round';
  ink.forEach(k=>{
    const [x,y] = k.pts;
    g.save(); g.strokeStyle = g.fillStyle = '#e02424'; g.lineWidth = 6;
    if(k.s !== undefined){
      const b = asgTextBox(k), al = k.al || 'start';
      if(k.t === 'note'){
        if(k.pts.length > 3){ g.lineWidth = 2; g.setLineDash([6,8]); g.beginPath(); g.moveTo(k.pts[2], k.pts[3]); g.lineTo(b.x, b.y - 10); g.stroke(); g.setLineDash([]); }
        g.lineWidth = 3; g.fillStyle = '#fff5f5'; g.fillRect(b.x, b.y - b.fs, b.w, b.h); g.strokeRect(b.x, b.y - b.fs, b.w, b.h); g.fillStyle = '#991b1b';
      }
      if(k.c) g.fillStyle = k.c;
      g.font = asgFont(k); g.textAlign = al === 'middle' ? 'center' : al === 'end' ? 'right' : 'left';
      b.rows.forEach((r,i)=> g.fillText(r, al === 'middle' ? b.x + b.w/2 : al === 'end' ? b.x + b.w - 10 : b.x + 10, b.y + i*b.lh));
    } else if(k.t === 'pen'){
      g.beginPath(); g.moveTo(x, y); for(let i=0; i<k.pts.length; i+=2) g.lineTo(k.pts[i], k.pts[i+1]); g.stroke();
    } else { g.translate(x, y); g.stroke(new Path2D(ASG_STAMPS[k.t])); }
    g.restore();
  });
}
// d = { title, subject, student, date, marks, total, questions, ink, sheets, vbW, logo }
function asgReportPages(d){
  const pages = [], W = ASG_W - 2*ASG_M;
  let g, y;
  const font = (size, weight)=> g.font = `${weight || 400} ${size}px system-ui,sans-serif`;
  const page = ()=>{
    const c = document.createElement('canvas'); c.width = ASG_W; c.height = ASG_H; pages.push(c);
    g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, ASG_W, ASG_H); y = ASG_M;
  };
  const room = h=>{ if(y + h > ASG_H - 110) page(); };
  const text = (s, size, weight, color, x, w)=>{
    font(size, weight);
    const rows = asgRows(g, s, w || W);
    rows.forEach(r=>{ room(size*1.4); font(size, weight); g.fillStyle = color || '#1f2937'; g.fillText(r, x || ASG_M, y + size); y += size*1.4; });
  };
  const rule = color=>{ g.fillStyle = color || '#d1d5db'; g.fillRect(ASG_M, y, W, 2); y += 16; };
  // 1. summary
  page();
  if(d.logo){ const w = Math.min(320, 110*d.logo.width/d.logo.height); g.drawImage(d.logo, ASG_M, y, w, w*d.logo.height/d.logo.width); y += 130; }
  text('Atomic Minds · Evaluated Answer Script', 40, 700, '#4c1d95'); rule('#7f77dd');
  text(`Student: ${d.student}\nAssignment: ${d.title}${d.subject ? '\nSubject: ' + d.subject : ''}${d.date ? '\nSubmitted: ' + d.date : ''}`, 26);
  { const cx = ASG_W - ASG_M - 150, cy = y + 90;
    g.save(); g.strokeStyle = g.fillStyle = '#c11616'; g.lineWidth = 6; g.textAlign = 'center';
    g.beginPath(); g.ellipse(cx, cy, 130, 118, -0.15, 0, Math.PI*2); g.stroke(); g.fillRect(cx - 65, cy - 3, 130, 6);
    font(76, 700); g.fillText(d.marks, cx, cy - 20); g.fillText(d.total, cx, cy + 80);
    font(30, 700); g.fillText(`${Math.round(d.marks/d.total*1000)/10}%`, cx, cy + 165); g.restore(); }
  y += 310;
  const row = (q, m, remark, bold)=>{
    font(23); const n = asgRows(g, remark, W - 330).length;
    room(n*32 + 30);
    const top = y; text(q, 23, 700, '', ASG_M, 150); y = top; text(m, 23, 700, bold ? '' : '#c11616', ASG_M + 170, 140); y = top;
    text(remark, 23, bold ? 700 : 400, '', ASG_M + 330, W - 330); y = Math.max(y, top + 32) + 8; rule();
  };
  if(d.questions.length) row('Question', 'Marks', 'Examiner remark', true);
  else if(d.comment) text('Examiner remark\n' + d.comment, 26);
  d.questions.forEach(q=> row('Q' + q.q, `${q.marks} / ${q.max}`, q.comment || ''));
  room(130); y += 60; g.fillStyle = '#374151'; g.fillRect(ASG_W - ASG_M - 320, y, 320, 2); y += 8;
  text('Ayan Sir\nExaminer, Atomic Minds', 24, 700, '', ASG_W - ASG_M - 320, 320);
  // 2. the student's pages with the marking
  d.sheets.forEach((s, i)=>{
    page();
    text(`${d.title} · Answer script, page ${i+1} of ${d.sheets.length}`, 22, 400, '#6b7280'); rule();
    const k = Math.min((ASG_W - 60)/d.vbW, (ASG_H - y - 100)/s.H);
    g.save(); g.translate((ASG_W - d.vbW*k)/2, y); g.scale(k, k);
    g.drawImage(s.img, 0, 0, 1000, s.H); asgDrawMarks(g, d.ink.filter(m=> m.p === i)); g.restore();
  });
  // 3. where marks were lost
  page();
  text('Where marks were lost & how to improve', 38, 700, '#4c1d95'); rule('#7f77dd');
  const lost = d.questions.filter(q=> +q.marks < +q.max);
  if(!lost.length) text(d.questions.length ? 'No marks were lost.' : d.comment || 'No detailed feedback was added.', 28);
  lost.forEach(q=>{
    room(200); y += 10;
    text(`Q${q.q}: ${q.marks} / ${q.max} (${Math.round((q.max - q.marks)*100)/100} lost)`, 28, 700, '#c11616');
    ASG_FIELDS.slice(1).forEach(f=>{ if(q[f[0]]) { room(75); text(f[1], 20, 700, '#6b7280'); text(q[f[0]], 24); y += 6; } });
    if(!ASG_FIELDS.slice(1).some(f=> q[f[0]])) text(q.comment || '', 24);
    rule();
  });
  pages.forEach((c, i)=>{ const f = c.getContext('2d'); f.fillStyle = '#6b7280'; f.font = '20px system-ui,sans-serif'; f.fillText('Atomic Minds', ASG_M, ASG_H - 40); f.textAlign = 'right'; f.fillText(`Page ${i+1} of ${pages.length}`, ASG_W - ASG_M, ASG_H - 40); });
  return pages;
}
function asgPdf(jpegs){
  const enc = new TextEncoder(), parts = [], at = [];
  let size = 0;
  const put = x=>{ const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; };
  const obj = (n, body, stream)=>{ at[n] = size; put(`${n} 0 obj\n${body}\n`); if(stream){ put('stream\n'); put(stream); put('\nendstream\n'); } put('endobj\n'); };
  put('%PDF-1.4\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${jpegs.length}/Kids[${jpegs.map((_,i)=> `${3+i*3} 0 R`).join(' ')}]>>`);
  jpegs.forEach((url, i)=>{
    const n = 3 + i*3, img = Uint8Array.from(atob(url.split(',')[1]), c=> c.charCodeAt(0)), cmd = 'q 595 0 0 842 0 0 cm /I Do Q';
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
    obj(n+1, `<</Length ${cmd.length}>>`, cmd);
    obj(n+2, `<</Type/XObject/Subtype/Image/Width ${ASG_W}/Height ${ASG_H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>`, img);
  });
  const xref = size;
  put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(o=> String(o).padStart(10,'0') + ' 00000 n \n').join('')}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type:'application/pdf' });
}
const asgBase64 = blob=> new Promise((ok, no)=>{ const f = new FileReader(); f.onload = ()=> ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });
async function asgReportLinks(card, key, a){
  const host = el('<div><div class="asg-actions"></div><div class="asg-files">Loading evaluated PDF…</div></div>');
  card.after(host);
  const pages = host.lastChild;
  try{
    const data = (await asgCall({ action:'getreport', key })).data;
    if(a.allowPdfDownload){
      const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c=> c.charCodeAt(0))], { type:'application/pdf' }));
      host.firstChild.innerHTML = `<a class="btn btn-primary" download="${esc(a.title)}_evaluated.pdf" href="${url}">Download</a>`;
    }
    pages.textContent = '';
    await asgShowFiles(pages, [{ type:'application/pdf', data }]);
  }catch(e){ console.error(e); pages.textContent = 'Couldn’t load the evaluated PDF. Close and try again.'; }
}
async function asgPreviewPdf(box, a, sub, student, publish){
  const m = $('.asg-mark', box).value, q = box.aiQuestions || [];
  if(!box.asg) return toast('Wait for the copy to load');
  if(m === '' || +m < 0 || +m > a.totalMarks) return toast('Enter the marks first');
  const sum = Math.round(q.reduce((n,x)=> n + (+x.marks || 0), 0)*100)/100;
  if(q.length && sum !== +m) return toast(`Question marks add to ${sum}, not ${m}`);
  await Promise.all([document.fonts.load('600 46px Caveat'), document.fonts.load('700 46px Caveat')]).catch(()=>{});
  const logo = new Image(); logo.src = 'assets/img/logo.png';
  await logo.decode().catch(()=>{});
  const sec = asgStamp(sub);
  const jpegs = asgReportPages({ title:a.title, subject:a.subject, student, date: sec ? new Date(sec*1000).toLocaleDateString('en-IN') : '', marks:+m, total:a.totalMarks,
    questions:q, comment:$('.asg-comment', box).value.trim(), ink:box.asg.ink, sheets:box.asg.sheets(), vbW:box.asg.vbW, logo: logo.naturalWidth ? logo : null }).map(c=> c.toDataURL('image/jpeg', 0.88));
  const url = URL.createObjectURL(asgPdf(jpegs));
  const view = el(`<div class="overlay open"><div class="sheet asg-sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
    <div class="asg-actions"><a class="btn-sm btn-ghost" download="${esc(a.title + '_' + student)}.pdf" href="${url}">Download</a><button class="btn btn-primary">Approve &amp; publish</button></div>${jpegs.map(j=> `<img src="${j}" style="width:100%;margin-top:8px">`).join('')}</div></div>`);
  document.body.appendChild(view);
  $('.btn-primary', view).addEventListener('click', async e=>{
    const b = e.currentTarget; b.disabled = true; b.textContent = 'Publishing…';
    try{ await publish(asgPdf(jpegs)); view.remove(); URL.revokeObjectURL(url); }
    catch(x){ console.error(x); toast('Couldn’t publish'); b.disabled = false; b.textContent = 'Approve & publish'; }
  });
  $('.sheet-close', view).addEventListener('click', ()=>{ view.remove(); URL.revokeObjectURL(url); });
}
