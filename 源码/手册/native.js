/* Native-source layout projection. No window names or page-specific coordinates. */
(() => {
  const reader = window.GuanchuangReader;
  const model = reader?.model || JSON.parse(document.getElementById('gc-model').textContent);
  const scene = document.getElementById('gc-scene');
  const bitmaps = new Map(), choices = new Map();
  const ctx = document.createElement('canvas').getContext('2d');
  const yes = x => x === true || x === 'yes' || x === 'true';
  const no = x => x === false || x === 'no' || x === 'false';
  const number = (x, base = 0) => {
    if (x === null || x === undefined || x === '') return 0;
    const n = typeof x === 'string' && x.endsWith('%') ? parseFloat(x) * base / 100 : Number(x);
    return Number.isFinite(n) ? n : 0;
  };
  const plain = text => String(text || '').replace(/#(?:[A-Za-z_][A-Za-z0-9_]*|!)\s?/g, '').replace(/\\n/g, '\n');
  const sampledRawText = (node,p) => typeof p.raw_text==='string' && p.raw_text.includes('[') &&
    (reader || p.raw_text===node.props?.raw_text);
  function renderedText(node,props,parentText) {
    // Both entries can reuse a sampled source expression. An editor retarget
    // must not inherit the old expression's sampled value.
    if(sampledRawText(node,props))return node.text;
    return props.raw_text??(node.text||parentText);
  }
  function props(node, vals) {
    if (propCache.has(node)) return propCache.get(node);
    const p = structuredClone(node.props), pairs = {width:['size',0],height:['size',1],position_x:['position',0],position_y:['position',1],color_r:['fontcolor',0],color_g:['fontcolor',1],color_b:['fontcolor',2],color_a:['fontcolor',3]};
    const fields = Object.assign({}, Object.fromEntries(Object.keys(vals[node.alias] || {}).map(k => [k,node.alias])), node.property_bindings);
    for (const [key, alias] of Object.entries(fields)) {
      if (vals[alias]?.[key] === undefined) continue;
      if (pairs[key]) {const [pair,index]=pairs[key];p[pair] ||= [0,0];p[pair][index]=vals[alias][key];}
      else p[key] = vals[alias][key];
    }
    reader?.applyConditions(node,p);
    propCache.set(node,p);
    return p;
  }
  function visible(n,p) {return !no(p.visible) && (!choices.has(n.id) || choices.get(n.id).checked);}
  // A snapshot can supply FreeType glyph coverage at the native UI scale.
  // Keep the DOM label for accessibility and normal layout. Unknown text uses the browser face.
  const atlasCaches = new WeakMap();
  function cacheForAtlas(faces) {
    let cache=atlasCaches.get(faces);
    if (!cache) {cache=new Map();atlasCaches.set(faces,cache);}
    if (cache.size>=2048) cache.clear();
    return cache;
  }
  function paintSampledText(label, text, face, fontSize, rgba, align, linked, selectedAtlas) {
    const font = selectedAtlas?.faces?.[face + fontSize];
    if (!font || !text || /[\r\n]/.test(text)) return;
    const scale = selectedAtlas.scale;
    if (!(scale>0 && Number.isFinite(scale))) return;
    const textImages=cacheForAtlas(selectedAtlas.faces);
    const key = JSON.stringify([face, fontSize, text, rgba, linked, scale]);
    let cached = textImages.get(key);
    if (!cached) {
      let pen = 0, left = 0, right = 0, top = 0, bottom = linked ? 2 : 0;
      const run = [];
      for (const char of text) {
        const glyph = font.glyphs[char];
        if (!glyph) return;
        const [dx, dy, w, h, advance] = glyph;
        run.push([pen + dx, dy, w, h, glyph[5]]);
        left = Math.min(left, pen + dx);
        right = Math.max(right, pen + dx + w);
        top = Math.min(top, dy);
        bottom = Math.max(bottom, dy + h);
        pen += advance;
      }
      // StandardGameFont offsets its single-pixel underline by 0.12 em.
      // Decoration never shifts the baseline of the glyphs above it.
      const alignedHeight=(bottom-top)/scale;
      const underline=Math.round(font.em*.12);
      if (linked) bottom=Math.max(bottom,underline+1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.max(right, pen) - left);
      canvas.height = Math.max(1, bottom - top);
      const gc = canvas.getContext('2d'), image = gc.createImageData(canvas.width, canvas.height);
      const rgb = rgba.slice(0, 3).map(v => Math.round(v * 255));
      function put(x,y,a) {
        const i=(y*canvas.width+x)*4;
        for(let k=0;k<3;k++) image.data[i+k]=rgb[k];
        image.data[i+3]=Math.max(image.data[i+3],Math.round(a*(rgba[3]??1)));
      }
      for (const [x,y,w,h,b64] of run) {
        const mask=atob(b64);
        for (let j=0;j<h;j++) for(let i=0;i<w;i++) put(x-left+i,y-top+j,mask.charCodeAt(j*w+i));
      }
      if (linked) for(let x=0;x<pen;x++) put(x-left,underline-top,255);
      gc.putImageData(image,0,0);
      cached={url:canvas.toDataURL(),width:canvas.width/scale,height:canvas.height/scale,alignedHeight};

      textImages.set(key,cached);
    }
    label.style.color='transparent';
    label.style.textDecoration='none';
    label.style.backgroundImage='url('+cached.url+')';
    label.style.backgroundRepeat='no-repeat';
    label.style.backgroundSize=cached.width+'px '+cached.height+'px';
    const horizontal=align.includes('left')?'left':align.includes('right')?'right':'center';
    const vertical=align.includes('top')?'top':align.includes('bottom')?'bottom':'center';
    label.style.backgroundPosition=horizontal+' '+vertical;
    // A small native-size glyph bitmap stays on its own layer. Painting it as a
    // scaled CSS background first rounds its logical dimensions on some controls.
    if (label.classList.contains('gc-native-text')) {
      const image=document.createElement('img');
      image.alt=''; image.draggable=false; image.setAttribute('aria-hidden','true');
      const width=Math.round(cached.width*scale), height=Math.round(cached.height*scale);
      const axis=(size,side,first,last)=>side===first?'0px':side===last?'calc(100% - '+size+'px)':'calc(50% - '+size/2+'px)';
      Object.assign(image.style,{position:'absolute',pointerEvents:'none',maxWidth:'none',maxHeight:'none',
        width:width+'px',height:height+'px',left:axis(cached.width,horizontal,'left','right'),
        top:axis(cached.alignedHeight,vertical,'top','bottom'),transformOrigin:'top left',transform:'scale('+1/scale+')'});
      image.src=cached.url;
      label.style.backgroundImage='none';
      label.append(image);
    }
  }

  function paintWrappedSample(label,text,face,fs,minimum,rgba,box,atlas) {
    if (!atlas || !text || !box.every(v=>v>0) || !text.match(/[\u3400-\u9fff]/)) return;
    const scale=atlas.scale;
    if (!atlas.faces || !(scale>0 && Number.isFinite(scale))) return;
    const textImages=cacheForAtlas(atlas.faces);
    const width=Math.round(box[0]*scale), height=Math.round(box[1]*scale);
    const cacheKey=JSON.stringify(['wrapped',text,face,fs,minimum,width,height,rgba,scale]);
    let url=textImages.get(cacheKey);
    if (!url) {
      for(let px=Math.round(fs*scale);px>=Math.round(minimum*scale);px--) {
        const font=atlas.faces[face+'px'+px];
        if (!font) continue;
        let x=0, line=0;
        const glyphs=[];
        for(const c of text) {
          if(c==='\n'){line++;x=0;continue;}
          const g=font.glyphs[c];if(!g)return;
          if(x>0 && x+g[4]>width){line++;x=0;}
          glyphs.push([x+g[0],font.baseline+line*font.height+g[1],g]);
          x+=g[4];
        }
        if((line+1)*font.height>height)continue;
        const canvas=document.createElement('canvas');
        canvas.width=width;canvas.height=height;
        const gc=canvas.getContext('2d'), im=gc.createImageData(width,height);
        const rgb=rgba.slice(0,3).map(k=>Math.round(k*255));
        for(const [gx,gy,g] of glyphs) {
          const a=atob(g[5]);
          for(let j=0;j<g[3];j++)for(let k=0;k<g[2];k++){
            const cx=gx+k,cy=gy+j;if(cx<0||cy<0||cx>=width||cy>=height)continue;
            const pos=(cy*width+cx)*4;
            im.data.set(rgb,pos);im.data[pos+3]=Math.max(im.data[pos+3],a.charCodeAt(j*g[2]+k)*(rgba[3]??1));
          }
        }
        gc.putImageData(im,0,0);url=canvas.toDataURL();textImages.set(cacheKey,url);break;
      }
    }
    if(!url)return;
    Object.assign(label.style,{color:'transparent',backgroundImage:'url('+url+')',backgroundRepeat:'no-repeat',
      backgroundSize:(width/scale)+'px '+(height/scale)+'px',backgroundPosition:'left top'});
  }

  const isText = n => ['textbox','text_single','text_multi','editbox'].includes(n.kind);
  const drawsOwnText = n => isText(n) || (n.kind.startsWith('button') &&
    (n.kind!=='buttonText' || !n.children.length) && !n.children.some(c=>c.kind==='buttonText'));
  const singleLine = n => n.authored_kind === 'text_single' ||
    (n.template_lineage || []).some(t => t.kind === 'type' && t.name === 'text_single');
  // Resolved native expand is an hbox; preserve its type role, including aliases.
  // Widget names and growing policies alone do not identify a spacer.
  const isExpand = n => n.kind==='expand' || n.authored_kind==='expand' ||
    (n.template_lineage || []).some(t => t.kind==='type' && t.name==='expand');
  const flexible = (n,p,a) => {
    const policy=p[a?'layoutpolicy_vertical':'layoutpolicy_horizontal'];
    return policy==='expanding' || isExpand(n) && (policy==null || policy==='growing');
  };
  const axisOf = (n,p) => n.kind==='hbox' || n.kind==='flowcontainer' && p.direction!=='vertical' ? 0 : 1;
  const flow = n => ['hbox','vbox','flowcontainer','gridbox','fixedgridbox','dynamicgridbox'].includes(n.kind);
  const decoration = n => ['background','scrollbar_vertical','scrollbar_horizontal','buttonText'].includes(n.kind);
  function fixedGrid(n,p) {
    const columns=number(p.maxhorizontalslots||p.datamodel_wrap),dx=number(p.addcolumn),dy=number(p.addrow);
    return n.kind==='fixedgridbox'&&yes(p.flipdirection)&&Number.isInteger(columns)&&columns>0&&dx>0&&dy>0
      ? {columns,dx,dy}:null;
  }
  function margin(p) {
    const a=p.margin||[0,0];
    return [number(p.margin_left ?? a[0]),number(p.margin_top ?? a[1]),number(p.margin_right ?? a[0]),number(p.margin_bottom ?? a[1])];
  }
  function fixedLayoutInset(p,a,available,isLayout) {
    const min=p.minimumsize?.[a],max=p.maximumsize?.[a];
    if(!isLayout || min==null || max==null || number(min,available[a])<0 ||
       number(min,available[a])!==number(max,available[a]))return 0;
    const inset=margin(p);
    return inset[a]+inset[a+2];
  }
  function bounds(p,size,available,isLayout=false) {
    for(let a=0;a<2;a++) {
      const min=p.minimumsize?.[a],max=p.maximumsize?.[a];
      // Equal layout limits constrain the content span, excluding its margins.
      const inset=fixedLayoutInset(p,a,available,isLayout);
      if(min!=null)size[a]=Math.max(size[a],number(min,available[a])+inset);
      if(max!=null && number(max,available[a])>=0)size[a]=Math.min(size[a],number(max,available[a])+inset);
      size[a]=Math.max(0,size[a]);
    }
    return size;
  }
  function allocateFlow(normal,sizes,available,vals,a,gap) {
    const entries=normal.map((n,i)=>({n,i,p:props(n,vals)}));
    // Assigned sizes are final: clamp before placing siblings, using one parent basis.
    for(const e of entries) {
      const b=1-a;
      if(e.p[b?'layoutpolicy_vertical':'layoutpolicy_horizontal']==='expanding')sizes[e.i][b]=available[b];
      sizes[e.i]=bounds(e.p,sizes[e.i],available,flow(e.n));
    }
    const flex=entries.filter(e=>flexible(e.n,e.p,a));
    const indices=new Set(flex.map(e=>e.i));
    const occupied=sizes.reduce((sum,s,i)=>sum+(indices.has(i)?0:s[a]),0);
    const budget=Math.max(0,available[a]-occupied-gap*Math.max(0,normal.length-1));
    for(const e of flex) {
      e.min=bounds(e.p,[0,0],available,flow(e.n))[a];
      const max=e.p.maximumsize?.[a],v=number(max,available[a]);
      e.max=max!=null && v>=0?v+fixedLayoutInset(e.p,a,available,flow(e.n)):Infinity;
      const textCap=number(e.p.max_width);
      if (model.snapshot?.flowDistribution==='even' && a===0 && singleLine(e.n) && textCap>0)
        e.max=Math.max(e.min,Math.min(e.max,textCap));
      e.weight=Math.max(0,number(e.p[a?'layoutstretchfactor_vertical':'layoutstretchfactor_horizontal']))||1;
    }
    const minimum=flex.reduce((s,e)=>s+e.min,0),maximum=flex.reduce((s,e)=>s+e.max,0);
    const totalWeight=flex.reduce((s,e)=>s+e.weight,0);
    const clamp=(e,value)=>Math.min(e.max,Math.max(e.min,value));
    if(budget<=minimum)for(const e of flex)sizes[e.i][a]=e.min;
    else if(budget>=maximum)for(const e of flex)sizes[e.i][a]=e.max;
    else if(flex.length) {
      const proposed=flex.map(e=>budget*e.weight/totalWeight);
      if(proposed.every((v,i)=>v>=flex[i].min && v<=flex[i].max))
        flex.forEach((e,i)=>{sizes[e.i][a]=proposed[i];});
      else {
        // Weighted water filling redistributes capped space without shrinking minima.
        // A constrained native-engine ratio remains a separate runtime question.
        let lo=0,hi=Math.max(...flex.map(e=>Math.max(budget,e.min)/e.weight));
        for(let i=0;i<64;i++) {
          const mid=(lo+hi)/2,sum=flex.reduce((s,e)=>s+clamp(e,mid*e.weight),0);
          if(sum<budget)lo=mid;else hi=mid;
        }
        for(const e of flex)sizes[e.i][a]=clamp(e,(lo+hi)/2*e.weight);
      }
    }
    return sizes;
  }
  let propCache, measureCache;
  function measure(n,available,vals,parentText='',depth=0) {
    let sizes = measureCache.get(n);
    if (!sizes) { sizes=new Map(); measureCache.set(n,sizes); }
    const key=JSON.stringify([available[0],available[1],parentText]);
    if (!sizes.has(key)) sizes.set(key,measureNative(n,available,vals,parentText,depth));
    return sizes.get(key).slice();
  }
  function measureNative(n,available,vals,parentText='',depth=0) {
    if(depth>180)throw Error('NATIVE_LAYOUT_DEPTH_LIMIT');
    const p=props(n,vals);if(!visible(n,p))return [0,0];
    const explicit=(p.size||[]).map((v,i)=>number(v,available[i]));
    const m=margin(p),aw=explicit[0]>0?explicit[0]:available[0],ah=explicit[1]>0?explicit[1]:available[1];
    const text=reader||sampledRawText(n,p)?renderedText(n,p,parentText):(p.raw_text??n.text??parentText);
    let natural=[0,0];
    if(drawsOwnText(n)) {
      const fs=number(p.fontsize)||15;ctx.font=fs+'px GuanchuangLayoutFont';
      const lines=plain(text||parentText).split('\n'),lineHeight=fs*1.25;
      const maxWidth=number(p.max_width)||aw||available[0];
      const width=Math.max(0,...lines.map(t=>ctx.measureText(t).width))+(p.preview_text_icon ? fs*1.4 : 0);
      const multiline=yes(p.multiline)||n.authored_kind==='text_multi';
      let count=lines.length;
      if(multiline && maxWidth>0)count=lines.reduce((sum,t)=>sum+Math.max(1,Math.ceil(ctx.measureText(t).width/maxWidth)),0);
      natural=[(multiline?Math.min(width,maxWidth):width)+m[0]+m[2],lineHeight*count];
    } else if(n.kind==='background'||n.kind==='buttonText')natural=[aw,ah];
    else {
      const kids=n.children.filter(c=>!decoration(c)&&visible(c,props(c,vals)));
      const size=kids.map(c=>measure(c,[Math.max(0,aw-m[0]-m[2]),Math.max(0,ah-m[1]-m[3])],vals,text,depth+1));
      const gap=number(p.spacing);
      const grid=fixedGrid(n,p);
      if(grid) {
        // Native wrapped grids reserve the full final track, even when the last card is shorter.
        if (model.snapshot?.flowDistribution==='even' && size.length) {
          natural[0]=Math.min(size.length,grid.columns)*grid.dx;
          natural[1]=Math.ceil(size.length/grid.columns)*grid.dy;
        }
        for(let i=0;i<size.length;i++) {
          natural[0]=Math.max(natural[0],(i%grid.columns)*grid.dx+size[i][0]);
          natural[1]=Math.max(natural[1],Math.floor(i/grid.columns)*grid.dy+size[i][1]);
        }
      } else if(flow(n)) {
        const a=axisOf(n,p),b=1-a;
        // Measured spacers include their minimum/fixed size, needed by scroll content.
        natural[a]=size.reduce((sum,s)=>sum+s[a],0)+Math.max(0,kids.length-1)*gap;
        natural[b]=Math.max(0,...size.map(s=>s[b]));
      } else {
        for(let i=0;i<kids.length;i++)for(let a=0;a<2;a++) {
          const cp=props(kids[i],vals),pos=cp.position?.[a]||0;
          // Percent-size decoration cannot define the parent's intrinsic size.
          if(typeof cp.size?.[a]==='string'&&cp.size[a].includes('%'))continue;
          natural[a]=Math.max(natural[a],number(pos)+size[i][a]);
        }
      }
      natural[0]+=m[0]+m[2];natural[1]+=m[1]+m[3];
    }
    if(isExpand(n))for(let a=0;a<2;a++)if(flexible(n,p,a))natural[a]=0;
    const size=[0,1].map(a=>explicit[a]>0?explicit[a]:natural[a]);
    if(isText(n)&&yes(p.autoresize)&&p.layoutpolicy_horizontal!=='expanding'&&!(explicit[0]>0))size[0]=natural[0];
    if(singleLine(n) && yes(p.autoresize) && explicit[1]>0)size[1]+=m[1]+m[3];
    const sampledHeight=p.preview_line_height;
    if (singleLine(n) && yes(p.autoresize) && Number.isFinite(sampledHeight) && sampledHeight>0)
      size[1]=sampledHeight+m[1]+m[3];
    return bounds(p,size,available,flow(n));
  }
  function factor(anchor,a) {const s=String(anchor||'').split('|');return s.includes('center')||s.includes(a?'vcenter':'hcenter')?0.5:s.includes(a?'bottom':'right')?1:0;}
  function drawTile(c,img,sx,sy,sw,sh,dx,dy,dw,dh,repeatX,repeatY,density) {
    if(sw<=0||sh<=0||dw<=0||dh<=0)return;
    const tw=repeatX?sw/density:dw,th=repeatY?sh/density:dh;
    c.save();c.beginPath();c.rect(dx,dy,dw,dh);c.clip();
    for(let y=dy;y<dy+dh-.01;y+=th)for(let x=dx;x<dx+dw-.01;x+=tw)c.drawImage(img,sx,sy,sw,sh,x,y,tw,th);
    c.restore();
  }
  function paintTexture(c,p,w,h) {
    const img=bitmaps.get(p.texture);if(!img)return;
    if(p.preview_shader==='unsupported')return;
    if(p.preview_shader==='ripple_noise_t0') {
      const source=document.createElement('canvas');source.width=img.width;source.height=img.height;
      const sc=source.getContext('2d');sc.drawImage(img,0,0);const raw=sc.getImageData(0,0,img.width,img.height).data;
      const sample=(u,v,ch)=>{
        const x=u*img.width-.5,y=v*img.height-.5,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
        const get=(a,b)=>raw[(((b%img.height+img.height)%img.height)*img.width+(a%img.width+img.width)%img.width)*4+ch];
        return (get(ix,iy)*(1-fx)+get(ix+1,iy)*fx)*(1-fy)+(get(ix,iy+1)*(1-fx)+get(ix+1,iy+1)*fx)*fy;
      };
      const iw=Math.ceil(w),ih=Math.ceil(h),result=c.createImageData(iw,ih);
      for(let y=0;y<ih;y++)for(let x=0;x<iw;x++) {
        const u=(x+.5)/iw*2.592,v=(y+.5)/ih*1.2,i=(y*iw+x)*4;
        for(let ch=0;ch<3;ch++)result.data[i+ch]=sample(u,v,ch);
        result.data[i+3]=sample(u,v,3)*sample(u*.5,v*.5,3)/255*.4;
      }
      c.putImageData(result,0,0);return;
    }
    const fw=number(p.framesize?.[0])||img.width,fh=number(p.framesize?.[1])||img.height;
    const frames=Math.max(1,Math.floor(img.width/fw));
    const f=Math.max(0,(number(p.frame ?? (no(p.enabled)?p.disableframe:yes(p.down)?p.downframe:p.upframe))||1)-1);
    const sx=(f%frames)*fw,sy=Math.floor(f/frames)*fh;
    const den=number(p.texture_density)||1;
    const border=p.spriteborder||[0,0],l=Math.max(0,number(p.spriteborder_left??border[0])),r=Math.max(0,number(p.spriteborder_right??border[0]));
    const t=Math.max(0,number(p.spriteborder_top??border[1])),b=Math.max(0,number(p.spriteborder_bottom??border[1]));
    const spriteType=String(p.spriteType||p.spritetype||'').toLowerCase();
    const sliced=spriteType.includes('corner');
    if(!sliced){
      if(p.fittype==='end' || p.fittype==='start') {
        const scale=Math.min(w/fw,h/fh);
        const width=fw*scale,height=fh*scale;
        c.drawImage(img,sx,sy,fw,fh,(w-width)/2,p.fittype==='end'?h-height:0,width,height);
      } else if(p.fittype==='centercrop') {
        const scale=Math.max(w/fw,h/fh),cw=w/scale,ch=h/scale;
        c.drawImage(img,sx+(fw-cw)/2,sy+(fh-ch)/2,cw,ch,0,0,w,h);
      } else c.drawImage(img,sx,sy,Math.min(fw,img.width),Math.min(fh,img.height-sy),0,0,w,h);
      return;
    }
    // GUI borders are logical lengths. Convert to texture pixels before choosing the nine slices.
    const xx=[0,Math.min((l*den),fw/2),Math.max(fw-(r*den),fw/2),fw],yy=[0,Math.min((t*den),fh/2),Math.max(fh-(b*den),fh/2),fh];
    const dx=[0,Math.min(l,w/2),Math.max(w-r,w/2),w],dy=[0,Math.min(t,h/2),Math.max(h-b,h/2),h];
    const tiled=spriteType.includes('tiled');
    for(let j=0;j<3;j++)for(let i=0;i<3;i++)drawTile(c,img,sx+xx[i],sy+yy[j],xx[i+1]-xx[i],yy[j+1]-yy[j],dx[i],dy[j],dx[i+1]-dx[i],dy[j+1]-dy[j],tiled&&i===1,tiled&&j===1,den);
  }
  // Repeated card frames and decoration lines use exactly the same texels.
  // Cache the canvas only, never a DOM subtree, command, selection, or text.
  const tileCache=new Map();
  const rasterFields='texture preview_shader preview_frame_sampler texture_density framesize frame enabled down visible upframe downframe disableframe spriteborder spriteborder_left spriteborder_right spriteborder_top spriteborder_bottom spriteType spritetype color blend_mode alpha mirror fittype'.split(' ');
  const rasterInputs=p=>rasterFields.map(k=>p[k]);
  function raster(el,n,p,w,h,vals,key,sig){
    const original=tileCache.get(sig);
    if(original){
      const c=original.cloneNode(false);
      c.dataset.paintKey=key;
      c.getContext('2d').drawImage(original,0,0);
      el.append(c);return;
    }
    paintCanvas(el,n,p,w,h,vals,key);
    const c=el.lastElementChild;
    if(c?.tagName==='CANVAS' && c.width*c.height<=64000 && bitmaps.has(p.texture)){
      if(tileCache.size>=384)tileCache.delete(tileCache.keys().next().value);
      tileCache.set(sig,c);
    }
  }


  function paint(el,n,p,w,h,vals) {
    if(!p.texture||w<1||h<1)return;
    const recordPaint = reader || window.__GC_RECORD_PAINT__;
    const layers = n.layers.map(layer=>props(layer,vals));
    const flags = rasterInputs;
    const keyFields=recordPaint ? [n.id,w,h,flags(p),...layers.map(flags)] : null;
    if (keyFields && p.preview_frame_sampler) keyFields.push(p.preview_frame_sampler);
    const key=keyFields ? JSON.stringify(keyFields) : null;
    const sig=JSON.stringify(keyFields.slice(1)); const draw=(target=el)=>raster(target,n,p,w,h,vals,key,sig);
    if(reader) reader.paint(el,key,[p,...layers],bitmaps,draw); else draw();
  }
  const framePixels=new WeakMap();
  function sourceTexels(image) {
    let pixels=framePixels.get(image);
    if(!pixels){
      const original=document.createElement('canvas');
      original.width=image.width;original.height=image.height;
      const context=original.getContext('2d');
      context.drawImage(image,0,0);
      pixels=context.getImageData(0,0,image.width,image.height).data;
      framePixels.set(image,pixels);
    }
    return pixels;
  }
  function sampleLayer(layer,u,v,channel) {
    const {pixels,width,height}=layer;
    const x=Math.max(0,Math.min(width-1,u*width-.5)),y=Math.max(0,Math.min(height-1,v*height-.5));
    const x0=Math.floor(x),x1=Math.min(width-1,x0+1),y0=Math.floor(y),y1=Math.min(height-1,y0+1);
    const fx=x-x0,fy=y-y0;
    const first=pixels[(y0*width+x0)*4+channel]*(1-fx)+pixels[(y0*width+x1)*4+channel]*fx;
    const last=pixels[(y1*width+x0)*4+channel]*(1-fx)+pixels[(y1*width+x1)*4+channel]*fx;
    return (first*(1-fy)+last*fy)/255;
  }
  function materialAxis(material, size, extent, offset, scale, block, axis) {
    const type=String(material.spriteType||material.spritetype||'').toLowerCase();
    const capped=type==='corneredtiled'||type==='corneredstretched';
    const border=material.spriteborder||[0,0];
    const leading=number((axis===0?material.spriteborder_left:material.spriteborder_top)??border[axis]);
    const trailing=number((axis===0?material.spriteborder_right:material.spriteborder_bottom)??border[axis]);
    const density=number(material.texture_density)||1;
    const padded=Math.ceil(size/block)*block;
    const edgeScale=Math.min(scale,extent/Math.max(1,leading+trailing));
    const start=Math.max(0,leading)*edgeScale,end=Math.max(0,trailing)*edgeScale;
    const texStart=start*density/scale,texEnd=end*density/scale,middle=padded-texStart-texEnd;
    const coordinates=new Float32Array(Math.max(0,Math.round(extent-offset)));
    for(let i=0;i<coordinates.length;i++) {
      const pos=i+.5+offset;
      let texel=pos*padded/extent;
      if(capped && middle>0) {
        if(pos<start) texel=pos*density/scale;
        else if(pos>=extent-end) texel=padded-(extent-pos)*density/scale;
        else if(type==='corneredtiled') texel=texStart+((pos-start)*density/scale)%middle;
        else texel=texStart+(pos-start)*middle/(extent-start-end);
      }
      coordinates[i]=texel/size;
    }
    return coordinates;
  }
  function paintSampledFrame(el,p,w,h,key,materials) {
    const cfg=p.preview_frame_sampler, image=bitmaps.get(p.texture);
    if (!cfg || !image || w!==cfg.width || h!==cfg.height || !(cfg.scale>0) ||
        ![1,4].includes(cfg.block) || !Number.isFinite(cfg.dx) || !Number.isFinite(cfg.dy) ||
        (p.framesize && !cfg.atlasFrame) || p.preview_shader) return false;
    const scale=cfg.scale, density=number(p.texture_density)||1;
    const src=sourceTexels(image), effects=[];
    for(const material of materials) {
      const img=bitmaps.get(material.texture),mode=String(material.blend_mode||cfg.defaultBlendMode||'normal').toLowerCase();
      if(!img || !['overlay','alphamultiply','normal','add'].includes(mode) || material.mirror || material.color) return false;
      const layer={pixels:sourceTexels(img),width:img.width,height:img.height,mode,
                   opacity:material.alpha==null?1:number(material.alpha)};
      if(cfg.sampleSpriteLayers) {
        if(material.framesize || material.fittype || material.preview_shader) return false;
        layer.u=materialAxis(material,img.width,w*scale,cfg.dx,scale,cfg.block,0);
        layer.v=materialAxis(material,img.height,h*scale,cfg.dy,scale,cfg.block,1);
      }
      effects.push(layer);
    }
    // BC compressed sprites use a block-aligned texture extent for tiled UVs.
    // The decoded DDS contains only its declared texels; sampling clamps the padded edge.
    const padded=n=>Math.ceil(n/cfg.block)*cfg.block;
    const atlas=cfg.atlasFrame;
    if (atlas && (number(p.frame)!==atlas[0] || number(p.framesize?.[0])!==atlas[1] ||
                  number(p.framesize?.[1])!==atlas[2])) return false;
    const fw=atlas?atlas[1]:padded(image.width),fh=atlas?atlas[2]:padded(image.height);
    const tileX=atlas?(atlas[0]-1)*fw:0;
    if (tileX<0 || (atlas && (tileX+fw>image.width || fh>image.height)))return false;
    const width=w*scale,height=h*scale;
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(width-cfg.dx); canvas.height=Math.round(height-cfg.dy);
    if(key)canvas.dataset.paintKey=key;
    const shift=cfg.physicalOffset || [0,0];
    Object.assign(canvas.style,{position:'absolute',left:(cfg.dx+shift[0])/scale+'px',top:(cfg.dy+shift[1])/scale+'px',
      width:canvas.width+'px',height:canvas.height+'px',maxWidth:'none',pointerEvents:'none',
      transformOrigin:'top left',transform:'scale('+1/scale+')',imageRendering:'pixelated'});
    const c=canvas.getContext('2d'), out=c.createImageData(canvas.width,canvas.height);
    const cap=number(p.spriteborder?.[0])||0,edge=cap*scale,inner=fw-2*cap*density;
    const crop=cfg.cropOffset && p.fittype==='centercrop';
    const cover=Math.max(width/fw,height/fh);
    const oy=crop ? (height-fh*cover)/2+cfg.cropOffset[1] : 0;
    const ox=crop ? (width-fw*cover)/2+cfg.cropOffset[0] : 0;
    for(let y=0;y<canvas.height;y++) {
      const yy=y+.5+cfg.dy;
      const v=Math.min(image.height-1,Math.max(0,(crop ? (yy-oy)/cover : yy*fh/height)-.5));
      const y0=Math.floor(v),y1=Math.min(y0+1,image.height-1),fy=v-y0;
      for(let x=0;x<canvas.width;x++) {
        const xx=x+.5+cfg.dx;
        let u=crop ? (xx-ox)/cover : xx*fw/width;
        if(cap && inner>0) {
          if(xx<edge)u=xx*density/scale;
          else if(xx>=width-edge)u=fw-(width-xx)*density/scale;
          else u=cap*density+((xx-edge)*density/scale)%inner;
        }
        u=Math.min(image.width-1,tileX+Math.max(0,Math.min(fw-1,u-.5)));
        const x0=Math.floor(u),x1=Math.min(x0+1,image.width-1),fx=u-x0;
        for(let ch=0;ch<4;ch++){
          const near=src[(y0*image.width+x0)*4+ch]*(1-fx)+src[(y0*image.width+x1)*4+ch]*fx;
          const far=src[(y1*image.width+x0)*4+ch]*(1-fx)+src[(y1*image.width+x1)*4+ch]*fx;
          let value=(near*(1-fy)+far*fy)/255;
          for (const layer of effects) {
            const uvX=layer.u?layer.u[x]:xx/width,uvY=layer.v?layer.v[y]:yy/height,opacity=layer.opacity;
            if (layer.mode==='alphamultiply') {
              if(ch===3)value*=1+opacity*(sampleLayer(layer,uvX,uvY,3)-1);
            } else if(ch<3) {
              const upper=sampleLayer(layer,uvX,uvY,ch);
              let blended=upper;
              if (layer.mode==='overlay') blended=value<.5?2*value*upper:1-2*(1-value)*(1-upper);
              if (layer.mode==='add') blended=value+upper;
              const strength=layer.mode==='normal'?opacity*sampleLayer(layer,uvX,uvY,3):opacity;
              value+=(blended-value)*strength;
            }
          }
          out.data[(y*canvas.width+x)*4+ch]=value*255;
        }
      }
    }
    c.putImageData(out,0,0);el.append(canvas);return true;
  }
  function paintCanvas(el,n,p,w,h,vals,key) {
    const registration=p.preview_frame_sampler;
    if (registration && !registration.paintOnly && (!n.layers?.length || registration.sampleLayers)) {
      const active=(n.layers||[]).map(layer=>[layer,props(layer,vals)])
        .filter(([layer,material])=>visible(layer,material)).map(([,material])=>material);
      if (paintSampledFrame(el,p,w,h,key,active))return;
    }
    const outputWidth=w,outputHeight=h;
    let ox=0,oy=0;
    const picture=bitmaps.get(p.texture);
    if (picture && (p.fittype==='start' || p.fittype==='end')) {
      const scale=Math.min(w/picture.width,h/picture.height);
      w=picture.width*scale; h=picture.height*scale;
      ox=(outputWidth-w)/2;oy=p.fittype==='end'?outputHeight-h:0;
    }
    const canvas=document.createElement('canvas');canvas.width=Math.ceil(w);canvas.height=Math.ceil(h);
    if(key)canvas.dataset.paintKey=key;
    Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',background:'transparent',border:'0',maxWidth:'none'});
    Object.assign(canvas.style,{left:ox+'px',top:oy+'px',width:(100*w/outputWidth)+'%',height:(100*h/outputHeight)+'%'});
    // Offset the raster surface without moving its control, text or hit target.
    if (registration?.paintOnly && registration.width===outputWidth &&
        registration.height===outputHeight && registration.scale>0 &&
        registration.texture===p.texture && Array.isArray(registration.physicalOffset) &&
        registration.physicalOffset.length===2 && registration.physicalOffset.every(Number.isFinite)) {
      const [dx,dy]=registration.physicalOffset;
      canvas.style.translate=(dx/registration.scale)+'px '+(dy/registration.scale)+'px';
    }
    const c=canvas.getContext('2d',{willReadFrequently:true});paintTexture(c,p,w,h);
    for(const layer of n.layers||[]) {
      const lp=props(layer,vals);if(!visible(layer,lp))continue;
      const extra=document.createElement('canvas');extra.width=canvas.width;extra.height=canvas.height;
      const ec=extra.getContext('2d',{willReadFrequently:true});
      if(lp.mirror==='vertical'){ec.translate(0,h);ec.scale(1,-1)}
      if(lp.mirror==='horizontal'){ec.translate(w,0);ec.scale(-1,1)}
      paintTexture(ec,lp,w,h);
      const mode=String(lp.blend_mode || 'normal').toLowerCase();
      const opacity=lp.alpha==null?1:number(lp.alpha);
      if (!['normal','add','multiply','overlay','alphamultiply'].includes(mode)) {
        c.save();c.globalAlpha=opacity;c.drawImage(extra,0,0);c.restore();
        continue;
      }
      const base=c.getImageData(0,0,canvas.width,canvas.height);
      const over=ec.getImageData(0,0,canvas.width,canvas.height);
      const tint=Array.isArray(lp.color)?lp.color.map(Number):[1,1,1,1];
      for(let i=0;i<base.data.length;i+=4) {
        const alpha=over.data[i+3]/255*(tint[3]??1);
        if(mode==='alphamultiply') {
          base.data[i+3]*=1+opacity*(alpha-1);
          continue;
        }
        const weight=mode==='normal'?opacity*alpha:opacity;
        for(let k=0;k<3;k++) {
          const lower=base.data[i+k]/255, upper=over.data[i+k]/255*(tint[k]??1);
          let mixed=upper;
          if(mode==='multiply')mixed=lower*upper;
          else if(mode==='add')mixed=lower+upper;
          else if(mode==='overlay')mixed=lower<.5?2*lower*upper:1-2*(1-lower)*(1-upper);
          base.data[i+k]=(lower+(mixed-lower)*weight)*255;
        }
      }
      c.putImageData(base,0,0);
    }
    if(Array.isArray(p.color)&&p.color.length>=3) {
      const pixels=c.getImageData(0,0,canvas.width,canvas.height),tint=p.color.map(Number);
      for(let i=0;i<pixels.data.length;i+=4)for(let channel=0;channel<4;channel++)pixels.data[i+channel]*=tint[channel]??1;
      c.putImageData(pixels,0,0);
    }
    el.append(canvas);
  }
  let rows=[];
  function arrange(n,region,parent,vals,current,inFlow=false,assigned=null,parentText='',root=false) {
    const p=props(n,vals);if(!visible(n,p))return;
    const [px,py,aw,ah]=region;
    let [w,h]=assigned||measure(n,[aw,ah],vals,parentText);
    if(!assigned) {
      // Layout boxes directly hosted by a widget/window allocate its content
      // area. A layout's measured minimum is for its parent, not its final box.
      if(flow(n)&&!inFlow) {
        if(!(number(p.size?.[0],aw)>0))w=aw;
        if(!(number(p.size?.[1],ah)>0))h=ah;
      }
      if(p.layoutpolicy_horizontal==='expanding'||n.kind==='background'||n.kind==='buttonText')w=aw;
      if(p.layoutpolicy_vertical==='expanding'||n.kind==='background'||n.kind==='buttonText')h=ah;
    }
    if(!assigned)[w,h]=bounds(p,[w,h],[aw,ah],flow(n));
    let x=px,y=py;
    if(!inFlow&&!root) {
      const anchor=p.parentanchor||p.layoutposition||'top|left',own=p.widgetanchor||anchor;
      x+=factor(anchor,0)*aw-factor(own,0)*w+number(p.position_x??p.position?.[0],aw);
      y+=factor(anchor,1)*ah-factor(own,1)*h+number(p.position_y??p.position?.[1],ah);
    }
    // A background's signed insets belong to the painted surface.
    if (n.kind==='background' && model.snapshot?.flowDistribution==='even') {
      const [left,top,right,bottom]=margin(p);
      x-=left; y-=top;
      w=Math.max(0,w+left+right); h=Math.max(0,h+top+bottom);
    }
    const placement=model.snapshot?.placementSource===model.source_sha256 ? model.snapshot?.placements?.[n.id] : undefined;
    const coatMatches=!placement?.coat || n.children.some(group=>group.children.some(icon=>icon.props?.texture===placement.coat));
    const matchesPlacement=placement && coatMatches && (!placement.text || placement.text===plain(renderedText(n,p,parentText))) &&
        Math.abs(x-placement.left)<0.02 && Math.abs(y-placement.top)<0.02 &&
        Math.abs(w-placement.width)<0.02 && Math.abs(h-placement.height)<0.02;
    if (matchesPlacement) {
      x+=placement.dx;
      y+=placement.dy;
    }
    const el=document.createElement('div');el.className='gc-item';
    Object.assign(el.dataset,{name:n.name,kind:n.kind,alias:n.alias||'',instance:n.id,source:n.origin.file,selected:n.alias===current?'yes':'no'});
    Object.assign(el.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px',boxSizing:'border-box',isolation:'isolate'});
    if(n.kind==='background')el.style.zIndex='-1';
    if(n.kind==='buttonText')el.style.zIndex='2';
    if(p.alpha!=null)el.style.opacity=number(p.alpha);
    if(!reader && n.alias)el.addEventListener('click',event=>{event.stopPropagation();selectNativeTarget(n.alias);});
    parent.append(el);paint(el,n,p,w,h,vals);
    const text=renderedText(n,p,parentText),m=margin(p);
    if(drawsOwnText(n)) {
      const label=document.createElement('span');label.className='gc-native-text';label.textContent=plain(text);
      const expandedRowLabel = parent.dataset.kind === 'hbox' && singleLine(n) && p.layoutpolicy_horizontal === 'expanding';
      const defaultAlign = expandedRowLabel ? 'left' : 'center';
      const align=String(p.align || defaultAlign),fs=number(p.fontsize)||15;
      const format=String(p.default_format||'').replace(/^#/,'').split(/\s/)[0];
      const face=p.font==='TitleFont' && model.snapshot?.nativeFont?.faces?.['Bold'+fs] ? 'Bold' : ['weak','X','warning'].includes(format)?'Light':'Medium';
      // A native formatting tag overrides the base textbox font color.
      const rgba=model.colors?.[format==='weak'?'low':format==='X'?'color_red':format]||(Array.isArray(p.fontcolor)?p.fontcolor:Array.isArray(p.color)?p.color:model.colors?.medium||[.8,.8,.8,1]);
      const color='rgba('+rgba.slice(0,3).map(x=>Math.round(number(x)*255)).join(',')+','+number(rgba[3]??1)+')';
      const textMargin=isText(n)&&yes(p.autoresize)?[m[0],0,m[2],0]:m;
      Object.assign(label.style,{position:'absolute',left:textMargin[0]+'px',top:textMargin[1]+'px',right:textMargin[2]+'px',bottom:textMargin[3]+'px',fontSize:fs+'px',color,
        whiteSpace:yes(p.multiline)||n.authored_kind==='text_multi'?'pre-wrap':'pre',overflow:'hidden',lineHeight:'1.25',
        display:'flex',alignItems:align.includes('top')?'flex-start':align.includes('bottom')?'flex-end':'center',
        justifyContent:align.includes('left')?'flex-start':align.includes('right')?'flex-end':'center'});
      if (face==='Light') label.style.fontFamily='GuanchuangWeakFont, GuanchuangLayoutFont, sans-serif';
      if (p.preview_text_icon) label.dataset.textIcon=p.preview_text_icon;
      if (p.preview_text_link) {
        label.style.textDecorationLine='underline';
        label.style.textUnderlineOffset='0.09em';
      }
      if (yes(p.multiline) && align.includes('left') && align.includes('top'))
        paintWrappedSample(label,plain(text),face,fs,number(p.fontsize_min)||fs,rgba,
                           [w-textMargin[0]-textMargin[2],h-textMargin[1]-textMargin[3]],model.snapshot?.nativeFont);
      const atlas=model.snapshot?.nativeFont;
      const glyphs=atlas?.faces?.[face+fs]?.glyphs;
      const fitsSingleLine=yes(p.multiline) && glyphs && !/[\r\n]/.test(plain(text)) &&
        Array.from(plain(text)).reduce((width,ch)=>width+(glyphs[ch]?.[4]??Infinity),0)
          <= (w-textMargin[0]-textMargin[2])*atlas.scale;
      if (!yes(p.multiline) || (fitsSingleLine && !label.style.backgroundImage))
        paintSampledText(label,plain(text),face,fs,rgba,
                         p.preview_text_icon?'right':align,p.preview_text_link,atlas);
      const ink=matchesPlacement && placement.ink;
      if (ink && placement.text===plain(text)) {
        const image=label.querySelector('img');
        if(image)image.style.translate=ink[0]+'px '+ink[1]+'px';
      }
      el.append(label);
    }
    rows.push({id:n.id,alias:n.alias,kind:n.kind,name:n.name,box:[x,y,w,h],source:n.origin});
    const inner=[m[0],m[1],Math.max(0,w-m[0]-m[2]),Math.max(0,h-m[1]-m[3])];
    const kids=n.children.filter(c=>visible(c,props(c,vals))),normal=kids.filter(c=>!decoration(c));
    for(const child of kids.filter(decoration))arrange(child,[0,0,w,h],el,vals,current,false,null,text);
    if(['scrollarea','scrollbox'].includes(n.kind)) {
      const clip=document.createElement('div');Object.assign(clip.style,{position:'absolute',left:inner[0]+'px',top:inner[1]+'px',width:inner[2]+'px',height:inner[3]+'px',overflowX:'hidden',overflowY:'auto'});
      clip.dataset.scrollViewport=n.id;el.append(clip);
      // Focusing an oversized title row can scroll a hidden CSS axis. CK3's
      // vertical viewport keeps its left inset while selecting that same row.
      clip.addEventListener('scroll',()=>{
        if(clip.scrollLeft!==0)clip.scrollLeft=0;
      },{passive:true});
      for(const child of normal) {
        const size=measure(child,inner.slice(2),vals,text);
        arrange(child,[0,0,inner[2],Math.max(inner[3],size[1])],clip,vals,current,false,null,text);
      }
      // Calibrate the scissor and track together without shifting the registered rows.
      const origin = matchesPlacement && placement.scrollOrigin;
      if (origin && Number.isFinite(origin.y) && Math.abs(origin.y) < inner[3] &&
          Array.from(clip.children).some(node => node.dataset.kind === 'scrollwidget' &&
            parseFloat(node.style.height) === origin.contentHeight)) {
        el.style.translate = '0 ' + origin.y + 'px';
        for (const node of clip.children) node.style.translate = '0 ' + (-origin.y) + 'px';
      }
      return;
    }
    if(!flow(n)) {for(const child of normal)arrange(child,inner,el,vals,current,false,null,text);return;}
    const grid=fixedGrid(n,p);
    if(grid) {
      normal.forEach((child,i)=>{
        const size=measure(child,inner.slice(2),vals,text);
        arrange(child,[inner[0]+(i%grid.columns)*grid.dx,inner[1]+Math.floor(i/grid.columns)*grid.dy,...size],el,vals,current,true,size,text);
      });
      return;
    }
    const a=axisOf(n,p),b=1-a;
    let gap=number(p.spacing);
    const sizes=allocateFlow(normal,normal.map(c=>measure(c,inner.slice(2),vals,text)),inner.slice(2),vals,a,gap);
    // A lone wrapped grid sits in a centered cell group inside its horizontal layout.
    let cursor=0;
    const nativeSpacing=model.snapshot?.flowDistribution==='even';
    if (nativeSpacing) {
      if ((n.kind==='hbox' || n.kind==='vbox') && !p.layoutdistribution && normal.length) {
        const occupied=sizes.reduce((total,size)=>total+size[a],0)+gap*(normal.length-1);
        const extra=Math.max(0,(inner[a+2]-occupied)/(normal.length+(a===0?0:1)));
        cursor=a===0?extra/2:extra;
        gap+=extra;
      }
    } else {
      const fixedColumn=n.kind==='vbox' && p.minimumsize?.[0]!=null &&
        number(p.minimumsize[0])>0 && p.minimumsize[0]===p.maximumsize?.[0];
      if(fixedColumn && p.layoutpolicy_vertical==='expanding' && p.layoutdistribution==null &&
         normal.length && !normal.some(child=>flexible(child,props(child,vals),1))) {
        const occupied=sizes.reduce((total,size)=>total+size[1],0)+gap*(normal.length-1);
        cursor=Math.max(0,(inner[3]-occupied)/2);
      }
    }
    if(n.kind==='hbox' && normal.length===1) {
      const child=normal[0], cp=props(child,vals), grid=fixedGrid(child,cp);
      if(grid && cp.layoutposition==null) {
        const cells=child.children.filter(c=>!decoration(c) && visible(c,props(c,vals))).length;
        const used=Math.max(sizes[0][0],Math.min(cells,grid.columns)*grid.dx);
        cursor=Math.max(0,(inner[2]-used)/2);
      }
    }
    const observed = observedFlow(n, normal, sizes, inner, a);
    for(let i=0;i<normal.length;i++) {
      const child=normal[i],cp=props(child,vals),size=sizes[i].slice();
      if (observed) {
        cursor = observed[i].start;
        size[a] = observed[i].extent;
      }
      const centeredColumnItem = n.kind === 'vbox' && (singleLine(child) && yes(cp.autoresize) || child.kind === 'hbox');
      const defaultPosition = nativeSpacing && n.kind==='hbox' ? 'vcenter' : (centeredColumnItem || (nativeSpacing && n.kind==='vbox' && child.kind==='vbox')) ? 'hcenter' : '';
      const cross=factor(cp.layoutposition ?? defaultPosition,b)*(inner[b+2]-size[b]);
      const r=[inner[0]+(a===0?cursor:cross),inner[1]+(a===1?cursor:cross),...size];
      arrange(child,r,el,vals,current,true,size,text);cursor+=size[a]+gap;
    }
  }
  // Optional same-source native measurements for otherwise ambiguous flow allocation.
  function observedFlow(node, children, sizes, inner, axis) {
    const sample = model.snapshot?.flowSamples?.[node.id];
    if (!sample || sample.source !== model.source_sha256 || sample.axis !== axis ||
        sample.width !== inner[2] || sample.height !== inner[3] ||
        !Array.isArray(sample.slots) || sample.slots.length !== children.length) return null;

    let previousEnd = 0;
    for (const [index, slot] of sample.slots.entries()) {
      if (!slot || children[index].id !== node.id + '/' + slot.child ||
          sizes[index][axis] !== slot.measuredSize ||
          !Number.isFinite(slot.start) || !Number.isFinite(slot.extent) ||
          slot.start < previousEnd || slot.extent <= 0) return null;
      previousEnd = slot.start + slot.extent;
      if (previousEnd > inner[axis + 2]) return null;
    }
    return sample.slots;
  }
  function collect(n) {
    if(n.conditional_unknown) {
      const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=true;
      input.onchange=()=>window.refreshWholeLayout(values,selected);choices.set(n.id,input);label.append(input,document.createTextNode(n.name));
      document.getElementById('gc-conditions').append(label);
    }
    n.children.forEach(collect);
  }
  if(!reader)collect(model.tree);
  if(!reader)document.getElementById('gc-warnings').textContent=model.issues.length+' 项条件、资源或引擎差异待核；状态来源：'+model.snapshot_basis;
  window.refreshWholeLayout=(vals,current,output=scene)=>{
    propCache=new WeakMap();measureCache=new WeakMap();rows=[];
    const size=measure(model.tree,model.viewport,vals),p=props(model.tree,vals);
    if(p.size?.[0]===0||!size[0])size[0]=model.viewport[0];
    size[0]=Math.max(1,size[0]);size[1]=Math.max(1,size[1]);
    const zoom=reader?1:Number(document.getElementById('gc-zoom').value);
    output.style.width=size[0]+'px';output.style.height=size[1]+'px';output.style.transformOrigin='0 0';output.style.transform='scale('+zoom+')';
    if(!reader){const sizer=document.getElementById('gc-sizer');sizer.style.width=size[0]*zoom+'px';sizer.style.height=size[1]*zoom+'px';}
    output.replaceChildren();arrange(model.tree,[0,0,...size],output,vals,current,false,size,'',true);
    window.__GC_NATIVE_SCENE__={model,rows,size,sourceSha:model.source_sha256||document.body.dataset.previewSha256||M.base_sha256};
    document.body.dataset.nativeSceneReady='1';
  };
  if(reader) {
    reader.paintNativeLabel=(element,text,size,color)=>paintSampledText(element,text,'Medium',size,color,'center',false,model.snapshot?.nativeFont);
    reader.mounted=reader.start(window.refreshWholeLayout);return;
  }
  for(const id of ['gc-zoom','gc-origin'])document.getElementById(id).onchange=()=>window.refreshWholeLayout(values,selected);
  Promise.all(Object.entries(D.assets).filter(([,a])=>a.preview_png_base64).map(([name,a])=>new Promise(resolve=>{
    const img=new Image();img.onload=()=>{bitmaps.set(name,img);resolve()};img.onerror=resolve;img.src='data:image/png;base64,'+a.preview_png_base64;
  }))).then(()=>document.fonts.ready).then(()=>{document.body.dataset.nativeAssetsReady='1';window.refreshWholeLayout(values,selected);});
})();
