function navigateTo(p){ saveEverythingToLocalStorage(); window.location.href=p; }
if (window.lucide) lucide.createIcons();

        /* =========================================================
           LOCAL STORAGE PERSISTENCE
        ========================================================= */
        const LS_KEYS = {
            PROJECTS_INDEX: 'spriteforge_projects_index_v2',
            PROJECT_PREFIX: 'spriteforge_proj_v2_',
            ACTIVE_PROJ_ID: 'spriteforge_active_proj_v2',
            LIBRARY: 'spriteforge_library_v2',
            PREFS: 'spriteforge_prefs_v2'
        };
        function uint8ToBase64(u8) { let bin=''; for(let i=0;i<u8.length;i+=0x8000) bin+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(bin); }
        function base64ToUint8(b64) { const bin=atob(b64), u8=new Uint8ClampedArray(bin.length); for(let i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i); return u8; }

        let saveTimer = null;
        function scheduleAutoSave() {
            document.getElementById('lbl-save-status').innerHTML = `<i data-lucide="loader-2" class="w-3 h-3 animate-spin"></i> Saving...`;
            clearTimeout(saveTimer); saveTimer = setTimeout(saveEverythingToLocalStorage, 300);
        }
        function serializeStudioProject() {
            const celsB64 = {}; for (const k in studio.cels) celsB64[k] = uint8ToBase64(studio.cels[k]);
            return {
                id: studio.projectId, name: studio.projectName, width: studio.width, height: studio.height,
                layers: studio.layers, frames: studio.frames, tags: studio.tags, cels: celsB64,
                activeLayerIdx: studio.activeLayerIdx, activeFrameIdx: studio.activeFrameIdx,
                fgColor: studio.fgColor, bgColor: studio.bgColor, fgAlpha: studio.fgAlpha,
                currentPalette: studio.currentPalette, updatedAt: Date.now()
            };
        }
        function saveEverythingToLocalStorage() {
            try {
                localStorage.setItem(LS_KEYS.PROJECT_PREFIX + studio.projectId, JSON.stringify(serializeStudioProject()));
                localStorage.setItem(LS_KEYS.ACTIVE_PROJ_ID, studio.projectId);
                const thumbCnv = document.createElement('canvas');
                composeFrameToCanvas(0, thumbCnv, true);
                const thumbUrl = thumbCnv.toDataURL('image/png');
                let idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]');
                const entry = { id: studio.projectId, name: studio.projectName, width: studio.width, height: studio.height, thumbnail: thumbUrl, updatedAt: Date.now() };
                const pos = idx.findIndex(p => p.id === studio.projectId);
                if (pos >= 0) idx[pos] = entry; else idx.unshift(entry);
                localStorage.setItem(LS_KEYS.PROJECTS_INDEX, JSON.stringify(idx.slice(0, 30)));
                localStorage.setItem(LS_KEYS.LIBRARY, JSON.stringify({ library: masterLibraryMemory, sequence: animationSequenceFrameIndexList }));
                localStorage.setItem(LS_KEYS.PREFS, JSON.stringify({ theme: document.body.getAttribute('data-theme') || 'midnight', timelineCollapsed: studio.timelineCollapsed }));
                document.getElementById('lbl-save-status').innerHTML = `<i data-lucide="check-circle-2" class="w-3 h-3"></i> Saved`;
                if (window.lucide) lucide.createIcons();
                
            } catch {}
        }
        function loadProjectById(id) {
            try {
                const raw = localStorage.getItem(LS_KEYS.PROJECT_PREFIX + id); if (!raw) return false;
                const d = JSON.parse(raw);
                studio.projectId = d.id; studio.projectName = d.name || 'Untitled';
                studio.width = d.width; studio.height = d.height;
                studio.layers = d.layers; studio.frames = d.frames; studio.tags = d.tags || [];
                studio.cels = {}; for (const k in d.cels) studio.cels[k] = base64ToUint8(d.cels[k]);
                studio.activeLayerIdx = Math.min(d.activeLayerIdx || 0, studio.layers.length - 1);
                studio.activeFrameIdx = Math.min(d.activeFrameIdx || 0, studio.frames.length - 1);
                if (d.fgColor) setFgColor(d.fgColor); if (d.bgColor) setBgColor(d.bgColor);
                if (d.currentPalette) { studio.currentPalette = d.currentPalette; renderPaletteGrid(); }
                document.getElementById('lbl-project-name').textContent = studio.projectName;
                studio.history = []; studio.historyIdx = -1; pushHistory(false);
                fitCanvasToView(); renderAllStudio();
                return true;
            } catch { return false; }
        }
        function loadFromLocalStorageOnBoot() {
            try {
                const prefs = JSON.parse(localStorage.getItem(LS_KEYS.PREFS) || '{}');
                if (prefs.theme) applyUiTheme(prefs.theme, false);
                if (prefs.timelineCollapsed) toggleTimelineCollapse(true);
                const libRaw = JSON.parse(localStorage.getItem(LS_KEYS.LIBRARY) || 'null');
                if (libRaw) { masterLibraryMemory = libRaw.library || []; animationSequenceFrameIndexList = libRaw.sequence || []; updateSystemBadgeStates(); }
                const activeId = localStorage.getItem(LS_KEYS.ACTIVE_PROJ_ID);
                if (activeId && loadProjectById(activeId)) return true;
            } catch {}
            return false;
        }
        function renderHomeRecentProjects() {
            const box = document.getElementById('home-recent-projects'); if (!box) return;
            let idx = []; try { idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]'); } catch {}
            if (!idx.length) { box.innerHTML = `<div class="col-span-full panel rounded-xl p-4 text-xs text-muted">No saved projects yet — create one above!</div>`; return; }
            box.innerHTML = '';
            idx.slice(0, 8).forEach(p => {
                const card = document.createElement('button');
                card.className = 'panel rounded-xl p-3 text-left hover:border-indigo-500 transition group';
                card.onclick = () => { loadProjectById(p.id); switchTab('maker-tab'); };
                const thumbHtml = p.thumbnail
                    ? `<img src="${p.thumbnail}" class="w-16 h-16 pixelated group-hover:scale-110 transition">`
                    : `<i data-lucide="image" class="w-6 h-6 text-muted"></i>`;
                card.innerHTML = `<div class="w-full h-20 checkerboard rounded-lg mb-2.5 flex items-center justify-center overflow-hidden border border-theme">${thumbHtml}</div><div class="font-bold text-xs truncate">${p.name}</div><div class="text-[10px] text-muted mt-0.5">${p.width}×${p.height} • ${new Date(p.updatedAt).toLocaleDateString()}</div>`;
                box.appendChild(card);
            });
            if (window.lucide) lucide.createIcons();
        }

        function renderTemplateThumbnails() {
            const drawPixels = (ctx, rectList) => {
                rectList.forEach(([x, y, w, h, col]) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); });
            };
            const cSlime = document.getElementById('tpl-cnv-slime');
            if (cSlime) {
                const ctx = cSlime.getContext('2d'); ctx.clearRect(0,0,32,32);
                drawPixels(ctx, [[9,26,14,2,'rgba(0,0,0,0.45)'],[8,12,16,14,'#10b981'],[10,10,12,3,'#34d399'],[11,16,2,3,'#0f172a'],[19,16,2,3,'#0f172a'],[11,13,3,2,'#a7f3d0']]);
            }
            const cSword = document.getElementById('tpl-cnv-sword');
            if (cSword) {
                const ctx = cSword.getContext('2d'); ctx.clearRect(0,0,32,32);
                drawPixels(ctx, [[15,5,2,16,'#cbd5e1'],[14,7,1,13,'#f8fafc'],[11,20,10,2,'#f59e0b'],[15,22,2,5,'#78350f']]);
            }
            const cCoin = document.getElementById('tpl-cnv-coin');
            if (cCoin) {
                const ctx = cCoin.getContext('2d'); ctx.clearRect(0,0,32,32);
                drawPixels(ctx, [[11,9,10,14,'#f59e0b'],[12,11,8,10,'#fde047'],[15,13,2,6,'#f59e0b']]);
            }
            const cSheet = document.getElementById('tpl-cnv-sheet');
            if (cSheet) {
                const ctx = cSheet.getContext('2d'); ctx.clearRect(0,0,48,32);
                drawPixels(ctx, [[4,8,10,12,'#10b981'],[6,11,2,2,'#0f172a'],[10,11,2,2,'#0f172a'],[20,10,10,10,'#34d399'],[22,12,2,2,'#0f172a'],[26,12,2,2,'#0f172a'],[36,6,8,14,'#f59e0b']]);
                ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 1;
                ctx.strokeRect(3.5, 7.5, 11, 13); ctx.strokeRect(19.5, 9.5, 11, 11); ctx.strokeRect(35.5, 5.5, 9, 15);
            }
        }

        /* =========================================================
           GAME-STYLE INTERACTIVE TUTORIAL
        ========================================================= */
        const TUTORIAL_STEPS = [
            { tab: 'maker-tab', target: '#studio-viewport', action: 'draw', title: 'Quest 1: Paint on the Canvas!', desc: 'Use your mouse or finger to draw at least one stroke on the pixel canvas. (Objective auto-completes when you paint!)' },
            { tab: 'maker-tab', target: '#tut-mirror-group', action: 'mirror', title: 'Quest 2: Turn On Mirror Painting', desc: 'Click the X or Y Mirror button so both sides of your sprite paint symmetrically in real time!' },
            { tab: 'maker-tab', target: '#tut-palette-box', action: 'palette', title: 'Quest 3: Auto-Extract Gradient Palette', desc: 'Click the Wand icon in the Palette box to automatically extract colors and build light-to-dark shading gradients!' },
            { tab: 'maker-tab', target: '#tut-fx-group', action: 'shade', title: 'Quest 4: Apply Auto Dark Gradient', desc: 'Click "Auto Dark Gradient" to instantly shade your sprite with top-lit highlights and cool shadows!' },
            { tab: 'maker-tab', target: '#tut-preview-box', action: 'play', title: 'Quest 5: Play Live Animation', desc: 'Press Play (or Enter) in the Preview box to watch your sprite animate!' }
        ];
        let tutIdx = -1;
        function startTutorial() { tutIdx = 0; showTutorialStep(); }
        function endTutorial() {
            document.querySelectorAll('.tut-highlight').forEach(el => el.classList.remove('tut-highlight'));
            document.getElementById('tutorial-card').classList.add('hidden');
            tutIdx = -1;
        }
        function completeTutorialAction(actionName) {
            if (tutIdx < 0 || tutIdx >= TUTORIAL_STEPS.length) return;
            if (TUTORIAL_STEPS[tutIdx].action === actionName) {
                showToast(`✓ Quest ${tutIdx + 1} Complete! +100 XP`, 'success');
                setTimeout(() => { if (tutIdx >= 0) nextTutorialStep(); }, 650);
            }
        }
        function nextTutorialStep() { if (tutIdx < TUTORIAL_STEPS.length - 1) { tutIdx++; showTutorialStep(); } else { endTutorial(); showToast('All Tutorial Quests Complete! +500 XP', 'success'); } }
        function prevTutorialStep() { if (tutIdx > 0) { tutIdx--; showTutorialStep(); } }
        function showTutorialStep() {
            document.querySelectorAll('.tut-highlight').forEach(el => el.classList.remove('tut-highlight'));
            const s = TUTORIAL_STEPS[tutIdx];
            switchTab(s.tab);
            const el = document.querySelector(s.target);
            if (el) el.classList.add('tut-highlight');
            document.getElementById('tut-step-badge').textContent = `Quest ${tutIdx + 1} / ${TUTORIAL_STEPS.length} • Interactive`;
            document.getElementById('tut-title').textContent = s.title;
            document.getElementById('tut-desc').textContent = s.desc;
            document.getElementById('tut-prev').disabled = tutIdx === 0;
            document.getElementById('tut-next').textContent = tutIdx === TUTORIAL_STEPS.length - 1 ? 'Finish ✓' : 'Skip Step →';
            document.getElementById('tutorial-card').classList.remove('hidden');
        }

        /* =========================================================
           THEME, ZEN MODE, MODALS & TABS
        ========================================================= */
        function applyUiTheme(theme, save = true) { document.body.setAttribute('data-theme', theme); document.getElementById('sel-ui-theme').value = theme; if (save) scheduleAutoSave(); }
        document.getElementById('sel-ui-theme').addEventListener('change', e => applyUiTheme(e.target.value));
        let zenMode = false;
        function toggleZenMode() {
            zenMode = !zenMode;
            document.getElementById('dock-inspector').classList.toggle('hidden', zenMode);
            document.getElementById('dock-timeline').classList.toggle('hidden', zenMode);
            fitCanvasToView();
        }
        function toggleTimelineCollapse(force = null) {
            const dock = document.getElementById('dock-timeline'), body = document.getElementById('timeline-body');
            studio.timelineCollapsed = force !== null ? force : !studio.timelineCollapsed;
            dock.style.height = studio.timelineCollapsed ? '32px' : '176px';
            body.classList.toggle('hidden', studio.timelineCollapsed);
            scheduleAutoSave();
        }

        function openProjectsModal() {
            document.getElementById('input-rename-project').value = studio.projectName;
            const list = document.getElementById('projects-list'); list.innerHTML = '';
            let idx = []; try { idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]'); } catch {}
            idx.forEach(p => {
                const row = document.createElement('div');
                row.className = `p-2.5 rounded-lg surface flex items-center justify-between ${p.id === studio.projectId ? 'border-indigo-500' : ''}`;
                const th = p.thumbnail ? `<img src="${p.thumbnail}" class="w-9 h-9 pixelated checkerboard rounded border border-theme flex-shrink-0">` : `<div class="w-9 h-9 checkerboard rounded border border-theme flex-shrink-0"></div>`;
                row.innerHTML = `<div class="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1" onclick="loadProjectById('${p.id}'); closeModal('modal-projects'); switchTab('maker-tab');">${th}<div class="min-w-0"><div class="font-semibold truncate">${p.name}</div><div class="text-[10px] text-muted">${p.width}×${p.height}</div></div></div><button onclick="deleteSavedProject('${p.id}')" class="p-1 text-muted hover:text-red-400"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`;
                list.appendChild(row);
            });
            if (window.lucide) lucide.createIcons(); document.getElementById('modal-projects').classList.remove('hidden');
        }
        function renameCurrentProject() { const n=document.getElementById('input-rename-project').value.trim(); if(!n)return; studio.projectName=n; document.getElementById('lbl-project-name').textContent=n; saveEverythingToLocalStorage(); openProjectsModal(); }
        function saveAsNewProject() { studio.projectId=uid(); studio.projectName+=' Copy'; document.getElementById('lbl-project-name').textContent=studio.projectName; saveEverythingToLocalStorage(); openProjectsModal(); }
        function deleteSavedProject(id) {
            try {
                localStorage.removeItem(LS_KEYS.PROJECT_PREFIX + id);
                const rest = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]').filter(p => p.id !== id);
                localStorage.setItem(LS_KEYS.PROJECTS_INDEX, JSON.stringify(rest));
                if (id === studio.projectId) {
                    if (rest.length) loadProjectById(rest[0].id);
                    else loadTemplateSprite('slime');
                }
            } catch {}
            
            if (!document.getElementById('modal-projects').classList.contains('hidden')) openProjectsModal();
            showToast('Deleted project from Local Storage', 'info');
        }
        function clearAllLocalStorageData() {
            try { Object.keys(localStorage).forEach(k => { if (k.startsWith('spriteforge_')) localStorage.removeItem(k); }); } catch {}
            masterLibraryMemory = []; animationSequenceFrameIndexList = [];
            updateSystemBadgeStates(); loadTemplateSprite('slime'); 
            closeModal('modal-projects');
            showToast('Cleared all SpriteForge Local Storage!', 'info');
        }

        function showToast(msg, type = 'info') {
            const c = document.getElementById('toast-container'), el = document.createElement('div');
            el.className = `px-3 py-2 rounded-lg border text-xs font-medium shadow-xl pointer-events-auto ${type==='success'?'bg-emerald-950/90 border-emerald-500/60 text-emerald-100':type==='error'?'bg-red-950/90 border-red-500/60 text-red-100':'panel border-indigo-500/60'}`;
            el.textContent = msg; c.appendChild(el); setTimeout(() => el.remove(), 2600);
        }
        function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
        function openNewSpriteModal() { document.getElementById('modal-new-sprite').classList.remove('hidden'); }
        function openResizeModal() { document.getElementById('resize-w').value=studio.width; document.getElementById('resize-h').value=studio.height; document.getElementById('modal-resize').classList.remove('hidden'); }
        function openCanvasExtrasModal() { document.getElementById('modal-canvas-extras').classList.remove('hidden'); }
        function openExportModal() { document.getElementById('modal-export').classList.remove('hidden'); }
        function openShortcutsModal() { document.getElementById('modal-shortcuts').classList.remove('hidden'); }
        function openTagModal() { document.getElementById('tag-from').max=studio.frames.length; document.getElementById('tag-to').max=studio.frames.length; document.getElementById('tag-from').value=studio.activeFrameIdx+1; document.getElementById('tag-to').value=studio.frames.length; document.getElementById('modal-tag').classList.remove('hidden'); }
        function openAdjustModal() { ['hue','sat','lit'].forEach(k=>{document.getElementById('adj-'+k).value=0; document.getElementById('lbl-adj-'+k).textContent=k==='hue'?'0°':'0%';}); document.getElementById('modal-adjust').classList.remove('hidden'); }
        function setNewDims(w, h) { document.getElementById('new-w').value = w; document.getElementById('new-h').value = h; }

        let masterLibraryMemory = [], currentPlaybackActiveState = false, animationSequenceFrameIndexList = [], animationTimerIntervalId = null, activePlaybackCycleCounter = 0;

        function switchTab(targetId) {
            if (targetId === 'maker-tab') { requestAnimationFrame(() => { fitCanvasToView(); renderStudioViewport(); }); return; }
            saveEverythingToLocalStorage();
            window.location.href = ({'home-tab':'index.html','slice-tab':'slicer.html','library-tab':'vault.html','anim-tab':'flipbook.html','stacker-tab':'stacker.html','tilemap-tab':'tilemap.html'})[targetId] || 'index.html';
        }

        /* =========================================================
           CORE STUDIO STATE & PALETTES
        ========================================================= */
        const PALETTES = {
            endesga32: ['#be4a2f','#d77643','#ead4aa','#e4a672','#b86f50','#733e39','#3e2731','#a22633','#e43b44','#f77622','#feae34','#fee761','#63c74d','#3e8948','#265c42','#193c3e','#124e89','#0099db','#2ce8f5','#ffffff','#c0cbdc','#8b9bb4','#5a6988','#3a4466','#262b44','#181425','#ff0044','#68386c','#b55088','#f6757a','#e8b796','#c28569'],
            pico8: ['#000000','#1D2B53','#7E2553','#008751','#AB5236','#5F574F','#C2C3C7','#FFF1E8','#FF004D','#FFA300','#FFEC27','#00E436','#29ADFF','#83769C','#FF77A8','#FFCCAA'],
            db32: ['#000000','#222034','#45283c','#663931','#8f563b','#df7126','#d9a066','#eec39a','#fbf236','#99e550','#6abe30','#37946e','#4b692f','#524b24','#323c39','#3f3f74','#306082','#5b6ee1','#639bff','#5fcde4','#cbdbfc','#ffffff','#9badb7','#847e87','#696a6a','#595652','#76428a','#ac3232','#d95763','#d77bba','#8f974a','#8a6f30'],
            sweetie16: ['#1a1c2c','#5d275d','#b13e53','#ef7d57','#ffcd75','#a7f070','#38b764','#257179','#29366f','#3b5dc9','#41a6f6','#73eff7','#f4f4f4','#94b0c2','#566c86','#333c57'],
            gameboy: ['#0f380f','#306230','#8bac0f','#9bbc0f'],
            mono: Array.from({length:16}, (_,i)=>{ const v = Math.round(i*255/15).toString(16).padStart(2,'0'); return `#${v}${v}${v}`; })
        };

        const studio = {
            projectId: 'default_slime', projectName: 'Slime Sprite', width: 32, height: 32,
            layers: [], frames: [], cels: {}, tags: [], activeLayerIdx: 0, activeFrameIdx: 0,
            zoom: 12, panX: 0, panY: 0, tool: 'pencil', brushSize: 1, brushShape: 'square',
            pixelPerfect: true, symmetry: 'none', mirrorH: false, mirrorV: false, radialSym: 0, tiledMode: 'none', tolerance: 0,
            fgColor: '#6366f1', bgColor: '#ffffff', fgAlpha: 255, showGrid: true, tileGridSize: 0, onionSkin: false, valueFilter: false, customStamp: null,
            selection: null, clipboard: null, history: [], historyIdx: -1,
            previewPlaying: false, previewTimer: null, previewFrame: 0, previewDir: 1,
            hue: 239, sat: 0.75, val: 0.95, currentPalette: [...PALETTES.endesga32], timelineCollapsed: false
        };

        const cnvDisplay = document.getElementById('cnv-studio-display'), cnvOverlay = document.getElementById('cnv-studio-overlay'), ctxOverlay = cnvOverlay.getContext('2d');
        const canvasStage = document.getElementById('canvas-stage'), viewportEl = document.getElementById('studio-viewport'), cnvPreview = document.getElementById('cnv-studio-preview');

        function uid() { return Math.random().toString(36).slice(2, 10); }
        function celKey(lId, fId) { return `${lId}_${fId}`; }
        function hexToRgba(hex, alpha = 255) { const h = hex.replace('#',''); return [parseInt(h.slice(0,2),16)||0, parseInt(h.slice(2,4),16)||0, parseInt(h.slice(4,6),16)||0, alpha]; }
        function rgbaToHex(r, g, b) { return '#' + [r,g,b].map(v => Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join(''); }
        function hsvToRgb(h, s, v) { let f=(n,k=(n+h/60)%6)=>v-v*s*Math.max(Math.min(k,4-k,1),0); return [Math.round(f(5)*255),Math.round(f(3)*255),Math.round(f(1)*255)]; }
        function rgbToHsv(r, g, b) {
            r/=255; g/=255; b/=255; const max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min; let h=0;
            if(d!==0){ if(max===r)h=((g-b)/d)%6; else if(max===g)h=(b-r)/d+2; else h=(r-g)/d+4; h=Math.round(h*60); if(h<0)h+=360; }
            return [h, max===0?0:d/max, max];
        }

        function toggleMirrorAxis(axis) {
            if (axis === 'h') studio.mirrorH = !studio.mirrorH;
            if (axis === 'v') studio.mirrorV = !studio.mirrorV;
            studio.symmetry = (studio.mirrorH && studio.mirrorV) ? 'both' : studio.mirrorH ? 'h' : studio.mirrorV ? 'v' : 'none';
            document.getElementById('btn-mirror-h').style.background = studio.mirrorH ? 'var(--accent)' : '';
            document.getElementById('btn-mirror-h').classList.toggle('text-white', studio.mirrorH);
            document.getElementById('btn-mirror-v').style.background = studio.mirrorV ? 'var(--accent)' : '';
            document.getElementById('btn-mirror-v').classList.toggle('text-white', studio.mirrorV);
            renderStudioViewport();
            if (studio.mirrorH || studio.mirrorV) completeTutorialAction('mirror');
        }

        function getActiveCelBuffer(create = true) {
            const l = studio.layers[studio.activeLayerIdx], f = studio.frames[studio.activeFrameIdx];
            if (!l || !f) return null;
            const k = celKey(l.id, f.id);
            if (!studio.cels[k] && create) studio.cels[k] = new Uint8ClampedArray(studio.width * studio.height * 4);
            return studio.cels[k] || null;
        }
        function pushHistory(save = true) {
            const celsClone = {}; for (const k in studio.cels) celsClone[k] = new Uint8ClampedArray(studio.cels[k]);
            studio.history = studio.history.slice(0, studio.historyIdx + 1);
            studio.history.push({ width: studio.width, height: studio.height, layers: JSON.parse(JSON.stringify(studio.layers)), frames: JSON.parse(JSON.stringify(studio.frames)), tags: JSON.parse(JSON.stringify(studio.tags)), cels: celsClone, activeLayerIdx: studio.activeLayerIdx, activeFrameIdx: studio.activeFrameIdx });
            if (studio.history.length > 40) studio.history.shift();
            studio.historyIdx = studio.history.length - 1;
            updateUndoRedoButtons();
            if (save) scheduleAutoSave();
        }
        function restoreHistory(idx) {
            const snap = studio.history[idx]; if (!snap) return;
            studio.width=snap.width; studio.height=snap.height; studio.layers=JSON.parse(JSON.stringify(snap.layers)); studio.frames=JSON.parse(JSON.stringify(snap.frames)); studio.tags=JSON.parse(JSON.stringify(snap.tags));
            studio.cels={}; for(const k in snap.cels) studio.cels[k]=new Uint8ClampedArray(snap.cels[k]);
            studio.activeLayerIdx=Math.min(snap.activeLayerIdx,studio.layers.length-1); studio.activeFrameIdx=Math.min(snap.activeFrameIdx,studio.frames.length-1);
            studio.selection=null; updateSelectionBar(); updateUndoRedoButtons(); renderAllStudio(); scheduleAutoSave();
        }
        function undoStudio() { if (studio.historyIdx > 0) restoreHistory(--studio.historyIdx); }
        function redoStudio() { if (studio.historyIdx < studio.history.length - 1) restoreHistory(++studio.historyIdx); }
        function updateUndoRedoButtons() { document.getElementById('btn-undo').disabled = studio.historyIdx <= 0; document.getElementById('btn-redo').disabled = studio.historyIdx >= studio.history.length - 1; }

        /* =========================================================
           COMPOSITING & RENDERING
        ========================================================= */
        function composeFrameToCanvas(frameIdx, targetCanvas, ignoreOnion = false) {
            const w = studio.width, h = studio.height; targetCanvas.width = w; targetCanvas.height = h;
            const ctx = targetCanvas.getContext('2d'); ctx.clearRect(0,0,w,h);
            const temp = document.createElement('canvas'); temp.width=w; temp.height=h; const tCtx=temp.getContext('2d');
            if (!ignoreOnion && studio.onionSkin) {
                if (frameIdx > 0) drawOnionFrame(ctx, temp, tCtx, frameIdx-1, w, h, [244,63,94], 0.28);
                if (frameIdx < studio.frames.length-1) drawOnionFrame(ctx, temp, tCtx, frameIdx+1, w, h, [56,189,248], 0.25);
            }
            const f = studio.frames[frameIdx]; if (!f) return;
            studio.layers.forEach(l => {
                if (!l.visible) return;
                const buf = studio.cels[celKey(l.id, f.id)]; if (!buf) return;
                tCtx.putImageData(new ImageData(buf, w, h), 0, 0);
                ctx.save(); ctx.globalAlpha = l.opacity / 100; ctx.globalCompositeOperation = l.blendMode || 'source-over'; ctx.drawImage(temp, 0, 0); ctx.restore();
            });
        }
        function drawOnionFrame(ctx, temp, tCtx, fIdx, w, h, tint, alpha) {
            const f = studio.frames[fIdx]; ctx.save(); ctx.globalAlpha = alpha;
            studio.layers.forEach(l => {
                if (!l.visible) return;
                const buf = studio.cels[celKey(l.id, f.id)]; if (!buf) return;
                const tinted = new Uint8ClampedArray(buf);
                for (let i=0;i<tinted.length;i+=4) if (tinted[i+3]>0) { tinted[i]=tint[0]; tinted[i+1]=tint[1]; tinted[i+2]=tint[2]; }
                tCtx.putImageData(new ImageData(tinted,w,h),0,0); ctx.drawImage(temp,0,0);
            });
            ctx.restore();
        }

        let previewShapePoints = null;
        function renderStudioViewport() {
            const w = studio.width, h = studio.height;
            composeFrameToCanvas(studio.activeFrameIdx, cnvDisplay, false);
            const dispW = Math.max(1, Math.round(w * studio.zoom)), dispH = Math.max(1, Math.round(h * studio.zoom));
            cnvDisplay.style.width=dispW+'px'; cnvDisplay.style.height=dispH+'px';
            canvasStage.style.width=dispW+'px'; canvasStage.style.height=dispH+'px';
            canvasStage.style.transform=`translate(${studio.panX}px, ${studio.panY}px)`;
            cnvOverlay.width=dispW; cnvOverlay.height=dispH; cnvOverlay.style.width=dispW+'px'; cnvOverlay.style.height=dispH+'px';
            ctxOverlay.clearRect(0,0,dispW,dispH);

            if (previewShapePoints && previewShapePoints.length) {
                ctxOverlay.fillStyle = studio.fgColor; ctxOverlay.globalAlpha = 0.75;
                previewShapePoints.forEach(([px,py]) => { if(px>=0&&px<w&&py>=0&&py<h) ctxOverlay.fillRect(px*studio.zoom,py*studio.zoom,studio.zoom,studio.zoom); });
                ctxOverlay.globalAlpha = 1;
            }
            if (studio.selection && studio.selection.floatingData) {
                const s = studio.selection, tmp = document.createElement('canvas'); tmp.width=s.floatW; tmp.height=s.floatH;
                tmp.getContext('2d').putImageData(new ImageData(s.floatingData,s.floatW,s.floatH),0,0);
                ctxOverlay.imageSmoothingEnabled=false; ctxOverlay.drawImage(tmp,s.floatX*studio.zoom,s.floatY*studio.zoom,s.floatW*studio.zoom,s.floatH*studio.zoom);
            }
            if (studio.showGrid && studio.zoom >= 4) {
                ctxOverlay.strokeStyle='rgba(128,136,155,0.16)'; ctxOverlay.lineWidth=1; ctxOverlay.beginPath();
                for(let x=1;x<w;x++){const px=Math.floor(x*studio.zoom)+0.5;ctxOverlay.moveTo(px,0);ctxOverlay.lineTo(px,dispH);}
                for(let y=1;y<h;y++){const py=Math.floor(y*studio.zoom)+0.5;ctxOverlay.moveTo(0,py);ctxOverlay.lineTo(dispW,py);}
                ctxOverlay.stroke();
            }
            if (studio.symmetry !== 'none') {
                ctxOverlay.strokeStyle='rgba(245, 158, 11, 0.8)'; ctxOverlay.setLineDash([4,4]); ctxOverlay.lineWidth=1.5; ctxOverlay.beginPath();
                if(studio.symmetry==='h'||studio.symmetry==='both'){const mx=Math.floor((w/2)*studio.zoom)+0.5;ctxOverlay.moveTo(mx,0);ctxOverlay.lineTo(mx,dispH);}
                if(studio.symmetry==='v'||studio.symmetry==='both'){const my=Math.floor((h/2)*studio.zoom)+0.5;ctxOverlay.moveTo(0,my);ctxOverlay.lineTo(dispW,my);}
                ctxOverlay.stroke(); ctxOverlay.setLineDash([]);
            }
            if (studio.selection) {
                const s=studio.selection, sx=(s.floatingData?s.floatX:s.x)*studio.zoom, sy=(s.floatingData?s.floatY:s.y)*studio.zoom, sw=(s.floatingData?s.floatW:s.w)*studio.zoom, sh=(s.floatingData?s.floatH:s.h)*studio.zoom;
                ctxOverlay.strokeStyle='#fff'; ctxOverlay.lineWidth=1.5; ctxOverlay.setLineDash([4,4]); ctxOverlay.strokeRect(sx+0.5,sy+0.5,sw-1,sh-1); ctxOverlay.setLineDash([]);
            }
            document.getElementById('lbl-zoom').textContent = Math.round(studio.zoom*100)+'%';
            document.getElementById('status-size').textContent = `${w}×${h}`;
            const activeL = studio.layers[studio.activeLayerIdx];
            document.getElementById('status-cel').textContent = `${activeL?activeL.name:'Layer'} • Frame ${studio.activeFrameIdx+1}/${studio.frames.length}`;
            if (!studio.previewPlaying) renderPreviewFrame(studio.activeFrameIdx);
        }
        function renderPreviewFrame(fIdx) { if (fIdx>=0 && fIdx<studio.frames.length) composeFrameToCanvas(fIdx, cnvPreview, true); }
        function fitCanvasToView() {
            const rect = viewportEl.getBoundingClientRect();
            const availW = Math.max(80, rect.width - 40), availH = Math.max(80, rect.height - 40);
            studio.zoom = Math.max(1, Math.min(32, Math.floor(Math.min(availW/studio.width, availH/studio.height))));
            studio.panX = 0; studio.panY = 0; renderStudioViewport();
        }
        function adjustZoom(delta) { studio.zoom = Math.max(1, Math.min(40, studio.zoom + delta)); renderStudioViewport(); }

        /* =========================================================
           DRAWING, AUTO DARK GRADIENT & AUTO-PALETTE
        ========================================================= */
        function plotPixelRaw(buf, x, y, r, g, b, a, mode = 'paint') {
            const w=studio.width, h=studio.height, coords=[[x,y]];
            if(studio.symmetry==='h'||studio.symmetry==='both') coords.push([w-1-x,y]);
            if(studio.symmetry==='v'||studio.symmetry==='both') coords.push([x,h-1-y]);
            if(studio.symmetry==='both') coords.push([w-1-x,h-1-y]);
            if (studio.radialSym > 0) {
                const cx0 = (w - 1) / 2, cy0 = (h - 1) / 2, dx0 = x - cx0, dy0 = y - cy0;
                for (let k = 1; k < studio.radialSym; k++) {
                    const ang = (k * Math.PI * 2) / studio.radialSym;
                    coords.push([Math.round(cx0 + dx0 * Math.cos(ang) - dy0 * Math.sin(ang)), Math.round(cy0 + dx0 * Math.sin(ang) + dy0 * Math.cos(ang))]);
                }
            }
            coords.forEach(([cx,cy]) => {
                if(studio.tiledMode==='both'||studio.tiledMode==='x') cx=((cx%w)+w)%w;
                if(studio.tiledMode==='both'||studio.tiledMode==='y') cy=((cy%h)+h)%h;
                if(cx<0||cx>=w||cy<0||cy>=h) return;
                if(studio.selection && !studio.selection.floatingData && !studio.selection.mask[cy*w+cx]) return;
                const idx=(cy*w+cx)*4;
                if(mode==='erase') { buf[idx]=buf[idx+1]=buf[idx+2]=buf[idx+3]=0; }
                else if(mode==='shade-up'||mode==='shade-down') {
                    if(buf[idx+3]===0) return; const d=mode==='shade-up'?18:-18;
                    buf[idx]=Math.max(0,Math.min(255,buf[idx]+d)); buf[idx+1]=Math.max(0,Math.min(255,buf[idx+1]+d)); buf[idx+2]=Math.max(0,Math.min(255,buf[idx+2]+d));
                } else if(a===255) { buf[idx]=r; buf[idx+1]=g; buf[idx+2]=b; buf[idx+3]=255; }
                else if(a>0) {
                    const sa=a/255, da=buf[idx+3]/255, outA=sa+da*(1-sa);
                    if(outA>0){ buf[idx]=Math.round((r*sa+buf[idx]*da*(1-sa))/outA); buf[idx+1]=Math.round((g*sa+buf[idx+1]*da*(1-sa))/outA); buf[idx+2]=Math.round((b*sa+buf[idx+2]*da*(1-sa))/outA); buf[idx+3]=Math.round(outA*255); }
                }
            });
        }
        function stampBrush(buf, cx, cy, r, g, b, a, mode='paint') {
            const sz=studio.brushSize, half=Math.floor(sz/2), rSq=(sz/2)**2;
            for(let dy=0;dy<sz;dy++) for(let dx=0;dx<sz;dx++){
                if(studio.brushShape==='circle'&&sz>2){const ox=dx-(sz-1)/2,oy=dy-(sz-1)/2; if(ox*ox+oy*oy>rSq)continue;}
                plotPixelRaw(buf,cx-half+dx,cy-half+dy,r,g,b,a,mode);
            }
        }
        function bresenhamLine(x0,y0,x1,y1){ const pts=[]; let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy; while(true){pts.push([x0,y0]);if(x0===x1&&y0===y1)break;const e2=2*err;if(e2>=dy){err+=dy;x0+=sx;}if(e2<=dx){err+=dx;y0+=sy;}} return pts; }
        function rectPoints(x0,y0,x1,y1,filled){ const minX=Math.min(x0,x1),maxX=Math.max(x0,x1),minY=Math.min(y0,y1),maxY=Math.max(y0,y1),pts=[]; for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++)if(filled||x===minX||x===maxX||y===minY||y===maxY)pts.push([x,y]); return pts; }
        function ellipsePoints(x0,y0,x1,y1,filled){ const minX=Math.min(x0,x1),maxX=Math.max(x0,x1),minY=Math.min(y0,y1),maxY=Math.max(y0,y1),cx=(minX+maxX)/2,cy=(minY+maxY)/2,rx=Math.max(0.5,(maxX-minX)/2),ry=Math.max(0.5,(maxY-minY)/2),pts=[]; for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const n=((x-cx)/rx)**2+((y-cy)/ry)**2; if(filled){if(n<=1.05)pts.push([x,y]);}else{const i=((Math.abs(x-cx)-0.85)/rx)**2+((Math.abs(y-cy)-0.85)/ry)**2;if(n<=1.08&&(i>=0.85||(Math.abs(x-cx)<0.5&&Math.abs(y-cy)===ry)))pts.push([x,y]);}} return pts; }
        function floodFillCel(buf,sx,sy,fill,tol){ const w=studio.width,h=studio.height,sIdx=(sy*w+sx)*4,sr=buf[sIdx],sg=buf[sIdx+1],sb=buf[sIdx+2],sa=buf[sIdx+3]; if(sr===fill[0]&&sg===fill[1]&&sb===fill[2]&&sa===fill[3])return; const vis=new Uint8Array(w*h),q=[[sx,sy]]; vis[sy*w+sx]=1; let head=0; while(head<q.length){const[cx,cy]=q[head++],idx=(cy*w+cx)*4;buf[idx]=fill[0];buf[idx+1]=fill[1];buf[idx+2]=fill[2];buf[idx+3]=fill[3];for(const[nx,ny]of[[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]){if(nx<0||nx>=w||ny<0||ny>=h)continue;const np=ny*w+nx;if(vis[np])continue;const ni=np*4;if(Math.abs(buf[ni]-sr)+Math.abs(buf[ni+1]-sg)+Math.abs(buf[ni+2]-sb)+Math.abs(buf[ni+3]-sa)<=tol*4){vis[np]=1;q.push([nx,ny]);}}} }
        function replaceColorGlobally(buf,sx,sy,fill,tol){ const w=studio.width,sIdx=(sy*w+sx)*4,sr=buf[sIdx],sg=buf[sIdx+1],sb=buf[sIdx+2],sa=buf[sIdx+3]; for(let i=0;i<buf.length;i+=4)if(Math.abs(buf[i]-sr)+Math.abs(buf[i+1]-sg)+Math.abs(buf[i+2]-sb)+Math.abs(buf[i+3]-sa)<=tol*4){buf[i]=fill[0];buf[i+1]=fill[1];buf[i+2]=fill[2];buf[i+3]=fill[3];} }
        function applyLinearGradient(buf,x0,y0,x1,y1,c1,c2){ const dx=x1-x0,dy=y1-y0,lenSq=dx*dx+dy*dy||1,w=studio.width,h=studio.height; for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(studio.selection&&!studio.selection.floatingData&&!studio.selection.mask[y*w+x])continue;const t=Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/lenSq)),idx=(y*w+x)*4;buf[idx]=Math.round(c1[0]+(c2[0]-c1[0])*t);buf[idx+1]=Math.round(c1[1]+(c2[1]-c1[1])*t);buf[idx+2]=Math.round(c1[2]+(c2[2]-c1[2])*t);buf[idx+3]=Math.round(c1[3]+(c2[3]-c1[3])*t);} }
        function magicWandSelect(buf,sx,sy,tol){ const w=studio.width,h=studio.height,sIdx=(sy*w+sx)*4,sr=buf[sIdx],sg=buf[sIdx+1],sb=buf[sIdx+2],sa=buf[sIdx+3],mask=new Uint8Array(w*h),q=[[sx,sy]]; mask[sy*w+sx]=1; let minX=sx,maxX=sx,minY=sy,maxY=sy,head=0; while(head<q.length){const[cx,cy]=q[head++];if(cx<minX)minX=cx;if(cx>maxX)maxX=cx;if(cy<minY)minY=cy;if(cy>maxY)maxY=cy;for(const[nx,ny]of[[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]){if(nx<0||nx>=w||ny<0||ny>=h)continue;const np=ny*w+nx;if(mask[np])continue;const ni=np*4;if(Math.abs(buf[ni]-sr)+Math.abs(buf[ni+1]-sg)+Math.abs(buf[ni+2]-sb)+Math.abs(buf[ni+3]-sa)<=tol*4){mask[np]=1;q.push([nx,ny]);}}} studio.selection={mask,x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1,floatingData:null}; updateSelectionBar(); renderStudioViewport(); }

        // AUTO DARK GRADIENT FX (Hue-shifted top-lit -> bottom-dark pixel shading!)
        function applyAutoDarkGradient() {
            const buf = getActiveCelBuffer(false); if (!buf) return;
            const w = studio.width, h = studio.height;
            let minY = h, maxY = -1;
            for (let y=0; y<h; y++) for (let x=0; x<w; x++) if (buf[(y*w+x)*4+3] > 0) { if (y<minY) minY=y; if (y>maxY) maxY=y; }
            if (maxY < minY) return;
            const span = Math.max(1, maxY - minY);
            for (let y=minY; y<=maxY; y++) {
                const t = (y - minY) / span; // 0 = top (light), 1 = bottom (dark)
                for (let x=0; x<w; x++) {
                    const idx = (y*w+x)*4; if (buf[idx+3] === 0) continue;
                    let [hue, sat, val] = rgbToHsv(buf[idx], buf[idx+1], buf[idx+2]);
                    if (t < 0.25) { val = Math.min(1, val + 0.10 * (1 - t*4)); sat = Math.max(0, sat - 0.06); }
                    else if (t > 0.45) {
                        const dt = (t - 0.45) / 0.55;
                        val = Math.max(0.08, val * (1 - 0.42 * dt));
                        sat = Math.min(1, sat + 0.14 * dt);
                        hue = (hue + (hue < 240 ? 14 : -14) * dt + 360) % 360;
                    }
                    const [r,g,b] = hsvToRgb(hue, sat, val);
                    buf[idx]=r; buf[idx+1]=g; buf[idx+2]=b;
                }
            }
            pushHistory(); renderAllStudio();
            showToast('Applied Auto Dark Gradient shading!', 'success'); completeTutorialAction('shade');
        }

        // AUTO-COLOR + GRADIENTS FROM IMAGE / CANVAS
        function generateDarkGradientRamp() {
            const [r,g,b] = hexToRgba(studio.fgColor);
            let [h,s,v] = rgbToHsv(r,g,b);
            const ramp = [];
            for (let i = -2; i <= 2; i++) {
                const nh = (h + i * 10 + 360) % 360;
                const ns = Math.max(0, Math.min(1, s + i * 0.08));
                const nv = Math.max(0.08, Math.min(1, v - i * 0.16));
                const [rr,gg,bb] = hsvToRgb(nh, ns, nv);
                const hex = rgbaToHex(rr,gg,bb);
                ramp.push(hex);
                if (!studio.currentPalette.includes(hex)) studio.currentPalette.push(hex);
            }
            renderPaletteGrid(); scheduleAutoSave();
            showToast('Added 5-step Dark→Light gradient ramp', 'success');
        }

        function autoPaletteWithGradients() {
            const tmp = document.createElement('canvas'); composeFrameToCanvas(studio.activeFrameIdx, tmp, true);
            const data = tmp.getContext('2d').getImageData(0,0,studio.width,studio.height).data;
            const counts = new Map();
            for (let i=0; i<data.length; i+=4) {
                if (data[i+3] < 40) continue;
                const hex = rgbaToHex(data[i], data[i+1], data[i+2]);
                counts.set(hex, (counts.get(hex) || 0) + 1);
            }
            if (counts.size === 0) { showToast('Draw or import an image first', 'info'); return; }
            const topColors = Array.from(counts.entries()).sort((a,b)=>b[1]-a[1]).slice(0, 6).map(e=>e[0]);
            const nextPal = [];
            topColors.forEach(baseHex => {
                const [r,g,b] = hexToRgba(baseHex);
                const [h,s,v] = rgbToHsv(r,g,b);
                // 4-step gradient per dominant color: highlight -> base -> mid-shadow -> deep shadow
                [[-12,-0.1,0.18],[0,0,0],[10,0.08,-0.2],[20,0.15,-0.42]].forEach(([dh,ds,dv]) => {
                    const [rr,gg,bb] = hsvToRgb((h+dh+360)%360, Math.max(0,Math.min(1,s+ds)), Math.max(0.06,Math.min(1,v+dv)));
                    const hex = rgbaToHex(rr,gg,bb);
                    if (!nextPal.includes(hex)) nextPal.push(hex);
                });
            });
            studio.currentPalette = nextPal;
            renderPaletteGrid(); scheduleAutoSave();
            showToast(`Auto-generated ${nextPal.length} gradient colors from image!`, 'success'); completeTutorialAction('palette');
        }

        /* =========================================================
           CANVAS POINTER EVENTS
        ========================================================= */
        let isPointerDown = false, activeMouseBtn = 0, startCell = null, lastCell = null, strokePoints = [], isPanning = false, panStart = {x:0,y:0}, spaceDown = false, moveOriginBuf = null;
        function getCellFromEvent(e) { const r=cnvDisplay.getBoundingClientRect(); return [Math.floor((e.clientX-r.left)/studio.zoom), Math.floor((e.clientY-r.top)/studio.zoom)]; }
        viewportEl.addEventListener('contextmenu', e => e.preventDefault());
        viewportEl.addEventListener('wheel', e => { e.preventDefault(); adjustZoom(e.deltaY<0?1:-1); }, { passive: false });
        viewportEl.addEventListener('mousedown', e => {
            if (e.target.closest('#selection-bar')) return;
            activeMouseBtn = e.button;
            if (spaceDown || e.button === 1 || studio.tool === 'hand') { isPanning=true; panStart={x:e.clientX-studio.panX,y:e.clientY-studio.panY}; return; }
            const layer = studio.layers[studio.activeLayerIdx]; if (!layer || layer.locked) { showToast('Layer locked','error'); return; }
            const [cx, cy] = getCellFromEvent(e), buf = getActiveCelBuffer(true); if (!buf) return;
            if (e.altKey || studio.tool === 'eyedropper') {
                if (cx>=0&&cx<studio.width&&cy>=0&&cy<studio.height){ const i=(cy*studio.width+cx)*4; if(buf[i+3]>0){ const hex=rgbaToHex(buf[i],buf[i+1],buf[i+2]); if(e.button===2)setBgColor(hex); else setFgColor(hex); showToast(`Picked ${hex}`,'info'); } } return;
            }
            isPointerDown=true; startCell=[cx,cy]; lastCell=[cx,cy]; strokePoints=[[cx,cy]];
            const useBg=e.button===2, rgba=hexToRgba(useBg?studio.bgColor:studio.fgColor, studio.fgAlpha);
            if (studio.tool==='pencil'||studio.tool==='eraser'){ stampBrush(buf,cx,cy,rgba[0],rgba[1],rgba[2],rgba[3],studio.tool==='eraser'?'erase':'paint'); renderStudioViewport(); }
            else if (studio.tool==='spray'){ applySpray(buf,cx,cy,rgba); renderStudioViewport(); }
            else if (studio.tool==='dither'){ applyDitherBrush(buf,cx,cy,rgba); renderStudioViewport(); }
            else if (studio.tool==='shade'){ stampBrush(buf,cx,cy,0,0,0,255,useBg?'shade-down':'shade-up'); renderStudioViewport(); }
            else if (studio.tool==='bucket'){ if(cx>=0&&cx<studio.width&&cy>=0&&cy<studio.height){floodFillCel(buf,cx,cy,rgba,studio.tolerance);pushHistory();renderAllStudio();} isPointerDown=false; }
            else if (studio.tool==='replace'){ if(cx>=0&&cx<studio.width&&cy>=0&&cy<studio.height){replaceColorGlobally(buf,cx,cy,rgba,studio.tolerance);pushHistory();renderAllStudio();} isPointerDown=false; }
            else if (studio.tool==='wand'){ if(cx>=0&&cx<studio.width&&cy>=0&&cy<studio.height)magicWandSelect(buf,cx,cy,studio.tolerance); isPointerDown=false; }
            else if (studio.tool==='jumble'){ applyJumbleBrush(buf,cx,cy); renderStudioViewport(); }
            else if (studio.tool==='stamp'){ applyCustomStamp(buf,cx,cy); pushHistory(); renderAllStudio(); isPointerDown=false; }
            else if (studio.tool==='lasso'){ strokePoints=[[cx,cy]]; }
            else if (studio.tool==='move'){ if(!studio.selection||!studio.selection.floatingData) moveOriginBuf=new Uint8ClampedArray(buf); }
        });
        window.addEventListener('mousemove', e => {
            if (isPanning) { studio.panX=e.clientX-panStart.x; studio.panY=e.clientY-panStart.y; renderStudioViewport(); return; }
            const [cx,cy]=getCellFromEvent(e); if(cx>=0&&cx<studio.width&&cy>=0&&cy<studio.height) document.getElementById('status-coords').textContent=`X: ${cx}, Y: ${cy}`;
            if (!isPointerDown) return;
            const buf=getActiveCelBuffer(true), useBg=activeMouseBtn===2, rgba=hexToRgba(useBg?studio.bgColor:studio.fgColor,studio.fgAlpha);
            if (studio.tool==='pencil'||studio.tool==='eraser'){
                const mode=studio.tool==='eraser'?'erase':'paint';
                bresenhamLine(lastCell[0],lastCell[1],cx,cy).forEach(([px,py])=>{
                    if(studio.pixelPerfect&&studio.brushSize===1&&strokePoints.length>=2){
                        const p1=strokePoints[strokePoints.length-1], p2=strokePoints[strokePoints.length-2];
                        if((p1[0]===p2[0]&&p1[1]!==p2[1]&&px!==p1[0]&&py===p1[1])||(p1[1]===p2[1]&&p1[0]!==p2[0]&&py!==p1[1]&&px===p1[0])){ plotPixelRaw(buf,p1[0],p1[1],0,0,0,0,'erase'); strokePoints.pop(); }
                    }
                    stampBrush(buf,px,py,rgba[0],rgba[1],rgba[2],rgba[3],mode); strokePoints.push([px,py]);
                });
                lastCell=[cx,cy]; renderStudioViewport();
            } else if(studio.tool==='spray'){ applySpray(buf,cx,cy,rgba); lastCell=[cx,cy]; renderStudioViewport(); }
            else if(studio.tool==='dither'){ bresenhamLine(lastCell[0],lastCell[1],cx,cy).forEach(([px,py])=>applyDitherBrush(buf,px,py,rgba)); lastCell=[cx,cy]; renderStudioViewport(); }
            else if(studio.tool==='shade'){ bresenhamLine(lastCell[0],lastCell[1],cx,cy).forEach(([px,py])=>stampBrush(buf,px,py,0,0,0,255,useBg?'shade-down':'shade-up')); lastCell=[cx,cy]; renderStudioViewport(); }
            else if(studio.tool==='line'||studio.tool==='gradient'){ previewShapePoints=bresenhamLine(startCell[0],startCell[1],cx,cy); renderStudioViewport(); }
            else if(studio.tool==='curve'){
                const mx = Math.round((startCell[0]+cx)/2), my = Math.round(Math.min(startCell[1],cy) - Math.abs(cx-startCell[0])*0.35);
                previewShapePoints = quadBezierPoints(startCell[0],startCell[1],mx,my,cx,cy); renderStudioViewport();
            }
            else if(studio.tool==='jumble'){ applyJumbleBrush(buf,cx,cy); renderStudioViewport(); }
            else if(studio.tool==='lasso'){ strokePoints.push([cx,cy]); previewShapePoints=strokePoints; renderStudioViewport(); }
            else if(studio.tool==='rect'||studio.tool==='rect-filled'){ previewShapePoints=rectPoints(startCell[0],startCell[1],cx,cy,studio.tool==='rect-filled'); renderStudioViewport(); }
            else if(studio.tool==='ellipse'||studio.tool==='ellipse-filled'){ previewShapePoints=ellipsePoints(startCell[0],startCell[1],cx,cy,studio.tool==='ellipse-filled'); renderStudioViewport(); }
            else if(studio.tool==='marquee'){
                const minX=Math.max(0,Math.min(startCell[0],cx)),minY=Math.max(0,Math.min(startCell[1],cy)),maxX=Math.min(studio.width-1,Math.max(startCell[0],cx)),maxY=Math.min(studio.height-1,Math.max(startCell[1],cy)),mask=new Uint8Array(studio.width*studio.height);
                for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++)mask[y*studio.width+x]=1;
                studio.selection={mask,x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1,floatingData:null}; updateSelectionBar(); renderStudioViewport();
            } else if(studio.tool==='move'){
                const dx=cx-startCell[0], dy=cy-startCell[1];
                if(studio.selection&&studio.selection.floatingData){ studio.selection.floatX+=(cx-lastCell[0]); studio.selection.floatY+=(cy-lastCell[1]); lastCell=[cx,cy]; }
                else if(moveOriginBuf){ buf.fill(0); const w=studio.width,h=studio.height; for(let y=0;y<h;y++)for(let x=0;x<w;x++){const nx=x+dx,ny=y+dy; if(nx>=0&&nx<w&&ny>=0&&ny<h){const si=(y*w+x)*4,di=(ny*w+nx)*4;buf[di]=moveOriginBuf[si];buf[di+1]=moveOriginBuf[si+1];buf[di+2]=moveOriginBuf[si+2];buf[di+3]=moveOriginBuf[si+3];}} }
                renderStudioViewport();
            }
        });
        window.addEventListener('mouseup', e => {
            if (isPanning) { isPanning=false; return; }
            if (!isPointerDown) return;
            isPointerDown=false;
            const buf=getActiveCelBuffer(true), useBg=activeMouseBtn===2, rgba=hexToRgba(useBg?studio.bgColor:studio.fgColor,studio.fgAlpha), [cx,cy]=getCellFromEvent(e);
            if(studio.tool==='gradient'){ applyLinearGradient(buf,startCell[0],startCell[1],cx,cy,rgba,hexToRgba(useBg?studio.fgColor:studio.bgColor,studio.fgAlpha)); previewShapePoints=null; pushHistory(); renderAllStudio(); }
            else if(studio.tool==='lasso'){ finalizeLassoSelection(strokePoints); previewShapePoints=null; }
            else if(previewShapePoints){ previewShapePoints.forEach(([px,py])=>stampBrush(buf,px,py,rgba[0],rgba[1],rgba[2],rgba[3],'paint')); previewShapePoints=null; pushHistory(); renderAllStudio(); }
            else if(['pencil','eraser','spray','dither','shade','move'].includes(studio.tool)){ moveOriginBuf=null; pushHistory(); renderTimelineUI(); completeTutorialAction('draw'); }
        });
        function applySpray(buf,cx,cy,rgba){ const rad=Math.max(2,studio.brushSize*2),count=Math.max(3,studio.brushSize*2); for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,r=Math.random()*rad;plotPixelRaw(buf,Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r),rgba[0],rgba[1],rgba[2],rgba[3],'paint');} }
        function applyDitherBrush(buf,cx,cy,rgba){ const sz=Math.max(2,studio.brushSize),half=Math.floor(sz/2),bg=hexToRgba(studio.bgColor,studio.fgAlpha); for(let dy=0;dy<sz;dy++)for(let dx=0;dx<sz;dx++){const px=cx-half+dx,py=cy-half+dy,c=((px+py)&1)===0?rgba:bg;plotPixelRaw(buf,px,py,c[0],c[1],c[2],c[3],'paint');} }

        /* =========================================================
           SELECTION, TRANSFORMS, TIMELINE & COLOR PICKER
        ========================================================= */
        function updateSelectionBar() { document.getElementById('selection-bar').classList.toggle('hidden', !studio.selection); }
        function commitFloatingSelection() { const s=studio.selection; if(!s||!s.floatingData)return; const buf=getActiveCelBuffer(true); for(let y=0;y<s.floatH;y++)for(let x=0;x<s.floatW;x++){const tx=s.floatX+x,ty=s.floatY+y;if(tx<0||tx>=studio.width||ty<0||ty>=studio.height)continue;const si=(y*s.floatW+x)*4;if(s.floatingData[si+3]>0){const di=(ty*studio.width+tx)*4;buf[di]=s.floatingData[si];buf[di+1]=s.floatingData[si+1];buf[di+2]=s.floatingData[si+2];buf[di+3]=s.floatingData[si+3];}} s.floatingData=null; pushHistory(); }
        function clearSelection() { commitFloatingSelection(); studio.selection=null; updateSelectionBar(); renderStudioViewport(); }
        function copySelection() { const s=studio.selection;if(!s)return; const buf=getActiveCelBuffer(false);if(!buf)return; const data=new Uint8ClampedArray(s.w*s.h*4); for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){const gx=s.x+x,gy=s.y+y;if(s.mask[gy*studio.width+gx]){const si=(gy*studio.width+gx)*4,di=(y*s.w+x)*4;data[di]=buf[si];data[di+1]=buf[si+1];data[di+2]=buf[si+2];data[di+3]=buf[si+3];}} studio.clipboard={w:s.w,h:s.h,data}; showToast('Copied','success'); }
        function pasteSelection() { if(!studio.clipboard)return; commitFloatingSelection(); const c=studio.clipboard; studio.selection={mask:new Uint8Array(studio.width*studio.height),x:0,y:0,w:c.w,h:c.h,floatingData:new Uint8ClampedArray(c.data),floatX:0,floatY:0,floatW:c.w,floatH:c.h}; setStudioTool('move'); updateSelectionBar(); renderStudioViewport(); }
        function deleteSelectionContent() { const s=studio.selection;if(!s)return; const buf=getActiveCelBuffer(false); if(buf&&!s.floatingData){for(let i=0;i<s.mask.length;i++)if(s.mask[i]){const idx=i*4;buf[idx]=buf[idx+1]=buf[idx+2]=buf[idx+3]=0;}pushHistory();} s.floatingData=null; renderAllStudio(); }
        function cropToSelection() { const s=studio.selection;if(!s)return; const nw=s.w,nh=s.h,nc={}; for(const k in studio.cels){const old=studio.cels[k],nb=new Uint8ClampedArray(nw*nh*4);for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){const si=((s.y+y)*studio.width+(s.x+x))*4,di=(y*nw+x)*4;nb[di]=old[si];nb[di+1]=old[si+1];nb[di+2]=old[si+2];nb[di+3]=old[si+3];}nc[k]=nb;} studio.width=nw;studio.height=nh;studio.cels=nc;studio.selection=null;updateSelectionBar();pushHistory();fitCanvasToView();renderAllStudio(); }
        function confirmResizeCanvas() {
            const nw=Math.max(4,Math.min(256,parseInt(document.getElementById('resize-w').value,10)||32)), nh=Math.max(4,Math.min(256,parseInt(document.getElementById('resize-h').value,10)||32)), sc=document.getElementById('resize-scale-pixels').checked;
            const nc={}, c1=document.createElement('canvas'); c1.width=studio.width; c1.height=studio.height; const c2=document.createElement('canvas'); c2.width=nw; c2.height=nh; const ctx2=c2.getContext('2d'); ctx2.imageSmoothingEnabled=false;
            for(const k in studio.cels){ c1.getContext('2d').putImageData(new ImageData(studio.cels[k],studio.width,studio.height),0,0); ctx2.clearRect(0,0,nw,nh); if(sc)ctx2.drawImage(c1,0,0,nw,nh); else ctx2.drawImage(c1,0,0); nc[k]=new Uint8ClampedArray(ctx2.getImageData(0,0,nw,nh).data); }
            studio.width=nw; studio.height=nh; studio.cels=nc; closeModal('modal-resize'); pushHistory(); fitCanvasToView(); renderAllStudio();
        }
        function transformActiveCel(type) { const buf=getActiveCelBuffer(false);if(!buf)return; const w=studio.width,h=studio.height,copy=new Uint8ClampedArray(buf); buf.fill(0); for(let y=0;y<h;y++)for(let x=0;x<w;x++){let nx=x,ny=y;if(type==='flipH')nx=w-1-x;else if(type==='flipV')ny=h-1-y;else if(type==='rotCW'&&w===h){nx=h-1-y;ny=x;}const si=(y*w+x)*4,di=(ny*w+nx)*4;buf[di]=copy[si];buf[di+1]=copy[si+1];buf[di+2]=copy[si+2];buf[di+3]=copy[si+3];} pushHistory(); renderAllStudio(); }
        function applyOutlineFX() { const buf=getActiveCelBuffer(false);if(!buf)return; const w=studio.width,h=studio.height,copy=new Uint8ClampedArray(buf),[or,og,ob,oa]=hexToRgba(studio.fgColor,255); for(let y=0;y<h;y++)for(let x=0;x<w;x++){const idx=(y*w+x)*4;if(copy[idx+3]===0&&[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(([nx,ny])=>nx>=0&&nx<w&&ny>=0&&ny<h&&copy[(ny*w+nx)*4+3]>0)){buf[idx]=or;buf[idx+1]=og;buf[idx+2]=ob;buf[idx+3]=oa;}} pushHistory(); renderAllStudio(); }
        function applyDropShadowFX() { const buf=getActiveCelBuffer(false);if(!buf)return; const w=studio.width,h=studio.height,copy=new Uint8ClampedArray(buf); for(let y=1;y<h;y++)for(let x=1;x<w;x++){const idx=(y*w+x)*4,si=((y-1)*w+(x-1))*4;if(copy[idx+3]===0&&copy[si+3]>0){buf[idx]=0;buf[idx+1]=0;buf[idx+2]=0;buf[idx+3]=140;}} pushHistory(); renderAllStudio(); }
        function applyColorFX(kind) { const buf=getActiveCelBuffer(false);if(!buf)return; for(let i=0;i<buf.length;i+=4){if(buf[i+3]===0)continue;if(kind==='invert'){buf[i]=255-buf[i];buf[i+1]=255-buf[i+1];buf[i+2]=255-buf[i+2];}else{const l=Math.round(buf[i]*0.3+buf[i+1]*0.59+buf[i+2]*0.11);buf[i]=buf[i+1]=buf[i+2]=l;}} pushHistory(); renderAllStudio(); }
        function applyHueSatAdjustment() { const buf=getActiveCelBuffer(false);if(!buf){closeModal('modal-adjust');return;} const dH=parseInt(document.getElementById('adj-hue').value,10),dS=parseInt(document.getElementById('adj-sat').value,10)/100,dL=parseInt(document.getElementById('adj-lit').value,10)/100; for(let i=0;i<buf.length;i+=4){if(buf[i+3]===0)continue;let[h,s,v]=rgbToHsv(buf[i],buf[i+1],buf[i+2]);h=((h+dH)%360+360)%360;s=Math.max(0,Math.min(1,s+dS));v=Math.max(0,Math.min(1,v+dL));const[r,g,b]=hsvToRgb(h,s,v);buf[i]=r;buf[i+1]=g;buf[i+2]=b;} closeModal('modal-adjust'); pushHistory(); renderAllStudio(); }
        function trimTransparentCanvas() { let minX=studio.width,maxX=-1,minY=studio.height,maxY=-1; for(const k in studio.cels){const b=studio.cels[k];for(let y=0;y<studio.height;y++)for(let x=0;x<studio.width;x++)if(b[(y*studio.width+x)*4+3]>0){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}} if(maxX<minX)return; studio.selection={mask:new Uint8Array(studio.width*studio.height),x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1}; cropToSelection(); }
        document.getElementById('ref-trace-input').addEventListener('change', e => { const f=e.target.files[0];if(!f)return; const r=new FileReader(); r.onload=ev=>{const img=document.getElementById('img-ref-trace');img.src=ev.target.result;img.classList.remove('hidden');}; r.readAsDataURL(f); e.target.value=''; });
        document.getElementById('ref-opacity').addEventListener('input', e => { document.getElementById('img-ref-trace').style.opacity = e.target.value/100; });
        function clearRefImage() { const img=document.getElementById('img-ref-trace'); img.src=''; img.classList.add('hidden'); }

        function addLayer() { studio.layers.unshift({id:uid(),name:`Layer ${studio.layers.length+1}`,visible:true,locked:false,opacity:100,blendMode:'source-over'}); studio.activeLayerIdx=0; pushHistory(); renderAllStudio(); }
        function duplicateLayer() { const src=studio.layers[studio.activeLayerIdx];if(!src)return; const nl={...src,id:uid(),name:src.name+' Copy'}; studio.frames.forEach(f=>{const b=studio.cels[celKey(src.id,f.id)];if(b)studio.cels[celKey(nl.id,f.id)]=new Uint8ClampedArray(b);}); studio.layers.splice(studio.activeLayerIdx,0,nl); pushHistory(); renderAllStudio(); }
        function deleteActiveLayer() { if(studio.layers.length<=1)return; const rem=studio.layers.splice(studio.activeLayerIdx,1)[0]; studio.frames.forEach(f=>delete studio.cels[celKey(rem.id,f.id)]); studio.activeLayerIdx=Math.min(studio.activeLayerIdx,studio.layers.length-1); pushHistory(); renderAllStudio(); }
        function mergeLayerDown() { if(studio.activeLayerIdx>=studio.layers.length-1)return; const top=studio.layers[studio.activeLayerIdx],bot=studio.layers[studio.activeLayerIdx+1],w=studio.width,h=studio.height,c1=document.createElement('canvas');c1.width=w;c1.height=h;const ctx1=c1.getContext('2d'),c2=document.createElement('canvas');c2.width=w;c2.height=h;const ctx2=c2.getContext('2d'); studio.frames.forEach(f=>{ctx1.clearRect(0,0,w,h);const bb=studio.cels[celKey(bot.id,f.id)];if(bb){ctx2.putImageData(new ImageData(bb,w,h),0,0);ctx1.drawImage(c2,0,0);}const tb=studio.cels[celKey(top.id,f.id)];if(tb){ctx2.putImageData(new ImageData(tb,w,h),0,0);ctx1.save();ctx1.globalAlpha=top.opacity/100;ctx1.globalCompositeOperation=top.blendMode||'source-over';ctx1.drawImage(c2,0,0);ctx1.restore();}studio.cels[celKey(bot.id,f.id)]=new Uint8ClampedArray(ctx1.getImageData(0,0,w,h).data);delete studio.cels[celKey(top.id,f.id)];}); studio.layers.splice(studio.activeLayerIdx,1); pushHistory(); renderAllStudio(); }
        function addFrame(dup=false) { const nf={id:uid(),duration:studio.frames[studio.activeFrameIdx]?.duration||120},ii=studio.activeFrameIdx+1; if(dup){const pf=studio.frames[studio.activeFrameIdx];studio.layers.forEach(l=>{const b=studio.cels[celKey(l.id,pf.id)];if(b)studio.cels[celKey(l.id,nf.id)]=new Uint8ClampedArray(b);});} studio.frames.splice(ii,0,nf); studio.activeFrameIdx=ii; pushHistory(); renderAllStudio(); }
        function deleteActiveFrame() { if(studio.frames.length<=1)return; const rem=studio.frames.splice(studio.activeFrameIdx,1)[0]; studio.layers.forEach(l=>delete studio.cels[celKey(l.id,rem.id)]); studio.activeFrameIdx=Math.min(studio.activeFrameIdx,studio.frames.length-1); pushHistory(); renderAllStudio(); }
        function confirmAddTag() { const name=document.getElementById('tag-name').value.trim()||'Tag',from=Math.max(0,Math.min(studio.frames.length-1,parseInt(document.getElementById('tag-from').value,10)-1)),to=Math.max(from,Math.min(studio.frames.length-1,parseInt(document.getElementById('tag-to').value,10)-1)); studio.tags.push({id:uid(),name,from,to,color:document.getElementById('tag-color').value}); closeModal('modal-tag'); pushHistory(); renderTimelineUI(); }

        function renderTimelineUI() {
            const layersCol=document.getElementById('timeline-layers-col'), tagsBar=document.getElementById('timeline-tags-bar'), frameHeaders=document.getElementById('timeline-frame-headers'), celRows=document.getElementById('timeline-cel-rows');
            layersCol.innerHTML=`<div class="h-10 px-2.5 flex items-center text-[10px] font-bold text-muted uppercase border-b border-theme">Layers (${studio.layers.length})</div>`;
            studio.layers.forEach((l,li)=>{
                const row=document.createElement('div');
                row.draggable = true;
                row.className=`h-[40px] px-2 flex items-center justify-between border-b border-theme cursor-grab active:cursor-grabbing ${li===studio.activeLayerIdx?'bg-indigo-500/15 font-semibold':'text-muted hover:bg-white/5'}`;
                row.ondragstart=(ev)=>{ ev.dataTransfer.setData('text/plain', String(li)); row.style.opacity='0.5'; };
                row.ondragend=()=>{ row.style.opacity='1'; document.querySelectorAll('.layer-drag-over').forEach(el=>el.classList.remove('layer-drag-over')); };
                row.ondragover=(ev)=>{ ev.preventDefault(); row.classList.add('layer-drag-over'); };
                row.ondragleave=()=>{ row.classList.remove('layer-drag-over'); };
                row.ondrop=(ev)=>{
                    ev.preventDefault(); row.classList.remove('layer-drag-over');
                    const fromIdx = parseInt(ev.dataTransfer.getData('text/plain'), 10);
                    if (!isNaN(fromIdx) && fromIdx !== li) reorderLayerDrag(fromIdx, li);
                };
                row.onclick=()=>{studio.activeLayerIdx=li;syncLayerControls();renderTimelineUI();renderStudioViewport();};
                row.ondblclick=()=>{const inp=document.createElement('input');inp.value=l.name;inp.className='input-box rounded px-1 py-0.5 text-[11px] w-24';row.querySelector('.layer-name-lbl').replaceWith(inp);inp.focus();const done=()=>{l.name=inp.value.trim()||l.name;renderTimelineUI();scheduleAutoSave();};inp.onblur=done;inp.onkeydown=ev=>{if(ev.key==='Enter')done();};};
                row.innerHTML=`<div class="flex items-center gap-1 min-w-0"><i data-lucide="grip-vertical" class="w-3 h-3 opacity-40 flex-shrink-0"></i><button onclick="event.stopPropagation();toggleLayerVis(${li})" class="p-0.5">${l.visible?'<i data-lucide="eye" class="w-3.5 h-3.5 text-indigo-400"></i>':'<i data-lucide="eye-off" class="w-3.5 h-3.5 opacity-40"></i>'}</button><button onclick="event.stopPropagation();toggleLayerLock(${li})" class="p-0.5">${l.locked?'<i data-lucide="lock" class="w-3 h-3 text-amber-400"></i>':'<i data-lucide="unlock" class="w-3 h-3 opacity-30"></i>'}</button><span class="layer-name-lbl truncate text-[11px]">${l.name}</span></div><div class="flex items-center gap-0.5"><button onclick="event.stopPropagation();moveLayerOrder(${li},-1)" class="p-0.5 opacity-60"><i data-lucide="chevron-up" class="w-3 h-3"></i></button><button onclick="event.stopPropagation();moveLayerOrder(${li},1)" class="p-0.5 opacity-60"><i data-lucide="chevron-down" class="w-3 h-3"></i></button></div>`;
                layersCol.appendChild(row);
            });
            tagsBar.innerHTML=''; tagsBar.style.minWidth=(studio.frames.length*40)+'px';
            studio.tags.forEach(t=>{const p=document.createElement('div');p.className='h-3.5 text-[9px] font-bold px-1.5 rounded-sm text-white flex items-center truncate';p.style.marginLeft=(t.from*40)+'px';p.style.width=((t.to-t.from+1)*40)+'px';p.style.background=t.color;p.textContent=t.name;tagsBar.appendChild(p);});
            frameHeaders.innerHTML=''; frameHeaders.style.minWidth=(studio.frames.length*40)+'px';
            studio.frames.forEach((f,fi)=>{const fh=document.createElement('div');fh.className=`w-[40px] h-6 flex-shrink-0 border-r border-theme flex items-center justify-center font-mono text-[10px] cursor-pointer ${fi===studio.activeFrameIdx?'text-white font-bold':'text-muted hover:bg-white/5'}`;if(fi===studio.activeFrameIdx)fh.style.background='var(--accent)';fh.textContent=fi+1;fh.onclick=()=>{studio.activeFrameIdx=fi;syncLayerControls();renderTimelineUI();renderStudioViewport();};frameHeaders.appendChild(fh);});
            celRows.innerHTML='';
            const tmp=document.createElement('canvas');tmp.width=studio.width;tmp.height=studio.height;const tCtx=tmp.getContext('2d');
            studio.layers.forEach((l,li)=>{
                const row=document.createElement('div');row.className='flex';
                studio.frames.forEach((f,fi)=>{
                    const cell=document.createElement('div');cell.className=`cel-cell ${li===studio.activeLayerIdx&&fi===studio.activeFrameIdx?'active-cel':''}`;
                    const buf=studio.cels[celKey(l.id,f.id)];
                    if(buf&&buf.some((v,idx)=>idx%4===3&&v>0)){
                        const th=document.createElement('canvas');th.width=30;th.height=30;th.className='w-full h-full pixelated checkerboard rounded-sm';
                        tCtx.putImageData(new ImageData(buf,studio.width,studio.height),0,0);
                        const thCtx=th.getContext('2d');thCtx.imageSmoothingEnabled=false;thCtx.drawImage(tmp,0,0,30,30);
                        cell.appendChild(th);
                    } else { const dot=document.createElement('div');dot.className='w-2 h-2 rounded-full border border-theme opacity-50';cell.appendChild(dot); }
                    cell.onclick=()=>{studio.activeLayerIdx=li;studio.activeFrameIdx=fi;syncLayerControls();renderTimelineUI();renderStudioViewport();};
                    row.appendChild(cell);
                });
                celRows.appendChild(row);
            });
            if (window.lucide) lucide.createIcons();
        }
        function toggleLayerVis(i){studio.layers[i].visible=!studio.layers[i].visible;renderTimelineUI();renderStudioViewport();scheduleAutoSave();}
        function toggleLayerLock(i){studio.layers[i].locked=!studio.layers[i].locked;renderTimelineUI();scheduleAutoSave();}
        function moveLayerOrder(i,d){const t=i+d;if(t<0||t>=studio.layers.length)return;const tmp=studio.layers[i];studio.layers[i]=studio.layers[t];studio.layers[t]=tmp;if(studio.activeLayerIdx===i)studio.activeLayerIdx=t;renderTimelineUI();renderStudioViewport();scheduleAutoSave();}
        function reorderLayerDrag(fromIdx, toIdx){
            const activeId = studio.layers[studio.activeLayerIdx]?.id;
            const [moved] = studio.layers.splice(fromIdx, 1);
            studio.layers.splice(toIdx, 0, moved);
            studio.activeLayerIdx = Math.max(0, studio.layers.findIndex(l => l.id === activeId));
            pushHistory(); renderTimelineUI(); renderStudioViewport();
            showToast(`Moved "${moved.name}"`, 'info');
        }
        function syncLayerControls(){const l=studio.layers[studio.activeLayerIdx];if(l){document.getElementById('sel-layer-blend').value=l.blendMode||'source-over';document.getElementById('input-layer-opacity').value=l.opacity;document.getElementById('lbl-layer-opacity').textContent=l.opacity+'%';}const f=studio.frames[studio.activeFrameIdx];if(f)document.getElementById('input-frame-duration').value=f.duration;}
        function renderAllStudio(){syncLayerControls();renderTimelineUI();renderStudioViewport();}

        const svCanvas=document.getElementById('sv-canvas'), svCtx=svCanvas.getContext('2d');
        function renderSVBox(){
            const w=svCanvas.width,h=svCanvas.height,[hr,hg,hb]=hsvToRgb(studio.hue,1,1);
            svCtx.fillStyle=`rgb(${hr},${hg},${hb})`;svCtx.fillRect(0,0,w,h);
            const gW=svCtx.createLinearGradient(0,0,w,0);gW.addColorStop(0,'#fff');gW.addColorStop(1,'rgba(255,255,255,0)');svCtx.fillStyle=gW;svCtx.fillRect(0,0,w,h);
            const gB=svCtx.createLinearGradient(0,0,0,h);gB.addColorStop(0,'rgba(0,0,0,0)');gB.addColorStop(1,'#000');svCtx.fillStyle=gB;svCtx.fillRect(0,0,w,h);
            const cur=document.getElementById('sv-cursor');cur.style.left=(studio.sat*100)+'%';cur.style.top=((1-studio.val)*100)+'%';
        }
        let svDragging=false; const svBox=document.getElementById('sv-box');
        function pickSV(e){ const r=svBox.getBoundingClientRect(); studio.sat=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)); studio.val=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height)); const[r8,g8,b8]=hsvToRgb(studio.hue,studio.sat,studio.val); setFgColor(rgbaToHex(r8,g8,b8),false); renderSVBox(); }
        svBox.addEventListener('mousedown',e=>{svDragging=true;pickSV(e);}); window.addEventListener('mousemove',e=>{if(svDragging)pickSV(e);}); window.addEventListener('mouseup',()=>svDragging=false);
        document.getElementById('hue-slider').addEventListener('input',e=>{studio.hue=parseInt(e.target.value,10);const[r8,g8,b8]=hsvToRgb(studio.hue,studio.sat,studio.val);setFgColor(rgbaToHex(r8,g8,b8),false);renderSVBox();});
        document.getElementById('input-hex').addEventListener('change',e=>{if(/^#[0-9a-fA-F]{6}$/.test(e.target.value))setFgColor(e.target.value);});
        document.getElementById('input-fg-alpha').addEventListener('input',e=>{studio.fgAlpha=parseInt(e.target.value,10);document.getElementById('lbl-fg-alpha').textContent=studio.fgAlpha;});
        function setFgColor(hex,updateHsv=true){ studio.fgColor=hex; document.getElementById('swatch-fg').style.background=hex; document.getElementById('input-hex').value=hex; if(updateHsv){const[r,g,b]=hexToRgba(hex),[h,s,v]=rgbToHsv(r,g,b);studio.hue=h;studio.sat=s;studio.val=v;document.getElementById('hue-slider').value=h;renderSVBox();} }
        function setBgColor(hex){ studio.bgColor=hex; document.getElementById('swatch-bg').style.background=hex; }
        function swapFgBg(){ const t=studio.fgColor; setFgColor(studio.bgColor); setBgColor(t); }
        function renderPaletteGrid(){ const g=document.getElementById('palette-grid');g.innerHTML=''; studio.currentPalette.slice(0,32).forEach(hex=>{const b=document.createElement('button');b.className='w-full aspect-square rounded-sm border border-black/30 hover:scale-110 transition';b.style.background=hex;b.title=hex;b.onclick=()=>setFgColor(hex);b.oncontextmenu=e=>{e.preventDefault();setBgColor(hex);};g.appendChild(b);}); }
        document.getElementById('sel-palette-preset').addEventListener('change',e=>{studio.currentPalette=[...PALETTES[e.target.value]];renderPaletteGrid();scheduleAutoSave();});
        function addFgToPalette(){ if(!studio.currentPalette.includes(studio.fgColor)){studio.currentPalette.unshift(studio.fgColor);renderPaletteGrid();scheduleAutoSave();} }

        function setStudioTool(name){ studio.tool=name; document.querySelectorAll('#studio-tool-grid .rail-btn').forEach(b=>b.classList.toggle('active',b.dataset.tool===name)); document.getElementById('status-tool').textContent='Tool: '+name.charAt(0).toUpperCase()+name.slice(1); }
        document.getElementById('studio-brush-size').addEventListener('input',e=>{studio.brushSize=parseInt(e.target.value,10);document.getElementById('lbl-brush-size').textContent=studio.brushSize+'px';});
        function toggleBrushShape(){ studio.brushShape=studio.brushShape==='square'?'circle':'square'; document.getElementById('btn-brush-shape').textContent=studio.brushShape==='square'?'Sq':'Cir'; }
        document.getElementById('chk-pixel-perfect').addEventListener('change',e=>studio.pixelPerfect=e.target.checked);
        document.getElementById('sel-tiled').addEventListener('change',e=>studio.tiledMode=e.target.value);
        function togglePixelGrid(){ studio.showGrid=!studio.showGrid; const b=document.getElementById('btn-toggle-grid'); b.style.background=studio.showGrid?'var(--accent)':'var(--bg-surface)'; b.className=studio.showGrid?'px-2 py-0.5 rounded text-[10px] font-semibold text-white':'px-2 py-0.5 rounded text-[10px] font-medium text-muted'; renderStudioViewport(); }
        function toggleOnionSkin(){ studio.onionSkin=!studio.onionSkin; const b=document.getElementById('btn-onion-skin'); b.style.background=studio.onionSkin?'var(--accent)':'var(--bg-surface)'; b.className=studio.onionSkin?'px-2 py-0.5 rounded text-[10px] font-semibold text-white':'px-2 py-0.5 rounded text-[10px] font-medium text-muted'; renderStudioViewport(); }
        document.getElementById('sel-layer-blend').addEventListener('change',e=>{const l=studio.layers[studio.activeLayerIdx];if(l){l.blendMode=e.target.value;renderStudioViewport();scheduleAutoSave();}});
        document.getElementById('input-layer-opacity').addEventListener('input',e=>{const l=studio.layers[studio.activeLayerIdx];if(l){l.opacity=parseInt(e.target.value,10);document.getElementById('lbl-layer-opacity').textContent=l.opacity+'%';renderStudioViewport();scheduleAutoSave();}});
        document.getElementById('input-frame-duration').addEventListener('change',e=>{const f=studio.frames[studio.activeFrameIdx];if(f){f.duration=Math.max(20,parseInt(e.target.value,10)||120);scheduleAutoSave();}});
        ['hue','sat','lit'].forEach(k=>document.getElementById('adj-'+k).addEventListener('input',e=>document.getElementById('lbl-adj-'+k).textContent=e.target.value+(k==='hue'?'°':'%')));

        function toggleStudioPreviewPlay(){ const b=document.getElementById('btn-studio-play'); if(studio.previewPlaying){clearTimeout(studio.previewTimer);studio.previewPlaying=false;b.innerHTML=`<i data-lucide="play" class="w-3 h-3"></i>`;renderPreviewFrame(studio.activeFrameIdx);}else{studio.previewPlaying=true;studio.previewFrame=studio.activeFrameIdx;studio.previewDir=1;b.innerHTML=`<i data-lucide="pause" class="w-3 h-3"></i>`;stepStudioPreview(); completeTutorialAction('play');} if (window.lucide) lucide.createIcons(); }
        function stepStudioPreview(){ if(!studio.previewPlaying)return; renderPreviewFrame(studio.previewFrame); const dur=studio.frames[studio.previewFrame]?.duration||120,mode=document.getElementById('sel-preview-dir').value,tot=studio.frames.length; if(tot>1){if(mode==='forward')studio.previewFrame=(studio.previewFrame+1)%tot;else if(mode==='reverse')studio.previewFrame=(studio.previewFrame-1+tot)%tot;else{studio.previewFrame+=studio.previewDir;if(studio.previewFrame>=tot-1){studio.previewFrame=tot-1;studio.previewDir=-1;}else if(studio.previewFrame<=0){studio.previewFrame=0;studio.previewDir=1;}}} studio.previewTimer=setTimeout(stepStudioPreview,dur); }

        window.addEventListener('keydown', e => {
            if (['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) return;
            if (e.code === 'Space') { spaceDown=true; viewportEl.style.cursor='grab'; return; }
            if (e.key === 'Tab') { e.preventDefault(); toggleZenMode(); return; }
            if (e.ctrlKey || e.metaKey) {
                if (e.key.toLowerCase()==='z') { e.preventDefault(); e.shiftKey?redoStudio():undoStudio(); }
                else if (e.key.toLowerCase()==='y') { e.preventDefault(); redoStudio(); }
                else if (e.key.toLowerCase()==='c') { e.preventDefault(); copySelection(); }
                else if (e.key.toLowerCase()==='v') { e.preventDefault(); pasteSelection(); }
                else if (e.key.toLowerCase()==='d') { e.preventDefault(); clearSelection(); }
                return;
            }
            const k=e.key.toLowerCase(), map={b:'pencil',e:'eraser',i:'eyedropper',g:'bucket',r:'replace',k:'gradient',l:'line',u:'rect',o:'ellipse',s:'spray',d:'shade',m:'marquee',w:'wand',v:'move',h:'hand',q:'lasso',c:'curve',j:'jumble',t:'stamp'};
            if(map[k]) setStudioTool(map[k]);
            else if(k==='x') swapFgBg();
            else if(k==='enter') toggleStudioPreviewPlay();
            else if(k==='0') fitCanvasToView();
            else if(k==='['){studio.brushSize=Math.max(1,studio.brushSize-1);document.getElementById('studio-brush-size').value=studio.brushSize;document.getElementById('lbl-brush-size').textContent=studio.brushSize+'px';}
            else if(k===']'){studio.brushSize=Math.min(16,studio.brushSize+1);document.getElementById('studio-brush-size').value=studio.brushSize;document.getElementById('lbl-brush-size').textContent=studio.brushSize+'px';}
            else if(k==='delete'||k==='backspace') deleteSelectionContent();
            else if(e.key==='?') openShortcutsModal();
        });
        window.addEventListener('keyup', e => { if (e.code === 'Space') { spaceDown=false; viewportEl.style.cursor='crosshair'; } });

        // Mobile Touch Painting Support
        viewportEl.addEventListener('touchstart', e => {
            if (e.target.closest('#selection-bar')) return;
            if (e.touches.length === 1) {
                e.preventDefault();
                const t = e.touches[0];
                viewportEl.dispatchEvent(new MouseEvent('mousedown', { clientX: t.clientX, clientY: t.clientY, button: 0, bubbles: true }));
            }
        }, { passive: false });
        viewportEl.addEventListener('touchmove', e => {
            if (e.touches.length === 1) {
                e.preventDefault();
                const t = e.touches[0];
                window.dispatchEvent(new MouseEvent('mousemove', { clientX: t.clientX, clientY: t.clientY, bubbles: true }));
            }
        }, { passive: false });
        viewportEl.addEventListener('touchend', e => {
            if (e.changedTouches.length === 1) {
                const t = e.changedTouches[0];
                window.dispatchEvent(new MouseEvent('mouseup', { clientX: t.clientX, clientY: t.clientY, button: 0, bubbles: true }));
            }
        });

        /* =========================================================
           NEW, TEMPLATES, IMPORT & EXPORT
        ========================================================= */
        function confirmNewSprite() {
            const w=Math.max(4,Math.min(256,parseInt(document.getElementById('new-w').value,10)||32)), h=Math.max(4,Math.min(256,parseInt(document.getElementById('new-h').value,10)||32));
            studio.projectId=uid(); studio.projectName=`Sprite ${w}x${h}`; document.getElementById('lbl-project-name').textContent=studio.projectName;
            studio.width=w; studio.height=h; studio.layers=[{id:uid(),name:'Layer 1',visible:true,locked:false,opacity:100,blendMode:'source-over'}]; studio.frames=[{id:uid(),duration:120}]; studio.cels={}; studio.tags=[]; studio.activeLayerIdx=0; studio.activeFrameIdx=0; studio.selection=null; studio.history=[]; studio.historyIdx=-1; pushHistory();
            closeModal('modal-new-sprite'); switchTab('maker-tab'); fitCanvasToView(); renderAllStudio();
        }
        function loadTemplateSprite(kind) {
            studio.projectId='tpl_'+kind; studio.projectName=kind.charAt(0).toUpperCase()+kind.slice(1)+' Sprite'; document.getElementById('lbl-project-name').textContent=studio.projectName;
            studio.width=32; studio.height=32;
            const lShadow={id:uid(),name:'Shadow',visible:true,locked:false,opacity:45,blendMode:'source-over'}, lBody={id:uid(),name:'Sprite',visible:true,locked:false,opacity:100,blendMode:'source-over'};
            studio.layers=[lBody,lShadow]; studio.frames=[{id:uid(),duration:180},{id:uid(),duration:180}]; studio.cels={}; studio.tags=[{id:uid(),name:kind.toUpperCase(),from:0,to:1,color:'#6366f1'}]; studio.activeLayerIdx=0; studio.activeFrameIdx=0;
            const drawRect=(buf,x0,y0,w,h,hex)=>{const[r,g,b,a]=hexToRgba(hex,255);for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)if(x>=0&&x<32&&y>=0&&y<32){const i=(y*32+x)*4;buf[i]=r;buf[i+1]=g;buf[i+2]=b;buf[i+3]=a;}};
            studio.frames.forEach((f,fi)=>{
                const sb=new Uint8ClampedArray(32*32*4), bb=new Uint8ClampedArray(32*32*4); drawRect(sb,9+fi,26,14-fi*2,2,'#000000');
                if(kind==='slime'){const dy=fi===1?2:0;drawRect(bb,8,12+dy,16,14-dy,'#10b981');drawRect(bb,10,10+dy,12,3,'#34d399');drawRect(bb,11,16+dy,2,3,'#0f172a');drawRect(bb,19,16+dy,2,3,'#0f172a');drawRect(bb,11,13+dy,3,2,'#a7f3d0');}
                else if(kind==='sword'){const dy=fi===1?-1:0;drawRect(bb,15,5+dy,2,16,'#cbd5e1');drawRect(bb,14,7+dy,1,13,'#f8fafc');drawRect(bb,11,20+dy,10,2,'#f59e0b');drawRect(bb,15,22+dy,2,5,'#78350f');}
                else{const w=fi===1?4:10,ox=Math.floor((10-w)/2);drawRect(bb,11+ox,9,w,14,'#f59e0b');drawRect(bb,12+ox,11,Math.max(1,w-2),10,'#fde047');}
                studio.cels[celKey(lShadow.id,f.id)]=sb; studio.cels[celKey(lBody.id,f.id)]=bb;
            });
            studio.history=[]; studio.historyIdx=-1; pushHistory(); fitCanvasToView(); renderAllStudio();
        }
        function triggerStudioImport() { document.getElementById('studio-import-input').click(); }
        document.getElementById('studio-import-input').addEventListener('change', e => {
            const file=e.target.files[0]; if(!file)return;
            if (file.name.endsWith('.aseprite') || file.name.endsWith('.ase')) { const r = new FileReader(); r.onload = ev => importAsepriteBinary(ev.target.result, file.name); r.readAsArrayBuffer(file); e.target.value = ''; return; }
            if (file.name.endsWith('.json') || file.name.endsWith('.sprf') || file.name.endsWith('.sf')) {
                const r=new FileReader(); r.onload=ev=>{try{const d=JSON.parse(ev.target.result);studio.projectId=uid();studio.projectName=file.name.replace('.sforge.json','');document.getElementById('lbl-project-name').textContent=studio.projectName;studio.width=d.width;studio.height=d.height;studio.layers=d.layers;studio.frames=d.frames;studio.tags=d.tags||[];studio.cels={};for(const k in d.cels)studio.cels[k]=typeof d.cels[k]==='string'?base64ToUint8(d.cels[k]):new Uint8ClampedArray(d.cels[k]);studio.activeLayerIdx=0;studio.activeFrameIdx=0;pushHistory();switchTab('maker-tab');fitCanvasToView();renderAllStudio();}catch{showToast('Invalid JSON','error');}}; r.readAsText(file);
            } else {
                const r=new FileReader(); r.onload=ev=>{const img=new Image();img.onload=()=>{studio.projectId=uid();studio.projectName=file.name.replace(/\.[^.]+$/,'');document.getElementById('lbl-project-name').textContent=studio.projectName;studio.width=Math.min(256,img.width);studio.height=Math.min(256,img.height);studio.layers=[{id:uid(),name:'Imported',visible:true,locked:false,opacity:100,blendMode:'source-over'}];studio.frames=[{id:uid(),duration:120}];studio.cels={};const c=document.createElement('canvas');c.width=studio.width;c.height=studio.height;c.getContext('2d').drawImage(img,0,0,studio.width,studio.height);studio.cels[celKey(studio.layers[0].id,studio.frames[0].id)]=new Uint8ClampedArray(c.getContext('2d').getImageData(0,0,studio.width,studio.height).data);pushHistory();switchTab('maker-tab');fitCanvasToView();renderAllStudio();autoPaletteWithGradients();};img.src=ev.target.result;}; r.readAsDataURL(file);
            }
            e.target.value='';
        });
        function scaleCanvasNearest(src,s){const o=document.createElement('canvas');o.width=src.width*s;o.height=src.height*s;const c=o.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(src,0,0,o.width,o.height);return o;}
        function exportCurrentFramePng(){const s=parseInt(document.getElementById('export-scale').value,10)||1,t=document.createElement('canvas');composeFrameToCanvas(studio.activeFrameIdx,t,true);const url=scaleCanvasNearest(t,s).toDataURL('image/png'); if(!saveFileCrossPlatform(`sprite_${s}x.png`,url,'image/png')){const a=document.createElement('a');a.href=url;a.download=`sprite_${s}x.png`;a.click();} closeModal('modal-export');}
        async function exportSpriteSheetZip(){const s=parseInt(document.getElementById('export-scale').value,10)||1,fw=studio.width*s,fh=studio.height*s,sh=document.createElement('canvas');sh.width=fw*studio.frames.length;sh.height=fh;const sc=sh.getContext('2d');sc.imageSmoothingEnabled=false;const t=document.createElement('canvas'),mf={};studio.frames.forEach((f,i)=>{composeFrameToCanvas(i,t,true);sc.drawImage(t,0,0,studio.width,studio.height,i*fw,0,fw,fh);mf[`frame_${i}.png`]={frame:{x:i*fw,y:0,w:fw,h:fh},duration:f.duration};});const z=new JSZip();z.file('spritesheet.png',sh.toDataURL('image/png').split(',')[1],{base64:true});z.file('spritesheet.json',JSON.stringify({frames:mf,meta:{app:'SpriteForge Studio',size:{w:sh.width,h:sh.height},frameTags:studio.tags}},null,2));const a=document.createElement('a');a.href=URL.createObjectURL(await z.generateAsync({type:'blob'}));a.download='spritesheet_bundle.zip';a.click();closeModal('modal-export');}
        function exportAnimatedGif(){const s=parseInt(document.getElementById('export-scale').value,10)||1,w=studio.width*s,h=studio.height*s,t=document.createElement('canvas'),bytes=[];const ws=x=>{for(let i=0;i<x.length;i++)bytes.push(x.charCodeAt(i));},w16=v=>{bytes.push(v&0xff,(v>>8)&0xff);};ws('GIF89a');w16(w);w16(h);bytes.push(0x80,0,0,0,0,0,255,255,255,0x21,0xff,11);ws('NETSCAPE2.0');bytes.push(3,1,0,0,0);studio.frames.forEach((f,fi)=>{composeFrameToCanvas(fi,t,true);const d=scaleCanvasNearest(t,s).getContext('2d').getImageData(0,0,w,h).data,pal=[[0,0,0]],cm=new Map(),idx=new Uint8Array(w*h);for(let p=0;p<w*h;p++){const i=p*4;if(d[i+3]<128){idx[p]=0;continue;}const r=d[i],g=d[i+1],b=d[i+2],k=(r<<16)|(g<<8)|b;if(!cm.has(k)){if(pal.length<256){cm.set(k,pal.length);pal.push([r,g,b]);}else{let best=1,bd=1e9;for(let c=1;c<pal.length;c++){const dist=(pal[c][0]-r)**2+(pal[c][1]-g)**2+(pal[c][2]-b)**2;if(dist<bd){bd=dist;best=c;}}cm.set(k,best);}}idx[p]=cm.get(k);}bytes.push(0x21,0xf9,4,0x09);w16(Math.max(2,Math.round(f.duration/10)));bytes.push(0,0,0x2c);w16(0);w16(0);w16(w);w16(h);bytes.push(0x87);for(let c=0;c<256;c++){const col=pal[c]||[0,0,0];bytes.push(col[0],col[1],col[2]);}bytes.push(8);const lzw=encodeLZW8(idx);for(let pos=0;pos<lzw.length;pos+=255){const ch=lzw.slice(pos,pos+255);bytes.push(ch.length);for(let j=0;j<ch.length;j++)bytes.push(ch[j]);}bytes.push(0);});bytes.push(0x3b);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'image/gif'}));a.download=`sprite_${s}x.gif`;a.click();closeModal('modal-export');}
        function encodeLZW8(px){const out=[];let bb=0,bc=0;const em=(c,b)=>{bb|=(c<<bc);bc+=b;while(bc>=8){out.push(bb&0xff);bb>>=8;bc-=8;}};let dict=new Map(),nc=258,cb=9;em(256,cb);let p=px[0];for(let i=1;i<px.length;i++){const k=px[i],key=(p<<8)|k;if(dict.has(key))p=dict.get(key);else{em(p,cb);if(nc<4096){dict.set(key,nc++);if(nc>(1<<cb)&&cb<12)cb++;}else{em(256,cb);dict.clear();nc=258;cb=9;}p=k;}}em(p,cb);em(257,cb);if(bc>0)out.push(bb&0xff);return out;}
        function commitStudioToLibrary(){ const t=document.createElement('canvas');composeFrameToCanvas(studio.activeFrameIdx,t,true);masterLibraryMemory.push({id:crypto.randomUUID(),data:t.toDataURL(),width:studio.width,height:studio.height});updateSystemBadgeStates();scheduleAutoSave();showToast('Saved to Vault','success'); }

        /* =========================================================
           BLOCKBENCH-STYLE EDITABLE & RESIZABLE UI
        ========================================================= */
        let uiLayout = { swapSides: false, inspectorW: 256, timelineH: 176, toolsCols: 2 };

        
        function toggleMinimizePanel(bodyId, btn) {
            const body = document.getElementById(bodyId);
            if (!body) return;
            const collapsed = body.classList.toggle('hidden');
            if (btn) btn.textContent = collapsed ? '+' : '─';
        }
        function closeDockPanel(panelId) {
            const el = document.getElementById(panelId);
            if (el) el.classList.add('hidden');
            const map = { 'dock-tools':'chk-vis-tools', 'tut-preview-box':'chk-vis-preview', 'tut-color-box':'chk-vis-color', 'tut-palette-box':'chk-vis-palette', 'dock-timeline':'chk-vis-timeline' };
            const chk = document.getElementById(map[panelId]);
            if (chk) chk.checked = false;
            fitCanvasToView();
            showToast('Panel closed — reopen anytime in Edit UI', 'info');
        }
        function startDragDock(id) { /* Handled via Swap Sides in Edit UI */ }
        // Drag-and-drop reorder for Inspector Cards (Preview, Color, Palette)
        (function initInspectorDrag() {
            let dragSrc = null;
            document.addEventListener('dragstart', e => {
                const card = e.target.closest('.inspector-card');
                if (!card) return;
                dragSrc = card;
                e.dataTransfer.effectAllowed = 'move';
                card.style.opacity = '0.5';
            });
            document.addEventListener('dragend', e => {
                const card = e.target.closest('.inspector-card');
                if (card) card.style.opacity = '1';
                document.querySelectorAll('.panel-drag-over').forEach(el => el.classList.remove('panel-drag-over'));
            });
            document.addEventListener('dragover', e => {
                const card = e.target.closest('.inspector-card');
                if (!card || !dragSrc || card === dragSrc) return;
                e.preventDefault();
                card.classList.add('panel-drag-over');
            });
            document.addEventListener('dragleave', e => {
                const card = e.target.closest('.inspector-card');
                if (card) card.classList.remove('panel-drag-over');
            });
            document.addEventListener('drop', e => {
                const card = e.target.closest('.inspector-card');
                if (!card || !dragSrc || card === dragSrc) return;
                e.preventDefault();
                card.classList.remove('panel-drag-over');
                const parent = card.parentElement;
                const cards = Array.from(parent.children);
                if (cards.indexOf(dragSrc) < cards.indexOf(card)) parent.insertBefore(dragSrc, card.nextSibling);
                else parent.insertBefore(dragSrc, card);
                dragSrc = null;
            });
        })();

        
        function toggleValueFilter() {
            studio.valueFilter = !studio.valueFilter;
            cnvDisplay.style.filter = studio.valueFilter ? 'grayscale(100%)' : '';
            const b = document.getElementById('btn-val-filter');
            if (b) { b.style.background = studio.valueFilter ? 'var(--accent)' : ''; b.classList.toggle('text-white', studio.valueFilter); }
        }
        function quadBezierPoints(x0,y0,x1,y1,x2,y2) {
            const pts = [], steps = Math.max(12, Math.abs(x2-x0)+Math.abs(y2-y0)*2);
            for (let i=0; i<=steps; i++) {
                const t=i/steps, u=1-t;
                pts.push([Math.round(u*u*x0 + 2*u*t*x1 + t*t*x2), Math.round(u*u*y0 + 2*u*t*y1 + t*t*y2)]);
            }
            return pts;
        }
        function applyJumbleBrush(buf, cx, cy) {
            const w=studio.width, h=studio.height, r=Math.max(1, studio.brushSize);
            for (let i=0; i<r*3; i++) {
                const x1=cx+Math.floor((Math.random()*2-1)*r), y1=cy+Math.floor((Math.random()*2-1)*r);
                const x2=cx+Math.floor((Math.random()*2-1)*r), y2=cy+Math.floor((Math.random()*2-1)*r);
                if (x1>=0&&x1<w&&y1>=0&&y1<h&&x2>=0&&x2<w&&y2>=0&&y2<h) {
                    const i1=(y1*w+x1)*4, i2=(y2*w+x2)*4;
                    for (let c=0;c<4;c++){ const tmp=buf[i1+c]; buf[i1+c]=buf[i2+c]; buf[i2+c]=tmp; }
                }
            }
        }
        function finalizeLassoSelection(poly) {
            if (!poly || poly.length < 3) return;
            const w=studio.width, h=studio.height, mask=new Uint8Array(w*h);
            let minX=w, maxX=0, minY=h, maxY=0;
            for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
                let inside = false;
                for (let i=0, j=poly.length-1; i<poly.length; j=i++) {
                    const xi=poly[i][0], yi=poly[i][1], xj=poly[j][0], yj=poly[j][1];
                    if (((yi>y)!==(yj>y)) && (x < (xj-xi)*(y-yi)/(yj-yi+1e-9)+xi)) inside = !inside;
                }
                if (inside) { mask[y*w+x]=1; if(x<minX)minX=x; if(x>maxX)maxX=x; if(y<minY)minY=y; if(y>maxY)maxY=y; }
            }
            if (maxX >= minX) { studio.selection = { mask, x:minX, y:minY, w:maxX-minX+1, h:maxY-minY+1, floatingData:null }; updateSelectionBar(); renderStudioViewport(); }
        }
        function makeStampFromSelection() {
            const s = studio.selection, buf = getActiveCelBuffer(false);
            if (!s || !buf) return;
            const data = new Uint8ClampedArray(s.w * s.h * 4);
            for (let y=0; y<s.h; y++) for (let x=0; x<s.w; x++) {
                const gx=s.x+x, gy=s.y+y;
                if (s.mask[gy*studio.width+gx]) { const si=(gy*studio.width+gx)*4, di=(y*s.w+x)*4; for(let c=0;c<4;c++) data[di+c]=buf[si+c]; }
            }
            studio.customStamp = { w: s.w, h: s.h, data };
            clearSelection(); setStudioTool('stamp');
            showToast('Custom Stamp created! Click to stamp', 'success');
        }
        function applyCustomStamp(buf, cx, cy) {
            const st = studio.customStamp; if (!st) { showToast('Select a region and click Stamp first', 'info'); return; }
            const ox = cx - Math.floor(st.w/2), oy = cy - Math.floor(st.h/2);
            for (let y=0; y<st.h; y++) for (let x=0; x<st.w; x++) {
                const si = (y*st.w+x)*4;
                if (st.data[si+3] > 0) plotPixelRaw(buf, ox+x, oy+y, st.data[si], st.data[si+1], st.data[si+2], st.data[si+3], 'paint');
            }
        }
        function linkCelToNextFrame() {
            const l = studio.layers[studio.activeLayerIdx];
            if (!l || studio.frames.length < 2) { showToast('Need at least 2 frames to link', 'info'); return; }
            const f1 = studio.frames[studio.activeFrameIdx], f2 = studio.frames[(studio.activeFrameIdx+1)%studio.frames.length];
            const k1 = celKey(l.id, f1.id), k2 = celKey(l.id, f2.id);
            if (!studio.cels[k1]) studio.cels[k1] = new Uint8ClampedArray(studio.width*studio.height*4);
            studio.cels[k2] = studio.cels[k1]; // Shared buffer reference!
            renderTimelineUI(); renderStudioViewport();
            showToast(`Linked ${l.name} Frame ${studio.activeFrameIdx+1} ↔ ${((studio.activeFrameIdx+1)%studio.frames.length)+1}`, 'success');
        }
        function generateNormalMapLayer() {
            const tmp = document.createElement('canvas'); composeFrameToCanvas(studio.activeFrameIdx, tmp, true);
            const w=studio.width, h=studio.height, src=tmp.getContext('2d').getImageData(0,0,w,h).data;
            const out = new Uint8ClampedArray(w*h*4);
            const ht = (x,y) => { if(x<0||x>=w||y<0||y>=h)return 0; const i=(y*w+x)*4; return src[i+3]>0 ? (src[i]+src[i+1]+src[i+2])/(3*255) : 0; };
            for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
                const i=(y*w+x)*4; if(src[i+3]===0) continue;
                const dx=(ht(x-1,y)-ht(x+1,y))*2.0, dy=(ht(x,y-1)-ht(x,y+1))*2.0, dz=1.0;
                const len=Math.hypot(dx,dy,dz)||1;
                out[i]=Math.round(((dx/len)*0.5+0.5)*255); out[i+1]=Math.round(((dy/len)*0.5+0.5)*255); out[i+2]=Math.round(((dz/len)*0.5+0.5)*255); out[i+3]=255;
            }
            const nl = { id: uid(), name: 'Normal Map', visible: true, locked: false, opacity: 100, blendMode: 'source-over' };
            studio.layers.unshift(nl); studio.activeLayerIdx = 0;
            studio.cels[celKey(nl.id, studio.frames[studio.activeFrameIdx].id)] = out;
            pushHistory(); renderAllStudio();
            showToast('Generated 2D Normal Map layer!', 'success');
        }
        function rotateActiveCelArbitrary() {
            const buf = getActiveCelBuffer(false); if (!buf) return;
            const deg = parseFloat(document.getElementById('inp-rot-angle')?.value || '45');
            const rad = (-deg * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad);
            const w=studio.width, h=studio.height, cx=(w-1)/2, cy=(h-1)/2, copy=new Uint8ClampedArray(buf);
            buf.fill(0);
            for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
                const sx = Math.round(cx + (x-cx)*cos - (y-cy)*sin), sy = Math.round(cy + (x-cx)*sin + (y-cy)*cos);
                if (sx>=0&&sx<w&&sy>=0&&sy<h) { const si=(sy*w+sx)*4, di=(y*w+x)*4; for(let c=0;c<4;c++) buf[di+c]=copy[si+c]; }
            }
            pushHistory(); renderAllStudio();
        }
        function vsExportObjMesh() {
            let obj = '# SpriteForge 3D Voxel Mesh\n';
            let vIdx = 1;
            const dirs = [[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];
            const quads = [
                [[0,0,1],[1,0,1],[1,1,1],[0,1,1]], [[0,1,0],[1,1,0],[1,0,0],[0,0,0]],
                [[1,0,0],[1,1,0],[1,1,1],[1,0,1]], [[0,1,0],[0,0,0],[0,0,1],[0,1,1]],
                [[0,1,0],[0,1,1],[1,1,1],[1,1,0]], [[0,0,0],[1,0,0],[1,0,1],[0,0,1]]
            ];
            const at = (x,y,z) => (x<0||y<0||z<0||x>=VS.W||y>=VS.D||z>=VS.H) ? 0 : VS.v[vsIdx(x,y,z)];
            for (let z=0;z<VS.H;z++) for (let y=0;y<VS.D;y++) for (let x=0;x<VS.W;x++) {
                if (!at(x,y,z)) continue;
                dirs.forEach(([dx,dy,dz], fi) => {
                    if (at(x+dx,y+dy,z+dz)) return;
                    quads[fi].forEach(([qx,qy,qz]) => { obj += `v ${x+qx} ${z+qz} ${y+qy}\n`; });
                    obj += `f ${vIdx} ${vIdx+1} ${vIdx+2} ${vIdx+3}\n`;
                    vIdx += 4;
                });
            }
            const blob = new Blob([obj], { type: 'text/plain' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'spriteforge_3d_mesh.obj'; a.click();
            showToast('Exported 3D .OBJ Mesh!', 'success');
        }

        
        /* =========================================================
           INDEXED COLOR REMAP, CEL TWEENING, AUTO-SAVE & TILEMAP
        ========================================================= */
        // Auto-save 3D Stacker & Studio periodically + on page hide/unload
        function save3DStackerToLocal() {
            try {
                let b = ''; for (const q of VS.v) b += String.fromCharCode(q);
                localStorage.setItem('spriteforge_3d_v2', JSON.stringify({ W:VS.W, D:VS.D, H:VS.H, pal:vsPal, data:btoa(b) }));
            } catch {}
        }
        function load3DStackerFromLocal() {
            try {
                const raw = JSON.parse(localStorage.getItem('spriteforge_3d_v2') || 'null');
                if (raw && raw.data) {
                    VS.W=raw.W; VS.D=raw.D; VS.H=raw.H; VS.cut=raw.H; vsPal=raw.pal||vsPal;
                    VS.v = Uint8Array.from(atob(raw.data), c => c.charCodeAt(0));
                    vsRebuildPal(); vsSyncGridSelects(); vsUi(); vsChanged();
                }
            } catch {}
        }
        setInterval(() => { saveEverythingToLocalStorage();  }, 5000);
        window.addEventListener('beforeunload', () => { saveEverythingToLocalStorage();  });

        // Indexed Color Mode: remap old hex -> new hex across all cels when editing hex input
        let lastFgBeforeEdit = '#6366f1';
        document.getElementById('input-hex')?.addEventListener('focus', e => { lastFgBeforeEdit = e.target.value; });
        document.getElementById('input-hex')?.addEventListener('change', e => {
            if (document.getElementById('chk-indexed-mode')?.checked && /^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
                const [or,og,ob] = hexToRgba(lastFgBeforeEdit), [nr,ng,nb] = hexToRgba(e.target.value);
                for (const k in studio.cels) {
                    const b = studio.cels[k];
                    for (let i=0; i<b.length; i+=4) if (b[i+3]>0 && b[i]===or && b[i+1]===og && b[i+2]===ob) { b[i]=nr; b[i+1]=ng; b[i+2]=nb; }
                }
                const pi = studio.currentPalette.indexOf(lastFgBeforeEdit);
                if (pi >= 0) { studio.currentPalette[pi] = e.target.value; renderPaletteGrid(); }
                lastFgBeforeEdit = e.target.value;
                pushHistory(); renderAllStudio();
                showToast('Indexed color updated across all frames!', 'success');
            }
        });

        // Cel Motion Tweening: interpolates centroid between current & next frame into 2 new in-between frames
        function tweenToNextFrame() {
            if (studio.frames.length < 2) { showToast('Need at least 2 frames to tween', 'info'); return; }
            const l = studio.layers[studio.activeLayerIdx];
            const f1 = studio.frames[studio.activeFrameIdx], f2 = studio.frames[(studio.activeFrameIdx+1)%studio.frames.length];
            const b1 = studio.cels[celKey(l.id, f1.id)], b2 = studio.cels[celKey(l.id, f2.id)];
            if (!b1 || !b2) return;
            const centroid = buf => {
                let sx=0, sy=0, cnt=0, w=studio.width, h=studio.height;
                for (let y=0;y<h;y++) for (let x=0;x<w;x++) if(buf[(y*w+x)*4+3]>0){ sx+=x; sy+=y; cnt++; }
                return cnt ? [sx/cnt, sy/cnt] : [0,0];
            };
            const [x1,y1] = centroid(b1), [x2,y2] = centroid(b2);
            const steps = 2;
            for (let st=1; st<=steps; st++) {
                const t = st/(steps+1), dx = Math.round((x2-x1)*t), dy = Math.round((y2-y1)*t);
                const nf = { id: uid(), duration: f1.duration };
                studio.frames.splice(studio.activeFrameIdx + st, 0, nf);
                const nb = new Uint8ClampedArray(studio.width*studio.height*4);
                const w=studio.width, h=studio.height;
                for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
                    const nx=x+dx, ny=y+dy;
                    if (nx>=0&&nx<w&&ny>=0&&ny<h) { const si=(y*w+x)*4, di=(ny*w+nx)*4; for(let c=0;c<4;c++) nb[di+c]=b1[si+c]; }
                }
                studio.cels[celKey(l.id, nf.id)] = nb;
            }
            pushHistory(); renderAllStudio();
            showToast('Generated 2 tween frames!', 'success');
        }

        // Tilemap & 4-Bit Auto-Tiling Engine
        let tmSize = 12, tmGrid = Array(12*12).fill(null), tmSelectedVault = null, tmDown = false;
        function tmLoadStorage() {
            try {
                const d = JSON.parse(localStorage.getItem('spriteforge_tilemap_v2') || 'null');
                if (d && d.grid) { tmSize = d.size || 12; tmGrid = d.grid; const sel=document.getElementById('tm-size'); if(sel) sel.value=tmSize; }
            } catch {}
        }
        function tmSaveStorage() { try { localStorage.setItem('spriteforge_tilemap_v2', JSON.stringify({ size: tmSize, grid: tmGrid })); } catch {} }
        function tmResize(n) { tmSize = n; tmGrid = Array(n*n).fill(null); tmSaveStorage(); tmRender(); }
        function tmClear() { tmGrid.fill(null); tmSaveStorage(); tmRender(); }
        function tmSyncVault() {
            const box = document.getElementById('tm-vault-list'); if (!box) return;
            box.innerHTML = masterLibraryMemory.map(m => `<button onclick="tmSelectedVault='${m.data}'; document.getElementById('tm-mode').value='vault';" class="aspect-square checkerboard rounded border border-theme p-0.5 hover:border-indigo-500"><img src="${m.data}" class="w-full h-full pixelated"></button>`).join('') || '<span class="col-span-4 text-[10px] text-muted">Save sprites to Vault first</span>';
        }
        function tmRender() {
            const c = document.getElementById('cnv-tilemap'); if (!c) return;
            const sz = 384, cell = sz / tmSize, g = c.getContext('2d');
            g.imageSmoothingEnabled = false; g.clearRect(0,0,sz,sz);
            const col = document.getElementById('tm-color')?.value || '#22c55e';
            for (let y=0; y<tmSize; y++) for (let x=0; x<tmSize; x++) {
                const v = tmGrid[y*tmSize+x];
                if (v && v.type === 'auto') {
                    const has = (nx,ny) => nx>=0&&nx<tmSize&&ny>=0&&ny<tmSize&&tmGrid[ny*tmSize+nx]?.type==='auto';
                    const top=has(x,y-1), bot=has(x,y+1), lft=has(x-1,y), rgt=has(x+1,y);
                    g.fillStyle = col; g.fillRect(x*cell, y*cell, cell, cell);
                    g.fillStyle = 'rgba(0,0,0,0.35)';
                    if (!top) g.fillRect(x*cell, y*cell, cell, 3);
                    if (!bot) g.fillRect(x*cell, (y+1)*cell-3, cell, 3);
                    if (!lft) g.fillRect(x*cell, y*cell, 3, cell);
                    if (!rgt) g.fillRect((x+1)*cell-3, y*cell, 3, cell);
                } else if (v && v.type === 'img') {
                    const im = new Image(); im.onload = () => g.drawImage(im, x*cell, y*cell, cell, cell); im.src = v.src;
                }
            }
            g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1; g.beginPath();
            for (let i=1; i<tmSize; i++) { g.moveTo(i*cell+0.5,0); g.lineTo(i*cell+0.5,sz); g.moveTo(0,i*cell+0.5); g.lineTo(sz,i*cell+0.5); }
            g.stroke();
        }
        function tmPaint(e) {
            const c = document.getElementById('cnv-tilemap'); if (!c) return;
            const r = c.getBoundingClientRect(), x = Math.floor(((e.clientX-r.left)/r.width)*tmSize), y = Math.floor(((e.clientY-r.top)/r.height)*tmSize);
            if (x<0||x>=tmSize||y<0||y>=tmSize) return;
            const mode = document.getElementById('tm-mode')?.value || 'autotile';
            if (mode === 'erase') tmGrid[y*tmSize+x] = null;
            else if (mode === 'vault' && tmSelectedVault) tmGrid[y*tmSize+x] = { type:'img', src: tmSelectedVault };
            else tmGrid[y*tmSize+x] = { type:'auto' };
            tmSaveStorage(); tmRender();
        }
        const tmCnv = document.getElementById('cnv-tilemap');
        if (tmCnv) {
            tmCnv.addEventListener('pointerdown', e => { tmDown=true; tmPaint(e); });
            tmCnv.addEventListener('pointermove', e => { if(tmDown) tmPaint(e); });
            window.addEventListener('pointerup', () => { tmDown=false; });
        }
        function tmExportPng() {
            const c = document.getElementById('cnv-tilemap'); if (!c) return;
            const url = c.toDataURL('image/png');
            if (!saveFileCrossPlatform('tilemap.png', url, 'image/png')) { const a=document.createElement('a'); a.href=url; a.download='tilemap.png'; a.click(); }
        }

        function openLayoutModal() { document.getElementById('modal-layout').classList.remove('hidden'); }
        function togglePanelVis(id, show) {
            const el = document.getElementById(id);
            if (el) el.classList.toggle('hidden', !show);
            fitCanvasToView();
        }
        function toggleSwapSides() {
            uiLayout.swapSides = !uiLayout.swapSides;
            applyUiLayout();
        }
        function toggleToolsOrientation() {
            uiLayout.toolsCols = uiLayout.toolsCols === 2 ? 1 : 2;
            applyUiLayout();
        }
        function resetUiLayout() {
            uiLayout = { swapSides: false, inspectorW: 256, timelineH: 176, toolsCols: 2 };
            ['dock-tools','tut-preview-box','tut-palette-box','dock-timeline'].forEach(id => {
                const el = document.getElementById(id); if (el) el.classList.remove('hidden');
            });
            ['chk-vis-tools','chk-vis-preview','chk-vis-palette','chk-vis-timeline'].forEach(id => {
                const el = document.getElementById(id); if (el) el.checked = true;
            });
            applyUiLayout();
            showToast('Layout reset to default', 'info');
        }
        function applyUiLayout() {
            const mid = document.getElementById('dock-tools')?.parentElement;
            const tools = document.getElementById('dock-tools');
            const insp = document.getElementById('dock-inspector');
            const resI = document.getElementById('resizer-inspector');
            const vp = document.getElementById('studio-viewport');
            const tl = document.getElementById('dock-timeline');
            const grid = document.getElementById('studio-tool-grid');

            if (mid && tools && insp && vp && resI) {
                if (uiLayout.swapSides) {
                    mid.appendChild(insp); mid.appendChild(resI); mid.appendChild(vp); mid.appendChild(tools);
                    insp.style.order = 1; resI.style.order = 2; vp.style.order = 3; tools.style.order = 4;
                } else {
                    tools.style.order = 1; vp.style.order = 2; resI.style.order = 3; insp.style.order = 4;
                }
                if (window.innerWidth >= 768) insp.style.width = uiLayout.inspectorW + 'px';
            }
            if (tl && !studio.timelineCollapsed) tl.style.height = uiLayout.timelineH + 'px';
            if (tools && grid && window.innerWidth >= 768) {
                tools.style.width = uiLayout.toolsCols === 1 ? '44px' : '74px';
                grid.className = uiLayout.toolsCols === 1 ? 'grid grid-cols-1 gap-1 w-full' : 'grid grid-cols-2 gap-1 w-full';
            }
            try { localStorage.setItem('spriteforge_layout_v2', JSON.stringify(uiLayout)); } catch {}
            fitCanvasToView();
        }

        // Drag Resizers
        (function initResizers() {
            const resI = document.getElementById('resizer-inspector');
            const resT = document.getElementById('resizer-timeline');
            let dragMode = null;
            if (resI) resI.addEventListener('mousedown', e => { e.preventDefault(); dragMode = 'insp'; });
            if (resT) resT.addEventListener('mousedown', e => { e.preventDefault(); dragMode = 'tl'; });
            window.addEventListener('mousemove', e => {
                if (!dragMode) return;
                if (dragMode === 'insp') {
                    const w = uiLayout.swapSides ? e.clientX : (window.innerWidth - e.clientX);
                    uiLayout.inspectorW = Math.max(200, Math.min(420, w));
                    document.getElementById('dock-inspector').style.width = uiLayout.inspectorW + 'px';
                } else if (dragMode === 'tl') {
                    const h = window.innerHeight - e.clientY - 22;
                    uiLayout.timelineH = Math.max(96, Math.min(340, h));
                    document.getElementById('dock-timeline').style.height = uiLayout.timelineH + 'px';
                }
            });
            window.addEventListener('mouseup', () => {
                if (dragMode) { dragMode = null; applyUiLayout(); }
            });
            try {
                const saved = JSON.parse(localStorage.getItem('spriteforge_layout_v2') || 'null');
                if (saved) uiLayout = { ...uiLayout, ...saved };
            } catch {}
        })();


        /* =========================================================
           MODULE 5: 3D VOXEL SPRITE-STACK EDITOR ENGINE
        ========================================================= */
        const VS_SIZES = [8, 12, 16, 20, 24, 32];
        const VS_TOOLS = [['add','Add','B'],['erase','Erase','E'],['paint','Paint','P'],['pick','Pick','I'],['box','Box','X'],['orbit','Orbit','O']];
        let vsPal = ['#000000','#e8e6df','#9aa3b2','#4d5566','#262a33','#c8402f','#e0813a','#e8c14a','#7fb85a','#3f8f58','#3aa6a0','#4a86c5','#3b55a8','#8a63b8','#d0679b','#7b4d2b','#c9a37a'];
        const VS = { W:16, D:16, H:16, v:new Uint8Array(16*16*16), cut:16, tool:'add', col:5, mirror:false, shade:true, yaw:0.8, pitch:0.62, zoom:14 };
        const VSK = { ex:[0,0,0], ey:[0,0,0], sx0:0, sy0:0 };
        let vsSG=[1,1,1], vsPS=[], vsPR=[], vsLayers=[];
        let vsCW=0, vsCH=0, vsCX=0, vsCY=0, vsMX=0, vsMY=0, vsHov=null, vsBoxA=null, vsOrb=false, vsStroke=false, vsSnapped=false, vsLDirty=true, vsNeed=true;
        let vsAng=0, vsLastT=performance.now(), vsRaf=null, vsLastPtr=null;
        const vsIdx = (x,y,z) => (z * VS.D + y) * VS.W + x;

        function vsRebuildPal() {
            vsPR = vsPal.map(h => [1,3,5].map(i => parseInt(h.slice(i,i+2), 16)));
            const sh = (c,f) => `rgb(${c.map(q => Math.min(255, Math.round(q*f))).join(',')})`;
            vsPS = vsPR.map(c => [sh(c,0.82), sh(c,0.66), sh(c,1.12)]);
        }

        const vsU = [], vsR = [];
        const vsSnap = () => ({ W:VS.W, D:VS.D, H:VS.H, v:VS.v.slice() });
        function vsRest(o) { VS.W=o.W; VS.D=o.D; VS.H=o.H; VS.v=o.v; VS.cut=Math.min(VS.cut,VS.H); vsBoxA=null; vsSyncGridSelects(); vsUi(); vsChanged(); }
        function vsSnapOnce() { if(vsSnapped)return; vsSnapped=true; vsU.push(vsSnap()); if(vsU.length>60)vsU.shift(); vsR.length=0; }
        function vsUndo() { if(vsU.length){ vsR.push(vsSnap()); vsRest(vsU.pop()); } }
        function vsRedo() { if(vsR.length){ vsU.push(vsSnap()); vsRest(vsR.pop()); } }
        function vsChanged() { vsLDirty=true; vsNeed=true; }

        function vsSetV(x,y,z,val) {
            const put = X => { if(X>=0&&y>=0&&z>=0&&X<VS.W&&y<VS.D&&z<VS.cut) VS.v[vsIdx(X,y,z)] = val; };
            put(x); if(VS.mirror) put(VS.W-1-x);
        }
        function vsFillBox(a,b,val) {
            const lo = a.map((q,i) => Math.max(0, Math.min(q, b[i])));
            const hi = a.map((q,i) => Math.min([VS.W,VS.D,VS.H][i]-1, Math.max(q, b[i])));
            vsSnapOnce();
            for(let z=lo[2];z<=hi[2];z++) for(let y=lo[1];y<=hi[1];y++) for(let x=lo[0];x<=hi[0];x++) vsSetV(x,y,z,val);
            vsChanged();
        }

        function vsPick(px, py) {
            const {W,D} = VS, s = VS.zoom, u = (px - vsCX)/s, v = (vsCY - py)/s;
            const sy = Math.sin(VS.yaw), cy = Math.cos(VS.yaw), sp = Math.sin(VS.pitch), cp = Math.cos(VS.pitch);
            const x1 = u, y1 = v*sp - 100*cp, z1 = v*cp + 100*sp;
            const o = [cy*x1 + sy*y1 + W/2, -sy*x1 + cy*y1 + D/2, z1 + VS.H/2];
            const d = [sy*cp, cy*cp, -sp], L = [W, D, VS.cut];
            let t0=0, t1=1e9, ax=-1;
            for(let a=0;a<3;a++){
                if(Math.abs(d[a])<1e-9){ if(o[a]<0||o[a]>L[a]) return null; continue; }
                let ta=-o[a]/d[a], tb=(L[a]-o[a])/d[a]; if(ta>tb)[ta,tb]=[tb,ta];
                if(ta>t0){t0=ta;ax=a;} t1=Math.min(t1,tb);
            }
            if(t0<=t1){
                const p=[0,1,2].map(a=>o[a]+d[a]*(t0+1e-6)), c=p.map(Math.floor);
                const st=d.map(Math.sign), td=d.map(q=>Math.abs(q)<1e-9?1e9:Math.abs(1/q));
                const tm=[0,1,2].map(a=>Math.abs(d[a])<1e-9?1e9:((st[a]>0?c[a]+1:c[a])-p[a])/d[a]);
                let n=[0,0,0]; if(ax>=0) n[ax]=-st[ax];
                for(let i=0;i<200;i++){
                    if(c[0]<0||c[1]<0||c[2]<0||c[0]>=W||c[1]>=D||c[2]>=VS.cut) break;
                    if(VS.v[vsIdx(c[0],c[1],c[2])]) return {c:c.slice(), n};
                    const a = tm[0]<tm[1] ? (tm[0]<tm[2]?0:2) : (tm[1]<tm[2]?1:2);
                    c[a]+=st[a]; tm[a]+=td[a]; n=[0,0,0]; n[a]=-st[a];
                }
            }
            if(d[2]<0){
                const t=-o[2]/d[2], gx=Math.floor(o[0]+d[0]*t), gy=Math.floor(o[1]+d[1]*t);
                if(gx>=0&&gy>=0&&gx<W&&gy<D) return {c:[gx,gy,-1], n:[0,0,1]};
            }
            return null;
        }
        const vsTgt = h => [h.c[0]+h.n[0], h.c[1]+h.n[1], h.c[2]+h.n[2]];

        function vsAct(e) {
            const h = vsPick(vsMX, vsMY); if(!h) return;
            const real = h.c[2]>=0, t = vsTgt(h), k = VS.tool;
            if(k==='pick'){ if(real){ VS.col=VS.v[vsIdx(...h.c)]; vsUi(); } return; }
            if(k==='add'){ vsSnapOnce(); vsSetV(t[0],t[1],t[2],VS.col); vsChanged(); }
            else if(k==='erase'&&real){ vsSnapOnce(); vsSetV(h.c[0],h.c[1],h.c[2],0); vsChanged(); }
            else if(k==='paint'&&real){ vsSnapOnce(); vsSetV(h.c[0],h.c[1],h.c[2],VS.col); vsChanged(); }
            else if(k==='box'){
                if(!vsBoxA){ vsBoxA=t; vsNeed=true; }
                else { if(e&&e.shiftKey&&real) vsFillBox(vsBoxA,h.c,0); else vsFillBox(vsBoxA,t,VS.col); vsBoxA=null; }
            }
        }

        const vsEd = document.getElementById('vs-ed'), vsEg = vsEd ? vsEd.getContext('2d') : null;
        const vsDpr = window.devicePixelRatio || 1;
        if (vsEd) {
            vsEd.addEventListener('contextmenu', e => e.preventDefault());
            vsEd.addEventListener('pointerdown', e => {
                vsEd.setPointerCapture(e.pointerId);
                const r = vsEd.getBoundingClientRect(); vsMX = e.clientX-r.left; vsMY = e.clientY-r.top;
                vsLastPtr = { x: e.clientX, y: e.clientY };
                if(e.button!==0 || VS.tool==='orbit'){ vsOrb=true; return; }
                vsStroke=true; vsSnapped=false; vsAct(e);
            });
            vsEd.addEventListener('pointermove', e => {
                const r = vsEd.getBoundingClientRect(); vsMX = e.clientX-r.left; vsMY = e.clientY-r.top;
                if(vsOrb && vsLastPtr){
                    VS.yaw += (e.clientX - vsLastPtr.x)*0.01;
                    VS.pitch = Math.max(0.05, Math.min(1.5, VS.pitch + (e.clientY - vsLastPtr.y)*0.01));
                    vsLastPtr = { x: e.clientX, y: e.clientY };
                } else if(vsStroke && (VS.tool==='paint'||VS.tool==='erase')) vsAct(e);
                vsHov = vsOrb ? null : vsPick(vsMX, vsMY); vsNeed=true;
            });
            vsEd.addEventListener('pointerup', () => { vsStroke=vsOrb=false; vsSnapped=false; vsLastPtr=null; });
            vsEd.addEventListener('pointerleave', () => { vsHov=null; vsNeed=true; });
            vsEd.addEventListener('wheel', e => { e.preventDefault(); VS.zoom = Math.max(3, Math.min(48, VS.zoom * Math.exp(-e.deltaY*0.001))); vsNeed=true; }, {passive:false});
        }
        function vsZoom(dir) { VS.zoom = Math.max(4, Math.min(44, VS.zoom + dir * 2)); vsNeed=true; }

        function vsFacePath(g,x,y,z,a,sg) {
            const p=[x,y,z]; if(sg>0)p[a]++;
            const X=VSK.sx0+VSK.ex[0]*p[0]+VSK.ex[1]*p[1]+VSK.ex[2]*p[2], Y=VSK.sy0+VSK.ey[0]*p[0]+VSK.ey[1]*p[1]+VSK.ey[2]*p[2];
            const u=(a+1)%3, v=(a+2)%3, eu=VSK.ex[u], fu=VSK.ey[u], ev=VSK.ex[v], fv=VSK.ey[v];
            g.beginPath(); g.moveTo(X,Y); g.lineTo(X+eu,Y+fu); g.lineTo(X+eu+ev,Y+fu+fv); g.lineTo(X+ev,Y+fv); g.closePath();
        }
        const vsProj = (x,y,z) => [VSK.sx0+VSK.ex[0]*x+VSK.ex[1]*y+VSK.ex[2]*z, VSK.sy0+VSK.ey[0]*x+VSK.ey[1]*y+VSK.ey[2]*z];
        function vsOutline(c,fill) {
            for(let a=0;a<3;a++){ if(!vsSG[a])continue; vsFacePath(vsEg,c[0],c[1],c[2],a,vsSG[a]); vsEg.fillStyle=fill; vsEg.fill(); vsEg.strokeStyle='#6366f1'; vsEg.lineWidth=2; vsEg.stroke(); }
        }
        function vsDraw() {
            if(!vsEg || !vsCW) return;
            const {W,D,H} = VS, s = VS.zoom, g = vsEg;
            const sy=Math.sin(VS.yaw), cy=Math.cos(VS.yaw), sp=Math.sin(VS.pitch), cp=Math.cos(VS.pitch);
            VSK.ex=[s*cy,-s*sy,0]; VSK.ey=[-s*sy*sp,-s*cy*sp,-s*cp];
            VSK.sx0=vsCX-(VSK.ex[0]*W/2+VSK.ex[1]*D/2); VSK.sy0=vsCY-(VSK.ey[0]*W/2+VSK.ey[1]*D/2+VSK.ey[2]*H/2);
            const d=[sy*cp,cy*cp,-sp]; vsSG=d.map(q=>Math.abs(q)<1e-6?0:(q<0?1:-1));
            g.setTransform(vsDpr,0,0,vsDpr,0,0); g.clearRect(0,0,vsCW,vsCH);
            g.fillStyle='rgba(255,255,255,0.03)'; g.beginPath();
            [[0,0],[W,0],[W,D],[0,D]].forEach(([x,y],i)=>{const p=vsProj(x,y,0); i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);});
            g.closePath(); g.fill();
            g.strokeStyle='rgba(255,255,255,0.08)'; g.lineWidth=1; g.beginPath();
            for(let i=0;i<=W;i++){const a=vsProj(i,0,0),b=vsProj(i,D,0);g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);}
            for(let j=0;j<=D;j++){const a=vsProj(0,j,0),b=vsProj(W,j,0);g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);}
            g.stroke();

            const cut=Math.min(VS.cut,H), v=VS.v;
            const rng=(n,desc)=>{const a=[];for(let i=0;i<n;i++)a.push(i);return desc?a.reverse():a;};
            const xs=rng(W,d[0]>0), ys=rng(D,d[1]>0), zs=rng(cut,d[2]>0);
            const solid=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<W&&y<D&&z<cut&&v[(z*D+y)*W+x]!==0;
            g.lineJoin='round'; g.lineWidth=1; g.strokeStyle='rgba(0,0,0,.32)'; const edge=s>=5;
            for(const z of zs)for(const y of ys)for(const x of xs){
                const c=v[(z*D+y)*W+x]; if(!c) continue;
                for(let a=0;a<3;a++){
                    const sg=vsSG[a]; if(!sg)continue;
                    const q=[x,y,z]; q[a]+=sg; if(solid(q[0],q[1],q[2]))continue;
                    vsFacePath(g,x,y,z,a,sg); g.fillStyle=vsPS[c][a]; g.fill(); if(edge)g.stroke();
                }
            }
            if(vsBoxA) vsOutline(vsBoxA,'rgba(232,193,74,.3)');
            if(vsHov){
                const real=vsHov.c[2]>=0, k=VS.tool;
                if(k==='add'||k==='box') vsOutline(vsTgt(vsHov),'rgba(99,102,241,.28)');
                else if(real&&k!=='orbit') vsOutline(vsHov.c,'rgba(99,102,241,.22)');
            }
        }
        function vsFit() {
            const wrap = document.getElementById('vs-ed-wrap'); if(!wrap || !vsEd) return;
            const r = wrap.getBoundingClientRect();
            vsCW = Math.max(200, r.width); vsCH = Math.max(200, r.height);
            vsEd.width = vsCW * vsDpr; vsEd.height = vsCH * vsDpr;
            vsCX = vsCW/2; vsCY = vsCH/2 + 8; vsNeed = true;
        }
        if (document.getElementById('vs-ed-wrap')) new ResizeObserver(vsFit).observe(document.getElementById('vs-ed-wrap'));

        function vsBuildLayers() {
            const {W,D,H,v}=VS, at=(x,y,z)=>(x<0||y<0||z<0||x>=W||y>=D||z>=H)?0:v[(z*D+y)*W+x];
            vsLayers=[];
            for(let z=0;z<H;z++){
                const cv=document.createElement('canvas'); cv.width=W; cv.height=D;
                const g=cv.getContext('2d'), im=g.createImageData(W,D);
                for(let y=0;y<D;y++)for(let x=0;x<W;x++){
                    const c=at(x,y,z); if(!c)continue;
                    let f=1; if(VS.shade){ if(!at(x,y,z+1))f*=1.18; if(!at(x-1,y,z))f*=0.85; if(!at(x,y-1,z))f*=0.9; }
                    const o=((D-1-y)*W+x)*4, rgb=vsPR[c];
                    im.data[o]=Math.min(255,rgb[0]*f); im.data[o+1]=Math.min(255,rgb[1]*f); im.data[o+2]=Math.min(255,rgb[2]*f); im.data[o+3]=255;
                }
                g.putImageData(im,0,0); vsLayers.push(cv);
            }
        }
        function vsRenderStack(ctx, layers, angle, scale, pitch, cx, cy) {
            ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
            const squash=Math.sin(pitch), step=scale*Math.cos(pitch);
            for(let i=0;i<layers.length;i++){
                const img=layers[i];
                ctx.save(); ctx.translate(cx, cy-i*step); ctx.scale(1,squash); ctx.rotate(angle);
                ctx.drawImage(img,-img.width*scale/2,-img.height*scale/2,img.width*scale,img.height*scale); ctx.restore();
            }
        }
        function vsStartLoop() {
            if(vsRaf) cancelAnimationFrame(vsRaf);
            const pv = document.getElementById('vs-pv'), pg = pv ? pv.getContext('2d') : null;
            if(pg) pg.imageSmoothingEnabled = false;
            const tick = now => {
                const panel = document.getElementById('stacker-tab');
                if(!panel || panel.classList.contains('hidden')){ vsRaf=null; return; }
                const dt = Math.min((now - vsLastT)/1000, 0.1); vsLastT = now;
                if(vsLDirty){ vsBuildLayers(); vsLDirty=false; }
                if(vsNeed){ vsDraw(); vsNeed=false; }
                if(pg){
                    if(document.getElementById('vs-spin')?.checked) vsAng += (+document.getElementById('vs-speed').value)*dt;
                    const sc = +document.getElementById('vs-pz').value, pitch = (+document.getElementById('vs-pp').value)*Math.PI/180;
                    vsRenderStack(pg, vsLayers, vsAng, sc, pitch, pv.width/2, pv.height/2 + vsLayers.length*sc*Math.cos(pitch)/2);
                }
                vsRaf = requestAnimationFrame(tick);
            };
            vsRaf = requestAnimationFrame(tick);
        }

        function vsUi() {
            const tEl = document.getElementById('vs-tools'), pEl = document.getElementById('vs-pal');
            if(tEl) tEl.innerHTML = VS_TOOLS.map(([k,l,h]) => `<button data-vst="${k}" class="py-1 px-1 rounded text-[10px] font-semibold ${VS.tool===k?'bg-indigo-600 text-white':'input-box'}">${l} <span class="opacity-60 font-mono">${h}</span></button>`).join('');
            if(pEl) pEl.innerHTML = vsPal.slice(1).map((c,i) => `<button data-vsi="${i+1}" class="w-5 h-5 rounded-sm ${VS.col===i+1?'ring-2 ring-white':''}" style="background:${c}"></button>`).join('');
            const cut = document.getElementById('vs-cut'), cutv = document.getElementById('vs-cutv');
            if(cut){ cut.max=VS.H; cut.value=VS.cut; } if(cutv) cutv.textContent=VS.cut;
        }
        function vsSyncGridSelects() {
            for(const [id,k] of [['vs-gW','W'],['vs-gD','D'],['vs-gH','H']]){
                const el = document.getElementById(id); if(!el) continue;
                el.innerHTML = VS_SIZES.map(n=>`<option value="${n}">${k==='H'?'H':k} ${n}</option>`).join('');
                el.value = VS[k];
            }
        }
        function vsResize(W,D,H) {
            const nv = new Uint8Array(W*D*H);
            for(let z=0;z<Math.min(H,VS.H);z++) for(let y=0;y<Math.min(D,VS.D);y++) for(let x=0;x<Math.min(W,VS.W);x++) nv[(z*D+y)*W+x] = VS.v[vsIdx(x,y,z)];
            VS.W=W; VS.D=D; VS.H=H; VS.v=nv; VS.cut=H; vsBoxA=null; vsUi(); vsChanged();
        }
        function vsClearAll() { vsSnapped=false; vsSnapOnce(); VS.v.fill(0); vsChanged(); }
        function vsLoadDemo(kind) {
            VS.v = new Uint8Array(VS.W*VS.D*VS.H);
            const hw = VS.W/2, hd = VS.D/2;
            if(kind==='mushroom'){
                for(let z=0;z<VS.H;z++)for(let y=0;y<VS.D;y++)for(let x=0;x<VS.W;x++){
                    const dx=x+0.5-hw, dy=y+0.5-hd, r=Math.hypot(dx,dy);
                    if(z<6 && r<2.2) VS.v[vsIdx(x,y,z)] = 16;
                    if(z>=6 && Math.hypot(dx,dy,(z+0.5-6)*1.3)<7) VS.v[vsIdx(x,y,z)] = ((x*7+y*13+z*5)%11===0)?1:5;
                }
            } else if(kind==='car'){
                for(let z=0;z<10;z++)for(let y=3;y<13;y++)for(let x=2;x<14;x++){
                    if(z<2 && ((x>=3&&x<=5)||(x>=10&&x<=12)) && (y<=4||y>=11)) VS.v[vsIdx(x,y,z)] = 4;
                    else if(z>=1 && z<=4 && y>=4 && y<=11) VS.v[vsIdx(x,y,z)] = (x===13&&(y===5||y===10))?7:5;
                    else if(z>=5 && z<=7 && x>=5 && x<=10 && y>=5 && y<=10) VS.v[vsIdx(x,y,z)] = 11;
                    else if(z===8 && x>=6 && x<=9 && y>=5 && y<=10) VS.v[vsIdx(x,y,z)] = 5;
                }
            } else {
                for(let z=0;z<10;z++)for(let y=4;y<12;y++)for(let x=3;x<13;x++){
                    if(z<=5) VS.v[vsIdx(x,y,z)] = (x===3||x===12||y===4||y===11)&&(z===0||z===5)?7:15;
                    else if(z<=8 && x>=4&&x<=11 && y>=5&&y<=10) VS.v[vsIdx(x,y,z)] = 15;
                }
            }
            vsChanged();
        }
        function vsExportLayersPng() {
            if(vsLDirty){ vsBuildLayers(); vsLDirty=false; }
            const c = document.createElement('canvas'); c.width = VS.W*VS.H; c.height = VS.D;
            const g = c.getContext('2d'); vsLayers.forEach((l,i) => g.drawImage(l, i*VS.W, 0));
            const url = c.toDataURL('image/png');
            if(!saveFileCrossPlatform(`stack_${VS.W}x${VS.D}x${VS.H}.png`, url, 'image/png')){ const a=document.createElement('a'); a.href=url; a.download=`stack_${VS.W}x${VS.D}x${VS.H}.png`; a.click(); }
        }
        function vsExportTurntable() {
            if(vsLDirty){ vsBuildLayers(); vsLDirty=false; }
            const angles=16, sz=160, sheet=document.createElement('canvas'); sheet.width=sz*angles; sheet.height=sz;
            const sg=sheet.getContext('2d'); sg.imageSmoothingEnabled=false;
            const tmp=document.createElement('canvas'); tmp.width=sz; tmp.height=sz;
            const tg=tmp.getContext('2d'); tg.imageSmoothingEnabled=false;
            const sc=+document.getElementById('vs-pz').value, pitch=(+document.getElementById('vs-pp').value)*Math.PI/180;
            for(let i=0;i<angles;i++){
                vsRenderStack(tg, vsLayers, (i*Math.PI*2)/angles, sc, pitch, sz/2, sz/2+vsLayers.length*sc*Math.cos(pitch)/2);
                sg.drawImage(tmp, i*sz, 0);
            }
            const url = sheet.toDataURL('image/png');
            if(!saveFileCrossPlatform('stack_turntable_16.png', url, 'image/png')){ const a=document.createElement('a'); a.href=url; a.download='stack_turntable_16.png'; a.click(); }
        }
        function vsSendTo2DStudio() {
            if(vsLDirty){ vsBuildLayers(); vsLDirty=false; }
            studio.width = VS.W; studio.height = VS.D;
            const fId = uid(); studio.frames = [{ id: fId, duration: 120 }]; studio.layers = []; studio.cels = {};
            vsLayers.forEach((cv, zi) => {
                const l = { id: uid(), name: `Slice ${zi+1}`, visible: true, locked: false, opacity: 100, blendMode: 'source-over' };
                studio.layers.unshift(l);
                studio.cels[celKey(l.id, fId)] = new Uint8ClampedArray(cv.getContext('2d').getImageData(0,0,VS.W,VS.D).data);
            });
            studio.activeLayerIdx=0; studio.activeFrameIdx=0; pushHistory(); switchTab('maker-tab'); fitCanvasToView(); renderAllStudio();
            showToast('Sent 3D layers to 2D Studio!', 'success');
        }

        document.getElementById('vs-tools')?.addEventListener('click', e => { const b=e.target.closest('[data-vst]'); if(b){ VS.tool=b.dataset.vst; vsBoxA=null; vsUi(); vsNeed=true; } });
        document.getElementById('vs-pal')?.addEventListener('click', e => { const b=e.target.closest('[data-vsi]'); if(b){ VS.col=+b.dataset.vsi; vsUi(); } });
        document.getElementById('vs-newc')?.addEventListener('change', e => { vsPal.push(e.target.value); VS.col=vsPal.length-1; vsRebuildPal(); vsUi(); });
        document.getElementById('vs-mir')?.addEventListener('change', e => VS.mirror = e.target.checked);
        document.getElementById('vs-shd')?.addEventListener('change', e => { VS.shade = e.target.checked; vsChanged(); });
        document.getElementById('vs-cut')?.addEventListener('input', e => { VS.cut = +e.target.value; document.getElementById('vs-cutv').textContent = VS.cut; vsHov=null; vsChanged(); });
        ['vs-gW','vs-gD','vs-gH'].forEach(id => document.getElementById(id)?.addEventListener('change', () => { vsSnapped=false; vsSnapOnce(); vsResize(+document.getElementById('vs-gW').value, +document.getElementById('vs-gD').value, +document.getElementById('vs-gH').value); }));

        vsRebuildPal(); vsSyncGridSelects(); vsLoadDemo('mushroom');  vsUi();

        /* =========================================================
           BOOT
        ========================================================= */
        window.addEventListener('load', () => {
            renderSVBox();
            renderPaletteGrid();
            if (!loadFromLocalStorageOnBoot()) {
                loadTemplateSprite('slime');
            }
            
            
            applyUiLayout();
            fitCanvasToView(); const tpl=localStorage.getItem('spriteforge_load_template'); if(tpl){localStorage.removeItem('spriteforge_load_template');loadTemplateSprite(tpl);} if(localStorage.getItem('spriteforge_start_tut')==='1'){localStorage.removeItem('spriteforge_start_tut');startTutorial();} if(new URLSearchParams(window.location.search).get('export')==='1'){openExportModal();}
        });
        window.addEventListener('resize', () => {
            if (!document.getElementById('maker-tab').classList.contains('hidden')) fitCanvasToView();
        });
