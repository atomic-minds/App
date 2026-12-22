/* Assignments: student side. Answer files go to Drive through Apps Script; records stay in Firestore. */
const ASG_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwu0xpUlbo6CwUvc_NIvXUP_5FH9E40OsFVrgEINt6p5zjWqvNzUc6uuQwARwIEk0jDTQ/exec';
const ASG_MAX_BYTES = 10 * 1024 * 1024;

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
      const card = el(`<div class="card"><b>${esc(a.title)}</b>
        <div>${esc(a.subject)}, ${a.totalMarks} marks${a.mode==='timed' ? `, ${a.writeMinutes} min + ${a.uploadMinutes} min upload` : ''}</div>
        ${done ? '<span class="badge badge-paid">Submitted</span>' : `<button class="btn btn-primary">${s?'Continue':'Start'}</button>`}</div>`);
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
    const start = s.data().startedAt.toDate().getTime();
    const at = min=> new Date(start + min*60000).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
    const box = el(`<div class="overlay open"><div class="sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
      <div class="card-title">${esc(a.title)}</div>
      ${a.mode==='timed' ? `<p>Write until <b>${at(a.writeMinutes)}</b>. Upload by <b>${at(a.writeMinutes + a.uploadMinutes)}</b>.</p>` : ''}
      <div style="white-space:pre-wrap;margin:12px 0">${esc(paper.data().text)}</div>
      <div class="field"><label>Your answers (one PDF, or photos)</label><input type="file" accept="application/pdf,image/*" multiple></div>
      <button class="btn btn-primary">Submit answers</button></div></div>`);
    document.body.appendChild(box);
    $('.sheet-close', box).addEventListener('click', ()=> box.remove());
    const send = $('.btn-primary', box);
    send.addEventListener('click', async ()=>{
      const files = Array.from($('input', box).files);
      if(!files.length) return toast('Choose your answers');
      if(files.reduce((n,f)=> n+f.size, 0) > ASG_MAX_BYTES) return toast('Files are over 10 MB');
      send.disabled = true; send.textContent = 'Uploading…';
      try{
        const payload = await Promise.all(files.map(f=> new Promise((ok,no)=>{
          const r = new FileReader(); r.onload = ()=> ok({ type:f.type, data:r.result.split(',')[1] }); r.onerror = no; r.readAsDataURL(f);
        })));
        const res = await fetch(ASG_SCRIPT_URL, { method:'POST', headers:{'Content-Type':'text/plain'},
          body: JSON.stringify({ token: await firebase.auth().currentUser.getIdToken(), assignmentId:a.id, files:payload }) });
        const out = await res.json();
        if(!out.ok) throw new Error(out.error);
        await ref.update({ status:'submitted', fileIds:out.fileIds, submittedAt: firebase.firestore.FieldValue.serverTimestamp() });
        box.remove(); toast('Answers submitted');
      }catch(e){ console.error(e); send.disabled = false; send.textContent = 'Submit answers'; toast('Upload failed. Try again'); }
    });
  }catch(e){ console.error(e); toast('Couldn’t open it'); }
}
