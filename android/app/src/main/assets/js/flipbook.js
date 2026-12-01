
let currentPlaybackActiveState=false, animationTimerIntervalId=null, activePlaybackCycleCounter=0;
const animSelEmpty=document.getElementById('anim-selector-empty'),animSelGrid=document.getElementById('anim-selector-grid'),animTimelineTrack=document.getElementById('anim-timeline-track'),cnvAnimRender=document.getElementById('cnv-anim-render'),inputFps=document.getElementById('input-fps'),txtFpsVal=document.getElementById('fps-val'),lblTrackFrames=document.getElementById('lbl-track-frames'),btnPlayToggle=document.getElementById('btn-play-toggle');
inputFps.addEventListener('input',e=>{txtFpsVal.textContent=e.target.value+' FPS';if(currentPlaybackActiveState)restartAnimationLoopEngine();});
function synchronizationAnimationBuilderDeck(){if(!masterLibraryMemory.length){animSelEmpty.classList.remove('hidden');animSelGrid.classList.add('hidden');return;}animSelEmpty.classList.add('hidden');animSelGrid.classList.remove('hidden');animSelGrid.innerHTML='';masterLibraryMemory.forEach((it,idx)=>{const n=document.createElement('div');n.className='checkerboard p-1 rounded-lg border border-theme aspect-square cursor-pointer flex items-center justify-center relative';n.onclick=()=>addAssetFrameToTimelineTrack(it.id);n.innerHTML=`<img src="${it.data}" class="max-w-full max-h-full pixelated"><span class="absolute bottom-0.5 right-1 text-[8px] font-mono panel px-0.5 rounded">#${idx}</span>`;animSelGrid.appendChild(n);});renderHorizontalTrackSequenceNodes();}
function addAssetFrameToTimelineTrack(id){animationSequenceFrameIndexList.push(id);localStorage.setItem(LS_KEYS.LIBRARY,JSON.stringify({library:masterLibraryMemory,sequence:animationSequenceFrameIndexList}));renderHorizontalTrackSequenceNodes();if(!currentPlaybackActiveState&&animationSequenceFrameIndexList.length===1)renderSingleAnimationFrameIndexPosition(0);}
function removeAssetFrameFromTimelineTrack(idx){animationSequenceFrameIndexList.splice(idx,1);localStorage.setItem(LS_KEYS.LIBRARY,JSON.stringify({library:masterLibraryMemory,sequence:animationSequenceFrameIndexList}));renderHorizontalTrackSequenceNodes();if(!animationSequenceFrameIndexList.length){if(currentPlaybackActiveState)togglePlayback();cnvAnimRender.getContext('2d').clearRect(0,0,cnvAnimRender.width,cnvAnimRender.height);}}
function renderHorizontalTrackSequenceNodes(){lblTrackFrames.textContent=animationSequenceFrameIndexList.length+' f';animTimelineTrack.innerHTML='';if(!animationSequenceFrameIndexList.length){animTimelineTrack.innerHTML=`<span class="text-[10px] text-muted px-4">Timeline track is empty.</span>`;return;}animationSequenceFrameIndexList.forEach((fid,idx)=>{const m=masterLibraryMemory.find(i=>i.id===fid);if(!m)return;const n=document.createElement('div');n.className='h-16 aspect-square checkerboard rounded-lg border border-theme flex-shrink-0 flex items-center justify-center relative group';n.innerHTML=`<img src="${m.data}" class="max-w-full max-h-full pixelated p-1"><button onclick="removeAssetFrameFromTimelineTrack(${idx})" class="absolute top-0.5 right-0.5 p-0.5 panel text-muted hover:text-red-400 rounded opacity-0 group-hover:opacity-100"><i data-lucide="x" class="w-2.5 h-2.5"></i></button>`;animTimelineTrack.appendChild(n);});if (window.lucide) lucide.createIcons();}
function renderSingleAnimationFrameIndexPosition(idx){if(!animationSequenceFrameIndexList.length)return;const m=masterLibraryMemory.find(i=>i.id===animationSequenceFrameIndexList[idx]);if(!m)return;const i=new Image();i.onload=()=>{cnvAnimRender.width=m.width;cnvAnimRender.height=m.height;const a=cnvAnimRender.getContext('2d');a.clearRect(0,0,m.width,m.height);a.drawImage(i,0,0);};i.src=m.data;}
function togglePlayback(){if(!animationSequenceFrameIndexList.length)return;if(currentPlaybackActiveState){clearInterval(animationTimerIntervalId);currentPlaybackActiveState=false;btnPlayToggle.innerHTML=`<i data-lucide="play" class="w-3.5 h-3.5"></i>Play`;}else{currentPlaybackActiveState=true;btnPlayToggle.innerHTML=`<i data-lucide="pause" class="w-3.5 h-3.5"></i>Pause`;restartAnimationLoopEngine();}if (window.lucide) lucide.createIcons();}
function restartAnimationLoopEngine(){clearInterval(animationTimerIntervalId);animationTimerIntervalId=setInterval(()=>{if(!animationSequenceFrameIndexList.length)return;activePlaybackCycleCounter=(activePlaybackCycleCounter+1)%animationSequenceFrameIndexList.length;renderSingleAnimationFrameIndexPosition(activePlaybackCycleCounter);},1000/parseInt(inputFps.value,10));}
function clearTimelineSequence(){animationSequenceFrameIndexList=[];if(currentPlaybackActiveState)togglePlayback();localStorage.setItem(LS_KEYS.LIBRARY,JSON.stringify({library:masterLibraryMemory,sequence:[]}));renderHorizontalTrackSequenceNodes();cnvAnimRender.getContext('2d').clearRect(0,0,cnvAnimRender.width,cnvAnimRender.height);}
window.addEventListener('load', synchronizationAnimationBuilderDeck);

function importAllProjectsToFlipbook() {
    try {
        const idx = JSON.parse(localStorage.getItem(LS_KEYS.PROJECTS_INDEX) || '[]');
        let added = 0;
        idx.forEach(p => {
            if (p.thumbnail && !masterLibraryMemory.some(m => m.projectId === p.id)) {
                masterLibraryMemory.push({ id: crypto.randomUUID(), projectId: p.id, name: p.name, folder: 'Sprites', data: p.thumbnail, width: p.width, height: p.height });
                added++;
            }
        });
        localStorage.setItem(LS_KEYS.LIBRARY, JSON.stringify({library:masterLibraryMemory,sequence:animationSequenceFrameIndexList}));
        loadSharedStorage(); synchronizationAnimationBuilderDeck();
        showToast(added ? `Loaded ${added} sprites!` : 'All saved sprites already loaded', 'success');
    } catch {}
}
