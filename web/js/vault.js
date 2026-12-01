let vaultFolders = ['All', 'Sprites', '3D Stacks', 'Sliced'], activeVaultFolder = 'All', vaultViewMode = 'grid';
        function setVaultFolder(f) { activeVaultFolder = f; refreshLibraryDisplayDeck(); }
        function toggleVaultViewMode() {
            vaultViewMode = vaultViewMode === 'grid' ? 'list' : 'grid';
            const btn = document.getElementById('btn-vault-view');
            if (btn) btn.innerHTML = vaultViewMode === 'grid' ? '<i data-lucide="list" class="w-3.5 h-3.5"></i> List' : '<i data-lucide="layout-grid" class="w-3.5 h-3.5"></i> Grid';
            refreshLibraryDisplayDeck();
        }
        
        function renameVaultFolder(oldName) {
            const idx = vaultFolders.indexOf(oldName);
            if (idx < 0) return;
            const bc = document.getElementById('vault-breadcrumbs');
            if (!bc) return;
            bc.innerHTML = `<span class="text-muted">Rename:</span> <input id="inp-ren-folder" value="${oldName}" class="input-box rounded px-2 py-0.5 text-xs w-28"> <button onclick="confirmRenameFolder('${oldName}')" class="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px]">Save</button>`;
            document.getElementById('inp-ren-folder')?.focus();
        }
        function confirmRenameFolder(oldName) {
            const val = (document.getElementById('inp-ren-folder')?.value || '').trim();
            if (!val || vaultFolders.includes(val)) { refreshLibraryDisplayDeck(); return; }
            const idx = vaultFolders.indexOf(oldName);
            if (idx >= 0) vaultFolders[idx] = val;
            masterLibraryMemory.forEach(m => { if (m.folder === oldName) m.folder = val; });
            if (activeVaultFolder === oldName) activeVaultFolder = val;
            scheduleAutoSave(); refreshLibraryDisplayDeck();
        }
        function deleteVaultFolder(name) {
            vaultFolders = vaultFolders.filter(f => f !== name);
            masterLibraryMemory.forEach(m => { if (m.folder === name) m.folder = 'Sprites'; });
            if (activeVaultFolder === name) activeVaultFolder = 'All';
            scheduleAutoSave(); refreshLibraryDisplayDeck();
            showToast(`Deleted "${name}" (files moved to Sprites)`, 'info');
        }

        function createVaultFolder() {
            const name = 'Folder ' + (vaultFolders.length);
            vaultFolders.push(name);
            activeVaultFolder = name;
            refreshLibraryDisplayDeck();
            showToast('Created ' + name, 'success');
        }
        function renameVaultItem(id, newName) {
            const it = masterLibraryMemory.find(x => x.id === id);
            if (it && newName.trim()) { it.name = newName.trim(); scheduleAutoSave(); }
        }
        
