function renderTemplateThumbnails() {
    const drawPixels = (ctx, rectList) => rectList.forEach(([x,y,w,h,col]) => { ctx.fillStyle = col; ctx.fillRect(x,y,w,h); });
    const cSlime = document.getElementById('tpl-cnv-slime');
    if (cSlime) { const ctx = cSlime.getContext('2d'); drawPixels(ctx, [[9,26,14,2,'rgba(0,0,0,0.45)'],[8,12,16,14,'#10b981'],[10,10,12,3,'#34d399'],[11,16,2,3,'#0f172a'],[19,16,2,3,'#0f172a'],[11,13,3,2,'#a7f3d0']]); }
    const cSword = document.getElementById('tpl-cnv-sword');
    if (cSword) { const ctx = cSword.getContext('2d'); drawPixels(ctx, [[15,5,2,16,'#cbd5e1'],[14,7,1,13,'#f8fafc'],[11,20,10,2,'#f59e0b'],[15,22,2,5,'#78350f']]); }
    const cCoin = document.getElementById('tpl-cnv-coin');
    if (cCoin) { const ctx = cCoin.getContext('2d'); drawPixels(ctx, [[11,9,10,14,'#f59e0b'],[12,11,8,10,'#fde047'],[15,13,2,6,'#f59e0b']]); }
    const cSheet = document.getElementById('tpl-cnv-sheet');
    if (cSheet) {
        const ctx = cSheet.getContext('2d');
        drawPixels(ctx, [[4,8,10,12,'#10b981'],[6,11,2,2,'#0f172a'],[10,11,2,2,'#0f172a'],[20,10,10,10,'#34d399'],[22,12,2,2,'#0f172a'],[26,12,2,2,'#0f172a'],[36,6,8,14,'#f59e0b']]);
        ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 1;
        ctx.strokeRect(3.5,7.5,11,13); ctx.strokeRect(19.5,9.5,11,11); ctx.strokeRect(35.5,5.5,9,15);
    }
}
function loadTemplateSprite(kind) { localStorage.setItem('spriteforge_load_template', kind); window.location.href = 'studio.html'; }
function renderHomeRecentProjects() {
    const box = document.getElementById('home-recent-projects'); if (!box) return;
    let idx = []; try { idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]'); } catch {}
    if (!idx.length) { box.innerHTML = `<div class="col-span-full panel rounded-xl p-4 text-xs text-muted">No saved projects yet — create one above!</div>`; return; }
    box.innerHTML = '';
    idx.slice(0, 8).forEach(p => {
        const card = document.createElement('div');
        card.className = 'panel rounded-xl p-3 text-left hover:border-indigo-500 transition group relative cursor-pointer';
        card.onclick = () => { localStorage.setItem(LS_KEYS.ACTIVE_PROJ_ID, p.id); window.location.href = 'studio.html'; };
        const th = p.thumbnail ? `<img src="${p.thumbnail}" class="w-16 h-16 pixelated group-hover:scale-110 transition">` : `<i data-lucide="image" class="w-6 h-6 text-muted"></i>`;
        card.innerHTML = `<button onclick="event.stopPropagation(); deleteSavedProject('${p.id}'); renderHomeRecentProjects();" class="absolute top-2 right-2 w-5 h-5 rounded-full panel text-muted hover:text-red-400 flex items-center justify-center text-xs z-10" title="Delete from Local Storage">×</button><div class="w-full h-20 checkerboard rounded-lg mb-2.5 flex items-center justify-center overflow-hidden border border-theme">${th}</div><div class="font-bold text-xs truncate">${p.name}</div><div class="text-[10px] text-muted mt-0.5">${p.width}×${p.height} • ${new Date(p.updatedAt).toLocaleDateString()}</div>`;
        box.appendChild(card);
    });
    if (window.lucide) lucide.createIcons();
}
window.addEventListener('load', () => { renderTemplateThumbnails(); renderHomeRecentProjects(); });
