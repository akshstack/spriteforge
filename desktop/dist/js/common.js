const LS_KEYS = {
    PROJECTS_INDEX: 'spriteforge_projects_index_v2',
    PROJECT_PREFIX: 'spriteforge_proj_v2_',
    ACTIVE_PROJ_ID: 'spriteforge_active_proj_v2',
    LIBRARY: 'spriteforge_library_v2',
    PREFS: 'spriteforge_prefs_v2'
};

let masterLibraryMemory = [];
let animationSequenceFrameIndexList = [];

function uid() { return Math.random().toString(36).slice(2, 10); }
function navigateTo(page) { window.location.href = page; }

function uint8ToBase64(u8) {
    let bin = '';
    for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(bin);
}
function base64ToUint8(b64) {
    const bin = atob(b64), u8 = new Uint8ClampedArray(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
}

function showToast(msg, type = 'info') {
    const c = document.getElementById('toast-container');
    if (!c) return;
    const el = document.createElement('div');
    el.className = `px-3 py-2 rounded-lg border text-xs font-medium shadow-xl pointer-events-auto ${
        type === 'success' ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-100' :
        type === 'error' ? 'bg-red-950/90 border-red-500/60 text-red-100' : 'panel border-indigo-500/60'
    }`;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => el.remove(), 2600);
}

function closeModal(id) { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }
function openNewSpriteModal() { const el = document.getElementById('modal-new-sprite'); if (el) el.classList.remove('hidden'); }
function openShortcutsModal() { const el = document.getElementById('modal-shortcuts'); if (el) el.classList.remove('hidden'); }
function openExportModal() { window.location.href = 'studio.html?export=1'; }
function toggleZenMode() { window.location.href = 'studio.html'; }
function setNewDims(w, h) { document.getElementById('new-w').value = w; document.getElementById('new-h').value = h; }

function triggerStudioImport() {
    const inp = document.getElementById('studio-import-input');
    if (inp) inp.click();
}

function applyUiTheme(theme, save = true) {
    document.body.setAttribute('data-theme', theme);
    const sel = document.getElementById('sel-ui-theme');
    if (sel) sel.value = theme;
    if (save) {
        try {
            const p = JSON.parse(localStorage.getItem(LS_KEYS.PREFS) || '{}');
            p.theme = theme;
            localStorage.setItem(LS_KEYS.PREFS, JSON.stringify(p));
        } catch {}
    }
}

function loadSharedStorage() {
    try {
        const prefs = JSON.parse(localStorage.getItem(LS_KEYS.PREFS) || '{}');
        if (prefs.theme) applyUiTheme(prefs.theme, false);
        const libRaw = JSON.parse(localStorage.getItem(LS_KEYS.LIBRARY) || 'null');
        if (libRaw) {
            masterLibraryMemory = libRaw.library || [];
            animationSequenceFrameIndexList = libRaw.sequence || [];
        }
        const b = document.getElementById('lib-count-badge');
        if (b) { b.textContent = masterLibraryMemory.length; b.classList.toggle('hidden', !masterLibraryMemory.length); }
        const activeId = localStorage.getItem(LS_KEYS.ACTIVE_PROJ_ID);
        if (activeId) {
            const proj = JSON.parse(localStorage.getItem(LS_KEYS.PROJECT_PREFIX + activeId) || 'null');
            const lbl = document.getElementById('lbl-project-name');
            if (proj && lbl) lbl.textContent = proj.name || 'Untitled';
        }
    } catch {}
}

function confirmNewSprite() {
    const w = Math.max(4, Math.min(256, parseInt(document.getElementById('new-w').value, 10) || 32));
    const h = Math.max(4, Math.min(256, parseInt(document.getElementById('new-h').value, 10) || 32));
    const id = uid(), lId = uid(), fId = uid();
    const proj = {
        id, name: `Sprite ${w}x${h}`, width: w, height: h,
        layers: [{ id: lId, name: 'Layer 1', visible: true, locked: false, opacity: 100, blendMode: 'source-over' }],
        frames: [{ id: fId, duration: 120 }], tags: [], cels: {},
        activeLayerIdx: 0, activeFrameIdx: 0, fgColor: '#6366f1', bgColor: '#ffffff', fgAlpha: 255, updatedAt: Date.now()
    };
    try {
        localStorage.setItem(LS_KEYS.PROJECT_PREFIX + id, JSON.stringify(proj));
        localStorage.setItem(LS_KEYS.ACTIVE_PROJ_ID, id);
        let idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]');
        idx.unshift({ id, name: proj.name, width: w, height: h, updatedAt: Date.now() });
        localStorage.setItem(LS_KEYS.PROJECTS_INDEX, JSON.stringify(idx.slice(0, 30)));
    } catch {}
    window.location.href = 'studio.html';
}

