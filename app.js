(() => {
  const canvas = document.querySelector('#artCanvas');
  const canvasWrap = document.querySelector('.canvas-wrap');
  const ctx = canvas.getContext('2d');
  const photoLayer = document.createElement('canvas');
  const photoCtx = photoLayer.getContext('2d');
  const image = new Image();
  const fileInput = document.querySelector('#fileInput');
  const empty = document.querySelector('#emptyState');
  const controls = ['count','size','density','weight','opacity'];
  let photoReady = false;
  let objectUrl = null;
  let resizeTimer;
  let seed = 240618;
  let artBounds = {x:0,y:0,w:1,h:1};

  function seeded(seed) {
    let value = (Number(seed) || 1) >>> 0;
    return () => { value += 0x6D2B79F5; let t = value; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function fitCanvas() {
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(box.width * scale));
    canvas.height = Math.max(1, Math.round(box.height * scale));
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    photoLayer.width = Math.max(1, Math.round(w));
    photoLayer.height = Math.max(1, Math.round(h));
    if (photoReady) {
      const ratio = Math.min(w / image.width, h / image.height);
      const iw = image.width * ratio, ih = image.height * ratio;
      const x=(w-iw)/2, y=(h-ih)/2;
      artBounds={x,y,w:iw,h:ih};
      photoCtx.fillStyle = '#171716'; photoCtx.fillRect(0,0,w,h);
      photoCtx.drawImage(image,x,y,iw,ih);
    } else {
      artBounds={x:0,y:0,w,h};
      // Built-in landscape study: a local canvas illustration keeps the tool usable offline.
      const sky = photoCtx.createLinearGradient(0,0,0,h); sky.addColorStop(0,'#c7aa83'); sky.addColorStop(.53,'#d0b596'); sky.addColorStop(.54,'#82907b'); sky.addColorStop(1,'#33483e'); photoCtx.fillStyle=sky; photoCtx.fillRect(0,0,w,h);
      photoCtx.fillStyle='#e3cda4'; photoCtx.beginPath(); photoCtx.arc(w*.68,h*.25,Math.min(w,h)*.085,0,Math.PI*2); photoCtx.fill();
      photoCtx.fillStyle='#677763'; photoCtx.beginPath(); photoCtx.moveTo(0,h*.72);photoCtx.lineTo(w*.21,h*.45);photoCtx.lineTo(w*.42,h*.68);photoCtx.lineTo(w*.69,h*.39);photoCtx.lineTo(w,h*.7);photoCtx.lineTo(w,h);photoCtx.lineTo(0,h);photoCtx.fill();
      photoCtx.fillStyle='#354a40'; photoCtx.beginPath();photoCtx.moveTo(0,h*.78);photoCtx.lineTo(w*.24,h*.68);photoCtx.lineTo(w*.5,h*.82);photoCtx.lineTo(w*.77,h*.62);photoCtx.lineTo(w,h*.76);photoCtx.lineTo(w,h);photoCtx.lineTo(0,h);photoCtx.fill();
    }
    // Keep the full photograph underneath, slightly subdued so the displaced pieces read clearly.
    ctx.drawImage(photoLayer, 0, 0, w, h);
    ctx.fillStyle = 'rgba(12,13,11,.19)'; ctx.fillRect(0,0,w,h);
    const random = seeded(seed);
    const {x:ax,y:ay,w:aw,h:ah}=artBounds;
    const count = +document.querySelector('#count').value;
    const size = +document.querySelector('#size').value / 100;
    const density = +document.querySelector('#density').value / 100;
    const alpha = +document.querySelector('#opacity').value / 100;
    const line = (+document.querySelector('#weight').value / 10) * Math.max(.75, w / 700);
    const cluster = document.querySelector('#distribution').value === 'cluster';
    ctx.lineWidth = line; ctx.strokeStyle = `rgba(248,246,235,${alpha})`; ctx.fillStyle = `rgba(248,246,235,${alpha})`;
    ctx.save(); ctx.beginPath(); ctx.rect(ax,ay,aw,ah); ctx.clip();
    const rects = [];
    for (let i=0;i<count;i++) {
      const rw = aw * (.12 + random() * size * .72);
      const rh = ah * (.11 + random() * size * .64);
      const cx = cluster ? ax+aw*(.45+(random()-.5)*.64) : ax+aw*random();
      const cy = cluster ? ay+ah*(.5+(random()-.5)*.68) : ay+ah*random();
      const x=Math.max(ax+2,Math.min(ax+aw-rw-2,cx-rw/2)), y=Math.max(ay+2,Math.min(ay+ah-rh-2,cy-rh/2));
      rects.push({x,y,rw,rh});
    }
    // Each outlined rectangle is a clipped window containing a shifted crop of the same photo.
    for (const r of rects) {
      const sx = Math.max(ax, Math.min(ax+aw-r.rw, r.x + (random()-.5)*r.rw*1.8));
      const sy = Math.max(ay, Math.min(ay+ah-r.rh, r.y + (random()-.5)*r.rh*1.8));
      ctx.save();
      ctx.beginPath(); ctx.rect(r.x,r.y,r.rw,r.rh); ctx.clip();
      ctx.drawImage(photoLayer,sx,sy,r.rw,r.rh,r.x,r.y,r.rw,r.rh);
      ctx.restore();
    }
    for (const r of rects) ctx.strokeRect(r.x,r.y,r.rw,r.rh);
    const marks = Math.round(44*density);
    for (let i=0;i<marks;i++) {
      let x,y;
      if (random()<.7 && rects.length) { const r=rects[Math.floor(random()*rects.length)]; const side=Math.floor(random()*4); x=side<2?r.x+(side===0?0:r.rw):r.x+random()*r.rw; y=side>=2?r.y+(side===2?0:r.rh):r.y+random()*r.rh; x+=(random()-.5)*12; y+=(random()-.5)*12; }
      else { x=ax+random()*aw; y=ay+random()*ah; }
      if (random()<.62) { const radius=1+random()*1.7; ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill(); }
      else { const len=5+random()*14; ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y+(random()-.5)*1.5);ctx.stroke(); }
    }
    ctx.fillStyle=`rgba(248,246,235,${alpha*.75})`;ctx.font=`${Math.max(8,w*.014)}px "Golos Text", sans-serif`;ctx.letterSpacing='1px';ctx.fillText('FIELD STUDY  /  FLORA',ax+14,ay+ah-14);
    ctx.restore();
  }
  function updateOutputs() {
    const format = {count:v=>v,size:v=>v+'%',density:v=>v+'%',weight:v=>(v/10).toFixed(1)+' px',opacity:v=>v+'%'};
    controls.forEach(id=>document.querySelector('#'+id+'Out').value=format[id](document.querySelector('#'+id).value));
  }
  controls.forEach(id=>document.querySelector('#'+id).addEventListener('input',()=>{updateOutputs();draw()}));
  document.querySelector('#distribution').addEventListener('change',draw);
  document.querySelector('#resetBtn').addEventListener('click',()=>{
    const defaults={count:12,size:42,density:58,weight:12,opacity:78};
    Object.entries(defaults).forEach(([id,value])=>document.querySelector('#'+id).value=value);
    document.querySelector('#distribution').value='flow';
    seed=Math.floor(Math.random()*900000)+100000;
    updateOutputs();draw();
  });
  fileInput.addEventListener('change',event=>{
    const file=event.target.files?.[0]; if(!file)return;
    if(!file.type.startsWith('image/')){alert('Выберите файл изображения.');return;}
    if(objectUrl)URL.revokeObjectURL(objectUrl); objectUrl=URL.createObjectURL(file);
    image.onload=()=>{photoReady=true;empty.style.display='none';fitCanvas()};
    image.onerror=()=>alert('Не удалось открыть это изображение.'); image.src=objectUrl;
  });
  document.querySelector('#downloadBtn').addEventListener('click',()=>{
    const exportCanvas=document.createElement('canvas'); exportCanvas.width=1800;
    const outputRatio=photoReady?image.naturalWidth/image.naturalHeight:artBounds.w/artBounds.h;
    exportCanvas.height=Math.round(exportCanvas.width/outputRatio);
    const ec=exportCanvas.getContext('2d');
    const sourceScale=canvas.width/canvas.clientWidth;
    ec.drawImage(canvas,artBounds.x*sourceScale,artBounds.y*sourceScale,artBounds.w*sourceScale,artBounds.h*sourceScale,0,0,exportCanvas.width,exportCanvas.height);
    exportCanvas.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='flora-fragmentov.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)},'image/png');
  });
  updateOutputs();
  document.fonts.ready.then(draw);
  const observer=new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(fitCanvas,80)}); observer.observe(canvas.parentElement);
  window.addEventListener('beforeunload',()=>{if(objectUrl)URL.revokeObjectURL(objectUrl)});
})();
