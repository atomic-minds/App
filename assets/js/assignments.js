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
    asgMathReady = asgScript('https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-mml-chtml.js').then(()=> MathJax.startup.promise);
  }
  return asgMathReady.then(()=> MathJax.typesetPromise([node])).catch(e=> console.error(e));
}
// one block per numbered question, with [2M] shown as a marks tag
function asgPaperHtml(text){
  return String(text||'').trim().split(/\n(?=\s*(?:\d+[.)]|\(?[a-h]\))\s)/).filter(Boolean).map(q=>
    `<div class="asg-q">${esc(q.trim()).replace(/\[(\d+(?:\.\d+)?)\s*M\]/g, '<span class="asg-mk">$1 marks</span>')}</div>`).join('');
}
const ASG_BUSY = { delete:'Deleting', delnote:'Deleting', upload:'Uploading', putnote:'Uploading', putimage:'Uploading',
  putpaper:'Uploading', putkey:'Uploading', putreport:'Publishing', aicheck:'Checking with AI', notelock:'Saving' };
const ASG_TIMEOUT = 6.5 * 60000;   // Apps Script itself stops a run at 6 minutes
// script: the message is safe to show. unknown: the request may or may not have been carried out.
const asgError = (message, unknown)=> Object.assign(new Error(message), { script:true, unknown });
async function asgCall(body){
  if(!navigator.onLine) throw asgError('You are offline', false);
  const done = ASG_BUSY[body.action] ? busy(ASG_BUSY[body.action]) : null;
  const stop = new AbortController(), timer = setTimeout(()=> stop.abort(), ASG_TIMEOUT);
  try{
    body.token = await firebase.auth().currentUser.getIdToken();
    let out = null;
    try{
      const res = await fetch(ASG_SCRIPT_URL, { method:'POST', headers:{'Content-Type':'text/plain'}, body: JSON.stringify(body), signal: stop.signal });
      if(res.ok) out = await res.json();
    }catch(e){ console.error(e); }
    if(out && out.ok === true) return out;
    if(out && out.ok === false) throw asgError(out.error || 'The server could not do that', false);
    throw asgError('No reply from the server. Check whether it was done before trying again', true);
  }finally{ clearTimeout(timer); if(done) done(); }
}
// The AI reply can be lost, or an earlier tap can still be running: ask for the saved result. This never starts a new check.
async function asgAwaitAi(key, pages, tags, box, lost){
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([pages, tags || ''])));
  const sig = btoa(String.fromCharCode(...new Uint8Array(bytes)));
  const until = Date.now() + 7 * 60000;
  let none = 0;
  do{
    await new Promise(r=> setTimeout(r, 20000));
    if(!box.isConnected) throw lost;
    try{
      const o = await asgCall({ action:'airesult', key, sig });
      if(o.result) return o.result;
      none = o.running ? 0 : none + 1;
    }catch(e){ if(e.message === 'bad action') throw lost; console.error(e); } // offline for a moment: keep asking
    if(none >= 2) throw asgError('The check did not finish on the server. Tap AI check to try again', false);
  }while(Date.now() < until);
  throw asgError('Still no result. Try AI check again in a few minutes', true);
}
// Answer lines are written by the student and drawn in the admin's page, so only plain numbers are let through.
function asgCleanLines(list){
  return (Array.isArray(list) ? list : []).filter(l=> l && typeof l === 'object').map(l=>{
    const q = Math.trunc(Number(l.q)), o = { p:Math.max(0, Math.trunc(Number(l.p)) || 0), y:Math.min(1, Math.max(0, Number(l.y) || 0)), q: q > 0 ? q : null };
    if(l.top) o.top = true;
    return o;
  });
}