function openProjectsModal() {
    const list = document.getElementById('projects-list');
    if (!list) return;
    const activeId = localStorage.getItem(LS_KEYS.ACTIVE_PROJ_ID);
    const renameInp = document.getElementById('input-rename-project');
    let idx = []; try { idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]'); } catch {}
    const cur = idx.find(p => p.id === activeId);
    if (renameInp && cur) renameInp.value = cur.name;

    list.innerHTML = '';
    idx.forEach(p => {
        const row = document.createElement('div');
        row.className = `p-2.5 rounded-lg surface flex items-center justify-between ${p.id === activeId ? 'border-indigo-500' : ''}`;
        const th = p.thumbnail ? `<img src="${p.thumbnail}" class="w-9 h-9 pixelated checkerboard rounded border border-theme flex-shrink-0">` : `<div class="w-9 h-9 checkerboard rounded border border-theme flex-shrink-0"></div>`;
        row.innerHTML = `<div class="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1" onclick="localStorage.setItem('${LS_KEYS.ACTIVE_PROJ_ID}','${p.id}'); window.location.href='studio.html';">${th}<div class="min-w-0"><div class="font-semibold truncate">${p.name}</div><div class="text-[10px] text-muted">${p.width}×${p.height}</div></div></div><button onclick="deleteSavedProject('${p.id}')" class="p-1 text-muted hover:text-red-400"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`;
        list.appendChild(row);
    });
    if (window.lucide) lucide.createIcons();
    document.getElementById('modal-projects').classList.remove('hidden');
}

function renameCurrentProject() {
    const n = document.getElementById('input-rename-project').value.trim();
    if (!n) return;
    const activeId = localStorage.getItem(LS_KEYS.ACTIVE_PROJ_ID);
    try {
        const proj = JSON.parse(localStorage.getItem(LS_KEYS.PROJECT_PREFIX + activeId) || 'null');
        if (proj) { proj.name = n; localStorage.setItem(LS_KEYS.PROJECT_PREFIX + activeId, JSON.stringify(proj)); }
        const idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]');
        const item = idx.find(p => p.id === activeId);
        if (item) item.name = n;
        localStorage.setItem(LS_KEYS.PROJECTS_INDEX, JSON.stringify(idx));
        const lbl = document.getElementById('lbl-project-name');
        if (lbl) lbl.textContent = n;
    } catch {}
    openProjectsModal();
}

function saveAsNewProject() {
    const activeId = localStorage.getItem(LS_KEYS.ACTIVE_PROJ_ID);
    try {
        const proj = JSON.parse(localStorage.getItem(LS_KEYS.PROJECT_PREFIX + activeId) || 'null');
        if (!proj) return;
        const nid = uid();
        proj.id = nid; proj.name = (proj.name || 'Sprite') + ' Copy';
        localStorage.setItem(LS_KEYS.PROJECT_PREFIX + nid, JSON.stringify(proj));
        localStorage.setItem(LS_KEYS.ACTIVE_PROJ_ID, nid);
        const idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]');
        idx.unshift({ id: nid, name: proj.name, width: proj.width, height: proj.height, updatedAt: Date.now() });
        localStorage.setItem(LS_KEYS.PROJECTS_INDEX, JSON.stringify(idx.slice(0, 30)));
    } catch {}
    openProjectsModal();
}

function deleteSavedProject(id) {
    const activeId = localStorage.getItem(LS_KEYS.ACTIVE_PROJ_ID);
    
    try {
        localStorage.removeItem(LS_KEYS.PROJECT_PREFIX + id);
        const idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]').filter(p => p.id !== id);
        localStorage.setItem(LS_KEYS.PROJECTS_INDEX, JSON.stringify(idx));
    } catch {}
    openProjectsModal();
}

