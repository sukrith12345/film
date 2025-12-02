/* app.js - frontend-only film manager using localStorage */
(() => {
    // ---- Keys & DOM ----
    const LS_KEY = 'film_manager_v1';
    const modal = id('modal'), modalBody = id('modalBody'), modalClose = id('modalClose');
    const navBtns = [...document.querySelectorAll('.nav-btn')];
    const tabs = [...document.querySelectorAll('.tab')];
  
    // header elements
    const filmTitleInput = id('filmTitleInput'), filmGenreInput = id('filmGenreInput'), filmDirectorInput = id('filmDirectorInput');
    const mainPosterImg = id('mainPoster'), posterFile = id('posterFile'), editPosterBtn = id('editPosterBtn');
    const homePosterLarge = id('homePosterLarge'), homeTitle = id('homeTitle'), homeGenre = id('homeGenre'), homeDirector = id('homeDirector');
    const countCastEl = id('countCast'), countPhotosEl = id('countPhotos'), countLocationsEl = id('countLocations');
  
    // sections
    const castListEl = id('castList'), photosGrid = id('photosGrid'), locationsGrid = id('locationsGrid'), storyPreview = id('storyPreview');
  
    // action buttons
    const addCastBtn = id('addCastBtn'), addPhotoBtn = id('addPhotoBtn'), addLocationBtn = id('addLocationBtn'), editStoryBtn = id('editStoryBtn');
  
    // initial data structure
    const defaultState = {
      film: { title: 'Untitled Film', genre: '', director: '', poster: '' },
      cast: [], photos: [], locations: [], story: { text: '', image: '' }
    };
  
    // helper
    function id(i){ return document.getElementById(i) }
    function save(state){ localStorage.setItem(LS_KEY, JSON.stringify(state)); renderAll() }
    function load(){ try{ return JSON.parse(localStorage.getItem(LS_KEY)) || defaultState } catch(e){ return defaultState } }
    function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7) }
  
    // open modal with html content
    function showModal(contentHTML){
      modalBody.innerHTML = contentHTML; modal.classList.remove('hidden');
    }
    function closeModal(){ modal.classList.add('hidden'); modalBody.innerHTML = '' }
  
    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', (e)=> { if(e.target === modal) closeModal() });
  
    // navigation
    navBtns.forEach(btn => btn.addEventListener('click', () => {
      navBtns.forEach(b=>b.classList.remove('active')); btn.classList.add('active');
      const tab = btn.dataset.tab;
      tabs.forEach(t => t.classList.toggle('active', t.id === `tab-${tab}`));
    }));
  
    // film info handlers
    function wireFilmInputs(state){
      filmTitleInput.value = state.film.title || '';
      filmGenreInput.value = state.film.genre || '';
      filmDirectorInput.value = state.film.director || '';
      mainPosterImg.src = state.film.poster || '';
      homePosterLarge.src = state.film.poster || '';
      homeTitle.textContent = state.film.title || 'Film Title';
      homeGenre.textContent = state.film.genre || '—';
      homeDirector.textContent = state.film.director || '—';
    }
    filmTitleInput.addEventListener('input', ()=> {
      const s = load(); s.film.title = filmTitleInput.value || 'Untitled Film'; save(s);
    });
    filmGenreInput.addEventListener('input', ()=> {
      const s = load(); s.film.genre = filmGenreInput.value; save(s);
    });
    filmDirectorInput.addEventListener('input', ()=> {
      const s = load(); s.film.director = filmDirectorInput.value; save(s);
    });
  
    editPosterBtn.addEventListener('click', ()=> posterFile.click());
    posterFile.addEventListener('change', (e)=> {
      const file = e.target.files[0]; if(!file) return;
      const reader = new FileReader();
      reader.onload = ()=> {
        const s = load(); s.film.poster = reader.result; save(s);
      };
      reader.readAsDataURL(file);
      posterFile.value = '';
    });
  
    // Render functions
    function renderAll(){
      const s = load();
      wireFilmInputs(s);
      renderCast(s.cast);
      renderPhotos(s.photos);
      renderLocations(s.locations);
      renderStory(s.story);
      countCastEl.textContent = s.cast.length;
      countPhotosEl.textContent = s.photos.length;
      countLocationsEl.textContent = s.locations.length;
    }
  
    // --- CAST CRUD ---
    function renderCast(cast){
      castListEl.innerHTML = '';
      if(!cast.length) { castListEl.innerHTML = '<div class="card small">No cast members yet.</div>'; return }
      cast.slice().reverse().forEach(member => {
        const div = document.createElement('div'); div.className = 'card';
        div.innerHTML = `
          <img class="cast-photo" src="${member.photo||''}" alt="photo">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div>
                <div style="font-weight:700">${escapeHTML(member.name)}</div>
                <div class="small-muted">${escapeHTML(member.role)} • ${member.age ? 'Age ' + escapeHTML(member.age) : ''}</div>
              </div>
              <div class="card-actions">
                <button class="btn" data-action="edit" data-id="${member.id}">Edit</button>
                <button class="btn" data-action="delete" data-id="${member.id}">Delete</button>
              </div>
            </div>
          </div>
        `;
        castListEl.appendChild(div);
      });
    }
    addCastBtn.addEventListener('click', () => {
      showModal(castForm());
      wireCastForm();
    });
  
    function castForm(member = {}) {
      return `
        <h3>${member.id ? 'Edit Cast' : 'Add Cast'}</h3>
        <div class="form-row full">
          <input id="castName" placeholder="Actor Name" value="${member.name||''}" />
        </div>
        <div class="form-row">
          <input id="castRole" placeholder="Role" value="${member.role||''}" />
          <input id="castAge" placeholder="Age" value="${member.age||''}" />
        </div>
        <div class="form-row full">
          <label class="small-muted">Photo</label>
          <input type="file" id="castPhotoFile" accept="image/*" />
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
          <button id="saveCastBtn" class="btn">${ member.id ? 'Save' : 'Add' }</button>
        </div>
      `;
    }
  
    function wireCastForm(existingMember){
      // handle save
      const saveBtn = id('saveCastBtn');
      const nameInput = id('castName'), roleInput = id('castRole'), ageInput = id('castAge'), fileInput = id('castPhotoFile');
      let photoBase = existingMember && existingMember.photo ? existingMember.photo : '';
      fileInput.addEventListener('change', ()=> {
        const f = fileInput.files[0]; if(!f) return;
        const reader = new FileReader(); reader.onload = ()=> { photoBase = reader.result; };
        reader.readAsDataURL(f);
        fileInput.value = '';
      });
      saveBtn.addEventListener('click', () => {
        const s = load();
        if(existingMember && existingMember.id){
          // update
          s.cast = s.cast.map(c => c.id === existingMember.id ? Object.assign({}, c, { name:nameInput.value, role:roleInput.value, age:ageInput.value, photo:photoBase || c.photo}) : c);
        } else {
          s.cast.push({ id: uid(), name: nameInput.value || 'Unnamed', role: roleInput.value||'', age: ageInput.value||'', photo: photoBase || '' });
        }
        save(s); closeModal();
      }, { once: true });
    }
  
    // delegate cast edit/delete
    castListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button'); if(!btn) return;
      const action = btn.dataset.action, idv = btn.dataset.id;
      const s = load();
      if(action === 'delete'){ if(confirm('Delete this cast member?')) { s.cast = s.cast.filter(c=>c.id!==idv); save(s) } }
      if(action === 'edit'){
        const member = s.cast.find(c=>c.id===idv);
        showModal(castForm(member));
        wireCastForm(member);
      }
    });
  
    // --- PHOTOS ---
    addPhotoBtn.addEventListener('click', ()=> {
      showModal(photoForm());
      wirePhotoForm();
    });
  
    function photoForm(photo={}){
      return `
        <h3>${photo.id ? 'Edit Photo' : 'Upload Photo'}</h3>
        <div class="form-row full">
          <input id="photoTitle" placeholder="Title (optional)" value="${photo.title||''}" />
        </div>
        <div class="form-row full">
          <input type="file" id="photoFile" accept="image/*" />
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:8px">
          <button id="savePhotoBtn" class="btn">${photo.id ? 'Save' : 'Upload'}</button>
        </div>
      `;
    }
    function wirePhotoForm(existing){
      const fileInput = id('photoFile'), titleInput = id('photoTitle'), saveBtn = id('savePhotoBtn');
      let base = existing && existing.image ? existing.image : '';
      fileInput.addEventListener('change', ()=> {
        const f = fileInput.files[0]; if(!f) return;
        const r = new FileReader(); r.onload = ()=> base = r.result; r.readAsDataURL(f);
        fileInput.value = '';
      });
      saveBtn.addEventListener('click', ()=> {
        const s = load();
        if(existing && existing.id){
          s.photos = s.photos.map(p => p.id === existing.id ? { ...p, title: titleInput.value, image: base || p.image } : p);
        } else {
          s.photos.push({ id: uid(), title: titleInput.value || '', image: base || '' });
        }
        save(s); closeModal();
      }, { once:true });
    }
    function renderPhotos(photos){
      photosGrid.innerHTML = '';
      if(!photos.length){ photosGrid.innerHTML = '<div class="card">No photos yet.</div>'; return }
      photos.slice().reverse().forEach(p => {
        const div = document.createElement('div'); div.className = 'card';
        div.innerHTML = `
          <img src="${p.image||''}" alt="${escapeHTML(p.title)}" />
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">
            <div><div style="font-weight:700">${escapeHTML(p.title||'Untitled')}</div></div>
            <div style="display:flex;gap:6px">
              <button class="btn" data-action="edit" data-id="${p.id}">Edit</button>
              <button class="btn" data-action="delete" data-id="${p.id}">Delete</button>
            </div>
          </div>
        `;
        photosGrid.appendChild(div);
      });
    }
    photosGrid.addEventListener('click', (e)=>{
      const btn = e.target.closest('button'); if(!btn) return;
      const action = btn.dataset.action, idv = btn.dataset.id;
      const s = load();
      if(action==='delete'){ if(confirm('Delete photo?')) { s.photos = s.photos.filter(x=>x.id!==idv); save(s) } }
      if(action==='edit'){ const p = s.photos.find(x=>x.id===idv); showModal(photoForm(p)); wirePhotoForm(p) }
    });
  
    // --- LOCATIONS ---
    addLocationBtn.addEventListener('click', ()=> { showModal(locationForm()); wireLocationForm() });
    function locationForm(loc={}) {
      return `
        <h3>${loc.id?'Edit Location':'Add Location'}</h3>
        <div class="form-row">
          <input id="locCity" placeholder="City" value="${loc.city||''}" />
          <input id="locArea" placeholder="Area" value="${loc.area||''}" />
        </div>
        <div class="form-row">
          <input id="locCountry" placeholder="Country" value="${loc.country||''}" />
          <input type="file" id="locPhotoFile" accept="image/*" />
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:8px">
          <button id="saveLocBtn" class="btn">${loc.id?'Save':'Add'}</button>
        </div>
      `;
    }
    function wireLocationForm(existing){
      const city = id('locCity'), area = id('locArea'), country = id('locCountry'), file = id('locPhotoFile'), saveBtn = id('saveLocBtn');
      let base = existing && existing.photo ? existing.photo : '';
      file.addEventListener('change', ()=> {
        const f = file.files[0]; if(!f) return;
        const r = new FileReader(); r.onload = ()=> base = r.result; r.readAsDataURL(f);
        file.value = '';
      });
      saveBtn.addEventListener('click', ()=> {
        const s = load();
        if(existing && existing.id){
          s.locations = s.locations.map(L => L.id === existing.id ? { ...L, city:city.value, area:area.value, country:country.value, photo: base || L.photo } : L);
        } else {
          s.locations.push({ id: uid(), city: city.value || '', area: area.value || '', country: country.value || '', photo: base || '' });
        }
        save(s); closeModal();
      }, { once:true });
    }
    function renderLocations(list){
      locationsGrid.innerHTML = '';
      if(!list.length){ locationsGrid.innerHTML = '<div class="card">No locations yet.</div>'; return }
      list.slice().reverse().forEach(l => {
        const d = document.createElement('div'); d.className = 'card';
        d.innerHTML = `
          <img class="cast-photo" src="${l.photo||''}" alt="loc">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div>
              <div style="font-weight:700">${escapeHTML(l.city || '')} ${ l.area ? '• ' + escapeHTML(l.area) : '' }</div>
              <div class="small-muted">${escapeHTML(l.country || '')}</div>
            </div>
            <div style="display:flex;gap:6px">
              <button class="btn" data-action="edit" data-id="${l.id}">Edit</button>
              <button class="btn" data-action="delete" data-id="${l.id}">Delete</button>
            </div>
          </div>
        `;
        locationsGrid.appendChild(d);
      });
    }
    locationsGrid.addEventListener('click', (e)=>{
      const btn = e.target.closest('button'); if(!btn) return;
      const action = btn.dataset.action, idv = btn.dataset.id;
      const s = load();
      if(action==='delete'){ if(confirm('Delete location?')) { s.locations = s.locations.filter(x=>x.id!==idv); save(s) } }
      if(action==='edit'){ const L = s.locations.find(x=>x.id===idv); showModal(locationForm(L)); wireLocationForm(L) }
    });
  
    // --- STORY ---
    editStoryBtn.addEventListener('click', ()=> { const s = load(); showModal(storyForm(s.story)); wireStoryForm(s.story) });
    function storyForm(story){ return `
      <h3>Edit Story</h3>
      <div class="form-row full">
        <textarea id="storyText" rows="8" placeholder="Write the film story...">${story.text||''}</textarea>
      </div>
      <div class="form-row">
        <input type="file" id="storyImageFile" accept="image/*" />
        <input id="storyImageTitle" placeholder="Image title (optional)" value="${story.imageTitle||''}" />
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:8px">
        <button id="saveStoryBtn" class="btn">Save Story</button>
      </div>
    ` }
    function wireStoryForm(existing){
      const file = id('storyImageFile'), text = id('storyText'), saveBtn = id('saveStoryBtn');
      let base = existing && existing.image ? existing.image : '';
      file.addEventListener('change', ()=> {
        const f = file.files[0]; if(!f) return;
        const r = new FileReader(); r.onload = ()=> base = r.result; r.readAsDataURL(f);
        file.value = '';
      });
      saveBtn.addEventListener('click', ()=> {
        const s = load(); s.story = { text: text.value || '', image: base || '' }; save(s); closeModal();
      }, { once:true });
    }
    function renderStory(story){ storyPreview.innerHTML = ''; if(story.image) storyPreview.innerHTML = `<img src="${story.image}" style="max-width:100%;border-radius:8px;margin-bottom:8px" />`; storyPreview.innerHTML += `<div class="small-muted">${escapeHTML(story.text||'No story added yet.')}</div>` }
  
    // small util
    function escapeHTML(str=''){ return String(str).replace(/[&<>"']/g, (m)=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])) }
  
    // initial load
    if(!localStorage.getItem(LS_KEY)){ localStorage.setItem(LS_KEY, JSON.stringify(defaultState)) }
    renderAll();
  
    // global edit-all button (go to home)
    id('editAllBtn').addEventListener('click', ()=> {
      document.querySelector('.nav-btn[data-tab="cast"]').click();
    });
  
    // click logo to edit icon (small nicety)
    id('logoBtn').addEventListener('click', ()=> {
      const icon = prompt('Change logo (emoji or short text):', id('logoBtn').textContent || '🎬');
      if(icon !== null){ id('logoBtn').textContent = icon; }
    });
  
    // search cast quick (optional)
    const searchCast = id('searchCast');
    if(searchCast){
      searchCast.addEventListener('input', ()=> {
        const q = searchCast.value.trim().toLowerCase();
        const s = load();
        const filtered = q ? s.cast.filter(c => (c.name||'').toLowerCase().includes(q) || (c.role||'').toLowerCase().includes(q)) : s.cast;
        renderCast(filtered);
      });
    }
  })();
  