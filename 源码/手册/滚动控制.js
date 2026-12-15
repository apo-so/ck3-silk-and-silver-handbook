/* Local Guanchuang adapter for the model's Scrollbar_Vertical and auto-sized text_multi. */
(()=>{
 const controls=new Map();
 const P=window.CK_SCROLL, byId=new Map();

 const style=document.createElement('style');
 style.textContent='[data-scroll-viewport]{scrollbar-width:none!important;overscroll-behavior:contain}[data-scroll-viewport]::-webkit-scrollbar{display:none!important}.ck-vrail{position:absolute;z-index:20;pointer-events:auto;touch-action:none;cursor:pointer;user-select:none;outline-offset:-2px}.ck-vrail canvas{position:absolute;left:0;pointer-events:none;max-width:none}.ck-vrail[hidden]{display:none}.ck-vrail:focus-visible{outline:1px solid #d5bf86}';
 document.head.append(style);
 const textures={};
 for(const k of ['track_vertical','slider']){let i=new Image();i.src=P[k];textures[k]=i}
 const loaded=Promise.all(Object.values(textures).map(i=>i.decode()));
 const fit=box=>{
  if(box.querySelector('[data-name^=ssyx21_effects_]'))return;
  const text=box.querySelector('[data-name^="ssyx_land_native_effect_"],[data-name="ssyx27_home_effect"]');
  if(!text)return;
  const label=text.querySelector('.gc-native-text');if(!label)return;
  const model=byId.get(text.dataset.instance);if(model?.props.autoresize!=='yes')return;
  // Measure the rendered font with the same width and wrapping as the live label.
  const probe=label.cloneNode(true);
  Object.assign(probe.style,{position:'absolute',height:'auto',width:label.clientWidth+'px',display:'block',inset:'0 auto auto 0',visibility:'hidden',overflow:'visible',overflowWrap:'anywhere'});
  text.append(probe);const h=Math.ceil(probe.offsetHeight)+3;probe.remove();
  label.style.display='block';label.style.overflowWrap='anywhere';
  for(let e=text;e&&e!==box;e=e.parentElement)e.style.height=h+'px';
 };
 function decorate(box){
  if(controls.has(box)){controls.get(box).refresh();return}
  let host=box.parentElement, model=byId.get(box.dataset.scrollViewport);
  let source=model?.children.find(n=>n.kind==='scrollbar_vertical')?.children.find(n=>n.kind==='scrollbar');
  if(!source)return;
  for(const d of host.querySelectorAll(':scope>[data-kind=scrollbar_vertical]'))d.style.display='none';
  const w=Number(source.props.size[0]),step=Number(source.props.wheelstep),place=model.props.scrollbaralign_vertical;
  const rail=document.createElement('div'),back=document.createElement('canvas'),thumb=document.createElement('canvas');
  rail.className='ck-vrail';rail.dataset.nativeSource=source.id;rail.setAttribute('role','scrollbar');
  rail.setAttribute('aria-orientation','vertical');rail.setAttribute('aria-valuemin','0');
  box.id=box.id||'scroll-'+source.id.replaceAll('/','-');rail.setAttribute('aria-controls',box.id);
  rail.setAttribute('aria-label',host.dataset.name.includes('effect')?'建筑效果':host.dataset.name.includes('areas')?'区划列表':'候选列表');
  rail.tabIndex=0;rail.append(back,thumb);host.append(rail);
  let height=0,len=0,range=0,travel=0,top=0,drag=null,over=false,drawn=false;
  function tile(c,img,frame,h){
   if(!drawn||h<1)return;
   const key=frame+'-'+h;
   if(c.dataset.frameSize===key)return;
   c.width=w;c.height=h;c.dataset.frameSize=key;
   const x=c.getContext('2d'), b=P.border, strip=img.naturalHeight-2*b,sx=frame*w;
   x.imageSmoothingEnabled=false;
   x.drawImage(img,sx,0,w,b,0,0,w,b);
   for(let y=b;y<h-b;y+=strip){let n=Math.min(strip,h-b-y);x.drawImage(img,sx,b,w,n,0,y,w,n)}
   x.drawImage(img,sx,img.naturalHeight-b,w,b,0,h-b,w,b);
  }
  function update(){
   top=range?Math.round(box.scrollTop*travel/range):0;thumb.style.top=top+'px';
   rail.setAttribute('aria-valuenow',String(Math.round(box.scrollTop)));
   tile(thumb,textures.slider,over||drag?1:0,len);
  }
  function size(){
   height=box.clientHeight;range=Math.max(0,box.scrollHeight-height);
   rail.hidden=range<1||height<1;if(rail.hidden)return;
   len=Math.min(height-1,Math.max(P.min,Math.round(height*height/box.scrollHeight)));travel=height-len;
   Object.assign(rail.style,{left:(box.offsetLeft+(place==='left'?0:box.clientWidth-w))+'px',top:box.offsetTop+'px',width:w+'px',height:height+'px'});
   rail.setAttribute('aria-valuemax',String(range));
   tile(back,textures.track_vertical,0,height);update()
  }
  function at(e){const rect=rail.getBoundingClientRect();return (e.clientY-rect.top)*height/rect.height}
  function move(pos){box.scrollTop=Math.max(0,Math.min(range,pos));update()}
  function wheel(e){
   if(!range||!e.deltaY||e.ctrlKey)return;
   e.preventDefault();e.stopPropagation();
   let delta=e.deltaMode===2?height:step;
   if(e.deltaMode===0&&Math.abs(e.deltaY)<45)delta=Math.max(1,Math.abs(e.deltaY));
   move(box.scrollTop+Math.sign(e.deltaY)*delta)
  }
  rail.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   e.preventDefault();e.stopPropagation();const y=at(e);
   if(y<top||y>top+len){move(box.scrollTop+(y<top?-height:height));return}
   drag={id:e.pointerId,offset:y-top};rail.setPointerCapture(e.pointerId);update();
  });
  rail.addEventListener('pointermove',e=>{
   const y=at(e);over=y>=top&&y<=top+len;
   if(drag&&drag.id===e.pointerId)move((y-drag.offset)*range/travel);else update();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])rail.addEventListener(name,e=>{drag=null;over=at(e)>=top&&at(e)<=top+len;update()});
  rail.addEventListener('pointerleave',()=>{over=false;update()});
  rail.addEventListener('click',e=>e.stopPropagation());
  rail.addEventListener('keydown',e=>{
   const v={ArrowUp:-step,ArrowDown:step,PageUp:-height,PageDown:height,Home:-range,End:range}[e.key];
   if(v!=null){e.preventDefault();e.stopPropagation();move(box.scrollTop+v)}
  });
  for(let node of [rail,box])node.addEventListener('wheel',wheel,{passive:false});
  box.addEventListener('scroll',update,{passive:true});
  fit(box);size();
  loaded.then(()=>{drawn=true;size()});
  const obs=new ResizeObserver(size);obs.observe(box);
  controls.set(box,{refresh(){fit(box);size()},dispose(){obs.disconnect();rail.remove()}});
  document.fonts.ready.then(()=>{fit(box);size()});
 }
 window.attachLandScroll=root=>{
  byId.clear();
  (function index(n){byId.set(n.id,n);n.children.forEach(index)})(root);
  for(const [box,c] of controls)if(!box.isConnected){c.dispose();controls.delete(box)}
  document.querySelectorAll('[data-scroll-viewport]').forEach(decorate);
 };
})();