function startTutorial() {
    localStorage.setItem('spriteforge_start_tut', '1');
    window.location.href = 'studio.html';
}

window.addEventListener('DOMContentLoaded', () => {
    if (window.lucide) lucide.createIcons();
    loadSharedStorage();
    const selTheme = document.getElementById('sel-ui-theme');
    if (selTheme) selTheme.addEventListener('change', e => applyUiTheme(e.target.value));
    const imp = document.getElementById('studio-import-input');
    if (imp) imp.addEventListener('change', e => {
        const file = e.target.files[0]; if (!file) return;
        const r = new FileReader();
        r.onload = ev => {
            if (file.name.endsWith('.json') || file.name.endsWith('.sprf') || file.name.endsWith('.sf')) {
                try {
                    const d = JSON.parse(ev.target.result); const nid = uid(); d.id = nid;
                    localStorage.setItem(LS_KEYS.PROJECT_PREFIX + nid, JSON.stringify(d));
                    localStorage.setItem(LS_KEYS.ACTIVE_PROJ_ID, nid);
                    window.location.href = 'studio.html';
                } catch { showToast('Invalid JSON', 'error'); }
            } else {
                const img = new Image();
                img.onload = () => {
                    const w = Math.min(256, img.width), h = Math.min(256, img.height);
                    const c = document.createElement('canvas'); c.width = w; c.height = h;
                    c.getContext('2d').drawImage(img, 0, 0, w, h);
                    const b64 = uint8ToBase64(new Uint8ClampedArray(c.getContext('2d').getImageData(0,0,w,h).data));
                    const nid = uid(), lid = uid(), fid = uid();
                    const proj = { id: nid, name: file.name.replace(/\.[^.]+$/, ''), width: w, height: h, layers: [{ id: lid, name: 'Imported', visible: true, locked: false, opacity: 100, blendMode: 'source-over' }], frames: [{ id: fid, duration: 120 }], tags: [], cels: { [`${lid}_${fid}`]: b64 }, activeLayerIdx: 0, activeFrameIdx: 0 };
                    localStorage.setItem(LS_KEYS.PROJECT_PREFIX + nid, JSON.stringify(proj));
                    localStorage.setItem(LS_KEYS.ACTIVE_PROJ_ID, nid);
                    window.location.href = 'studio.html';
                };
                img.src = ev.target.result;
            }
        };
        if (file.name.endsWith('.json')) r.readAsText(file); else r.readAsDataURL(file);
    });
});


let uiLayout = { swapSides: false, inspectorW: 256, timelineH: 176, toolsCols: 2 };
function openLayoutModal() { const m = document.getElementById('modal-layout'); if (m) m.classList.remove('hidden'); }
function togglePanelVis(id, show) { const el = document.getElementById(id); if (el) el.classList.toggle('hidden', !show); }
function toggleSwapSides() { uiLayout.swapSides = !uiLayout.swapSides; applyUiLayout(); }
function toggleToolsOrientation() { uiLayout.toolsCols = uiLayout.toolsCols === 2 ? 1 : 2; applyUiLayout(); }
function resetUiLayout() {
    uiLayout = { swapSides: false, inspectorW: 256, timelineH: 176, toolsCols: 2 };
    applyUiLayout();
    showToast('Layout reset to default', 'info');
}
function applyUiLayout() {
    // Works on Slicer, Stacker, Flipbook, etc. by swapping flex-row order!
    document.querySelectorAll('.tab-panel').forEach(sec => {
        if (sec.classList.contains('lg:flex-row')) {
            sec.style.flexDirection = uiLayout.swapSides ? 'row-reverse' : '';
        }
    });
    try { localStorage.setItem('spriteforge_layout_v2', JSON.stringify(uiLayout)); } catch {}
}
window.addEventListener('DOMContentLoaded', () => {
    try {
        const saved = JSON.parse(localStorage.getItem('spriteforge_layout_v2') || 'null');
        if (saved) { uiLayout = { ...uiLayout, ...saved }; applyUiLayout(); }
    } catch {}
});