async function asgEncode(input){
  const files = Array.from(input.files);
  if(files.reduce((n,f)=> n+f.size, 0) > ASG_MAX_BYTES) throw new Error('Files are over 10 MB');
  return Promise.all(files.map(async f=>{
    // Android browsers cannot show HEIC, so it is converted before upload
    if(/hei[cf]$/i.test(f.type || f.name)) return { type:'image/jpeg', data:(await asgPhotoPage(f)).split(',')[1] };
    return new Promise((ok,no)=>{
    const type = f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg');
    const r = new FileReader(); r.onload = ()=> ok({ type, data:r.result.split(',')[1] }); r.onerror = no; r.readAsDataURL(f);
  });
  }));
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
const ASG_LATE_MIN = 30; // "Allow upload" window; keep the same number in firestore.rules and Code.gs
const asgClock = ms=> new Date(ms).toLocaleTimeString('en-IN', { hour:'numeric', minute:'2-digit' });
function asgEnds(a, sub){
  // re-upload: 30 minutes from the moment the student taps Start; no writing time
  if(sub && sub.reupload) return sub.reopenedAt ? { write:0, upload: sub.reopenedAt.toMillis() + ASG_LATE_MIN*60000, late:true } : null;
  if(!a.writeMinutes || !sub || !sub.startedAt) return null; // 0 minutes = no timer, for either type
  const t = sub.startedAt.toMillis(), write = t + a.writeMinutes*60000;
  let upload = a.uploadMinutes ? write + a.uploadMinutes*60000 : Infinity, late = false;
  const from = sub.reopened && sub.reopenedAt ? sub.reopenedAt.toMillis() : 0;
  if(from && from + ASG_LATE_MIN*60000 > upload){ upload = from + ASG_LATE_MIN*60000; late = true; }
  return { write, upload, late };
}
function asgLeft(ms){
  const s = Math.max(0, Math.ceil(ms/1000)), h = Math.floor(s/3600);
  return (h ? h+':' : '') + String(Math.floor(s%3600/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0');
}

const PAGE_SIZE = 10;
function pagerEl(page, shown, more, go){
  const p = el(`<div class="pager"><button class="btn-sm btn-ghost" type="button">Previous</button><span>${shown ? `${page*PAGE_SIZE+1}–${page*PAGE_SIZE+shown} · ` : ''}Page ${page+1}</span><button class="btn-sm btn-ghost" type="button">Next</button></div>`);
  const [prev, next] = $all('button', p);
  prev.disabled = !page; next.disabled = !more;
  prev.onclick = ()=> go(-1); next.onclick = ()=> go(1);
  p.hidden = !page && !more;
  return p;
}

function renderAssignmentsTab(container){
  const root = el(`<div><div class="tab-filter"><button data-m="timed" class="active">Tests</button><button data-m="practice">Practice</button></div><input class="asg-search" type="search" placeholder="Search title"><select class="asg-subject"><option value="">All subjects</option></select><div class="asg-list"><div class="spinner"></div></div></div>`);
  container.appendChild(root);
  const search = $('.asg-search', root), subject = $('.asg-subject', root);
  search.addEventListener('input', ()=> paint());
  subject.addEventListener('change', ()=> paint());
  const list = $('.asg-list', root), uid = firebase.auth().currentUser.uid;
  let mode = 'timed', items = null, subs = null, page = 0, pageKey = '';
  function paint(){
    if(!items || !subs) return;
    const picked = subject.value, subjects = uniqueSubjects(items.filter(a=> a.active !== false && a.mode === mode));
    subject.innerHTML = '<option value="">All subjects</option>' + subjects.map(x=> `<option value="${esc(x.key)}">${esc(x.label)}</option>`).join('');
    subject.value = subjects.some(x=> x.key === picked) ? picked : '';
    const q = search.value.trim().toLowerCase();
    const rows = items.filter(a=> a.active !== false && a.mode === mode && (!subject.value || normalizeSubjectKey(a.subject) === subject.value) && a.title.toLowerCase().includes(q))
      .sort((a,b)=> (b.createdAt?b.createdAt.seconds:0) - (a.createdAt?a.createdAt.seconds:0));
    list.innerHTML = rows.length ? '' : `<div class="card">${q || subject.value ? 'Nothing matches.' : 'No assignments yet.'}</div>`;
    const key = [mode, subject.value, q].join('|');
    if(key !== pageKey){ pageKey = key; page = 0; }
    page = Math.min(page, Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1));
    const shown = rows.slice(page*PAGE_SIZE, (page+1)*PAGE_SIZE);
    shown.forEach(a=>{
      const s = subs[a.id], done = s && s.status !== 'writing';
      const ends = asgEnds(a, s), over = !done && ends && Date.now() > ends.upload;
      const state = !done ? (over ? '<span class="badge badge-live">Time over</span>' : ends && ends.late ? `<span class="badge badge-paid">Late upload till ${asgClock(ends.upload)}</span>` : '')
        : s.status === 'published' ? `<span class="badge badge-free">${s.marks}/${a.totalMarks}</span>` : s.stage === 'checking' ? '<span class="badge badge-paid">Under Evaluation</span>' : s.linesDone || s.sirLines ? '<span class="badge badge-free">Submitted</span>' : '<span class="badge badge-paid">Draw lines</span>';
      const label = done ? 'View' : over ? '' : s ? 'Continue' : 'Start';
      const card = el(`<div class="card asg-card"><div class="asg-main"><div class="asg-title">${esc(a.title)}</div>
        <div class="asg-meta"><span>${esc(a.subject)}</span><span>${a.totalMarks} marks</span>${a.writeMinutes ? `<span>${a.writeMinutes} min</span>` : ''}${state}</div></div>
        ${label ? `<button class="btn-sm ${done?'btn-ghost':'asg-go'}">${label}</button>` : ''}</div>`);
      const b = $('button', card);
      if(b) b.addEventListener('click', ()=> done ? openCopy(a, s, uid + '_' + a.id) : s ? openAssignment(a, s, uid) : openAsgStart(a, uid));
      list.appendChild(card);
    });
    list.appendChild(pagerEl(page, shown.length, rows.length > (page+1)*PAGE_SIZE, step=>{ page += step; paint(); window.scrollTo(0,0); }));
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

// Shown before the first start only: nothing is written (and no clock runs) until the button here is tapped. Same layout as the MCQ intro.
function openAsgStart(a, uid){
  const test = a.mode === 'timed', kind = test ? 'Test' : 'Practice';
  const ic = d=> `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const tips = ['Keep paper and a pen ready.', 'Write the question number clearly beside each answer.',
    a.writeMinutes ? `You have ${a.writeMinutes} minutes to write. The clock does not pause.` : 'There is no time limit.',
    a.writeMinutes && a.uploadMinutes ? `Then upload one PDF or clear photos within ${a.uploadMinutes} minutes.` : 'Upload one PDF or clear photos.',
    'After uploading, draw a line where each answer starts.', 'If you leave before submitting, tap Continue to return.'];
  const box = el(`<div class="overlay open asg-start"><div class="st-page">
    <div class="st-bar"><button class="btn btn-ghost btn-sm" id="closeTest">${icon('close',15)}<span>Close</span></button><b>${esc(a.title)}</b></div>
    <div class="st-body"><h2>${esc(a.title)}</h2><span class="st-pill">${kind}</span>
      <div class="st-panel st-stats"><div class="st-row"><span>${ic('<path d="M3 5h6a3 3 0 0 1 3 3v11a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v11a2 2 0 0 1 2-2h7z"/>')}${esc(a.subject)}</span>
        ${a.questionCount ? `<span>${ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>')}${a.questionCount} Questions</span>` : ''}
        <span>${ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}${a.writeMinutes ? a.writeMinutes + ' min' : 'No limit'}</span></div>
        <div class="st-marks">${ic('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.400l6.1-.8z"/>')}Full Marks: ${a.totalMarks}</div></div>
      <div class="st-panel"><div class="st-head">${ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>')}Instructions</div><ul>${tips.map(t=> `<li>${t}</li>`).join('')}</ul></div>
      <button class="st-go">Start ${kind}</button></div></div></div>`);
  document.body.appendChild(box);
  $('#closeTest', box).addEventListener('click', ()=> box.remove());
  $('.st-go', box).addEventListener('click', e=>{ e.target.disabled = true; box.remove(); openAssignment(a, null, uid); });
}

async function openAssignment(a, sub, uid){
  const ref = db.collection('submissions').doc(uid + '_' + a.id);
  if(sub && sub.status === 'writing' && sub.reupload && !sub.reopenedAt){
    const ask = el(`<div class="overlay open"><div class="sheet"><button class="sheet-close" aria-label="Close">✕</button><div class="asg-title">Re-upload needed</div>
      <p>Sir asked you to upload again: ${esc(sub.reupload)}. You get ${ASG_LATE_MIN} minutes after you tap Start.</p><button class="btn btn-primary">Start re-upload</button></div></div>`);
    $('.sheet-close', ask).addEventListener('click', ()=> ask.remove());
    $('.btn-primary', ask).addEventListener('click', async e=>{
      e.target.disabled = true;
      try{
        await ref.update({ reopenedAt: firebase.firestore.FieldValue.serverTimestamp() });
        const fresh = (await ref.get({source:'server'})).data();
        ask.remove(); openAssignment(a, fresh, uid);
      }catch(err){ console.error(err); e.target.disabled = false; toast('Couldn’t start. Try again'); }
    });
    return document.body.appendChild(ask);
  }
  try{
    if(!sub) await ref.set({ studentId:uid, assignmentId:a.id, batchId:a.batchId, status:'writing',
      startedAt: firebase.firestore.FieldValue.serverTimestamp() });
    const [s, paper] = await Promise.all([ref.get({source:'server'}), db.collection('assignments').doc(a.id).collection('paper').doc('main').get()]);
    const ends = asgEnds(a, s.data()), p = paper.data();
    const box = el(`<div class="overlay open"><div class="sheet asg-sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
      <div class="asg-title">${esc(a.title)}</div>
      ${ends ? '<div class="asg-timer"><span></span><b></b></div>' : ''}
      <div class="asg-body"><div class="asg-paper">${asgPaperHtml(p.text)}<div class="asg-files"></div></div>
      <label class="asg-pick"><input type="file" accept="application/pdf,image/*" multiple><b>Choose your answers</b><span>One PDF, or photos (up to 10 MB)</span></label><div class="asg-thumbs"></div>
      <button class="btn btn-primary">Submit answers</button></div></div></div>`);
    document.body.appendChild(box);
    asgMath($('.asg-paper', box));
    if(p.files && p.files.length){
      const holder = $('.asg-files', box); holder.innerHTML = '<div class="spinner"></div>';
      asgCall({ action:'getpaper', assignmentId:a.id }).then(o=>{ holder.textContent = ''; return asgShowFiles(holder, o.files); })
        .catch(e=>{ console.error(e); holder.textContent = 'Couldn’t load the question paper: ' + e.message; });
    }
    let timer = null, busy = false, chosen = null;
    const send = $('.btn-primary', box), pick = $('input', box);
    function tick(){
      if(!box.isConnected) return clearInterval(timer);
      const now = Date.now(), writing = now < ends.write, bar = $('.asg-timer', box);
      $('span', bar).textContent = writing ? 'Writing time left' : now >= ends.upload ? 'Time is over' : ends.late ? `Sir has allowed a late upload. Submit before ${asgClock(ends.upload)}` : 'Stop writing. Upload now';
      const open = !writing && ends.upload === Infinity;
      if(open) $('span', bar).textContent = 'Writing time is over. Upload your answers';
      $('b', bar).textContent = open ? '' : asgLeft((writing ? ends.write : ends.upload) - now);
      bar.classList.toggle('late', !writing || ends.write - now <= 5*60000);
      const paperBox = $('.asg-paper', box); if(paperBox) paperBox.hidden = !writing;
      if(now >= ends.upload){ clearInterval(timer); if(chosen) chosen.close(); if(!busy) $('.asg-body', box).innerHTML = '<div class="card">Time is over. Answers can’t be submitted now.</div>'; }
    }
    if(ends){ timer = setInterval(tick, 1000); tick(); }
    asgAwake(box);
    $('.sheet-close', box).addEventListener('click', ()=>{ clearInterval(timer); box.remove(); });
    chosen = asgPicker(box, pick);
    send.addEventListener('click', async ()=>{
      if(!chosen.ready()) return toast('Choose your answers');
      busy = true; send.disabled = true; send.innerHTML = '<span class="spinner sm"></span>Uploading…';
      let uploaded = false;
      chosen.lock(true);
      try{
        const out = await asgCall({ action:'upload', assignmentId:a.id, files: await chosen() });
        uploaded = true;
        send.innerHTML = '<span class="spinner sm"></span>Saving submission…';
        await ref.update({ status:'submitted', fileIds:out.fileIds, submittedAt: firebase.firestore.FieldValue.serverTimestamp() });
        clearInterval(timer); box.remove(); toast('Answers submitted');
        openCopy(a, { status:'submitted' }, uid + '_' + a.id);
      }catch(e){
        console.error(e); busy = false; chosen.lock(false); send.disabled = false; send.textContent = 'Submit answers';
        let msg = $('.asg-err', box); if(!msg){ msg = el('<div class="asg-err"></div>'); send.after(msg); }
        msg.textContent = !uploaded ? 'Upload failed: ' + e.message
          : e.code === 'permission-denied' ? 'Your submission was not accepted. The time may be over, so tell your teacher.'
          : 'Your files were uploaded, but the submission was not recorded. Tap Submit answers again.';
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
  return asgDraftRef(key).set({ stamp:asgStamp(sub), lines:x.lines, ink:x.ink, marks:$('.asg-mark', box).value, comment:$('.asg-comment', box).value, questions:box.aiQuestions || [], overall:box.aiOverall || '', overallEdited:!!box.overallEdited });
}

// a submitted copy: the student views it; with admin=true the teacher also marks and publishes
function openCopy(a, sub, key, admin, done){
  const copy = '<div class="asg-down"></div><div class="asg-tools"></div><div class="asg-files"><div class="spinner"></div></div>';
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
  const save = $('.asg-save', box), row = sub; // row: the Results list's own record (sub is replaced when a draft loads)
  const draft = !admin ? Promise.resolve() : asgDraftRef(key).get().then(snap=>{
    const d = asgDraftFor(sub, snap.exists ? snap.data() : null);
    if(d){
      sub = Object.assign({}, sub, { lines:d.lines, ink:d.ink });
      $('.asg-mark', box).value = d.marks; $('.asg-comment', box).value = d.comment; box.aiQuestions = d.questions || [];
      box.aiOverall = d.overall || ''; box.overallEdited = !!d.overallEdited;
      asgShowReport(box, a);
      if(sub.status !== 'published') toast('Draft restored');
    }
    return true;
  }).catch(e=>{ console.error(e); toast('Draft not loaded'); return false; });
  if(save) save.addEventListener('click', ()=>{
    save.disabled = true;
    asgSaveDraft(box, sub, key).then(()=> sub.status === 'submitted' && db.collection('submissions').doc(key).update({ stage:'checking' }).then(()=>{ row.stage = 'checking'; done(); })).then(()=> toast('Draft saved')).catch(e=>{ console.error(e); toast('Couldn’t save draft'); }).then(()=>{ save.disabled = false; });
  });
  Promise.all([asgCall({ action:'getcopy', key }), draft]).then(([o, ok])=>{
    holder.textContent = '';
    if(admin || a.allowPdfDownload) o.files.forEach((f,i)=>{
      const ext = f.type === 'application/pdf' ? 'pdf' : f.type.split('/')[1];
      $('.asg-down', box).appendChild(el(`<a class="btn-sm btn-ghost" download="${esc(a.title)}_${i+1}.${ext}" href="data:${f.type};base64,${f.data}">Download ${ext === 'pdf' ? 'PDF' : 'page ' + (i+1)}</a>`));
    });
    return asgShowFiles(holder, o.files).then(()=> asgAnnotate(box, a, sub, key, !!admin)).then(x=>{ marks = x; if(save) save.disabled = !ok; if(admin) asgViewBar(box); });
  }).catch(e=>{ console.error(e); holder.textContent = 'Couldn’t load the copy: ' + e.message; });
  if(admin) asgAiPanel(box, a, key);
  // publishing goes only through the preview, so the student gets exactly the PDF that was approved
  const publish = async blob=>{
    if(!marks) throw new Error('copy not loaded');
    const reportId = (await asgCall({ action:'putreport', key, data: await asgBase64(blob) })).id;
    await db.collection('submissions').doc(key).update({ status:'published', marks:+$('.asg-mark', box).value, comment:$('.asg-comment', box).value.trim(), lines:marks.lines, ink:marks.ink, reportId });
    await asgSaveDraft(box, sub, key).catch(e=> console.error(e));
    box.remove(); toast('Published'); done();
    pushNotify({ studentId: key.split('_')[0] }, 'Answer copy checked', 'Your marks are ready in Assignments.', '', 'copy-' + key);
  };
  if(admin) $('.asg-pdf', box).addEventListener('click', e=>{
    const b = e.currentTarget; b.disabled = true;
    asgPreviewPdf(box, a, sub, admin, publish).catch(x=>{ console.error(x); toast('Couldn’t make the PDF'); }).then(()=>{ b.disabled = false; });
  });

}

// Zoom and page buttons live in the "Marks and AI check" summary, so one slim bar holds everything.
function asgViewBar(box){
  const sheet = $('.asg-sheet', box), files = $('.asg-files', box), sum = $('.asg-panel>summary', box), pages = $all('.asg-page', files);
  if(!sum || !pages.length || $('.asg-pager', sum)) return;
  const view = el('<span class="asg-pager"><button type="button" data-v="prev" aria-label="Previous page">‹</button><b></b><button type="button" data-v="next" aria-label="Next page">›</button><button type="button" data-v="zoom" aria-label="Zoom">1×</button></span>');
  sum.prepend(view);
  const top = p=> p.getBoundingClientRect().top - sheet.getBoundingClientRect().top - $('.asg-tools', box).offsetHeight;
  // the page that has reached the upper part of the screen; at the very end, the last page
  const current = ()=> sheet.scrollTop + sheet.clientHeight >= sheet.scrollHeight - 2 ? pages.length-1 : pages.reduce((at,p,i)=> top(p) <= sheet.clientHeight*0.35 ? i : at, 0);
  const label = ()=>{ $('b', view).textContent = `${current()+1}/${pages.length}`; };
  let zoom = 1;
  view.addEventListener('click', e=>{
    e.preventDefault(); // a tap here must not open or close the panel
    const b = e.target.closest('[data-v]'); if(!b) return;
    const at = current();
    if(b.dataset.v === 'zoom'){
      zoom = zoom === 1 ? 1.5 : zoom === 1.5 ? 2 : 1;
      b.textContent = zoom + '×'; files.style.setProperty('--z', zoom); files.classList.toggle('zoomed', zoom > 1);
      sheet.scrollTop += top(pages[at]);
    } else {
      const to = Math.max(0, Math.min(pages.length-1, at + (b.dataset.v === 'next' ? 1 : -1)));
      sheet.scrollTop += top(pages[to]);
    }
    label();
  });
  let queued = false; // at most one measurement per frame while scrolling
  sheet.addEventListener('scroll', ()=>{ if(queued) return; queued = true; requestAnimationFrame(()=>{ queued = false; label(); }); }, { passive:true });
  label();
}

// ---------- answer lines and red pen (positions only; the file is never changed) ----------
const ASG_STAMPS = {   // hand-drawn shapes, centred on the tap (the circle is generated, see asgLoop)
  tick:'M-30 -2C-22 3 -15 13 -9 24C3 -3 21 -29 48 -46',
  cross:'M-25 -27C-8 -8 8 9 27 25M24 -28C9 -12 -9 7 -26 28',
  circle:true
};
// Marks are filled outlines with uneven pen pressure, used as one path both on screen (SVG) and in the PDF (canvas).
function asgRandom(k){ // the same mark always looks the same: the seed is kept with it, so moving it does not reshape it
  if(k.sd === undefined) k.sd = Math.abs(Math.round(k.pts[0]*7919 + k.pts[1]*104729 + String(k.t).length*31)) % 2147483646 + 1;
  let v = k.sd;
  return ()=> (v = v*48271 % 2147483647) / 2147483647;
}
function asgCurves(d){ // "M.. C.." to lists of points, one list per pen stroke
  const out = [];
  let cur;
  d.match(/[MC][^MC]*/g).forEach(part=>{
    const v = part.match(/-?\d+(\.\d+)?/g).map(Number);
    if(part[0] === 'M'){ cur = [v[0], v[1]]; out.push([cur]); return; }
    for(let i=0; i<v.length; i+=6){
      const [ax,ay,bx,by,cx,cy] = v.slice(i, i+6), [px,py] = cur;
      for(let j=1; j<=24; j++){ const t = j/24, u = 1-t; out[out.length-1].push([u*u*u*px + 3*u*u*t*ax + 3*u*t*t*bx + t*t*t*cx, u*u*u*py + 3*u*u*t*ay + 3*u*t*t*by + t*t*t*cy]); }
      cur = [cx, cy];
    }
  });
  return out;
}
function asgLoop(cx, cy, rx, ry, rng){ // a loose oval whose ends overlap
  const a0 = -(95 + rng()*25)*Math.PI/180, ph = rng()*6, pts = [];
  for(let i=0; i<=90; i++){
    const t = i/90, a = a0 - t*400*Math.PI/180, g = 1 + .045*Math.sin(t*9 + ph) + .1*(t - .5);
    pts.push([cx + rx*g*Math.cos(a) + ry*.12*Math.sin(a), cy + ry*g*Math.sin(a)]);
  }
  return pts;
}
// o: w width, start and end as parts of w, tail length of the taper, wob hand tremor
function asgBrush(line, rng, o){
  const q = [line[0]];
  for(let i=1; i<line.length; i++){
    const [ax,ay] = line[i-1], [bx,by] = line[i], n = Math.max(1, Math.ceil(Math.hypot(bx-ax, by-ay)/2.5));
    for(let j=1; j<=n; j++) q.push([ax + (bx-ax)*j/n, ay + (by-ay)*j/n]);
  }
  const dist = [0];
  for(let i=1; i<q.length; i++) dist.push(dist[i-1] + Math.hypot(q[i][0]-q[i-1][0], q[i][1]-q[i-1][1]));
  const total = dist[dist.length-1], ph = [rng()*6, rng()*6, rng()*6, rng()*6], f = n=> Math.round(n*10)/10;
  const dot = q.map(([x,y], i)=>{
    const l = dist[i], press = o.start + (1-o.start)*Math.sin(Math.min(l/25, 1)*Math.PI/2);
    const lift = Math.min(1, (total - l)/(o.tail || total*.38 || 1)), taper = o.end + (1-o.end)*(1 - (1-lift)**1.5);
    const w = o.w*press*taper*(1 + .09*Math.sin(l*.11 + ph[0]) + .05*Math.sin(l*.47 + ph[1]));
    return [x + Math.sin(l*.045 + ph[2])*o.wob, y + Math.cos(l*.052 + ph[3])*o.wob, Math.max(.35, w/2)];
  });
  const circle = ([x,y,r])=> `M${f(x-r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2*r)} 0Z`;
  let d = circle(dot[0]);
  for(let i=1; i<dot.length; i++){
    const [ax,ay,ar] = dot[i-1], [bx,by,br] = dot[i], len = Math.hypot(bx-ax, by-ay) || 1, nx = -(by-ay)/len, ny = (bx-ax)/len;
    d += `M${f(ax+nx*ar)} ${f(ay+ny*ar)}L${f(bx+nx*br)} ${f(by+ny*br)}L${f(bx-nx*br)} ${f(by-ny*br)}L${f(ax-nx*ar)} ${f(ay-ny*ar)}Z` + circle(dot[i]);
  }
  return d;
}
// path of a tick, cross, circle or pen stroke; for a text mark that is a score like 2/4, the oval around it.
// Kept until the mark changes, so drawing one stroke does not rebuild all the others.
const asgInkSeen = new WeakMap();
function asgInkPath(k){
  const sig = [k.t, k.s, k.fs, k.w, k.al, k.b, k.pts].join(), old = asgInkSeen.get(k);
  if(old && old.sig === sig) return old.d;
  const d = asgInkShape(k);
  asgInkSeen.set(k, { sig, d });
  return d;
}
function asgInkShape(k){
  const rng = asgRandom(k), [x,y] = k.pts;
  if(k.s !== undefined){
    if(k.t !== 'text' || !/^\s*\d+(\.\d+)?\s*\/\s*\d+\s*$/.test(k.s)) return '';
    const b = asgTextBox(k), wide = asgMeasure.measureText(String(k.s).trim()).width, al = k.al || 'start';
    const cx = al === 'middle' ? b.x + b.w/2 : al === 'end' ? b.x + b.w - 10 - wide/2 : b.x + 10 + wide/2;
    return asgBrush(asgLoop(cx, b.y - b.fs*.3, wide/2 + 20, b.fs*.7, rng), rng, { w:2.7, start:.6, end:.3, wob:.6 });
  }
  if(k.t === 'pen'){ // the finger's own line, lightly smoothed
    const raw = [];
    for(let i=0; i<k.pts.length; i+=2) raw.push([k.pts[i], k.pts[i+1]]);
    const soft = raw.map((p,i)=> !i || i === raw.length-1 ? p : [(raw[i-1][0] + 2*p[0] + raw[i+1][0])/4, (raw[i-1][1] + 2*p[1] + raw[i+1][1])/4]);
    return asgBrush(soft, rng, { w:3.6, start:.55, end:.3, tail:22, wob:0 });
  }
  if(k.t === 'circle') return asgBrush(asgLoop(x, y, 50, 37, rng), rng, { w:2.7, start:.6, end:.25, wob:.7 });
  const size = .92 + rng()*.16, turn = (rng() - .5)*.22, c = Math.cos(turn)*size, n = Math.sin(turn)*size;
  return asgCurves(ASG_STAMPS[k.t]).map(line=> asgBrush(line.map(([a,b])=> [x + a*c - b*n, y + a*n + b*c]), rng,
    { w:3.9, start:.6, end:k.t === 'cross' ? .3 : .08, wob:.55 })).join('');
}
// An AI mark the teacher changes becomes the teacher's; remember where it was, so a recheck does not add it again
function asgOwn(k){
  if(!k.ai) return;
  delete k.ai;
  k.was = k.t === 'note' ? [k.pts[2], k.pts[3]] : [k.pts[0], k.pts[1]];
}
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
const asgLeadEnd = (k, b)=>{ const o = k.le || [0, b.fs - 10]; return [b.x + o[0], b.y - b.fs + o[1]]; };
const asgOnText = (k, x, y)=>{ const f = asgFrame(k); return x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h; };
function asgAutoFit(k){
  const h = asgFrame(k).h;
  k.h = h;
  for(k.fs = 90; k.fs > 14; k.fs--){ const b = asgTextBox(k); if(b.rows.length*b.lh + 10 <= h) break; }
}

function asgAnnotate(box, a, sub, key, admin){
  if(!document.getElementById('asgHand')) document.head.appendChild(el('<link id="asgHand" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@600&display=swap">'));
  const state = { lines:asgCleanLines(sub.lines), ink:(sub.ink || []).slice() };
  const editLines = admin || (sub.status === 'submitted' && !sub.linesDone);
  const tools = $('.asg-tools', box), foot = $('.asg-foot', box), NS = 'http://www.w3.org/2000/svg';
  let tool = admin ? 'scroll' : 'lines', sel = null;
  // the part above the first line also needs a question number
  const FIRST_Y = .03; // a little below the top, so the first line can be seen and dragged
  if(!state.lines.some(l=> l.top)) state.lines.push({ p:0, y:FIRST_Y, top:true });
  else if(editLines) state.lines.forEach(l=>{ if(l.top && !l.y) l.y = FIRST_Y; });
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
        if(k.s !== undefined){
          const b = asgTextBox(k), note = k.t === 'note', al = k.al || 'start';
          const tx = al === 'middle' ? b.x + b.w/2 : al === 'end' ? b.x + b.w - 10 : b.x + 10;
          const col = /^#[0-9a-f]{6}$/i.test(k.c) ? `;fill:${k.c}` : '';
          const spans = b.rows.map((r,i)=>`<tspan x="${tx}" dy="${i?b.lh:0}">${esc(r)}</tspan>`).join('');
          const frame = note ? `${k.pts.length > 3 ? `<path class="lead" d="M${k.pts[2]} ${k.pts[3]}L${asgLeadEnd(k, b).join(' ')}"/>` : ''}<rect x="${b.x}" y="${b.y - b.fs}" width="${b.w}" height="${b.h}" rx="10"/>` : '';
          const ring = asgInkPath(k);
          return `${frame}${ring ? `<path class="ink" d="${ring}"${col ? ` style="${col.slice(1)}"` : ''}/>` : ''}<text text-anchor="${al}" style="font:${asgFont(k)}${col}" x="${tx}" y="${b.y}">${spans}</text>`;
        }
        return `<path class="ink" d="${asgInkPath(k)}"/>`;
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
          asgOwn(k);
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
    function ends(pg){
      const k = sel; if(k.t !== 'note' || k.pts.length < 4) return;
      [false, true].forEach(atBox=>{
        const at = ()=> atBox ? asgLeadEnd(k, asgTextBox(k)) : [k.pts[2], k.pts[3]];
        const dot = el('<div class="asg-box asg-end"></div>');
        const put = ()=>{ const q = at(); dot.style.left = q[0]/vbW*100+'%'; dot.style.top = q[1]/pg.H*100+'%'; };
        put(); pg.holder.appendChild(dot);
        dot.addEventListener('pointerdown', e=>{
          e.preventDefault(); e.stopPropagation(); dot.setPointerCapture(e.pointerId);
          const q = at(), o = k.le || [0, asgTextBox(k).fs - 10], old = o.slice(), unit = vbW/pg.wrap.getBoundingClientRect().width, sx = e.clientX, sy = e.clientY;
          dot.onpointermove = m=>{
            const dx = Math.round((m.clientX-sx)*unit), dy = Math.round((m.clientY-sy)*unit);
            asgOwn(k);
            if(atBox) k.le = [old[0]+dx, old[1]+dy]; else { k.pts[2] = q[0]+dx; k.pts[3] = q[1]+dy; }
            draw(pg, k.p); put();
          };
          dot.onpointerup = dot.onpointercancel = ()=>{ dot.onpointermove = null; paint(); };
        });
      });
    }
    function panel(){
      const host = $('.asg-sel', tools); if(!host) return;
      if(host.of === sel) return;
      host.of = sel; host.innerHTML = '';
      if(!sel) return;
      const text = sel.s !== undefined;
      host.innerHTML = (text ? '<textarea rows="2"></textarea><button data-a="less">A−</button><button data-a="more">A+</button><button data-a="bold">B</button><button data-a="start">⇤</button><button data-a="middle">↔</button><button data-a="end">⇥</button><button data-a="fit">Auto-fit</button><input type="color">' : '') + '<button data-a="del">Delete</button>';
      const change = f=>{ asgOwn(sel); f(); paint(); };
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
          // a student cannot give one number to two lines; the teacher still can, for an answer written in two places
          const taken = new Set(admin ? [] : state.lines.filter(x=> x !== l && x.q).map(x=> x.q));
          const blank = l.top ? '?' : 'Q?';
          const tag = editLines
            ? el(`<select class="asg-tag${l.q?'':' empty'}"><option value="">${blank}</option>${Array.from({length:total}, (_,i)=> taken.has(i+1) && l.q !== i+1 ? '' : `<option value="${i+1}"${l.q===i+1?' selected':''}>Q${i+1}</option>`).join('')}</select>`)
            : l.q ? el(`<span class="asg-tag">Q${l.q}</span>`) : null;
          if(tag){ tag.style.top = l.y*100 + '%'; pg.holder.appendChild(tag); if(editLines) tag.addEventListener('change', ()=>{ l.q = +tag.value || null; paint(); }); }
          if(l.top && !tag) return; // the first line can be moved but not removed, and "?" is never saved as a number
          const line = el(`<div class="asg-line" style="top:${l.y*100}%">${editLines ? `<button class="grip" aria-label="Move line">⋮⋮</button>${l.top ? '' : '<button class="x" aria-label="Remove line">✕</button>'}` : ''}</div>`);
          if(editLines){
            if(!l.top) $('.x', line).addEventListener('click', ()=>{ state.lines.splice(state.lines.indexOf(l),1); paint(); });
            const grip = $('.grip', line);
            grip.addEventListener('pointerup', ()=> paint()); // brings the Q box along
            grip.addEventListener('pointerdown', e=>{ e.stopPropagation(); grip.setPointerCapture(e.pointerId); });
            grip.addEventListener('pointermove', e=>{
              if(!grip.hasPointerCapture(e.pointerId)) return;
              const r = pg.wrap.getBoundingClientRect(); l.y = Math.min(1, Math.max(0, (e.clientY - r.top)/r.height)); line.style.top = l.y*100 + '%';
            });
          }
          pg.holder.appendChild(line);
        });
        if(sel && sel.p === p){ frame(pg); ends(pg); }
      });
      const c = $('.asg-count', box);
      if(c && a.questionCount){
        const have = new Set(state.lines.map(l=> l.q));
        const miss = Array.from({length:a.questionCount}, (_,i)=> i+1).filter(n=> !have.has(n));
        c.textContent = miss.length === a.questionCount ? 'No answers marked yet' : miss.length ? 'Not attempted: ' + miss.map(n=>'Q'+n).join(', ') : 'All questions marked';
      }
    }
    if(admin){
      tools.innerHTML = '<div class="tab-filter">' + [['scroll','Scroll'],['pen','Pen'],['tick','✓'],['cross','✗'],['circle','◯'],['text','Text'],['lines','Lines'],['erase','Eraser'],['undo','Undo']]
        .map(t=>`<button data-k="${t[0]}" class="${t[0]===tool?'active':''}">${t[1]}</button>`).join('') + '</div><input class="asg-search" placeholder="Remark or marks, then tap the page"><div class="asg-sel"></div>';
      tools.addEventListener('click', e=>{
        const b = e.target.closest('button'); if(!b || !b.dataset.k) return;
        if(b.dataset.k === 'undo'){ state.ink.pop(); return paint(); }
        tool = b.dataset.k; $all('button', tools).forEach(x=> x.classList.toggle('active', x === b)); paint();
      });
    } else if(editLines){
      const top = $('.asg-q', box); // not waiting yet: the student still has this step
      if(sub.status !== 'published' && top) top.textContent = 'One more step: mark where each answer starts, then tap Done.';
      tools.innerHTML = '<div class="asg-q">Swipe sideways between two answers to draw a line. Then pick the question number of each part.\n<b class="asg-count"></b></div>';
      foot.innerHTML = `<button class="btn btn-primary">Done</button>${sub.sirLines ? '' : '<button class="btn-sm btn-ghost">I can’t, Sir will do it</button>'}`;
      const [ok, sir] = $all('button', foot);
      const save = data=> db.collection('submissions').doc(key).update(data).then(()=>{ box.remove(); toast('Saved. Waiting to be checked'); }).catch(()=> toast('Couldn’t save'));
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
      // skip a new mark that repeats one the teacher already changed: same page and kind, at almost the same spot
      const repeats = (p, t, x, y)=> state.ink.some(k=> k.was && k.p === p && k.t === t && Math.hypot(k.was[0]-x, k.was[1]-y) < 60);
      let n = 0;
      list.slice().sort((a,b)=> a.page - b.page || a.y - b.y).forEach(m=>{
        const p = m.page - 1, pg = pages[p];
        if(!pg) return;
        const x = Math.max(20, Math.min(980, m.x)), y = Math.round(Math.max(20, Math.min(980, m.y))/1000*pg.H), text = String(m.text || '').trim();
        if(repeats(p, m.type === 'score' ? 'text' : m.type, x, y)) return;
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
  const over = el('<div class="field"><label>Overall observation (on page 1)</label><textarea rows="3" data-f="overall"></textarea></div>'), ot = $('textarea', over);
  ot.value = box.aiOverall || '';
  ot.addEventListener('input', ()=>{ box.aiOverall = ot.value; box.overallEdited = true; });
  out.appendChild(over);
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

const AI_RUNNING = new Set();   // survives closing and reopening the copy
// AI suggestion for the teacher only: nothing is saved until Publish, and then only what the teacher leaves in the fields
function asgAiPanel(box, a, key){
  const doc = db.collection('assignments').doc(a.id).collection('private').doc('key');
  const scheme = $('.asg-key textarea', box), btn = $('.asg-ai', box), out = $('.asg-aiout', box);
  let saved = '';
  const file = $('.asg-key input', box), note = $('.asg-key .asg-pick span', box);
  file.addEventListener('change', async ()=>{
    if(!file.files.length) return;
    btn.disabled = true; note.innerHTML = '<span class="spinner sm"></span>Uploading…';
    try{ await asgCall({ action:'putkey', assignmentId:a.id, files: await asgEncode(file) }); note.textContent = 'Saved: ' + Array.from(file.files).map(f=>f.name).join(', '); }
    catch(e){ console.error(e); note.textContent = 'Upload failed: ' + e.message; }
    btn.disabled = false; file.value = '';
  });
  const loaded = doc.get().then(d=>{ saved = d.exists ? d.data().text : ''; scheme.value = saved; }).catch(e=> console.error(e));
  btn.addEventListener('click', async ()=>{
    if(AI_RUNNING.has(key)){ toast('This copy is still being checked'); return; }
    AI_RUNNING.add(key);
    btn.disabled = true; btn.innerHTML = '<span class="spinner sm"></span>Checking…'; out.innerHTML = '';
    try{
      await loaded;
      const text = scheme.value.trim();
      if(text !== saved){ await doc.set({ text }); saved = text; }
      if(!box.asg) throw new Error('wait for the copy to load');
      const pages = box.asg.pictures(), tags = box.asg.tags();
      let r;
      try{ r = (await asgCall({ action:'aicheck', key, pages, tags })).result; }
      catch(e){
        if(!e.unknown && !/already being checked/.test(e.message)) throw e;
        out.innerHTML = '<p>Still waiting for the result. Keep this copy open.</p>';
        r = await asgAwaitAi(key, pages, tags, box, e);
        out.innerHTML = '';
      }
      const placed = box.asg.addAi(r.marks || []);
      const total = Math.min(a.totalMarks, r.questions.reduce((n,q)=> n + (+q.marks || 0), 0));
      box.aiQuestions = asgMergeReport(box.aiQuestions || [], r.questions || []);
      if(!box.overallEdited) box.aiOverall = r.overall || '';
      asgShowReport(box, a);
      const use = $('.btn-success', out);
      if(use && !$('.asg-mark', box).value) use.click();
      out.insertAdjacentHTML('afterbegin', (r.hasScheme ? '' : '<div class="asg-err">No marking scheme: check these marks extra carefully.</div>') + `<p>${placed} marks placed on the pages. Check each one.</p>`);
    }catch(e){ console.error(e); out.innerHTML = `<div class="asg-err">AI check failed: ${esc(e.message)}</div>`; }
    AI_RUNNING.delete(key);
    btn.disabled = false; btn.textContent = 'AI check';
  });
}

// photos become A4 pages of one PDF; HEIC is converted on the phone
async function asgImage(file){
  try{ return await createImageBitmap(file); }
  catch(e){
    if(!/\.hei[cf]$/i.test(file.name)) throw new Error('Couldn’t read ' + file.name);
    if(!window.heic2any) await new Promise((ok,no)=>{ const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/heic2any/0.0.4/heic2any.min.js'; s.onload = ok; s.onerror = ()=> no(new Error('Couldn’t load the HEIC converter')); document.head.appendChild(s); });
    return createImageBitmap([].concat(await heic2any({ blob:file, toType:'image/jpeg', quality:0.9 }))[0]);
  }
}
async function asgPhotoPage(file){
  const img = await asgImage(file), c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = ASG_W; c.height = Math.round(ASG_W*img.height/img.width); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}
function asgPicker(box, pick){
  const note = $('.asg-pick span', box), label = $('.asg-pick', box), host = $('.asg-thumbs', box), send = $('.btn-primary', box);
  let pages = [], pdf = null, pdfInfo = null, ed = null, locked = false;
  const FULL = [0,0,1,1];
  const load = async src=>{ const i = new Image(); i.src = src; await i.decode(); return i; };
  const canvas = (w, h)=>{ const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // Every edit is redrawn from the untouched photo, so it can be reset and quality does not keep dropping.
  async function turned(p){
    const i = await load(p.orig), side = p.rot % 180, c = canvas(side ? i.height : i.width, side ? i.width : i.height), g = c.getContext('2d');
    g.translate(c.width/2, c.height/2); g.rotate(p.rot*Math.PI/180); g.drawImage(i, -i.width/2, -i.height/2);
    return c;
  }
  async function render(p){
    if(!p.rot && p.crop.join() === FULL.join()) return void (p.url = p.orig);
    const t = await turned(p), [x1,y1,x2,y2] = p.crop, w = (x2-x1)*t.width, h = (y2-y1)*t.height, c = canvas(ASG_W, ASG_W*h/w);
    c.getContext('2d').drawImage(t, x1*t.width, y1*t.height, w, h, 0, 0, c.width, c.height);
    p.url = c.toDataURL('image/jpeg', 0.85);
  }
  const newPage = async file=>{ const orig = await asgPhotoPage(file); return { orig, url:orig, rot:0, crop:FULL.slice() }; };

  function paint(){
    label.firstElementChild.nextElementSibling.textContent = pdf ? 'Replace PDF' : pages.length ? 'Add more pages' : 'Choose your answers';
    note.textContent = pdf ? 'Ready to submit' : pages.length ? `${pages.length} page${pages.length > 1 ? 's' : ''} ready. Tap a page to edit it` : 'One PDF, or photos (up to 10 MB)';
    host.innerHTML = '';
    if(pdf){
      const card = el(`<div class="asg-pdfcard"><div class="asg-pdfcard-view"></div><div><b></b><small></small><button type="button" class="btn-sm btn-ghost">Remove PDF</button></div></div>`);
      $('b', card).textContent = pdf.name;
      const size = (pdf.size/1048576).toFixed(1) + ' MB';
      const show = ()=>{ $('small', card).textContent = size + (pdfInfo.pages ? ` · ${pdfInfo.pages} page${pdfInfo.pages > 1 ? 's' : ''}` : ''); if(pdfInfo.thumb) $('.asg-pdfcard-view', card).appendChild(pdfInfo.thumb); };
      show();
      $('button', card).addEventListener('click', ()=>{ if(locked) return; pdf = null; paint(); });
      return void host.appendChild(card);
    }
    pages.forEach((p,i)=>{
      const t = el(`<figure data-i="${i}" role="button" tabindex="0" aria-label="Edit page ${i+1}"><img src="${p.url}" alt="Page ${i+1}"><figcaption>${i+1}</figcaption><button type="button" class="asg-grip" aria-label="Drag to reorder">⠿</button></figure>`);
      const grip = $('button', t);
      t.addEventListener('click', e=>{ if(!locked && e.target !== grip) edit(i); });
      grip.addEventListener('pointerdown', e=>{
        if(locked) return;
        e.preventDefault(); grip.setPointerCapture(e.pointerId); t.classList.add('dragging');
        // the dragged figure stays put in the DOM (moving it would drop the touch); its neighbours move past it
        grip.onpointermove = m=>{
          const over = document.elementFromPoint(m.clientX, m.clientY), f = over && over.closest('figure');
          if(!f || f === t || f.parentNode !== host) return;
          const all = Array.from(host.children), from = all.indexOf(t), to = all.indexOf(f);
          if(to > from) all.slice(from+1, to+1).forEach(n=> host.insertBefore(n, t));
          else all.slice(to, from).reverse().forEach(n=> host.insertBefore(n, t.nextSibling));
        };
        grip.onpointerup = grip.onpointercancel = ()=>{
          grip.onpointermove = null;
          pages = Array.from(host.children, n=> pages[+n.dataset.i]); paint();
        };
      });
      host.appendChild(t);
    });
  }

  function edit(at){
    let cropping = null, working = false, armed = false;
    ed = el(`<div class="overlay open asg-ed"><div class="asg-ed-top"><button type="button" class="btn-sm btn-ghost" data-a="prev" aria-label="Previous page">‹</button><b></b><button type="button" class="btn-sm btn-ghost" data-a="next" aria-label="Next page">›</button></div>
      <div class="asg-ed-stage"><div class="asg-ed-frame"><img alt="Page"><div class="asg-crop" hidden><i></i><i></i><i></i><i></i></div></div></div>
      <div class="asg-ed-tools"></div><button type="button" class="btn btn-primary" data-close>Done</button><input type="file" accept="image/*" hidden></div>`);
    const tools = $('.asg-ed-tools', ed), img = $('img', ed), frame = img.parentNode, cropEl = $('.asg-crop', ed), file = $('input', ed), done = $('[data-close]', ed), mine = ed;
    const button = (a, text)=> `<button type="button" class="btn-sm btn-ghost" data-a="${a}">${text}</button>`;
    const place = ()=>{ const [x1,y1,x2,y2] = cropping; Object.assign(cropEl.style, { left:x1*100+'%', top:y1*100+'%', width:(x2-x1)*100+'%', height:(y2-y1)*100+'%' }); };
    async function draw(){
      const p = pages[at];
      $('b', ed).textContent = `Page ${at+1} of ${pages.length}`;
      $('[data-a=prev]', ed).disabled = !!cropping || at === 0; $('[data-a=next]', ed).disabled = !!cropping || at === pages.length-1;
      img.src = cropping ? (await turned(p)).toDataURL('image/jpeg', 0.85) : p.url;
      cropEl.hidden = !cropping; done.hidden = !!cropping; armed = false;
      tools.innerHTML = cropping ? button('cancel','Cancel') + button('reset','Full page') + button('apply','Apply crop')
        : button('crop','Crop') + button('rotate','Rotate') + button('retake','Retake') + button('delete','Delete');
      if(cropping) place();
    }
    frame.addEventListener('pointerdown', e=>{
      if(!cropping) return;
      e.preventDefault(); frame.setPointerCapture(e.pointerId);
      const at01 = m=>{ const r = frame.getBoundingClientRect(); return [Math.min(1, Math.max(0, (m.clientX-r.left)/r.width)), Math.min(1, Math.max(0, (m.clientY-r.top)/r.height))]; };
      const [x,y] = at01(e), ix = Math.abs(x-cropping[0]) < Math.abs(x-cropping[2]) ? 0 : 2, iy = Math.abs(y-cropping[1]) < Math.abs(y-cropping[3]) ? 1 : 3;
      const move = m=>{
        const [nx,ny] = at01(m);
        cropping[ix] = ix ? Math.max(nx, cropping[0]+0.15) : Math.min(nx, cropping[2]-0.15);
        cropping[iy] = iy === 3 ? Math.max(ny, cropping[1]+0.15) : Math.min(ny, cropping[3]-0.15);
        place();
      };
      frame.onpointermove = move; frame.onpointerup = frame.onpointercancel = ()=>{ frame.onpointermove = null; };
    });
    async function act(a){
      const p = pages[at];
      if(a === 'prev') at--;
      else if(a === 'next') at++;
      else if(a === 'crop') cropping = p.crop.slice();
      else if(a === 'cancel') cropping = null;
      else if(a === 'reset') cropping = FULL.slice();
      else if(a === 'apply'){ p.crop = cropping; cropping = null; await render(p); paint(); }
      else if(a === 'rotate'){ const [x1,y1,x2,y2] = p.crop; p.crop = [1-y2, x1, 1-y1, x2]; p.rot = (p.rot+90) % 360; await render(p); paint(); }
      else if(a === 'retake') return file.click();
      else if(a === 'delete'){
        if(!armed){ armed = true; $('[data-a=delete]', tools).textContent = 'Tap again'; return; }
        pages.splice(at, 1); paint();
        if(!pages.length) return mine.remove();
        at = Math.min(at, pages.length-1);
      }
      await draw();
    }
    async function guard(run){
      if(working) return;
      working = true;
      try{ await run(); }catch(e){ console.error(e); toast(e.message || 'Couldn’t edit this page'); }
      working = false;
    }
    mine.addEventListener('click', e=>{ const b = e.target.closest('[data-a]'); if(b && !b.disabled) guard(()=> act(b.dataset.a)); });
    file.addEventListener('change', ()=>{ const f = file.files[0]; file.value = ''; if(f) guard(async ()=>{ pages[at] = await newPage(f); paint(); await draw(); }); });
    done.addEventListener('click', ()=> mine.remove());
    document.body.appendChild(mine);
    draw();
  }

  async function readPdf(doc){
    const info = { pages:0, thumb:null };
    try{ // preview only: a PDF that cannot be previewed can still be submitted
      if(!window.pdfjsLib) await asgScript(ASG_PDFJS + 'pdf.min.js');
      pdfjsLib.GlobalWorkerOptions.workerSrc = ASG_PDFJS + 'pdf.worker.min.js';
      const d = await pdfjsLib.getDocument({ data: new Uint8Array(await doc.arrayBuffer()), isEvalSupported:false }).promise;
      info.pages = d.numPages;
      const page = await d.getPage(1), vp = page.getViewport({ scale: 200 / page.getViewport({ scale:1 }).width }), c = canvas(vp.width, vp.height);
      await page.render({ canvasContext:c.getContext('2d'), viewport:vp }).promise;
      info.thumb = c;
    }catch(e){ console.error(e); }
    return info;
  }

  pick.addEventListener('change', async ()=>{
    const files = Array.from(pick.files); pick.value = '';
    if(!files.length || locked) return;
    send.disabled = true; note.innerHTML = '<span class="spinner sm"></span>Preparing pages…';
    try{
      const doc = files.find(f=> /pdf$/i.test(f.type || f.name));
      if(doc){
        if(doc.size > ASG_MAX_BYTES) throw new Error('This PDF is over 10 MB');
        pdfInfo = await readPdf(doc);
        if(pages.length || files.length > 1) toast('The PDF replaces the photos');
        pdf = doc; pages = [];
      } else {
        const added = [];
        for(const f of files) added.push(await newPage(f));
        pages = pages.concat(added); pdf = null;
      }
    }catch(e){ console.error(e); toast(e.message); }
    paint(); send.disabled = false;
  });
  const get = async ()=>{
    const blob = pdf || (pages.length && asgPdf(pages.map(p=> p.url)));
    if(!blob) throw new Error('Choose your answers first');
    if(blob.size > ASG_MAX_BYTES) throw new Error('Files are over 10 MB');
    return [{ type:'application/pdf', data: await asgBase64(blob) }];
  };
  get.ready = ()=> !!(pdf || pages.length);
  get.close = ()=>{ if(ed) ed.remove(); };
  // while uploading, nothing can be changed
  get.lock = on=>{ locked = on; pick.disabled = on; label.classList.toggle('locked', on); host.classList.toggle('locked', on); };
  return get;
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
    g.save(); g.strokeStyle = g.fillStyle = '#e02424'; g.lineWidth = 3.5;
    if(k.s !== undefined){
      const b = asgTextBox(k), al = k.al || 'start';
      if(k.t === 'note'){
        if(k.pts.length > 3){ g.lineWidth = 2; g.setLineDash([6,8]); g.beginPath(); g.moveTo(k.pts[2], k.pts[3]); g.lineTo(...asgLeadEnd(k, b)); g.stroke(); g.setLineDash([]); }
        g.lineWidth = 3; g.fillStyle = '#fff5f5'; g.fillRect(b.x, b.y - b.fs, b.w, b.h); g.strokeRect(b.x, b.y - b.fs, b.w, b.h); g.fillStyle = '#991b1b';
      }
      if(k.c) g.fillStyle = k.c;
      g.font = asgFont(k); g.textAlign = al === 'middle' ? 'center' : al === 'end' ? 'right' : 'left';
      b.rows.forEach((r,i)=> g.fillText(r, al === 'middle' ? b.x + b.w/2 : al === 'end' ? b.x + b.w - 10 : b.x + 10, b.y + i*b.lh));
      const ring = asgInkPath(k);
      if(ring) g.fill(new Path2D(ring));
    } else g.fill(new Path2D(asgInkPath(k)));
    g.restore();
  });
}
// area of a page that holds writing: local contrast, ignoring long straight paper edges and rules; all marks are included
function asgContentBox(img, H, marks){
  const W = 500, h = Math.round(H/2), c = document.createElement('canvas'); c.width = W; c.height = h;
  const g = c.getContext('2d', { willReadFrequently:true }); g.drawImage(img, 0, 0, W, h);
  const d = g.getImageData(0, 0, W, h).data, L = i=> d[i*4]*.3 + d[i*4+1]*.59 + d[i*4+2]*.11, on = new Uint8Array(W*h);
  for(let y=2; y<h-3; y++) for(let x=2; x<W-3; x++){ const i = y*W+x, v = L(i); if(Math.abs(v-L(i+1)) > 22 || Math.abs(v-L(i+W)) > 22) on[i] = 1; }
  const drop = [];
  const runs = (n, m, at, max)=>{ for(let a=0; a<n; a++){ let s = 0; for(let b=0; b<=m; b++){ if(b<m && on[at(a,b)]) continue; if(b-s > max) for(let j=s; j<b; j++) drop.push(at(a,j)); s = b+1; } } };
  runs(h, W, (y,x)=> y*W+x, W*.3); runs(W, h, (x,y)=> y*W+x, h*.3);
  drop.forEach(i=> on[i] = 0);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const add = (ax,ay,bx,by)=>{ x0 = Math.min(x0,ax); y0 = Math.min(y0,ay); x1 = Math.max(x1,bx); y1 = Math.max(y1,by); };
  for(let i=0; i<on.length; i++) if(on[i]){ const x = (i%W)*2, y = Math.floor(i/W)*2; add(x, y, x+2, y+2); }
  if(x1 < 0) add(0, 0, 1000, H);
  marks.forEach(k=>{ const f = asgFrame(k); add(f.x, f.y, f.x+f.w, f.y+f.h); if(k.t === 'note' && k.pts.length > 3) add(k.pts[2]-5, k.pts[3]-5, k.pts[2]+5, k.pts[3]+5); });
  x0 = Math.max(0, x0-25); y0 = Math.max(0, y0-25); x1 += 25; y1 = Math.min(H, y1+25);
  return { x:x0, y:y0, w:x1-x0, h:y1-y0 };
}
// d = { title, subject, student, date, marks, total, questions, ink, sheets, vbW, logo, observation }
function asgReportPages(d){
  const pages = [], W = ASG_W - 2*ASG_M, P = '#3b1578', RED = '#b91c1c', INK = '#262431', LAV = '#f3f0fd', END = ASG_H - 100;
  let g, y;
  const font = (s, w)=> g.font = `${w || 400} ${s}px system-ui,sans-serif`;
  const say = (t, x, ty, s, w, col, al)=>{ font(s, w); g.fillStyle = col || INK; g.textAlign = al || 'left'; g.fillText(t, x, ty); g.textAlign = 'left'; };
  const box = (x, by, w, h, col)=>{ g.fillStyle = col; g.fillRect(x, by, w, h); };
  const rows = (t, w, s, wt)=>{ font(s, wt); return asgRows(g, t, w); };
  const lines = (list, x, ty, s, wt, col)=>{ list.forEach((r,i)=> say(r, x, ty + s + i*s*1.4, s, wt, col)); return list.length*s*1.4; };
  const page = ()=>{
    const c = document.createElement('canvas'); c.width = ASG_W; c.height = ASG_H; pages.push(c);
    g = c.getContext('2d'); box(0, 0, ASG_W, ASG_H, '#fff');
    const first = pages.length === 1, size = first ? 118 : 72, top = first ? 70 : 40;
    let x = ASG_M;
    if(d.logo){ g.drawImage(d.logo, x, top, size, size); x += size + 30; box(x - 15, top + 6, 2, size - 12, '#c4b5fd'); x += 10; }
    say('Atomic Minds · Evaluated Answer Script', x, top + (first ? 60 : 47), first ? 44 : 30, 700, P);
    if(first) say('A C A D E M I C   A S S E S S M E N T   R E P O R T', x, top + 102, 19, 600, '#6d5ba8');
    y = top + size + 20; box(ASG_M, y, W, 3, P); y += 30;
  };
  page();
  [['Student Name', d.student], ['Assignment', d.title], ['Subject', d.subject || '—']].forEach((r,i)=>{ say(r[0], ASG_M, y+28+i*40, 24, 700, P); say(': ' + r[1], ASG_M+200, y+28+i*40, 24); });
  [['Submitted On', d.date || '—'], ['Evaluated On', new Date().toLocaleDateString('en-IN')], ['Time Taken', d.timeTaken || '—']].forEach((r,i)=>{ say(r[0], 760, y+28+i*40, 23, 700, P); say(': ' + r[1], 940, y+28+i*40, 23); });
  y += 140;
  const lost = Math.round((d.total - d.marks)*100)/100;
  box(ASG_M, y, W, 140, LAV);
  say(`${d.marks} / ${d.total}`, ASG_M+220, y+100, 80, 700, RED, 'center');
  say(`${Math.round(d.marks/d.total*1000)/10}%`, ASG_M+590, y+95, 62, 700, P, 'center');
  box(ASG_M+440, y+30, 2, 80, '#a78bfa'); box(ASG_M+740, y+30, 2, 80, '#a78bfa');
  say(`Marks Obtained: ${d.marks}`, ASG_M+780, y+62, 28, 600); say(`Marks Lost: ${lost}`, ASG_M+780, y+108, 28, 600, RED);
  y += 170;
  const obs = rows(d.observation, W - 60, 23), after = obs.length*32 + 220;
  // shrink the table type a little, if needed, so the summary stays on one page
  let fs, lh, table, natural;
  for(fs of [22, 20, 18]){
    lh = fs*1.34; table = d.questions.map(q=> ({ q, t:rows(q.comment || '', W - 385, fs) }));
    natural = table.reduce((n,r)=> n + r.t.length*lh + 14, 56);
    if(natural <= END - y - after) break;
  }
  const pad = Math.max(0, Math.min(36, (END - y - after - natural)/(table.length || 1)));
  const head = ()=>{ box(ASG_M, y, W, 56, P); say('Question', ASG_M+24, y+37, 23, 700, '#fff'); say('Marks', ASG_M+255, y+37, 23, 700, '#fff', 'center'); say('Examiner remark', ASG_M+360, y+37, 23, 700, '#fff'); y += 56; };
  if(table.length) head();
  table.forEach((r,i)=>{
    const h = r.t.length*lh + 14 + pad;
    if(y + h > END){ page(); head(); }
    box(ASG_M, y, W, h, i%2 ? LAV : '#fff'); box(ASG_M, y+h-1, W, 1, '#d8d0f0'); box(ASG_M+170, y, 1, h, '#d8d0f0'); box(ASG_M+340, y, 1, h, '#d8d0f0');
    say('Q' + r.q.q, ASG_M+24, y+h/2+8, 23, 700); say(`${r.q.marks} / ${r.q.max}`, ASG_M+255, y+h/2+8, 24, 700, RED, 'center');
    r.t.forEach((t,j)=> say(t, ASG_M+360, y + (h - r.t.length*lh)/2 + fs + j*lh, fs)); y += h;
  });
  if(y + after > END) page();
  y += 30; box(ASG_M, y, W, obs.length*32 + 78, LAV); box(ASG_M, y, 6, obs.length*32 + 78, P);
  say('Overall Examiner Observation', ASG_M+30, y+40, 25, 700, P); lines(obs, ASG_M+30, y+52, 23);
  y += obs.length*32 + 120;
  say('Ayan Sir', ASG_W-ASG_M, y+30, 28, 700, INK, 'right'); say('Examiner, Atomic Minds', ASG_W-ASG_M, y+64, 21, 400, '#4b5563', 'right');
  d.sheets.forEach((s, i)=>{
    page();
    say(`${d.title} · Answer script, page ${i+1} of ${d.sheets.length}`, ASG_M, y+10, 21, 400, '#6b7280'); y += 30;
    const marks = d.ink.filter(m=> m.p === i), c = asgContentBox(s.img, s.H, marks);
    const k = Math.min((ASG_W - 60)/c.w, (END - y)/c.h, 2);
    g.save(); g.translate((ASG_W - c.w*k)/2, y); g.scale(k, k); g.translate(-c.x, -c.y);
    g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip();
    g.drawImage(s.img, 0, 0, 1000, s.H); asgDrawMarks(g, marks); g.restore();
  });
  // no lost-marks page at full marks
  if(+d.marks < +d.total || d.questions.some(q=> +q.marks < +q.max)){
  page();
  box(ASG_M, y, W, 66, P); say('Where Marks Were Lost & How to Improve', ASG_M+24, y+43, 28, 700, '#fff'); y += 86;
  // a long solution continues in another block, so that no block is taller than a page
  const MAX_H = 1300, items = [];
  d.questions.filter(q=> +q.marks < +q.max).forEach(q=>{
    const f = ASG_FIELDS.slice(1).map(x=> [x[1], q[x[0]]]).filter(x=> x[1]);
    if(!f.length) f.push(['Examiner remark', q.comment || '']);
    let parts = [], h = 30, more = false;
    const push = ()=>{ items.push({ q, parts, more, h:Math.max(140, h) }); parts = []; h = 30; more = true; };
    f.forEach(x=>{
      const list = rows(x[1], W - 290, 23);
      let label = x[0];
      do{
        const room = Math.floor((MAX_H - h - 36)/32.2);
        if(room < 1){ push(); continue; }
        const take = list.splice(0, room);
        parts.push([label, take]); h += 28 + take.length*32.2 + 8; label = x[0] + ' (continued)';
      }while(list.length);
    });
    push();
  });
  const gap = Math.max(16, Math.min(60, (END - y - items.reduce((n,x)=> n+x.h, 0))/(items.length + 1)));
  if(!items.length) say('No question-wise feedback was added.', ASG_M, y+30, 26);
  items.forEach(it=>{
    if(y + it.h > END) page();
    box(ASG_M, y, 230, it.h, LAV); box(ASG_M, y+it.h, W, 2, '#d8d0f0');
    say('Q' + it.q.q, ASG_M+24, y+48, 30, 700, P);
    if(it.more) say('continued', ASG_M+24, y+86, 21);
    else { say(`${Math.round((it.q.max-it.q.marks)*100)/100} lost`, ASG_M+24, y+86, 23, 700, RED); say(`${it.q.marks} / ${it.q.max}`, ASG_M+24, y+118, 21); }
    let ty = y + 14;
    it.parts.forEach(p=>{ say(p[0], ASG_M+260, ty+22, 20, 700, P); ty += 28; ty += lines(p[1], ASG_M+260, ty, 23) + 8; });
    y += it.h + gap;
  });
  }
  pages.forEach((c, i)=>{ g = c.getContext('2d'); box(ASG_M, ASG_H-72, W, 2, P); say('Atomic Minds', ASG_M, ASG_H-36, 21, 700, P); say(`Page ${i+1} of ${pages.length}`, ASG_W-ASG_M, ASG_H-36, 21, 400, P, 'right'); });
  return pages;
}
// width and height from the JPEG's frame header
function asgJpegSize(b){
  for(let i=2; i<b.length; i += 2 + (b[i+2]<<8 | b[i+3]))
    if(b[i+1] >= 0xC0 && b[i+1] <= 0xC2) return [b[i+7]<<8 | b[i+8], b[i+5]<<8 | b[i+6]];
  return [ASG_W, ASG_H];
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
    const n = 3 + i*3, img = Uint8Array.from(atob(url.split(',')[1]), c=> c.charCodeAt(0));
    const [w, h] = asgJpegSize(img), ph = Math.round(595*h/w), cmd = `q 595 0 0 ${ph} 0 0 cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 ${ph}]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
    obj(n+1, `<</Length ${cmd.length}>>`, cmd);
    obj(n+2, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>`, img);
  });
  const xref = size;
  put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(o=> String(o).padStart(10,'0') + ' 00000 n \n').join('')}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type:'application/pdf' });
}
const asgBase64 = blob=> new Promise((ok, no)=>{ const f = new FileReader(); f.onload = ()=> ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });
async function asgReportLinks(card, key, a){
  const host = el('<div><div class="asg-files"><div class="spinner"></div></div><div class="asg-actions"></div></div>');
  card.after(host);
  const pages = host.firstChild; // Download sits below the checked copy
  try{
    const data = (await asgCall({ action:'getreport', key })).data;
    if(a.allowPdfDownload){
      const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c=> c.charCodeAt(0))], { type:'application/pdf' }));
      host.lastChild.innerHTML = `<a class="btn btn-primary" download="${esc(a.title)}_evaluated.pdf" href="${url}">Download</a>`;
    }
    pages.textContent = '';
    await asgShowFiles(pages, [{ type:'application/pdf', data }]);
  }catch(e){ console.error(e); pages.textContent = 'Couldn’t load the evaluated PDF. Close and try again.'; }
}
// the teacher's own comment if written; otherwise a plain summary of the marks
function asgObservation(comment, q){
  if(comment && !/^Q\d/.test(comment)) return comment;
  if(!q.length) return 'Marks awarded by the examiner.';
  const full = q.filter(x=> +x.marks >= +x.max).map(x=> 'Q' + x.q), part = q.filter(x=> +x.marks < +x.max).map(x=> 'Q' + x.q);
  return (full.length ? `Full marks in ${full.join(', ')}. ` : '') + (part.length ? `Marks were lost in ${part.join(', ')}; see the last page.` : '');
}
function asgFlags(q, total){
  const out = [], max = q.reduce((n,x)=> n + (+x.max || 0), 0);
  if(q.length && Math.abs(max - total) > .01) out.push(`Question maximums add to ${max}, not ${total}.`);
  q.forEach(x=>{
    if(+x.marks > +x.max || +x.marks < 0) out.push(`Q${x.q}: marks are out of range.`);
    if(x.unclear) out.push(`Q${x.q}: AI was unsure.`);
    if(+x.marks < +x.max && !x.why) out.push(`Q${x.q}: marks cut without a reason.`);
    if(+x.marks >= +x.max && x.why) out.push(`Q${x.q}: full marks, but a deduction reason is written.`);
  });
  return out;
}
/* Start of the assignment to submission (includes upload time). A reopened copy has no meaningful duration. */
function asgTimeTaken(sub){
  if(sub.reopened) return 'Late upload';
  const from = sub.startedAt && sub.startedAt.seconds, to = asgStamp(sub);
  if(!from || !to) return '';
  const m = Math.max(1, Math.round((to - from)/60)), h = Math.floor(m/60), d = Math.floor(h/24);
  return d ? `${d} d ${h%24} h` : h ? `${h} h ${m%60} min` : `${m} min`;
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
  const jpegs = asgReportPages({ title:a.title, subject:a.subject, student, date: sec ? new Date(sec*1000).toLocaleDateString('en-IN') : '', timeTaken: asgTimeTaken(sub), marks:+m, total:a.totalMarks,
    questions:q, observation:box.aiOverall || asgObservation($('.asg-comment', box).value.trim(), q), ink:box.asg.ink, sheets:box.asg.sheets(), vbW:box.asg.vbW, logo: logo.naturalWidth ? logo : null }).map(c=> c.toDataURL('image/jpeg', 0.88));
  const url = URL.createObjectURL(asgPdf(jpegs));
  const view = el(`<div class="overlay open"><div class="sheet asg-sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
    <div class="asg-actions"><a class="btn-sm btn-ghost" download="${esc(a.title + '_' + student)}.pdf" href="${url}">Download</a><button class="btn btn-primary">Approve &amp; publish</button></div>${jpegs.map(j=> `<img src="${j}" style="width:100%;margin-top:8px">`).join('')}</div></div>`);
  document.body.appendChild(view);
  const flags = asgFlags(q, a.totalMarks);
  if(flags.length){
    const warn = el(`<div class="asg-err"><b>Review before approving</b><br>${flags.map(esc).join('<br>')}<br><label><input type="checkbox"> I have checked these</label></div>`);
    $('.asg-actions', view).before(warn); $('.btn-primary', view).disabled = true;
    $('input', warn).addEventListener('change', e=>{ $('.btn-primary', view).disabled = !e.target.checked; });
  }
  $('.btn-primary', view).addEventListener('click', async e=>{
    const b = e.currentTarget; b.disabled = true; b.textContent = 'Publishing…';
    try{ await publish(asgPdf(jpegs)); view.remove(); URL.revokeObjectURL(url); }
    catch(x){ console.error(x); toast('Couldn’t publish'); b.disabled = false; b.textContent = 'Approve & publish'; }
  });
  $('.sheet-close', view).addEventListener('click', ()=>{ view.remove(); URL.revokeObjectURL(url); });
}

const ASG_SAMPLE = String.raw`1. Prove that $C_P - C_V = R$ for an ideal gas. [3M]
2. Balance: $\ce{KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2}$ [2M]
3. For $\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$, write $K_p$. [2M]
4. Name $\ce{[Co(NH3)6]Cl3}$ and give the oxidation state of S in $\ce{SO4^2-}$. [2M]
5. Evaluate $\int_0^1 x^{2}\,dx$ and $\lim_{x \to 0} \frac{\sin x}{x}$. [3M]
6. a) Find $E = mc^{2}$ for $m = 2 \times 10^{-3}\,\text{kg}$. [1.5M]
b) Solve $\sqrt{x^{2}+9} = 5$. [1.5M]
7. Show that: $$\Delta G^{\circ} = -nFE^{\circ}_{cell}$$ [2M]`;
function asgFormatHelp(){
  const box = el(`<div class="overlay open"><div class="sheet asg-sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
    <div class="asg-title">Question format</div><p class="asg-note">Start each question with a number, each part with a) b). Marks as [2M]. Maths goes in $…$, chemistry in $\\ce{…}$.</p><pre class="asg-sample">${esc(ASG_SAMPLE)}</pre><div class="asg-actions"><button class="btn btn-primary">Copy sample</button></div></div></div>`);
  document.body.appendChild(box);
  $('.sheet-close', box).addEventListener('click', ()=> box.remove());
  $('.btn-primary', box).addEventListener('click', ()=> navigator.clipboard.writeText(ASG_SAMPLE).then(()=> toast('Copied'), ()=> toast('Select and copy the text')));
}

// ---------- Student Academic Performance Dashboard (admin: openProgress(student); student: openProgress()) ----------
const pgMs = t=> !t ? 0 : t.toMillis ? t.toMillis() : +new Date(t) || 0;
const pgDay = t=> t ? new Date(t).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'2-digit' }) : '';
const pgPct = (m, of)=> Math.round(m / of * 100);
const pgAvg = list=> list.length ? Math.round(list.reduce((n,x)=> n + x.pct, 0) / list.length) : null;
// One row per test or assignment. A test counts by its FIRST completed attempt; reattempts are shown, never averaged in.
function pgBuild(attempts, legacy, subs, tests, asg){
  const by = {}, rows = [];
  legacy.forEach(r=>{ (by[r.testId] = by[r.testId] || []).push({ m:r.score, of:r.total, at:pgMs(r.submittedAt), n:0, title:r.testTitle }); });
  attempts.filter(a=> a.status === 'completed').forEach(a=>{ (by[a.testId] = by[a.testId] || []).push({ m:a.score, of:a.total, at:pgMs(a.submittedAt || a.startedAt), n:a.attemptNumber || 1, c:a.correct, w:a.wrong }); });
  Object.keys(by).forEach(id=>{
    const l = by[id].filter(x=> x.m != null && +x.of > 0).sort((a,b)=> a.at - b.at || a.n - b.n);
    if(!l.length) return;
    const f = l[0], t = tests[id] || {};
    rows.push({ id, kind:'Test', title:t.title || f.title || 'Test', subject:t.subject || '', m:+f.m, of:+f.of, pct:pgPct(f.m, f.of), at:f.at, batch:t.batchId, correct:f.c, wrong:f.w, practice:typeof testKind === 'function' && testKind(t) === 'practice', tries:l.length, best:Math.max(...l.map(x=> pgPct(x.m, x.of))) });
  });
  subs.filter(x=> x.status === 'published' && asg[x.assignmentId] && +asg[x.assignmentId].totalMarks > 0 && x.marks != null).forEach(x=>{
    const a = asg[x.assignmentId];
    rows.push({ id:x.assignmentId, kind:'Assignment', title:a.title, subject:a.subject || '', m:+x.marks, of:+a.totalMarks, pct:pgPct(x.marks, a.totalMarks), at:pgMs(x.submittedAt), batch:a.batchId, practice:a.mode === 'practice', tries:1 });
  });
  return rows.filter(r=> !r.practice).sort((a,b)=> a.at - b.at); // Practice never counts
}
// Average, highest and completion cover MCQ tests and test assignments together.
function pgStats(rows, available, submitted){
  const subj = {}, done = new Set(rows.map(r=> r.id)).size ? new Set(rows.map(r=> r.id).concat(submitted)) : new Set(submitted);
  rows.forEach(r=>{ if(r.subject) (subj[r.subject] = subj[r.subject] || []).push(r); });
  const got = available.filter(id=> done.has(id)).length, marked = rows.filter(r=> r.correct != null && r.wrong != null);
  const right = marked.reduce((n,r)=> n + r.correct, 0), tried = marked.reduce((n,r)=> n + r.correct + r.wrong, 0);
  return { list:rows, average:pgAvg(rows), highest:rows.length ? Math.max(...rows.map(r=> r.pct)) : null,
    attempted:rows.filter(r=> r.kind === 'Test').length, submitted:submitted.length, accuracy:tried ? pgPct(right, tried) : null,
    completion:available.length ? Math.round(got / available.length * 100) : null, got, available:available.length,
    subjects:Object.keys(subj).map(k=> ({ name:k, pct:pgAvg(subj[k]) })).sort((a,b)=> b.pct - a.pct) };
}
// Rank within one batch (admin only: students may not read each other's marks).
async function pgPercentile(batch, me, mine){
  const docs = q=> q.get().then(x=> x.docs.map(d=> Object.assign({ id:d.id }, d.data())));
  const [t, a] = await Promise.all([docs(db.collection(COL.tests).where('batchId','==',batch)), docs(db.collection('assignments').where('batchId','==',batch))]);
  const tests = Object.fromEntries(t.map(x=> [x.id, x])), asg = Object.fromEntries(a.map(x=> [x.id, x])), people = {};
  const pull = async (col, field, ids, key)=>{
    for(let i = 0; i < ids.length; i += 10)
      (await docs(db.collection(col).where(field,'in',ids.slice(i, i+10)))).forEach(x=>{ const p = people[x.studentId] = people[x.studentId] || { a:[], r:[], s:[] }; p[key].push(x); });
  };
  await Promise.all([pull(COL.testAttempts,'testId',Object.keys(tests),'a'), pull(COL.testResults,'testId',Object.keys(tests),'r'), pull('submissions','assignmentId',Object.keys(asg),'s')]);
  const others = Object.keys(people).filter(id=> id !== me).map(id=> pgAvg(pgBuild(people[id].a, people[id].r, people[id].s, tests, asg))).filter(v=> v != null);
  return others.length && mine != null ? Math.round(others.filter(v=> v < mine).length / others.length * 100) : null;
}
async function pgLoad(s){
  const mine = c=> db.collection(c).where('studentId','==',s.id).get().then(q=> q.docs.map(d=> d.data()));
  const [attempts, legacy, subs, enrolled] = await Promise.all([mine(COL.testAttempts), mine(COL.testResults), mine('submissions'), mine(COL.enrollments)]);
  const tests = {}, asg = {}, available = [];
  for(const e of enrolled.filter(e=> e.status === 'active')){
    try{
      (await db.collection(COL.tests).where('batchId','==',e.batchId).where('active','==',true).get()).forEach(d=>{
        tests[d.id] = d.data();
        if(!(typeof testKind === 'function' && testKind(d.data()) === 'practice')) available.push({ id:d.id, batch:e.batchId });
      });
      (await db.collection('assignments').where('batchId','==',e.batchId).where('active','==',true).get()).forEach(d=>{
        asg[d.id] = d.data();
        if(d.data().mode !== 'practice') available.push({ id:d.id, batch:e.batchId });
      });
    }catch(x){ console.error(x); }
  }
  // names for older work that is no longer in the active lists; one a student may not read stays unnamed
  const fill = (ids, col, into)=> Promise.all([...new Set(ids)].filter(id=> id && !into[id]).map(id=> db.collection(col).doc(id).get().then(d=>{ if(d.exists) into[id] = d.data(); }).catch(()=>{})));
  await Promise.all([fill(attempts.concat(legacy).map(x=> x.testId), COL.tests, tests), fill(subs.map(x=> x.assignmentId), 'assignments', asg)]);
  const rows = pgBuild(attempts, legacy, subs, tests, asg);
  const sent = subs.filter(x=> x.status !== 'writing' && asg[x.assignmentId] && asg[x.assignmentId].mode !== 'practice').map(x=> x.assignmentId);
  const names = {};
  await fill(enrolled.map(e=> e.batchId).concat(rows.map(r=> r.batch)), COL.batches || 'batches', names);
  const batches = Object.keys(names).map(id=> ({ id, name:names[id].name || 'Batch', active:enrolled.some(e=> e.batchId === id && e.status === 'active') }));
  // one class/batch, or '' for everything
  const view = b=> { const list = rows.filter(r=> !b || r.batch === b);
    return { rows:list, batch:(batches.find(x=> x.id === b) || {}).name || 'All classes',
      stats:pgStats(list, available.filter(x=> !b || x.batch === b).map(x=> x.id), sent.filter(id=> !b || asg[id].batchId === b)) }; };
  return { batches, view };
}
function pgDates(l){ return l.length > 2 ? [0, Math.floor((l.length-1)/2), l.length-1] : l.map((_,i)=> i); }
function pgChart(list){
  if(!list.length) return '<p class="pg-note">No marks yet.</p>';
  const l = list.slice(-20), x = i=> l.length === 1 ? 190 : 48 + i * 280 / (l.length-1), y = v=> 130 - Math.max(0, Math.min(100, v)) * 1.15;
  return `<svg viewBox="0 0 340 168" class="pg-chart"><text transform="translate(9 112) rotate(-90)">Marks (%)</text>${[0,25,50,75,100].map(v=> `<path d="M42 ${y(v)}H334" class="g"/><text x="38" y="${y(v)+3}" text-anchor="end">${v}</text>`).join('')}<polyline points="${l.map((r,i)=> x(i)+','+y(r.pct)).join(' ')}"/>${l.map((r,i)=> `<circle cx="${x(i)}" cy="${y(r.pct)}" r="4.5" data-i="${i}"/>`).join('')}${pgDates(l).map((i,n,a)=> `<text x="${x(i)}" y="145" text-anchor="${a.length === 1 ? 'middle' : n === 0 ? 'start' : n === a.length-1 ? 'end' : 'middle'}">${pgDay(l[i].at)}</text>`).join('')}<text x="188" y="162" text-anchor="middle">Date (${pgDay(l[0].at)} to ${pgDay(l[l.length-1].at)})</text></svg><p class="pg-note pg-tip">Tap a point to see the test.${list.length > 20 ? ' Last 20 shown.' : ''}</p>`;
}
const PG_NOTE = 'Practice work is not counted. MCQ tests count their first attempt. Accuracy is for MCQ answers.';
function pgCards(d){
  const st = d.stats, v = x=> x == null ? '—' : x + '%';
  return [['Average marks', v(st.average)], ['Highest marks', v(st.highest)], ['Completion', v(st.completion)], ['Accuracy', v(st.accuracy)],
    ['MCQ tests attempted', st.attempted], ['Assignments submitted (Tests)', st.submitted]].concat(d.percentile != null ? [['Percentile in batch', String(d.percentile)]] : []);
}
// The PDF is drawn on A4 canvases and wrapped with the app's own image-to-PDF writer.
function pgPdf(s, d){
  const pages = [], W = 1240, H = 1754, P = '#3b1578';
  let c, g, y;
  const add = ()=>{ c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0,0,W,H); pages.push(c); y = 100; };
  const text = (t, x, size, color, bold, max)=>{ g.font = `${bold ? 700 : 400} ${size}px system-ui,sans-serif`; g.fillStyle = color || '#222'; let v = String(t); if(max){ while(v.length > 4 && g.measureText(v).width > max) v = v.slice(0,-2) + '…'; } g.fillText(v, x, y); };
  const room = h=>{ if(y + h > H - 80) add(); };
  const head = t=>{ room(150); y += 40; text(t, 80, 34, P, true); y += 50; };
  const st = d.stats, val = v=> v == null ? '—' : v + '%';
  add(); text('Atomic Minds', 80, 52, P, true); y += 50; text('Academic Performance Report', 80, 32, '#6b5ca5');
  y += 70; text(s.fullName || s.name || 'Student', 80, 40, '#111', true); y += 44;
  text([d.batch, s.class && 'Class ' + s.class, s.school, 'Generated ' + pgDay(Date.now())].filter(Boolean).join('  ·  '), 80, 26, '#555', false, 1080);
  y += 100;
  pgCards(d).forEach(([k,v],i)=>{
    if(i === 4) y += 160;
    const x = 80 + (i%4)*275; g.fillStyle = '#f1edfd'; g.fillRect(x, y-60, 255, 140); text(v, x+16, 48, P, true); y += 50; text(k, x+10, 16.5, '#555', false, 244); y -= 50;
  });
  y += 140;
  if(st.list.length){
    head('Marks over time'); const l = st.list.slice(-20), top = y, X = i=> l.length === 1 ? 660 : 200 + i*960/(l.length-1);
    [0,25,50,75,100].forEach(v=>{ y = top + 300 - v*3 + 8; text(v, 130, 22, '#555'); g.fillStyle = '#ddd'; g.fillRect(180, y-8, 1000, 2); });
    g.save(); g.translate(105, top + 220); g.rotate(-Math.PI/2); y = 0; text('Marks (%)', 0, 24, '#222', true); g.restore();
    g.strokeStyle = P; g.lineWidth = 5; g.beginPath(); l.forEach((r,i)=> g[i ? 'lineTo' : 'moveTo'](X(i), top + 300 - Math.min(100, r.pct)*3)); g.stroke();
    l.forEach((r,i)=>{ g.fillStyle = P; g.beginPath(); g.arc(X(i), top + 300 - Math.min(100, r.pct)*3, 8, 0, 7); g.fill(); });
    y = top + 340; pgDates(l).forEach(i=> text(pgDay(l[i].at), Math.min(1060, X(i)-60), 22, '#555'));
    y += 44; text(`Date (${pgDay(l[0].at)} to ${pgDay(l[l.length-1].at)})`, 480, 24, '#222', true); y += 20;
  }
  if(st.subjects.length){
    head('Subject wise Average Marks %');
    st.subjects.forEach(u=>{ room(50); text(u.name, 80, 26, '#222', false, 300); g.fillStyle = '#eee'; g.fillRect(400, y-22, 640, 24); g.fillStyle = P; g.fillRect(400, y-22, 6.4*Math.min(100, u.pct), 24); text(u.pct + '%', 1065, 26, '#222', true); y += 50; });
  }
  head(`Watch time: ${Math.round(s.watchMinutes || 0)} minutes`);
  head('Complete result history');
  d.rows.slice().reverse().forEach(r=>{ room(50); text(pgDay(r.at), 80, 23, '#555'); text(r.title + (r.kind === 'Assignment' ? ' (assignment)' : ''), 240, 25, '#222', false, 550); text(r.subject, 810, 23, '#555', false, 160); text(`${r.m}/${r.of}`, 985, 25, '#222', true); text(r.pct + '%', 1090, 25, P, true); y += 46; });
  room(60); y += 30; text(PG_NOTE, 80, 20, '#777', false, 1080);
  return asgPdf(pages.map(p=> p.toDataURL('image/jpeg', 0.9)));
}
async function openProgress(student){
  if(document.querySelector('.pg-screen')) return;
  const admin = !!student;
  const screen = el(`<div class="overlay open rs-screen pg-screen"><div class="rs-page"><header class="rs-head"><button class="btn-sm btn-ghost" type="button" data-close>← Back</button><div class="rs-title">Academic Performance</div></header><div class="pg-body"><div class="spinner"></div></div></div></div>`);
  $('[data-close]', screen).addEventListener('click', ()=> screen.remove());
  document.body.appendChild(screen);
  const body = $('.pg-body', screen);
  try{
    // a student can only ever load the signed-in account; the Firestore rules enforce the same
    let s = student;
    if(!admin){ const uid = firebase.auth().currentUser.uid; s = Object.assign({}, (await db.collection('students').doc(uid).get()).data(), { id:uid }); }
    const data = await pgLoad(s), val = v=> v == null ? '—' : v + '%', name = s.fullName || s.name || 'Student';
    let scope = (data.batches.find(b=> b.active) || {}).id || '', d, st, newest, turn = 0;
    const card = r=> `<div class="pg-card"><div><b>${esc(r.title)}</b><small>${[r.subject, r.kind === 'Assignment' ? 'Assignment' : '', pgDay(r.at)].filter(Boolean).map(esc).join(' · ')}${r.tries > 1 ? ` · ${r.tries} attempts, best ${r.best}%` : ''}</small></div><div class="pg-mark"><b>${r.pct}%</b><small>${r.m}/${r.of}</small></div></div>`;
    const draw = async ()=>{
    const mine = ++turn;
    d = data.view(scope); st = d.stats; newest = d.rows.slice().reverse();
    if(admin && scope){ body.innerHTML = '<div class="spinner"></div>'; try{ d.percentile = await pgPercentile(scope, s.id, st.average); }catch(x){ console.error(x); } if(mine !== turn) return; }
    body.innerHTML = `<select class="pg-scope" aria-label="Class or batch">${data.batches.map(b=> `<option value="${esc(b.id)}"${b.id === scope ? ' selected' : ''}>${esc(b.name)}${b.active ? '' : ' (past)'}</option>`).join('')}<option value=""${scope ? '' : ' selected'}>All classes</option></select><div class="pg-name">${esc(name)}<small>${[s.class && 'Class ' + s.class, s.school].filter(Boolean).map(esc).join(' · ')}</small></div>
      <div class="pg-stats">${pgCards(d).map(([k,v])=> `<div><b>${v}</b><span>${k}</span>${k === 'Completion' && st.available ? `<small>${st.got} of ${st.available} active tests and assignments</small>` : ''}</div>`).join('')}</div>
      <h3>Marks over time</h3>${pgChart(st.list)}
      ${st.subjects.length ? '<h3>Subject wise Average Marks %</h3>' + st.subjects.map(u=> `<div class="pg-sub"><span>${esc(u.name)}</span><i><s style="width:${Math.min(100,u.pct)}%"></s></i><b>${u.pct}%</b></div>`).join('') : ''}
      <h3>Learning activity</h3><div class="pg-card"><div><b>Watch time</b></div><b>${Math.round(s.watchMinutes || 0)} min</b></div>
      <h3>Results</h3><div class="pg-list">${newest.slice(0,5).map(card).join('') || '<p class="pg-note">No results yet.</p>'}</div>
      ${newest.length > 5 ? `<button class="btn btn-ghost pg-all">Show all ${newest.length}</button>` : ''}
      <p class="pg-note">${PG_NOTE}</p>
      <div class="pg-actions"><button class="btn btn-primary" data-p="down">Download PDF</button></div>`;
    const phone = String(s.guardianPhone || s.phone || '').replace(/\D/g,'').slice(-10);
    if(admin && phone.length === 10) $('.pg-actions', body).insertAdjacentHTML('beforeend', `<a class="btn btn-ghost" aria-label="Open ${s.guardianPhone ? 'guardian’s' : 'student’s'} WhatsApp chat" target="_blank" rel="noopener" href="https://wa.me/91${phone}?text=${encodeURIComponent(`Atomic Minds: progress of ${name}. ${d.batch}: average ${val(st.average)}, ${st.attempted} MCQ tests, highest ${val(st.highest)}.`)}">WhatsApp</a>`);
    };
    body.addEventListener('change', e=>{ if(e.target.matches('.pg-scope')){ scope = e.target.value; draw(); } });
    await draw();
    body.addEventListener('click', async e=>{
      const pt = e.target.closest('circle');
      if(pt){ const r = st.list.slice(-20)[+pt.dataset.i]; return void ($('.pg-tip', body).textContent = `${r.title}: ${r.m}/${r.of} (${r.pct}%), ${pgDay(r.at)}`); }
      if(e.target.closest('.pg-all')){ $('.pg-list', body).innerHTML = newest.map(card).join(''); return e.target.remove(); }
      const b = e.target.closest('[data-p]'); if(!b) return;
      try{
        const file = new File([pgPdf(s, d)], name.replace(/[^\p{L}\p{N}]+/gu, '_') + '_' + d.batch.replace(/[^\p{L}\p{N}]+/gu, '_') + '_report.pdf', { type:'application/pdf' });
        const a = el('<a></a>'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
      }catch(x){ console.error(x); toast('Couldn’t make or share the PDF'); }
    });
  }catch(e){ console.error(e); body.innerHTML = '<div class="empty-state">Couldn’t load the report. Go back and try again.</div>'; }
}
document.addEventListener('click', e=>{ if(e.target.closest('[data-progress]')) openProgress(); });
