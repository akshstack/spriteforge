
let studio = { width: 16, height: 16, layers: [], frames: [{ id: 'f0', duration: 120 }], cels: {}, activeLayerIdx: 0, activeFrameIdx: 0 };
function celKey(lId, fId) { return `${lId}_${fId}`; }
function pushHistory() {}
function fitCanvasToView() {}
function renderAllStudio() {}
function switchTab(id) { window.location.href = id === 'maker-tab' ? 'studio.html' : 'index.html'; }
function saveFileCrossPlatform(filename, dataUrl, mime) {
    if (window.AndroidBridge && typeof window.AndroidBridge.saveBase64File === 'function') {
        window.AndroidBridge.saveBase64File(filename, dataUrl.split(',')[1], mime);
        return true;
    }
    return false;
}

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
                if(!panel){ vsRaf=null; return; }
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
            studio.activeLayerIdx=0; studio.activeFrameIdx=0; const pid = uid(); const celsB64 = {}; for (const k in studio.cels) celsB64[k] = uint8ToBase64(studio.cels[k]); localStorage.setItem(LS_KEYS.PROJECT_PREFIX+pid, JSON.stringify({id:pid,name:'3D Voxel Stack',width:studio.width,height:studio.height,layers:studio.layers,frames:studio.frames,tags:[],cels:celsB64,activeLayerIdx:0,activeFrameIdx:0})); localStorage.setItem(LS_KEYS.ACTIVE_PROJ_ID,pid); window.location.href='studio.html';
            showToast('Sent 3D layers to 2D Studio!', 'success');
        }

        document.getElementById('vs-tools')?.addEventListener('click', e => { const b=e.target.closest('[data-vst]'); if(b){ VS.tool=b.dataset.vst; vsBoxA=null; vsUi(); vsNeed=true; } });
        document.getElementById('vs-pal')?.addEventListener('click', e => { const b=e.target.closest('[data-vsi]'); if(b){ VS.col=+b.dataset.vsi; vsUi(); } });
        document.getElementById('vs-newc')?.addEventListener('change', e => { vsPal.push(e.target.value); VS.col=vsPal.length-1; vsRebuildPal(); vsUi(); });
        document.getElementById('vs-mir')?.addEventListener('change', e => VS.mirror = e.target.checked);
        document.getElementById('vs-shd')?.addEventListener('change', e => { VS.shade = e.target.checked; vsChanged(); });
        document.getElementById('vs-cut')?.addEventListener('input', e => { VS.cut = +e.target.value; document.getElementById('vs-cutv').textContent = VS.cut; vsHov=null; vsChanged(); });
        ['vs-gW','vs-gD','vs-gH'].forEach(id => document.getElementById(id)?.addEventListener('change', () => { vsSnapped=false; vsSnapOnce(); vsResize(+document.getElementById('vs-gW').value, +document.getElementById('vs-gD').value, +document.getElementById('vs-gH').value); }));

        vsRebuildPal(); vsSyncGridSelects(); vsLoadDemo('mushroom'); vsUi();

        
window.addEventListener('keydown', e => {
    if (/INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? vsRedo() : vsUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); vsRedo(); return; }
    if (k === 'escape') { vsBoxA = null; vsNeed = true; return; }
    const t = VS_TOOLS.find(t => t[2].toLowerCase() === k);
    if (t && !e.ctrlKey && !e.metaKey) { VS.tool = t[0]; vsBoxA = null; vsUi(); vsNeed = true; }
});
window.addEventListener('load', () => { vsFit(); vsStartLoop(); });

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

function save3DStackerToLocal() {
    try { let b=''; for(const q of VS.v) b+=String.fromCharCode(q); localStorage.setItem('spriteforge_3d_v2', JSON.stringify({W:VS.W,D:VS.D,H:VS.H,pal:vsPal,data:btoa(b)})); } catch {}
}
function load3DStackerFromLocal() {
    try { const raw=JSON.parse(localStorage.getItem('spriteforge_3d_v2')||'null'); if(raw&&raw.data){ VS.W=raw.W;VS.D=raw.D;VS.H=raw.H;VS.cut=raw.H;vsPal=raw.pal||vsPal; VS.v=Uint8Array.from(atob(raw.data),c=>c.charCodeAt(0)); vsRebuildPal();vsSyncGridSelects();vsUi();vsChanged(); } } catch {}
}
window.addEventListener('load', load3DStackerFromLocal);
setInterval(save3DStackerToLocal, 4000);
window.addEventListener('beforeunload', save3DStackerToLocal);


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