let bigPreviewMode = null, bigPreviewRaf = null;
function openBigPreviewModal(mode) {
    bigPreviewMode = mode;
    const m = document.getElementById('modal-big-preview'); if(m) m.classList.remove('hidden');
    const c = document.getElementById('cnv-big-preview'), g = c ? c.getContext('2d') : null;
    if(!g) return; g.imageSmoothingEnabled = false;
    const drawBig = () => {
        if (!bigPreviewMode) return;
        const src = document.getElementById(bigPreviewMode === 'stacker' ? 'vs-pv' : 'cnv-studio-preview');
        if (src) { g.clearRect(0,0,c.width,c.height); g.drawImage(src, 0, 0, c.width, c.height); }
        bigPreviewRaf = requestAnimationFrame(drawBig);
    };
    drawBig();
}
function closeBigPreviewModal() { bigPreviewMode = null; if(bigPreviewRaf) cancelAnimationFrame(bigPreviewRaf); closeModal('modal-big-preview'); }

function clearAllLocalStorageData() {
    try { Object.keys(localStorage).forEach(k => { if (k.startsWith('spriteforge_')) localStorage.removeItem(k); }); } catch {}
    masterLibraryMemory = []; animationSequenceFrameIndexList = [];
    loadSharedStorage();
    if (typeof renderHomeRecentProjects === 'function') renderHomeRecentProjects();
    closeModal('modal-projects');
    showToast('Cleared all SpriteForge Local Storage!', 'info');
}


if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}


let _deferredPwaPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    _deferredPwaPrompt = e;
    if (!document.getElementById('btn-pwa-install')) {
        const hdr = document.querySelector('header .flex.items-center.gap-1\.5:last-child, header > div:last-child');
        if (hdr) {
            const btn = document.createElement('button');
            btn.id = 'btn-pwa-install';
            btn.className = 'px-2 py-1 rounded-md bg-indigo-600/90 hover:bg-indigo-500 text-white text-[11px] font-semibold flex items-center gap-1';
            btn.innerHTML = 'Install App';
            btn.onclick = async () => {
                if (!_deferredPwaPrompt) return;
                _deferredPwaPrompt.prompt();
                await _deferredPwaPrompt.userChoice;
                _deferredPwaPrompt = null;
                btn.remove();
            };
            hdr.prepend(btn);
        }
    }
});


if (window.__TAURI__ && window.__TAURI__.core) {
    window.saveFileCrossPlatform = function(filename, dataUrl, mime) {
        window.__TAURI__.core.invoke('save_file_dialog', { defaultName: filename, base64Data: dataUrl })
            .then(saved => { if (saved && typeof showToast === 'function') showToast('Saved ' + filename, 'success'); })
            .catch(() => {});
        return true;
    };
    window.addEventListener('load', () => {
        if (sessionStorage.getItem('sf_tauri_opened')) return;
        sessionStorage.setItem('sf_tauri_opened', '1');
        window.__TAURI__.core.invoke('get_launch_file').then(f => {
            if (!f) return;
            const bin = atob(f.base64), u8 = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
            if (f.name.endsWith('.aseprite') || f.name.endsWith('.ase')) {
                if (typeof importAsepriteBinary === 'function') importAsepriteBinary(u8.buffer, f.name);
            } else if (f.name.endsWith('.sprf') || f.name.endsWith('.sf') || f.name.endsWith('.json')) {
                try {
                    const d = JSON.parse(new TextDecoder().decode(u8));
                    studio.projectId = uid(); studio.projectName = f.name.replace(/\.(sprf|sf|sforge\.json|json)$/i, '');
                    document.getElementById('lbl-project-name').textContent = studio.projectName;
                    studio.width = d.width; studio.height = d.height; studio.layers = d.layers; studio.frames = d.frames; studio.tags = d.tags || [];
                    studio.cels = {};
                    for (const k in d.cels) studio.cels[k] = typeof d.cels[k] === 'string' ? base64ToUint8(d.cels[k]) : new Uint8ClampedArray(d.cels[k]);
                    studio.activeLayerIdx = 0; studio.activeFrameIdx = 0;
                    pushHistory(); fitCanvasToView(); renderAllStudio();
                    showToast('Opened ' + f.name, 'success');
                } catch {}
            }
        }).catch(() => {});
    });
}
