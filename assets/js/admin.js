/* Atomic Minds — ADMIN APP code (Students / Batches / Classes / Notes / Tests / Announcements / Banners / Calendar).
   Moved verbatim out of index.html. It is loaded ON DEMAND by loadAdminCode() the first time an admin screen is
   rendered, so students never download or parse it.
   RULES for this file:
   - Plain classic script (same as tms-player.js): top-level function/let/const share the page's global scope with the
     main script in index.html, so it can use el(), $(), db, STATE, toast(), trackUnsub()... exactly as before.
   - index.html must NEVER reference anything from this file except renderAdminShell() (guarded in renderScreen()).
     If student-side code ever needs a helper that lives here, move that helper into index.html (like contentActive).
   - Top-level declarations only; no code that runs at load time and touches the DOM or Firestore. */
/* ================================================================
   11) ADMIN APP — Students / Classes / Tests / Notes
   ================================================================ */
function renderAdminShell(){
  const shell = el(`<div class="admin-shell">
    <div class="admin-header">
      <div class="admin-header-row">
        <button class="hamburger-btn" id="adminHamburger" aria-label="Menu">${icon('menu',22)}</button>
        ${buildLogo(26)}
        <div style="font-size:14px;font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${BRAND.name} · Admin</div>
        <button class="btn-sm btn-ghost" id="adminLogout" style="flex-shrink:0">${icon('logout',15)}<span>Log out</span></button>
      </div>
    </div>
    <div class="admin-content" id="adminContent"></div>
  </div>`);
  $('#adminHamburger', shell).addEventListener('click', ()=> openAdminDrawer());
  $('#adminLogout', shell).addEventListener('click', doLogout);
  const content = $('#adminContent', shell);
  if(STATE.adminTab === 'home'){
    renderAdminHome(content);
  } else {
    const back = el(`<button class="back-btn">${icon('arrow-left',16)}<span>Dashboard</span></button>`);
    back.addEventListener('click', ()=>{ STATE.adminTab='home'; renderScreen(); });
    content.appendChild(back);
    if(STATE.adminTab==='students') renderAdminStudents(content);
    else if(STATE.adminTab==='batches') renderAdminBatches(content);
    else if(STATE.adminTab==='classes') renderAdminClasses(content);
    else if(STATE.adminTab==='tests') renderAdminTests(content);
    else if(STATE.adminTab==='notes') renderAdminNotes(content);
    else if(STATE.adminTab==='assignments') renderAdminAssignments(content);
    else if(STATE.adminTab==='announcements') renderAdminAnnouncements(content);
    else if(STATE.adminTab==='calendar') renderAdminCalendar(content);
    else if(STATE.adminTab==='banners') renderAdminBanners(content);
    else if(STATE.adminTab==='requests') renderAdminUpgradeRequests(content);
  }
  return shell;
}

function openAdminDrawer(){
  openDrawer(BRAND.name + ' · Admin', [
    { key:'home', icon:icon('home'), label:'Dashboard', onSelect:()=>{ STATE.adminTab='home'; renderScreen(); } },
    { key:'students', icon:icon('users'), label:'Students', onSelect:()=>{ STATE.adminTab='students'; renderScreen(); } },
    { key:'batches', icon:icon('layers'), label:'Batches', onSelect:()=>{ STATE.adminTab='batches'; renderScreen(); } },
    { key:'classes', icon:icon('video'), label:'Classes', onSelect:()=>{ STATE.adminTab='classes'; renderScreen(); } },
    { key:'tests', icon:icon('clipboard'), label:'Tests', onSelect:()=>{ STATE.adminTab='tests'; renderScreen(); } },
    { key:'notes', icon:icon('file'), label:'Notes', onSelect:()=>{ STATE.adminTab='notes'; renderScreen(); } },
    { key:'assignments', icon:icon('pen'), label:'Assignments', onSelect:()=>{ STATE.adminTab='assignments'; renderScreen(); } },
    { key:'announcements', icon:icon('megaphone'), label:'Announcements', onSelect:()=>{ STATE.adminTab='announcements'; renderScreen(); } },
    { key:'calendar', icon:icon('calendar'), label:'Calendar', onSelect:()=>{ STATE.adminTab='calendar'; renderScreen(); } },
    { key:'banners', icon:icon('image'), label:'Dashboard Banners', onSelect:()=>{ STATE.adminTab='banners'; renderScreen(); } },
    { key:'requests', icon:icon('inbox'), label:'Requests', onSelect:()=>{ STATE.adminTab='requests'; renderScreen(); } },
    { divider:true },
    { key:'logout', icon:icon('logout'), label:'Log out', onSelect: doLogout }
  ], STATE.adminTab);
}

function renderAdminHome(container){
  container.appendChild(el(`
    <div class="home-welcome">
      <div class="hw-title">Welcome, Admin </div>
      <div class="hw-sub">${BRAND.name} control panel</div>
    </div>
  `));
  db.collection('submissions').where('status','==','submitted').get().then(q=>{
    const tile = $('[data-t="assignments"]', container);
    if(tile && q.size) tile.appendChild(el(`<span class="badge badge-paid">${q.size} to check</span>`));
  }).catch(e=> console.error(e));
  const grid = el(`
    <div class="home-grid">
      <button class="home-tile" data-t="students"><span class="ht-icon">${icon('users',22)}</span><span class="ht-label">Students</span></button>
      <button class="home-tile" data-t="batches"><span class="ht-icon">${icon('layers',22)}</span><span class="ht-label">Batches</span></button>
      <button class="home-tile" data-t="classes"><span class="ht-icon">${icon('video',22)}</span><span class="ht-label">Classes</span></button>
      <button class="home-tile" data-t="tests"><span class="ht-icon">${icon('clipboard',22)}</span><span class="ht-label">Tests</span></button>
      <button class="home-tile" data-t="assignments"><span class="ht-icon">${icon('pen',22)}</span><span class="ht-label">Assignments</span></button>
      <button class="home-tile" data-t="notes"><span class="ht-icon">${icon('file',22)}</span><span class="ht-label">Notes</span></button>
      <button class="home-tile" data-t="announcements"><span class="ht-icon">${icon('megaphone',22)}</span><span class="ht-label">Announcements</span></button>
      <button class="home-tile" data-t="calendar"><span class="ht-icon">${icon('calendar',22)}</span><span class="ht-label">Calendar</span></button>
      <button class="home-tile" data-t="banners"><span class="ht-icon">${icon('image',22)}</span><span class="ht-label">Dashboard Banners</span></button>
      <button class="home-tile" data-t="requests" style="position:relative">
        <span class="ht-icon">${icon('inbox',22)}</span><span class="ht-label">Requests</span>
        <span class="ht-badge" id="reqBadge" style="display:none">0</span>
      </button>
    </div>
  `);
  grid.addEventListener('click', e=>{
    const b = e.target.closest('.home-tile'); if(!b) return;
    STATE.adminTab = b.dataset.t;
    renderScreen();
  });
  container.appendChild(grid);
  let batchPending = 0;
  const badge = $('#reqBadge', grid);
  function refreshBadge(){
    if(badge){ badge.style.display = batchPending>0 ? 'block' : 'none'; badge.textContent = batchPending; }
  }
  const unsub2 = db.collection(COL.batchJoinRequests).where('status','==','pending').onSnapshot(snap=>{
    batchPending = 0; snap.forEach(()=>batchPending++); refreshBadge();
  });
  trackUnsub(unsub2);
}

/* Batch-join requests only now — paid-upgrade requests were removed:
   approved batch enrollment already means the student paid the teacher
   directly and was let in, so there was never a separate "paid" state
   left to track once membership stopped gating content (Phase F.5). */
function renderAdminUpgradeRequests(container){
  drawBatchJoinRequests(container);
}


function drawBatchJoinRequests(container){
  const listBox = el(`<div><div class="spinner"></div></div>`);
  container.appendChild(listBox);
  const real = {};
  const ready = db.collection(COL.batches).get().then(s=> s.forEach(d=>{ real[d.id] = d.data().name; })).catch(e=> console.error(e));
  const unsub = db.collection(COL.batchJoinRequests).onSnapshot(async snap=>{
    await ready;
    const items = []; snap.forEach(d=> items.push({id:d.id, ...d.data()}));
    items.sort((a,b)=> (a.status==='pending'?0:1) - (b.status==='pending'?0:1));
    listBox.innerHTML = '';
    if(!items.length){ listBox.appendChild(el(`<div class="empty-state"><div class="icon">${icon('layers',15,'ic-k')}</div>No batch join requests yet.</div>`)); return; }
    items.forEach(r=>{
      const badge = r.status==='pending' ? "<span class=\"badge badge-accent\">"+icon('clock',15,'ic-k')+"Pending</span>"
        : r.status==='approved' ? "<span class=\"badge badge-free\">"+icon('check',15,'ic-k')+"Approved</span>"
        : '<span class="badge badge-muted">✕ Rejected</span>';
      const card = el(`<div class="item-card">
        <div class="item-top">
          <div class="item-icon">${r.status==='pending'?icon('clock',22):r.status==='approved'?icon('check',22):'✕'}</div>
          <div class="item-info">
            <div class="item-title">${esc(r.studentName||'Student')}</div>
            <div class="item-meta">Wants to join: ${esc(real[r.batchId]||'Unknown batch')} · ${fmtDate(r.requestedAt)}</div>
            <div class="item-badges">${badge}</div>
          </div>
        </div>
        ${r.status==='pending' ? `<div class="item-actions">
          <button class="btn-sm btn-success" data-act="approve">${icon('check',15)}<span>Approve</span></button>
          <button class="btn-sm btn-danger" data-act="reject">${icon('close',15)}<span>Reject</span></button>
        </div>` : ''}
      </div>`);
      $all('button', card).forEach(b=> b.addEventListener('click', async ()=>{
        try{
          if(b.dataset.act === 'approve'){
            const batchDoc = await db.collection(COL.batches).doc(r.batchId).get();
            if(!batchDoc.exists) return toast('That batch no longer exists');
            const batchData = batchDoc.data();
            const existing = await db.collection(COL.enrollments).where('studentId','==',r.studentId).get();
            let already = false;
            existing.forEach(d=>{ if(d.data().batchId===r.batchId) already = true; });
            if(!already){
              await db.collection(COL.enrollments).add({
                studentId: r.studentId, batchId: r.batchId, batchName: batchData.name || '',
                status:'active', expiryType: batchData.defaultExpiryType||'lifetime', expiresAt: batchData.defaultExpiresAt||null,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              });
              await syncStudentActiveBatchIds(r.studentId);
            }
            await db.collection(COL.batchJoinRequests).doc(r.id).update({ status:'approved' });
            toast(already ? 'Already enrolled — request marked approved' : 'Approved — student enrolled');
          } else if(b.dataset.act === 'reject'){
            await db.collection(COL.batchJoinRequests).doc(r.id).update({ status:'rejected' });
            toast('Request rejected');
          }
        }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
      }));
      listBox.appendChild(card);
    });
  });
  trackUnsub(unsub);
}


let ADMIN_BATCHES = []; // latest Admin → Batches snapshot (read-only cache; no extra Firestore read)
function renderAdminBatches(container){
  container.appendChild(el(`<div>
    <div class="card">
      <div class="card-title">${icon('plus',15,'ic-k')}Create batch</div>
      <div class="field"><label>Batch name</label><input id="bName" placeholder="e.g. Class 12 Physics 2026"></div>
      <div class="field"><label>Class (optional — lets students find this batch for their class)</label><input id="bClass" placeholder="e.g. 12"></div>
      <div class="field"><label>Description (optional)</label><textarea id="bDesc" placeholder="What this batch covers..."></textarea></div>
      <div class="field"><label>Default expiry for new enrollments</label></div>
      <div class="expiry-toggle" id="bExpiryToggle">
        <button type="button" class="active" data-v="lifetime">${icon('refresh',15,'ic-k')}Lifetime</button>
        <button type="button" data-v="fixed">${icon('calendar',15,'ic-k')}Fixed date</button>
      </div>
      <div class="field" id="bExpiryDateField" style="display:none"><label>Default expiry date</label><input type="date" id="bExpiryDate"></div>
      <button class="btn btn-primary" id="createBatchBtn">${icon('check',15,'ic-k')}Create batch</button>
    </div>
    <div class="card-title" style="margin:14px 0 8px">All batches</div>
    <div id="batchList"><div class="spinner"></div></div>
  </div>`));

  let expiryMode = 'lifetime';
  const toggle = $('#bExpiryToggle', container);
  toggle.addEventListener('click', e=>{
    const b = e.target.closest('button'); if(!b) return;
    expiryMode = b.dataset.v;
    $all('button', toggle).forEach(x=> x.classList.toggle('active', x===b));
    $('#bExpiryDateField', container).style.display = expiryMode==='fixed' ? 'block' : 'none';
  });

  $('#createBatchBtn', container).addEventListener('click', async ()=>{
    const name = $('#bName', container).value.trim();
    if(!name){ toast('Enter a batch name'); return; }
    const expDateVal = $('#bExpiryDate',container).value;
    const defaultExpiresAt = (expiryMode==='fixed' && expDateVal)
      ? firebase.firestore.Timestamp.fromDate(new Date(expDateVal))
      : null;
    await db.collection(COL.batches).add({
      name, class: $('#bClass',container).value.trim(), description: $('#bDesc',container).value.trim(), status:'active',
      defaultExpiryType: expiryMode, defaultExpiresAt,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    toast('Batch created');
    $('#bName',container).value=''; $('#bClass',container).value=''; $('#bDesc',container).value='';
  });

  const listBox = $('#batchList', container);
  const unsub = db.collection(COL.batches).onSnapshot(async snap=>{
    const batches = []; snap.forEach(d=> batches.push({id:d.id, ...d.data()}));
    ADMIN_BATCHES = batches; // in-memory copy of the list this screen already listens to (used by Edit / Copy / Manage Content)
    let counts = {};
    try{
      const enrollSnap = await db.collection(COL.enrollments).get();
      enrollSnap.forEach(d=>{ const e=d.data(); if(e.status==='active') counts[e.batchId]=(counts[e.batchId]||0)+1; });
    }catch(e){ console.error(e); }
    listBox.innerHTML = '';
    if(!batches.length){ listBox.appendChild(el(`<div class="empty-state"><div class="icon">${icon('layers',15,'ic-k')}</div>No batches yet — create one above.</div>`)); return; }
    batches.forEach(b=>{
      const card = el(`<div class="batch-card">
        <div class="batch-card-top">
          <div><div class="batch-name">${esc(b.name)}</div>${b.description?`<div class="batch-desc">${esc(b.description)}</div>`:''}</div>
          <div class="batch-card-side">
            <span class="badge ${b.status==='active'?'tag-on':'badge-muted'}">${b.status==='active'?'Active':'Archived'}</span>
            <button type="button" class="batch-menu-btn" aria-label="Batch actions">⋮</button>
          </div>
        </div>
        <div class="batch-meta-row">
          ${b.class?`<span class="badge badge-accent">Class ${esc(b.class)}</span>`:''}
          <span class="badge badge-accent">${icon('users',15,'ic-k')}${counts[b.id]||0} enrolled</span>
          <span class="badge badge-muted">${b.defaultExpiryType==='lifetime'?'Lifetime default':'Fixed default'}</span>
        </div>
      </div>`);
      card.addEventListener('click', ()=> openBatchDetail(b));
      $('.batch-menu-btn', card).addEventListener('click', e=>{ e.stopPropagation(); openBatchMenu(b); });
      listBox.appendChild(card);
    });
  });
  trackUnsub(unsub);
}

/* ---------- Batch actions: ⋮ menu → Edit / Copy Batch / Manage Content ----------
   Everything below touches ONLY: batches (create / update metadata) and, for Manage Content, new
   documents in videos / notes / tests. It never reads or writes students, enrollments, activeBatchIds,
   testAttempts, testResults, payments, sessions or any student-owned data, and it adds no listeners
   (the batch list reuses the snapshot Admin → Batches already has — ADMIN_BATCHES). Firestore rules are
   unchanged: batches/videos/notes/tests are already `allow write: if isAdmin()`. */

const BATCH_NAME_MAX = 80;
function batchNameClash(name, exceptId){
  const n = (name||'').trim().toLowerCase();
  return ADMIN_BATCHES.some(b=> b.id !== exceptId && (b.name||'').trim().toLowerCase() === n);
}

/* Rename / basic metadata. Updates the batch document ONLY — the batchId never changes, and no
   enrollment, content, student, progress, attempt, result or payment document is touched. */
async function updateBatchInfo(batchId, f){
  await db.collection(COL.batches).doc(batchId).update({ name: f.name, class: f.class, description: f.description });
}

/* Copy Batch: a NEW batch document (new auto-generated batchId) built from the source batch's
   batch-level metadata only. The source batch is only read, never written. A fixed default expiry
   whose date has already passed is NOT carried over (it would make every new enrollment expired
   on day one) — the copy falls back to Lifetime and says so. */
async function createCopiedBatch(src, name){
  let type = src.defaultExpiryType === 'fixed' ? 'fixed' : 'lifetime';
  let exp = null, expiryReset = false;
  if(type === 'fixed'){
    const ms = tsToMs(src.defaultExpiresAt);
    if(ms != null && ms > Date.now()) exp = src.defaultExpiresAt;
    else { type = 'lifetime'; expiryReset = true; }
  }
  const ref = await db.collection(COL.batches).add({
    name, class: src.class || '', description: src.description || '', status: 'active',
    defaultExpiryType: type, defaultExpiresAt: exp,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
  return { id: ref.id, expiryReset };
}

function openBatchSheet(innerHtml){
  const ov = el(`<div class="overlay open"><div class="sheet">
    <div class="sheet-handle"></div><button class="sheet-close" type="button" data-close>✕</button><div style="clear:both"></div>
    ${innerHtml}
  </div></div>`);
  document.body.appendChild(ov);
  $('[data-close]', ov).addEventListener('click', ()=> ov.remove());
  return ov;
}

function openBatchMenu(b){
  openActionMenu(b.name || 'Batch', [
    { key:'edit', label:'Edit', icon:'edit' },
    { key:'copy', label:'Copy Batch', icon:'copy' },
    { key:'content', label:'Manage Content', icon:'clipboard' }
  ], key=>{
    if(key === 'edit') openEditBatchSheet(b);
    else if(key === 'copy') openCopyBatchSheet(b);
    else openManageContentSheet(b.id);
  });
}

function openEditBatchSheet(batch){
  const ov = openBatchSheet(`<div class="card">
    <div class="card-title">${icon('edit',15,'ic-k')}Edit batch</div>
    <div class="field"><label>Batch name</label><input id="ebName" maxlength="${BATCH_NAME_MAX}" value="${esc(batch.name||'')}"></div>
    <div class="field"><label>Class (optional)</label><input id="ebClass" value="${esc(batch.class||'')}"></div>
    <div class="field"><label>Description (optional)</label><textarea id="ebDesc">${esc(batch.description||'')}</textarea></div>
    <div class="q-stat-preview">Renaming changes this batch only. Students, enrollments, content, results and the batch ID are not touched, so names already shown on existing content and enrollments stay as they were.</div>
    <button class="btn btn-primary" id="ebSave">${icon('check',15,'ic-k')}Save changes</button>
  </div>`);
  const btn = $('#ebSave', ov);
  btn.addEventListener('click', async ()=>{
    const name = $('#ebName', ov).value.trim();
    if(!name){ toast('Enter a batch name'); return; }
    if(batchNameClash(name, batch.id)){
      const ok = await adminConfirmSheet({ title:'A batch with this name already exists', lines:['Both batches will look identical in lists and dropdowns. Save this name anyway?'], cancel:'Go back', confirm:'Save anyway' });
      if(!ok) return;
    }
    btn.disabled = true;
    try{
      await updateBatchInfo(batch.id, { name, class: $('#ebClass', ov).value.trim(), description: $('#ebDesc', ov).value.trim() });
      toast('Batch updated'); ov.remove();
    }catch(e){ console.error(e); toast('Could not save — check your connection.'); btn.disabled = false; }
  });
}

function openCopyBatchSheet(src){
  const ov = openBatchSheet(`<div class="card">
    <div class="card-title">${icon('copy',16)}<span>Copy Batch</span></div>
    <div class="field"><label>New batch name</label><input id="cbName" maxlength="${BATCH_NAME_MAX}" value="${esc(((src.name||'Batch') + ' — Copy').slice(0, BATCH_NAME_MAX))}"></div>
    <div class="q-stat-preview">Creates a new, separate batch (new batch ID) with this batch's class, description and default expiry. The original batch is not changed.<br>Not copied: students, enrollments, progress, test attempts and results, payments. Classes, notes and tests are not copied here — use ⋮ → Manage Content afterwards.</div>
    <button class="btn btn-primary" id="cbCreate">Create batch</button>
  </div>`);
  const btn = $('#cbCreate', ov);
  btn.addEventListener('click', async ()=>{
    const name = $('#cbName', ov).value.trim();
    if(!name){ toast('Enter a batch name'); return; }
    if(batchNameClash(name, null)){
      const ok = await adminConfirmSheet({ title:'A batch with this name already exists', lines:['Both batches will look identical in lists and dropdowns. Create it anyway?'], cancel:'Go back', confirm:'Create anyway' });
      if(!ok) return;
    }
    btn.disabled = true;
    try{
      const r = await createCopiedBatch(src, name);
      toast(r.expiryReset ? 'Batch created — default expiry set to Lifetime (the old date had passed)' : 'Batch created');
      ov.remove();
    }catch(e){ console.error(e); toast('Could not create — check your connection.'); btn.disabled = false; }
  });
}

/* ---------- Manage Content: copy selected teaching content from one batch to another ----------
   Content docs are flat (batchId + denormalized batchName). A copy is a brand-new document with an
   auto-generated ID, built from an explicit field whitelist (so nothing outside it can leak across),
   with batchId/batchName set to the destination. Values are copied, never referenced, and no source
   id is stored — so editing / deactivating / deleting either side can never touch the other.
   Recorded classes (videos), Notes (incl. study material / assignments — same collection) and Tests are
   offered. Live classes and Calendar schedules are dated events, so they are deliberately not offered. */
const CONTENT_COPY_FIELDS = {
  videos: ['ytId','title','subject','chapter','classNo','duration'],
  notes:  ['title','subject','fileType','downloadable','driveId','driveLink','uploaded']
};
const TEST_COPY_FIELDS = ['title','subject','type','duration','questionCount','answerButtonLayout',
  'marksPerQuestion','negativeMarksPerQuestion','totalMarks','durationMinutes','perQuestionSeconds','allowPdf','shuffleQuestions'];

function pickDefined(src, keys){ const o = {}; keys.forEach(k=>{ if(src[k] !== undefined) o[k] = src[k]; }); return o; }

/* kind: 'videos' | 'notes' | 'tests'; dest: { id, name }. Returns the data for ONE new document. */
function buildContentCopy(kind, src, dest){
  const base = { batchId: dest.id, batchName: dest.id === GENERAL_BATCH_ID ? 'Free Demo' : (dest.name || '') };
  const stamp = firebase.firestore.FieldValue.serverTimestamp();
  if(kind !== 'tests'){
    const c = Object.assign(pickDefined(src, CONTENT_COPY_FIELDS[kind]), base, { createdAt: stamp });
    if(src.active === false) c.active = false;   // a deactivated item stays deactivated in the copy
    return c;
  }
  const d = Object.assign(pickDefined(src, TEST_COPY_FIELDS), base, {
    questions: JSON.parse(JSON.stringify(src.questions)).map(q => Object.assign(q, tmsFreshIds())),   // deep copy of the definition only; a copy is a NEW test, so every question/option gets a fresh id
    source: 'batch-copy', createdAt: stamp
  });
  // Fresh lifecycle: attempts/results live in testAttempts/testResults keyed by the OLD test id, so a new
  // test id starts with none. A Live test is copied WITHOUT the old schedule (liveStartAt/liveEndAt are not
  // carried) and hidden — a Live test with no schedule would otherwise be open to everyone — until the
  // admin sets a new schedule (Tests → Edit) and activates it. Other types keep their visibility.
  if(testKind(src) === 'live') d.active = false;
  else if(src.active === false) d.active = false;
  return d;
}

function contentCopyKey(d){
  return [(d.title||'').trim().toLowerCase(), (d.subject||'').trim().toLowerCase(), d.type || d.fileType || ''].join('|');
}

/* Read-only: ONE get() per collection per side (6 reads in total, no listeners). */
async function loadBatchContentForCopy(srcId, dstId){
  const q = (col, id) => db.collection(col).where('batchId','==',id).get();
  const [sv, sn, st, dv, dn, dt] = await Promise.all([
    q(COL.videos, srcId), q(COL.notes, srcId), q(COL.tests, srcId),
    q(COL.videos, dstId), q(COL.notes, dstId), q(COL.tests, dstId)
  ]);
  const rows = snap => { const a = []; snap.forEach(d=> a.push({ id:d.id, ...d.data() })); a.sort((x,y)=> (tsToMs(x.createdAt)||0) - (tsToMs(y.createdAt)||0)); return a; };
  const keys = snap => { const s = new Set(); snap.forEach(d=> s.add(contentCopyKey(d.data()))); return s; };
  const allTests = rows(st);
  const tests = allTests.filter(t=> Array.isArray(t.questions) && t.questions.length);
  return { videos: rows(sv), notes: rows(sn), tests, skippedTests: allTests.length - tests.length,
           existing: { videos: keys(dv), notes: keys(dn), tests: keys(dt) } };
}

/* Writes ONLY new videos / notes / tests documents. sel = { videos:[], notes:[], tests:[] } of source docs. */
async function copyBatchContent(sel, srcId, dest){
  if(!dest || !dest.id) throw new Error('No destination batch');
  if(dest.id === srcId) throw new Error('Source and destination are the same batch');
  const res = { videos:0, notes:0, tests:0, failed:0, liveHidden:0 };
  const simple = [];
  (sel.videos||[]).forEach(s=> simple.push(['videos', COL.videos, s]));
  (sel.notes||[]).forEach(s=> simple.push(['notes', COL.notes, s]));
  for(let i = 0; i < simple.length; i += 400){
    const chunk = simple.slice(i, i + 400);
    try{
      const wb = db.batch();
      chunk.forEach(([kind, col, s])=> wb.set(db.collection(col).doc(), buildContentCopy(kind, s, dest)));
      await wb.commit();   // atomic per chunk: either every doc in it is created, or none
      chunk.forEach(([kind])=> res[kind]++);
    }catch(e){ console.error(e); res.failed += chunk.length; }
  }
  for(const s of (sel.tests||[])){   // tests can be large (up to ~900 KB), so one write each
    try{
      const d = buildContentCopy('tests', await tmsWithKey(s), dest), ref = db.collection(COL.tests).doc(), wb = db.batch();
      d.answersReleased = false; d.secure = testKind(d) !== 'practice'; delete d._keyed;
      if(d.secure){
        if(!Array.isArray(d.questions)) throw new Error('pasted-HTML exam tests cannot be copied');
        delete d.htmlContent;
        const sp = tmsSplitKey(d.questions); d.questions = sp.pub; wb.set(ref.collection('private').doc('key'), { items: sp.items });
      }
      wb.set(ref, d);
      await wb.commit();
      res.tests++; if(testKind(s) === 'live') res.liveHidden++;
    }catch(e){ console.error(e); res.failed++; }
  }
  return res;
}

function openManageContentSheet(presetSourceId){
  const all = [{ id: GENERAL_BATCH_ID, name: 'Free Demo', status: 'active' }].concat(ADMIN_BATCHES);
  const optHtml = (b, sel) => `<option value="${esc(b.id)}"${b.id === sel ? ' selected' : ''}>${esc(b.name || '(unnamed batch)')}${b.status === 'archived' ? ' (archived)' : ''}</option>`;
  const ov = openBatchSheet(`<div class="card">
    <div class="card-title">${icon('clipboard',16)}<span>Manage Content</span></div>
    <div class="q-stat-preview">Copy selected classes, notes and tests from one batch to another. Each copy is independent — editing, deactivating or deleting one never changes the other. Students, enrollments, attempts and results are never copied.</div>
    <div class="field"><label>Open this batch's content</label><div class="tab-filter" style="margin:0"><button type="button" data-go="classes">${icon('video',15,'ic-k')}Classes</button><button type="button" data-go="notes">${icon('file',15,'ic-k')}Notes</button><button type="button" data-go="tests">${icon('clipboard',15,'ic-k')}Tests</button></div></div>
    <div class="field"><label>Source batch</label><select id="mcSrc">${all.map(b=> optHtml(b, presetSourceId)).join('')}</select></div>
    <div class="field"><label>Destination batch</label><select id="mcDst"><option value="">Select destination…</option>${all.filter(b=> b.status !== 'archived').map(b=> optHtml(b, '')).join('')}</select></div>
    <button class="btn btn-ghost" id="mcLoad">Load content</button>
  </div><div id="mcBody"></div>`);
  const body = $('#mcBody', ov), loadBtn = $('#mcLoad', ov);
  // Shortcut into the SAME Published Classes / Notes / Tests screens, pre-filtered to the source batch.
  $all('[data-go]', ov).forEach(btn=> btn.addEventListener('click', ()=>{ const id = $('#mcSrc', ov).value; ov.remove(); openAdminContent(btn.dataset.go, id); }));
  const nameOf = id => (all.find(b=> b.id === id) || {}).name || '';

  loadBtn.addEventListener('click', async ()=>{
    const srcId = $('#mcSrc', ov).value, dstId = $('#mcDst', ov).value;
    if(!srcId || !dstId){ toast('Choose a source and a destination batch'); return; }
    if(srcId === dstId){ toast('Source and destination must be different'); return; }
    loadBtn.disabled = true; body.innerHTML = '<div class="spinner"></div>';
    let data;
    try{ data = await loadBatchContentForCopy(srcId, dstId); }
    catch(e){ console.error(e); body.innerHTML = ''; toast('Could not load — check your connection.'); loadBtn.disabled = false; return; }
    loadBtn.disabled = false;
    renderList(srcId, dstId, data);
  });

  function renderList(srcId, dstId, data){
    const groups = [
      { k:'videos', title:'Recorded Classes', meta: v => v.subject || '' },
      { k:'notes',  title:'Notes & Materials', meta: n => [n.subject, n.fileType].filter(Boolean).join(' · ') },
      { k:'tests',  title:'Tests', meta: t => [t.subject, (testKind(t) === 'regular' ? '' : TEST_KIND_META[testKind(t)].label), t.questionCount || (t.questions||[]).length ? ((t.questionCount || t.questions.length) + ' Qs') : ''].filter(Boolean).join(' · ') }
    ];
    body.innerHTML = '';
    const card = el('<div class="card"></div>');
    groups.forEach(g=>{
      const items = data[g.k];
      const head = el(`<div class="mc-group-title"><span>${g.title} (${items.length})</span>${items.length ? `<button type="button" class="btn-sm btn-ghost" data-all="${g.k}">Select all</button>` : ''}</div>`);
      card.appendChild(head);
      if(!items.length){ card.appendChild(el('<div class="enroll-meta" style="padding:6px 0">None in the source batch.</div>')); return; }
      items.forEach((it, i)=>{
        const dup = data.existing[g.k].has(contentCopyKey(it));
        const live = g.k === 'tests' && testKind(it) === 'live';
        card.appendChild(el(`<label class="mc-row"><input type="checkbox" data-k="${g.k}" data-i="${i}" data-dup="${dup ? 1 : 0}">
          <div class="enroll-info"><div class="enroll-name">${esc(it.title || 'Untitled')}</div>
          <div class="enroll-meta">${esc(g.meta(it))}</div>
          ${dup ? '<div class="enroll-meta" style="color:var(--warning)">Already in destination</div>' : ''}
          ${live ? '<div class="enroll-meta" style="color:var(--warning)">Copied hidden with no schedule — set a new schedule in Tests → Edit, then Activate</div>' : ''}</div></label>`));
      });
    });
    if(data.skippedTests) card.appendChild(el(`<div class="enroll-meta" style="padding:10px 0 0">${data.skippedTests} older test${data.skippedTests === 1 ? '' : 's'} without structured questions can't be copied.</div>`));
    const copyBtn = el('<button class="btn btn-primary" style="margin-top:14px" disabled>Copy 0 selected</button>');
    card.appendChild(copyBtn);
    body.appendChild(card);

    const boxes = () => $all('input[type=checkbox]', card);
    const refreshBtn = () => { const n = boxes().filter(b=> b.checked).length; copyBtn.textContent = 'Copy ' + n + ' selected'; copyBtn.disabled = n === 0; };
    card.addEventListener('change', refreshBtn);
    $all('[data-all]', card).forEach(btn=> btn.addEventListener('click', ()=>{
      const mine = boxes().filter(b=> b.dataset.k === btn.dataset.all && b.dataset.dup !== '1'); // "Select all" skips items already in the destination
      const allOn = mine.length > 0 && mine.every(b=> b.checked);
      mine.forEach(b=> b.checked = !allOn);
      btn.textContent = allOn ? 'Select all' : 'Clear';
      refreshBtn();
    }));

    copyBtn.addEventListener('click', async ()=>{
      const sel = { videos:[], notes:[], tests:[] };
      boxes().filter(b=> b.checked).forEach(b=> sel[b.dataset.k].push(data[b.dataset.k][+b.dataset.i]));
      if(!sel.videos.length && !sel.notes.length && !sel.tests.length) return;
      copyBtn.disabled = true; copyBtn.textContent = 'Copying…';
      let res;
      try{ res = await copyBatchContent(sel, srcId, { id: dstId, name: nameOf(dstId) }); }
      catch(e){ console.error(e); toast('Could not copy — check your connection.'); copyBtn.disabled = false; refreshBtn(); return; }
      const parts = [];
      if(res.videos) parts.push(res.videos + ' recorded class' + (res.videos === 1 ? '' : 'es'));
      if(res.notes) parts.push(res.notes + ' note' + (res.notes === 1 ? '' : 's'));
      if(res.tests) parts.push(res.tests + ' test' + (res.tests === 1 ? '' : 's'));
      body.innerHTML = '';
      body.appendChild(el(`<div class="card"><div class="card-title">${res.failed && !parts.length ? 'Nothing was copied' : 'Copy finished'}</div>
        <div style="font-size:13.5px;line-height:1.5">${parts.length ? 'Copied ' + esc(parts.join(', ')) + ' to ' + esc(nameOf(dstId)) + '.' : ''}</div>
        ${res.liveHidden ? `<div class="enroll-meta" style="margin-top:8px">${res.liveHidden} Live test${res.liveHidden === 1 ? ' was' : 's were'} copied hidden with no schedule — set a new schedule in Tests → Edit, then Activate.</div>` : ''}
        ${res.failed ? `<div class="auth-error" style="display:block;margin-top:10px">${res.failed} item${res.failed === 1 ? '' : 's'} could not be copied. Nothing partial was created for those — you can load the content again and retry.</div>` : ''}
      </div>`));
    });
  }
}


function openBatchDetail(batch){
  const overlay = el(`<div class="overlay open"><div class="sheet">
    <div class="sheet-handle"></div><button class="sheet-close" id="closeBatch">✕</button><div style="clear:both"></div>
    <div class="card">
      <div class="card-title">${icon('layers',15,'ic-k')}${esc(batch.name)}</div>
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">${esc(batch.description||'No description')}</div>
      <div class="row2">
        <button class="btn ${batch.status==='active'?'btn-danger':'btn-success'}" id="toggleBatchStatus">${icon(batch.status==='active'?'ban':'check',16)}<span>${batch.status==='active'?'Archive batch':'Reactivate batch'}</span></button>
        <button class="btn btn-ghost" id="deleteBatchBtn">${icon('trash',16)}<span>Delete batch</span></button>
      </div>
    </div>
    <div class="card">
      <div class="card-title">${icon('plus',15,'ic-k')}Enroll a student</div>
      <div class="search-input-wrap"><span class="si">${icon('search')}</span><input type="text" id="enrollSearch" placeholder="Search student by name or phone..."></div>
      <div id="enrollSearchResults"></div>
    </div>
    <div class="card">
      <div class="card-title">${icon('users',15,'ic-k')}Enrolled students</div>
      <div id="enrollList"><div class="spinner"></div></div>
    </div>
  </div></div>`);
  document.body.appendChild(overlay);
  $('#closeBatch', overlay).addEventListener('click', ()=> overlay.remove());

  $('#toggleBatchStatus', overlay).addEventListener('click', async ()=>{
    await db.collection(COL.batches).doc(batch.id).update({ status: batch.status==='active'?'archived':'active' });
    toast('Updated'); overlay.remove();
  });
  $('#deleteBatchBtn', overlay).addEventListener('click', async ()=>{
    if(!await adminConfirmSheet({ title:'Delete this batch?', lines:['Enrolled students lose this enrollment only — their account, results and payments are untouched.'], cancel:'Cancel', confirm:'Delete' })) return;
    try{
      const enrollSnap = await db.collection(COL.enrollments).where('batchId','==',batch.id).get();
      const affectedStudentIds = []; const dels = [];
      enrollSnap.forEach(d=>{ affectedStudentIds.push(d.data().studentId); dels.push(db.collection(COL.enrollments).doc(d.id).delete()); });
      await Promise.all(dels);
      await db.collection(COL.batches).doc(batch.id).delete();
      await Promise.all(affectedStudentIds.map(id=> syncStudentActiveBatchIds(id)));
      toast('Batch deleted'); overlay.remove();
    }catch(e){ console.error(e); toast('Could not delete — check your connection.'); }
  });

  let allStudents = [];
  db.collection(COL.students).get().then(snap=>{ snap.forEach(d=> allStudents.push({id:d.id, ...d.data()})); }).catch(e=>console.error(e));
  $('#enrollSearch', overlay).addEventListener('input', ()=>{
    const q = $('#enrollSearch',overlay).value.trim().toLowerCase();
    const resultsBox = $('#enrollSearchResults', overlay);
    if(!q){ resultsBox.innerHTML=''; return; }
    const matches = allStudents.filter(s=> (s.fullName||'').toLowerCase().includes(q) || (s.phone||'').includes(q)).slice(0,5);
    resultsBox.innerHTML='';
    matches.forEach(s=>{
      const row = el(`<div class="enroll-row">
        <div class="enroll-info"><div class="enroll-name">${esc(s.fullName)}</div><div class="enroll-meta">${esc(s.phone||'')}</div></div>
        <button class="btn-sm btn-success">+ Enroll</button>
      </div>`);
      $('button', row).addEventListener('click', async ()=>{
        try{
          const existing = await db.collection(COL.enrollments).where('studentId','==',s.id).get();
          let already = false;
          existing.forEach(d=>{ if(d.data().batchId===batch.id) already = true; });
          if(already){ toast('Already enrolled'); return; }
          await db.collection(COL.enrollments).add({
            studentId: s.id, batchId: batch.id, batchName: batch.name,
            status:'active', expiryType: batch.defaultExpiryType||'lifetime', expiresAt: batch.defaultExpiresAt||null,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          await syncStudentActiveBatchIds(s.id);
          toast('Enrolled ' + s.fullName);
          $('#enrollSearch',overlay).value=''; resultsBox.innerHTML='';
        }catch(e){ console.error(e); toast('Could not enroll — check your connection.'); }
      });
      resultsBox.appendChild(row);
    });
  });

  const enrollListBox = $('#enrollList', overlay);
  const unsub = db.collection(COL.enrollments).where('batchId','==',batch.id).onSnapshot(async snap=>{
    const items = []; snap.forEach(d=> items.push({id:d.id, ...d.data()}));
    enrollListBox.innerHTML = '';
    if(!items.length){ enrollListBox.appendChild(el(`<div class="empty-state">No students enrolled yet.</div>`)); return; }
    for(const e of items){
      let sName = e.studentName || 'Student';
      try{ const sDoc = await db.collection(COL.students).doc(e.studentId).get(); if(sDoc.exists) sName = sDoc.data().fullName; }catch(err){}
      // The batch page is already scoped to one batch: no per-student validity, and no "Active" badge on
      // every row — only an exceptional state (Suspended / Expired) is flagged, next to the name.
      const statusBadge = e.status==='active' ? ''
        : e.status==='suspended' ? '<span class="badge badge-suspended" style="margin-left:6px;vertical-align:middle">Suspended</span>'
        : '<span class="badge badge-expired" style="margin-left:6px;vertical-align:middle">Expired</span>';
      const row = el(`<div class="enroll-row enroll-wrap">
        <div class="enroll-info"><div class="enroll-name">${esc(sName)}${statusBadge}</div></div>
      </div>`);
      const actions = el(`<div class="item-actions">
        <button class="btn-sm btn-ghost" data-act="toggle">${icon(e.status==='active'?'pause':'play',15)}<span>${e.status==='active'?'Suspend':'Reactivate'}</span></button>
        <button class="btn-sm btn-danger" data-act="remove">${icon('trash',15)}<span>Remove</span></button>
      </div>`);
      $all('button', actions).forEach(b=> b.addEventListener('click', async ()=>{
        try{
          if(b.dataset.act==='toggle'){
            await db.collection(COL.enrollments).doc(e.id).update({ status: e.status==='active'?'suspended':'active', updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
            await syncStudentActiveBatchIds(e.studentId);
            toast('Updated');
          } else if(b.dataset.act==='remove'){
            await db.collection(COL.enrollments).doc(e.id).delete();
            await syncStudentActiveBatchIds(e.studentId);
            toast('Removed from batch');
          }
        }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
      }));
      row.appendChild(actions);
      enrollListBox.appendChild(row);
    }
  });
  trackUnsub(unsub);
}

function renderAdminStudents(container){
  container.appendChild(el(`<div class="search-input-wrap"><span class="si">${icon('search',15,'ic-k')}</span><input type="text" id="stuSearch" placeholder="Search by name or phone..."></div>`));
  const listBox = el(`<div><div class="spinner"></div></div>`);
  container.appendChild(listBox);
  let all = [];
  let batchCounts = {};
  const unsub = db.collection(COL.students).onSnapshot(snap=>{
    all=[]; snap.forEach(d=>all.push({id:d.id,...d.data()}));
    all.sort((a,b)=>(a.fullName||'').localeCompare(b.fullName||''));
    apply();
  });
  trackUnsub(unsub);
  const unsub2 = db.collection(COL.enrollments).onSnapshot(snap=>{
    batchCounts = {};
    snap.forEach(d=>{ const e=d.data(); if(e.status==='active') batchCounts[e.studentId]=(batchCounts[e.studentId]||0)+1; });
    apply();
  });
  trackUnsub(unsub2);
  $('#stuSearch',container).addEventListener('input', apply);
  function apply(){
    const q = ($('#stuSearch',container)?.value||'').toLowerCase();
    const filtered = all.filter(s=> !q || (s.fullName||'').toLowerCase().includes(q) || (s.phone||'').includes(q));
    listBox.innerHTML='';
    if(!filtered.length){ listBox.appendChild(el(`<div class="empty-state"><div class="icon">${icon('users',15,'ic-k')}</div>No students found.</div>`)); return; }
    filtered.forEach(s=>{
      const initials = (s.fullName||'?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
      const n = batchCounts[s.id]||0;
      const card = el(`
        <div class="item-card tap-card">
          <div class="item-top">
            <div class="item-icon">${esc(initials)}</div>
            <div class="item-info">
              <div class="item-title">${esc(s.fullName)}</div>
              <div class="item-meta">${esc(s.phone||'')}</div>
              <div class="item-badges">
                <span class="badge ${n>0?'badge-accent':'badge-muted'}">${icon('layers',15,'ic-k')}${n>0?(n+' batch'+(n>1?'es':'')):'No batch'}</span>
                ${s.active===false?`<span class="badge badge-muted" ${s.deactivationReason?`title="${esc(s.deactivationReason)}"`:''}>Deactivated</span>`:''}
              </div>
            </div>
          </div>
        </div>`);
      card.addEventListener('click', ()=> openStudentDetail(s));
      listBox.appendChild(card);
    });
  }
}

/* ================================================================
   PERMANENT STUDENT DELETE (admin-only)
   ----------------------------------------------------------------
   Deletes only data OWNED by this one student — never shared teaching
   content (batches/videos/liveClasses/notes/tests/classSchedules/
   classScheduleRules/announcements). The collections below are every
   place in this repo that stores a document keyed by studentId or
   nested under students/{id} (payments) — see COL and the studentId
   grep across index.html/firestore.rules. All existing Security Rules
   for these collections already permit admin delete (allow write /
   allow update, delete: if isAdmin()) — nothing needed changing there.

   Order matters:
   1) Release the device/session lock first (same fields "Reset
      device" already clears) — reuses the existing session-cleanup
      shape rather than inventing a new one.
   2) Delete every OTHER student-owned collection, batched and chunked
      (Firestore's batch limit is 500 ops; 450 leaves headroom).
   3) Delete students/{id} itself LAST. If anything above throws, the
      student doc is still there — visible in the admin list, safely
      retryable — instead of the student silently vanishing from the
      list while orphaned data is left behind.

   This never touches Firebase Authentication (Spark/client-only — see
   the caller for the "Auth account still present" notice) and never
   attempts to auto-recreate a deleted profile — see the
   !studentDoc.exists branch in onAuthStateChanged.
   ================================================================ */
async function permanentlyDeleteStudent(studentId){
  try{
    await db.collection(COL.students).doc(studentId).update({
      deviceId: '', activeSessionId: '', activeDeviceId: '', sessionStartedAt: null
    });
  }catch(e){ console.error('[delete-student] session release failed (continuing):', e); }

  async function deleteAllByQuery(query){
    const snap = await query.get();
    const refs = snap.docs.map(d=>d.ref);
    for(let i=0; i<refs.length; i+=450){
      const batch = db.batch();
      refs.slice(i, i+450).forEach(r=> batch.delete(r));
      await batch.commit();
    }
  }

  await deleteAllByQuery(db.collection(COL.students).doc(studentId).collection(COL.payments));
  await deleteAllByQuery(db.collection(COL.enrollments).where('studentId','==',studentId));
  await deleteAllByQuery(db.collection(COL.testResults).where('studentId','==',studentId));
  await deleteAllByQuery(db.collection(COL.testAttempts).where('studentId','==',studentId));
  await deleteAllByQuery(db.collection(COL.upgradeRequests).where('studentId','==',studentId));
  await deleteAllByQuery(db.collection(COL.batchJoinRequests).where('studentId','==',studentId));

  const copies = await db.collection('submissions').where('studentId','==',studentId).get();
  if(!copies.empty){
    await asgCall({ action:'delete', keys: copies.docs.map(d=> d.id) });
    for(const d of copies.docs){ await d.ref.collection('private').doc('draft').delete(); await d.ref.delete(); }
  }
  await db.collection(COL.students).doc(studentId).delete();
}

// In-app replacement for prompt() (input = true) and alert(). Resolves the text, or null when closed.
function askSheet(message, input){
  return new Promise(done=>{
    const box = el(`<div class="overlay open"><div class="sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
      <div class="item-title">${esc(message)}</div>${input ? '<div class="field"><textarea rows="3"></textarea></div>' : ''}<button class="btn btn-primary">OK</button></div></div>`);
    document.body.appendChild(box);
    const close = v=>{ box.remove(); done(v); };
    $('.sheet-close', box).addEventListener('click', ()=> close(null));
    $('.btn-primary', box).addEventListener('click', ()=> close(input ? $('textarea', box).value : ''));
  });
}

// Marks over time for one student, shareable with the guardian on WhatsApp.
async function openProgress(s){
  try{
    const [res, subs, tests, asg] = await Promise.all([db.collection(COL.testResults).where('studentId','==',s.id).get(),
      db.collection('submissions').where('studentId','==',s.id).get(), db.collection(COL.tests).get(), db.collection('assignments').get()]);
    const names = q=> Object.fromEntries(q.docs.map(d=> [d.id, d.data().title])), tn = names(tests), an = {};
    asg.forEach(d=> an[d.id] = d.data());
    const rows = res.docs.map(d=> d.data()).map(r=> ({ t:tn[r.testId] || r.testTitle || 'Test', m:r.score, of:r.total, at:r.submittedAt }))
      .concat(subs.docs.map(d=> d.data()).filter(x=> x.status === 'published' && an[x.assignmentId])
        .map(x=> ({ t:an[x.assignmentId].title, m:x.marks, of:an[x.assignmentId].totalMarks, at:x.submittedAt })))
      .sort((a,b)=> (tsToMs(b.at) || 0) - (tsToMs(a.at) || 0));
    const day = r=> new Date(tsToMs(r.at) || 0).toLocaleDateString('en-IN', { day:'numeric', month:'short' });
    const phone = String(s.guardianPhone || '').replace(/\D/g,'').slice(-10);
    const text = `Atomic Minds: progress of ${s.fullName || s.name || 'your child'}\n` + rows.slice(0,15).map(r=> `${day(r)} - ${r.t}: ${r.m}/${r.of}`).join('\n');
    const box = el(`<div class="overlay open"><div class="sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
      <div class="card-title">Progress</div>${rows.map(r=> `<div class="prog-row"><span>${esc(r.t)}<small>${day(r)}</small></span><b>${r.m}/${r.of}</b></div>`).join('') || '<div class="item-meta">No marks yet.</div>'}
      ${rows.length && phone.length === 10 ? `<a class="btn btn-primary" style="display:block;text-align:center;text-decoration:none;margin-top:12px" target="_blank" rel="noopener" href="https://wa.me/91${phone}?text=${encodeURIComponent(text)}">Share with guardian on WhatsApp</a>` : ''}</div></div>`);
    document.body.appendChild(box);
    $('.sheet-close', box).addEventListener('click', ()=> box.remove());
  }catch(e){ console.error(e); toast('Could not load progress'); }
}

function openStudentDetail(s){
  const overlay = el(`<div class="overlay open"><div class="sheet">
    <div class="sheet-handle"></div><button class="sheet-close" id="closeDetail" aria-label="Close">${icon('close')}</button><div style="clear:both"></div>
    <div class="card">
      <div style="font-size:12px;color:var(--text-dim);margin-bottom:10px">${esc(s.email||'')}</div>
      <div class="field"><label>Full Name</label><input id="sdFullName" type="text" value="${esc(s.fullName||'')}" placeholder="e.g. Virat Kohli" disabled></div>
      <div class="field"><label>Phone Number</label><input id="sdPhone" type="tel" value="${esc(s.phone||'')}" placeholder="10-digit mobile number" disabled></div>
      <div class="field"><label>Class</label><input id="sdClass" type="text" value="${esc(s.class||'')}" disabled></div>
      <div class="field"><label>School</label><input id="sdSchool" type="text" value="${esc(s.school||'')}" disabled></div>
      <div class="row2">
        <div class="field"><label>Parent/Guardian Name</label><input id="sdGName" type="text" value="${esc(s.guardianName||'')}" disabled></div>
        <div class="field"><label>Parent/Guardian Phone</label><input id="sdGPhone" type="tel" value="${esc(s.guardianPhone||'')}" disabled></div>
      </div>
      <div class="field"><label>Date of Birth</label><input id="sdDob" type="date" value="${esc(s.dob||'')}" disabled></div>
      <div class="field"><label>Address</label><textarea id="sdAddress" placeholder="House/street, area" disabled>${esc(s.address||'')}</textarea></div>
      <div style="font-size:12px;color:var(--text-muted);margin:2px 0 10px">Watch time: <b style="color:var(--text)">${Math.round(s.watchMinutes||0)} mins</b></div>
      <div id="sdErr" style="display:none;color:var(--danger);font-size:12px;margin-bottom:8px"></div>
      <button class="btn btn-primary" id="sdSaveBtn" style="width:100%">${icon('edit',15,'ic-k')}Edit</button>
      <button class="btn btn-ghost" id="sdProgress" style="width:100%;margin-top:8px">Progress report</button>
      <div class="row2" style="margin-top:12px">
        <button class="btn ${s.active===false?'btn-success':'btn-danger'}" id="toggleActive">${icon(s.active===false?'check':'ban',16)}<span>${s.active===false?'Activate':'Deactivate'}</span></button>
        <button class="btn btn-ghost" id="resetDevice">${icon('refresh',16)}<span>Reset device</span></button>
      </div>
      <button class="btn btn-danger" id="permDelete" style="width:100%;margin-top:10px;border-top:1px dashed var(--danger-brd);padding-top:12px">${icon('trash',16)}<span>Permanent Delete</span></button>
      ${s.active===false && s.deactivationReason ? `<div style="background:var(--danger-bg);border:1px solid var(--danger-brd);color:var(--danger);font-size:12px;padding:8px 10px;border-radius:8px;margin-top:10px"><b>Reason:</b> ${esc(s.deactivationReason)}</div>` : ''}
    </div>
    <div class="card">
      <div class="card-title">${icon('layers')}<span>Batches</span></div>
      <div id="detailEnrollList"><div class="spinner"></div></div>
      <div style="margin-top:10px">
        <div class="search-input-wrap" style="margin-bottom:6px"><span class="si">${icon('search')}</span><input type="text" id="detailBatchSearch" placeholder="Search a batch to enroll into..."></div>
        <div id="detailBatchResults"></div>
      </div>
    </div>
    <div class="card">
      <div class="card-title">${icon('money')}<span>Payment history</span></div>
      <div id="detailPayments"></div>
      <div class="field" style="margin-top:10px"><label>Description</label><input type="text" id="payDesc" placeholder="e.g. March fee"></div>
      <div class="row2">
        <div class="field"><label>Amount ₹</label><input type="number" id="payAmt" placeholder="0" inputmode="decimal"></div>
        <div class="field"><label>Status</label><select id="payStatus"><option>Paid</option><option>Pending</option></select></div>
      </div>
      <div class="field"><label>Payment method</label><select id="payMode"><option>Cash</option><option>UPI</option><option>Bank Transfer</option></select></div>
      <button class="btn btn-primary" id="addPayment" style="margin-top:2px">${icon('plus',16)}<span>Add Payment</span></button>
    </div>
  </div></div>`);
  document.body.appendChild(overlay);
  let enrollUnsub = null;
  $('#closeDetail', overlay).addEventListener('click', ()=>{ if(enrollUnsub) enrollUnsub(); overlay.remove(); });
  // Fields open only after an explicit Edit tap (same pattern as the student's own profile screen) —
  // the button then becomes Save Changes for that same tap-to-save action, and reverts to disabled +
  // Edit once the save succeeds, since this sheet stays open rather than re-rendering.
  const sdEditableIds = ['sdFullName','sdPhone','sdClass','sdSchool','sdGName','sdGPhone','sdDob','sdAddress'];
  let sdEditing = false;
  $('#sdProgress', overlay).addEventListener('click', ()=> openProgress(s));
  $('#sdSaveBtn', overlay).addEventListener('click', async ()=>{
    const btn = $('#sdSaveBtn', overlay);
    if(!sdEditing){
      sdEditing = true;
      sdEditableIds.forEach(id => { const f = $('#'+id, overlay); if(f) f.disabled = false; });
      btn.textContent = 'Save Changes';
      const first = $('#sdFullName', overlay); if(first) first.focus();
      return;
    }
    const errBox = $('#sdErr', overlay);
    errBox.style.display = 'none';
    const showErr = msg => { errBox.textContent = msg; errBox.style.display = ''; };
    const nameCheck = validateFullName($('#sdFullName', overlay).value);
    if(!nameCheck.ok){ showErr(nameCheck.error); return; }
    const phoneCheck = validateIndianMobile($('#sdPhone', overlay).value);
    if(!phoneCheck.ok){ showErr(phoneCheck.error); return; }
    const gPhoneCheck = validateIndianMobile($('#sdGPhone', overlay).value, {optional:true});
    if(!gPhoneCheck.ok){ showErr('Guardian phone: ' + gPhoneCheck.error); return; }
    const updates = {
      fullName: nameCheck.value,
      phone: phoneCheck.value,
      class: $('#sdClass', overlay).value.trim(),
      school: $('#sdSchool', overlay).value.trim(),
      guardianName: $('#sdGName', overlay).value.trim(),
      guardianPhone: gPhoneCheck.value,
      dob: $('#sdDob', overlay).value,
      address: $('#sdAddress', overlay).value.trim(),
    };
    btn.disabled = true; btn.innerHTML = '<span class="spinner sm"></span>Saving…';
    try{
      await db.collection(COL.students).doc(s.id).update(updates);
      Object.assign(s, updates);
      toast('Student details updated');
      sdEditing = false;
      sdEditableIds.forEach(id => { const f = $('#'+id, overlay); if(f) f.disabled = true; });
      btn.disabled = false; btn.textContent = 'Edit';
    }catch(err){
      console.error(err);
      btn.disabled = false; btn.textContent = 'Save Changes';
      showErr('Could not save — check your connection and try again.');
    }
  });
  $('#toggleActive', overlay).addEventListener('click', async ()=>{
    if(s.active===false){
      // Re-activating — just clear the flag and any old reason.
      await db.collection(COL.students).doc(s.id).update({ active: true, deactivationReason: '' });
      toast('Student activated');
    } else {
      // Deactivating — a reason is mandatory so it can be shown to the
      // student on their next login attempt and to any admin looking at
      // this profile later.
      const reason = await askSheet('Reason for deactivating (required)', true);
      if(reason === null) return; // cancelled
      const trimmed = reason.trim();
      if(!trimmed){
        toast('A reason is required to deactivate a student.');
        return;
      }
      await db.collection(COL.students).doc(s.id).update({ active: false, deactivationReason: trimmed });
      toast('Student deactivated');
    }
    if(enrollUnsub) enrollUnsub(); overlay.remove();
  });
  $('#resetDevice', overlay).addEventListener('click', async ()=>{
    await db.collection(COL.students).doc(s.id).update({
      deviceId: '',
      activeSessionId: '',
      activeDeviceId: '',
      sessionStartedAt: null
    });
    toast('Device reset — student can log in on a new device now.');
  });
  $('#permDelete', overlay).addEventListener('click', async ()=>{
    if(!await adminConfirmSheet({ title:'Are you sure you want to permanently delete this student?', cancel:'Cancel', confirm:'Delete' })) return;
    if(!await adminConfirmSheet({ title:'All student-specific TMS data will be permanently deleted.', lines:['This action cannot be undone.'], cancel:'Cancel', confirm:'Delete permanently' })) return;
    const btn = $('#permDelete', overlay);
    btn.disabled = true; btn.textContent = 'Deleting...';
    try{
      await permanentlyDeleteStudent(s.id);
      toast('Student data permanently deleted.');
      // The Firebase Auth account is client-side-only and untouched — see
      // the "Do NOT attempt to delete the Firebase Authentication account"
      // requirement. If that old login is used again, onAuthStateChanged's
      // !studentDoc.exists branch rejects it without recreating a profile.
      await askSheet('Student data deleted. The Firebase Authentication account still exists; delete it in the Firebase console if needed.');
      if(enrollUnsub) enrollUnsub();
      overlay.remove();
    }catch(e){
      console.error('[delete-student] failed:', e);
      toast('Could not delete student — check your connection and try again.');
      btn.disabled = false; btn.innerHTML = icon('trash',16)+'<span>Permanent Delete</span>';
    }
  });

  // ---- Batches card: live list of this student's enrollments + search-to-enroll ----
  const enrollListBox = $('#detailEnrollList', overlay);
  enrollUnsub = db.collection(COL.enrollments).where('studentId','==',s.id).onSnapshot(snap=>{
    const items = []; snap.forEach(d=> items.push({id:d.id, ...d.data()}));
    enrollListBox.innerHTML = '';
    if(!items.length){ enrollListBox.appendChild(el(`<div class="empty-state" style="padding:14px 0">No batches assigned yet.</div>`)); return; }
    items.forEach(e=>{
      const expTxt = e.expiryType==='lifetime' ? 'Lifetime' : ('Expires ' + fmtDate(e.expiresAt));
      // "Active" is the normal state and the Suspend/Reactivate button already says which it is, so only an
      // exceptional state (Suspended / Expired) gets a badge.
      const statusBadge = e.status==='active' ? ''
        : e.status==='suspended' ? '<span class="badge badge-suspended" style="margin-left:6px;vertical-align:middle">Suspended</span>'
        : '<span class="badge badge-expired" style="margin-left:6px;vertical-align:middle">Expired</span>';
      const row = el(`<div class="enroll-row enroll-wrap">
        <div class="enroll-info"><div class="enroll-name">${esc(e.batchName||'Batch')}${statusBadge}</div><div class="enroll-meta">${esc(expTxt)}</div></div>
      </div>`);
      const actions = el(`<div class="item-actions">
        <button class="btn-sm btn-ghost" data-act="toggle">${icon(e.status==='active'?'pause':'play',15)}<span>${e.status==='active'?'Suspend':'Reactivate'}</span></button>
        <button class="btn-sm btn-danger" data-act="remove">${icon('trash',15)}<span>Remove</span></button>
      </div>`);
      $all('button', actions).forEach(b=> b.addEventListener('click', async ()=>{
        try{
          if(b.dataset.act==='toggle'){
            await db.collection(COL.enrollments).doc(e.id).update({ status: e.status==='active'?'suspended':'active', updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
            await syncStudentActiveBatchIds(e.studentId);
            toast('Updated');
          } else if(b.dataset.act==='remove'){
            await db.collection(COL.enrollments).doc(e.id).delete();
            await syncStudentActiveBatchIds(e.studentId);
            toast('Removed from batch');
          }
        }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
      }));
      row.appendChild(actions);
      enrollListBox.appendChild(row);
    });
  });

  let allBatches = [];
  db.collection(COL.batches).where('status','==','active').get().then(snap=>{ snap.forEach(d=> allBatches.push({id:d.id, ...d.data()})); }).catch(e=>console.error(e));
  $('#detailBatchSearch', overlay).addEventListener('input', ()=>{
    const q = $('#detailBatchSearch',overlay).value.trim().toLowerCase();
    const resultsBox = $('#detailBatchResults', overlay);
    if(!q){ resultsBox.innerHTML=''; return; }
    const matches = allBatches.filter(b=> (b.name||'').toLowerCase().includes(q)).slice(0,5);
    resultsBox.innerHTML='';
    matches.forEach(b=>{
      const row = el(`<div class="enroll-row">
        <div class="enroll-info"><div class="enroll-name">${esc(b.name)}</div></div>
        <button class="btn-sm btn-success">+ Enroll</button>
      </div>`);
      $('button', row).addEventListener('click', async ()=>{
        try{
          const existing = await db.collection(COL.enrollments).where('studentId','==',s.id).get();
          let already = false;
          existing.forEach(d=>{ if(d.data().batchId===b.id) already = true; });
          if(already){ toast('Already in this batch'); return; }
          await db.collection(COL.enrollments).add({
            studentId: s.id, batchId: b.id, batchName: b.name,
            status:'active', expiryType: b.defaultExpiryType||'lifetime', expiresAt: b.defaultExpiresAt||null,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          await syncStudentActiveBatchIds(s.id);
          toast('Enrolled into ' + b.name);
          $('#detailBatchSearch',overlay).value=''; resultsBox.innerHTML='';
        }catch(err){ console.error(err); toast('Could not enroll — check your connection.'); }
      });
      resultsBox.appendChild(row);
    });
  });

  const payBox = $('#detailPayments', overlay);
  db.collection(COL.students).doc(s.id).collection(COL.payments).orderBy('date','desc').get().then(snap=>{
    if(snap.empty){ payBox.innerHTML='<div style="font-size:11px;color:var(--text-dim)">No payments yet.</div>'; return; }
    payBox.innerHTML='';
    snap.forEach(d=>{
      const pay = d.data();
      payBox.appendChild(el(`<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;padding:5px 0;border-bottom:1px solid var(--border-soft)">
        <span style="min-width:0">${esc(pay.description||'')} · ${fmtDate(pay.date)}</span><span style="flex-shrink:0">₹${esc(pay.amount||0)} · ${esc(pay.status||'')}</span></div>`));
    });
  });
  $('#addPayment', overlay).addEventListener('click', async ()=>{
    const desc = $('#payDesc',overlay).value.trim();
    const amt = parseFloat($('#payAmt',overlay).value);
    if(!desc || !amt){ toast('Fill description and amount'); return; }
    await db.collection(COL.students).doc(s.id).collection(COL.payments).add({
      description: desc, amount: amt, status: $('#payStatus',overlay).value, mode: $('#payMode',overlay).value,
      date: firebase.firestore.Timestamp.now()
    });
    toast('Payment added'); if(enrollUnsub) enrollUnsub(); overlay.remove();
  });
}

function ytIdFromUrl(url){
  const m = (url||'').match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : (url||'').trim();
}

/* ================================================================
   ADMIN — Published Classes / Published Notes (+ batch filter, shared with Published Tests)
   ----------------------------------------------------------------
   ONE implementation — renderPublishedContentSection() — drives Published Classes (recorded + live)
   and Published Notes; each is described by a small config (VIDEO_CFG / LIVE_CFG / NOTE_CFG). Published
   Tests keeps its own renderer and shares only the batch-filter helpers and the ⋮ menu below.
   Batch filtering is by canonical batchId (never by the visible name), against the ONE snapshot each list
   already had (no new listener, no extra reads). The selected batch (ADMIN_CONTENT_BATCH) is shared by
   Published Classes / Notes / Tests so the batch context stays the same while moving between them, and
   Batches → ⋮ → Manage Content can open any of them already filtered to that batch.
   Deactivate/Activate reuses the Tests/Announcements idiom: an `active` field where a missing value means
   active; students' lists hide `active === false` (see contentActive()). No rule or schema change.
   Free Demo (batchId '__general__') is shown only under Free Demo / All Batches and carries a small
   "all batches" label, because students of every batch see it.
   ================================================================ */
let ADMIN_CONTENT_BATCH = '';        // '' = All Batches; otherwise a canonical batchId
let ADMIN_CLASS_KIND = 'recorded';   // Published Classes: 'recorded' | 'live'
const ADMIN_BATCH_NAMES = new Map(); // batchId -> last seen display name (so a selected batch keeps its name even with no content)

function openAdminContent(tab, batchId){ ADMIN_CONTENT_BATCH = batchId || ''; STATE.adminTab = tab; renderScreen(); }
function sharedBadge(x){ return x.batchId === GENERAL_BATCH_ID ? "<span class=\"badge badge-accent\">"+''+"Free Demo · all batches</span>" : ''; }

/* <option> list for a Batch filter: "All Batches" + every batch that has at least one of `items`
   + the currently selected batch even if it has none (so selecting a batch never silently flips to All). */
function batchFilterOptions(items, selectedId){
  const list = uniqueBatchesFromTests(items);
  list.forEach(b=> ADMIN_BATCH_NAMES.set(b.id, b.name));
  ADMIN_BATCHES.forEach(b=> { if(!ADMIN_BATCH_NAMES.has(b.id)) ADMIN_BATCH_NAMES.set(b.id, b.name || b.id); });
  if(selectedId && !list.some(b=> b.id === selectedId)){
    list.push({ id: selectedId, name: selectedId === GENERAL_BATCH_ID ? 'Free Demo' : (ADMIN_BATCH_NAMES.get(selectedId) || selectedId) });
    list.sort((a,b)=> a.name.localeCompare(b.name));
  }
  return '<option value="">All Batches</option>' + list.map(b=> `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('');
}

/* Moves a card's .item-actions behind a ⋮ button; the menu clicks the original (hidden) buttons. */
function collapseCardActions(card){
  const bar = $('.item-actions', card), acts = $all('button', bar);
  const more = el('<button class="batch-menu-btn card-more" type="button" aria-label="Actions">⋮</button>');
  bar.hidden = true;
  $('.item-top', card).appendChild(more);
  more.addEventListener('click', ()=> openActionMenu($('.item-title', card).textContent,
    acts.map((b,i)=> ({ key:String(i), label:b.textContent.trim(), iconHtml:($('svg', b) || {}).outerHTML || '', danger:b.classList.contains('btn-danger') })),
    k=> acts[+k].click()));
}

/* Compact centered ⋮ menu (secondary / destructive actions). items: [{key,label,icon|iconHtml,danger}] */
function openActionMenu(title, items, onSelect){
  const ov = el(`<div class="overlay open" style="align-items:center;z-index:1200"><div class="sheet" style="border-radius:16px;max-width:320px;padding:14px;transform:none">
    <div style="font-size:14px;font-weight:700;margin:2px 4px 10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(title || '')}</div>
    ${items.map(i=> `<button type="button" class="btn btn-ghost batch-menu-item${i.danger ? ' danger' : ''}" data-a="${esc(i.key)}">${i.iconHtml || icon(i.icon,16)}<span>${esc(i.label)}</span></button>`).join('')}
  </div></div>`);
  document.body.appendChild(ov);
  ov.addEventListener('click', e=>{
    if(e.target === ov){ ov.remove(); return; }
    const b = e.target.closest('[data-a]'); if(!b) return;
    ov.remove(); onSelect(b.dataset.a);
  });
}

/* Edit sheet for ONE existing content document: updates that document in place (never creates one, never
   touches batchId/batchName or any other collection). cfg.editFields(item) → [{k,label,value,type?,options?,placeholder?}];
   cfg.buildUpdate(values, item) → { error } or { update }. */
function openContentEditSheet(cfg, item){
  const rows = cfg.editFields(item).map(f=>{
    const v = f.value == null ? '' : f.value;
    const ctl = f.options
      ? `<select data-f="${esc(f.k)}">${f.options.map(o=> `<option value="${esc(o.v)}"${String(o.v) === String(v) ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`
      : `<input data-f="${esc(f.k)}" type="${f.type || 'text'}" value="${esc(v)}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}>`;
    return `<div class="field"><label>${esc(f.label)}</label>${ctl}</div>`;
  }).join('');
  const ov = openBatchSheet(`<div class="card">
    <div class="card-title">${icon('edit',15,'ic-k')}Edit ${esc(cfg.noun)}</div>${rows}
    <div class="q-stat-preview">Updates this ${esc(cfg.noun)} only. Its batch and all student data stay as they are.</div>
    <button class="btn btn-primary" data-save type="button">${icon('check',15,'ic-k')}Save changes</button>
  </div>`);
  const btn = $('[data-save]', ov);
  btn.addEventListener('click', async ()=>{
    const vals = {}; $all('[data-f]', ov).forEach(i=>{ vals[i.dataset.f] = i.value.trim(); });
    const r = cfg.buildUpdate(vals, item);
    if(r.error){ toast(r.error); return; }
    btn.disabled = true;
    try{
      if(cfg.beforeSave) await cfg.beforeSave(item, r.update);
      await db.collection(cfg.col).doc(item.id).update(Object.assign({}, r.update, { updatedAt: firebase.firestore.FieldValue.serverTimestamp() }));
      toast('Saved'); ov.remove();
      if(cfg.afterSave) cfg.afterSave(item, r.update);
    }catch(e){
      console.error(e);
      if(cfg.undoSave) await cfg.undoSave(item, r.update).catch(x=> console.error(x));
      toast(e.script ? 'Could not save: ' + e.message : 'Could not save — check your connection.'); btn.disabled = false;
    }
  });
}

// Admin preview of a live class: the details and the link, nothing is written.
function viewLiveClass(lc){
  const box = el(`<div class="overlay open"><div class="sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
    <div class="item-title">${esc(lc.title || 'Untitled')}</div><div class="item-meta">${[lc.subject, lc.date, lc.time].filter(Boolean).map(esc).join(' · ')}</div>
    <button class="btn btn-primary" style="margin-top:14px">Open Meet link</button></div></div>`);
  document.body.appendChild(box);
  $('.sheet-close', box).addEventListener('click', ()=> box.remove());
  $('.btn-primary', box).addEventListener('click', ()=> lc.meetLink ? window.open(lc.meetLink, '_blank') : toast('Meet link not set yet.'));
}

const VIDEO_CFG = {
  col: 'videos', view: v=> v.ytId ? openVideoPlayer(v, true) : toast('No video link'), noun: 'class', nouns: 'classes', emptyIcon: icon('video',22), emptyText: 'No recorded classes published yet.',
  icon: v=> icon('play',22),
  meta: v=> [v.subject, v.classNo ? 'Class ' + v.classNo : '', v.chapter, v.duration].filter(Boolean).join(' · '),
  editFields: v=> [
    { k:'title', label:'Title', value:v.title }, { k:'subject', label:'Subject', value:v.subject },
    { k:'chapter', label:'Chapter', value:v.chapter }, { k:'classNo', label:'Class no.', value:v.classNo },
    { k:'duration', label:'Duration', value:v.duration },
    { k:'url', label:'YouTube link', value: v.ytId ? 'https://youtu.be/' + v.ytId : '' }
  ],
  buildUpdate: (f)=>{
    if(!f.title) return { error:'Enter a title' };
    const ytId = ytIdFromUrl(f.url); if(!ytId) return { error:'Enter the YouTube link' };
    return { update:{ title:f.title, subject:f.subject, chapter:f.chapter, classNo:f.classNo, duration:f.duration, ytId } };
  },
  extraMenu: ()=> []
};
const LIVE_CFG = {
  col: 'liveClasses', view: viewLiveClass, noun: 'live class', nouns: 'live classes', emptyIcon: icon('calendar',22), emptyText: 'No live classes scheduled yet.',
  icon: lc=> lc.status === 'live' ? icon('live',22,'ic-live') : lc.status === 'ended' ? icon('check',22) : icon('calendar',22),
  meta: lc=> [lc.subject, lc.date, lc.time].filter(Boolean).join(' · '),
  badges: lc=> `<span class="badge ${lc.status === 'live' ? 'badge-live' : 'badge-muted'}">${esc(lc.status || 'upcoming')}</span>`,
  editFields: lc=> [
    { k:'title', label:'Title', value:lc.title }, { k:'subject', label:'Subject', value:lc.subject },
    { k:'meetLink', label:'Google Meet link', value:lc.meetLink },
    { k:'date', label:'Date', value:lc.date, type:'date' }, { k:'time', label:'Time', value:lc.time, type:'time' }
  ],
  buildUpdate: (f)=>{
    if(!f.title) return { error:'Enter a title' };
    if(!f.meetLink) return { error:'Enter the Google Meet link' };
    return { update:{ title:f.title, subject:f.subject, meetLink:f.meetLink, date:f.date, time:f.time } };
  },
  extraMenu: lc=> [
    { key:'status:live',  label:'Mark Live',  iconHtml: icon('live',16,'ic-live') },
    { key:'status:ended', label:'Mark Ended', icon:'check' }
  ]
};
/* Bin an uploaded file once no note uses it (copies to other batches share one file). */
async function binNoteFile(n){
  if(!n.uploaded) return;
  try{
    const used = await db.collection(COL.notes).where('driveId','==',n.driveId).limit(1).get();
    if(used.empty) await asgCall({ action:'delnote', id:n.driveId });
  }catch(e){ console.error(e); toast('Old file is still in Drive'); }
}

const NOTE_CFG = {
  beforeSave: async (n, u)=>{
    u.uploaded = !!n.uploaded && u.driveId === n.driveId;
    if(u.uploaded && u.downloadable !== !!n.downloadable) await asgCall({ action:'notelock', id:n.driveId, locked:!u.downloadable });
  },
  // the note was not updated, so put Drive's view-only setting back to what the note says
  undoSave: async (n, u)=>{
    if(u.uploaded && u.downloadable !== !!n.downloadable) await asgCall({ action:'notelock', id:n.driveId, locked:!n.downloadable });
  },
  afterSave: (n, u)=>{ if(u.driveId !== n.driveId) binNoteFile(n); },
  afterDelete: binNoteFile,
  col: 'notes', view: n=> n.driveId ? openPdfViewer(n) : toast('File link not set yet.'), noun: 'note', nouns: 'notes', emptyIcon: icon('file',22), emptyText: 'No notes or worksheets published yet.',
  icon: n=> n.fileType === 'assignment' ? icon('pen',22) : n.downloadable ? icon('inbox',22) : icon('lock',22),
  meta: n=> n.subject || '',
  badges: n=> `<span class="badge ${n.downloadable ? 'badge-free' : 'badge-paid'}">${n.downloadable ? 'Downloadable' : 'View-only'}</span>${n.fileType === 'assignment' ? '<span class="badge badge-accent">Worksheet</span>' : ''}`,
  typeFilter: [ { v:'study', label:'Study material' }, { v:'assignment', label:'Worksheet' } ],
  typeOf: n=> n.fileType === 'assignment' ? 'assignment' : 'study',
  editFields: n=> [
    { k:'title', label:'Title', value:n.title }, { k:'subject', label:'Subject', value:n.subject },
    { k:'fileType', label:'Type', value: n.fileType === 'assignment' ? 'assignment' : 'study', options:[{v:'study',label:'Study material'},{v:'assignment',label:'Worksheet'}] },
    { k:'downloadable', label:'Allow download?', value: n.downloadable ? 'yes' : 'no', options:[{v:'yes',label:'Yes — downloadable'},{v:'no',label:'No — view only'}] },
    { k:'driveLink', label:'Google Drive share link', value: n.driveLink || '' }
  ],
  buildUpdate: (f)=>{
    if(!f.title) return { error:'Enter a title' };
    if(!f.driveLink) return { error:'Paste the Drive link' };
    const driveId = driveIdFromUrl(f.driveLink); if(!driveId) return { error:'Could not read a file ID from that link' };
    return { update:{ title:f.title, subject:f.subject, fileType:f.fileType, downloadable:f.downloadable === 'yes', driveId, driveLink:f.driveLink } };
  },
  extraMenu: ()=> []
};

/* Returns the unsubscribe function (also registered with trackUnsub, so a screen change cleans it up). */
function renderPublishedContentSection(container, cfg){
  const filterWrap = el('<div class="pt-filters"></div>');
  const search = el(`<div class="search-input-wrap"><span class="si">${icon('search',15)}</span><input type="text" placeholder="Search ${esc(cfg.nouns)} by title..."></div>`);
  const batchSel = el('<select data-role="batch" aria-label="Batch"></select>');
  const typeSel = cfg.typeFilter ? el(`<select data-role="type" aria-label="Type"><option value="">All Types</option>${cfg.typeFilter.map(o=> `<option value="${esc(o.v)}">${esc(o.label)}</option>`).join('')}</select>`) : null;
  filterWrap.appendChild(search);
  if(typeSel){
    const row = el('<div class="row2" style="margin-bottom:8px"></div>'); row.appendChild(batchSel); row.appendChild(typeSel); filterWrap.appendChild(row);
  } else { batchSel.style.marginBottom = '8px'; filterWrap.appendChild(batchSel); }
  const toolbar = el('<div class="filter-toolbar"><div class="count"></div><button class="btn-sm btn-ghost" type="button">✕ Clear Filters</button></div>');
  filterWrap.appendChild(toolbar);
  const listBox = el('<div><div class="spinner"></div></div>');
  container.appendChild(filterWrap); container.appendChild(listBox);
  const searchInput = $('input', search), countEl = $('.count', toolbar);

  let items = null; // null until the first snapshot arrives

  function clearFilters(){ searchInput.value = ''; if(typeSel) typeSel.value = ''; ADMIN_CONTENT_BATCH = ''; refresh(); }

  function refresh(){
    if(items === null) return;
    batchSel.innerHTML = batchFilterOptions(items, ADMIN_CONTENT_BATCH);
    batchSel.value = ADMIN_CONTENT_BATCH;
    const q = searchInput.value.trim().toLowerCase(), tv = typeSel ? typeSel.value : '';
    const filtered = items.filter(it=>{
      if(ADMIN_CONTENT_BATCH && (it.batchId || '') !== ADMIN_CONTENT_BATCH) return false; // canonical batchId, not the name
      if(tv && cfg.typeOf(it) !== tv) return false;
      if(q && !((it.title || '') + ' ' + (it.subject || '')).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a,b)=> (tsToMs(b.createdAt) || 0) - (tsToMs(a.createdAt) || 0));
    countEl.textContent = items.length ? (filtered.length + ' of ' + items.length + ' ' + (items.length === 1 ? cfg.noun : cfg.nouns)) : '';
    listBox.innerHTML = '';
    if(!items.length){ listBox.appendChild(el(`<div class="empty-state"><div class="icon">${cfg.emptyIcon}</div>${esc(cfg.emptyText)}</div>`)); return; }
    if(!filtered.length){
      const es = el(`<div class="empty-state"><div class="icon">${icon('search',15,'ic-k')}</div>No ${esc(cfg.nouns)} match your filters.</div>`);
      const b = el('<button class="btn btn-ghost" style="max-width:200px;margin:12px auto 0">✕ Clear Filters</button>');
      b.addEventListener('click', clearFilters); es.appendChild(b); listBox.appendChild(es); return;
    }
    filtered.forEach(it=> listBox.appendChild(buildCard(it)));
  }

  function buildCard(it){
    const off = it.active === false;
    const badges = (cfg.badges ? cfg.badges(it) : '') + (off ? '<span class="badge tag-off">Inactive</span>' : '') + sharedBadge(it);
    const card = el(`<div class="item-card">
      <div class="item-top"><div class="item-icon">${cfg.icon(it)}</div><div class="item-info">
        <div class="item-title">${esc(it.title || 'Untitled')}</div>
        <div class="item-meta">${esc(cfg.meta(it))}${(it.batchName || it.batch) ? (cfg.meta(it) ? ' · ' : '') + esc(it.batchId === GENERAL_BATCH_ID ? 'Free Demo' : (it.batchName || it.batch)) : ''}</div>
        ${badges ? `<div class="item-badges">${badges}</div>` : ''}
      </div></div>
      <div class="item-actions">
        <button class="btn-sm btn-ghost" data-act="edit" type="button">${icon('edit',15)}<span>Edit</span></button>
        <button class="btn-sm ${off ? 'btn-success' : 'btn-warning'}" data-act="toggle" type="button">${icon(off ? 'check' : 'ban',15)}<span>${off ? 'Activate' : 'Deactivate'}</span></button>
        ${cfg.view ? '<button class="btn-sm btn-ghost" data-act="view" type="button">View</button>' : ''}
        <button class="batch-menu-btn" data-act="menu" type="button" aria-label="Actions">⋮</button>
      </div>
    </div>`);
    $all('button', card).forEach(b=> b.addEventListener('click', async ()=>{
      const act = b.dataset.act;
      if(act === 'edit'){ openContentEditSheet(cfg, it); return; }
      if(act === 'toggle'){
        b.disabled = true;
        try{
          await db.collection(cfg.col).doc(it.id).update({ active: off, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
          toast(off ? 'Activated' : 'Deactivated');
        }catch(e){ console.error(e); toast('Could not update — check your connection.'); b.disabled = false; }
        return;
      }
      if(act === 'view'){ cfg.view(it); return; }
      openActionMenu(it.title, cfg.extraMenu(it).concat([{ key:'del', label:'Delete', icon:'trash', danger:true }]), async key=>{
        if(key === 'del'){
          if(!await confirmDelete()) return;
          b.disabled = true;
          try{ await db.collection(cfg.col).doc(it.id).delete(); toast('Deleted'); if(cfg.afterDelete) cfg.afterDelete(it); }
          catch(e){ console.error(e); toast('Could not delete — check your connection.'); b.disabled = false; }
        } else if(key.startsWith('status:')){
          try{ await db.collection(cfg.col).doc(it.id).update({ status: key.slice(7) }); toast('Updated'); }
          catch(e){ console.error(e); toast('Could not update — check your connection.'); }
        }
      });
    }));
    return card;
  }

  batchSel.addEventListener('change', ()=>{ ADMIN_CONTENT_BATCH = batchSel.value; refresh(); });
  if(typeSel) typeSel.addEventListener('change', refresh);
  searchInput.addEventListener('input', refresh);
  $('button', toolbar).addEventListener('click', clearFilters);

  const unsub = db.collection(cfg.col).onSnapshot(snap=>{
    items = []; snap.forEach(d=> items.push({ id:d.id, ...d.data() }));
    refresh();
  }, err=>{ console.error(err); listBox.innerHTML = '<div class="empty-state">Could not load — check your connection.</div>'; });
  trackUnsub(unsub);
  return unsub;
}

function renderAdminClasses(container){
  let sub = 'published', teardown = null; // published | recorded | live
  const tabs = el(`<div class="tab-filter tab-wrap"><button data-s="published">Published</button><button data-s="recorded">${icon('plus',15,'ic-k')}Add Recorded</button><button data-s="live">${icon('plus',15,'ic-k')}Add Live Class</button></div>`);
  container.appendChild(tabs);
  const body = el(`<div></div>`);
  container.appendChild(body);
  function draw(){
    if(teardown){ teardown(); teardown = null; }
    $all('button',tabs).forEach(x=> x.classList.toggle('active', x.dataset.s===sub));
    body.innerHTML = '';
    if(sub==='published') teardown = drawPublishedClasses(body);
    else if(sub==='recorded') drawRecordedForm(body);
    else drawLiveForm(body);
  }
  tabs.addEventListener('click', e=>{ const b=e.target.closest('button'); if(!b) return; sub=b.dataset.s; draw(); });
  draw();
}

/* Published Classes: Recorded / Live Class, each with the shared Batch filter. */
function drawPublishedClasses(body){
  const chips = el(`<div class="tab-filter"><button data-k="recorded">${icon('video',15,'ic-k')}Recorded</button><button data-k="live">${icon('live',14,'ic-k ic-live')}Live Class</button></div>`);
  const box = el('<div></div>');
  body.appendChild(chips); body.appendChild(box);
  let unsub = null;
  function draw(){
    if(unsub){ unsub(); unsub = null; }
    $all('button',chips).forEach(x=> x.classList.toggle('active', x.dataset.k===ADMIN_CLASS_KIND));
    box.innerHTML = '';
    unsub = renderPublishedContentSection(box, ADMIN_CLASS_KIND==='live' ? LIVE_CFG : VIDEO_CFG);
  }
  chips.addEventListener('click', e=>{ const b=e.target.closest('button'); if(!b || b.dataset.k===ADMIN_CLASS_KIND) return; ADMIN_CLASS_KIND=b.dataset.k; draw(); });
  draw();
  return ()=>{ if(unsub) unsub(); };
}

function drawRecordedForm(body){
  body.appendChild(el(`<div>
    <div class="card">
      <div class="card-title">${icon('plus',15,'ic-k')}Add recorded lecture (YouTube unlisted)</div>
      <div class="field"><label>YouTube link</label><input id="vUrl" placeholder="https://youtu.be/..."></div>
      <div class="field"><label>Title</label><input id="vTitle" placeholder="Class 27 — Electric Current Part 01"></div>
      <div class="row2">
        <div class="field"><label>Subject</label><input id="vSubject" placeholder="Physics"></div>
        <div class="field"><label>Batch</label><select id="vBatch"><option value="">Select batch...</option></select></div>
      </div>
      <div class="row2">
        <div class="field"><label>Chapter</label><input id="vChapter" placeholder="Electric Current"></div>
        <div class="field"><label>Class no.</label><input id="vClassNo" placeholder="27"></div>
      </div>
      <div class="field"><label>Duration</label><input id="vDuration" placeholder="48:32"></div>
      <button class="btn btn-primary" id="saveVideo">${icon('check',15,'ic-k')}Save to Firebase</button>
    </div>
  </div>`));
  loadActiveBatchesInto($('#vBatch', body));
  $('#saveVideo', body).addEventListener('click', async ()=>{
    const url = $('#vUrl',body).value.trim();
    const title = $('#vTitle',body).value.trim();
    const batchSel = $('#vBatch',body);
    const batchId = batchSel.value;
    if(!url || !title){ toast('Fill link and title'); return; }
    if(!batchId){ toast('Select a batch'); return; }
    const batchName = batchId === GENERAL_BATCH_ID ? 'Free Demo' : batchSel.selectedOptions[0].textContent;
    await db.collection(COL.videos).add({
      ytId: ytIdFromUrl(url), title,
      subject: $('#vSubject',body).value.trim(), batchId, batchName,
      chapter: $('#vChapter',body).value.trim(), classNo: $('#vClassNo',body).value.trim(),
      duration: $('#vDuration',body).value.trim(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    toast('Saved to Firebase!');
    ['vUrl','vTitle','vChapter','vClassNo','vDuration'].forEach(id=> $('#'+id,body).value='');
    batchSel.value = '';
  });
}

function drawLiveForm(body){
  body.appendChild(el(`<div>
    <div class="card">
      <div class="card-title">${icon('plus',15,'ic-k')}Schedule live class (Google Meet)</div>
      <div class="field"><label>Google Meet link</label><input id="lUrl" placeholder="https://meet.google.com/xxx-xxxx-xxx"></div>
      <div class="field"><label>Title</label><input id="lTitle" placeholder="Live Class 28 — EM Induction"></div>
      <div class="row2">
        <div class="field"><label>Subject</label><input id="lSubject" placeholder="Physics"></div>
        <div class="field"><label>Batch</label><select id="lBatch"><option value="">Select batch...</option></select></div>
      </div>
      <div class="row2">
        <div class="field"><label>Date</label><input type="date" id="lDate"></div>
        <div class="field"><label>Time</label><input type="time" id="lTime" value="17:00"></div>
      </div>
      <button class="btn btn-primary" id="saveLive">${icon('check',15,'ic-k')}Save to Firebase</button>
    </div>
  </div>`));
  loadActiveBatchesInto($('#lBatch', body));
  $('#saveLive', body).addEventListener('click', async ()=>{
    const url = $('#lUrl',body).value.trim();
    const title = $('#lTitle',body).value.trim();
    const batchSel = $('#lBatch',body);
    const batchId = batchSel.value;
    if(!url || !title){ toast('Fill link and title'); return; }
    if(!batchId){ toast('Select a batch'); return; }
    const batchName = batchId === GENERAL_BATCH_ID ? 'Free Demo' : batchSel.selectedOptions[0].textContent;
    await db.collection(COL.liveClasses).add({
      meetLink: url, title, subject: $('#lSubject',body).value.trim(), batchId, batchName,
      date: $('#lDate',body).value, time: $('#lTime',body).value,
      status: 'upcoming', createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    toast('Saved to Firebase!');
    $('#lUrl',body).value=''; $('#lTitle',body).value=''; batchSel.value='';
  });
}

/* ================================================================
   ADMIN — Tests workspace (Published Tests / Create Test / Results)
   ----------------------------------------------------------------
   Three internal tabs under the existing "Tests" nav entry — no new
   top-level nav items. A single onSnapshot on COL.tests is shared by
   Published Tests and the Results test-picker (avoids two listeners
   reading the same collection); Results itself fetches attempts/
   results only for ONE selected test at a time via loadTestResultsGroups(),
   never the whole attempts/results collections. Published Tests is
   the default view every time this screen opens.
   ================================================================ */
function renderAdminTests(container){
  let sub = 'published'; // published | create | results
  const tabs = el(`<div class="tab-filter">
    <button data-s="published">Published</button>
    <button data-s="create">Create</button>
    <button data-s="results">Results</button>
  </div>`);
  container.appendChild(tabs);
  const body = el(`<div></div>`);
  container.appendChild(body);

  let allTests = [];
  let loaded = false; // true once the first test-list snapshot has arrived
  let publishedRefresh = null, resultsRefresh = null;

  function setTab(s){
    sub = s;
    $all('button',tabs).forEach(x=>x.classList.toggle('active', x.dataset.s===s));
    draw();
  }
  $all('button',tabs).forEach(b=> b.classList.toggle('active', b.dataset.s===sub));
  tabs.addEventListener('click', e=>{
    const b=e.target.closest('button'); if(!b) return;
    setTab(b.dataset.s);
  });

  let unsubTests = null;
  function ensureFull(){
    if(unsubTests) return;
    unsubTests = db.collection(COL.tests).onSnapshot(snap=>{
      allTests = []; snap.forEach(d=>allTests.push({id:d.id,...d.data()}));
      const firstLoad = !loaded;
      loaded = true;
      // Remember a clean answer-exposure check, so later visits can read one page only.
      if(!snap.metadata.fromCache){
        const open = allTests.some(t=> testKind(t) !== 'practice' && !t.secure);
        try{ open ? localStorage.removeItem('tms:examSafe') : localStorage.setItem('tms:examSafe','1'); }catch(e){}
      }
      if(sub==='published' && publishedRefresh) publishedRefresh();
      else if(sub==='results'){ if(firstLoad) draw(); else if(resultsRefresh) resultsRefresh(); }
    }, err=>{ console.error('[admin-tests] load failed', err); toast('Could not load tests. Check your connection.'); });
    trackUnsub(unsubTests);
  }

  function draw(){
    if(publishedRefresh) publishedRefresh.stop();
    body.innerHTML = '';
    publishedRefresh = null; resultsRefresh = null;
    if(sub==='create'){
      // Create Test doesn't depend on the test list, so it never waits on `loaded`.
      drawCreateTestSection(body, { onGoToPublished: ()=> setTab('published') });
    } else if(sub==='results' && !loaded){
      ensureFull();
      body.appendChild(el(`<div class="spinner"></div>`));
    } else if(sub==='results'){
      resultsRefresh = drawResultsSection(body, ()=>allTests);
    } else {
      publishedRefresh = renderPublishedTestsSection(body, ()=> loaded ? allTests : null, { ensureFull, onCreateTest: ()=> setTab('create') });
    }
  }
  draw();

}

/* ---------- 2.A Create Test — unchanged Manual Builder / Text Generator, just relocated
   under this tab, plus a small success banner with a way back to Published Tests. ---------- */
function drawCreateTestSection(container, opts){
  opts = opts || {};
  const banner = el(`<div class="card" id="createSuccessBanner" style="display:none;border-color:var(--success-brd);background:var(--success-bg)">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div style="font-size:13px;color:var(--success);font-weight:600">${icon('check',15,'ic-k')}Test published!</div>
      <button class="btn-sm btn-ghost" type="button" id="viewPublishedBtn">View Published Tests →</button>
    </div>
  </div>`);
  container.appendChild(banner);
  $('#viewPublishedBtn', banner).addEventListener('click', ()=> opts.onGoToPublished && opts.onGoToPublished());

  const tabs = el(`<div class="tab-filter"><button data-s="manual">Manual builder</button><button data-s="paste">Text generator</button></div>`);
  container.appendChild(tabs);
  const body = el(`<div></div>`);
  container.appendChild(body);
  let sub = 'manual';
  $all('button',tabs).forEach(b=> b.classList.toggle('active', b.dataset.s===sub));
  tabs.addEventListener('click', e=>{
    const b=e.target.closest('button'); if(!b) return;
    sub = b.dataset.s;
    $all('button',tabs).forEach(x=>x.classList.toggle('active',x===b));
    banner.style.display = 'none';
    draw();
  });
  function showBanner(){ banner.style.display = ''; }
  function draw(){ body.innerHTML=''; if(sub==='manual') drawManualBuilder(body, showBanner); else drawTextGenerator(body, showBanner); }
  draw();
}

/* ---------- 2.B Published Tests — search, batch/subject/type filters, sort, Clear Filters,
   match counter, and the two distinct empty states the spec calls for. Filters run over the
   already-loaded `tests` array (getTests()) — no new Firestore query on every keystroke. ---------- */
/* One-time move of answer keys out of student-readable test documents. A check first, then per test:
   write the key, read it back from the server, and only then strip the test document. Attempts and results are not touched. */
async function tmsProtectTest(id){
  const ref = db.collection(COL.tests).doc(id), snap = await ref.get({ source:'server' });
  const t = Object.assign({ id }, snap.data()), def = buildTestDef(t);
  if(!def.engine || t.correctionPending || t.secure) throw new Error('not ready');
  const qs = def.questions.map((q, i)=> Object.assign({}, q, { id:qidOf(q, i), oids:oidsOf(q, i) }));   // same ids old attempts resolve against
  const sp = tmsSplitKey(qs);
  if(Object.keys(sp.items).length !== qs.length) throw new Error('two questions share an id');
  await tmsKeyRef(id).set({ items: sp.items });
  const back = (await tmsKeyRef(id).get({ source:'server' })).data().items;
  qs.forEach(q=>{ const k = back[q.id]; if(!k || k.correct !== q.correct || k.explainText !== (q.explainText || '') || k.explainImageUrl !== (q.explainImageUrl || '')) throw new Error('the saved key does not match'); });
  await ref.update({ questions: sp.pub, secure:true, answersReleased:false, questionCount: qs.length, marksPerQuestion: def.perCorrect,
    negativeMarksPerQuestion: def.perWrong, totalMarks: def.fullMarks, htmlContent: firebase.firestore.FieldValue.delete(), updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
}
async function tmsProtectAll(tests){
  const ready = tests.filter(t=> buildTestDef(t).engine && !t.correctionPending), rest = tests.filter(t=> !ready.includes(t));
  const lines = [`${ready.length} test(s) can be protected (${ready.reduce((n,t)=> n + buildTestDef(t).questions.length, 0)} questions).`]
    .concat(rest.map(t=> `Cannot protect "${t.title}": ${t.correctionPending ? 'a correction is running' : 'pasted HTML, rebuild it'}.`));
  if(!await adminConfirmSheet({ title:'Protect answers (check)', lines, warn:'Run backupNow in Apps Script first.', confirm:'Protect ' + ready.length })) return;
  const done = busy('Protecting');
  let ok = 0, failed = [];
  for(const t of ready){ try{ await tmsProtectTest(t.id); ok++; }catch(e){ console.error(t.id, e); failed.push(t.title); } }
  done();
  toast(`Protected ${ok}` + (failed.length ? `. Failed, left as they were: ${failed.join(', ')}` : ''));
}

function renderPublishedTestsSection(container, getTests, opts){
  opts = opts || {};
  // Part L: this filter block is visually oversized on Admin -> Tests -> Published Tests.
  // Scoped to .pt-filters (this function only) rather than touching .search-input-wrap /
  // select globally, so Notes/Announcements/Results and every other search bar in the app
  // keep their existing size untouched.
  const filterWrap = el(`<div class="pt-filters"></div>`);
  container.appendChild(filterWrap);
  const searchWrap = el(`<div class="search-input-wrap"><span class="si">${icon('search',15)}</span><input type="text" id="ptSearch" placeholder="Search tests by title..."></div>`);
  filterWrap.appendChild(searchWrap);

  const selRow = el(`<div class="row2" style="margin-bottom:8px">
    <select id="ptBatch"><option value="">All Batches</option></select>
    <select id="ptSubject"><option value="">All Subjects</option></select>
  </div>`);
  filterWrap.appendChild(selRow);

  const selRow2 = el(`<div class="row2" style="margin-bottom:8px">
    <select id="ptType">
      <option value="">All Types</option>
      <option value="live">Live</option>
      <option value="regular">Regular</option>
      <option value="practice">Practice</option>
    </select>
    <select id="ptSort">
      <option value="new">Newest First</option>
      <option value="old">Oldest First</option>
      <option value="title">Title A–Z</option>
    </select>
  </div>`);
  filterWrap.appendChild(selRow2);

  const toolbar = el(`<div class="filter-toolbar"><div class="count" id="ptCount"></div><button class="btn-sm btn-ghost" type="button" id="ptClear">✕ Clear Filters</button></div>`);
  filterWrap.appendChild(toolbar);

  const listBox = el(`<div><div class="spinner"></div></div>`);
  container.appendChild(listBox);

  // Normal browsing reads one page (10 + 1 to know if Next exists). Search, filters or sort use the full list.
  let page = 0, pageDocs = null, stopPage = null, wantFull = false, fullShown = false;
  const cursors = [];
  const more = el('<button class="btn-sm btn-ghost" type="button" style="margin-bottom:8px">Filters and sort</button>');
  filterWrap.insertBefore(more, selRow);
  const pagerBox = el('<div></div>'); container.appendChild(pagerBox);
  function stop(){ if(stopPage) stopPage(); stopPage = null; }
  function needFull(){ wantFull = true; page = 0; opts.ensureFull(); refresh(); }
  function loadPage(){
    stop(); pageDocs = null;
    let q = db.collection(COL.tests).orderBy('createdAt','desc');
    if(page) q = q.startAfter(cursors[page]);
    stopPage = q.limit(PAGE_SIZE + 1).onSnapshot(snap=>{
      pageDocs = snap.docs;
      if(!pageDocs.length && page){ page--; return loadPage(); }
      if(!getTests()) refresh();
    }, err=>{ console.error(err); listBox.innerHTML = '<div class="empty-state">Could not load. Check your connection.</div>'; });
    refresh();
  }
  function go(step){
    if(step > 0 && !getTests()) cursors[page+1] = pageDocs[PAGE_SIZE-1];
    page += step;
    if(getTests()) refresh(); else loadPage();
  }
  trackUnsub(stop);

  function populateSelects(tests){
    const batchSel = $('#ptBatch', selRow);
    batchSel.innerHTML = batchFilterOptions(tests, ADMIN_CONTENT_BATCH); // shared with Published Classes / Notes
    batchSel.value = ADMIN_CONTENT_BATCH;

    const subjSel = $('#ptSubject', selRow), curS = subjSel.value;
    const pickB = $('#ptBatch', selRow).value, pickT = $('#ptType', selRow2).value;
    const subjects = uniqueSubjects(tests.filter(t=> (!pickB || t.batchId === pickB) && (!pickT || testKind(t) === pickT)));
    subjSel.innerHTML = '<option value="">All Subjects</option>' + subjects.map(s=>`<option value="${esc(s.key)}">${esc(s.label)}</option>`).join('');
    if(subjects.some(s=>s.key===curS)) subjSel.value = curS;
  }

  function clearFilters(){
    page = 0; $('#ptSearch', searchWrap).value = '';
    ADMIN_CONTENT_BATCH = '';
    $('#ptBatch', selRow).value = '';
    $('#ptSubject', selRow).value = '';
    $('#ptType', selRow2).value = '';
    $('#ptSort', selRow2).value = 'new';
    refresh();
  }

  function refresh(){
    const full = getTests();
    selRow.hidden = selRow2.hidden = toolbar.hidden = !full;
    more.hidden = !!full;
    pagerBox.innerHTML = '';
    if(!full && (wantFull || !pageDocs)){ listBox.innerHTML = '<div class="spinner"></div>'; return; }
    if(full && !fullShown){ fullShown = true; page = 0; stop(); }
    const tests = full || pageDocs.slice(0, PAGE_SIZE).map(d=> ({ id:d.id, ...d.data() }));
    populateSelects(tests);
    const q = ($('#ptSearch',searchWrap).value||'').trim().toLowerCase();
    const batchId = $('#ptBatch',selRow).value;
    const subjKey = $('#ptSubject',selRow).value;
    const typeVal = $('#ptType',selRow2).value;
    const sortVal = $('#ptSort',selRow2).value;

    let filtered = tests.filter(t=>{
      if(batchId && (t.batchId||'') !== batchId) return false;
      if(subjKey && normalizeSubjectKey(t.subject) !== subjKey) return false;
      if(typeVal && testKind(t) !== typeVal) return false;
      if(q){
        const hay = ((t.title||'')+' '+(t.subject||'')+' '+(t.batchName||t.batch||'')).toLowerCase();
        if(!hay.includes(q)) return false;
      }
      return true;
    });
    filtered.sort((a,b)=>{
      if(sortVal==='title') return (a.title||'').localeCompare(b.title||'');
      const ta = tsToMs(a.createdAt) || 0, tb = tsToMs(b.createdAt) || 0;
      return sortVal==='old' ? ta-tb : tb-ta;
    });

    $('#ptCount', toolbar).textContent = full && tests.length ? (filtered.length + ' of ' + tests.length + ' test' + (tests.length===1?'':'s')) : '';

    listBox.innerHTML = '';
    const open = full ? tests.filter(t=> testKind(t) !== 'practice' && !t.secure) : [];
    if(open.length){
      const warn = el(`<div class="card"><div class="item-meta">${open.length} exam test(s) still expose their answers to students.</div><button class="btn btn-primary" type="button" style="margin-top:10px">Protect answers</button></div>`);
      $('button', warn).addEventListener('click', ()=> tmsProtectAll(open));
      listBox.appendChild(warn);
    }
    if(!tests.length){
      const es = el(`<div class="empty-state"><div class="icon">${icon('clipboard',15,'ic-k')}</div>No published tests exist.</div>`);
      const btn = el(`<button class="btn btn-primary" style="max-width:220px;margin:12px auto 0">+ Create Test</button>`);
      btn.addEventListener('click', ()=> opts.onCreateTest && opts.onCreateTest());
      es.appendChild(btn);
      listBox.appendChild(es);
      return;
    }
    if(!filtered.length){
      const es = el(`<div class="empty-state"><div class="icon">${icon('search',15,'ic-k')}</div>No tests match your filters.</div>`);
      const btn = el(`<button class="btn btn-ghost" style="max-width:200px;margin:12px auto 0">✕ Clear Filters</button>`);
      btn.addEventListener('click', clearFilters);
      es.appendChild(btn);
      listBox.appendChild(es);
      return;
    }

    const last = Math.max(0, Math.ceil(filtered.length / PAGE_SIZE) - 1);
    if(full && page > last) page = last;
    pagerBox.appendChild(pagerEl(page, full ? filtered.slice(page*PAGE_SIZE, (page+1)*PAGE_SIZE).length : tests.length,
      full ? page < last : pageDocs.length > PAGE_SIZE, go));
    if(full) filtered = filtered.slice(page*PAGE_SIZE, (page+1)*PAGE_SIZE);
    filtered.forEach(t=>{
      const kind = testKind(t), km = TEST_KIND_META[kind];
      const created = tsToMs(t.createdAt);
      const card = el(`<div class="item-card">
        <div class="item-top"><div class="item-icon">${km.iconLg}</div><div class="item-info">
          <div class="item-title">${esc(t.title)}</div>
          <div class="item-meta">${esc(t.subject||'')}${(t.batchName||t.batch)?(' · '+esc(t.batchName||t.batch)):''}${t.questionCount?(' · '+t.questionCount+' Qs'):''}${t.duration?(' · '+t.duration+' min'):''}</div>
          <div class="item-meta" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><span>${kind === 'regular' ? '' : (km.icon + ' ' + km.label + (created ? ' · ' : ''))}${esc(fmtDMY(t.createdAt))}</span>${stateDot(t.active!==false)}${liveStatusBadge(t)}${testKind(t)==='practice' ? '' : !t.secure ? '<span class="badge badge-paid">Not exam-safe</span>' : t.answersReleased ? '<span class="badge badge-accent">Ans released</span>' : '<span class="badge badge-muted">Ans hidden</span>'}${t.correctionPending?'<span class="badge badge-paid">Correcting…</span>':''}${sharedBadge(t)}</div>
        </div></div>
        <div class="item-actions">
          <button class="btn-sm ${t.active===false?'btn-success':'btn-warning'}" data-act="toggle">${t.active===false?'Activate':'Deactivate'}</button>
          ${Array.isArray(t.questions) && t.questions.length ? '<button class="btn-sm btn-ghost" data-act="view">View</button>' : ''}
          ${t.secure && kind !== 'practice' ? `<button class="btn-sm btn-ghost" data-act="release">${t.answersReleased ? 'Hide answers' : 'Release answers'}</button>` : ''}
          <button class="batch-menu-btn" data-act="menu" type="button" aria-label="Actions">⋮</button>
        </div>
      </div>`);
      const structured = Array.isArray(t.questions) && t.questions.length;
      $all('button',card).forEach(b=>b.addEventListener('click', async ()=>{
        // ⋮ → Copy / Delete: the menu just re-dispatches to the same handlers below (nothing about Copy or Delete changed).
        if(b.dataset.act==='menu'){
          openActionMenu(t.title, (structured ? [{ key:'edit', label:'Edit', icon:'edit' }] : []).concat(t.correctionPending ? [{ key:'resume', label:'Resume correction', icon:'refresh' }] : []).concat(structured ? [{ key:'dup', label:'Copy', icon:'layers' }] : []).concat([{ key:'del', label:'Delete', icon:'trash', danger:true }]), key=> runAct(key, b));
          return;
        }
        runAct(b.dataset.act, b);
      }));
      async function runAct(act, b){
        if(act==='edit' || act==='view' || act==='dup'){
          try{ Object.assign(t, await tmsWithKey(t)); }catch(e){ console.error(e); return toast('Could not load the answer key'); }
        }
        if(act==='release'){
          const on = t.answersReleased !== true;
          if(on && !await adminConfirmSheet({ title:'Release answers for this test?', lines:['Students who have submitted it can see correct answers and explanations.'],
            warn:'Students can copy or keep released answers, and reattempts stay open. Hiding later cannot undo that.', confirm:'Release' })) return;
          try{ await db.collection(COL.tests).doc(t.id).update({ answersReleased:on }); toast(on ? 'Answers released' : 'Answers hidden'); }
          catch(e){ console.error(e); toast('Could not update. Check your connection.'); }
          return;
        }
        if(act==='del'){
          if(!await confirmDelete()) return;
          b.disabled = true;
          try{ const wb = db.batch(); wb.delete(tmsKeyRef(t.id)); wb.delete(db.collection(COL.tests).doc(t.id)); await wb.commit(); toast('Deleted'); }
          catch(e){ console.error(e); toast('Could not delete — check your connection.'); b.disabled = false; }
        }
        else if(act==='edit'){ openEditTestSheet(t, { duplicate:false }); }
        else if(act==='view'){
          openTestPreview({ title:t.title, subject:t.subject, questions:t.questions, meta:{ correctMark:Number(t.marksPerQuestion)||0,
            wrongMark:Number(t.negativeMarksPerQuestion)||0, duration:Number(t.durationMinutes)||0, answerButtonLayout:t.answerButtonLayout, perQuestionSeconds:Number(t.perQuestionSeconds)||0 } });
        }
        else if(act==='dup'){ openEditTestSheet(t, { duplicate:true }); }
        else if(act==='resume'){ await runResumeCorrection(t.id); }
        else if(act==='toggle'){
          // Visibility switch only — identical in spirit to Announcement/Banner activation, and
          // completely independent of Live Test scheduling (liveStartAt/liveEndAt untouched).
          b.disabled = true;
          try{
            const activating = t.active === false;
            if(activating && testKind(t) !== 'practice' && !t.secure){ toast('Protect its answers first (top of this list). Pasted-HTML tests must be rebuilt'); b.disabled = false; return; }
            const upd = { active: activating, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
            if(activating) upd.activatedAt = firebase.firestore.FieldValue.serverTimestamp();   // student Tests list is ordered newest-activated first (rides this existing write)
            await db.collection(COL.tests).doc(t.id).update(upd);
            toast(t.active===false ? 'Activated' : 'Deactivated');
          }catch(e){ console.error(e); toast('Could not update — check your connection.'); b.disabled = false; }
        }
      }
      listBox.appendChild(card);
    });
  }

  $('#ptSearch', searchWrap).addEventListener('input', refresh);
  selRow.addEventListener('change', ()=>{ ADMIN_CONTENT_BATCH = $('#ptBatch', selRow).value; refresh(); });
  selRow2.addEventListener('change', refresh);
  $('#ptClear', toolbar).addEventListener('click', clearFilters);

  more.onclick = needFull;
  const changed = ()=>{ page = 0; if(!getTests()) needFull(); };
  filterWrap.addEventListener('input', changed, true);
  filterWrap.addEventListener('change', changed, true);
  let clean = false; try{ clean = localStorage.getItem('tms:examSafe') === '1'; }catch(e){}
  if(getTests()) refresh();
  else if(!clean || ADMIN_CONTENT_BATCH) needFull();   // answer-exposure check, or a batch filter carried over
  else loadPage();
  refresh.stop = stop;
  return refresh;
}

/* ---------- 2.C Central Results — a batch/subject/title-filtered test picker, then the SAME
   loadTestResultsGroups()/renderTestResultGroups() the per-test Results button uses, so results
   are never fetched or stored twice. Batch/Subject filter WHICH TEST'S results you're looking at
   (attempts/results docs don't carry batchId themselves); Student name filters the loaded groups
   client-side once a test is picked — no per-keystroke query. ---------- */
function drawResultsSection(container, getTests){
  const searchWrap = el(`<div class="search-input-wrap"><span class="si">${icon('search',15)}</span><input type="text" id="rsSearch" placeholder="Search tests by title..."></div>`);
  container.appendChild(searchWrap);

  const selRow = el(`<div class="asg-filters">
    <select id="rsBatch"><option value="">All Batches</option></select>
    <select id="rsSubject"><option value="">All Subjects</option></select>
  </div>`);
  container.appendChild(selRow);

  const toolbar = el(`<div class="filter-toolbar"><div class="count" id="rsCount"></div><button class="btn-sm btn-ghost" type="button" id="rsClear">✕ Clear Filters</button></div>`);
  container.appendChild(toolbar);

  const pickerBox = el(`<div id="rsPicker"></div>`);
  container.appendChild(pickerBox);
  let selectedTestId = null;

  function populateSelects(tests){
    const batchSel = $('#rsBatch', selRow), curB = batchSel.value;
    const batches = uniqueBatchesFromTests(tests);
    batchSel.innerHTML = '<option value="">All Batches</option>' + batches.map(b=>`<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('');
    if(batches.some(b=>b.id===curB)) batchSel.value = curB;

    const subjSel = $('#rsSubject', selRow), curS = subjSel.value;
    const pickB = $('#rsBatch', selRow).value;
    const subjects = uniqueSubjects(tests.filter(t=> !pickB || t.batchId === pickB));
    subjSel.innerHTML = '<option value="">All Subjects</option>' + subjects.map(s=>`<option value="${esc(s.key)}">${esc(s.label)}</option>`).join('');
    if(subjects.some(s=>s.key===curS)) subjSel.value = curS;
  }

  function refresh(){
    const tests = getTests();
    populateSelects(tests);
    const q = ($('#rsSearch',searchWrap).value||'').trim().toLowerCase();
    const batchId = $('#rsBatch',selRow).value;
    const subjKey = $('#rsSubject',selRow).value;
    let filtered = tests.filter(t=>{
      if(batchId && (t.batchId||'') !== batchId) return false;
      if(subjKey && normalizeSubjectKey(t.subject) !== subjKey) return false;
      if(q && !(t.title||'').toLowerCase().includes(q)) return false;
      return true;
    });
    filtered.sort((a,b)=> (tsToMs(b.createdAt)||0) - (tsToMs(a.createdAt)||0));
    $('#rsCount', toolbar).textContent = tests.length ? (filtered.length + ' of ' + tests.length + ' test' + (tests.length===1?'':'s')) : '';

    pickerBox.innerHTML = '';
    if(!tests.length){ pickerBox.appendChild(el(`<div class="empty-state">No published tests exist yet.</div>`)); return; }
    if(!filtered.length){
      const es = el(`<div class="empty-state">No tests match your filters.</div>`);
      const btn = el(`<button class="btn btn-ghost" style="max-width:200px;margin:12px auto 0">✕ Clear Filters</button>`);
      btn.addEventListener('click', clearFilters);
      es.appendChild(btn);
      pickerBox.appendChild(es);
      return;
    }
    filtered.forEach(t=>{
      const km = TEST_KIND_META[testKind(t)];
      const row = el(`<div class="item-card tap-card" style="cursor:pointer${selectedTestId===t.id?';border-color:var(--accent)':''}">
        <div class="item-title" style="font-size:14px">${esc(t.title)}</div>
        <div class="item-meta">${esc(t.subject||'')}${(t.batchName||t.batch)?' · '+esc(t.batchName||t.batch):''}${testKind(t) === 'regular' ? '' : ' · ' + km.icon + ' ' + km.label}</div>
      </div>`);
      row.addEventListener('click', ()=>{ selectedTestId = t.id; selectTest(t); refresh(); });
      pickerBox.appendChild(row);
    });
  }

  function clearFilters(){
    $('#rsSearch', searchWrap).value = '';
    $('#rsBatch', selRow).value = '';
    $('#rsSubject', selRow).value = '';
    refresh();
  }

  /* Dedicated results screen. It is a body-level .overlay, so the app's Back handler (TMS_NAV) closes it through [data-close]. */
  async function selectTest(t){
    if(document.querySelector('.rs-screen')) return;
    const batchLbl = t.batchId === GENERAL_BATCH_ID ? 'Free Demo' : (t.batchName || t.batch || '');
    const screen = el(`<div class="overlay open rs-screen"><div class="rs-page">
      <header class="rs-head"><button class="btn-sm btn-ghost" type="button" data-close>← Tests</button>
        <div class="rs-title">${esc(t.title)}</div><div class="item-meta">${esc([t.subject, batchLbl].filter(Boolean).join(' · '))}</div></header>
      <div class="rs-body"><div class="spinner"></div></div></div></div>`);
    $('[data-close]', screen).addEventListener('click', ()=>{ screen.remove(); selectedTestId = null; refresh(); });
    document.body.appendChild(screen);
    const pane = $('.rs-body', screen);
    try{ Object.assign(t, await tmsWithKey(t)); }
    catch(e){ console.error(e); pane.innerHTML = '<div class="empty-state">Could not load the answer key.</div>'; return; }
    pane.innerHTML = '';

    const subTabs = el(`<div class="tab-filter">
      <button data-s="students">${icon('users',15,'ic-k')}Student Results</button>
      <button data-s="analytics">${icon('chart',15,'ic-k')}Analytics</button>
    </div>`);
    pane.appendChild(subTabs);
    const subBody = el(`<div></div>`);
    pane.appendChild(subBody);

    let sub = 'students'; // Student Results stays the default — unchanged from before this feature
    let groups = null;

    async function ensureGroups(){
      if(groups) return groups;
      subBody.innerHTML = '<div class="spinner"></div>';
      try{ groups = await loadTestResultsGroups(t.id); }
      catch(e){ console.error(e); subBody.innerHTML = '<div class="empty-state">Could not load results.</div>'; throw e; }
      return groups;
    }

    async function drawStudents(){
      subBody.innerHTML = '';
      const nameWrap = el(`<div class="search-input-wrap"><span class="si">${icon('search',15)}</span><input type="text" id="rsNameFilter" placeholder="Search student name..."></div>`);
      subBody.appendChild(nameWrap);
      const groupsBox = el(`<div><div class="spinner"></div></div>`);
      subBody.appendChild(groupsBox);
      async function load(){
        groupsBox.innerHTML = '<div class="spinner"></div>';
        try{ groups = await loadTestResultsGroups(t.id); }
        catch(e){ console.error(e); groupsBox.innerHTML = '<div class="empty-state">Could not load results.</div>'; return; }
        paint();
      }
      function paint(){
        renderTestResultGroups(groupsBox, t, groups, { nameFilter: $('#rsNameFilter',nameWrap).value, onReload: load });
      }
      $('#rsNameFilter', nameWrap).addEventListener('input', paint);
      if(groups){ paint(); } else { await load(); }
    }

    async function drawAnalytics(){
      subBody.innerHTML = '<div class="spinner"></div>';
      try{ await ensureGroups(); } catch(e){ return; }
      if(sub === 'analytics') renderTestAnalytics(subBody, t, groups);
    }

    function draw(){ if(sub === 'analytics') drawAnalytics(); else drawStudents(); }
    $all('button', subTabs).forEach(b => b.classList.toggle('active', b.dataset.s === sub));
    subTabs.addEventListener('click', e => {
      const b = e.target.closest('button'); if(!b) return;
      sub = b.dataset.s;
      $all('button', subTabs).forEach(x => x.classList.toggle('active', x === b));
      draw();
    });
    draw();
  }

  $('#rsSearch', searchWrap).addEventListener('input', refresh);
  selRow.addEventListener('change', refresh);
  $('#rsClear', toolbar).addEventListener('click', clearFilters);

  refresh();
  return refresh;
}

/* Admin confirmation sheet — exact wording + explicit Cancel / confirm buttons (a stray tap does nothing). */
function adminConfirmSheet(o){
  return new Promise(resolve => {
    const ov = el(`<div class="overlay open" style="align-items:center;z-index:1200"><div class="sheet" style="border-radius:16px;max-width:360px;padding:20px 18px;transform:none">
      <div style="font-size:15px;font-weight:700;line-height:1.4;margin-bottom:10px">${esc(o.title)}</div>
      ${(o.lines||[]).map(l => `<div style="font-size:13px;color:var(--text-muted);line-height:1.5;margin-bottom:8px">${esc(l)}</div>`).join('')}
      ${o.warn ? `<div class="auth-error" style="display:block;margin:10px 0">${esc(o.warn)}</div>` : ''}
      <div style="display:flex;gap:8px;margin-top:14px">
        <button class="btn btn-ghost" type="button" data-no>${esc(o.cancel || 'Cancel')}</button>
        <button class="btn btn-danger" type="button" data-yes>${esc(o.confirm || 'Confirm')}</button>
      </div></div></div>`);
    document.body.appendChild(ov);
    const done = v => { ov.remove(); resolve(v); };
    $('[data-no]', ov).addEventListener('click', () => done(false));
    $('[data-yes]', ov).addEventListener('click', () => done(true));
  });
}

/* Generic "delete this item" confirmation — the standard dialog every plain Delete button
   (Classes/Recorded, Classes/Live Class, Tests/Published Tests, Notes) shows before deleting.
   Built on the exact same adminConfirmSheet component/styling Delete History already uses,
   so nothing new was introduced — just reused with the requested wording. */
function confirmDelete(){
  return adminConfirmSheet({
    title: 'Are you sure you want to delete?',
    lines: ['This action cannot be undone. The selected item will be permanently deleted.'],
    cancel: 'Cancel', confirm: 'Delete'
  });
}

/* Admin-only: remove ONE student's whole attempt history for ONE test — every testAttempts document
   (including an unfinished one) and every testResults document for that student + test. Nothing else:
   not the test definition, not other students, not other tests. Firestore rules only allow admins to delete these. */


/* ---------- Results — shared data + render, used by the central Admin → Tests → Results tab,
   so results are never fetched or rendered by two different code paths. loadTestResultsGroups() does the one-time fetch (no listener — the caller
   decides when to reload, e.g. after Delete History); renderTestResultGroups() paints whatever
   groups it's given into any container, with an optional client-side nameFilter (no new query). ---------- */
async function loadTestResultsGroups(testId){
  const [aSnap, rSnap] = await Promise.all([
    db.collection(COL.testAttempts).where('testId','==',testId).get(),
    db.collection(COL.testResults).where('testId','==',testId).get()
  ]);
  // one group per student: their attempt documents (any status) + pre-Phase-1 result rows
  const groups = new Map();
  const grp = id => { if(!groups.has(id)) groups.set(id, { studentId:id, name:'', attempts:[], legacy:[] }); return groups.get(id); };
  aSnap.forEach(d => { const a = { id:d.id, ...d.data() }; grp(a.studentId).attempts.push(a); });
  rSnap.forEach(d => { const r = d.data(); const g = grp(r.studentId); if(r.studentName) g.name = r.studentName; if(!r.attemptId) g.legacy.push({ id:d.id, ...r }); });
  // a student who only has an unfinished attempt has no result row yet (so no name on file)
  await Promise.all([...groups.values()].filter(g => !g.name).map(async g => {
    try{ const s = await db.collection(COL.students).doc(g.studentId).get(); g.name = s.exists ? (s.data().fullName || '') : ''; }catch(e){}
  }));
  for(const g of groups.values()) for(const a of g.attempts){   // mark anything submitted but not yet marked
    if(a.status === 'completed' && a.score === undefined){ try{ Object.assign(a, await tmsGrade(a.id)); }catch(e){ console.error(e); } }
  }
  return groups;
}

/* Batch-specific test analytics — computed ENTIRELY in memory from the exact same `groups` data
   loadTestResultsGroups() already fetched for the Student Results list above (one test = one
   Firestore query pair, reused for both views; this function issues zero further reads). A test
   already belongs to exactly one batch (or the existing General Demo convention), so selecting a
   test already IS selecting its batch — there is no separate per-student batch lookup here, and
   none is added. */
function computeTestAnalytics(t, groups){
  const def = getTestDef(t);
  const N = def.engine ? def.questions.length : 0;
  const qStats = Array.from({length:N}, () => ({ correct:0, wrong:0, unans:0, timeSum:0, timeCount:0 }));
  let submitted = 0, inProgress = 0;
  const scores = [], pcts = [], totalTimes = [];

  groups.forEach(g => {
    g.attempts.forEach(a => {
      if(a.status === 'completed'){
        submitted++;
        scores.push(Number(a.score) || 0);
        if(Number(a.total) > 0) pcts.push((Number(a.score)/Number(a.total)) * 100);
        const atTime = attemptTotalTime(a);
        if(atTime != null) totalTimes.push(atTime);
        if(def.engine && Array.isArray(a.answers)){
          // answers are matched to the CURRENT questions by id (resolveAnswers), so a corrected key / moved option / deleted question is counted correctly
          resolveAnswers(def, a.answers).forEach((r, qi) => {
            if(!r.doc) return;
            const q = def.questions[qi];
            if(r.sel == null) qStats[qi].unans++;
            else if(q && r.sel === q.correct) qStats[qi].correct++;
            else qStats[qi].wrong++;
            if(r.doc.timeSpentSeconds != null){ qStats[qi].timeSum += Number(r.doc.timeSpentSeconds) || 0; qStats[qi].timeCount++; }
          });
        }
      } else if(a.status === 'in-progress'){
        inProgress++;
      }
    });
    // Legacy (pre-Phase-1) rows are genuinely submitted results, so they count toward submitted/
    // score stats — but they were never stored with a per-question answers[] breakdown, so they
    // can't contribute to question-wise stats or per-attempt timing. That's a real, honest gap in
    // old data, not something to estimate around.
    g.legacy.forEach(r => {
      submitted++;
      scores.push(Number(r.score) || 0);
      if(Number(r.total) > 0) pcts.push((Number(r.score)/Number(r.total)) * 100);
    });
  });

  const avg = arr => arr.length ? arr.reduce((s,x)=>s+x,0)/arr.length : null;
  return {
    students: groups.size, submitted, inProgress,
    avgScore: avg(scores), avgPct: avg(pcts),
    highScore: scores.length ? Math.max(...scores) : null,
    lowScore: scores.length ? Math.min(...scores) : null,
    avgTotalTime: avg(totalTimes),
    engine: def.engine,
    questions: def.engine ? def.questions.map((q,i) => {
      const s = qStats[i], answered = s.correct + s.wrong + s.unans;
      return {
        index: i,
        preview: (String(q.text||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim() || '(no question text)').slice(0,140),
        correct: s.correct, wrong: s.wrong, unans: s.unans,
        pct: answered ? Math.round((s.correct/answered)*1000)/10 : null,
        avgTime: s.timeCount ? Math.round(s.timeSum/s.timeCount) : null,
        sampleSize: answered
      };
    }) : []
  };
}

/* Compact helpers for the one-line Results row. Short date has a 2-digit year ("14 Oct 26, 18:12"); labels are Main / Re-1 / Re-2. */
function fmtDateShort(ms){
  if(!ms) return '—';
  return new Date(ms).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'2-digit',hour:'2-digit',minute:'2-digit'});   // "14 Oct 26, 18:12"
}
function fmtDMY(ts){ const ms = tsToMs(ts); return ms ? new Date(ms).toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'2-digit'}).replace(/\//g,'.') : ''; }
function stateDot(on){ return `<span class="state-dot${on ? ' on' : ''}">● ${on ? 'Active' : 'Inactive'}</span>`; }
function attemptShortLabel(n){ return n === 1 ? 'Main' : (n >= 2 ? 'Re-' + (n-1) : 'Attempt'); }
/* Deletes ONE attempt (testAttempts/{id}) and its result row (testResults/{id}; same id). Nothing else is touched. Admin-only by the rules. */
async function adminDeleteAttempt(a){
  if(!a || !a.id) throw new Error('Missing attempt');
  const b = db.batch();
  b.delete(db.collection(COL.testAttempts).doc(a.id));
  b.delete(db.collection(COL.testResults).doc(a.id));
  await b.commit();
}

function renderTestResultGroups(box, t, groups, opts){
  opts = opts || {};
  if(!groups.size){ box.innerHTML = '<div class="empty-state">No attempts yet.</div>'; return; }
  const scoreRows = g => g.attempts.filter(a => a.status === 'completed').concat(g.legacy);
  const best = g => scoreRows(g).reduce((m,r) => Math.max(m, Number(r.score) || 0), -Infinity);
  let list = [...groups.values()];
  if(opts.nameFilter){
    const q = opts.nameFilter.trim().toLowerCase();
    if(q) list = list.filter(g => (g.name||'').toLowerCase().includes(q));
  }
  list.sort((a,b) => best(b) - best(a));
  box.innerHTML = '';
  if(!list.length){ box.innerHTML = '<div class="empty-state">No students match your search.</div>'; return; }
  list.forEach((g, i) => {
    g.attempts.sort((a,b) => (a.attemptNumber||0) - (b.attemptNumber||0));
    const done = scoreRows(g), b = best(g), inprog = g.attempts.some(a => a.status === 'in-progress');
    const bestTxt = done.length ? `best ${fmtMarks(b)}/${fmtMarks(done.find(r => (Number(r.score)||0) === b).total)}` : 'no submitted attempt';
    const card = el(`<div class="card" style="padding:12px;margin-bottom:10px">
      <div style="min-width:0"><div style="font-weight:700;font-size:13px">#${i+1} ${esc(g.name || 'Student')}</div>
        <div style="font-size:11px;color:var(--text-dim)">${g.attempts.length + g.legacy.length} record${(g.attempts.length + g.legacy.length)===1?'':'s'} · ${esc(bestTxt)}${inprog ? ' · <span style="color:var(--warning)">unfinished attempt</span>' : ''}</div></div>
      <div data-rows style="margin-top:6px"></div></div>`);
    const rows = $('[data-rows]', card);
    // ONE compact line per attempt: label · date/time · time taken · score · Review · delete. (.rr* rules live in styles.css)
    const rowHTML = (label, date, time, score, review, mark) => `<div class="rr${time ? '' : ' rr-nt'}"><span class="rr-l">${esc(label)}${mark ? '<span class="rr-c" title="Result corrected">✎</span>' : ''}</span><span class="rr-d">${date}</span>${time ? `<span class="rr-t">${time}</span>` : ''}<span class="rr-s">${score}</span><span class="rr-a">${review ? '<button class="btn-sm btn-ghost rr-btn" type="button" data-rv>View</button>' : ''}<button class="btn-sm btn-ghost rr-del" type="button" data-rdel aria-label="Delete this attempt">${icon('trash',14)}</button></span></div>`;
    // per-attempt delete (replaces the old per-student "Delete History"): in-app confirm, then removes ONLY this attempt + its result row
    const wireDelete = (node, what, warn, run) => $('[data-rdel]', node).addEventListener('click', async ev => {
      const btn = ev.currentTarget;
      const ok = await adminConfirmSheet({
        title: 'Delete this attempt?',
        lines: [ `${g.name || 'This student'} · ${t.title || 'this test'}`, what, 'This permanently removes this attempt and its result. The student gets that attempt slot back.' ],
        warn: warn || '', cancel: 'Cancel', confirm: 'Delete'
      });
      if(!ok) return;
      btn.disabled = true;
      try{
        await run();
        toast('Attempt deleted');
        if(opts.onReload) await opts.onReload();
      }catch(e){
        console.error(e); toast('Could not delete — check your connection or permissions.'); btn.disabled = false;
      }
    });
    g.attempts.forEach(a => {
      let node;
      const lbl = attemptShortLabel(a.attemptNumber);
      if(a.status === 'completed'){
        const pct = (Number(a.total) > 0) ? Math.round((Number(a.score)/Number(a.total))*1000)/10 : null;
        const atTime = attemptTotalTime(a);
        node = el(rowHTML(lbl,
          esc(fmtDateShort(tsToMs(a.submittedAt))),
          atTime!=null ? icon('clock',22)+esc(fmtDurA(atTime)) : '',
          `${esc(fmtMarks(a.score))}/${esc(fmtMarks(a.total))}${pct!=null ? '<span class="rr-p"> ('+pct+'%)</span>' : ''}`, true, Array.isArray(a.correctionIds) && a.correctionIds.length > 0));
        $('[data-rv]', node).addEventListener('click', () => {
          const def = getTestDef(t);
          if(!def.engine){ toast('Review isn\u2019t available for this test.'); return; }
          openAttemptReview(t, def, attemptToView(a, def, { studentName: g.name }), { admin:true });
        });
        wireDelete(node, `${attemptLabel(a.attemptNumber)} · ${fmtMarks(a.score)}/${fmtMarks(a.total)}`, '', () => adminDeleteAttempt(a));
      } else {
        node = el(rowHTML(lbl, `<span style="color:var(--warning)">In progress</span> · started ${esc(fmtDateShort(tsToMs(a.startedAt)))}`, '', '—', false));
        wireDelete(node, `${attemptLabel(a.attemptNumber)} · unfinished`, 'This attempt is unfinished. Deleting it means it can no longer be resumed.', () => adminDeleteAttempt(a));
      }
      rows.appendChild(node);
      if(a.lateSeconds > 0) rows.appendChild(el(`<div class="rr-late">Received ${Math.max(1, Math.round(a.lateSeconds/60))} min after the time limit</div>`));
    });
    g.legacy.forEach(r => {
      const node = el(rowHTML('Old', esc(fmtDateShort(tsToMs(r.submittedAt))), '', `${esc(fmtMarks(r.score))}/${esc(fmtMarks(r.total))}`, false));
      wireDelete(node, `Earlier result · ${fmtMarks(r.score)}/${fmtMarks(r.total)}`, '', () => db.collection(COL.testResults).doc(r.id).delete());
      rows.appendChild(node);
    });
    box.appendChild(card);
  });
}

/* Renders the batch-scoped Test Overview + Question-wise analytics computed by
   computeTestAnalytics() above. Pure display — this function issues no Firestore calls itself;
   `groups` is exactly the data the Student Results view already loaded for this one test. */
function renderTestAnalytics(box, t, groups){
  const a = computeTestAnalytics(t, groups);
  const batchLbl = t.batchId === GENERAL_BATCH_ID ? 'Free Demo' : (t.batchName || t.batch || '—');
  const stat = (label, value) => `<div class="stat-tile"><div class="stat-val">${esc(String(value))}</div><div class="stat-lbl">${esc(label)}</div></div>`;

  let html = `<div class="item-meta" style="margin-bottom:10px">Batch: <b>${esc(batchLbl)}</b></div><div class="stat-grid">`;
  html += stat('Students attempted', a.students);
  html += stat('Submitted attempts', a.submitted);
  html += stat('In progress', a.inProgress);
  html += stat('Average score', a.avgScore != null ? fmtMarks(a.avgScore) : '—');
  html += stat('Average %', a.avgPct != null ? (Math.round(a.avgPct*10)/10)+'%' : '—');
  html += stat('Highest score', a.highScore != null ? fmtMarks(a.highScore) : '—');
  html += stat('Lowest score', a.lowScore != null ? fmtMarks(a.lowScore) : '—');
  html += stat('Avg. active time', a.avgTotalTime != null ? fmtDurA(a.avgTotalTime) : 'No timing data');
  html += '</div>';

  // Score spread: each student's best submitted %, from the data already loaded.
  const bands = [0,0,0,0,0];
  groups.forEach(g => {
    const p = g.attempts.filter(x => x.status === 'completed').concat(g.legacy).filter(r => Number(r.total) > 0).map(r => Number(r.score) / Number(r.total) * 100);
    if(p.length) bands[Math.max(0, Math.min(4, Math.floor(Math.max(...p) / 20)))]++;
  });
  const top = Math.max(...bands);
  if(top) html += '<div class="card-title" style="margin-top:14px;font-size:13px">Students by best score</div><div class="rs-dist">' +
    bands.map((n,i) => `<div><b>${n}</b><i style="height:${n / top * 48}px"></i><span>${i*20}–${i*20+20}%</span></div>`).join('') + '</div>';

  if(!a.submitted){
    box.innerHTML = html + '<div class="empty-state" style="margin-top:14px">No submitted attempts yet for this test.</div>';
    return;
  }
  if(!a.engine){
    box.innerHTML = html + '<div class="empty-state" style="margin-top:14px">Question-wise analytics isn\u2019t available for this test — it was saved in the older format without structured questions.</div>';
    return;
  }

  const answered = a.questions.filter(q => q.sampleSize > 0);
  const toughest = answered.slice().sort((x,y) => x.pct - y.pct).slice(0,3);
  if(toughest.length){
    html += "<div class=\"card-title\" style=\"margin-top:16px;font-size:13px\">"+icon('alert',15,'ic-k')+"Toughest questions</div>";
    html += '<div class="item-meta" style="margin-bottom:8px">Lowest correct-answer rate first</div>';
    toughest.forEach(q => { html += `<div class="item-meta">Q${q.index+1} — ${q.pct}% correct (${q.sampleSize} answered)</div>`; });
  }

  html += `<details class="rs-more"><summary>Question-wise breakdown (${a.questions.length})</summary>`;
  a.questions.forEach(q => {
    const low = q.pct != null && q.pct < 50;
    html += `<div class="q-stat-card">
      <div class="q-stat-head">
        <div class="q-stat-num">Q${q.index+1}${low ? " <span class=\"q-stat-flag\">"+icon('alert',15,'ic-k')+"Frequently missed</span>" : ''}</div>
        <div class="q-stat-pct">${q.pct != null ? q.pct+'% correct' : 'No answers yet'}</div>
      </div>
      <div class="q-stat-preview">${esc(q.preview)}</div>
      <div class="q-stat-bar"><div class="q-stat-bar-fill" style="width:${q.pct != null ? q.pct : 0}%"></div></div>
      <div class="item-meta">✓ ${q.correct} correct · ✗ ${q.wrong} wrong · — ${q.unans} unanswered${q.avgTime != null ? ' · avg '+fmtDurA(q.avgTime) : ' · No timing data'}</div>
    </div>`;
  });

  box.innerHTML = html + '</details>';
}


/* ---- per-question timer (Live / Regular tests only; Practice never has it) ----
   One shared number of seconds for every question. When the switch is on, the "Duration" field swaps to "Seconds per question"
   (both fields live in the same grid cell, so the layout does not jump) and the overall duration is stored as 0 / not used.
   Student side: local only (see tms-player.js); the only stored value is tests/{id}.perQuestionSeconds, written by the normal publish. */
const PQ_DEFAULT_SEC = 30, PQ_MIN_SEC = 10, PQ_MAX_SEC = 600;
function pqSecFieldHtml(p, sec, disabled){
  return `<div class="field" id="${p}PqSecField" style="display:none"><label>Seconds per question</label><input type="number" id="${p}PqSec" value="${esc(sec)}" min="${PQ_MIN_SEC}" max="${PQ_MAX_SEC}" step="5" ${disabled?'disabled':''}></div>`;
}
function pqToggleHtml(p, on, disabled){
  return `<div class="pq-row" id="${p}PqRow"><label class="pq-label" for="${p}Pq">${icon('clock',15,'ic-k')}Per-question timer</label><label class="pq-switch"><input type="checkbox" id="${p}Pq" ${on?'checked':''} ${disabled?'disabled':''}><span></span></label></div>
    <div class="pq-hint" id="${p}PqHint" style="display:none">Every question gets its own countdown and moves on by itself. No going back and no question palette; the overall Duration is not used.</div>`;
}
function wirePerQuestion(root, p, typeSel){
  const sw = $('#'+p+'Pq', root), durField = $('#'+(p === 'm' ? 'mDuration' : p === 'tg' ? 'tgDuration' : 'eDuration'), root).closest('.field'),
        secField = $('#'+p+'PqSecField', root), row = $('#'+p+'PqRow', root), hint = $('#'+p+'PqHint', root);
  const sync = ()=>{
    const practice = typeSel.value === 'practice', on = sw.checked && !practice;
    row.style.display = practice ? 'none' : '';
    durField.style.display = on ? 'none' : '';
    secField.style.display = on ? '' : 'none';
    hint.style.display = on ? '' : 'none';
  };
  sw.addEventListener('change', sync); typeSel.addEventListener('change', sync); sync();
}
/* "Students can Save as PDF" switch (tests/{id}.allowPdf). OFF by default; only `allowPdf === true` shows the Save as PDF button in the
   STUDENT's review (admins always see it). Display-only, so it stays editable even after attempts exist. Same switch styling as the per-question timer. */
/* Double-tap guard for publish/save buttons: ignores taps while the previous one is still running (a fast double tap used to publish two copies),
   and disables the button meanwhile. Re-enables afterwards (also when the handler returned early on a validation error). */
function onceBusy(btn, fn){
  let busy = false;
  btn.addEventListener('click', async ev => {
    if(busy) return;
    busy = true; btn.disabled = true;
    try{ await fn(ev); } finally { busy = false; btn.disabled = false; }
  });
}
function pdfToggleHtml(p, on){
  return `<div class="pq-row" id="${p}PdfRow"><label class="pq-label" for="${p}Pdf">${icon('file',15,'ic-k')}Students can Save as PDF</label><label class="pq-switch"><input type="checkbox" id="${p}Pdf" ${on?'checked':''}><span></span></label></div>`;
}
/* "Shuffle questions" switch (tests/{id}.shuffleQuestions, Category 3). OFF by default; ON = every attempt shows the questions in its own random order
   (options are never shuffled). Disabled once the test has attempts. */
function shuffleToggleHtml(p, on, disabled){
  return `<div class="pq-row" id="${p}ShuffleRow"><label class="pq-label" for="${p}Shuffle">${icon('refresh',15,'ic-k')}Shuffle questions</label><label class="pq-switch"><input type="checkbox" id="${p}Shuffle" ${on?'checked':''} ${disabled?'disabled':''}><span></span></label></div>`;
}
function readPerQuestion(root, p, type){
  const on = $('#'+p+'Pq', root).checked && type !== 'practice';
  const raw = $('#'+p+'PqSec', root).value;
  return { on, raw, sec: on ? Math.round(Number(raw)) : 0 };
}

function drawManualBuilder(body, onPublished){
  let questions = [];
  body.appendChild(el(`<div>
    <div class="card compact-fields">
      <div class="card-title">${icon('clipboard',15,'ic-k')}Test details</div>
      <div class="field"><label>Title</label><input id="mTitle" placeholder="Full Test - 01"></div>
      <div class="row2">
        <div class="field"><label>Subject</label><input id="mSubject" placeholder="Physics"></div>
        <div class="field"><label>Batch</label><select id="mBatch"><option value="">Select batch...</option></select></div>
      </div>
      <div class="row2">
        <div class="field"><label>Type</label><select id="mType"><option value="live">Live</option><option value="selfpaced">Regular</option><option value="practice" selected>Practice (no timer)</option></select></div>
        <div class="field"><label>Duration (mins, 0 = no timer)</label><input type="number" id="mDuration" value="30"></div>
        ${pqSecFieldHtml('m', PQ_DEFAULT_SEC, false)}
      </div>
      ${pqToggleHtml('m', false, false)}
      ${pdfToggleHtml('m', false)}
      ${shuffleToggleHtml('m', false, false)}
      <div class="row2" id="mLiveBox" style="display:none">
        <div class="field"><label>Live starts (date &amp; time)</label><input type="datetime-local" id="mLiveStart"></div>
        <div class="field"><label>Live ends (date &amp; time)</label><input type="datetime-local" id="mLiveEnd"></div>
      </div>
      <div class="row2">
        <div class="field"><label>Correct marks</label><input type="number" id="mCorrect" value="1"></div>
        <div class="field"><label>Wrong marks</label><input type="number" id="mWrong" value="0"></div>
      </div>
      <div class="field"><label>Answer button layout (applies to the whole test)</label>
        <select id="mLayout">
          <option value="grid2x2">2 × 2 grid</option>
          <option value="horizontal">Horizontal (A B C D in a row)</option>
          <option value="vertical" selected>Vertical (stacked)</option>
        </select>
      </div>
    </div>
    <div class="card">
      <div class="card-title">${icon('clipboard',15,'ic-k')}Questions <span id="qCountLbl" style="color:var(--text-dim);font-weight:400;font-size:11px">(0 added)</span></div>
      <div id="mQList"></div>
      <div class="field"><label>Question text (optional) — supports $LaTeX$, &lt;img src="..."&gt;, raw &lt;svg&gt;</label>
        <textarea id="mQText" placeholder="Leave blank if the image below already contains the full question."></textarea>
      </div>
      <div class="field"><label>Question image URL (optional — Google Drive share links supported)</label>
        <input id="mQImage" placeholder="https://drive.google.com/file/d/.../view"><input type="file" accept="image/*" data-up="mQImage" style="margin-top:6px">
        <img id="mQImagePreview" style="display:none;max-width:100%;max-height:160px;border-radius:8px;margin-top:8px" onload="this.style.display='block'" onerror="this.style.display='none'">
      </div>
      <div class="row2">
        <div class="field"><label>Option A (optional)</label><input id="mOptA"></div>
        <div class="field"><label>Option B (optional)</label><input id="mOptB"></div>
      </div>
      <div class="row2">
        <div class="field"><label>Option C (optional)</label><input id="mOptC"></div>
        <div class="field"><label>Option D (optional)</label><input id="mOptD"></div>
      </div>
      <div class="field hint" style="margin-top:-4px;margin-bottom:10px">Leave all four blank if the options are already shown inside the question image — students will still see tappable A/B/C/D buttons.</div>
      <div class="field"><label>Correct option</label><select id="mCorrectOpt"><option value="" selected>Select correct option…</option><option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select></div>
      <div class="field"><label>Explanation text (optional, shown after submit)</label><textarea id="mExplainText" placeholder="Why this is the correct answer..."></textarea></div>
      <div class="field"><label>Explanation image URL (optional)</label>
        <input id="mExplainImage" placeholder="https://drive.google.com/file/d/.../view"><input type="file" accept="image/*" data-up="mExplainImage" style="margin-top:6px">
        <img id="mExplainImagePreview" style="display:none;max-width:100%;max-height:160px;border-radius:8px;margin-top:8px" onload="this.style.display='block'" onerror="this.style.display='none'">
      </div>
      <button class="btn btn-ghost" id="addQ">+ Add question</button>
      <button class="btn btn-ghost" id="mCancelEdit" style="display:none">Cancel edit</button>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn btn-ghost" id="previewManual">${icon('eye',15,'ic-k')}Preview</button>
      <button class="btn btn-primary" id="publishManual">${icon('upload',15,'ic-k')}Generate &amp; publish test</button>
    </div>
  </div>`));
  $('#mType',body).addEventListener('change', ()=>{ $('#mLiveBox',body).style.display = $('#mType',body).value==='live' ? '' : 'none'; });
  wirePerQuestion(body, 'm', $('#mType',body));
  loadActiveBatchesInto($('#mBatch', body));

  // Live admin-side preview for pasted image URLs — reuses the same
  // resolveImageUrl() Drive-link resolver already used by banners/notes,
  // so a Drive share link previews correctly here too.
  function wireImagePreview(inputId, imgId){
    const input = $('#'+inputId, body), img = $('#'+imgId, body);
    input.addEventListener('input', ()=>{
      const url = input.value.trim();
      if(!url){ img.style.display='none'; img.removeAttribute('src'); return; }
      img.src = resolveImageUrl(url);
    });
  }
  wireImagePreview('mQImage','mQImagePreview');
  wireImagePreview('mExplainImage','mExplainImagePreview');

  let editingIndex = null;   // index of the question loaded into the form for editing (null = the form adds a NEW question)
  function clearStaging(){
    $('#mQText',body).value=''; $('#mQImage',body).value='';
    $('#mOptA',body).value=''; $('#mOptB',body).value=''; $('#mOptC',body).value=''; $('#mOptD',body).value='';
    $('#mCorrectOpt',body).value='';
    $('#mExplainText',body).value=''; $('#mExplainImage',body).value='';
    ['mQImagePreview','mExplainImagePreview'].forEach(id => { const im = $('#'+id,body); im.style.display='none'; im.removeAttribute('src'); });   // drop src too: a still-loading image would otherwise fire onload and re-appear in the NEXT question
    editingIndex = null;
    $('#addQ',body).textContent = '+ Add question';
    $('#mCancelEdit',body).style.display = 'none';
  }
  function refreshQList(){
    $('#qCountLbl',body).textContent = '('+questions.length+' added)';
    const box = $('#mQList',body); box.innerHTML='';
    questions.forEach((q,i)=>{
      const label = q.text ? (q.text.slice(0,40)+(q.text.length>40?'…':'')) : (q.imageUrl ? '[Image question]' : '[Untitled question]');
      const row = el(`<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid var(--border-soft);font-size:12px">
        <span>Q${i+1}. ${esc(label)}${q.imageUrl?icon('image',22):''}</span>
        <span style="display:flex;gap:4px;flex-shrink:0">
          <button class="btn-sm btn-ghost" type="button" data-edit aria-label="Edit question">${icon('edit',14)}</button>
          <button class="btn-sm btn-danger" type="button" data-del aria-label="Remove question">${icon('trash',14)}</button>
        </span></div>`);
      $('[data-del]',row).addEventListener('click', ()=>{
        questions.splice(i,1);
        if(editingIndex === i) clearStaging(); else if(editingIndex != null && editingIndex > i) editingIndex--;
        refreshQList();
      });
      $('[data-edit]',row).addEventListener('click', ()=>{
        editingIndex = i;
        $('#mQText',body).value = q.text||''; $('#mQImage',body).value = q.imageUrl||'';
        $('#mOptA',body).value = q.options?.[0]||''; $('#mOptB',body).value = q.options?.[1]||'';
        $('#mOptC',body).value = q.options?.[2]||''; $('#mOptD',body).value = q.options?.[3]||'';
        $('#mCorrectOpt',body).value = String(q.correct ?? 0);
        $('#mExplainText',body).value = q.explainText||''; $('#mExplainImage',body).value = q.explainImageUrl||'';
        const qp = $('#mQImagePreview',body), ep = $('#mExplainImagePreview',body);
        qp.style.display = q.imageUrl ? 'block':'none'; if(q.imageUrl) qp.src = resolveImageUrl(q.imageUrl); else qp.removeAttribute('src');
        ep.style.display = q.explainImageUrl ? 'block':'none'; if(q.explainImageUrl) ep.src = resolveImageUrl(q.explainImageUrl); else ep.removeAttribute('src');
        $('#addQ',body).textContent = 'Update Q'+(i+1);
        $('#mCancelEdit',body).style.display = '';
        $('#mQText',body).scrollIntoView({ block:'center' });
      });
      box.appendChild(row);
    });
  }
  $('#mCancelEdit',body).addEventListener('click', clearStaging);
  $('#addQ',body).addEventListener('click', ()=>{
    const text = $('#mQText',body).value.trim();
    const imageUrlRaw = $('#mQImage',body).value.trim();
    const imageUrl = imageUrlRaw ? resolveImageUrl(imageUrlRaw) : '';
    if(!text && !imageUrl){ toast('Add question text or an image — at least one is required'); return; }
    const correctRaw = $('#mCorrectOpt',body).value;
    if(correctRaw === ''){ toast('Select the correct option'); return; }   // no default answer: the admin must choose it
    const options = [$('#mOptA',body).value.trim(), $('#mOptB',body).value.trim(), $('#mOptC',body).value.trim(), $('#mOptD',body).value.trim()];
    const explainImageRaw = $('#mExplainImage',body).value.trim();
    const q = {
      text, imageUrl,
      options,
      correct: parseInt(correctRaw),
      explainText: $('#mExplainText',body).value.trim(),
      explainImageUrl: explainImageRaw ? resolveImageUrl(explainImageRaw) : ''
    };
    const wasEdit = editingIndex != null;
    if(wasEdit) questions[editingIndex] = q; else questions.push(q);
    clearStaging(); refreshQList(); toast(wasEdit ? 'Question updated' : 'Question added');
  });
  $('#previewManual',body).addEventListener('click', ()=>{
    if(!questions.length){ toast('Add at least one question to preview'); return; }
    openTestPreview({
      title: $('#mTitle',body).value.trim(), subject: $('#mSubject',body).value.trim(), questions,
      meta: { correctMark: parseFloat($('#mCorrect',body).value)||0, wrongMark: parseFloat($('#mWrong',body).value)||0,
              duration: readPerQuestion(body,'m',$('#mType',body).value).on ? 0 : (parseInt($('#mDuration',body).value)||0), answerButtonLayout: $('#mLayout',body).value,
              perQuestionSeconds: readPerQuestion(body,'m',$('#mType',body).value).sec }
    });
  });
  onceBusy($('#publishManual',body), async ()=>{
    const title = $('#mTitle',body).value.trim();
    const batchSel = $('#mBatch',body);
    const batchId = batchSel.value;
    const subject = $('#mSubject',body).value.trim();
    const type = $('#mType',body).value;
    const pq = readPerQuestion(body, 'm', type);
    const v = validateTestDraft({ title, subject, batchId, type, questions,
      perQOn: pq.on, perQRaw: pq.raw,
      correctMarkRaw: $('#mCorrect',body).value, wrongMarkRaw: $('#mWrong',body).value, durationRaw: $('#mDuration',body).value,
      liveStartRaw: $('#mLiveStart',body).value, liveEndRaw: $('#mLiveEnd',body).value });
    if(!await confirmDraftIssues(v, 'Publish anyway')) return;
    const batchName = batchId === GENERAL_BATCH_ID ? 'Free Demo' : batchSel.selectedOptions[0].textContent;
    const answerButtonLayout = $('#mLayout',body).value;
    const meta = {
      title, subject,
      correctMark: parseFloat($('#mCorrect',body).value)||0,
      wrongMark: parseFloat($('#mWrong',body).value)||0,
      duration: pq.on ? 0 : (parseInt($('#mDuration',body).value)||0),
      perQuestionSeconds: pq.sec,
      allowPdf: $('#mPdf',body).checked,
      shuffleQuestions: $('#mShuffle',body).checked,
      answerButtonLayout
    };
    const live = readLiveSchedule(type, $('#mLiveStart',body).value, $('#mLiveEnd',body).value);
    if(live.error){ toast(live.error); return; }
    if(!await publishNormalizedTest({ title, subject, batchId, batchName, type, meta, questions, live })) return;
    questions = []; refreshQList(); $('#mTitle',body).value=''; batchSel.value='';
    if(onPublished) onPublished();
  });
}

/* ---------- Phase 2: shared publish path (Manual Builder + Text Generator) ---------- */
function readLiveSchedule(type, sVal, eVal){
  if(type !== 'live') return { start:null, end:null };
  if(!sVal || !eVal) return { error:'Live tests need a start and an end date & time.' };
  const s = new Date(sVal).getTime(), e = new Date(eVal).getTime();
  if(isNaN(s) || isNaN(e)) return { error:'Enter a valid live start and end time.' };
  if(s >= e) return { error:'Live start must be earlier than live end.' };
  return { start:s, end:e };
}
const TEST_MAX_QUESTIONS = 100, TEST_MAX_BYTES = 900000;

/* ---------- Pre-publish validation (shared by Manual Builder, Text Generator, Edit/Duplicate) ----------
   One canonical checker so the three entry points can't drift apart. It only READS the draft —
   nothing is ever silently corrected. Reuses readLiveSchedule() for the Live schedule rules (so
   Practice/Regular never see Live-specific errors) and the same question-validity predicate
   buildTestDef() applies at play time (options array + integer correct 0..3), plus the
   "text or image" rule the builders already enforce when a question is added.
   Returns { errors, warnings }: errors block publishing; warnings can be published past. */
function validateTestDraft(o){
  const errors = [], warnings = [];
  const blank = v => v === '' || v == null;
  if(!String(o.title || '').trim()) errors.push('Enter a test title.');
  if(!o.batchId) errors.push('Select a batch.');
  if(!String(o.subject || '').trim()) warnings.push('No subject entered — subject filters won\u2019t group this test.');

  const c = blank(o.correctMarkRaw) ? NaN : Number(o.correctMarkRaw);
  if(!Number.isFinite(c) || c <= 0) errors.push('Marks per correct answer must be a number greater than 0.');
  if(!blank(o.wrongMarkRaw) && !Number.isFinite(Number(o.wrongMarkRaw))) errors.push('Negative marks must be a number (use 0 for no negative marking).');
  if(o.perQOn){
    const s = Number(o.perQRaw);
    if(!(Number.isFinite(s) && s >= PQ_MIN_SEC && s <= PQ_MAX_SEC)) errors.push('Seconds per question must be a number between ' + PQ_MIN_SEC + ' and ' + PQ_MAX_SEC + '.');
  } else if(!blank(o.durationRaw)){
    const d = Number(o.durationRaw);
    if(!Number.isFinite(d) || d < 0) errors.push('Duration must be 0 (no timer) or a positive number of minutes.');
  }
  if(o.type === 'live'){
    const live = readLiveSchedule('live', o.liveStartRaw, o.liveEndRaw);
    if(live.error) errors.push(live.error);
  }

  const qs = Array.isArray(o.questions) ? o.questions : [];
  if(!qs.length) errors.push('Add at least one question.');
  const L = ['A','B','C','D'];
  qs.forEach((q, i) => {
    const n = 'Q' + (i+1) + ': ';
    if(!q || typeof q !== 'object'){ errors.push(n + 'question data is broken — remove and re-add it.'); return; }
    if(!String(q.text || '').trim() && !String(q.imageUrl || '').trim()) errors.push(n + 'has no question text or image.');
    if(!Array.isArray(q.options) || q.options.length !== 4){ errors.push(n + 'needs four option slots (A–D).'); return; }
    if(!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3){ errors.push(n + 'correct answer is missing or invalid.'); return; }
    // All four blank is allowed on purpose (options shown inside the question image). If ANY
    // option has text, the marked correct one must too — otherwise the key points at nothing.
    const anyOpt = q.options.some(x => String(x || '').trim());
    if(anyOpt && !String(q.options[q.correct] || '').trim()) errors.push(n + 'the marked correct option (' + L[q.correct] + ') is empty.');
  });
  return { errors, warnings };
}
function showValidationErrors(errors){
  return new Promise(resolve => {
    const shown = errors.slice(0, 15);
    const ov = el(`<div class="overlay open" style="align-items:center;z-index:1200"><div class="sheet" style="border-radius:16px;max-width:380px;padding:20px 18px;transform:none;max-height:80vh;overflow-y:auto">
      <div style="font-size:15px;font-weight:700;line-height:1.4;margin-bottom:10px">Fix these before publishing (${errors.length})</div>
      ${shown.map(e => `<div style="font-size:13px;color:var(--danger);line-height:1.5;margin-bottom:6px">• ${esc(e)}</div>`).join('')}
      ${errors.length > shown.length ? `<div style="font-size:12px;color:var(--text-dim)">…and ${errors.length - shown.length} more.</div>` : ''}
      <div style="margin-top:14px"><button class="btn btn-primary" type="button" data-ok>OK</button></div></div></div>`);
    document.body.appendChild(ov);
    $('[data-ok]', ov).addEventListener('click', () => { ov.remove(); resolve(); });
  });
}
/* Runs the validator's result through the UI. Resolves true only if it's OK to go ahead:
   errors always stop it; warnings ask first (reusing the existing confirm sheet). */
async function confirmDraftIssues(v, proceedLabel){
  if(v.errors.length){ await showValidationErrors(v.errors); return false; }
  if(v.warnings.length) return adminConfirmSheet({ title:'Before you continue', lines:v.warnings, cancel:'Go back', confirm: proceedLabel || 'Continue' });
  return true;
}
async function publishNormalizedTest(o){
  const { title, subject, batchId, batchName, type, meta, questions, live } = o;
  // Only definition data is stored, once, as structured questions[] (same field names the engine reads).
  // The player page is built at runtime by buildTestHTML(); no htmlContent blob is saved for new tests.
  // every new test doc (also Copy / Duplicate) gets FRESH question + option ids; ids carried by a source question are ignored
  const stored = questions.map(q => Object.assign({ text:q.text, imageUrl:q.imageUrl, options:q.options, correct:q.correct, explainText:q.explainText, explainImageUrl:q.explainImageUrl }, tmsFreshIds()));
  if(new Blob([JSON.stringify(stored)]).size > TEST_MAX_BYTES){
    toast('This test is too large to store safely (about 900 KB limit). Shorten the text or remove images, or split it into two tests. Nothing was saved.');
    return false;
  }
  const docData = {
    active: false,   // every newly published test (and Copy) starts INACTIVE (hidden from students) until Admin presses Activate
    title, subject, batchId, batchName, type,
    duration: meta.duration, questionCount: questions.length, answerButtonLayout: meta.answerButtonLayout,
    marksPerQuestion: meta.correctMark,
    negativeMarksPerQuestion: Math.max(0, -meta.wrongMark),
    totalMarks: Math.round(questions.length * meta.correctMark * 100) / 100,
    durationMinutes: meta.duration,
    ...(meta.perQuestionSeconds > 0 ? { perQuestionSeconds: meta.perQuestionSeconds } : {}),
    allowPdf: meta.allowPdf === true,
    shuffleQuestions: meta.shuffleQuestions === true,
    questions: stored, source: o.source || 'manual',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  if(live && live.start != null){
    docData.liveStartAt = firebase.firestore.Timestamp.fromMillis(live.start);
    docData.liveEndAt = firebase.firestore.Timestamp.fromMillis(live.end);
  }
  const ref = db.collection(COL.tests).doc(), wb = db.batch();
  docData.answersReleased = false;
  docData.secure = testKind(docData) !== 'practice';
  if(docData.secure){
    const sp = tmsSplitKey(docData.questions); docData.questions = sp.pub;
    wb.set(ref.collection('private').doc('key'), { items: sp.items });
  }
  wb.set(ref, docData);
  await wb.commit();
  toast('Test published');
  return true;
}

/* ---------- Phase 2: Edit Test + Duplicate Test ----------
   Edit/Duplicate only ever operate on tests that already carry a structured
   top-level questions[] array (the new architecture). Legacy tests — pasted
   HTML, or older Manual Builder tests that only have QUESTIONS embedded in
   htmlContent — get neither button (see renderAdminTests) and are left
   exactly as they are; this app is still pre-production and those documents
   are not worth carrying extra migration/compatibility complexity for. */

function msToLocalInput(ms){
  if(ms == null) return '';
  const d = new Date(ms), pad = n => String(n).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
}

/* A test is in PROTECTED mode while at least one attempt record exists for it (ANY status — an in-progress attempt counts).
   Query only: no flag is stored, so deleting every attempt brings unrestricted editing back. Practice never has attempts
   (nothing is written to testAttempts), so it is never protected. */
async function hasAnyAttempt(testId){
  const snap = await db.collection(COL.testAttempts).where('testId','==',testId).limit(1).get();
  return !snap.empty;
}
/* Fresh stable ids for ONE question: its own id + one id per option slot. */
function tmsFreshIds(){ return { id: tmsMakeId(), oids: [tmsMakeId(), tmsMakeId(), tmsMakeId(), tmsMakeId()] }; }

/* Same field set/shape as publishNormalizedTest, but updates an existing test
   document in place instead of creating one. Only ever called on a test that
   is NOT historically locked, so every field below is safe to overwrite. */
async function updateNormalizedTest(testId, o){
  const { title, subject, batchId, batchName, type, meta, questions, live } = o;
  // ids are PRESERVED (a question without ids gets fresh ones). This path only runs while the test has no attempts.
  const stored = questions.map(q => {
    const ids = (typeof q.id === 'string' && q.id && Array.isArray(q.oids) && q.oids.length === 4) ? { id:q.id, oids:q.oids } : tmsFreshIds();
    return Object.assign({ text:q.text, imageUrl:q.imageUrl, options:q.options, correct:q.correct, explainText:q.explainText, explainImageUrl:q.explainImageUrl }, ids);
  });
  if(new Blob([JSON.stringify(stored)]).size > TEST_MAX_BYTES){
    toast('This test is too large to store safely (about 900 KB limit). Shorten the text or remove images, or split it into two tests. Nothing was saved.');
    return false;
  }
  const docData = {
    title, subject, batchId, batchName, type,
    duration: meta.duration, questionCount: questions.length, answerButtonLayout: meta.answerButtonLayout,
    marksPerQuestion: meta.correctMark,
    negativeMarksPerQuestion: Math.max(0, -meta.wrongMark),
    totalMarks: Math.round(questions.length * meta.correctMark * 100) / 100,
    durationMinutes: meta.duration,
    perQuestionSeconds: meta.perQuestionSeconds > 0 ? meta.perQuestionSeconds : firebase.firestore.FieldValue.delete(),
    allowPdf: meta.allowPdf === true,
    shuffleQuestions: meta.shuffleQuestions === true,
    questions: stored,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  docData.liveStartAt = (live && live.start != null) ? firebase.firestore.Timestamp.fromMillis(live.start) : firebase.firestore.FieldValue.delete();
  docData.liveEndAt   = (live && live.end   != null) ? firebase.firestore.Timestamp.fromMillis(live.end)   : firebase.firestore.FieldValue.delete();
  const ref = db.collection(COL.tests).doc(testId), wb = db.batch();
  docData.answersReleased = false;
  docData.secure = testKind(docData) !== 'practice';
  if(docData.secure){
    const sp = tmsSplitKey(docData.questions); docData.questions = sp.pub;
    wb.set(tmsKeyRef(testId), { items: sp.items });
  } else wb.delete(tmsKeyRef(testId));
  docData.htmlContent = firebase.firestore.FieldValue.delete();
  wb.update(ref, docData);
  await wb.commit();
  toast('Test updated');
  return true;
}

/* ====================================================================================================
   TEST CORRECTION SYSTEM (protected editing)
   A published test that has at least one attempt record is PROTECTED. Edits are sorted into
     Category 1 — text-only fixes (title, subject, layout, PDF switch, question wording, explanations, image quality fixes): saved at once;
     Category 2 — anything that changes how answers are judged (key, option text/position, marks, negative marks, deleting a question,
                  an image that changes the question's meaning): preview -> ONE confirmation -> every submitted attempt is recalculated;
     Category 3 — type, duration, timers, schedule, batch, shuffle: disabled while attempts exist (unchanged behaviour).
   Answers are matched by question id + option id (stamped at submit), never by position. The helpers below up to
   buildCorrectionPlan() are PURE (no Firestore) so they can be unit-tested in Node.
   ==================================================================================================== */
const CORR_CHUNK_ATTEMPTS = 9;   // 9 attempts x 2 docs + 1 audit doc = 19 writes; a batched write may do at most 20 rule lookups (admin check = 1)

function tmsNorm(s){ return String(s == null ? '' : s).trim().replace(/\s+/g,' ').toLowerCase().replace(/[.,;:!?]+$/,'').trim(); }
function tmsEditDist(a, b){
  const m = a.length, n = b.length; if(!m) return n; if(!n) return m;
  let prev = []; for(let j = 0; j <= n; j++) prev[j] = j;
  for(let i = 1; i <= m; i++){
    const cur = [i];
    for(let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
/* Drive file id of an image link (share link, lh3 link or ?id=). Same id = same picture, whatever the link style. */
function tmsImageKey(url){
  url = String(url || '').trim(); if(!url) return '';
  const m = url.match(/\/file\/d\/([\w-]+)/) || url.match(/googleusercontent\.com\/d\/([\w-]+)/) || url.match(/[?&]id=([\w-]+)/);
  return m ? m[1] : url;
}

/* oldTest = the stored test doc. draft = { title, subject, answerButtonLayout, allowPdf, marksPerQuestion, negativeMarksPerQuestion,
   questions:[{id,...}], cat3?:{...} }. Questions are matched by id (old tests: the fallback id q<index>).
   Returns { cat1, cat2, cat3Changed, added }; entry = { qNo, qid, field, from, to [, k, fileChanged] }. */
function tmsDiffTest(oldTest, draft){
  const cat1 = [], cat2 = [], cat3Changed = [], added = [];
  const s = v => String(v == null ? '' : v).trim();
  const num = (v, d) => typeof v === 'number' ? v : d;
  if(s(oldTest.title) !== s(draft.title)) cat1.push({ qNo:null, qid:null, field:'title', from:oldTest.title || '', to:draft.title });
  if(s(oldTest.subject) !== s(draft.subject)) cat1.push({ qNo:null, qid:null, field:'subject', from:oldTest.subject || '', to:draft.subject });
  if((oldTest.answerButtonLayout || 'grid2x2') !== (draft.answerButtonLayout || 'grid2x2')) cat1.push({ qNo:null, qid:null, field:'answerButtonLayout', from:oldTest.answerButtonLayout || 'grid2x2', to:draft.answerButtonLayout });
  if((oldTest.allowPdf === true) !== (draft.allowPdf === true)) cat1.push({ qNo:null, qid:null, field:'allowPdf', from:oldTest.allowPdf === true, to:draft.allowPdf === true });
  const m0 = num(oldTest.marksPerQuestion, 1), m1 = num(draft.marksPerQuestion, 1);
  if(m0 !== m1) cat2.push({ qNo:null, qid:null, field:'marksPerQuestion', from:m0, to:m1 });
  const n0 = Math.abs(num(oldTest.negativeMarksPerQuestion, 0)), n1 = Math.abs(num(draft.negativeMarksPerQuestion, 0));
  if(n0 !== n1) cat2.push({ qNo:null, qid:null, field:'negativeMarksPerQuestion', from:n0, to:n1 });
  if(draft.cat3) ['batchId','type','durationMinutes','perQuestionSeconds','shuffleQuestions','liveStartAt','liveEndAt'].forEach(k => {
    if(draft.cat3[k] !== undefined && s(draft.cat3[k]) !== s(oldTest[k])) cat3Changed.push({ field:k, from:oldTest[k], to:draft.cat3[k] });
  });
  const oldQs = oldTest.questions || [], oldIds = oldQs.map((q, i) => qidOf(q, i));
  const byId = {};
  (draft.questions || []).forEach((q, i) => { if(q && q.id && oldIds.indexOf(q.id) >= 0) byId[q.id] = q; else added.push({ qNo:i + 1 }); });
  oldQs.forEach((oq, i) => {
    const qid = oldIds[i], nq = byId[qid], qNo = i + 1;
    if(!nq){ cat2.push({ qNo, qid, field:'deleted', from:oq, to:null }); return; }
    ['text','explainText','explainImageUrl'].forEach(f => { if(s(oq[f]) !== s(nq[f])) cat1.push({ qNo, qid, field:f, from:oq[f] || '', to:nq[f] || '' }); });
    if(s(oq.imageUrl) !== s(nq.imageUrl)) cat1.push({ qNo, qid, field:'imageUrl', from:oq.imageUrl || '', to:nq.imageUrl || '', fileChanged: tmsImageKey(oq.imageUrl) !== tmsImageKey(nq.imageUrl) });
    if(oq.correct !== nq.correct) cat2.push({ qNo, qid, field:'correct', from:oq.correct, to:nq.correct });
    for(let k = 0; k < 4; k++){
      const a = s((oq.options || [])[k]), b = s((nq.options || [])[k]);
      if(a !== b) cat2.push({ qNo, qid, field:'option', k, from:a, to:b });
    }
  });
  return { cat1, cat2, cat3Changed, added };
}

/* Option mapping for ONE question. The system only SUGGESTS (exact text elsewhere = moved; tiny edit in the same slot = same option reworded);
   everything else needs the teacher's choice. Row: { slot, text, from: old slot index | 'new' | null, suggested: 'exact'|'minor'|null, needsChoice, same, blank } */
function tmsMapOptions(oldQ, newQ){
  const pad = a => { const o = (a || []).slice(0, 4).map(x => String(x == null ? '' : x)); while(o.length < 4) o.push(''); return o; };
  const oldO = pad(oldQ.options), newO = pad(newQ.options);
  const oN = oldO.map(tmsNorm), nN = newO.map(tmsNorm);
  const cnt = (arr, v) => arr.filter(x => x === v).length;
  const slots = [];
  for(let k = 0; k < 4; k++){
    const row = { slot:k, text:newO[k].trim(), from:null, suggested:null, needsChoice:false, same:false, blank:false };
    if(newO[k].trim() === oldO[k].trim()){ row.from = k; row.same = true; }
    else if(!nN[k]){ row.from = 'new'; row.blank = true; }   // emptied slot: the old option is retired
    else {
      const cand = []; oN.forEach((v, j) => { if(j !== k && v && v === nN[k]) cand.push(j); });
      if(cand.length === 1 && cnt(nN, nN[k]) === 1 && cnt(oN, nN[k]) === 1){ row.from = cand[0]; row.suggested = 'exact'; }
      else if(oN[k] && tmsEditDist(nN[k], oN[k]) <= Math.max(1, Math.floor(0.2 * Math.max(nN[k].length, oN[k].length))) && cnt(nN, nN[k]) === 1){ row.from = k; row.suggested = 'minor'; }
      else row.needsChoice = true;
    }
    slots.push(row);
  }
  // an old option may be claimed by only ONE new slot — clashing suggestions go back to "needs a choice"
  const claims = {}; slots.forEach(r => { if(typeof r.from === 'number') (claims[r.from] = claims[r.from] || []).push(r); });
  Object.keys(claims).forEach(j => { if(claims[j].length > 1) claims[j].forEach(r => { if(!r.same){ r.from = null; r.suggested = null; r.needsChoice = true; } }); });
  return { slots, changed: slots.some(r => !r.same), oldOptions: oldO };
}
/* choices[k] = old slot index | 'new' (missing = the suggestion). Returns the new option ids and the retired ones. */
function tmsResolveOids(oldOids, slots, choices){
  const used = {}, oids = [];
  slots.forEach(r => { if(r.same) used[r.from] = 1; });   // an unchanged slot always keeps its own option
  slots.forEach((r, k) => {
    if(r.same){ oids.push(oldOids[r.from]); return; }
    let ch = (choices && choices[k] !== undefined && choices[k] !== null) ? choices[k] : r.from;
    if(typeof ch === 'string' && /^\d$/.test(ch)) ch = +ch;
    if(typeof ch === 'number' && ch >= 0 && ch < 4 && !used[ch]){ used[ch] = 1; oids.push(oldOids[ch]); }
    else oids.push(tmsMakeId());
  });
  return { oids, retired: oldOids.filter(o => oids.indexOf(o) < 0) };
}
/* Apply stays disabled until every changed slot has a valid choice and no old option is chosen twice. */
function tmsMapReady(slots, choices){
  const used = {};
  slots.forEach(r => { if(r.same) used[r.from] = 1; });
  for(let k = 0; k < slots.length; k++){
    const r = slots[k]; if(r.same) continue;
    let ch = (choices && choices[k] !== undefined && choices[k] !== null) ? choices[k] : r.from;
    if(typeof ch === 'string' && /^\d$/.test(ch)) ch = +ch;
    if(ch === 'new') continue;
    if(typeof ch !== 'number' || ch < 0 || ch > 3) return false;
    if(used[ch]) return false; used[ch] = 1;
  }
  return true;
}

/* The NEW test object (definition fields) built from the old doc + the teacher's draft + option choices { qid: [choice x4] }.
   Survivors keep their id (old tests: the effective fallback id gets persisted); changed options get their ids from the mapping. */
function tmsBuildNewTest(oldTest, draft, choicesByQid){
  const oldQs = oldTest.questions || [], byOld = {};
  oldQs.forEach((q, i) => { byOld[qidOf(q, i)] = { q, i }; });
  const maps = [], qs = [];
  (draft.questions || []).forEach(dq => {
    const o = byOld[dq.id]; if(!o) throw new Error('Unknown question id ' + dq.id);
    const oldOids = oidsOf(o.q, o.i), mp = tmsMapOptions(o.q, dq);
    let oids = oldOids.slice(), retired = [];
    if(mp.changed){ const r = tmsResolveOids(oldOids, mp.slots, (choicesByQid || {})[dq.id]); oids = r.oids; retired = r.retired; }
    qs.push({ id:dq.id, oids, text:dq.text || '', imageUrl:dq.imageUrl || '', options:(dq.options || []).slice(0, 4), correct:dq.correct,
              explainText:dq.explainText || '', explainImageUrl:dq.explainImageUrl || '' });
    maps.push({ qid:dq.id, qNo:o.i + 1, changed:mp.changed, slots:mp.slots, oldOptions:mp.oldOptions, oldOids, newOids:oids, retired,
                oldCorrectOid: oldOids[o.q.correct], newCorrectOid: oids[dq.correct] });
  });
  const marks = typeof draft.marksPerQuestion === 'number' ? draft.marksPerQuestion : 1;
  const newTest = Object.assign({}, oldTest, {
    title: draft.title, subject: draft.subject, answerButtonLayout: draft.answerButtonLayout, allowPdf: draft.allowPdf === true,
    marksPerQuestion: marks, negativeMarksPerQuestion: Math.abs(draft.negativeMarksPerQuestion || 0),
    questionCount: qs.length, totalMarks: Math.round(qs.length * marks * 100) / 100, questions: qs
  });
  return { newTest, maps };
}

/* Recalculates every submitted attempt against newTest. attempts = [{id,...data}], resultRows = { attemptId: studentName }.
   oldTest may be null (resume: the stored test already holds the new definition). Returns blockers + the list of attempts that must change. */
function buildCorrectionPlan(o){
  const newDef = buildTestDef(o.newTest), oldDef = o.oldTest ? buildTestDef(o.oldTest) : null;
  const rows = o.resultRows || {}, maps = (o.maps || []).filter(m => m.changed);
  const deleted = o.deleted || [];   // [{ qNo, qid, q }]  (old questions that no longer exist)
  const blockers = { inProgress:[], noResult:[], unstamped:[] };
  const items = [], counts = { attempts:0, changed:0, up:0, down:0, same:0, unchanged:0 };
  const impact = { retired:{}, moved:{} };
  const attempts = (o.attempts || []).slice().sort((a, b) => a.id < b.id ? -1 : 1);
  const r2 = x => Math.round(x * 100) / 100;
  // Questions whose RIGHT ANSWER really changed (compares the option ids of the key, so a pure re-ordering is not a key change)
  const oldQs = o.oldTest ? (o.oldTest.questions || []) : [], newQs = o.newTest.questions || [];
  const oldById = {}; oldQs.forEach((q, i) => { oldById[qidOf(q, i)] = { q, oids: oidsOf(q, i) }; });
  const keyChanges = [];
  newQs.forEach((nq, ni) => { const ob = oldById[qidOf(nq, ni)]; if(!ob) return; const no = oidsOf(nq, ni);
    if(ob.oids[ob.q.correct] !== no[nq.correct]) keyChanges.push({ qid:qidOf(nq, ni), newNo:ni + 1, from:ob.q.correct, to:nq.correct, newOids:no }); });
  const marksLines = [];
  if(o.oldTest){
    const m0 = typeof o.oldTest.marksPerQuestion === 'number' ? o.oldTest.marksPerQuestion : 1, m1 = typeof o.newTest.marksPerQuestion === 'number' ? o.newTest.marksPerQuestion : 1;
    const n0 = Math.abs(o.oldTest.negativeMarksPerQuestion || 0), n1 = Math.abs(o.newTest.negativeMarksPerQuestion || 0);
    if(m0 !== m1) marksLines.push('Marks per correct answer: ' + fmtMarks(m0) + ' → ' + fmtMarks(m1));
    if(n0 !== n1) marksLines.push('Negative marks: −' + fmtMarks(n0) + ' → −' + fmtMarks(n1));
  }
  const statusMap = (def, answers) => { const m = {}; resolveAnswers(def, answers).forEach((r, i) => { const q = def.questions[i];
    m[qidOf(q, i)] = r.sel == null ? 'u' : (r.sel === q.correct ? 'c' : 'w'); }); return m; };
  attempts.forEach(a => {
    if(a.status === 'in-progress'){ blockers.inProgress.push({ id:a.id, studentId:a.studentId, name:rows[a.id] || '' }); return; }
    if(a.status !== 'completed') return;
    if(!Object.prototype.hasOwnProperty.call(rows, a.id)){ blockers.noResult.push({ id:a.id, studentId:a.studentId }); return; }
    if(!Array.isArray(a.answers) || !a.answers.some(x => x && x.qid)){ blockers.unstamped.push({ id:a.id, name:rows[a.id] || '' }); return; }
    counts.attempts++;
    const sel = resolveAnswers(newDef, a.answers).map(r => r.sel);
    const res = computeTestResult(newDef, sel);
    const from = { score:a.score, total:a.total, correct:a.correct, wrong:a.wrong, skipped:a.skipped };
    const to = { score:res.score, total:res.total, correct:res.correct, wrong:res.wrong, skipped:res.skipped, questionCount:res.questionCount };
    maps.forEach(m => {
      const d = a.answers.find(x => x && x.qid === m.qid);
      if(!d || !d.oid) return;
      if(m.retired.indexOf(d.oid) >= 0){ const t = impact.retired[m.qid] = impact.retired[m.qid] || {}; t[d.oid] = (t[d.oid] || 0) + 1; }
      else { const oi = m.oldOids.indexOf(d.oid), ni = m.newOids.indexOf(d.oid); if(oi >= 0 && ni >= 0 && oi !== ni){ const t = impact.moved[m.qid] = impact.moved[m.qid] || {}; t[d.oid] = (t[d.oid] || 0) + 1; } }
    });
    const sameTotals = from.score === to.score && from.total === to.total && from.correct === to.correct && from.wrong === to.wrong && from.skipped === to.skipped;
    // a result also counts as changed when the totals are equal but individual questions flipped (e.g. one +1 and one -1 cancel out)
    let flipped = false;
    if(oldDef){ const so = statusMap(oldDef, a.answers), sn = statusMap(newDef, a.answers); Object.keys(sn).forEach(k => { if(so[k] !== undefined && so[k] !== sn[k]) flipped = true; }); }
    const delta = r2((to.score || 0) - (Number(from.score) || 0));
    if(delta > 0) counts.up++; else if(delta < 0) counts.down++; else counts.same++;
    if(sameTotals && !flipped){ counts.unchanged++; return; }
    if(sameTotals) counts.rechecked = (counts.rechecked || 0) + 1;
    const dEff = [];
    if(oldDef) deleted.forEach(dq => {
      const k = oldDef.questions.findIndex((q, i) => qidOf(q, i) === dq.qid); if(k < 0) return;
      const s = resolveAnswers(oldDef, a.answers)[k].sel;
      dEff.push({ qNo:dq.qNo, status: s == null ? 'skipped' : (s === oldDef.questions[k].correct ? 'correct' : 'wrong') });
    });
    counts.changed++;
    // plain-language reasons shown to the student / admin under the correction banner (letters only, no option text)
    const L = CORR_LETTERS, lines = [];
    dEff.forEach(e => lines.push('Q' + e.qNo + ' · removed from the test' + (e.status === 'correct' ? ' (you had answered it correctly)' : e.status === 'wrong' ? ' (you had answered it wrongly)' : ' (you had not answered it)')));
    keyChanges.forEach(k => { const d = a.answers.find(x => x && x.qid === k.qid); if(!d || !d.oid) return; const ni = k.newOids.indexOf(d.oid);
      if(ni >= 0) lines.push('Q' + k.newNo + ' · right answer changed: ' + L[k.from] + ' → ' + L[k.to] + ' (your answer: ' + L[ni] + ')'); });
    maps.forEach(m => { const d = a.answers.find(x => x && x.qid === m.qid); if(!d || !d.oid || m.retired.indexOf(d.oid) < 0) return;
      const nn = newQs.findIndex((q, i) => qidOf(q, i) === m.qid) + 1;
      lines.push('Q' + nn + ' · your option ' + L[m.oldOids.indexOf(d.oid)] + ' was removed, so it is counted as unanswered'); });
    marksLines.forEach(l => lines.push(l));
    if(lines.length > 8){ const n = lines.length - 8; lines.length = 8; lines.push('+ ' + n + ' more change' + (n === 1 ? '' : 's')); }
    items.push({ id:a.id, studentId:a.studentId, name:rows[a.id] || '', attemptNumber:a.attemptNumber || 0, from, to, delta, lines,
                 hasOriginal: a.scoreOriginal !== undefined && a.scoreOriginal !== null, alreadyIds: Array.isArray(a.correctionIds) ? a.correctionIds : [], deletedEffects:dEff });
  });
  const ok = !blockers.inProgress.length && !blockers.noResult.length && !blockers.unstamped.length;
  return { ok, blockers, items, counts, impact, newTotal:newDef.fullMarks, newQuestionCount:newDef.questions.length,
           oldTotal: oldDef ? oldDef.fullMarks : null, oldQuestionCount: oldDef ? oldDef.questions.length : null };
}
function tmsChunk(arr, n){ const out = []; for(let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out; }

/* ---------- Correction: Firestore side (load, apply, resume) ---------- */
async function loadCorrectionData(testId){
  const [aSnap, rSnap] = await Promise.all([
    db.collection(COL.testAttempts).where('testId','==',testId).get(),
    db.collection(COL.testResults).where('testId','==',testId).get()
  ]);
  const attempts = [], resultRows = {};
  aSnap.forEach(d => attempts.push({ id:d.id, ...d.data() }));
  rSnap.forEach(d => { const r = d.data(); if(r.attemptId) resultRows[d.id] = r.studentName || ''; });
  return { attempts, resultRows };
}
function tmsStripForJournal(q){ return q ? { id:q.id || null, oids:q.oids || null, text:q.text || '', imageUrl:q.imageUrl || '', options:q.options || [], correct:q.correct, explainText:q.explainText || '', explainImageUrl:q.explainImageUrl || '' } : null; }
/* Short, flat copy of the change list for the journal (full content of deleted questions is kept separately). */
function tmsJournalChanges(diff, extraCat2){
  const slim = e => { const o = { qNo:e.qNo, qid:e.qid, field:e.field };
    if(e.k !== undefined) o.k = e.k;
    if(e.field === 'deleted'){ o.from = '(question removed)'; o.to = null; } else { o.from = e.from === undefined ? null : e.from; o.to = e.to === undefined ? null : e.to; }
    return o; };
  return { category1: diff.cat1.map(slim), category2: diff.cat2.concat(extraCat2 || []).map(slim) };
}
const tmsFV = () => firebase.firestore.FieldValue;
// Students read these lines, so before release they must not say which option was right.
function tmsHideKeyLines(items){ items.forEach(it=>{ if(it.lines && it.lines.length) it.lines = ['Some questions were re-checked by your teacher.']; }); }
function tmsAttemptFields(item, cid){
  const f = { score:item.to.score, correct:item.to.correct, wrong:item.to.wrong, skipped:item.to.skipped, total:item.to.total, questionCount:item.to.questionCount,
              correctedAt: tmsFV().serverTimestamp(), correctionIds: tmsFV().arrayUnion(cid) };
  if(!item.hasOriginal){ f.scoreOriginal = item.from.score; f.totalOriginal = item.from.total; }   // the ORIGINAL numbers are kept once, on the first correction
  return f;
}
function tmsEntryDoc(seq, chunk){
  return { seq, items: chunk.map(it => ({ a:it.id, s:it.studentId, n:it.name,
    from:{ score:it.from.score, total:it.from.total, correct:it.from.correct, wrong:it.from.wrong, skipped:it.from.skipped },
    to:{ score:it.to.score, total:it.to.total, correct:it.to.correct, wrong:it.to.wrong, skipped:it.to.skipped } })) };
}
/* Writes the attempt + result updates in chunks (<= 19 writes each: attempt+row per student + one audit entry) and reports progress. */
async function tmsRunChunks(cRef, cid, items, firstSeq, onProgress){
  const todo = items.filter(it => it.alreadyIds.indexOf(cid) < 0);   // never applied twice
  let seq = firstSeq, done = items.length - todo.length;
  for(const chunk of tmsChunk(todo, CORR_CHUNK_ATTEMPTS)){
    const b = db.batch();
    chunk.forEach(it => {
      const f = tmsAttemptFields(it, cid);
      // the student can read his own attempt, so the reasons ride on it (no extra write); the result row gets the same numbers
      b.update(db.collection(COL.testAttempts).doc(it.id), Object.assign({}, f, { correctionLog: tmsFV().arrayUnion({ cid, at:Date.now(), lines:(it.lines || []).slice(0, 9) }) }));
      b.update(db.collection(COL.testResults).doc(it.id), f);   // attempt + result row always change together
    });
    b.set(cRef.collection('entries').doc('c' + seq), tmsEntryDoc(seq, chunk));
    await b.commit();
    seq++; done += chunk.length;
    if(onProgress) onProgress(done, items.length);
  }
}
/* ctx = { newTest (definition fields), journal (plain object), expectIds (attempt ids seen by the preview), items }.
   Returns { ok:true, cid } or { ok:false, reason, detail }. Nothing is written to attempts unless every check passes. */
async function applyCorrection(t, ctx, onProgress){
  const tRef = db.collection(COL.tests).doc(t.id), cRef = db.collection(COL.testCorrections).doc(), cid = cRef.id;
  const clearFlag = () => tRef.update({ correctionPending: tmsFV().delete() }).catch(()=>{});
  const fresh = await tRef.get();
  if(!fresh.exists) return { ok:false, reason:'missing' };
  if(fresh.data().correctionPending) return { ok:false, reason:'pending' };
  await tRef.update({ correctionPending: cid });   // 1) flag FIRST: the rules stop new attempts from now on
  try{
    const data = await loadCorrectionData(t.id);   // 2) re-check after the flag (race-proof)
    const ip = data.attempts.filter(a => a.status === 'in-progress');
    const ids = data.attempts.map(a => a.id).sort().join('|');
    if(ip.length){ await clearFlag(); return { ok:false, reason:'inprogress', detail:ip }; }
    if(ids !== ctx.expectIds){ await clearFlag(); return { ok:false, reason:'changed' }; }
    const nf = ctx.newTest, upd = {
      title:nf.title, subject:nf.subject, answerButtonLayout:nf.answerButtonLayout, allowPdf:nf.allowPdf === true,
      marksPerQuestion:nf.marksPerQuestion, negativeMarksPerQuestion:nf.negativeMarksPerQuestion,
      questionCount:nf.questionCount, totalMarks:nf.totalMarks, questions:nf.questions, updatedAt: tmsFV().serverTimestamp()
    };
    const b = db.batch();   // 3) new definition + journal together
    if(fresh.data().secure){
      const sp = tmsSplitKey(nf.questions); upd.questions = sp.pub; b.set(tmsKeyRef(t.id), { items: sp.items });
      if(!fresh.data().answersReleased) tmsHideKeyLines(ctx.items);
    }
    b.update(tRef, upd);
    b.set(cRef, Object.assign({}, ctx.journal, { status:'applying', createdAt: tmsFV().serverTimestamp(), chunkAttempts:CORR_CHUNK_ATTEMPTS }));
    await b.commit();
  }catch(e){ console.error(e); await clearFlag(); throw e; }
  // from here the definition is already new: an interruption is recoverable with resumeCorrection()
  await tmsRunChunks(cRef, cid, ctx.items, 1, onProgress);
  const fin = db.batch();   // 5) finish
  fin.update(cRef, { status:'done', completedAt: tmsFV().serverTimestamp() });
  fin.update(tRef, { correctionPending: tmsFV().delete(), updatedAt: tmsFV().serverTimestamp() });
  await fin.commit();
  return { ok:true, cid };
}
/* Continues an interrupted correction (tests/{id}.correctionPending is still set). Attempts that already carry the correction id are skipped. */
async function resumeCorrection(testId, onProgress){
  const tRef = db.collection(COL.tests).doc(testId);
  const snap = await tRef.get();
  if(!snap.exists) return { ok:false, reason:'missing' };
  const t = await tmsWithKey({ id:snap.id, ...snap.data() }), cid = t.correctionPending;
  if(!cid) return { ok:true, nothing:true };
  const cRef = db.collection(COL.testCorrections).doc(cid), jSnap = await cRef.get();
  if(!jSnap.exists){ await tRef.update({ correctionPending: tmsFV().delete() }); return { ok:true, cleared:true };}   // stopped before anything was written
  if(jSnap.data().status === 'done'){ await tRef.update({ correctionPending: tmsFV().delete() }); return { ok:true, cleared:true }; }
  const data = await loadCorrectionData(testId);
  if(data.attempts.some(a => a.status === 'in-progress')) return { ok:false, reason:'inprogress', detail:data.attempts.filter(a => a.status === 'in-progress') };
  let plan = buildCorrectionPlan({ oldTest:null, newTest:t, attempts:data.attempts, resultRows:data.resultRows, maps:[], deleted:[] });
  const aff = jSnap.data().affected;   // attempt ids (+ reasons) saved when the correction started — also covers results whose score did not change
  if(aff && typeof aff === 'object'){
    const newDef = buildTestDef(t), items = [];
    data.attempts.forEach(a => {
      if(a.status !== 'completed' || !Object.prototype.hasOwnProperty.call(aff, a.id) || !Object.prototype.hasOwnProperty.call(data.resultRows, a.id)) return;
      const res = computeTestResult(newDef, resolveAnswers(newDef, a.answers || []).map(r => r.sel));
      items.push({ id:a.id, studentId:a.studentId, name:data.resultRows[a.id] || '', attemptNumber:a.attemptNumber || 0,
        from:{ score:a.score, total:a.total, correct:a.correct, wrong:a.wrong, skipped:a.skipped },
        to:{ score:res.score, total:res.total, correct:res.correct, wrong:res.wrong, skipped:res.skipped, questionCount:res.questionCount },
        lines:Array.isArray(aff[a.id]) ? aff[a.id] : [], hasOriginal:a.scoreOriginal !== undefined && a.scoreOriginal !== null,
        alreadyIds:Array.isArray(a.correctionIds) ? a.correctionIds : [], deletedEffects:[] });
    });
    plan = { items };
  }
  // an attempt with no result row cannot be updated by the admin (rules) — it was a blocker at the start, so it cannot be new here
  if(t.secure && !t.answersReleased) tmsHideKeyLines(items);
  const eSnap = await cRef.collection('entries').get(); let seq = 1; eSnap.forEach(d => { const n = Number(d.data().seq) || 0; if(n >= seq) seq = n + 1; });
  await tmsRunChunks(cRef, cid, plan.items, seq, onProgress);
  const fin = db.batch();
  fin.update(cRef, { status:'done', completedAt: tmsFV().serverTimestamp(), resumed:true });
  fin.update(tRef, { correctionPending: tmsFV().delete(), updatedAt: tmsFV().serverTimestamp() });
  await fin.commit();
  return { ok:true, cid, resumed:true };
}

/* ---------- Correction: UI (image question, Category 1 save, preview sheet, resume) ---------- */
const CORR_LETTERS = ['A','B','C','D'];
const corrPlain = (s, n) => { const x = String(s || '').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); return x.length > n ? x.slice(0, n) + '…' : x; };

/* A question image was replaced (different Drive file). Asked ONCE per save. Resolves 'quality' | 'meaning' | null (cancel). */
function askImageMeaning(entries){
  return new Promise(resolve => {
    const qs = entries.map(e => 'Q' + e.qNo).join(', ');
    const ov = el(`<div class="overlay open" style="align-items:center;z-index:1200"><div class="sheet" style="border-radius:16px;max-width:360px;padding:20px 18px;transform:none">
      <div style="font-size:15px;font-weight:700;line-height:1.4;margin-bottom:10px">Question image changed</div>
      <div style="font-size:13px;color:var(--text-muted);line-height:1.5;margin-bottom:6px">${esc(qs)}: a different image was set.</div>
      <div style="font-size:13px;color:var(--text-muted);line-height:1.5;margin-bottom:12px">What kind of change is this?</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button class="btn btn-ghost" type="button" data-v="quality">Quality / link / display fix</button>
        <button class="btn btn-ghost" type="button" data-v="meaning">Changes what the question asks</button>
        <button class="btn btn-ghost" type="button" data-v="">Cancel</button>
      </div></div></div>`);
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b) return; ov.remove(); resolve(b.dataset.v || null); });
  });
}

/* Category 1 only: ONE transaction. Reads the stored test and copies ONLY the Category-1 fields into it (questions matched by id) —
   options, keys, marks and ids are never touched here, so scores cannot change. */
async function saveCategory1(t, draft){
  const ref = db.collection(COL.tests).doc(t.id);
  await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if(!snap.exists) throw new Error('This test no longer exists.');
    let cur = snap.data();
    if(cur.secure){
      const ks = await tx.get(tmsKeyRef(t.id));
      if(!ks.exists) throw new Error('The answer key is missing');
      cur = Object.assign({}, cur, { questions: tmsMergeKey(cur.questions || [], ks.data().items || {}) });
    }
    if(cur.correctionPending) throw new Error('A correction is running on this test. Try again when it has finished.');
    const byId = {}; (draft.questions || []).forEach(q => { if(q && q.id) byId[q.id] = q; });
    const qs = (cur.questions || []).map((q, i) => {
      const d = byId[qidOf(q, i)]; if(!d) return q;
      return Object.assign({}, q, { text:d.text || '', imageUrl:d.imageUrl || '', explainText:d.explainText || '', explainImageUrl:d.explainImageUrl || '' });
    });
    let stored = qs;
    if(cur.secure){ const sp = tmsSplitKey(qs); stored = sp.pub; tx.set(tmsKeyRef(t.id), { items: sp.items }); }
    tx.update(ref, { title:draft.title, subject:draft.subject, answerButtonLayout:draft.answerButtonLayout, allowPdf:draft.allowPdf === true,
                     questions:stored, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
  });
}

function buildCorrectionJournal(t, built, diff, extra, plan, deleted, choices){
  const maps = built.maps.filter(m => m.changed);
  const j = {
    testId:t.id, testTitle:t.title || '', adminUid:(CURRENT_USER && CURRENT_USER.uid) || '', adminEmail:(CURRENT_USER && CURRENT_USER.email) || '',
    changes: tmsJournalChanges(diff, extra), category1Count: diff.cat1.length,
    deletedQuestions: deleted.map(d => ({ qNo:d.qNo, qid:d.qid, question:tmsStripForJournal(d.q) })),
    optionMaps: maps.map(m => ({ qid:m.qid, qNo:m.qNo, oldOptions:m.oldOptions, oldOids:m.oldOids, newOids:m.newOids, retired:m.retired,
      oldCorrectOid:m.oldCorrectOid || null, newCorrectOid:m.newCorrectOid || null,
      decisions: m.slots.filter(s => !s.same).map(s => { const c = ((choices || {})[m.qid] || [])[s.slot]; return { slot:s.slot, text:s.text, from:(c !== undefined && c !== null) ? c : s.from }; }) })),
    marks: { before:{ correct:typeof t.marksPerQuestion === 'number' ? t.marksPerQuestion : 1, negative:Math.abs(t.negativeMarksPerQuestion || 0) },
             after:{ correct:built.newTest.marksPerQuestion, negative:built.newTest.negativeMarksPerQuestion } },
    totals: { before:plan.oldTotal, after:plan.newTotal }, questionCount: { before:plan.oldQuestionCount, after:plan.newQuestionCount },
    counts: plan.counts, impact: plan.impact,
    affected: (() => { const m = {}; plan.items.forEach(it => { m[it.id] = (it.lines || []).slice(0, 9); }); return m; })()
  };
  return JSON.parse(JSON.stringify(j));   // Firestore rejects undefined
}

/* Preview sheet. Resolves true when the correction was applied. */
function openCorrectionPreview(o){
  return new Promise(resolve => {
    const { t, draft, diff, extra, data } = o;
    const choices = {};
    const deleted = diff.cat2.filter(e => e.field === 'deleted').map(e => ({ qNo:e.qNo, qid:e.qid, q:e.from }));
    const ov = el(`<div class="overlay open" style="z-index:1150"><div class="sheet corr-sheet">
      <div class="sheet-handle"></div><button class="sheet-close" id="crClose" type="button">✕</button><div style="clear:both"></div>
      <div class="card-title">${icon('clipboard',15,'ic-k')}Review correction</div>
      <div id="crBody"></div>
      <div class="corr-actions"><button class="btn btn-ghost" id="crCancel" type="button">Cancel</button><button class="btn btn-primary" id="crApply" type="button">Apply correction</button></div>
    </div></div>`);
    document.body.appendChild(ov);
    const body = $('#crBody', ov), applyBtn = $('#crApply', ov), cancelBtn = $('#crCancel', ov);
    let built, plan, busy = false;
    const close = v => { ov.remove(); resolve(v); };
    $('#crClose', ov).addEventListener('click', () => { if(!busy) close(false); });
    cancelBtn.addEventListener('click', () => { if(!busy) close(false); });

    const eff = (m, k) => { const c = (choices[m.qid] || [])[k]; return (c !== undefined && c !== null) ? c : m.slots[k].from; };
    const oldLbl = (m, j) => 'old ' + CORR_LETTERS[j];   // letters only — no option text (long texts would crowd the sheet)
    const mapsReady = () => built.maps.every(m => !m.changed || tmsMapReady(m.slots, choices[m.qid]));

    function changeLines(){
      const L = [];
      diff.cat2.forEach(e => {
        if(e.field === 'marksPerQuestion') L.push('Marks per correct answer: ' + fmtMarks(e.from) + ' → ' + fmtMarks(e.to));
        else if(e.field === 'negativeMarksPerQuestion') L.push('Negative marks: −' + fmtMarks(e.from) + ' → −' + fmtMarks(e.to));
        else if(e.field === 'correct') L.push('Q' + e.qNo + ' · right answer: ' + CORR_LETTERS[e.from] + ' → ' + CORR_LETTERS[e.to]);
        else if(e.field === 'option') L.push('Q' + e.qNo + ' · option ' + CORR_LETTERS[e.k] + ' changed');
        else if(e.field === 'deleted') L.push('Q' + e.qNo + ' · question removed');
      });
      (extra || []).forEach(e => L.push('Q' + e.qNo + ' · image changes what the question asks'));
      if(plan.oldTotal != null && plan.oldTotal !== plan.newTotal) L.push('Maximum marks: ' + fmtMarks(plan.oldTotal) + ' → ' + fmtMarks(plan.newTotal));
      if(diff.cat1.length) L.push('Also saved: ' + diff.cat1.length + ' wording / text fix' + (diff.cat1.length === 1 ? '' : 'es') + ' (no score effect)');
      return L;
    }
    function mapHtml(m){
      const rows = m.slots.filter(s => !s.same).map(s => {
        const cur = eff(m, s.slot), name = 'm_' + m.qid + '_' + s.slot;
        const chip = (v, label) => `<label class="cr-rad"><input type="radio" name="${esc(name)}" value="${v}" ${cur === v ? 'checked' : ''} data-q="${esc(m.qid)}" data-k="${s.slot}"><span>${esc(label)}</span></label>`;
        const opts = [0,1,2,3].map(j => chip(j, CORR_LETTERS[j])).join('') + chip('new', 'New option');
        const hint = s.needsChoice && (cur === null || cur === undefined) ? '<div class="cr-need">Choose one</div>' : (s.suggested && choices[m.qid] === undefined ? `<div class="cr-sugg">Suggested (${s.suggested === 'exact' ? 'same text, moved' : 'small edit, same option'})</div>` : '');
        return `<div class="cr-slot"><div class="cr-slot-t">New option <b>${CORR_LETTERS[s.slot]}</b>${s.blank ? ' · emptied' : ''}</div>${hint}${s.blank ? '' : '<div class="cr-this">This is the old option:</div><div class="cr-rads">' + opts + '</div>'}</div>`;
      }).join('');
      const imp = [];
      const ret = plan.impact.retired[m.qid] || {}, mov = plan.impact.moved[m.qid] || {};
      Object.keys(ret).forEach(oid => { const j = m.oldOids.indexOf(oid); imp.push(`<div class="cr-imp bad">${ret[oid]} student${ret[oid] === 1 ? '' : 's'} chose ${esc(oldLbl(m, j)).replace('old ', 'old option ')} — no equivalent, counted as unanswered</div>`); });
      Object.keys(mov).forEach(oid => { const j = m.oldOids.indexOf(oid), n = m.newOids.indexOf(oid); imp.push(`<div class="cr-imp">${mov[oid]} student${mov[oid] === 1 ? '' : 's'} chose old option ${CORR_LETTERS[j]} → now counted as ${CORR_LETTERS[n]}</div>`); });
      return `<div class="cr-card"><div class="cr-card-t">Q${m.qNo} · options</div>${rows}${imp.join('')}</div>`;
    }
    function render(){
      const c = plan.counts, ready = plan.ok && mapsReady();
      let h = `<div class="cr-chips"><span class="cr-chip">${c.attempts} attempt${c.attempts === 1 ? '' : 's'}</span><span class="cr-chip up">↑ ${c.up}</span><span class="cr-chip down">↓ ${c.down}</span><span class="cr-chip">= ${c.same}</span></div>`;
      const bl = plan.blockers;
      if(!plan.ok){
        const li = [];
        if(bl.inProgress.length) li.push(`<li><b>${bl.inProgress.length} unfinished attempt${bl.inProgress.length === 1 ? '' : 's'}</b> (${esc(bl.inProgress.map(x => x.name || 'a student').join(', '))}). Wait until they finish, or delete them in Results.</li>`);
        if(bl.noResult.length) li.push(`<li><b>${bl.noResult.length} submitted attempt${bl.noResult.length === 1 ? '' : 's'} without a result row</b> (${esc(bl.noResult.map(x => x.id).join(', '))}). Scores cannot be kept consistent. Delete the broken attempt in Results.</li>`);
        if(bl.unstamped.length) li.push(`<li><b>${bl.unstamped.length} attempt${bl.unstamped.length === 1 ? '' : 's'} made before the correction system</b> (${esc(bl.unstamped.map(x => x.name || x.id).join(', '))}). Delete these attempts in Results.</li>`);
        h += `<div class="cr-block"><div class="cr-h">Cannot apply yet</div><ul>${li.join('')}</ul></div>`;
      }
      h += `<div class="cr-card"><div class="cr-card-t">What changed</div><ul class="cr-list">${changeLines().map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
      const mh = built.maps.filter(m => m.changed).map(mapHtml).join('');
      if(mh) h += `<div class="cr-h">Option mapping</div><div class="cr-note">Say what each changed option means. Answers follow the option, not the letter.</div>${mh}`;
      if(deleted.length){
        h += `<div class="cr-h">Removed question${deleted.length === 1 ? '' : 's'}</div>` + deleted.map(d => {
          const ef = { correct:0, wrong:0, skipped:0 }; plan.items.forEach(it => it.deletedEffects.forEach(x => { if(x.qNo === d.qNo) ef[x.status]++; }));
          return `<div class="cr-card"><div class="cr-card-t">Q${d.qNo}</div><div class="cr-qtxt">${esc(corrPlain(d.q.text, 140) || (d.q.imageUrl ? '[Image question]' : '(no text)'))}</div>
            <div class="cr-imp">Excluded from every attempt. Students who got it right: ${ef.correct} · wrong: ${ef.wrong} · skipped: ${ef.skipped}</div></div>`;
        }).join('');
      }
      h += `<div class="cr-h">Students (${plan.items.length} change${plan.items.length === 1 ? '' : 's'}${c.unchanged ? ', ' + c.unchanged + ' unchanged' : ''})</div>`;
      if(!plan.items.length) h += '<div class="cr-note">No student result changes.</div>';
      else h += (c.rechecked ? `<div class="cr-note">${c.rechecked} student${c.rechecked === 1 ? '' : 's'} keep${c.rechecked === 1 ? 's' : ''} the same score, but some answers change between right and wrong. They are marked "re-checked" and will see why.</div>` : '') + '<div class="cr-students">' + plan.items.map(it => {
        const d = it.delta, cls = d > 0 ? 'up' : (d < 0 ? 'down' : '');
        const fr = fmtMarks(it.from.score) + '/' + fmtMarks(it.from.total), to = fmtMarks(it.to.score) + '/' + fmtMarks(it.to.total);
        return `<div class="cr-row"><span class="cr-n">${esc(it.name || 'Student')} <i>${esc(attemptShortLabel(it.attemptNumber))}</i></span><span class="cr-s">${esc(fr)} → ${esc(to)}</span><span class="cr-d ${cls}">${d === 0 ? 're-checked' : (d > 0 ? '+' : '−') + esc(fmtMarks(Math.abs(d)))}</span></div>`;
      }).join('') + '</div>';
      h += '<div class="cr-prog" id="crProg" style="display:none"></div>';
      body.innerHTML = h;
      $all('input[type=radio]', body).forEach(r => r.addEventListener('change', () => {
        const q = r.dataset.q, k = +r.dataset.k;
        choices[q] = choices[q] || [undefined, undefined, undefined, undefined];
        choices[q][k] = r.value === 'new' ? 'new' : +r.value;
        const sh = $('.corr-sheet', ov), sc = sh.scrollTop; rebuild(); sh.scrollTop = sc;
      }));
      applyBtn.disabled = busy || !ready;
    }
    function rebuild(){
      built = tmsBuildNewTest(t, draft, choices);
      plan = buildCorrectionPlan({ oldTest:t, newTest:built.newTest, attempts:data.attempts, resultRows:data.resultRows, maps:built.maps, deleted });
      render();
    }
    rebuild();

    applyBtn.addEventListener('click', async () => {
      if(busy || !plan.ok || !mapsReady()) return;
      busy = true; applyBtn.disabled = true; cancelBtn.disabled = true;
      const prog = $('#crProg', ov); prog.style.display = ''; prog.textContent = 'Applying… do not close this screen.';
      const ctx = { newTest:built.newTest, items:plan.items, expectIds:data.attempts.map(a => a.id).sort().join('|'),
                    journal: buildCorrectionJournal(t, built, diff, extra, plan, deleted, choices) };
      try{
        const res = await applyCorrection(t, ctx, (d, n) => { prog.textContent = 'Updated ' + d + ' of ' + n + '…'; });
        if(res.ok){ toast('Correction applied · ' + plan.items.length + ' result' + (plan.items.length === 1 ? '' : 's') + ' updated'); close(true); return; }
        const msg = { inprogress:'A student started this test just now. Nothing was changed. Try again when they finish.',
                      changed:'Attempts changed while you were reviewing. Nothing was changed. Open Edit again.',
                      pending:'Another correction is still running on this test. Use Resume correction first.',
                      missing:'This test no longer exists.' }[res.reason] || 'Could not apply. Nothing was changed.';
        toast(msg); busy = false; cancelBtn.disabled = false; render();
      }catch(e){
        console.error(e);
        toast('The correction was interrupted. Open Tests → ⋮ → Resume correction to finish it.');
        close(false);
      }
    });
  });
}

/* Entry point for a protected-mode save. Returns true when something was saved/applied (the edit sheet then closes). */
async function saveProtectedEdit(t, draft){
  const diff = tmsDiffTest(t, draft);
  if(diff.cat3Changed.length){ toast('Type, timing, batch, schedule and shuffle are locked while the test has attempts.'); return false; }
  if(diff.added.length){ toast('Questions cannot be added to a published test. Use Duplicate.'); return false; }
  const imgs = diff.cat1.filter(e => e.field === 'imageUrl' && e.fileChanged);
  let extra = [];
  if(imgs.length){
    const a = await askImageMeaning(imgs); if(!a) return false;
    if(a === 'meaning') extra = imgs.map(e => Object.assign({}, e, { field:'imageMeaning' }));
  }
  if(!diff.cat1.length && !diff.cat2.length){ toast('No changes to save.'); return false; }
  if(!diff.cat2.length && !extra.length){
    try{ await saveCategory1(t, draft); toast('Test updated'); return true; }
    catch(e){ console.error(e); toast(e && e.message ? e.message : 'Could not save — check your connection.'); return false; }
  }
  let data;
  try{ data = await loadCorrectionData(t.id); }catch(e){ console.error(e); toast('Could not load the attempts — check your connection.'); return false; }
  return await openCorrectionPreview({ t, draft, diff, extra, data });
}

/* Finishes an interrupted correction. */
async function runResumeCorrection(testId){
  toast('Resuming correction…');
  try{
    const r = await resumeCorrection(testId, (d, n) => { if(d === n) toast('Updated ' + d + ' of ' + n); });
    if(r.ok) toast(r.cleared ? 'Correction flag cleared' : r.nothing ? 'No correction is pending.' : 'Correction finished');
    else toast(r.reason === 'inprogress' ? 'A student has an unfinished attempt. Wait for it or delete it in Results, then resume.' : 'Could not resume.');
    return !!r.ok;
  }catch(e){ console.error(e); toast('Could not resume — check your connection and try again.'); return false; }
}

function openEditTestSheet(t, opts){
  const dup = !!(opts && opts.duplicate);
  const overlay = el(`<div class="overlay open"><div class="sheet" style="max-height:94vh;overflow-y:auto">
    <div class="sheet-handle"></div><button class="sheet-close" id="eClose">✕</button><div style="clear:both"></div>
    <div class="card-title">${dup ? 'Duplicate test' : 'Edit test'}</div>
    <div id="eBody"><div class="spinner"></div></div>
  </div></div>`);
  document.body.appendChild(overlay);
  $('#eClose', overlay).addEventListener('click', ()=> overlay.remove());
  const eBody = $('#eBody', overlay);

  (async () => {
    // PROTECTED mode = at least one attempt record exists (any status). If the check itself fails we stay protected (the safe side).
    const locked = dup ? false : (testKind(t) === 'practice' ? false : await hasAnyAttempt(t.id).catch(()=>true));
    const pending = !dup && !!t.correctionPending;
    eBody.innerHTML = '';

    if(pending){
      const pc = el(`<div class="card" style="border-color:var(--warning,#f59e0b)">
        <div style="font-size:12px;line-height:1.6;margin-bottom:8px"><b>A correction is still running on this test.</b> Finish it before editing.</div>
        <button class="btn btn-ghost" type="button" id="eResume">${icon('refresh',15)} Resume correction</button></div>`);
      eBody.appendChild(pc);
      $('#eResume', pc).addEventListener('click', async ev => { const b = ev.currentTarget; b.disabled = true; const ok = await runResumeCorrection(t.id); if(ok) overlay.remove(); else b.disabled = false; });
    }
    if(locked){
      eBody.appendChild(el(`<div class="card" style="border-color:var(--warning,#f59e0b)">
        <div style="display:flex;gap:8px;align-items:flex-start"><span style="flex-shrink:0">${icon('lock',18)}</span>
        <div style="font-size:12px;line-height:1.6">This test already has attempts, so it is <b>protected</b>. Wording and explanation fixes save at once. Changes that affect scoring (right answer, options, marks, deleting a question) show a preview, then every student's result is recalculated. Type, timing, batch, schedule and shuffle are locked. To add questions, use <b>Duplicate</b>.</div></div>
      </div>`));
    }

    eBody.appendChild(el(`<div>
      <div class="card">
        <div class="card-title">${icon('clipboard',15,'ic-k')}Test details</div>
        <div class="field"><label>Title</label><input id="eTitle" value="${esc(dup ? (t.title||'') + ' — Copy' : (t.title||''))}"></div>
        <div class="row2">
          <div class="field"><label>Subject</label><input id="eSubject" value="${esc(t.subject||'')}"></div>
          <div class="field"><label>Batch</label><select id="eBatch" ${locked?'disabled':''}></select></div>
        </div>
        <div class="row2">
          <div class="field"><label>Type</label><select id="eType" ${locked?'disabled':''}>
            <option value="live">Live</option><option value="selfpaced">Regular</option><option value="practice">Practice (no timer)</option>
          </select></div>
          <div class="field"><label>Duration (mins, 0 = no timer)</label><input type="number" id="eDuration" value="${esc(t.durationMinutes ?? t.duration ?? 30)}" ${locked?'disabled':''}></div>
          ${pqSecFieldHtml('e', t.perQuestionSeconds > 0 ? t.perQuestionSeconds : PQ_DEFAULT_SEC, locked)}
        </div>
        ${pqToggleHtml('e', t.perQuestionSeconds > 0, locked)}
        ${pdfToggleHtml('e', t.allowPdf === true)}
        ${shuffleToggleHtml('e', t.shuffleQuestions === true, locked)}
        <div class="row2" id="eLiveBox" style="display:none">
          <div class="field"><label>Live starts (date &amp; time)</label><input type="datetime-local" id="eLiveStart" ${locked?'disabled':''}></div>
          <div class="field"><label>Live ends (date &amp; time)</label><input type="datetime-local" id="eLiveEnd" ${locked?'disabled':''}></div>
        </div>
        ${dup ? `<div class="field hint" id="eLiveDupHint" style="display:none;margin-top:-6px">This is a copy — set a fresh live schedule before publishing it.</div>` : ''}
        <div class="row2">
          <div class="field"><label>Correct marks</label><input type="number" id="eCorrect" value="${esc(t.marksPerQuestion ?? 1)}"></div>
          <div class="field"><label>Wrong marks</label><input type="number" id="eWrong" value="${esc(-(t.negativeMarksPerQuestion ?? 0))}"></div>
        </div>
        <div class="field"><label>Answer button layout</label>
          <select id="eLayout">
            <option value="grid2x2">2 × 2 grid</option><option value="horizontal">Horizontal (A B C D in a row)</option><option value="vertical">Vertical (stacked)</option>
          </select>
        </div>
      </div>
      <div class="card" id="eQCard">
        <div class="card-title">${icon('clipboard',15,'ic-k')}Questions <span id="eQCountLbl" style="color:var(--text-dim);font-weight:400;font-size:11px"></span></div>
        <div id="eQList"></div>
        ${dup ? '' : "<div class=\"field hint\" id=\"eQHint\" style=\"font-size:11.5px;color:var(--text-dim)\">Tap "+icon('edit',15,'ic-k')+"on a question to change it. To add new questions, use Duplicate.</div>"}
        <div id="eForm" ${dup ? '' : 'style="display:none"'}>
        <div class="field"><label>Question text (optional) — supports $LaTeX$, &lt;img src="..."&gt;, raw &lt;svg&gt;</label>
          <textarea id="eQText" placeholder="Leave blank if the image below already contains the full question."></textarea>
        </div>
        <div class="field"><label>Question image URL (optional — Google Drive share links supported)</label>
          <input id="eQImage" placeholder="https://drive.google.com/file/d/.../view"><input type="file" accept="image/*" data-up="eQImage" style="margin-top:6px">
          <img id="eQImagePreview" style="display:none;max-width:100%;max-height:160px;border-radius:8px;margin-top:8px" onload="this.style.display='block'" onerror="this.style.display='none'">
        </div>
        <div class="row2">
          <div class="field"><label>Option A (optional)</label><input id="eOptA"></div>
          <div class="field"><label>Option B (optional)</label><input id="eOptB"></div>
        </div>
        <div class="row2">
          <div class="field"><label>Option C (optional)</label><input id="eOptC"></div>
          <div class="field"><label>Option D (optional)</label><input id="eOptD"></div>
        </div>
        <div class="field"><label>Correct option</label><select id="eCorrectOpt"><option value="" selected>Select correct option…</option><option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select></div>
        <div class="field"><label>Explanation text (optional, shown after submit)</label><textarea id="eExplainText"></textarea></div>
        <div class="field"><label>Explanation image URL (optional)</label>
          <input id="eExplainImage" placeholder="https://drive.google.com/file/d/.../view"><input type="file" accept="image/*" data-up="eExplainImage" style="margin-top:6px">
          <img id="eExplainImagePreview" style="display:none;max-width:100%;max-height:160px;border-radius:8px;margin-top:8px" onload="this.style.display='block'" onerror="this.style.display='none'">
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-ghost" id="eAddQ">+ Add question</button>
          <button class="btn btn-ghost" id="eCancelEdit" style="display:none">Cancel edit</button>
        </div>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-ghost" id="ePreview">${icon('eye',15,'ic-k')}Preview</button>
        <button class="btn btn-primary" id="eSave" ${pending ? 'disabled' : ''}>${dup ? 'Create duplicate' : 'Save changes'}</button>
      </div>
    </div>`));

    const typeSel = $('#eType', overlay);
    typeSel.value = (t.type === 'selfpaced' || t.type === 'regular') ? 'selfpaced' : (t.type === 'live' ? 'live' : 'practice');
    $('#eLayout', overlay).value = t.answerButtonLayout || 'grid2x2';
    wirePerQuestion(overlay, 'e', typeSel);

    const batchSel = $('#eBatch', overlay);
    loadActiveBatchesInto(batchSel).then(()=>{ batchSel.value = t.batchId || GENERAL_BATCH_ID; });

    function syncLiveBox(){
      const isLive = typeSel.value === 'live';
      $('#eLiveBox', overlay).style.display = isLive ? '' : 'none';
      const hint = $('#eLiveDupHint', overlay); if(hint) hint.style.display = (isLive && dup) ? '' : 'none';
    }
    typeSel.addEventListener('change', syncLiveBox);
    syncLiveBox();
    if(!dup && t.type === 'live'){
      $('#eLiveStart', overlay).value = msToLocalInput(tsToMs(t.liveStartAt));
      $('#eLiveEnd', overlay).value = msToLocalInput(tsToMs(t.liveEndAt));
    }
    // A duplicate never inherits the old schedule — always confirmed fresh (see spec §13).

    // Protected mode: every draft question carries its (effective) id + option ids so edits can be matched to the stored question.
    let questions = (t.questions || []).map((q, i) => ({ ...q, options: (q.options||[]).slice(0,4), ...(locked ? { id: qidOf(q, i), oids: oidsOf(q, i).slice() } : {}) }));
    let editingIndex = null;

    function wireImagePreview(inputId, imgId){
      const input = $('#'+inputId, overlay), img = $('#'+imgId, overlay);
      input.addEventListener('input', ()=>{
        const url = input.value.trim();
        if(!url){ img.style.display='none'; img.removeAttribute('src'); return; }
        img.src = resolveImageUrl(url);
      });
    }
    wireImagePreview('eQImage','eQImagePreview');
    wireImagePreview('eExplainImage','eExplainImagePreview');

    function clearStagingForm(){
      $('#eQText',overlay).value=''; $('#eQImage',overlay).value='';
      $('#eOptA',overlay).value=''; $('#eOptB',overlay).value=''; $('#eOptC',overlay).value=''; $('#eOptD',overlay).value='';
      $('#eCorrectOpt',overlay).value='';
      $('#eExplainText',overlay).value=''; $('#eExplainImage',overlay).value='';
      ['eQImagePreview','eExplainImagePreview'].forEach(id => { const im = $('#'+id,overlay); im.style.display='none'; im.removeAttribute('src'); });   // see Manual Builder: clear src, not just display
      editingIndex = null;
      $('#eAddQ',overlay).textContent = '+ Add question';
      $('#eCancelEdit',overlay).style.display = 'none';
      if(!dup) $('#eForm',overlay).style.display = 'none';   // a published test has no Add Question: the form only opens to UPDATE an existing question
    }

    function refreshQList(){
      $('#eQCountLbl',overlay).textContent = '('+questions.length+' added)';
      const box = $('#eQList',overlay); box.innerHTML='';
      questions.forEach((q,i)=>{
        const label = q.text ? (q.text.slice(0,40)+(q.text.length>40?'…':'')) : (q.imageUrl ? '[Image question]' : '[Untitled question]');
        const row = el(`<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid var(--border-soft);font-size:12px">
          <span>Q${i+1}. ${esc(label)}${q.imageUrl?icon('image',22):''}</span>
          <span style="display:flex;gap:4px;flex-shrink:0">
            <button class="btn-sm btn-ghost" type="button" data-edit aria-label="Edit question">${icon('edit',14)}</button>
            <button class="btn-sm btn-danger" type="button" data-del aria-label="Remove question">${icon('trash',14)}</button>
          </span></div>`);
        $('[data-del]',row).addEventListener('click', ()=>{
          questions.splice(i,1);
          if(editingIndex === i) clearStagingForm(); else if(editingIndex != null && editingIndex > i) editingIndex--;
          refreshQList();
        });
        $('[data-edit]',row).addEventListener('click', ()=>{
          editingIndex = i;
          $('#eQText',overlay).value = q.text||''; $('#eQImage',overlay).value = q.imageUrl||'';
          $('#eOptA',overlay).value = q.options?.[0]||''; $('#eOptB',overlay).value = q.options?.[1]||'';
          $('#eOptC',overlay).value = q.options?.[2]||''; $('#eOptD',overlay).value = q.options?.[3]||'';
          $('#eCorrectOpt',overlay).value = String(q.correct ?? 0);
          $('#eExplainText',overlay).value = q.explainText||''; $('#eExplainImage',overlay).value = q.explainImageUrl||'';
          $('#eQImagePreview',overlay).style.display = q.imageUrl ? 'block':'none'; if(q.imageUrl) $('#eQImagePreview',overlay).src = resolveImageUrl(q.imageUrl); else $('#eQImagePreview',overlay).removeAttribute('src');
          $('#eExplainImagePreview',overlay).style.display = q.explainImageUrl ? 'block':'none'; if(q.explainImageUrl) $('#eExplainImagePreview',overlay).src = resolveImageUrl(q.explainImageUrl); else $('#eExplainImagePreview',overlay).removeAttribute('src');
          $('#eAddQ',overlay).textContent = 'Update Q'+(i+1);
          $('#eCancelEdit',overlay).style.display = '';
          $('#eForm',overlay).style.display = '';
          box.scrollIntoView({ block:'nearest' });
        });
        box.appendChild(row);
      });
    }
    refreshQList();
    $('#eCancelEdit',overlay).addEventListener('click', clearStagingForm);
    $('#eAddQ',overlay).addEventListener('click', ()=>{
      const text = $('#eQText',overlay).value.trim();
      const imageUrlRaw = $('#eQImage',overlay).value.trim();
      const imageUrl = imageUrlRaw ? resolveImageUrl(imageUrlRaw) : '';
      if(!text && !imageUrl){ toast('Add question text or an image — at least one is required'); return; }
      const correctRaw = $('#eCorrectOpt',overlay).value;
      if(correctRaw === ''){ toast('Select the correct option'); return; }
      const q = {
        text, imageUrl,
        options: [$('#eOptA',overlay).value.trim(), $('#eOptB',overlay).value.trim(), $('#eOptC',overlay).value.trim(), $('#eOptD',overlay).value.trim()],
        correct: parseInt(correctRaw),
        explainText: $('#eExplainText',overlay).value.trim(),
        explainImageUrl: (()=>{ const r = $('#eExplainImage',overlay).value.trim(); return r ? resolveImageUrl(r) : ''; })()
      };
      const wasEdit = editingIndex != null;
      if(wasEdit) questions[editingIndex] = Object.assign({}, questions[editingIndex], q);   // keeps the question's id + option ids
      else if(dup) questions.push(q);
      else return;   // no Add Question on a published test
      clearStagingForm(); refreshQList();
      toast(wasEdit ? 'Question updated' : 'Question added');
    });

    $('#ePreview',overlay).addEventListener('click', ()=>{
      if(!questions.length){ toast('Add at least one question to preview'); return; }
      openTestPreview({
        title: $('#eTitle',overlay).value.trim(), subject: $('#eSubject',overlay).value.trim(), questions,
        meta: { correctMark: parseFloat($('#eCorrect',overlay).value)||0, wrongMark: parseFloat($('#eWrong',overlay).value)||0,
                duration: readPerQuestion(overlay,'e',typeSel.value).on ? 0 : (parseInt($('#eDuration',overlay).value)||0), answerButtonLayout: $('#eLayout',overlay).value,
                perQuestionSeconds: readPerQuestion(overlay,'e',typeSel.value).sec }
      });
    });
    onceBusy($('#eSave',overlay), async ()=>{
      const title = $('#eTitle',overlay).value.trim();
      const batchId = batchSel.value;
      const subject = $('#eSubject',overlay).value.trim();
      const type = typeSel.value;
      const pq = readPerQuestion(overlay, 'e', type);
      const v = validateTestDraft({ title, subject, batchId, type, questions,
        perQOn: pq.on, perQRaw: pq.raw,
        correctMarkRaw: $('#eCorrect',overlay).value, wrongMarkRaw: $('#eWrong',overlay).value, durationRaw: $('#eDuration',overlay).value,
        liveStartRaw: $('#eLiveStart',overlay).value, liveEndRaw: $('#eLiveEnd',overlay).value });
      if(!await confirmDraftIssues(v, dup ? 'Create anyway' : 'Save anyway')) return;
      const batchName = batchId === GENERAL_BATCH_ID ? 'Free Demo' : batchSel.selectedOptions[0].textContent;
      const answerButtonLayout = $('#eLayout',overlay).value;
      const meta = {
        title, subject,
        correctMark: parseFloat($('#eCorrect',overlay).value)||0,
        wrongMark: parseFloat($('#eWrong',overlay).value)||0,
        duration: pq.on ? 0 : (parseInt($('#eDuration',overlay).value)||0),
        perQuestionSeconds: pq.sec,
        allowPdf: $('#ePdf',overlay).checked,
        shuffleQuestions: $('#eShuffle',overlay).checked,
        answerButtonLayout
      };
      const live = readLiveSchedule(type, $('#eLiveStart',overlay).value, $('#eLiveEnd',overlay).value);
      if(live.error){ toast(live.error); return; }
      let ok;
      if(dup) ok = await publishNormalizedTest({ title, subject, batchId, batchName, type, meta, questions, live, source:'duplicate' });
      else if(locked){
        // PROTECTED: Category 1 saves at once, Category 2 goes through preview + confirmation, Category 3 fields are disabled.
        ok = await saveProtectedEdit(t, { title, subject, answerButtonLayout, allowPdf: meta.allowPdf,
          marksPerQuestion: meta.correctMark, negativeMarksPerQuestion: Math.max(0, -meta.wrongMark), questions });
      } else {
        // UNRESTRICTED: check again — a student may have started the test while this sheet was open.
        if(testKind(t) !== 'practice' && await hasAnyAttempt(t.id).catch(()=>true)){ toast('A student has started this test since you opened it. Close and open Edit again — it is now protected.'); return; }
        ok = await updateNormalizedTest(t.id, { title, subject, batchId, batchName, type, meta, questions, live });
      }
      if(ok) overlay.remove();
    });
  })();
}

/* ---------- Phase 2: Text Test Generator parser (runs entirely in the browser) ----------
   Returns { questions, errors }. Questions use the same shape as the Manual Builder. */
function parseTestText(raw){
  const errors = [], blocks = [];
  const qRe = /^\s*Q\s*(\d+)\s*[.):\-]\s*(.*)$/i;
  const keyRe = /^\s*(Answer|Ans|Explanation|Exp|Solution|Sol|Question\s*Image|Explanation\s*Image)\s*:\s*(.*)$/i;   // Exp / Sol / Solution are accepted as Explanation
  const optRe = /^\s*\(?([A-Da-d])[.)]\s*(.*)$/;
  let b = null, cur = null, warnedPre = false;
  String(raw || '').replace(/\r/g,'').split('\n').forEach((line, ln) => {
    const qm = line.match(qRe);
    if(qm){ b = { num:+qm[1], text:[qm[2]], opts:{}, ans:null, exp:[], qimg:null, eimg:null, dup:[] }; blocks.push(b); cur = 'q'; return; }
    if(!line.trim() && !b) return;
    if(!b){ if(!warnedPre){ errors.push('Line ' + (ln+1) + ': text found before Q1. Start every question with Q1., Q2., Q3. …'); warnedPre = true; } return; }
    const km = line.match(keyRe);
    if(km){
      const k = km[1].toLowerCase().replace(/\s+/g,''), v = km[2].trim();
      const f = k === 'answer' || k === 'ans' ? 'ans' : (k === 'explanation' || k === 'exp' || k === 'solution' || k === 'sol') ? 'exp' : k === 'questionimage' ? 'qimg' : 'eimg';
      if((f === 'exp' ? b.exp.some(x=>x) : b[f] !== null)) b.dup.push(km[1]);
      if(f === 'exp') b.exp = [v]; else b[f] = v;
      cur = f; return;
    }
    const om = (cur === 'q' || 'ABCD'.includes(cur)) ? line.match(optRe) : null;
    if(om){
      const L = om[1].toUpperCase();
      if(b.opts[L] !== undefined) b.dup.push('option ' + L);
      b.opts[L] = om[2].trim(); cur = L; return;
    }
    if(cur === 'q') b.text.push(line.trim());
    else if(cur === 'exp') b.exp.push(line.trim());
    else if('ABCD'.includes(cur) && line.trim()) b.opts[cur] += ' ' + line.trim();
    // Anything else (e.g. text under Ans: with an unknown label) used to be dropped silently; now it is reported so nothing is lost unnoticed.
    else if(line.trim()) errors.push('Line ' + (ln+1) + ': "' + line.trim().slice(0, 40) + (line.trim().length > 40 ? '…' : '') + '" is not part of a question, option or explanation, so it would be lost. Put it under Explanation: (Exp: / Sol: also work) or remove it.');
  });
  if(!blocks.length) errors.push('No questions found. Start every question with Q1., Q2., Q3. …');
  if(blocks.length > TEST_MAX_QUESTIONS) errors.push('Too many questions (' + blocks.length + '). The limit is ' + TEST_MAX_QUESTIONS + ' per test.');
  const questions = [], urlOk = u => /^https?:\/\/\S+$/i.test(u);
  blocks.forEach((q, idx) => {
    const L = 'Q' + q.num + ': ', e = m => errors.push(L + m);
    if(q.num !== idx + 1) e('question numbering must run 1, 2, 3 … (expected Q' + (idx+1) + ' here).');
    q.dup.forEach(d => e('"' + d + '" appears more than once.'));
    let text = q.text.join('\n').replace(/\n{3,}/g,'\n\n').trim();
    let qimg = (q.qimg || '').trim();
    let explainText = q.exp.join('\n').trim();
    let eimg = (q.eimg || '').trim();
    // A question/explanation typed as nothing but a bare link (no "Question Image:"/
    // "Explanation Image:" label used) is still meant as an image, not literal text —
    // Manual Builder's image field accepts a raw link the same way, with no label at
    // all, so the Text Generator should treat one exactly the same instead of showing
    // the link as flat text.
    const bareUrl = s => { const m = /^(https?:\/\/\S+)$/i.exec(s); return m ? m[1] : null; };
    if(!qimg){ const b = bareUrl(text); if(b){ qimg = b; text = ''; } }
    if(!eimg){ const b = bareUrl(explainText); if(b){ eimg = b; explainText = ''; } }
    if(!text && !qimg) e('missing question text or Question Image.');
    if(qimg && !urlOk(qimg)) e('Question Image must be a full http(s) link.');
    if(eimg && !urlOk(eimg)) e('Explanation Image must be a full http(s) link.');
    const have = 'ABCD'.split('').filter(l => (q.opts[l] || '').trim());
    if(!(have.length === 0 && qimg)) 'ABCD'.split('').forEach(l => { if(!have.includes(l)) e('missing option ' + l + '.'); });
    let correct = -1;
    if(q.ans === null || q.ans === '') e('missing Answer.');
    else { const am = q.ans.trim().match(/^\(?([A-Da-d])\)?\.?$/); if(am) correct = 'ABCD'.indexOf(am[1].toUpperCase()); else e('Answer must be A, B, C or D.'); }
    questions.push({
      text, imageUrl: qimg && urlOk(qimg) ? resolveImageUrl(qimg) : '',
      options: 'ABCD'.split('').map(l => (q.opts[l] || '').trim()), correct,
      explainText, explainImageUrl: eimg && urlOk(eimg) ? resolveImageUrl(eimg) : ''
    });
  });
  return { questions, errors };
}

// "i" button next to Create-test-from-text: a bottom sheet with the test-text format and copy-paste examples (math, chemistry,
// line breaks, images). Each example shows the code (with Copy) and, for formulas, how it renders. Nothing is saved anywhere.
function openTextFormatHelp(){
  const EX = [
    { h:'Test format', note:'Number the questions 1, 2, 3… (up to ' + TEST_MAX_QUESTIONS + '). Press Enter for a new line, it is kept as a line break. Labels need a colon; Ans: / Answer: and Exp: / Sol: / Explanation: all work. Optional: Question Image: and Explanation Image: (Google Drive link, shared as “Anyone with the link”; one image each — merge several diagrams into one picture).',
      code:'Q1. Which element has atomic number 17?\nA. Sodium\nB. Chlorine\nC. Potassium\nD. Calcium\nAns: B\nExp: Chlorine has atomic number 17.\nQuestion Image: https://drive.google.com/file/d/FILE_ID/view', render:false },
    { h:'Maths', note:'Put formulas between $ … $ (inline) or $$ … $$ (own line).', code:'$x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}$', render:true },
    { h:'Chemical equation', note:'Use $\\ce{ … }$. Arrow: ->, equilibrium: <=>, ion charge: ^2-, heating: ->[\\Delta].', code:'$\\ce{2H2 + O2 -> 2H2O}$   $\\ce{SO4^2-}$   $\\ce{CaCO3 ->[\\Delta] CaO + CO2 ^}$', render:true },
    { h:'Formula with subscripts', note:'Plain H2SO4 is NOT subscripted. Write it like this (no spaces around bonds: CH3-CH2-OH):', code:'$\\ce{H2SO4}$   $\\ce{CH3-CH2-OH}$   H<sub>2</sub>O   x<sup>2</sup>', render:true },
    { h:'Less-than / greater-than', note:'Inside $ … $ you can type a<b directly. Outside a formula, write &lt; (or a space after it: a < b).', code:'$a<b$   and in text: x &lt; 5', rhtml:'$a&lt;b$   and in text: x &lt; 5', render:true },
    { h:'Diagrams, rings, structures', note:'These need a picture: draw it (ChemSketch / Ketcher for structures, draw.io / GeoGebra for physics), save as PNG, upload to Google Drive (Anyone with the link) and paste the link after Question Image: or Explanation Image:.', code:'Explanation Image: https://drive.google.com/file/d/FILE_ID/view', render:false },
  ];
  const ov = openBatchSheet(`
    <div class="card-title mathjax_ignore" style="font-size:16px;margin-bottom:4px">ⓘ How to write the test text</div>
    <div class="mathjax_ignore" style="font-size:12px;color:var(--text-dim);margin-bottom:10px">Tap Copy, paste into the text box and edit.</div>
    ${EX.map((x,i)=>`
      <div class="help-ex">
        <div class="help-h mathjax_ignore">${esc(x.h)}</div>
        <div class="help-note mathjax_ignore">${esc(x.note)}</div>
        <div class="help-code-row"><code class="help-code">${esc(x.code)}</code><button type="button" class="btn btn-ghost btn-sm" data-copy="${i}">Copy</button></div>
        ${x.render ? '<div class="help-render">' + (x.rhtml || x.code.replace(/\n/g,'<br>')) + '</div>' : ''}
      </div>`).join('')}
  `);
  ov.querySelectorAll('[data-copy]').forEach(btn=> btn.addEventListener('click', async ()=>{
    const text = EX[+btn.dataset.copy].code;
    try{ await navigator.clipboard.writeText(text); }
    catch(e){ const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); }catch(_){} ta.remove(); }
    toast('Copied');
  }));
  const typeset = ()=>{ try{ if(window.MathJax && window.MathJax.typesetPromise) window.MathJax.typesetPromise([ov]).catch(()=>{}); }catch(e){} };
  typeset(); setTimeout(typeset, 1500);   // MathJax may still be loading the first time
}

function drawTextGenerator(body, onPublished){
  body.appendChild(el(`
    <div class="card compact-fields">
      <div class="card-title" style="display:flex;align-items:center;gap:8px">${icon('pen',15,'ic-k')}Create test from text <button type="button" class="info-btn" id="tgHelp" aria-label="How to write the test text" title="How to write the test text">i</button></div>
      <div class="field"><label>Title</label><input id="tgTitle" placeholder="Full Test - 01"></div>
      <div class="row2">
        <div class="field"><label>Subject</label><input id="tgSubject" placeholder="Chemistry"></div>
        <div class="field"><label>Batch</label><select id="tgBatch"><option value="">Select batch...</option></select></div>
      </div>
      <div class="row2">
        <div class="field"><label>Type</label><select id="tgType"><option value="live">Live</option><option value="selfpaced" selected>Regular</option><option value="practice">Practice (no timer)</option></select></div>
        <div class="field"><label>Duration (mins, 0 = no timer)</label><input type="number" id="tgDuration" value="30" min="0"></div>
        ${pqSecFieldHtml('tg', PQ_DEFAULT_SEC, false)}
      </div>
      ${pqToggleHtml('tg', false, false)}
      ${pdfToggleHtml('tg', false)}
      ${shuffleToggleHtml('tg', false, false)}
      <div class="row2" id="tgLiveBox" style="display:none">
        <div class="field"><label>Live starts (date &amp; time)</label><input type="datetime-local" id="tgLiveStart"></div>
        <div class="field"><label>Live ends (date &amp; time)</label><input type="datetime-local" id="tgLiveEnd"></div>
      </div>
      <div class="row2">
        <div class="field"><label>Correct marks</label><input type="number" id="tgCorrect" value="1" min="0" step="0.25"></div>
        <div class="field"><label>Wrong marks</label><input type="number" id="tgNeg" value="0" step="0.25"></div>
      </div>
      <div class="field"><label>Answer button layout (applies to the whole test)</label>
        <select id="tgLayout"><option value="grid2x2">2 × 2 grid</option><option value="horizontal">Horizontal (A B C D in a row)</option><option value="vertical" selected>Vertical (stacked)</option></select>
      </div>
      <div class="field"><label>Test text</label><textarea id="tgText" style="min-height:220px;font-size:13px" placeholder="Q1. Which element has atomic number 17?&#10;A. Sodium&#10;B. Chlorine&#10;C. Potassium&#10;D. Calcium&#10;Answer: B&#10;Explanation: Chlorine has atomic number 17."></textarea></div>
      <div id="tgResult" style="font-size:12px;line-height:1.6;margin-bottom:10px"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-ghost" id="tgCheck">Check text</button>
        <button class="btn btn-ghost" id="tgPreview">${icon('eye',15,'ic-k')}Preview</button>
        <button class="btn btn-primary" id="tgPublish">${icon('upload',15,'ic-k')}Generate &amp; publish test</button>
      </div>
    </div>`));
  $('#tgHelp', body).addEventListener('click', openTextFormatHelp);
  wirePerQuestion(body, 'tg', $('#tgType',body));
  loadActiveBatchesInto($('#tgBatch', body));
  $('#tgType',body).addEventListener('change', ()=>{ $('#tgLiveBox',body).style.display = $('#tgType',body).value==='live' ? '' : 'none'; });
  const correctMark = () => parseFloat($('#tgCorrect',body).value) || 0;
  function check(){
    const r = parseTestText($('#tgText',body).value), box = $('#tgResult',body);
    if(r.errors.length){
      box.innerHTML = '<div style="color:var(--danger,#ef4444)"><b>Fix these before publishing (' + r.errors.length + '):</b><br>' + r.errors.slice(0,40).map(esc).join('<br>') + (r.errors.length>40 ? '<br>…and ' + (r.errors.length-40) + ' more.' : '') + '</div>';
      return null;
    }
    box.innerHTML = '<div style="color:var(--success,#22c55e)">✓ ' + r.questions.length + ' questions ready · full marks ' + (Math.round(r.questions.length*correctMark()*100)/100) + '</div>';
    return r;
  }
  $('#tgCheck',body).addEventListener('click', check);
  $('#tgPreview',body).addEventListener('click', ()=>{
    const r = check(); if(!r) return;       // shows the existing parse errors inline if the text isn't ready
    openTestPreview({
      title: $('#tgTitle',body).value.trim(), subject: $('#tgSubject',body).value.trim(), questions: r.questions,
      meta: { correctMark: correctMark(), wrongMark: -Math.abs(parseFloat($('#tgNeg',body).value) || 0),
              duration: readPerQuestion(body,'tg',$('#tgType',body).value).on ? 0 : Math.max(0, parseInt($('#tgDuration',body).value) || 0), answerButtonLayout: $('#tgLayout',body).value,
              perQuestionSeconds: readPerQuestion(body,'tg',$('#tgType',body).value).sec }
    });
  });
  onceBusy($('#tgPublish',body), async ()=>{
    const r = check(); if(!r) return;       // parse errors are shown inline, as before
    const title = $('#tgTitle',body).value.trim();
    const batchSel = $('#tgBatch',body), batchId = batchSel.value;
    const subject = $('#tgSubject',body).value.trim();
    const type = $('#tgType',body).value;
    const pq = readPerQuestion(body, 'tg', type);
    const v = validateTestDraft({ title, subject, batchId, type, questions: r.questions,
      perQOn: pq.on, perQRaw: pq.raw,
      correctMarkRaw: $('#tgCorrect',body).value, wrongMarkRaw: $('#tgNeg',body).value, durationRaw: $('#tgDuration',body).value,
      liveStartRaw: $('#tgLiveStart',body).value, liveEndRaw: $('#tgLiveEnd',body).value });
    if(!await confirmDraftIssues(v, 'Publish anyway')) return;
    const marks = correctMark(), neg = Math.abs(parseFloat($('#tgNeg',body).value) || 0);
    const live = readLiveSchedule(type, $('#tgLiveStart',body).value, $('#tgLiveEnd',body).value);
    if(live.error){ toast(live.error); return; }
    const batchName = batchId === GENERAL_BATCH_ID ? 'Free Demo' : batchSel.selectedOptions[0].textContent;
    const meta = { title, subject, correctMark: marks, wrongMark: -neg, duration: pq.on ? 0 : Math.max(0, parseInt($('#tgDuration',body).value) || 0), perQuestionSeconds: pq.sec, allowPdf: $('#tgPdf',body).checked, shuffleQuestions: $('#tgShuffle',body).checked, answerButtonLayout: $('#tgLayout',body).value };
    if(!await publishNormalizedTest({ title, subject, batchId, batchName, type, meta, questions: r.questions, live, source:'text' })) return;
    $('#tgTitle',body).value=''; $('#tgText',body).value=''; $('#tgResult',body).innerHTML=''; batchSel.value='';
    if(onPublished) onPublished();
  });
}


function renderAdminNotes(container){
  let sub = 'published', teardown = null; // published | add
  const tabs = el(`<div class="tab-filter"><button data-s="published">Published</button><button data-s="add">Add note</button></div>`);
  container.appendChild(tabs);
  const body = el(`<div></div>`);
  container.appendChild(body);
  function draw(){
    if(teardown){ teardown(); teardown = null; }
    $all('button',tabs).forEach(x=> x.classList.toggle('active', x.dataset.s===sub));
    body.innerHTML = '';
    if(sub==='published') teardown = renderPublishedContentSection(body, NOTE_CFG);
    else drawNoteForm(body);
  }
  tabs.addEventListener('click', e=>{ const b=e.target.closest('button'); if(!b) return; sub=b.dataset.s; draw(); });
  draw();
}

function drawNoteForm(container){
  container.appendChild(el(`<div>
    <div class="card">
      <div class="card-title">${icon('plus',15,'ic-k')}Add note / worksheet</div>
      <div class="field"><label>Title</label><input id="nTitle" placeholder="Chapter 5 — Electric Current Notes"></div>
      <div class="row2">
        <div class="field"><label>Subject</label><input id="nSubject" placeholder="Physics"></div>
        <div class="field"><label>Batch</label><select id="nBatch"><option value="">Select batch...</option></select></div>
      </div>
      <div class="field"><label>Type</label><select id="nType"><option value="study">Study material</option><option value="assignment">Worksheet</option></select></div>
      <div class="field"><label>Allow download?</label><select id="nDownload"><option value="yes">Yes — downloadable</option><option value="no">No — view only</option></select></div>
      <div class="field"><label>File (PDF or photo, up to 10 MB)</label><input type="file" id="nFile" accept="application/pdf,image/jpeg,image/png,image/webp"></div>
      <div class="field"><label>Or paste a Drive link</label><input id="nDriveLink" placeholder="https://drive.google.com/file/d/xxxxxxxx/view"></div>
      <button class="btn btn-primary" id="uploadNote">${icon('check',15,'ic-k')}Save note</button>
    </div>
  </div>`));
  loadActiveBatchesInto($('#nBatch', container));
  $('#uploadNote', container).addEventListener('click', async ()=>{
    const title = $('#nTitle',container).value.trim();
    const link = $('#nDriveLink',container).value.trim();
    const batchSel = $('#nBatch',container);
    const batchId = batchSel.value;
    const file = $('#nFile',container).files[0];
    if(!title || (!file && !link)){ toast('Add a title and a file'); return; }
    if(file && file.size > 10*1024*1024){ toast('File is over 10 MB'); return; }
    if(!batchId){ toast('Select a batch'); return; }
    const batchName = batchId === GENERAL_BATCH_ID ? 'Free Demo' : batchSel.selectedOptions[0].textContent;
    let driveId = file ? '' : driveIdFromUrl(link), driveLink = link;
    if(!file && !driveId){ toast('Could not read that link'); return; }
    const downloadable = $('#nDownload',container).value === 'yes';
    let uploadedId = '';
    const btn = $('#uploadNote',container); btn.disabled = true; btn.innerHTML = '<span class="spinner sm"></span>' + (file ? 'Uploading…' : 'Saving…');
    try{
      if(file){
        driveId = (await asgCall({ action:'putnote', name:file.name, type:file.type, data:await asgBase64(file), locked:!downloadable })).id;
        uploadedId = driveId;
        driveLink = 'https://drive.google.com/file/d/' + driveId + '/view';
      }
      await db.collection(COL.notes).add({
        title, subject: $('#nSubject',container).value.trim(), batchId, batchName,
        fileType: $('#nType',container).value,
        downloadable, driveId, driveLink, uploaded: !!file,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      toast('Note saved');
      $('#nFile',container).value='';
      $('#nTitle',container).value=''; $('#nDriveLink',container).value=''; batchSel.value='';
    }catch(e){
      console.error(e);
      // the file reached Drive but no note was saved; delnote keeps it if any note does use it
      if(uploadedId) await asgCall({ action:'delnote', id:uploadedId }).catch(x=> console.error(x));
      toast(e.script ? 'Could not save: ' + e.message : 'Could not save — check your connection.');
    }
    btn.disabled = false; btn.textContent = 'Save note';
  });
}

/* ================================================================
   ADMIN — Announcements (Phase E)
   ----------------------------------------------------------------
   One form doubles as create and edit (this app has no existing
   edit-in-place pattern to follow, so this is the minimal version: the
   same fields, an editingId closure var, and the Save button switches
   between adding a new doc and updating the existing one so editing
   never creates a duplicate). Audience uses the same batch dropdown
   helper as every other content form, including the Free Demo/general
   option added in Phase D.5.
   ================================================================ */
function renderAdminAnnouncements(container){
  const tabs = el(`<div class="tab-filter"><button data-s="published" class="active">Published</button><button data-s="create">Create</button></div>`);
  container.appendChild(tabs);
  const showTab = s => {
    $all('button',tabs).forEach(x=> x.classList.toggle('active', x.dataset.s===s));
    $('#annForm', container).hidden = s!=='create';
    $('#announcementsAdminList', container).hidden = s!=='published';
  };
  container.appendChild(el(`<div>
    <div class="card" id="annForm" hidden>
      <div class="card-title" id="annFormTitle">${icon('megaphone',15,'ic-k')}New announcement</div>
      <div class="field"><label>Title</label><input id="annTitle" placeholder="Class Cancelled"></div>
      <div class="field"><label>Message</label><textarea id="annMessage" style="min-height:90px" placeholder="Today's chemistry class has been postponed to tomorrow at 7 PM."></textarea></div>
      <div class="field"><label>Audience</label><select id="annBatch"><option value="">Select audience...</option></select></div>
      <div class="row2">
        <button class="btn btn-primary" id="saveAnnouncement">${icon('megaphone',15,'ic-k')}Post announcement</button>
        <button class="btn btn-ghost" id="cancelEditAnn" style="display:none">Cancel edit</button>
      </div>
    </div>
    <div id="announcementsAdminList"><div class="spinner"></div></div>
  </div>`));
  loadActiveBatchesInto($('#annBatch', container));

  let editingId = null, editingActive = true;
  let editingOrig = '', editingRev = 0;
  tabs.addEventListener('click', e=>{ const b=e.target.closest('button'); if(b) showTab(b.dataset.s); });
  $('#cancelEditAnn', container).addEventListener('click', ()=> showTab('published'));
  function resetAnnForm(){
    editingId = null;
    $('#annFormTitle', container).textContent = 'New announcement';
    $('#annTitle', container).value = '';
    $('#annMessage', container).value = '';
    $('#annBatch', container).value = '';
    $('#saveAnnouncement', container).textContent = 'Post announcement';
    $('#cancelEditAnn', container).style.display = 'none';
  }
  $('#cancelEditAnn', container).addEventListener('click', resetAnnForm);

  $('#saveAnnouncement', container).addEventListener('click', async ()=>{
    const title = $('#annTitle',container).value.trim();
    const message = $('#annMessage',container).value.trim();
    const batchSel = $('#annBatch',container);
    const batchId = batchSel.value;
    if(!title || !message){ toast('Fill in title and message'); return; }
    if(!batchId){ toast('Select an audience'); return; }
    const batchName = batchId === GENERAL_BATCH_ID ? 'Free Demo' : batchSel.selectedOptions[0].textContent;
    const btn = $('#saveAnnouncement',container); btn.disabled = true;
    try{
      if(editingId){
        const id = editingId, [seenTitle, seenMessage, seenBatch] = editingOrig;
        // audience only, one batch -> Free Demo: that can be most students, so ask first
        if(batchId === GENERAL_BATCH_ID && seenBatch !== GENERAL_BATCH_ID && title === seenTitle.trim() && message === seenMessage.trim()
          && !await adminConfirmSheet({ title:'Show this in Free Demo?', lines:['Every active student outside the old batch will be notified.'], confirm:'Save and notify' })){ btn.disabled = false; return; }
        // compared with what is stored now, not with what this tab loaded, so a stale tab cannot reuse a revision
        const ref = db.collection(COL.announcements).doc(id);
        const r = await db.runTransaction(async tx=>{
          const d = await tx.get(ref);
          if(!d.exists) return { gone:true };
          const old = d.data();
          const changed = title !== (old.title||'').trim() || message !== (old.message||'').trim();
          if(!changed && batchId === old.batchId) return { same:true };
          // rev rises only when the words change; students' "Got it" is stored per revision, so this re-opens it
          const data = { title, message, batchId, batchName, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
          if(changed) data.rev = (old.rev || 0) + 1;
          tx.update(ref, data);
          return { changed, rev: changed ? data.rev : (old.rev || 0), oldBatch: old.batchId, active: old.active !== false };
        });
        if(r.gone) toast('This announcement was deleted');
        else if(r.same) toast('No changes');
        else {
          toast('Announcement updated');
          if(r.active && r.changed) pushNotify({ batchId }, 'Announcement updated', title, 'announcements', annTag(id, r.rev));
          else if(r.active && r.oldBatch !== GENERAL_BATCH_ID) pushNotify({ batchId, excludeBatchId:r.oldBatch }, 'New announcement', title, 'announcements', annTag(id, r.rev));
        }
      } else {
        const added = await db.collection(COL.announcements).add({
          title, message, batchId, batchName, active: true,
          createdBy: CURRENT_USER.uid,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        toast('Announcement posted');
        pushNotify({ batchId }, 'New announcement', title, 'announcements', 'ann-' + added.id);
      }
      resetAnnForm();
      showTab('published');
    }catch(e){
      console.error(e);
      toast('Could not save — check your connection.');
    }
    btn.disabled = false;
  });

  const listBox = $('#announcementsAdminList', container);
  const unsub = db.collection(COL.announcements).orderBy('createdAt','desc').onSnapshot(snap=>{
    const items=[]; snap.forEach(d=>items.push({id:d.id,...d.data()}));
    listBox.innerHTML='';
    if(!items.length){ listBox.innerHTML='<div class="empty-state">No announcements yet.</div>'; return; }
    items.forEach(a=>{
      const card = el(`<div class="item-card">
        <div class="item-top"><div class="item-icon">${icon('megaphone',15,'ic-k')}</div><div class="item-info">
          <div class="item-title">${esc(a.title)}</div>
          <div class="item-meta" style="white-space:pre-wrap">${esc(a.message)}</div>
          <div class="item-badges">
            <span class="badge badge-muted">${esc(a.batchName||'')}</span>
            <span class="badge ${a.active===false?'tag-off':'tag-on'}">${a.active===false?'Inactive':'Active'}</span>
            <span class="badge badge-muted">${fmtDate(a.createdAt)}</span>
          </div>
        </div></div>
        <div class="item-actions">
          <button class="btn-sm btn-ghost" data-act="edit">${icon('edit',15)}<span>Edit</span></button>
          <button class="btn-sm ${a.active===false?'btn-success':'btn-warning'}" data-act="toggle">${icon(a.active===false?'check':'ban',15)}<span>${a.active===false?'Activate':'Deactivate'}</span></button>
          <button class="btn-sm btn-ghost" data-act="seen">${icon('check',15)}<span>Seen</span></button>
          <button class="batch-menu-btn" data-act="menu" type="button" aria-label="Actions">⋮</button>
        </div>
      </div>`);
      $all('button', card).forEach(b=> b.addEventListener('click', async ()=>{
        if(b.dataset.act==='menu'){
          openActionMenu(a.title, [{ key:'del', label:'Delete', icon:'trash', danger:true }], async ()=>{
            if(!await confirmDelete()) return;
            try{
              await db.collection(COL.announcements).doc(a.id).delete();
              toast('Deleted');
              if(editingId===a.id) resetAnnForm();
            }catch(err){ console.error(err); toast('Delete failed'); }
          });
        } else if(b.dataset.act==='seen'){
          await toggleSeen(card, a);
        } else if(b.dataset.act==='edit'){
          editingId = a.id; editingActive = a.active !== false;
          editingOrig = [a.title||'', a.message||'', a.batchId||'']; editingRev = a.rev || 0;
          showTab('create');
          $('#annFormTitle', container).textContent = 'Edit announcement';
          $('#annTitle', container).value = a.title||'';
          $('#annMessage', container).value = a.message||'';
          $('#annBatch', container).value = a.batchId||'';
          $('#saveAnnouncement', container).textContent = 'Update announcement';
          $('#cancelEditAnn', container).style.display = '';
        } else if(b.dataset.act==='toggle'){
          b.disabled = true;   // a double tap must not send twice
          try{
            await db.collection(COL.announcements).doc(a.id).update({ active: a.active===false, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
            toast(a.active===false ? 'Activated' : 'Deactivated');
            if(a.active===false) pushNotify({ batchId:a.batchId }, 'New announcement', a.title, 'announcements', annTag(a.id, a.rev));
          }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
          b.disabled = false;
        }
      }));
      listBox.appendChild(card);
    });
  }, err=> console.error(err));
  trackUnsub(unsub);
}

/* Admin CRUD for the dashboard promotional banner carousel. Deliberately
   modeled on renderAdminAnnouncements() above for consistency, but
   simpler — banners are general/everyone only (no audience/batch field
   at all) and carry no active-student notification behavior. */
function renderAdminBanners(container){
  container.appendChild(el(`<div>
    <div class="card">
      <div class="card-title" id="bnrFormTitle">${icon('image',15,'ic-k')}New banner</div>
      <div class="field"><label>Label (admin only — not shown to students)</label><input id="bnrTitle" placeholder="Diwali Greeting"></div>
      <div class="field"><label>Image URL</label><input id="bnrImageUrl" placeholder="https://..."><input type="file" accept="image/*" data-up="bnrImageUrl" style="margin-top:6px"></div>
      <div class="field"><label>Order (lower shows first — optional)</label><input id="bnrOrder" type="number" placeholder="0"></div>
      <div class="row2">
        <button class="btn btn-primary" id="saveBanner">${icon('image',15,'ic-k')}Add banner</button>
        <button class="btn btn-ghost" id="cancelEditBnr" style="display:none">Cancel edit</button>
      </div>
    </div>
    <div class="card-title" style="margin:14px 0 8px">All banners</div>
    <div id="bannersAdminList"><div class="spinner"></div></div>
  </div>`));

  let editingId = null;
  function resetBnrForm(){
    editingId = null;
    $('#bnrFormTitle', container).textContent = 'New banner';
    $('#bnrTitle', container).value = '';
    $('#bnrImageUrl', container).value = '';
    $('#bnrOrder', container).value = '';
    $('#saveBanner', container).textContent = 'Add banner';
    $('#cancelEditBnr', container).style.display = 'none';
  }
  $('#cancelEditBnr', container).addEventListener('click', resetBnrForm);

  $('#saveBanner', container).addEventListener('click', async ()=>{
    const title = $('#bnrTitle',container).value.trim();
    const imageUrl = $('#bnrImageUrl',container).value.trim();
    const orderRaw = $('#bnrOrder',container).value.trim();
    const order = orderRaw === '' ? 0 : Number(orderRaw);
    if(!title){ toast('Enter a label'); return; }
    if(!imageUrl || !/^https?:\/\//i.test(imageUrl)){ toast('Enter a valid image URL (starting with http:// or https://)'); return; }
    if(Number.isNaN(order)){ toast('Order must be a number'); return; }
    const btn = $('#saveBanner',container); btn.disabled = true;
    try{
      if(editingId){
        await db.collection(COL.banners).doc(editingId).update({
          title, imageUrl, order, updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        toast('Banner updated');
      } else {
        await db.collection(COL.banners).add({
          title, imageUrl, order, active: true,
          createdBy: CURRENT_USER.uid,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        toast('Banner added');
      }
      resetBnrForm();
    }catch(e){
      console.error(e);
      toast('Could not save — check your connection.');
    }
    btn.disabled = false;
  });

  const listBox = $('#bannersAdminList', container);
  const unsub = db.collection(COL.banners).orderBy('createdAt','desc').onSnapshot(snap=>{
    const items=[]; snap.forEach(d=>items.push({id:d.id,...d.data()}));
    listBox.innerHTML='';
    if(!items.length){ listBox.innerHTML='<div class="empty-state">No banners yet.</div>'; return; }
    items.forEach(b=>{
      const card = el(`<div class="item-card">
        <img src="${esc(resolveImageUrl(b.imageUrl))}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;display:block;margin-bottom:8px;background:var(--surface-2)">
        <div class="item-top"><div class="item-info">
          <div class="item-title">${esc(b.title||'Banner')}</div>
          <div class="item-meta">Order: ${esc(String(b.order ?? 0))}</div>
          <div class="item-badges">
            <span class="badge ${b.active===false?'tag-off':'tag-on'}">${b.active===false?'Inactive':'Active'}</span>
            <span class="badge badge-muted">${fmtDate(b.createdAt)}</span>
          </div>
        </div></div>
        <div class="item-actions">
          <button class="btn-sm btn-ghost" data-act="edit">${icon('edit',15)}<span>Edit</span></button>
          <button class="btn-sm btn-ghost" data-act="toggle">${icon(b.active===false?'check':'ban',15)}<span>${b.active===false?'Activate':'Deactivate'}</span></button>
          <button class="btn-sm btn-danger" data-act="del">${icon('trash',15)}<span>Delete</span></button>
        </div>
      </div>`);
      $all('button', card).forEach(btn2=> btn2.addEventListener('click', async ()=>{
        if(btn2.dataset.act==='edit'){
          editingId = b.id;
          $('#bnrFormTitle', container).textContent = 'Edit banner';
          $('#bnrTitle', container).value = b.title||'';
          $('#bnrImageUrl', container).value = b.imageUrl||'';
          $('#bnrOrder', container).value = String(b.order ?? 0);
          $('#saveBanner', container).textContent = 'Update banner';
          $('#cancelEditBnr', container).style.display = '';
        } else if(btn2.dataset.act==='toggle'){
          try{
            await db.collection(COL.banners).doc(b.id).update({ active: b.active===false, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
            toast(b.active===false ? 'Activated' : 'Deactivated');
          }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
        } else if(btn2.dataset.act==='del'){
          if(!await adminConfirmSheet({ title:'Delete this banner?', lines:['It will no longer show on the student dashboard. This does not affect students, enrollments, batches, content, results, payments, or announcements.'], cancel:'Cancel', confirm:'Delete' })) return;
          try{
            await db.collection(COL.banners).doc(b.id).delete();
            toast('Deleted');
            if(editingId===b.id) resetBnrForm();
          }catch(err){ console.error(err); toast('Delete failed — check your connection.'); }
        }
      }));
      listBox.appendChild(card);
    });
  }, err=> console.error(err));
  trackUnsub(unsub);
}

/* ================================================================
   ADMIN — Calendar / Class Schedule (Phase F)
   ----------------------------------------------------------------
   Same create-doubles-as-edit form pattern as Announcements. Rescheduling
   isn't a separate flow: editing an existing entry's date/start/end time
   is what rescheduling IS — the save handler detects the change itself
   and stamps rescheduled:true + the ORIGINAL date/time (captured once,
   never overwritten by a later reschedule, so it always points at the
   true original even after several moves). Cancelling just flips status
   — the entry is never deleted by it, matching "cancelled classes stay
   visible, clearly marked" rather than disappearing. A plain list view
   here rather than a second calendar grid: the grid is a student-facing
   requirement (section 6), and a sorted list is consistent with every
   other admin content section already in this app. */
function renderAdminCalendar(container){
  container.appendChild(el(`<div>
    <div class="card">
      <div class="card-title" id="schFormTitle">${icon('calendar',15,'ic-k')}New class</div>
      <div class="field">
        <label>Schedule type</label>
        <div class="tab-filter" id="schTypeToggle">
          <button data-type="onetime" class="active">One-time</button>
          <button data-type="recurring">Recurring weekly</button>
        </div>
      </div>
      <div class="field"><label>Audience / Batch</label><select id="schBatch"><option value="">Select audience...</option></select></div>

      <div id="schOnetimeFields">
        <div class="row2">
          <div class="field"><label>Date</label><input type="date" id="schDate"></div>
          <div class="field"><label>Class type (optional)</label><input id="schType" placeholder="Regular"></div>
        </div>
      </div>

      <div id="schRecurringFields" style="display:none">
        <div class="row2">
          <div class="field"><label>Start date</label><input type="date" id="schRuleStart"></div>
          <div class="field"><label>End date</label><input type="date" id="schRuleEnd"></div>
        </div>
        <div class="field"><label>Class type (optional)</label><input id="schRuleType" placeholder="Regular"></div>
        <div class="field">
          <label>Repeat on</label>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=>`
              <label style="display:flex;align-items:center;gap:5px;background:var(--surface-2);border:1px solid var(--border);border-radius:8px;padding:6px 10px;font-size:12px;color:var(--text-muted)">
                <input type="checkbox" class="schDow" value="${i}" style="width:auto"> ${d}
              </label>`).join('')}
          </div>
        </div>
      </div>

      <div class="row2">
        <div class="field"><label>Start time</label><input type="time" id="schStart"></div>
        <div class="field"><label>End time</label><input type="time" id="schEnd"></div>
      </div>
      <div class="field"><label>Title</label><input id="schTitle" placeholder="Organic Chemistry"></div>
      <div class="row2">
        <div class="field"><label>Topic (optional)</label><input id="schTopic" placeholder="Alcohols"></div>
        <div class="field"><label>Teacher (optional)</label><input id="schTeacher" placeholder=""></div>
      </div>
      <div class="row2">
        <button class="btn btn-primary" id="saveSchedule">${icon('calendar',15,'ic-k')}Add to schedule</button>
        <button class="btn btn-ghost" id="cancelEditSch" style="display:none">Cancel edit</button>
      </div>
    </div>
    <div class="card-title" style="margin:14px 0 8px">All scheduled classes</div>
    <div id="scheduleAdminList"><div class="spinner"></div></div>
    <div class="card-title" style="margin:14px 0 8px">Recurring schedules</div>
    <div id="scheduleRuleList"><div class="spinner"></div></div>
  </div>`));
  loadActiveBatchesInto($('#schBatch', container));

  let editingId = null, editingEntry = null;       // one-time classSchedules doc being edited
  let editingRuleId = null;                         // classScheduleRules doc being edited
  let scheduleType = 'onetime';                     // 'onetime' | 'recurring' — which form is active

  function setScheduleType(type){
    scheduleType = type;
    $all('#schTypeToggle button', container).forEach(b=> b.classList.toggle('active', b.dataset.type===type));
    $('#schOnetimeFields', container).style.display = type==='onetime' ? '' : 'none';
    $('#schRecurringFields', container).style.display = type==='recurring' ? '' : 'none';
  }
  $('#schTypeToggle', container).addEventListener('click', e=>{
    const b = e.target.closest('button'); if(!b) return;
    resetSchForm(); // switching type mid-edit would mix up two different edit targets — safest to reset
    setScheduleType(b.dataset.type);
  });

  function resetSchForm(){
    editingId = null; editingEntry = null;
    editingRuleId = null;
    $('#schFormTitle', container).textContent = 'New class';
    ['schDate','schType','schStart','schEnd','schTitle','schTopic','schTeacher','schRuleStart','schRuleEnd','schRuleType']
      .forEach(id=> $('#'+id,container).value='');
    $all('.schDow', container).forEach(cb=> cb.checked = false);
    $('#schBatch', container).value = '';
    $('#saveSchedule', container).textContent = 'Add to schedule';
    $('#cancelEditSch', container).style.display = 'none';
    setScheduleType('onetime');
  }
  $('#cancelEditSch', container).addEventListener('click', resetSchForm);

  $('#saveSchedule', container).addEventListener('click', async ()=>{
    const btn = $('#saveSchedule',container);

    if(scheduleType === 'recurring'){
      const batchSel = $('#schBatch',container);
      const batchId = batchSel.value;
      const startDate = $('#schRuleStart',container).value;
      const endDate = $('#schRuleEnd',container).value;
      const startTime = $('#schStart',container).value;
      const endTime = $('#schEnd',container).value;
      const title = $('#schTitle',container).value.trim();
      const topic = $('#schTopic',container).value.trim();
      const classType = $('#schRuleType',container).value.trim();
      const teacher = $('#schTeacher',container).value.trim();
      const daysOfWeek = $all('.schDow', container).filter(cb=>cb.checked).map(cb=>Number(cb.value));
      if(!batchId){ toast('Select an audience'); return; }
      if(!startDate){ toast('Select a start date'); return; }
      if(!endDate){ toast('Select an end date'); return; }
      if(endDate < startDate){ toast('End date cannot be before start date'); return; }
      if(!daysOfWeek.length){ toast('Select at least one repeat day'); return; }
      if(!startTime || !endTime){ toast('Enter start and end time'); return; }
      if(endTime <= startTime){ toast('End time must be after start time'); return; }
      if(!title){ toast('Enter a title'); return; }
      const batchName = batchId === GENERAL_BATCH_ID ? 'Free Demo' : batchSel.selectedOptions[0].textContent;
      btn.disabled = true;
      try{
        if(editingRuleId){
          await db.collection(COL.classScheduleRules).doc(editingRuleId).update({
            batchId, batchName, startDate, endDate, startTime, endTime, title, topic, classType, teacher, daysOfWeek,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          toast('Recurring schedule updated');
        } else {
          await db.collection(COL.classScheduleRules).add({
            batchId, batchName, startDate, endDate, startTime, endTime, title, topic, classType, teacher, daysOfWeek,
            status: 'active', overrides: {},
            createdBy: CURRENT_USER.uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          toast('Recurring schedule created');
        }
        resetSchForm();
      }catch(e){
        console.error(e);
        toast('Could not save — check your connection.');
      }
      btn.disabled = false;
      return;
    }

    // ---- one-time class (unchanged from the original working implementation) ----
    const date = $('#schDate',container).value;
    const startTime = $('#schStart',container).value;
    const endTime = $('#schEnd',container).value;
    const title = $('#schTitle',container).value.trim();
    const topic = $('#schTopic',container).value.trim();
    const classType = $('#schType',container).value.trim();
    const teacher = $('#schTeacher',container).value.trim();
    const batchSel = $('#schBatch',container);
    const batchId = batchSel.value;
    if(!batchId){ toast('Select an audience'); return; }
    if(!date){ toast('Select a date'); return; }
    if(!startTime || !endTime){ toast('Enter start and end time'); return; }
    if(endTime <= startTime){ toast('End time must be after start time'); return; }
    if(!title){ toast('Enter a title'); return; }
    const batchName = batchId === GENERAL_BATCH_ID ? 'Free Demo' : batchSel.selectedOptions[0].textContent;
    btn.disabled = true;
    try{
      if(editingId){
        const payload = { batchId, batchName, date, startTime, endTime, title, topic, classType, teacher, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
        const dateChanged = date !== editingEntry.date || startTime !== editingEntry.startTime || endTime !== editingEntry.endTime;
        if(dateChanged){
          payload.rescheduled = true;
          if(!editingEntry.rescheduled){
            // first time this entry has moved — capture the TRUE original,
            // never overwritten by any later reschedule.
            payload.originalDate = editingEntry.date;
            payload.originalStartTime = editingEntry.startTime;
            payload.originalEndTime = editingEntry.endTime;
          }
        }
        await db.collection(COL.classSchedules).doc(editingId).update(payload);
        toast('Class updated');
        if(dateChanged) pushNotify({ batchId }, 'Class rescheduled', `${title}: ${date}, ${startTime}`);
      } else {
        await db.collection(COL.classSchedules).add({
          batchId, batchName, date, startTime, endTime, title, topic, classType, teacher,
          status: 'scheduled', rescheduled: false,
          createdBy: CURRENT_USER.uid,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        toast('Class added to schedule');
      }
      resetSchForm();
    }catch(e){
      console.error(e);
      toast('Could not save — check your connection.');
    }
    btn.disabled = false;
  });

  const listBox = $('#scheduleAdminList', container);
  const unsub = db.collection(COL.classSchedules).orderBy('date','desc').onSnapshot(snap=>{
    const items=[]; snap.forEach(d=>items.push({id:d.id,...d.data()}));
    listBox.innerHTML='';
    if(!items.length){ listBox.innerHTML='<div class="empty-state">No classes scheduled yet.</div>'; return; }
    items.forEach(c=>{
      const cancelled = c.status === 'cancelled';
      const card = el(`<div class="item-card">
        <div class="item-top"><div class="item-icon">${cancelled?icon('ban',22):icon('calendar',22)}</div><div class="item-info">
          <div class="item-title" style="${cancelled?'text-decoration:line-through;opacity:.6':''}">${esc(c.title||'Class')}</div>
          <div class="item-meta">${esc(c.date||'')} · ${esc(c.startTime||'')}–${esc(c.endTime||'')}${c.topic?(' · '+esc(c.topic)):''}</div>
          <div class="item-badges">
            <span class="badge badge-muted">${esc(c.batchName||'')}</span>
            ${cancelled?'<span class="badge badge-paid">Cancelled</span>':'<span class="badge badge-free">Scheduled</span>'}
            ${c.rescheduled?'<span class="badge badge-muted">Rescheduled</span>':''}
          </div>
        </div></div>
        <div class="item-actions">
          <button class="btn-sm btn-ghost" data-act="edit">${icon('edit',15)}<span>Edit</span></button>
          <button class="btn-sm btn-ghost" data-act="toggle">${icon(cancelled?'check':'ban',15)}<span>${cancelled?'Restore':'Cancel'}</span></button>
          <button class="btn-sm btn-danger" data-act="del">${icon('trash',15)}<span>Delete</span></button>
        </div>
      </div>`);
      $all('button', card).forEach(b=> b.addEventListener('click', async ()=>{
        if(b.dataset.act==='edit'){
          resetSchForm();
          editingId = c.id; editingEntry = c;
          setScheduleType('onetime');
          $('#schFormTitle', container).textContent = 'Edit class';
          $('#schBatch', container).value = c.batchId||'';
          $('#schDate', container).value = c.date||'';
          $('#schStart', container).value = c.startTime||'';
          $('#schEnd', container).value = c.endTime||'';
          $('#schTitle', container).value = c.title||'';
          $('#schTopic', container).value = c.topic||'';
          $('#schType', container).value = c.classType||'';
          $('#schTeacher', container).value = c.teacher||'';
          $('#saveSchedule', container).textContent = 'Update class';
          $('#cancelEditSch', container).style.display = '';
        } else if(b.dataset.act==='toggle'){
          try{
            await db.collection(COL.classSchedules).doc(c.id).update({ status: cancelled?'scheduled':'cancelled', updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
            toast(cancelled ? 'Restored' : 'Class cancelled');
            if(!cancelled) pushNotify({ batchId:c.batchId }, 'Class cancelled', `${c.title||'Class'}: ${c.date}`);
          }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
        } else if(b.dataset.act==='del'){
          if(!await adminConfirmSheet({ title:'Delete this class from the schedule?', lines:['Students will no longer see it. This does not affect students, enrollments, batches, content, results or payments.'], cancel:'Cancel', confirm:'Delete' })) return;
          try{
            await db.collection(COL.classSchedules).doc(c.id).delete();
            toast('Deleted');
            if(editingId===c.id) resetSchForm();
          }catch(err){ console.error(err); toast('Delete failed — check your connection.'); }
        }
      }));
      collapseCardActions(card);
      listBox.appendChild(card);
    });
  }, err=> console.error(err));
  trackUnsub(unsub);

  /* ================================================================
     Recurring rule list — series-level management (edit/pause/delete)
     plus a per-rule "manage a date" mini-form for the one-off
     cancel/reschedule exceptions the spec calls for. Kept as the
     smallest safe UI extension: it writes only to this ONE rule's own
     `overrides` map (dot-path field update / FieldValue.delete()),
     never touches classSchedules, and never generates new documents.
     ================================================================ */
  const ruleListBox = $('#scheduleRuleList', container);
  const unsubRules = db.collection(COL.classScheduleRules).orderBy('startDate','desc').onSnapshot(snap=>{
    const rules=[]; snap.forEach(d=>rules.push({id:d.id,...d.data()}));
    ruleListBox.innerHTML='';
    if(!rules.length){ ruleListBox.innerHTML='<div class="empty-state">No recurring schedules yet.</div>'; return; }
    rules.forEach(r=>{
      const paused = r.status === 'inactive';
      const overrides = r.overrides || {};
      const overrideDates = Object.keys(overrides).sort();
      const card = el(`<div class="item-card">
        <div class="item-top"><div class="item-info">
          <div class="item-title" style="${paused?'opacity:.6':''}">${esc(r.title||'Class')}</div>
          <div class="item-meta">${esc(daysOfWeekLabel(r.daysOfWeek))} · ${esc(r.startTime||'')}–${esc(r.endTime||'')}${r.topic?(' · '+esc(r.topic)):''}</div>
          <div class="item-meta">${[r.startDate, r.endDate].map(d=> d ? esc(new Date(d+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})) : '').join(' – ')}</div>
          <div class="item-badges">
            <span class="badge badge-muted">${esc(r.batchName||'')}</span>
            ${paused?'<span class="badge tag-off">Paused</span>':'<span class="badge tag-on">Active</span>'}
          </div>
        </div></div>
        <div class="item-actions">
          <button class="btn-sm btn-ghost" data-act="edit">${icon('edit',15)}<span>Edit</span></button>
          <button class="btn-sm btn-ghost" data-act="toggle">${icon(paused?'play':'pause',15)}<span>${paused?'Activate':'Pause'}</span></button>
          <button class="btn-sm btn-ghost" data-act="manage">${icon('calendar',15)}<span>Manage a date</span></button>
          <button class="btn-sm btn-danger" data-act="del">${icon('trash',15)}<span>Delete</span></button>
        </div>
        <div class="rule-manage" style="display:none;margin-top:10px;padding-top:10px;border-top:1px solid var(--border-soft)">
          <div class="field"><label>Date to change</label><input type="date" class="mgDate"></div>
          <div class="row2">
            <button class="btn-sm btn-danger mgCancelDate">${icon('ban',15)}<span>Cancel this date</span></button>
            <button class="btn-sm btn-ghost mgShowReschedule">${icon('refresh',15)}<span>Reschedule this date</span></button>
          </div>
          <div class="mgRescheduleFields" style="display:none;margin-top:8px">
            <div class="row2">
              <div class="field"><label>New date</label><input type="date" class="mgNewDate"></div>
              <div class="field"><label>New start time</label><input type="time" class="mgNewStart"></div>
            </div>
            <div class="field"><label>New end time</label><input type="time" class="mgNewEnd"></div>
            <button class="btn btn-primary btn-sm mgSaveReschedule">${icon('check',15)}<span>Save reschedule</span></button>
          </div>
          <div class="mgExisting" style="margin-top:10px">
            ${overrideDates.length ? '<div class="field"><label>Existing exceptions</label></div>' : ''}
            ${overrideDates.map(d=>{
              const ov = overrides[d];
              const desc = ov.status==='cancelled'
                ? `${esc(d)} — Cancelled`
                : `${esc(d)} → ${esc(ov.newDate||'')} ${esc(ov.startTime||'')}–${esc(ov.endTime||'')} (Rescheduled)`;
              return `<div class="item-meta" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
                <span>${desc}</span>
                <button class="btn-sm btn-ghost mgRemoveOverride" data-date="${esc(d)}">Remove</button>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>`);

      $('[data-act="manage"]', card).addEventListener('click', ()=>{
        const box = $('.rule-manage', card);
        box.style.display = box.style.display==='none' ? '' : 'none';
      });
      $('.mgShowReschedule', card).addEventListener('click', ()=>{
        const box = $('.mgRescheduleFields', card);
        box.style.display = box.style.display==='none' ? '' : 'none';
      });
      $('.mgCancelDate', card).addEventListener('click', async ()=>{
        const date = $('.mgDate', card).value;
        if(!date){ toast('Pick a date first'); return; }
        try{
          await db.collection(COL.classScheduleRules).doc(r.id).update({
            [`overrides.${date}`]: { status: 'cancelled' },
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          toast('That date is cancelled');
          pushNotify({ batchId:r.batchId }, 'Class cancelled', `${r.title||'Class'}: ${date}`);
        }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
      });
      $('.mgSaveReschedule', card).addEventListener('click', async ()=>{
        const date = $('.mgDate', card).value;
        const newDate = $('.mgNewDate', card).value;
        const newStart = $('.mgNewStart', card).value;
        const newEnd = $('.mgNewEnd', card).value;
        if(!date){ toast('Pick the original date first'); return; }
        if(!newDate){ toast('Pick the new date'); return; }
        if(!newStart || !newEnd){ toast('Enter the new start and end time'); return; }
        if(newEnd <= newStart){ toast('New end time must be after new start time'); return; }
        try{
          await db.collection(COL.classScheduleRules).doc(r.id).update({
            [`overrides.${date}`]: { status: 'rescheduled', newDate, startTime: newStart, endTime: newEnd },
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          toast('That date is rescheduled');
          pushNotify({ batchId:r.batchId }, 'Class rescheduled', `${r.title||'Class'}: now ${newDate}, ${newStart}`);
        }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
      });
      $all('.mgRemoveOverride', card).forEach(b=> b.addEventListener('click', async ()=>{
        try{
          await db.collection(COL.classScheduleRules).doc(r.id).update({
            [`overrides.${b.dataset.date}`]: firebase.firestore.FieldValue.delete(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          toast('Exception removed');
        }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
      }));

      $('[data-act="edit"]', card).addEventListener('click', ()=>{
        resetSchForm();
        editingRuleId = r.id;
        setScheduleType('recurring');
        $('#schFormTitle', container).textContent = 'Edit recurring schedule';
        $('#schBatch', container).value = r.batchId||'';
        $('#schRuleStart', container).value = r.startDate||'';
        $('#schRuleEnd', container).value = r.endDate||'';
        $('#schStart', container).value = r.startTime||'';
        $('#schEnd', container).value = r.endTime||'';
        $('#schTitle', container).value = r.title||'';
        $('#schTopic', container).value = r.topic||'';
        $('#schRuleType', container).value = r.classType||'';
        $('#schTeacher', container).value = r.teacher||'';
        $all('.schDow', container).forEach(cb=> cb.checked = (r.daysOfWeek||[]).includes(Number(cb.value)));
        $('#saveSchedule', container).textContent = 'Update recurring schedule';
        $('#cancelEditSch', container).style.display = '';
      });
      $('[data-act="toggle"]', card).addEventListener('click', async ()=>{
        try{
          await db.collection(COL.classScheduleRules).doc(r.id).update({ status: paused?'active':'inactive', updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
          toast(paused ? 'Recurring schedule activated' : 'Recurring schedule paused');
        }catch(err){ console.error(err); toast('Action failed — check your connection.'); }
      });
      $('[data-act="del"]', card).addEventListener('click', async ()=>{
        if(!await adminConfirmSheet({ title:'Delete this recurring schedule?', lines:['Students will no longer see any of its future classes. Past occurrences already shown to students are unaffected — this does not touch one-time classes, students, enrollments, batches, content, results or payments.'], cancel:'Cancel', confirm:'Delete' })) return;
        try{
          await db.collection(COL.classScheduleRules).doc(r.id).delete();
          toast('Deleted');
          if(editingRuleId===r.id) resetSchForm();
        }catch(err){ console.error(err); toast('Delete failed — check your connection.'); }
      });

      collapseCardActions(card);

      ruleListBox.appendChild(card);
    });
  }, err=> console.error(err));
  trackUnsub(unsubRules);
}


/* ---------- Assignments (create, activate) ---------- */
// opts (Edit / Duplicate): { a, text, scheme, started, copy, done }
function renderAsgCreate(container, opts){
  const old = opts && opts.a, edit = old && !opts.copy, lock = edit && opts.started;
  const root = el(`<div><div class="card asg-new"><div class="card-title">${edit ? 'Edit assignment' : old ? 'Duplicate assignment' : 'New assignment'}</div>
    <div class="field"><label>Title</label><input id="aTitle"></div>
    <div class="field"><label>Subject</label><input id="aSubject"></div>
    <div class="field half"><label>Batch</label><select id="aBatch"><option value="${GENERAL_BATCH_ID}">Free Demo</option></select></div>
    <div class="field half"><label>Type</label><select id="aMode"><option value="timed">Test</option><option value="practice">Practice</option></select></div>
    <div class="field half"><label>Writing minutes (0 = none)</label><input id="aWrite" type="number" value="45"></div>
    <div class="field half"><label>Upload minutes (0 = no limit)</label><input id="aUpload" type="number" value="10"></div>
    <div class="field half"><label>Total marks</label><input id="aMarks" type="number" value="20"></div>
    <div class="field half"><label>Number of questions</label><input id="aCount" type="number" min="1"></div>
    <div class="field"><label><button type="button" class="asg-help" aria-label="Question format">ⓘ</button> Questions (maths in $…$, chemistry in $\\ce{…}$)</label><textarea id="aPaper" rows="8"></textarea></div>
    <button type="button" class="btn-sm btn-ghost" id="aPrev">Preview</button><div class="asg-paper" id="aView"></div>
    <div class="field"><label>Marking scheme (optional, only you and AI check)</label><textarea id="aScheme" rows="4"></textarea></div>
    <label class="asg-pick"><input type="file" id="aFiles" accept="application/pdf,image/*" multiple><b>Add question PDF or images</b><span>Optional, up to 10 MB</span></label>
    <label class="asg-pick"><input type="file" id="aKey" accept="application/pdf,image/*" multiple><b>Add model answers for AI check</b><span>Optional. Only you see it; used for every student.</span></label>
    <label class="asg-check"><input type="checkbox" id="aPdf"> Students can download their PDF</label>
    <button class="btn btn-primary" id="aSave">Save</button></div></div>`);
  container.appendChild(root);
  const v = id=> $('#'+id, root).value.trim(), col = db.collection('assignments');
  db.collection('batches').get().then(s=> s.forEach(d=>
    $('#aBatch', root).appendChild(el(`<option value="${esc(d.id)}">${esc(d.data().name)}</option>`))));
  $('#aPrev', root).addEventListener('click', ()=>{ const n = $('#aView', root); n.innerHTML = asgPaperHtml(v('aPaper')); asgMath(n); });
  // question count follows the highest question number until the teacher types one
  const count = $('#aCount', root);
  count.addEventListener('input', ()=>{ count.dataset.own = count.value; });
  $('#aPaper', root).addEventListener('input', e=>{
    const nums = Array.from(e.target.value.matchAll(/^\s*(\d+)[.)]\s/gm), m=> +m[1]);
    if(!count.dataset.own) count.value = nums.length ? Math.max(...nums) : '';
  });
  $('.asg-help', root).addEventListener('click', e=>{ e.preventDefault(); asgFormatHelp(); });
  $('#aKey', root).addEventListener('change', e=>{ $('#aKey + b + span', root).textContent = Array.from(e.target.files).map(f=> f.name).join(', '); });
  $('#aFiles', root).addEventListener('change', e=>{ $('#aFiles + b + span', root).textContent = Array.from(e.target.files).map(f=>f.name).join(', '); });
  const save = $('#aSave', root);
  if(old){
    const set = (id, x)=>{ $('#'+id, root).value = x == null ? '' : x; };
    set('aTitle', opts.copy ? old.title + ' (copy)' : old.title); set('aSubject', old.subject); set('aMode', old.mode);
    set('aWrite', old.writeMinutes); set('aUpload', old.uploadMinutes); set('aMarks', old.totalMarks); set('aCount', old.questionCount || '');
    count.dataset.own = count.value; set('aPaper', opts.text); set('aScheme', opts.scheme);
    $('#aPdf', root).checked = !!old.allowPdfDownload;
    const batchSel = $('#aBatch', root);
    batchSel.appendChild(el(`<option value="${esc(old.batchId)}" data-now>Current batch</option>`)); batchSel.value = old.batchId;
    db.collection('batches').get().then(()=>{ const now = $('[data-now]', batchSel), real = $all('option', batchSel).find(o=> o !== now && o.value === old.batchId); if(real){ now.remove(); batchSel.value = old.batchId; } });
    if(lock){
      ['aBatch','aMode','aMarks','aCount'].forEach(id=> $('#'+id, root).disabled = true);
      $('.card-title', root).after(el('<div class="asg-note">Students have started: batch, type, marks and question count are locked, and time can only increase.</div>'));
    }
    $('#aFiles + b', root).textContent = edit ? 'Replace question files' : 'New question files';
    $('#aFiles + b + span', root).textContent = 'Optional. Leave empty to keep the current ones.';
    $('#aKey + b', root).textContent = edit ? 'Replace model answer files' : 'Add model answer files';
    $('#aKey + b + span', root).textContent = edit ? 'Optional. Leave empty to keep the current ones.' : 'Model answer files are not copied.';
    save.textContent = edit ? 'Save changes' : 'Save copy';
  }
  save.addEventListener('click', async ()=>{
    const write = +v('aWrite'), upload = +v('aUpload'), marks = +v('aMarks');
    if(!v('aTitle') || (!v('aPaper') && !$('#aFiles', root).files.length && !old) || !(marks>0) || !(write>=0) || !(upload>=0)) return toast('Fill all the fields');
    save.disabled = true;
    let saved = '';   // set once the details are stored, so a later failure is not reported as "nothing saved"
    try{
      if(edit){
        const started = !(await db.collection('submissions').where('assignmentId','==',old.id).limit(1).get()).empty;
        const longer = (now, was)=> now === 0 || (was !== 0 && now >= was);
        if(started && !(longer(write, old.writeMinutes) && longer(upload, old.uploadMinutes))){ save.disabled = false; return toast('Time can only increase'); }
        if(started && (marks !== old.totalMarks || (parseInt(v('aCount'),10) || 0) !== (old.questionCount || 0) || v('aMode') !== old.mode || v('aBatch') !== old.batchId)){ save.disabled = false; return toast('A student just started. Reopen'); }
        const ref = col.doc(old.id), batch = db.batch(), input = $('#aFiles', root), keyInput = $('#aKey', root);
        batch.update(ref, { title:v('aTitle'), subject:v('aSubject'), batchId:v('aBatch'), mode:v('aMode'), writeMinutes:write,
          uploadMinutes:upload, totalMarks:marks, questionCount:parseInt(v('aCount'),10) || 0, allowPdfDownload:$('#aPdf', root).checked });
        batch.set(ref.collection('paper').doc('main'), { text:v('aPaper') }, { merge:true });
        batch.set(ref.collection('private').doc('key'), { text:v('aScheme') }, { merge:true });
        await batch.commit();
        opts.saved = true;
        if(input.files.length){
          saved = 'the question files were not replaced';
          const out = await asgCall({ action:'putpaper', assignmentId:old.id, files: await asgEncode(input) });
          if(!out.saved) await ref.collection('paper').doc('main').update({ files:out.files });
          input.value = '';
        }
        if(keyInput.files.length){
          saved = 'the model answer files were not replaced';
          await asgCall({ action:'putkey', assignmentId:old.id, files: await asgEncode(keyInput) });
        }
        toast('Changes saved'); return opts.done();
      }
      // a copy re-uploads the question files, so deleting the original never breaks it
      let copied = null;
      if(old && !$('#aFiles', root).files.length && opts.hasFiles) copied = (await asgCall({ action:'getpaper', assignmentId:old.id })).files;
      const ref = col.doc(), batch = db.batch();
      batch.set(ref, { title:v('aTitle'), subject:v('aSubject'), batchId:v('aBatch'), mode:v('aMode'), writeMinutes:write,
        uploadMinutes:upload, totalMarks:marks, questionCount:parseInt(v('aCount'),10) || 0, allowPdfDownload:$('#aPdf', root).checked, active:false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      batch.set(ref.collection('paper').doc('main'), { text:v('aPaper') });
      if(v('aScheme')) batch.set(ref.collection('private').doc('key'), { text:v('aScheme') });
      await batch.commit();
      const input = $('#aFiles', root);
      if(input.files.length || copied){
        try{
          const out = await asgCall({ action:'putpaper', assignmentId:ref.id, files: copied || await asgEncode(input) });
          if(!out.saved) await ref.collection('paper').doc('main').update({ files:out.files });
          input.value = '';
        }catch(e){
          console.error(e);
          try{
            await asgCall({ action:'delete', keys:['Q_' + ref.id] }).catch(x=> console.error(x));
            await ref.collection('paper').doc('main').delete(); await ref.collection('private').doc('key').delete(); await ref.delete();
          }catch(x){ console.error(x); throw asgError('An incomplete, inactive copy is left in Published. Delete it there', false); }
          throw e;
        }
      }
      const keyInput = $('#aKey', root);
      let noKey = '';
      if(keyInput.files.length){
        try{ await asgCall({ action:'putkey', assignmentId:ref.id, files: await asgEncode(keyInput) }); keyInput.value = ''; }
        catch(e){ console.error(e); noKey = '. Model answers were NOT uploaded: add them with Edit'; keyInput.value = ''; }
      }
      $('#aTitle', root).value = $('#aPaper', root).value = '';
      toast('Saved. Activate it' + noKey);
      if(opts) return opts.done();
    }catch(e){ console.error(e); toast(saved ? `Details saved, but ${saved}: ${e.message}` : 'Couldn’t save: ' + e.message); }
    save.disabled = false;
  });
}

function renderAdminAssignments(container){
  const root = el(`<div><div class="tab-filter"><button data-t="create">Create</button><button data-t="published" class="active">Published</button><button data-t="results">Results</button></div><div></div></div>`);
  container.appendChild(root);
  const body = root.lastElementChild;
  const show = t=>{
    $all('[data-t]', root).forEach(b=> b.classList.toggle('active', b.dataset.t === t));
    body.innerHTML = '';
    if(t === 'create') renderAsgCreate(body); else { ASG_PG.page = 0; ASG_PG.cursors = []; renderAsgList(body, t === 'results'); }
  };
  $('.tab-filter', root).addEventListener('click', e=>{ const b = e.target.closest('button'); if(b) show(b.dataset.t); });
  show('published');
}

// Read-only view of a published assignment: settings, question paper and marking scheme.
async function viewAssignment(a, batch){
  const box = el(`<div class="overlay open"><div class="sheet asg-sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div>
    <div class="asg-title asg-intro-title">${esc(a.title)}</div>
    <div class="asg-intro"><div>${[a.subject, batch, a.mode==='timed' ? 'Tests' : 'Practice'].filter(Boolean).map(esc).join(' · ')}</div>
    <b>${a.totalMarks} marks${a.questionCount ? ` · ${a.questionCount} questions` : ''} · ${a.writeMinutes ? `${a.writeMinutes} min writing, ${a.uploadMinutes ? a.uploadMinutes + ' min upload' : 'no upload limit'}` : 'no time limit'}</b></div>
    <div class="asg-view"><div class="spinner"></div></div></div></div>`);
  document.body.appendChild(box);
  $('.sheet-close', box).addEventListener('click', ()=> box.remove());
  const host = $('.asg-view', box), ref = db.collection('assignments').doc(a.id);
  try{
    const [paper, key] = await Promise.all([ref.collection('paper').doc('main').get(), ref.collection('private').doc('key').get()]);
    const p = paper.data() || {}, scheme = (key.data() || {}).text;
    host.innerHTML = `<div class="card-title">Question paper</div><div class="asg-paper">${asgPaperHtml(p.text || '')}<div class="asg-files"></div></div>
      <div class="card-title">Marking scheme</div><div class="asg-paper asg-scheme">${scheme ? asgPaperHtml(scheme) : 'No typed marking scheme.'}</div>`;
    $all('.asg-paper', host).forEach(asgMath);
    if(p.files && p.files.length){
      const holder = $('.asg-files', host); holder.innerHTML = '<div class="spinner"></div>';
      asgCall({ action:'getpaper', assignmentId:a.id }).then(o=>{ holder.textContent = ''; return asgShowFiles(holder, o.files); })
        .catch(e=>{ console.error(e); holder.textContent = 'Couldn’t load the question files.'; });
    }
  }catch(e){ console.error(e); host.innerHTML = '<div class="card">Couldn’t load.</div>'; }
}

// Edit or Duplicate in a full-screen sheet, using the Create form.
async function openAsgForm(a, copy, done){
  try{
    const ref = db.collection('assignments').doc(a.id);
    const [fresh, paper, key, sub] = await Promise.all([ref.get(), ref.collection('paper').doc('main').get(),
      ref.collection('private').doc('key').get(), db.collection('submissions').where('assignmentId','==',a.id).limit(1).get()]);
    const p = paper.data() || {};
    const box = el('<div class="overlay open"><div class="sheet asg-sheet"><div class="sheet-handle"></div><button class="sheet-close" aria-label="Close">✕</button><div style="clear:both"></div><div></div></div></div>');
    document.body.appendChild(box);
    const opts = { a:Object.assign({ id:a.id }, fresh.data()), text:p.text, hasFiles:!!(p.files && p.files.length),
      scheme:(key.data() || {}).text, started:!sub.empty, copy, done:()=>{ box.remove(); done(); } };
    $('.sheet-close', box).addEventListener('click', ()=>{ box.remove(); if(opts.saved) done(); });
    renderAsgCreate(box.firstElementChild.lastElementChild, opts);
  }catch(e){ console.error(e); toast('Couldn’t open it'); }
}

const ASG_PG = { page:0, cursors:[] };
async function renderAsgList(body, results){
  body.innerHTML = '<div class="spinner"></div>';
  const col = db.collection('assignments'), subsCol = db.collection('submissions');
  let asg, pageDocs, batches = {}, subs = [], names = {}, people = [], screen = null, drawScreen = null, joined = [], full = results, loading = false, fpage = 0;
  try{
    let q = col.orderBy('createdAt','desc');
    if(!results){ if(ASG_PG.page) q = q.startAfter(ASG_PG.cursors[ASG_PG.page]); q = q.limit(PAGE_SIZE + 1); }
    const [a, b, s, st, en] = await Promise.all([q.get(), db.collection('batches').get(), results ? subsCol.get() : null,
      results ? db.collection('students').get() : null,
      results ? db.collection(COL.enrollments).where('status','==','active').get() : null]);
    if(en) joined = en.docs.map(d=> d.data()).filter(e=> !e.expiresAt || tsToMs(e.expiresAt) > Date.now());
    if(!results && !a.docs.length && ASG_PG.page){ ASG_PG.page--; return renderAsgList(body, results); }
    pageDocs = a.docs;
    asg = (results ? a.docs : a.docs.slice(0, PAGE_SIZE)).map(d=> Object.assign({ id:d.id }, d.data()));
    b.forEach(d=> batches[d.id] = d.data().name); batches[GENERAL_BATCH_ID] = 'Free Demo';
    if(s) subs = s.docs.map(d=> Object.assign({ key:d.id }, d.data()));
    if(st) st.forEach(d=>{ const p = d.data(); names[d.id] = p.fullName; people.push(Object.assign({ id:d.id }, p)); });
  }catch(e){ console.error(e); body.innerHTML = '<div class="card">Couldn’t load.</div>'; return; }
  const opts = (all, pairs)=> `<select><option value="">${all}</option>${pairs.map(p=> `<option value="${esc(p[0])}">${esc(p[1])}</option>`).join('')}</select>`;
  const uniq = k=> [...new Set(asg.map(a=> a[k]).filter(Boolean))];
  const ui = el(`<div><input type="search" class="asg-search" placeholder="${results ? 'Search assignment' : 'Search title'}"><div class="asg-filters">
    ${results ? opts('All batches', uniq('batchId').map(x=>[x, batches[x] || x])) + opts('All subjects', uniq('subject').map(x=>[x,x])) + opts('All status', [['submitted','Needs checking']])
      : opts('All batches', uniq('batchId').map(x=>[x, batches[x] || x])) + opts('All subjects', uniq('subject').map(x=>[x,x])) + opts('All types', [['timed','Tests'],['practice','Practice']])}</div>
    <div></div></div>`);
  body.innerHTML = ''; body.appendChild(ui);
  const list = ui.lastElementChild, find = $('.asg-search', ui), sels = $all('select', ui);
  let shown = [];
  // Results stays on the same screen after a change: only the submissions are read again.
  const reload = async ()=>{
    if(!results) return renderAsgList(body, results);
    try{ subs = (await subsCol.get()).docs.map(d=> Object.assign({ key:d.id }, d.data())); }
    catch(e){ console.error(e); return toast('Couldn’t refresh'); }
    paint(); if(screen && screen.isConnected) drawScreen();
  };
  async function remove(keys, after){
    if(!await confirmDelete()) return;
    let binned = false;
    try{ await asgCall({ action:'delete', keys }); binned = true; await after(); toast('Deleted'); reload(); }
    catch(e){
      console.error(e);
      toast(binned ? 'Files were removed, but not all records. Delete it again to finish' : 'Delete failed: ' + e.message);
    }
  }
  const dropSubs = async keys=>{ for(const k of keys){ await subsCol.doc(k).collection('private').doc('draft').delete(); await subsCol.doc(k).delete(); } };
  const kind = x=> x.status === 'published' ? 'done' : x.status === 'writing' ? 'writing' : x.sirLines && !x.linesDone ? 'lines' : 'check';
  function studentRow(a, x){
    const r = { a, x, n: names[x.studentId] || 'Student' };
    const card = el(`<div class="card asg-res"><div class="asg-res-text"><div class="asg-title">${esc(r.n)}</div>
      <div class="asg-counts"><span class="badge ${x.status==='published'?'badge-free':'badge-paid'}">${x.status==='published' ? x.marks + '/' + a.totalMarks : { writing: x.reupload ? (x.reopenedAt ? 'Re-upload started' : 'Re-upload requested') : 'Not submitted', lines:'Lines needed', check:'To check' }[kind(x)]}</span></div></div>
      <button class="btn-sm btn-ghost asg-go">Open</button><button class="btn-sm btn-danger asg-go" aria-label="Delete">${icon('trash',16)}</button></div>`);
    const [open, del] = $all('button', card);
        if(r.x.status === 'writing'){
          const ends = asgEnds(r.a, r.x), late = ends && Date.now() > ends.upload;
          const label = e=>{
            const active = e && e.late && Date.now() <= e.upload;
            open.textContent = active ? 'Allowed till ' + asgClock(e.upload) : r.x.reopened ? 'Allow again' : 'Allow upload';
            open.disabled = !e || Date.now() <= e.upload;
          };
          label(ends);
          open.addEventListener('click', ()=>{
            open.disabled = true;
            db.collection('submissions').doc(r.x.key).update({ reopened:true, reopenedAt: firebase.firestore.FieldValue.serverTimestamp() })
              .then(()=>{ r.x.reopened = true; r.x.reopenedAt = firebase.firestore.Timestamp.now(); label(asgEnds(r.a, r.x)); toast(`Upload allowed for ${ASG_LATE_MIN} minutes`); })
              .catch(e=>{ console.error(e); open.disabled = false; toast('Couldn’t allow upload'); });
          });
        } else open.addEventListener('click', ()=> openCopy(r.a, r.x, r.x.key, r.n, reload));
        del.addEventListener('click', ()=> remove([r.x.key], ()=> dropSubs([r.x.key])));
    const extra = (label, run)=>{ const b = el(`<button class="btn-sm btn-ghost asg-go" type="button">${label}</button>`); b.addEventListener('click', run); del.before(b); };
    if(x.status === 'submitted') extra('Re-upload', ()=> askReupload(a, x));
    if(x.status === 'writing') extra('Remind', ()=> remind(a, x.studentId));
    if(x.status === 'writing' && x.reupload && !x.reopenedAt) open.hidden = true;
    return card;
  }
  /* One assignment's submissions, full screen. Back closes it through [data-close]. */
  const remind = (a, id)=> pushNotify({ studentId:id }, 'Reminder', 'Please submit your answers: ' + a.title);
  function askReupload(a, x){
    const why = { blur:'pages are blurry', page:'a page is missing', file:'wrong file' };
    openActionMenu('Ask to re-upload', Object.keys(why).map(k=> ({ key:k, label:why[k] })), async k=>{
      const F = firebase.firestore.FieldValue, ref = subsCol.doc(x.key);
      try{
        await ref.collection('private').doc('draft').delete();
        await ref.update({ status:'writing', reupload:why[k], reopened:true, reopenedAt:F.delete(), lines:F.delete(), linesDone:F.delete(), sirLines:F.delete(), stage:F.delete() });
      }catch(e){ console.error(e); return toast('Couldn’t send the request'); }
      pushNotify({ studentId:x.studentId }, 'Please re-upload', a.title + ': ' + why[k]);
      reload();
    });
  }
  function openResults(a){
    screen = el(`<div class="overlay open rs-screen"><div class="rs-page">
      <header class="rs-head"><button class="btn-sm btn-ghost" type="button" data-close>← Results</button>
        <div class="rs-title">${esc(a.title)}</div><div class="item-meta">${[a.subject, batches[a.batchId]].filter(Boolean).map(esc).join(' · ')}</div></header>
      <div class="asg-chips"></div><input type="search" class="asg-search" placeholder="Search student"><div></div></div></div>`);
    const chips = $('.asg-chips', screen), find2 = $('input', screen), box = chips.parentNode.lastElementChild, mine = screen;
    let pick = 'all';
    drawScreen = ()=>{
      const all = subs.filter(x=> x.assignmentId === a.id), q = find2.value.trim().toLowerCase();
      const missing = people.filter(p=> a.batchId !== GENERAL_BATCH_ID && joined.some(e=> e.studentId === p.id && e.batchId === a.batchId) && !all.some(x=> x.studentId === p.id));
      const sets = { all:['All', all], check:['To check', all.filter(x=> kind(x) === 'check')], lines:['Lines', all.filter(x=> kind(x) === 'lines')],
        done:['Published', all.filter(x=> kind(x) === 'done')], writing:['Not submitted', all.filter(x=> kind(x) === 'writing')], missing:['Not started', missing] };
      chips.innerHTML = Object.keys(sets).map(k=> `<button type="button" data-k="${k}" class="btn-sm btn-ghost${k === pick ? ' on' : ''}">${sets[k][0]} ${sets[k][1].length}</button>`).join('');
      box.innerHTML = '';
      const next = sets.check[1][0];
      if(next){
        const go = el('<button class="btn btn-primary" type="button" style="margin-bottom:10px">Check next copy</button>');
        go.addEventListener('click', ()=> openCopy(a, next, next.key, names[next.studentId] || 'Student', reload));
        box.appendChild(go);
      }
      const found = sets[pick][1].filter(x=> (names[pick === 'missing' ? x.id : x.studentId] || 'Student').toLowerCase().includes(q));
      if(pick === 'missing' && found.length){
        const every = el('<button class="btn btn-ghost" type="button" style="margin-bottom:8px">Remind all shown</button>');
        every.addEventListener('click', ()=>{ every.disabled = true; found.forEach(p=> remind(a, p.id)); });
        box.appendChild(every);
      }
      found.forEach(x=>{
        if(pick !== 'missing') return box.appendChild(studentRow(a, x));
        const row = el(`<div class="card asg-res"><div class="asg-res-text"><div class="asg-title">${esc(x.fullName || 'Student')}</div></div><button class="btn-sm btn-ghost asg-go" type="button">Remind</button></div>`);
        $('button', row).addEventListener('click', e=>{ e.target.disabled = true; remind(a, x.id); });
        box.appendChild(row);
      });
      if(!found.length) box.appendChild(el('<div class="empty-state">No students here.</div>'));
    };
    chips.addEventListener('click', e=>{ const t = e.target.closest('[data-k]'); if(t){ pick = t.dataset.k; drawScreen(); } });
    find2.addEventListener('input', ()=> drawScreen());
    $('[data-close]', screen).addEventListener('click', ()=> mine.remove());
    document.body.appendChild(screen);
    drawScreen();
  }
  function paint(){
    // subjects offered = those present under the other chosen filters
    const [bSel, sSel, tSel] = sels, pool = asg;
    const found = uniqueSubjects(pool.filter(a=> (!bSel.value || a.batchId === bSel.value) && (results || !tSel.value || a.mode === tSel.value))), was = sSel.value;
    sSel.innerHTML = '<option value="">All subjects</option>' + found.map(x=> `<option value="${esc(x.key)}">${esc(x.label)}</option>`).join('');
    sSel.value = found.some(x=> x.key === was) ? was : '';
    const q = find.value.trim().toLowerCase(), v = sels.map(x=> x.value);
    list.innerHTML = '';
    if(results){
      shown = asg.filter(x=> (!v[0] || x.batchId === v[0]) && (!v[1] || normalizeSubjectKey(x.subject) === v[1]) && x.title.toLowerCase().includes(q)
        && (!v[2] || subs.some(y=> y.assignmentId === x.id && y.status === 'submitted')));
      shown.forEach(x=>{
        const n = { check:0, lines:0, done:0 };
        subs.filter(y=> y.assignmentId === x.id).forEach(y=>{ const k = kind(y); if(k in n) n[k]++; });
        const card = el(`<div class="card asg-res"><div class="asg-res-text"><div class="asg-title">${esc(x.title)}</div>
          <div class="item-meta">${[x.subject, batches[x.batchId], x.createdAt ? fmtDMY(x.createdAt) : ''].filter(Boolean).map(esc).join(' · ')}</div>
          <div class="asg-counts">${n.check ? `<b>${n.check} to check</b>` : ''}${n.lines ? `<b>${n.lines} lines needed</b>` : ''}<span>${n.done} published</span></div></div>
          <button class="btn-sm btn-ghost asg-go" type="button" aria-label="Open submissions">Open ›</button></div>`);
        $('button', card).addEventListener('click', ()=> openResults(x));
        list.appendChild(card);
      });
    } else {
      shown = asg.filter(a=> (!v[0] || a.batchId === v[0]) && (!v[1] || normalizeSubjectKey(a.subject) === v[1]) && (!v[2] || a.mode === v[2]) && a.title.toLowerCase().includes(q));
      (full ? shown.slice(fpage*PAGE_SIZE, (fpage+1)*PAGE_SIZE) : shown).forEach(a=>{
        const card = el(`<div class="card asg-pub"><div class="asg-title">${esc(a.title)}</div>
          <div class="item-meta">${[a.subject, batches[a.batchId], a.mode==='timed' ? a.writeMinutes + ' min' : 'Practice'].filter(Boolean).map(esc).join(' · ')}</div>
          <div class="item-meta">${a.createdAt ? fmtDMY(a.createdAt) + ' ' : ''}${stateDot(!!a.active)}</div>
          <div class="asg-actions"><button class="btn-sm ${a.active?'btn-warning':'btn-success'}">${a.active?'Deactivate':'Activate'}</button>
          <button class="btn-sm btn-ghost">View</button><button class="batch-menu-btn" aria-label="More">⋮</button></div></div>`);
        const [act, view, more] = $all('button', card);
        const flip = f=> col.doc(a.id).update({ [f]: !a[f] }).then(reload).catch(()=> toast('Couldn’t update'));
        act.addEventListener('click', ()=> flip('active'));
        view.addEventListener('click', ()=> viewAssignment(a, batches[a.batchId] || ''));
        const del = async ()=>{
          let keys;   // read now: a student may have started since the list was loaded
          try{ keys = (await subsCol.where('assignmentId','==',a.id).get()).docs.map(d=> d.id); }
          catch(e){ console.error(e); return toast('Delete failed. Check your connection'); }
          remove([...keys, 'Q_' + a.id, 'K_' + a.id], async ()=>{ await dropSubs(keys); await col.doc(a.id).collection('paper').doc('main').delete(); await col.doc(a.id).collection('private').doc('key').delete(); await col.doc(a.id).delete(); });
        };
        more.addEventListener('click', ()=> openActionMenu(a.title, [
          { key:'edit', label:'Edit', iconHtml:icon('edit',16) },
          { key:'copy', label:'Duplicate' },
          { key:'pdf', label:'Student PDF download: ' + (a.allowPdfDownload ? 'On' : 'Off') },
          { key:'del', label:'Delete', iconHtml:icon('trash',16), danger:true }
        ], k=> k === 'edit' || k === 'copy' ? openAsgForm(a, k === 'copy', reload) : k === 'pdf' ? flip('allowPdfDownload') : del()));
        list.appendChild(card);
      });
    }
    if(!shown.length) list.innerHTML = '<div class="card">Nothing here yet.</div>';
    if(!results) list.appendChild(pagerEl(full ? fpage : ASG_PG.page,
      full ? shown.slice(fpage*PAGE_SIZE, (fpage+1)*PAGE_SIZE).length : shown.length,
      full ? shown.length > (fpage+1)*PAGE_SIZE : pageDocs.length > PAGE_SIZE, step=>{
        if(full){ fpage += step; return paint(); }
        if(step > 0) ASG_PG.cursors[ASG_PG.page+1] = pageDocs[PAGE_SIZE-1];
        ASG_PG.page += step; reload();
      }));
  }
  const changed = ()=>{ fpage = 0; if(full) paint(); else loadAll(); };
  find.addEventListener('input', changed); sels.forEach(x=> x.addEventListener('change', changed));
  // the full list is read once, only when search or filters are used
  async function loadAll(){
    if(loading) return;
    loading = true; more.hidden = true; list.innerHTML = '<div class="spinner"></div>';
    try{ asg = (await col.orderBy('createdAt','desc').get()).docs.map(d=> Object.assign({ id:d.id }, d.data())); }
    catch(e){ console.error(e); loading = false; more.hidden = false; toast('Couldn’t load. Try again'); return; }
    full = true;
    [uniq('batchId').map(x=>[x, batches[x] || x]), uniq('subject').map(x=>[x,x])].forEach((pairs, n)=>{
      sels[n].insertAdjacentHTML('beforeend', pairs.map(p=> `<option value="${esc(p[0])}">${esc(p[1])}</option>`).join(''));
    });
    sels[0].parentNode.hidden = false; paint();
  }
  const more = el('<button class="btn-sm btn-ghost" type="button" style="margin-bottom:10px">Filters</button>');
  if(!results){
    sels.slice(0,2).forEach(x=> x.length = 1);
    sels[0].parentNode.hidden = true; find.after(more); more.onclick = loadAll;
  }
  paint();
}

/* "Choose file" under an image link box: uploads to the Images folder and fills the box. */
async function shrinkImage(file){
  if(file.size <= 1024*1024) return file;
  const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width*k); c.height = Math.round(bmp.height*k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(bmp,0,0,c.width,c.height);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.88));
  return new File([blob], file.name, { type:'image/jpeg' });
}
document.addEventListener('change', async e => {
  const pick = e.target, target = pick.dataset && pick.dataset.up && document.getElementById(pick.dataset.up);
  if(!target || !pick.files[0]) return;
  const done = busy('Uploading');
  try{
    const file = await shrinkImage(pick.files[0]);
    if(file.size > 10*1024*1024) throw new Error('over 10 MB');
    const out = await asgCall({ action:'putimage', name:file.name, type:file.type, data:await asgBase64(file) });
    target.value = resolveImageUrl('https://drive.google.com/file/d/' + out.id + '/view');
    target.dispatchEvent(new Event('input', { bubbles:true }));
    toast('Image added');
  }catch(err){ console.error(err); toast('Upload failed: ' + err.message); }
  finally{ pick.value = ''; done(); }
});

/* Sends a push through Apps Script. A failure never undoes the save that came before it. */
function pushNotify(target, title, body, open, tag){
  asgCall(Object.assign({ action:'notify', title, body, open: open || '' }, tag ? { tag } : {}, target))
    .then(r=>{
      const off = (r.noDevice || 0) + (r.expired || 0);
      const parts = [r.sent || r.failed ? `Notified ${r.sent}` : 'No devices to notify'];
      if(r.failed) parts.push(`${r.failed} failed`);
      if(off) parts.push(`${off} not set up`);
      toast(parts.join(' · '));
    })
    .catch(e=>{ console.error(e); toast(e.unknown ? 'Saved. Could not confirm the notification was sent' : 'Saved, but not notified'); });
}

/* Who tapped "Got it" on an announcement. Read once per tap; no listener. */
async function toggleSeen(card, a){
  const open = card.querySelector('.seen-list');
  if(open){ open.remove(); return; }
  const box = el('<div class="seen-list item-meta" style="margin-top:8px"><div class="spinner"></div></div>');
  card.appendChild(box);
  try{
    let q = db.collection('students');
    if(a.batchId !== GENERAL_BATCH_ID) q = q.where('activeBatchIds', 'array-contains', a.batchId);
    const yes = [], no = [];
    (await q.get()).forEach(d=>{
      const s = d.data();
      if(s.active !== false) ((s.readAnnouncementIds || []).includes(annKey(a)) ? yes : no).push(s.fullName || s.email || 'Student');
    });
    const names = list => list.sort().map(esc).join(', ') || 'None';
    box.innerHTML = `<b>Seen ${yes.length} of ${yes.length + no.length}</b><div>${names(yes)}</div><b>Not yet</b><div>${names(no)}</div>`;
  }catch(e){ console.error(e); box.textContent = 'Could not load'; }
}