async function exportAndroidCapacitorBundle() {
    const z = new JSZip();
    z.file('www/manifest.json', JSON.stringify({ name: 'SpriteForge Studio', short_name: 'SpriteForge', start_url: './index.html', display: 'standalone', background_color: '#0f1117', theme_color: '#6366f1', orientation: 'any' }, null, 2));
    z.file('capacitor.config.json', JSON.stringify({ appId: 'com.spriteforge.studio', appName: 'SpriteForge Studio', webDir: 'www' }, null, 2));
    const a = document.createElement('a'); a.href = URL.createObjectURL(await z.generateAsync({ type: 'blob' })); a.download = 'spriteforge_capacitor_config.zip'; a.click();
    closeModal('modal-export'); showToast('Downloaded Capacitor Config!', 'success');
}



        function exportSfProjectFile() {
            const jsonStr = JSON.stringify(serializeStudioProject());
            const name = `${studio.projectName.replace(/\s+/g, '_')}.sprf`;
            const url = 'data:application/json;charset=utf-8,' + encodeURIComponent(jsonStr);
            if (!saveFileCrossPlatform(name, url, 'application/json')) {
                const blob = new Blob([jsonStr], { type: 'application/json' });
                const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
            }
            closeModal('modal-export'); showToast('Exported ' + name, 'success');
        }

        function exportAsepriteBinary() {
            const w = studio.width, h = studio.height, nFrames = studio.frames.length;
            const frameChunks = [];
            const enc = new TextEncoder();
            for (let fi = 0; fi < nFrames; fi++) {
                const f = studio.frames[fi];
                const chunks = [];
                if (fi === 0) {
                    [...studio.layers].reverse().forEach(l => {
                        const nameBytes = enc.encode(l.name || 'Layer');
                        const cLen = 6 + 18 + 2 + nameBytes.length;
                        const buf = new ArrayBuffer(cLen), dv = new DataView(buf), u8 = new Uint8Array(buf);
                        dv.setUint32(0, cLen, true); dv.setUint16(4, 0x2004, true);
                        dv.setUint16(6, (l.visible ? 1 : 0) | 2, true);
                        dv.setUint16(8, 0, true); dv.setUint16(10, 0, true);
                        dv.setUint16(12, 0, true); dv.setUint16(14, 0, true);
                        dv.setUint16(16, 0, true);
                        u8[18] = Math.round((l.opacity / 100) * 255);
                        dv.setUint16(24, nameBytes.length, true);
                        u8.set(nameBytes, 26);
                        chunks.push(u8);
                    });
                }
                [...studio.layers].reverse().forEach((l, li) => {
                    const cBuf = studio.cels[celKey(l.id, f.id)];
                    if (!cBuf) return;
                    const cLen = 6 + 16 + 4 + cBuf.length;
                    const buf = new ArrayBuffer(cLen), dv = new DataView(buf), u8 = new Uint8Array(buf);
                    dv.setUint32(0, cLen, true); dv.setUint16(4, 0x2005, true);
                    dv.setUint16(6, li, true);
                    dv.setInt16(8, 0, true); dv.setInt16(10, 0, true);
                    u8[12] = 255;
                    dv.setUint16(13, 0, true);
                    dv.setUint16(22, w, true); dv.setUint16(24, h, true);
                    u8.set(cBuf, 26);
                    chunks.push(u8);
                });
                const frameBodyLen = chunks.reduce((a, c) => a + c.length, 0);
                const fBuf = new ArrayBuffer(16 + frameBodyLen), fdv = new DataView(fBuf), fu8 = new Uint8Array(fBuf);
                fdv.setUint32(0, 16 + frameBodyLen, true);
                fdv.setUint16(4, 0xF1FA, true);
                fdv.setUint16(6, chunks.length, true);
                fdv.setUint16(8, f.duration || 120, true);
                fdv.setUint32(12, chunks.length, true);
                let off = 16;
                chunks.forEach(c => { fu8.set(c, off); off += c.length; });
                frameChunks.push(fu8);
            }
            const totalSize = 128 + frameChunks.reduce((a, f) => a + f.length, 0);
            const out = new ArrayBuffer(totalSize), dv = new DataView(out), u8 = new Uint8Array(out);
            dv.setUint32(0, totalSize, true); dv.setUint16(4, 0xA5E0, true);
            dv.setUint16(6, nFrames, true); dv.setUint16(8, w, true); dv.setUint16(10, h, true);
            dv.setUint16(12, 32, true);
            dv.setUint32(14, 1, true);
            dv.setUint16(18, 100, true);
            u8[34] = 1; u8[35] = 1;
            let off = 128;
            frameChunks.forEach(fc => { u8.set(fc, off); off += fc.length; });
            const fname = `${studio.projectName.replace(/\s+/g, '_')}.aseprite`;
            const blob = new Blob([u8], { type: 'application/octet-stream' });
            if (window.AndroidBridge && window.AndroidBridge.saveBase64File) {
                const fr = new FileReader();
                fr.onload = () => window.AndroidBridge.saveBase64File(fname, fr.result, 'application/octet-stream');
                fr.readAsDataURL(blob);
            } else {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = fname;
                a.click();
            }
            closeModal('modal-export');
            showToast('Exported native .aseprite binary!', 'success');
        }

        async function importAsepriteBinary(arrayBuf, fileName) {
            const dv = new DataView(arrayBuf), u8 = new Uint8Array(arrayBuf);
            if (dv.getUint16(4, true) !== 0xA5E0) { showToast('Not a valid .aseprite file', 'error'); return; }
            const nFrames = dv.getUint16(6, true), w = dv.getUint16(8, true), h = dv.getUint16(10, true), bpp = dv.getUint16(12, true);
            studio.projectId = uid(); studio.projectName = fileName.replace(/\.(aseprite|ase)$/i, '');
            document.getElementById('lbl-project-name').textContent = studio.projectName;
            studio.width = Math.min(256, w); studio.height = Math.min(256, h);
            studio.layers = []; studio.frames = []; studio.cels = {}; studio.tags = [];
            const dec = new TextDecoder();
            let off = 128;
            for (let fi = 0; fi < nFrames && off + 16 <= u8.length; fi++) {
                const fBytes = dv.getUint32(off, true);
                const dur = dv.getUint16(off + 8, true) || 120;
                const nChunks = dv.getUint32(off + 12, true) || dv.getUint16(off + 6, true);
                const fObj = { id: uid(), duration: dur };
                studio.frames.push(fObj);
                let cOff = off + 16;
                for (let ci = 0; ci < nChunks && cOff + 6 <= off + fBytes; ci++) {
                    const cSize = dv.getUint32(cOff, true), cType = dv.getUint16(cOff + 4, true);
                    if (cType === 0x2004) {
                        const flags = dv.getUint16(cOff + 6, true), op = u8[cOff + 18];
                        const nameLen = dv.getUint16(cOff + 24, true);
                        const name = dec.decode(u8.subarray(cOff + 26, cOff + 26 + nameLen)) || `Layer ${studio.layers.length+1}`;
                        studio.layers.unshift({ id: uid(), name, visible: !!(flags & 1), locked: false, opacity: Math.round((op / 255) * 100), blendMode: 'source-over' });
                    } else if (cType === 0x2005 && bpp === 32) {
                        const lIdx = dv.getUint16(cOff + 6, true), cx = dv.getInt16(cOff + 8, true), cy = dv.getInt16(cOff + 10, true);
                        const celType = dv.getUint16(cOff + 13, true);
                        const cw = dv.getUint16(cOff + 22, true), ch = dv.getUint16(cOff + 24, true);
                        let rawPix = null;
                        if (celType === 0) rawPix = u8.subarray(cOff + 26, cOff + cSize);
                        else if (celType === 2 && typeof DecompressionStream !== 'undefined') {
                            try {
                                const ds = new DecompressionStream('deflate');
                                const writer = ds.writable.getWriter();
                                writer.write(u8.subarray(cOff + 26, cOff + cSize)); writer.close();
                                rawPix = new Uint8Array(await new Response(ds.readable).arrayBuffer());
                            } catch {}
                        }
                        const targetLayer = studio.layers[studio.layers.length - 1 - lIdx];
                        if (rawPix && targetLayer) {
                            const buf = new Uint8ClampedArray(studio.width * studio.height * 4);
                            for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
                                const tx = cx + x, ty = cy + y;
                                if (tx>=0 && tx<studio.width && ty>=0 && ty<studio.height) {
                                    const si = (y*cw+x)*4, di = (ty*studio.width+tx)*4;
                                    buf[di]=rawPix[si]; buf[di+1]=rawPix[si+1]; buf[di+2]=rawPix[si+2]; buf[di+3]=rawPix[si+3];
                                }
                            }
                            studio.cels[celKey(targetLayer.id, fObj.id)] = buf;
                        }
                    }
                    cOff += cSize;
                }
                off += fBytes;
            }
            if (!studio.layers.length) studio.layers.push({ id: uid(), name: 'Layer 1', visible: true, locked: false, opacity: 100, blendMode: 'source-over' });
            studio.activeLayerIdx = 0; studio.activeFrameIdx = 0;
            pushHistory(); fitCanvasToView(); renderAllStudio();
            showToast(`Imported ${fileName} (${w}×${h}, ${nFrames} frames)!`, 'success');
        }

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
