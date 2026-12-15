/* Interactive reader for a resolved CK3 window. No mod-specific commands. */
(() => {
  const data = window.GC_PREVIEW;
  const scene = document.getElementById('gc-scene');
  const viewport = document.getElementById('viewport');
  const notice = document.getElementById('notice');
  const source = document.getElementById('source');
  const back = document.getElementById('back');
  const nodes = new Map();
  const variables = new Map();
  const decoded = new Map();
  const deliveries = new Map();
  const work = new Set();
  const fields = new Map();
  const recent = new Map();
  const scrollPositions = new Map();
  const values = new Map(Object.entries(data.interaction?.values ?? {}));
  let attributes = data.save?.attributes;
  let saveFields = data.save ? ck3Bindings(data.save, data.saveView) : {};
  function skillHint(node) {
    const binding = node.props.raw_text ?? node.props.text;
    if (!attributes || typeof binding !== 'string') return null;
    const match = binding.match(/^\[Save\.(Player|Spouse)\.(\w+)\]$/);
    if (!match) return null;
    const stats = attributes[match[1].toLowerCase()];
    const item = stats?.parts.find(part => part.name === match[2]);
    if (!item) return null;
    const names = {Diplomacy:'外交', Martial:'军事', Stewardship:'管理', Intrigue:'谋略', Learning:'学识', Prowess:'勇武'};
    const kinds = {trait:'特质',track:'特质等级',age:'年龄',site:'显赫圣地',spouse:'配偶协助',modifier:'人物修正',focus:'重心',perk:'技能'};
    const lines = [saveFields['Save.' + match[1] + '.Label'] + ' · ' + names[item.name] + '　' + item.total,
                   '基础值　' + item.base];
    for (const {kind,key,amount,skill} of item.modifiers) {
      const label = data.saveView.traitNames?.[key] ?? data.saveView.ruleNames?.[key] ?? key;
      const source = kind === 'spouse' ? '配偶协助（' + names[item.name] + ' ' + skill + '）'
        : kind === 'age' ? '年龄' : kinds[kind] + ' · ' + label;
      lines.push(source + '　' + (amount > 0 ? '+' : '') + amount);
    }
    if (stats.unresolved.length) lines.push('有未解析的特质或经验，结果待核。');
    return lines.join('\n');
  }
  function display(value) {
    return value == null ? '—' : String(value);
  }
  const grouped = data.interaction && parent !== window && window.name === 'gc-linked-window';
  const hint = document.createElement('div');
  hint.setAttribute('role', 'tooltip');
  hint.hidden = true;
  Object.assign(hint.style, {position:'fixed', pointerEvents:'none', zIndex:1000, maxWidth:'min(360px, 95vw)',
    whiteSpace:'pre-wrap', background:'#191d22', color:'#f4e7c5', padding:'8px 12px', border:'1px solid #87724e'});
  document.body.append(hint);
  let hintTimer;
  function hideHint() {
    clearTimeout(hintTimer);hintTimer=0;
    hint.hidden = true;
  }
  let locationXY=null,hoverOwner=null;
  function probeHover(event){
    if(event)locationXY=[event.clientX,event.clientY];
    if(!locationXY)return;
    const [x,y]=locationXY;
    const el=document.elementFromPoint(x,y)?.closest('[data-hint]');
    if(!el||!scene.contains(el)){hoverOwner=null;hideHint();return}
    if(hoverOwner===el&&(!hint.hidden||hintTimer))return;
    hideHint();hoverOwner=el;
    hintTimer=setTimeout(()=>{
      hintTimer=0;
      if(!el.isConnected||!locationXY||document.elementFromPoint(...locationXY)?.closest('[data-hint]')!==el)return;
      hint.textContent=el.getAttribute('aria-description');hint.hidden=false;
      hint.style.maxWidth=hint.textContent.length>160?'min(620px,94vw)':'min(360px,95vw)';
      hint.style.fontSize='';if(hint.offsetHeight>innerHeight-8)hint.style.fontSize='14px';
      if(hint.offsetHeight>innerHeight-8)hint.style.fontSize='12px';
      hint.style.left=Math.max(0,Math.min(locationXY[0]+12,innerWidth-hint.offsetWidth))+'px';
      hint.style.top=Math.max(0,Math.min(locationXY[1]+18,innerHeight-hint.offsetHeight))+'px';
    },265);
  }
  scene.addEventListener('pointerover',probeHover);
  scene.addEventListener('pointermove',e=>{if(!e.buttons)probeHover(e)});
  scene.addEventListener('pointerleave',()=>{locationXY=hoverOwner=null;hideHint()});
  scene.addEventListener('scroll',()=>{hideHint();hoverOwner=null;requestAnimationFrame(()=>probeHover(null))},true);
  window.addEventListener('blur', hideHint);
  const history = [];
  let active = null, redraw, initial;
  const keyOf = vars => JSON.stringify([...vars].sort(([a],[b])=>a.localeCompare(b)));
  function scan(node) {
    nodes.set(node.id,node);
    node.children.forEach(scan);
    node.layers.forEach(scan);
  }
  scan(data.model.tree);

  function apply(call) {
    if (!call) return;
    const [op,name,value] = call;
    if (op === 'Set') variables.set(name,value);
    else if (op === 'Clear' || variables.has(name)) variables.delete(name);
    else if (op === 'Toggle') variables.set(name,'yes');
  }
  function predicate(rule) {
    if (!Array.isArray(rule)) return rule;
    const [op,...args] = rule;
    if (op === 'Exists') return variables.has(args[0]);
    if (op === 'HasValue') return variables.get(args[0]) === args[1];
    const values = args.map(predicate);
    if (op === 'Not') return values[0] == null ? null : !values[0];
    const conjunction = op === 'And' || op === 'Nand';
    let result = values.includes(!conjunction) ? !conjunction : values.includes(null) ? null : conjunction;
    return result == null ? null : (op === 'Nand' || op === 'Nor' ? !result : result);
  }
  function applyConditions(node,props) {
    const expression = node.props.raw_text ?? node.props.text;
    if (data.save && typeof expression === 'string' && expression.startsWith('[') && expression.endsWith(']')) {
      const key = expression.slice(1,-1);
      if (Object.hasOwn(saveFields, key)) props.raw_text = display(saveFields[key]);
    }
    if (node.readout) props.raw_text = display(values.get(node.readout));
    for (const [key,rule] of Object.entries(node.conditions)) {
      const value = predicate(rule);
      if (value != null) props[key] = value;
    }
  }
  function initialize(node) {
    const props = {...node.props};applyConditions(node,props);
    if ([false,'no','false'].includes(props.visible)) return;
    node.on_show.forEach(apply);
    node.children.forEach(initialize);
  }
  // Explicitly supplied initial variables take precedence over _show defaults.
  initialize(data.model.tree);
  for (const [name,value] of Object.entries(data.variables)) {
    if(value==null)variables.delete(name);else variables.set(name,value);
  }
  initial = new Map(variables);


  function receive(){}
  function imageFor(key){
   if(!decoded.has(key))decoded.set(key,new Promise((ok,bad)=>{
    const image=new Image();
    image.onload=()=>ok(image);
    image.onerror=()=>bad(Error('无法解码材质 '+key));
    image.src=window.SSYXBook.url(key);
   }));
   return decoded.get(key)
  }
  function paint(owner,key,layers,bitmaps,draw) {
    // The slot follows its material when a newly revealed branch is mounted
    // while a source texture is still decoding.
    const slot=document.createElement('span');slot.className='paint';slot.dataset.material=key;
    owner.append(slot);
    if(liveMaterials?.has(key)){slot.__sourceSlot=liveMaterials.get(key);return}
    const hash=window.GC_PAINT[key];
    if(hash) {
      const img=new Image();img.alt='';img.className='paint';img.src=window.SSYXBook.url(hash);
      slot.append(img);return;
    }
    const missing=[...new Set(layers.map(p=>p.texture))].filter(t=>data.assets[t]&&!bitmaps.has(t));
    if(!missing.length){draw(slot);return}
    const pending=Promise.all(missing.map(async t=>bitmaps.set(t,await imageFor(data.assets[t])))).then(()=>draw(slot));
    work.add(pending);
    pending.then(()=>work.delete(pending),e=>{work.delete(pending);notice.textContent=e.message;console.error(e)});
  }
  async function settled() {
    await Promise.all([...work]);
    await Promise.all([...scene.querySelectorAll('img')].map(img=>img.decode()));
    await new Promise(resolve=>{const t=setTimeout(resolve,80);requestAnimationFrame(()=>{clearTimeout(t);resolve()})});
  }
  function fit() {
    const width=parseFloat(scene.style.width),height=parseFloat(scene.style.height);
    if(!width||!height)return;
    const scale=Math.min(1,viewport.clientWidth/width,viewport.clientHeight/height);
    scene.style.transform='scale('+scale+')';
    scene.style.left=(viewport.clientWidth-width*scale)/2+'px';
    scene.style.top=(viewport.clientHeight-height*scale)/2+'px';
  }
  new ResizeObserver(fit).observe(viewport);
  function decorate(root) {
    for (const el of root.querySelectorAll('[data-instance]')) {
      const node=nodes.get(el.dataset.instance);
      if(!node)continue;
      const description = node.hint || skillHint(node);
      if (description) {
        el.dataset.hint = '1';
        el.style.pointerEvents = 'auto';
        el.setAttribute('aria-description', description);
      }
      if(node.commands.length) {
        const props={...node.props};applyConditions(node,props);
        el.dataset.action='1';el.setAttribute('role','button');
        const disabled=[false,'no','false'].includes(props.enabled);
        el.setAttribute('aria-disabled',String(disabled));el.tabIndex=disabled?-1:0;
        el.setAttribute('aria-label',node.readout ? display(values.get(node.readout)) : el.textContent.trim() || node.text || node.name);
        if(node.conditions.down)el.setAttribute('aria-pressed',String(Boolean(predicate(node.conditions.down))));
      }
      if(node.kind==='editbox') {
        const input=document.createElement('input');input.className='entry';input.dataset.field=node.id;
        input.setAttribute('aria-label',node.name);input.value=fields.get(node.id)??node.text??'';
        el.append(input);
      }
    }
    for(const box of root.querySelectorAll('[data-scroll-viewport]')){box.tabIndex=0;box.setAttribute('role','region')}
  }
  function childKey(el) {
    if(el.hasAttribute('data-instance'))return 'gui:'+el.dataset.instance;
    if(el.hasAttribute('data-scroll-viewport'))return 'scroll:'+el.dataset.scrollViewport;
    if(el.hasAttribute('data-material'))return 'paint:'+el.dataset.material;
    return el.tagName+':'+el.className;
  }
  function exchangeAttributes(left,right) {
    for(const name of new Set([...left.getAttributeNames(),...right.getAttributeNames()])) {
      const a=left.getAttribute(name),b=right.getAttribute(name);
      if(a===b)continue;
      if(b===null)left.removeAttribute(name);else left.setAttribute(name,b);
      if(a===null)right.removeAttribute(name);else right.setAttribute(name,a);
    }
  }
  function order(parent,children) {
    children.forEach((child,i)=>{
      if(parent.children[i]!==child)parent.insertBefore(child,parent.children[i]||null);
    });
  }
  // Prepare off-tree. Keep the visible model, events and bitmaps live until the
  // replacement has decoded all new materials. Reuse the reader's keyed exchange.
  let liveMaterials=null;
  async function changeTree(tree,stillCurrent,afterCommit) {
    const oldScene=window.__GC_NATIVE_SCENE__,oldTree=data.model.tree;
    const output=document.createElement('div');
    let layout;
    liveMaterials=new Map();
    for(const slot of scene.querySelectorAll('[data-material]')){
      if(slot.childElementCount)liveMaterials.set(slot.dataset.material,slot);
    }
    try {
      data.model.tree=tree;
      redraw(data.values,null,output);
      layout=window.__GC_NATIVE_SCENE__;
    } finally {
      liveMaterials=null;
      data.model.tree=oldTree;
      window.__GC_NATIVE_SCENE__=oldScene;
    }
    await Promise.all([...work]);
    await Promise.all(Array.from(output.querySelectorAll('img'),im=>im.decode()));
    if(!stillCurrent())return false;
    // Everything below is synchronous. No paint can occur between removal and insertion.
    nodes.clear();scan(tree);decorate(output);hideHint();
    data.model.tree=tree;window.__GC_NATIVE_SCENE__=layout;
    recent.clear();
    exchangeChildren(scene,output);
    for(const slot of scene.querySelectorAll('[data-material]')) {
      if(slot.__sourceSlot && slot.__sourceSlot!==slot){
        slot.replaceChildren(...slot.__sourceSlot.childNodes);
        delete slot.__sourceSlot;
      }
    }
    scene.style.width=layout.size[0]+'px';scene.style.height=layout.size[1]+'px';
    fit();afterCommit();return true;
  }


  function exchangeChildren(live,next) {
    const current=[...live.children].filter(el=>!el.classList.contains('ck-vrail')),target=[...next.children];
    const oldByKey=new Map(current.map(el=>[childKey(el),el]));
    const newByKey=new Map(target.map(el=>[childKey(el),el]));
    for(const [key,el] of newByKey){
      const retained=oldByKey.get(key);
      if(!retained||el.hasAttribute('data-material'))continue;
      exchangeAttributes(retained,el);
      if(el.classList.contains('gc-native-text')){
        // A sampled label may switch between live DOM text and an image of
        // its exact game glyphs when the user changes the save or selected tab.
        if (retained.childElementCount || el.childElementCount) {
          const previous=Array.from(retained.childNodes);
          retained.replaceChildren(...Array.from(el.childNodes));
          el.replaceChildren(...previous);
        } else if (retained.textContent!==el.textContent) {
          const previous=retained.textContent;
          retained.textContent=el.textContent;
          el.textContent=previous;
        }
      }else if(retained.children.length||el.children.length){exchangeChildren(retained,el)}
    }
    // Move only entering/leaving branches. The window, shared controls and
    // scroll containers stay connected; their focus and scroll position survive.
    const wanted=new Set(target.map(childKey));
    for(const child of current)if(!wanted.has(childKey(child)))next.append(child);
    order(live,target.map(el=>oldByKey.get(childKey(el))||el));
    order(next,current.map(el=>newByKey.get(childKey(el))||el));
  }
  function render() {
    const key=keyOf(variables);
    if(active===key)return false;
    for (const box of scene.querySelectorAll('[data-scroll-viewport]')) {
      scrollPositions.set(box.dataset.scrollViewport, box.scrollTop);
    }
    let next=recent.get(key);
    if(next){recent.delete(key)}
    else{
      const root=document.createElement('div');
      const previous=window.__GC_NATIVE_SCENE__;
      redraw(data.values,null,root);decorate(root);
      next={root,native:window.__GC_NATIVE_SCENE__};
      window.__GC_NATIVE_SCENE__=previous;
    }
    const old=window.__GC_NATIVE_SCENE__;
    exchangeChildren(scene,next.root);
    if (!scene.querySelector('[data-hint]:hover')) hideHint();
    for (const box of scene.querySelectorAll('[data-scroll-viewport]')) {
      const saved = scrollPositions.get(box.dataset.scrollViewport);
      if (saved !== undefined) box.scrollTop = saved;
    }
    if(active!==null)recent.set(active,{root:next.root,native:old});
    window.__GC_NATIVE_SCENE__=next.native;
    const [width,height]=next.native.size;
    scene.style.width=width+'px';scene.style.height=height+'px';
    for(const input of scene.querySelectorAll('input[data-field]')){
      if(fields.has(input.dataset.field)&&input.value!==fields.get(input.dataset.field))input.value=fields.get(input.dataset.field);
    }
    while(recent.size>2)recent.delete(recent.keys().next().value);
    active=key;fit();return true;
  }
  function restore(entries) {
    variables.clear();for(const [name,value] of entries)variables.set(name,value);
  }
  function updateValues(next) {
    for (const [key, value] of next) values.set(key, value);
    if (data.save && data.saveView?.skillRules) {
      attributes = calculateCK3Skills(data.save, data.saveView.skillRules, values);
      saveFields = ck3Bindings(data.save, data.saveView, attributes);
      hideHint();
    }
    // Cached trees contain old text. Navigation history only owns GUI variables.
    recent.clear();
    active = null;
  }
  function handle(el, button = 'left') {
    if (!el || el.getAttribute('aria-disabled') === 'true') return;
    const node = nodes.get(el.dataset.instance);
    const commands = node.commands.filter(cmd => (cmd.button ?? 'left') === button);
    if (!commands.length) return;
    const before = new Map(variables);
    const next = new Map(values);
    const changed = new Set();
    for (const cmd of commands) {
      apply(cmd.local);
      for (const change of cmd.changes ?? []) {
        if (change.ifVariable && !variables.has(change.ifVariable)) continue;
        const operand = change.set ?? change.add ?? change.subtract;
        const amount = typeof operand === 'string' ? next.get(operand) : operand;
        const old = next.get(change.target);
        if (!Number.isSafeInteger(old) || !Number.isSafeInteger(amount)) {
          restore(before);
          notice.textContent = '当前存档缺少操作所需的数值。';
          return;
        }
        const result = 'set' in change ? amount : old + ('add' in change ? amount : -amount);
        if (!Number.isSafeInteger(result)) {
          restore(before);
          notice.textContent = '超出离线整数范围，本次操作已取消。';
          return;
        }
        const baseSkill = /^Save\.(Player|Spouse)\.Base(Diplomacy|Martial|Stewardship|Intrigue|Learning|Prowess)$/.test(change.target);
        next.set(change.target, baseSkill && attributes ? Math.max(0, Math.min(100, result)) : result);
        changed.add(change.target);
      }
    }
    if (changed.size) updateValues(next);
    if (keyOf(before) !== keyOf(variables)) {
      history.push(before);
      back.disabled = false;
    }
    render();
    source.textContent = commands.map(c => c.source+' · '+c.line+'　'+c.text).join('\n');
    const feedback = [];
    if (commands.some(c => c.changes)) feedback.push(changed.size ? '离线预览已更新 '+changed.size+' 项。' : '离线预览没有匹配的目标。');
    if (commands.some(c => !c.local && !c.changes)) feedback.push('此操作含未模拟的 CK3 引擎命令，可在“控件来源”查看。');
    notice.textContent = feedback.join(' ') || el.getAttribute('aria-label');
    const detail = {instance:node.id, button, commands};
    window.dispatchEvent(new CustomEvent('guanchuang-action', {detail}));
    if (parent !== window) {
      if (grouped && changed.size) parent.postMessage({type:'guanchuang-values', values:[...values]}, '*');
      parent.postMessage({type:'guanchuang-action', detail}, '*');
    }
  }
  scene.addEventListener('click',e=>{if(!e.target.closest('input'))handle(e.target.closest('[data-action]'))});
  scene.addEventListener('contextmenu', event => {
    if (event.target.closest('input')) return;
    const el = event.target.closest('[data-action]');
    if (!el || !nodes.get(el.dataset.instance).commands.some(cmd => cmd.button === 'right')) return;
    event.preventDefault();
    handle(el, 'right');
  });
  scene.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-action]')){e.preventDefault();handle(e.target)}
  });
  const glyphs=new Set(data.glyphs);
  scene.addEventListener('input',e=>{
    const input=e.target;if(!input.matches('input[data-field]'))return;
    fields.set(input.dataset.field,input.value);
    if(!document.querySelector('#full-font') && [...input.value].some(ch=>ch.codePointAt(0)>126&&!glyphs.has(ch)) && document.getElementById('preview-font')){
      const link=document.createElement('link');link.id='full-font';link.rel='stylesheet';link.href=document.body.dataset.fullFont;document.head.append(link);
    }
  });
  back.onclick=()=>{if(history.length){restore(history.pop());render();back.disabled=!history.length;notice.textContent='已返回。'}};
  function installSaveTools() {
    const header = document.querySelector('header');
    header.style.flexWrap = 'wrap';
    if (data.saveView.title) header.querySelector('strong').textContent = data.saveView.title;
    const summary = document.createElement('button');
    const dialog = document.createElement('dialog');
    const body = document.createElement('pre');
    const close = document.createElement('button');
    close.textContent = '关闭';
    close.onclick = () => dialog.close();
    Object.assign(dialog.style, {background:'#202723', color:'#eee5ce', border:'1px solid #87724e',
      maxWidth:'min(700px,90vw)', font:'inherit'});
    Object.assign(body.style, {font:'inherit', lineHeight:1.7, whiteSpace:'pre-wrap', overflowWrap:'anywhere'});
    dialog.append(body, close);
    document.body.append(dialog);
    summary.id = 'save-info';
    function refreshSummary() {
      const save = data.save;
      summary.textContent = save.date + ' · 存档数据';
      const lines = [save.playerName, 'CK3 ' + save.version + '　' + save.date];
      for (const [role, label, person] of [['Player','主控',save.player],['Spouse','主要配偶',save.spouse]]) {
        lines.push('');
        if (!person) {
          lines.push(label + '　未记录');
          continue;
        }
        lines.push(label + '　' + display(saveFields['Save.'+role+'.Label']) + '　#' + person.id + '　年龄 ' + display(person.age));
        lines.push('基础能力　' + (person.skills?.join(' / ') ?? '—'));
        const computed = save.attributes?.[role.toLowerCase()];
        if (computed) lines.push('计算能力　' + computed.parts.map(part => part.total).join(' / '));
        lines.push('金币 ' + display(person.gold) + '　威望 ' + display(person.prestige) + '　虔诚 ' + display(person.piety));
        lines.push('特质　' + display(saveFields['Save.'+role+'.Traits']));
      }
      lines.push('', '— 表示存档缺少该字段。此处显示读档原值。', 'SHA-256　' + save.sha256);
      body.textContent = lines.join('\n');
    }
    refreshSummary();
    summary.onclick = () => dialog.showModal();
    header.querySelector('#back').before(summary);
    if (!data.saveView.rebindText || parent !== window) return;
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.ck3';
    picker.hidden = true;
    picker.id = 'save-file';
    const choose = document.createElement('button');
    choose.id = 'save-open';
    choose.textContent = '载入存档';
    choose.onclick = () => picker.click();
    summary.after(choose, picker);
    picker.onchange = async () => {
      const file = picker.files[0];
      if (!file) return;
      picker.value = '';
      choose.disabled = true;
      notice.textContent = '正在读取 ' + file.name + '…';
      scene.inert = true;
      try {
        const loaded = await loadLocalCK3(file, data.saveView);
        const next = new Map(Object.entries(data.interaction?.values ?? {}));
        for (const key of next.keys()) {
          if (!Object.hasOwn(loaded.bindings, key)) continue;
          const value = loaded.bindings[key];
          if (value != null && !Number.isSafeInteger(value)) throw Error('操作字段要求整数：' + key);
          next.set(key, value);
        }
        data.save = loaded.save;
        saveFields = loaded.bindings;
        updateValues(next);
        history.length = 0;
        fields.clear();
        scrollPositions.clear();
        scene.replaceChildren();
        restore(initial);
        back.disabled = true;
        source.textContent = '';
        refreshSummary();
        render();
        await settled();
        notice.textContent = '已载入 ' + file.name + ' · ' + data.save.date + '，离线操作已重置。';
      } catch (error) {
        notice.textContent = '读档失败：' + error.message;
      } finally {
        scene.inert = false;
        choose.disabled = false;
      }
    };
  }
  async function start(layout) {
    if (grouped) {
      await new Promise(resolve => {
        window.addEventListener('message', event => {
          if (event.source !== parent || event.data?.type !== 'guanchuang-sync') return;
          if (event.data.values) {
            const next = new Map(event.data.values);
            if (next.size !== values.size || [...values.keys()].some(k =>
              !Number.isSafeInteger(next.get(k)) && !(values.get(k) === null && next.get(k) === null))) return;
            updateValues(next);
            if (redraw) render();
          }
          resolve();
        });
        parent.postMessage({type:'guanchuang-request'}, '*');
      });
    }
    if (data.save) installSaveTools();
    redraw=layout;await document.fonts.load('15px GuanchuangLayoutFont');await document.fonts.ready;
    render();await settled();notice.textContent=data.interaction?'离线预览，数值按快照中声明的规则变化。':'可直接操作窗口中的控件。';document.body.dataset.ready='1';
  }
  function warmTargets(limit) {
    const seen=new Set(),ids=[];
    for(const el of scene.querySelectorAll('[data-action]')){
      const node=nodes.get(el.dataset.instance);
      if(!node.commands.some(c=>c.local && c.button !== 'right'))continue;
      const sig=JSON.stringify(node.commands.map(c=>c.local));if(seen.has(sig))continue;
      seen.add(sig);ids.push(node.id);if(ids.length>=limit)break;
    }
    return ids;
  }
  async function warm(id) {
    restore(initial);for(const cmd of nodes.get(id).commands)if(cmd.button !== 'right')apply(cmd.local);render();await settled();
  }
  window.GuanchuangReader={changeTree,model:data.model,applyConditions,paint,receive,start,settled,warmTargets,warm};
})();