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
  const root = el(`<div><div class="tab-filter"><button data-m="timed" class="active">Timed</button><button data-m="practice">Practice</button></div><div class="asg-list"><div class="spinner"></div></div></div>`);
  container.appendChild(root);
  const list = $('.asg-list', root), uid = firebase.auth().currentUser.uid;
  let mode = 'timed', items = null, subs = null;
  function paint(){
    if(!items || !subs) return;
    const rows = items.filter(a=> a.active !== false && a.mode === mode)
      .sort((a,b)=> (b.createdAt?b.createdAt.seconds:0) - (a.createdAt?a.createdAt.seconds:0));
    list.innerHTML = rows.length ? '' : '<div class="card">No assignments yet.</div>';
    rows.forEach(a=>{
      const s = subs[a.id], done = s && s.status === 'submitted';
      const ends = asgEnds(a, s), over = !done && ends && Date.now() > ends.upload;
      const card = el(`<div class="card asg-card"><div class="asg-title">${esc(a.title)}</div>
        <div class="asg-meta"><span>${esc(a.subject)}</span><span>${a.totalMarks} marks</span>${a.mode==='timed' ? `<span>${a.writeMinutes} + ${a.uploadMinutes} min</span>` : ''}</div>
        ${done ? '<span class="badge badge-free">Submitted</span>' : over ? '<span class="badge badge-live">Time over</span>' : `<button class="btn btn-primary">${s?'Continue':'Start'}</button>`}</div>`);
      const b = $('button', card);
      if(b) b.addEventListener('click', ()=> openAssignment(a, s, uid));
      list.appendChild(card);
    });
  }
  $('.tab-filter', root).addEventListener('click', e=>{
    const b = e.target.closest('button'); if(!b) return;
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
      bar.classList.toggle('late', !writing);
      if(now >= ends.upload){ clearInterval(timer); if(!busy) $('.asg-body', box).innerHTML = '<div class="card">Time is over. Answers can’t be submitted now.</div>'; }
    }
    if(ends){ timer = setInterval(tick, 1000); tick(); }
    $('.sheet-close', box).addEventListener('click', ()=>{ clearInterval(timer); box.remove(); });
    pick.addEventListener('change', ()=>{ $('.asg-pick span', box).textContent = Array.from(pick.files).map(f=>f.name).join(', '); });
    send.addEventListener('click', async ()=>{
      if(!pick.files.length) return toast('Choose your answers');
      busy = true; send.disabled = true; send.textContent = 'Uploading…';
      try{
        const out = await asgCall({ action:'upload', assignmentId:a.id, files: await asgEncode(pick) });
        await ref.update({ status:'submitted', fileIds:out.fileIds, submittedAt: firebase.firestore.FieldValue.serverTimestamp() });
        clearInterval(timer); box.remove(); toast('Answers submitted');
      }catch(e){
        console.error(e); busy = false; send.disabled = false; send.textContent = 'Submit answers';
        let msg = $('.asg-err', box); if(!msg){ msg = el('<div class="asg-err"></div>'); send.after(msg); }
        msg.textContent = 'Upload failed: ' + e.message;
      }
    });
  }catch(e){ console.error(e); toast('Couldn’t open it'); }
}