function refreshLibraryDisplayDeck() {
            const defaultFolders = ['All', 'Sprites', '3D Stacks', 'Sliced'];
            const tree = document.getElementById('vault-folder-tree');
            if (tree) {
                tree.innerHTML = vaultFolders.map(f => {
                    const isDef = defaultFolders.includes(f);
                    const btns = isDef ? '' : `<span class="flex items-center gap-1 ml-auto"><button onclick="event.stopPropagation(); renameVaultFolder('${f}')" class="hover:text-amber-300 text-[10px]" title="Rename Folder">✎</button><button onclick="event.stopPropagation(); deleteVaultFolder('${f}')" class="hover:text-red-400 text-[11px]" title="Delete Folder">×</button></span>`;
                    return `<div onclick="setVaultFolder('${f}')" class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2 cursor-pointer ${activeVaultFolder===f?'bg-indigo-600 text-white font-semibold':'hover:bg-white/5 text-muted'}"><i data-lucide="folder" class="w-3.5 h-3.5 flex-shrink-0"></i><span class="truncate">${f}</span>${btns}</div>`;
                }).join('');
            }
            const mTree = document.getElementById('vault-mobile-folders');
            if (mTree) {
                mTree.innerHTML = vaultFolders.map(f => {
                    const isDef = defaultFolders.includes(f);
                    const delBtn = isDef ? '' : `<button onclick="event.stopPropagation(); deleteVaultFolder('${f}')" class="ml-1 opacity-75 hover:text-red-300">×</button>`;
                    return `<div onclick="setVaultFolder('${f}')" class="px-2.5 py-1 rounded-full text-[11px] flex items-center gap-1 flex-shrink-0 cursor-pointer ${activeVaultFolder===f?'bg-indigo-600 text-white font-semibold':'surface text-muted'}"><span>${f}</span>${delBtn}</div>`;
                }).join('');
            }
            const bc = document.getElementById('vault-breadcrumbs');
            if (bc) bc.innerHTML = `<button onclick="setVaultFolder('All')" class="hover:text-indigo-400">Vault</button> <span class="text-muted">/</span> <span class="text-indigo-300">${activeVaultFolder}</span>`;

            const q = (document.getElementById('vault-search')?.value || '').toLowerCase();
            const items = masterLibraryMemory.filter(it => {
                const matchFolder = activeVaultFolder === 'All' || (it.folder || 'Sprites') === activeVaultFolder;
                const matchSearch = !q || (it.name || 'sprite').toLowerCase().includes(q);
                return matchFolder && matchSearch;
            });

            const le = document.getElementById('library-empty-notice'), lg = document.getElementById('library-grid'), lt = document.getElementById('library-table'), ltb = document.getElementById('library-table-body'), bz = document.getElementById('btn-export-zip');
            bz.disabled = !masterLibraryMemory.length;
            bz.className = masterLibraryMemory.length ? 'px-3 py-1 bg-emerald-600 text-white font-semibold text-xs rounded-lg cursor-pointer' : 'px-3 py-1 surface text-muted font-semibold text-xs rounded-lg cursor-not-allowed';

            if (!items.length) {
                le.classList.remove('hidden'); lg.classList.add('hidden'); if(lt) lt.classList.add('hidden'); return;
            }
            le.classList.add('hidden');
            if (vaultViewMode === 'list' && lt && ltb) {
                lg.classList.add('hidden'); lt.classList.remove('hidden'); ltb.innerHTML = '';
                items.forEach((it, idx) => {
                    const nm = it.name || `sprite_${idx+1}.png`;
                    const tr = document.createElement('tr'); tr.className = 'border-b border-theme hover:bg-white/5';
                    tr.innerHTML = `<td class="py-1.5 px-2"><img src="${it.data}" class="w-8 h-8 pixelated checkerboard rounded"></td><td class="py-1.5 px-2"><input value="${nm}" onchange="renameVaultItem('${it.id}', this.value)" class="bg-transparent border-b border-transparent focus:border-indigo-500 outline-none text-xs w-32"></td><td class="py-1.5 px-2 text-muted">${it.folder||'Sprites'}</td><td class="py-1.5 px-2 font-mono text-muted">${it.width}×${it.height}</td><td class="py-1.5 px-2 text-right"><button onclick="editLibraryItemInStudio('${it.id}')" class="px-2 py-0.5 rounded surface text-[10px] mr-1">Edit</button><button onclick="deleteAssetRecord('${it.id}')" class="px-2 py-0.5 rounded surface text-red-400 text-[10px]">Del</button></td>`;
                    ltb.appendChild(tr);
                });
            } else {
                if(lt) lt.classList.add('hidden'); lg.classList.remove('hidden'); lg.innerHTML = '';
                items.forEach((it, idx) => {
                    const nm = it.name || `sprite_${idx+1}`;
                    const c = document.createElement('div'); c.className = 'surface rounded-xl p-2 flex flex-col justify-between relative group';
                    c.ondblclick = () => editLibraryItemInStudio(it.id);
                    c.innerHTML = `<div class="w-full aspect-square rounded-lg flex items-center justify-center checkerboard border border-theme p-2"><img src="${it.data}" class="max-w-full max-h-full pixelated"></div><input value="${nm}" onchange="renameVaultItem('${it.id}', this.value)" class="mt-1.5 bg-transparent text-[11px] font-semibold truncate outline-none border-b border-transparent focus:border-indigo-500"><div class="flex items-center justify-between mt-1 text-[9px] text-muted font-mono"><span>${it.width}×${it.height}</span><div class="flex gap-1"><button onclick="editLibraryItemInStudio('${it.id}')" class="hover:text-indigo-400" title="Open in Studio"><i data-lucide="pencil" class="w-3 h-3"></i></button><button onclick="deleteAssetRecord('${it.id}')" class="hover:text-red-400" title="Delete"><i data-lucide="trash" class="w-3 h-3"></i></button></div></div>`;
                    lg.appendChild(c);
                });
            }
            if (window.lucide) lucide.createIcons();
        }
        
function editLibraryItemInStudio(id){const it=masterLibraryMemory.find(x=>x.id===id);if(!it)return;const img=new Image();img.onload=()=>{const w=Math.min(256,it.width),h=Math.min(256,it.height),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);const b64=uint8ToBase64(new Uint8ClampedArray(c.getContext('2d').getImageData(0,0,w,h).data));const pid=uid(),lid=uid(),fid=uid();localStorage.setItem(LS_KEYS.PROJECT_PREFIX+pid,JSON.stringify({id:pid,name:it.name||'Vault Edit',width:w,height:h,layers:[{id:lid,name:'Asset',visible:true,locked:false,opacity:100,blendMode:'source-over'}],frames:[{id:fid,duration:120}],tags:[],cels:{[`${lid}_${fid}`]:b64},activeLayerIdx:0,activeFrameIdx:0}));localStorage.setItem(LS_KEYS.ACTIVE_PROJ_ID,pid);window.location.href='studio.html';};img.src=it.data;}
function deleteAssetRecord(id){masterLibraryMemory=masterLibraryMemory.filter(i=>i.id!==id);animationSequenceFrameIndexList=animationSequenceFrameIndexList.filter(f=>f!==id);localStorage.setItem(LS_KEYS.LIBRARY,JSON.stringify({library:masterLibraryMemory,sequence:animationSequenceFrameIndexList}));loadSharedStorage();refreshLibraryDisplayDeck();}
function requestClearLibrary(){if(masterLibraryMemory.length)document.getElementById('modal-confirm-clear').classList.remove('hidden');}
function confirmClearLibrary(){masterLibraryMemory=[];animationSequenceFrameIndexList=[];localStorage.setItem(LS_KEYS.LIBRARY,JSON.stringify({library:[],sequence:[]}));loadSharedStorage();refreshLibraryDisplayDeck();closeModal('modal-confirm-clear');}
async function exportLibraryAsZip(){if(!masterLibraryMemory.length)return;const z=new JSZip();masterLibraryMemory.forEach((it,i)=>z.file(`${(it.name||'asset_'+i).replace(/\s+/g,'_')}.png`,it.data.split(',')[1],{base64:true}));const a=document.createElement('a');a.href=URL.createObjectURL(await z.generateAsync({type:'blob'}));a.download='spriteforge_vault.zip';a.click();}
function scheduleAutoSave(){ localStorage.setItem(LS_KEYS.LIBRARY,JSON.stringify({library:masterLibraryMemory,sequence:animationSequenceFrameIndexList})); }
window.addEventListener('load', refreshLibraryDisplayDeck);
