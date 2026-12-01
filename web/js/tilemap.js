
function saveFileCrossPlatform(filename, dataUrl, mime) {
    if (window.AndroidBridge && typeof window.AndroidBridge.saveBase64File === 'function') {
        window.AndroidBridge.saveBase64File(filename, dataUrl.split(',')[1], mime); return true;
    }
    return false;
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

        

        function tmExportTmx() {
            const dataCsv = tmGrid.map(v => v ? (v.type === 'auto' ? 1 : 2) : 0).join(',');
            const tmx = `<?xml version="1.0" encoding="UTF-8"?>\n<map version="1.10" orientation="orthogonal" renderorder="right-down" width="${tmSize}" height="${tmSize}" tilewidth="32" tileheight="32">\n <layer id="1" name="Tile Layer 1" width="${tmSize}" height="${tmSize}">\n  <data encoding="csv">\n${dataCsv}\n  </data>\n </layer>\n</map>`;
            const url = 'data:text/xml;charset=utf-8,' + encodeURIComponent(tmx);
            if (!saveFileCrossPlatform('tilemap.tmx', url, 'text/xml')) { const a = document.createElement('a'); a.href = url; a.download = 'tilemap.tmx'; a.click(); }
            showToast('Exported Tiled .TMX!', 'success');
        }
        function tmExportJson() {
            const dataArr = tmGrid.map(v => v ? (v.type === 'auto' ? 1 : 2) : 0);
            const json = JSON.stringify({ width: tmSize, height: tmSize, tilewidth: 32, tileheight: 32, layers: [{ name: 'Tile Layer 1', width: tmSize, height: tmSize, data: dataArr }] }, null, 2);
            const url = 'data:application/json;charset=utf-8,' + encodeURIComponent(json);
            if (!saveFileCrossPlatform('tilemap.json', url, 'application/json')) { const a = document.createElement('a'); a.href = url; a.download = 'tilemap.json'; a.click(); }
            showToast('Exported Tilemap .JSON!', 'success');
        }

window.addEventListener("load", () => { tmLoadStorage(); tmSyncVault(); tmRender(); });
