/* CP17 R18: source-owned native controls + reversible example state, never calls CK3. */
const row=n=>decodeURIComponent((typeof n==='string'?n:n.id).match(/\/row:([^/]+)/)?.[1]||'');
const packs=new Map();
function pack(name){
 if(!packs.has(name))packs.set(name,window.SSYXBook.load(name));
 return packs.get(name)
}
async function drawAll(root,S,D,C){
 const m=S.all12,key=m.page;
 const nodes=x=>[x,...x.children.flatMap(nodes)], kids=x=>x.children, find=(x,name)=>nodes(x).find(n=>n.name===name);
 const on=(n,x)=>{if(n)n.props.visible=!!x;return n};
 const text=(n,t)=>{if(n){n.text=n.props.raw_text=n.props.text=String(t);for(const c of kids(n))if(c.name==='buttonText')c.text=c.props.raw_text=c.props.text=String(t)}return n};
 const tip=(n,t)=>{if(n&&t)n.hint=n.props.tooltip=t;return n};
 const select=(n,v)=>{n.props.down=!!v;for(const c of kids(n))if(c.props.texture?.endsWith('button_standard_current.dds'))on(c,v);return n};
 const command=(n,op,k='',title='',able=true)=>{
  if(!n)return;n.previewAction=[op,String(k)];n.props.enabled=!!able;n.hint='';if(title)tip(n,title);return n
 };
 const copy=(n,id)=>{let x=structuredClone(n),old=x.id;for(const z of nodes(x)){z.id=id+z.id.slice(old.length);for(const a of z.layers||[])if(a.id?.startsWith(old))a.id=id+a.id.slice(old.length)}return x};
 const area=(n,txt,w)=>{text(n,txt);const f=+n.props.fontsize||16,lines=txt.split('\n').reduce((a,b)=>a+Math.max(1,Math.ceil(b.length*f/Math.max(30,w-10))),0);
 n.props.size=[String(w),String(Math.ceil(lines*f*1.3)+7)];n.props.align='left|top';n.props.autoresize='yes';n.props.multiline=true};
 const rowList=(x,items,decorate)=>{
  const list=nodes(x).find(u=>u.children.some(c=>c.id.endsWith('/row:seed/0')));
  if(!list)throw Error('缺少原生列表 '+x.id);
  const proto=list.children.find(c=>c.id.endsWith('/row:seed/0'));
  list.children=items.map((k,i)=>{const item=copy(proto,proto.id.replace('/row:seed/','/row:'+k+'/'));decorate(item,k,i);return item});
  return list
 };
 const main=root.children[4].children;
 const titles=['地产建设','庄园建设','市场供需','商会','共和国法'];
 for(const [i,p]of pagesA.entries()){
  const active=key===p,tab=main[5+i];
  select(tab,active);command(tab,'tab',p,'切换到'+titles[i]);
  on(main[10+i],active);on(main[15+i],active);
  if(i&&active)text(main[15+i],D.quickNotes[p]);
 }
 command(main[1],'capital','','返回威尼斯主地产');command(main[2],'mine','home','雅典 · 我的住所');command(main[3],'mine','market','威尼斯 · 我的市场');command(main[4],'popup','record','最近的研学操作');
 function menu15(){
  const k=m.page;if(!labels14[k])return;
  const rows=personal14(C,D,S,m),id=k==='land'?S.place:m[k];
  const ctl=which=>find(root,'ssyx25_'+k+'_'+which);
  const label=labels14[k],curr=rows.find(x=>x[0]===id);
  const other=k==='land'?C.places[id].name:k==='market'?D.markets[id].name:D.homes[id].name.split(' · ')[0];
  const title=curr?curr[1]:other;
  const desc=([v,name,full])=>k==='land'?full.split(' · ')[1]:k==='market'?D.markets[v].region:D.homes[v].name.split(' · ')[1]+' #'+v;
  text(ctl('list'),label+' ('+rows.length+')');tip(ctl('list'),'共 '+rows.length+' 项'+(many14?' · 演示分组':''));
  const field=ctl('toggle'),suffix=curr?desc(curr):k==='land'?(S.holding?C.holdings[S.holding].label:'空地产'):k==='market'?D.markets[id].region:D.homes[id].name.split(' · ')[1]+' #'+id;
  text(find(field,'ssyx26_'+k+'_caption'),title+(title===suffix?'':'　·　'+suffix));
  command(field,'dropdown',k,'');
  const button=find(root,'ssyx27_'+k+'_expand');text(button,'展开');command(button,'expand',k,'');
  const options=ctl('options'),seed=ctl('row');
  options.children=rows.map((r,i)=>{
   const [v,name,full]=r,n=copy(seed,seed.id+'/row:'+v),isCurrent=v===id;
   const meta=find(n,'ssyx25_'+k+'_meta');text(meta,k==='market'?(v===D.myMarket?'首都所在':name===desc(r)?'':desc(r)):desc(r));
   text(n,(isCurrent?'✓  ':'　 ')+name);command(n,'jump',v,full);select(n,isCurrent);n.activeTier=isCurrent;
   return n
  });
 }


 if(key==='land')menu15();
 if(key==='land'&&!m.pop)return root;
 if(key==='market'&&m.back){
  const n=copy(D.returnLand,main[20].id);main[20]=n;command(on(n,true),'return','','回到原地产和所选建筑');
 }else on(main[20],false);
 const panel=key==='land'?main[10]:structuredClone(await pack('all_'+key));
 if(key!=='land')main[10+pagesA.indexOf(key)]=panel;
 const [left,right,win]=kids(panel),L=kids(left),R=kids(right);
 if(key!=='land'){on(win,false);menu15()}
 const code=(x,k)=>nodes(x).find(n=>n.code===k);
 const namePic=(x,path)=>{const ic=kids(x).find(n=>n.name==='icon_flat_standard_gold')||kids(x).find(n=>n.kind==='icon'&&n.props.size?.[0]!=='100%');if(ic&&path)ic.props.texture=path;return ic};
 if(key==='home'){
  const h=initHome(D,m),b=D.rows,mainRow=b[h.main],pr=b[h.parent],live=b[h.now],view=b[h.view],picking=!!h.pick;
  const all=nodes(panel),names=new Map(all.map(x=>[x.name,x])),ui=k=>names.get('h18_'+k);
  const label=(n,s)=>text(n,String(s)),at=(n,x,y,wid,ht)=>{n.props.position=[String(x),String(y)];if(wid!=null)n.props.size=[String(wid),String(ht)];return n};
  const icon=(n,path)=>{on(n,!!path);if(path)n.props.texture=path};
  const full=k=>b[k].name+' '+b[k].level+' 级',info=k=>full(k)+'\n'+b[k].effects+'\n'+b[k].fee;
  const mark=(n,z)=>{select(n,!!z);n.estateSelected=!!z};
  const inside=h.ins[h.parent]||[],opts=picking?match18(D,h):[],has=!picking||opts.length>0;
  const codeSlot=(mode,i)=>mode==='in'?'室内槽位 '+(i+1):'室外地块 '+(i+1);
  const freeIcon='gfx/interface/icons/flat_icons/plus.dds';
  const openSlot=(n,mode,i,desc)=>{
   const available=choicesA(D,h,mode).length>0;
   command(n,'vacant',mode+':'+i,desc+(available?' · 选择建筑':' · 此处已建齐可用类型'),available);
   mark(n,h.pick===mode&&i===h.slot18);
  };
  command(names.get('ssyx17_list_home'),'popup','home','查找全部住所');
  command(ui('refresh'),'refresh18','','重新读取本页，保留住所、选中建筑和等级');
  const showGrid=(kind,items,columns,pitch,apply)=>{
   const rows=ui(kind+'_rows'),row=rows.children[0],base=row.children[0],out=[];
   for(let start=0;start<items.length;start+=columns){
    const node=copy(row,rows.id+'/row:line'+start+'/0');node.children=[];
    items.slice(start,start+columns).forEach((v,col)=>{
     const i=start+col,x=copy(base,node.id+'/button'+i);
     at(x,col*pitch,0);apply(x,v,i);node.children.push(x)
    });out.push(node)
   }
   rows.children=out
  };
  const cardContent=(n,path,top,sub)=>{
   const arr=kids(n);icon(arr.find(x=>x.name.endsWith('_pic')),path);
   label(arr.find(x=>x.name.endsWith('_top')),top);label(arr.find(x=>x.name.endsWith('_sub')),sub)
  };
  const loc=picking?codeSlot(h.pick,h.slot18):'';
  label(ui('title'),picking?loc+' · 选择建筑':!inside.length?'室外地块 '+(h.outs.indexOf(h.parent)+1):pr.name+' · 室内建筑　'+inside.filter(Boolean).length+' / '+inside.length);
  const resetView=h.view!==h.now&&!picking;
  const back=ui('back');label(back,picking?'取消建造':resetView?'返回已建':h.now===h.main?'主楼':live.kind==='internal'?'返回上层':'回到主楼');
  command(back,picking?'cancel18':resetView?'resetView':live.kind==='internal'?'parent':'main','',picking?'放弃本次选择，返回原建筑':resetView?'结束等级预览':'查看所属建筑',picking||resetView||h.now!==h.main);on(back,picking||resetView||h.now!==h.main);
  on(ui('inside'),!picking&&inside.length>0);on(ui('options'),picking&&has);on(ui('search'),picking);
  on(ui('why'),picking?!has:!inside.length);
  label(ui('why'),picking?'没有匹配的建筑，清空名称可恢复候选。':'这座建筑不设室内槽位');
  if(picking){
   command(ui('search'),'input','estate','');label(ui('search'),'');
   at(ui('why'),9,123,430,36);
   showGrid('options',opts,2,208,(n,k,i)=>{
    const z=b[k],paths=D.chains[k].filter(v=>b[v].next.length===0);
    const max=Math.max(...D.chains[k].map(v=>b[v].level));
    const match=(h.query18||'').trim()&&D.chains[k].find(v=>b[v].name.includes(h.query18.trim()));
    cardContent(n,z.icon,z.name,match&&match!==k?'含 '+b[match].name:paths.length>1?paths.length+' 条路线':'最高 '+max+' 级');
    command(n,'opt',k,info(k));mark(n,k===h.now)
   })
  }else if(inside.length){
   const wide=inside.length<=4;
   if(inside.length<=2)ui('inside').props.size[1]='55';
   showGrid('inside',inside,wide?2:3,wide?208:139,(n,v,i)=>{
    if(wide){
     n.props.size[0]='204';
     for(const t of kids(n).filter(x=>x.name.endsWith('_top')||x.name.endsWith('_sub')))t.props.size[0]='156'
    }
    cardContent(n,v?b[v].icon:freeIcon,v?b[v].name:'空位 '+(i+1),v?(i+1)+'号 · '+b[v].level+'级':'选择建筑');
    if(v){command(n,'in',v,codeSlot('in',i)+' · '+info(v));mark(n,h.now===v)}
    else openSlot(n,'in',i,codeSlot('in',i))
   })
  }
  const pickH=Math.max(44,Math.min(132,Math.ceil(opts.length/2)*44));ui('options').props.size[1]=String(pickH);
  const f=ui('detail'),top=picking?88+pickH:inside.length>2?158:inside.length?106:94;at(f,11,top,431,476-top);
  on(f,has);for(const k of ['cost','hint','endline','down','up','remove','build'])on(ui(k),has);
  if(has){
   icon(ui('avatar'),view.icon);label(ui('object'),full(h.view));tip(ui('object'),info(h.view));
   const preview=h.view!==h.now;
   const status=picking?(preview?'将建造 '+full(h.now):'待建造'):preview?'已建 '+full(h.now):live.kind==='internal'?pr.name:'已建成';
   const minor=preview?'　·　正在预览':picking?'　·　'+loc:live.kind==='main'?'　·　主楼':live.kind==='internal'?'　·　室内 '+(inside.indexOf(h.now)+1)+' 号':'　·　室外 '+(h.outs.indexOf(h.now)+1)+' 号';
   label(ui('status'),status+minor);
   const routes=ui('routes'),edge=ui('edge'),family=ui('family'),level=ui('level');
   const seq=D.chains[live.family],fork=seq.find(v=>b[v].next.length>1),common=fork?seq.slice(0,seq.indexOf(fork)+1):seq;
   const branches=fork?b[fork].next.map(k=>{const a=[k];while(b[a.at(-1)].next.length)a.push(b[a.at(-1)].next[0]);return a}):[];
   routes.children=[];
   function add(src,x,y,w,h){
    const n=copy(src,routes.id+'/slot'+routes.children.length);at(n,x,y,w,h);routes.children.push(n);return n
   }
   const line=(x,y,w,h)=>add(edge,x,y,w,h);
   const chip=(k,x,y,w,ht)=>{
    const n=add(level,x,y,w,ht);
    const have=!picking&&k===h.now;
    label(n,(have?'✓ ':'')+b[k].level);command(n,'level',k,(have?'已建 · ':'预览 · ')+info(k));mark(n,k===h.view)
   };
   const rh=branches.length?branches.length*31:40;
   routes.props.size=['431',String(rh)];
   if(branches.length){
    const cw=common.length===3?39:49,start=common.length*(cw+3),mid=Math.floor(rh/2);
    common.forEach((v,i)=>line(i*(cw+3)+cw,mid,i===common.length-1?10:3,2));line(start+5,15,2,rh-30);
    branches.forEach((a,i)=>{
     const y=i*31;
     line(start+5,y+15,13,2);
     const left=431-a.length*41;
     const tag=add(level,start+19,y,left-start-24,29);
     label(tag,b[a[0]].name);command(tag,'route18',a[0],a.map(v=>full(v)).join(' → '));mark(tag,a.includes(h.view));
    });
    common.forEach((v,i)=>chip(v,i*(cw+3),mid-16,cw,32));
    branches.forEach((a,i)=>a.forEach((v,j)=>chip(v,431-(a.length-j)*41,i*31,39,29)));
   }else{
    const width=Math.min(92,Math.floor(430/seq.length)-6);
    seq.slice(1).forEach((_,i)=>line(1+width+i*(width+6),19,6,2));
    seq.forEach((v,i)=>chip(v,1+i*(width+6),1,width,36));
   }
   const ey=64+rh+5;
   label(at(ui('summary'),3,ey,425,26),preview?'预览效果':picking?'建成效果':'当前效果');
   const effect=ui('effects');at(effect,1,ey+29,432,476-top-ey-29);
   const body=names.get('ssyx27_home_effect');area(body,view.effects,402);
   label(ui('cost'),(preview?'预览 · ':'')+view.fee);
   tip(ui('cost'),'图鉴基础值。未计入地区及人物修正。研学操作即时生效，不扣金币。');
   const ops=['down','up','remove','build'];
   const limits={};
   for(const op of ops){
    const n=ui(op),k=actionHome(D,h,op),block=limit18(D,h,op,k);
    let msg='',caption=({up:'升级',down:'降级',remove:'拆除',build:'建造'})[op];
    if(k){
     caption=op==='build'?'建造 '+full(h.now)+'　·　'+loc:op==='remove'?'拆除':op==='up'?'升至 '+b[k].level+' 级':'降至 '+b[k].level+' 级';
     msg=op==='remove'?'拆除'+live.name:caption+' · '+b[k].name;
     if(live.kind==='main')msg+='\n'+estateChange(D,h,k).hint;
    }
    if(block)limits[op]=block;
    on(n,picking?op==='build':op!=='build'&&(op!=='remove'||live.kind!=='main'));
    label(n,caption);command(n,'modify',op,block||msg||'当前等级不可执行',!!k&&!block)
   }
   if(live.kind==='main'&&!picking){at(ui('down'),11,542,207,41);at(ui('up'),224,542,217,41)}
   let hint='点击等级预览　·　研学操作免费且立即生效';
   if(picking)hint=preview?'当前为效果预览，实际建造 '+live.name+' 1 级':'研学建造免费，立即完成';
   else if(preview&&live.prev!==h.view&&!live.next.includes(h.view))hint='仅供预览，请先沿相邻等级升降或返回已建等级';
   else if(preview)hint=live.prev===h.view?'可降至 '+full(h.view):'可升级为 '+full(h.view);
   else if(live.next.length>1)hint='选择一条路线，再点击升级';
   if(limits.down||limits.remove)hint=(limits.down?'降级':'拆除')+'前'+(limits.down||limits.remove);
   label(ui('hint'),hint);tip(ui('hint'),hint);
  }

  const geo=D.geo18[h.kind],count=h.outs.filter(Boolean).length;
  const scene=ui('scene'),order=[ui('bg'),ui('art0'),...[1,4,2,3,5,6].map(i=>ui('art'+i)),...[0,1,2,3,4,5,6].map(i=>ui('pin'+i))];scene.children=order;
  const xScale=594/84,yScale=252/86;
  if(h.kind!=='estate')icon(ui('bg'),'gfx/interface/window_domiciles/asian_domicile_background_urban_terrain.dds');
  for(let i=0;i<7;i++){
   const x=i?h.outs[i-1]:h.main,art=ui('art'+i),pin=ui('pin'+i),[px,py,pw,ph]=geo.slots[i];
   const cx=(px+pw/2)*xScale,cy=(py+ph/2)*yScale;
   const width=i?Math.round(pw*xScale*1.17):Math.round(pw*xScale*1.13),height=i?Math.round(ph*yScale*1.08):Math.round(ph*yScale*1.25);
   at(art,Math.round(cx-width/2),Math.max(0,Math.round(cy-height/2)),width,height);
   icon(art,x&&(i?b[x].sceneArt:mainRow.picture));
   at(pin,Math.round(cx)-(i&&x?16:i?22:28),Math.min(220,Math.round(cy+(x?height*.26:-13))),i&&x?33:i?45:56,28);
   on(pin,i<=h.outsideOpen);
   if(x)command(art,i?'ext':'main',i?x:'',i?'地块 '+i+' · '+full(x):'主楼 · '+full(x));
   if(!i){command(pin,'main','',info(h.main));mark(pin,h.parent===h.main&&!picking);continue}
   const tag='plot'+(i-1),n=ui(tag),unlocked=i<=h.outsideOpen;
   const pickingIt=h.pick==='out'&&h.slot18===i-1;
   label(ui(tag+'_label'),x?b[x].name:unlocked?'空地 '+i:'未开放');
   label(ui(tag+'_meta'),x?'地块 '+i+'　·　'+b[x].level+' 级':unlocked?(pickingIt?'选择中':'选择建筑'):'地块 '+i);
   icon(ui(tag+'_pic'),x?b[x].icon:unlocked?freeIcon:'');
   label(pin,x?String(i):'空 '+i);
   if(x){
    command(n,'ext',x,'地块 '+i+' · '+info(x));command(pin,'ext',x,'地块 '+i+' · '+full(x));
    mark(n,h.parent===x&&!picking);mark(pin,h.parent===x&&!picking)
   }else if(unlocked){openSlot(n,'out',i-1,'室外地块 '+i);openSlot(pin,'out',i-1,'室外地块 '+i)}
   else command(n,'locked',i,'该地块尚未开放。升级主楼可增加可用地块。',false)
  }
  const mainN=ui('main');icon(ui('crest'),mainRow.icon);label(ui('mainname'),'主楼　'+full(h.main));
  label(ui('maincap'),'室内建筑　'+h.ins[h.main].filter(Boolean).length+' / '+h.ins[h.main].length);
  mark(mainN,h.parent===h.main&&!picking);command(mainN,'main','',info(h.main));
  label(ui('outname'),'室外地块　'+count+' / '+h.outsideOpen);
  const cap='按原版基础 '+h.outsideBase+' 格和主楼累计加成推算，场景最多显示六格。';
  tip(ui('outname'),cap);
  const able=!!freeA(h,'out')&&!!choicesA(D,h,'out').length;
  label(ui('auto'),able?'建造室外建筑':freeA(h,'out')?'已建齐可用类型':'地块已满');
  command(ui('auto'),'empty','out',cap+'\n自动选择首个空地。也可点指定地块。',able);
 }


 if(key==='company'){
  const title=D.laws['company_purpose_'+m.current].name;
  area(nodes(L[12]).find(n=>n.tag==='ssyx17_ui_337'),'速切不扣威望，经验和冷却保留。\n声誉由下方决议单独授予。',184);
  text(L[3],'卡里姆商会');text(L[4],'金币　2,250');text(R[2].children[1],'卡里玛 · 开罗');
  for(const [i,k]of ['工匠','放贷人','行商'].entries()){
   text(L[6+i*2],k+'　'+D.xp[i]+' / 100');const bar=L[7+i*2];bar.props.progress=D.xp[i]/100;bar.name='ssyx22_track_'+i;tip(bar,k+'经验不随速切重置。')
  }
  for(const [i,k]of D.purposes.entries()){
   const d=D.laws['company_purpose_'+k],cur=m.current===k,n=R[4+3*i],B=kids(n),detail=R[5+i*3];
   on(R[3+3*i],cur);text(R[3+3*i],'当前宗旨 · '+title);select(B[1],m.purpose===k);command(B[1],'purpose',k,d.effects);text(kids(B[1]).at(-1),d.name);
   command(on(B[2],!cur),'instant',k,'直接切换为'+d.name+'，不扣威望。');on(B[3],cur);
   // Retire the imported snapshot's original visibility condition on the
   // cloned panel. The exercise state now controls both selection and detail.
   delete detail.conditions.visible;delete B[1].conditions.down;
   on(detail,m.purpose===k);
   area(nodes(detail).find(x=>x.tag?.includes('GetEffectDescription')),d.effects,568)
  }
  for(const [i,k]of ['caravaneer','artisan','creditor'].entries()){
   const z=kids(R[18+i]),obj=D.event[k];command(z[2],'decision',k,'立即触发「'+obj.title+'」，不检查路线前置，也不消耗威望。');on(z[3],m.done[k]);on(z[4],!m.done[k])
  }
  if(m.nick)text(L[3],'卡里姆商会 · '+m.nick);
  area(nodes(L[12]).find(n=>n.tag==='ssyx17_ui_337'),'速切保留经验和冷却。\n声誉由决议授予。',184);
 }
 if(key==='law'){
  const i=m.group,g=D.groups[i],current=lawCurrent(D,m,i),proposal=D.laws[D.proposal];
  text(L[2],D.groups.filter(z=>matchLaw(D,z,m.lawQuery)).length+' 组');
  command(L[3],'input','laws','');if(m.lawQuery)text(L[3],m.lawQuery);command(on(L[4],!!m.lawQuery),'clear','laws','清空搜索');
  for(const [j,z] of D.groups.entries()){
   const cell=code(L[5],'laws_'+j),opts=kids(cell).filter(n=>n.name==='text_single'),active=lawCurrent(D,m,j);
   on(cell,matchLaw(D,z,m.lawQuery));select(cell,j===i);text(opts[0],z.name);
   command(cell,'group',j,z.name+' · '+(D.laws[active]?.name||'未设定'));
   opts.slice(1).forEach((n,y)=>{const q=z.options[y];on(n,q===active||(!active&&y===0));text(n,active?D.laws[q]?.name||'':'未设定')})
  }
  text(R[2].children[1],'威尼斯最尊贵共和国');
  text(R[4],'赞成 '+D.votes.approve+'   ·   反对 '+D.votes.reject+'   ·   未决定 0');on(R[5],false);
  text(R[6],m.scheduled?'已提前至次日':'提前至次日结算');
  command(R[6],'schedule','','只将截止日改到次日，不改变原案或投票结果。',!m.scheduled);
  text(R[7].children[0],'原案 · '+proposal.name+'   截止 '+(m.scheduled?'1066.9.16':D.end));on(R[8],false);
  D.groups.forEach((x,j)=>{const n=R[9+j];on(n,x.options.includes(D.proposal));command(n,'locate','','定位原案，不改变现行法律。')});
  const noGroup=!!m.lawQuery&&!D.groups.some(z=>matchLaw(D,z,m.lawQuery));
  text(R[26],noGroup?'没有匹配的法律，清空搜索可恢复列表':g.name+' · 选择法律档位');
  on(R[27],!noGroup);on(R[28],!noGroup);
  rowList(R[27],g.options,(n,k)=>{
   const x=D.laws[k],B=kids(n);command(n,'enact',k,x.effects,k!==current);select(n,k===current);
   on(B[6],!!x.icon);on(B[7],!x.icon);if(x.icon)B[6].props.texture=x.icon;
   text(B[8],x.name);on(B[9],k===current);on(B[10],k!==current)
  });
  rowList(R[28],[current||'none'],(n,k)=>{
   on(n,true);const row=kids(n),x=D.laws[k];text(row[0],x?.name||'本档未设定');area(row[1],x?.effects||'可直接选择上方档位。',299)
  });
  const Q=kids(R[29]);text(Q[2],proposal.name);area(nodes(Q[3]).find(n=>n.tag?.includes('GetEffectDescription')),proposal.effects,295);on(Q[4],false);on(Q[5],false);
 }
 if(key==='market')renderMarket(D,m,panel,{nodes,kids,code,on,tip,text,select,command,rowList});
 if(m.pop){
  const win=structuredClone((await pack('all_'+(m.pop==='home'?'home':'market'))).children[2]);
  const k=m.pop,P=m.pickers[k]||{query:'',offset:0},G=kids(win);
  const a=collection(D,m,k);
  if(key==='land')panel.children.push(win);else panel.children[2]=win;
  win.name='ssyx17_selector_land';on(win,true);
  const own=k==='award',base=own?0:Math.min(P.offset,Math.max(0,a.length-1));
  G[4].name='ssyx18_drag_title';text(G[4],own?'称号选择':({home:'选择庄园',market:'选择市场',record:'研学记录'})[k]+' · '+a.length);
  command(G[5],'close','','返回');if(own)text(G[5],'保留');
  G[6].name='ssyx18_filter';text(G[6],own?D.event[m.event].title:P.query||'输入名称查找');command(G[6],'input',k,'查找当前列表',!own);
  command(on(G[7],!own),'clear',k,'清空');on(G[8],true);on(G[9],false);
  const slice=a.slice(base,base+4);
  rowList(G[8],slice.map(x=>x[0]),(btn,id,i)=>{
   btn.name='ssyx18_lookup_item';const cells=kids(btn).filter(n=>n.name==='text_single');
   text(cells[0],slice[i][1]);if(cells[1])text(cells[1],'');
   if(own){cells[0].props.position[0]='12';cells[0].props.size[0]='365'}
   command(btn,'choose',id,slice[i][1].length>17?slice[i][1]:'');select(btn,id===m[k]);
   if(own||k==='record')for(const ic of kids(btn).filter(x=>x.kind==='icon'&&x.props.texture?.includes('flat_icons')))on(ic,false)
  });
  command(on(G[10],!own),'prev','','上一页',base>0);command(on(G[12],!own),'next','','下一页',base+4<a.length);
  text(G[11],own?'奖励事件已触发':a.length?'第 '+(Math.floor(base/4)+1)+' / '+Math.ceil(a.length/4)+' 页':'暂无结果');
  on(G[13],own);
  if(own){
   const data=D.event[m.event];G[13].props.position=['16','227'];G[13].props.size=['430','52'];G[13].props.multiline=true;G[13].props.align='left|top';
   text(G[13],'声誉奖励 · '+data.reward+'\n宗族威望增加，称号可保留或更换。');
   text(G[11],'原版事件 '+data.number);text(G[5],'保留');win.props.position=['320','118']
  }
 }
 return root
}


function renderMarket(D,m,panel,{nodes,kids,code,on,tip,text,select,command,rowList}){
 const L=kids(panel.children[0]),R=kids(panel.children[1]),v=D.markets[m.market],goods=D.goods,g=m.good,selected=v.goods[g],book=m.orders[m.market]||{},num=numberA;
 const count=Object.keys(book).length,deficits=Object.keys(v.goods).filter(k=>shortage(D,m,k)>0);
 const badge=x=>'gfx/interface/icons/trade/trade_goods/trade_good_'+x+'.dds';
 const stats=k=>{
  const b=v.goods[k];if(!b)return null;
  const imp=b.import+b.distribution_import+(book[k]?.amount||0),sent=b.export+outstanding(m,m.market,k);
  return {imp,sent,balance:b.production+imp-b.need-sent,def:shortage(D,m,k),left:surplus(D,m,m.market,k)}
 };
 const info=k=>{
  const b=v.goods[k],z=stats(k);if(!b)return goods[k]+' · 本市场暂无此商品的交易数据';
  const lines=[goods[k]+'　·　'+v.name,'本地需求 '+num(b.need)+'　生产 '+num(b.production),'进口 '+num(z.imp)+'　出口 '+num(z.sent),'估算缺口 '+num(z.def)+'　可调余货 '+num(z.left)];
  if(book[k])lines.push('研学调入 '+num(book[k].amount)+'，来自 '+Object.keys(book[k].lots).map(id=>D.markets[id].name).join('、'));
  return lines.join('\n')
 };
 command(code(panel.children[0],'list_market'),'popup','market','全部市场，每页四项');
 command(L[4],'marketSearch','','按市场或地区搜索');
 text(L[6],v.name);tip(L[6],v.region+' · 市场 #'+m.market);on(L[7],v.owned||(many14&&['58','490','117','396','0','2'].includes(m.market)));on(L[8],m.market==='111');
 text(L[9],'未满足的需求　'+deficits.length);text(L[10],'研学委托　'+count);
 command(L[11],'supply','all','按存档中的可调余货模拟补足本市场具体商品。',deficits.length>0);
 command(L[12],'supply','clear','仅撤销当前市场的研学委托，保留原进口。',count>0);
 const list=nodes(L[13]).find(n=>n.kind==='vbox'&&n.children.length===44);
 for(const wrapper of kids(list)){
  const btn=code(wrapper,'good'),k=btn.good;
  on(wrapper,deficits.includes(k));command(btn,'good',k,info(k));select(btn,k===g);
  const tx=kids(btn).filter(x=>x.name==='text_single');text(tx[0],goods[k]);text(tx[1],num(shortage(D,m,k)))
 }
 on(L[14],false);on(L[15],!deficits.length);text(L[15],'具体商品暂无缺口');
 R[1].props.texture=badge(g);text(R[2],goods[g]);text(R[3],D.cats[g]||'贸易商品');tip(R[1],info(g));
 const b=selected,z=stats(g);on(R[5],!b);
 const avail=b&&z.def>0&&D.sources[g].some(id=>id!==m.market&&surplus(D,m,id,g)>0);
 command(R[4],'supply','one',info(g),!!avail);
 const msg=kids(R[4]).filter(c=>c.name==='text_single');msg.forEach((n,i)=>on(n,i===0));text(msg[0],!b?'暂无需求数据':avail?'调入 · 缺口 '+num(z.def):z.def?'暂无可调余货':'所选商品无缺口');
 for(const [i,k] of ['demand','buy','sell'].entries()){
  const a=6+i*5;command(R[a],'metric',k);select(R[a],m.metric===k);
  const lines=!b?[]:i===0?['本地需求  '+num(b.need),'估算缺口  '+num(z.def),'本地产出  '+num(b.production),'进口  '+num(z.imp)]:i===1?['基础价  '+D.prices[g],'市场结余  '+num(z.balance),'可调余货  '+num(z.left),'出口  '+num(z.sent)]:['基础价  '+D.prices[g],'市场需求  '+num(b.need),'估算缺口  '+num(z.def),'进口  '+num(z.imp)];
  for(let y=0;y<4;y++){const n=R[a+1+y];on(n,b&&m.metric===k);if(b)text(n,lines[y]);tip(n,i&&y===0?'原版商品定义基础价。实际买卖报价由游戏按商人结算。':info(g))}
 }
 for(const [i,k] of ['all','short','sent'].entries()){const n=R[21+i];command(n,'filter',k);select(n,m.filter===k);text(n,['全部','短缺','已调入'][i])}
 command(R[24],'input','goods','');text(R[24],m.findGood||'搜索商品');command(on(R[25],!!m.findGood),'clear','goods','清空商品搜索');
 for(const [i,k]of ['net','tradable'].entries()){command(R[26+i],'measure',k);select(R[26+i],m.measure===k)}
 const byGroup=[[],[]];let group=0;
 for(const n of R.slice(28)){
  if(n.tag==='ssyx17_ui_272')group=1;
  if(n.code!=='good')continue;
  const k=n.good,b=v.goods[k],z=stats(k),empty=n.name.startsWith('ssyx18_empty_good_');
  const show=!!b!==empty&&(!m.findGood||goods[k].includes(m.findGood))&&(m.filter==='all'||m.filter==='short'&&z?.def>0||m.filter==='sent'&&book[k]);
  on(n,show);if(!show)continue;byGroup[group].push(n);
  command(n,'good',k,info(k));select(n,g===k);
  const tt=kids(n).filter(c=>c.name==='text_single');
  if(goods[k].length>=5){const label=tt.at(-1);label.props.position[0]='33';label.props.size[0]='69';label.name='ssyx27_long_good'}
  text(tt.at(-1),goods[k]);if(b&&tt.length>=2)text(tt[0],num(m.measure==='net'?z.balance:z.left));
 }
 if(m.filter!=='all'||m.findGood){
  for(const n of R.slice(28))if(n.kind==='icon')on(n,false);
  R[61].props.position[1]=String(+R[28].props.position[1]+(byGroup[0].length?31+50*Math.ceil(byGroup[0].length/7):0));
  if(!byGroup[0].length&&!byGroup[1].length){
   R[4].props.enabled=false;tip(R[4],'当前筛选没有结果。')
  }
  [R[28],R[61]].forEach((n,i)=>{
   if(i===1&&n.tag!=='ssyx17_ui_272')return;
   const none=!byGroup[0].length&&!byGroup[1].length;
   if(none){on(n,!i);if(!i)text(n,m.findGood?'没有匹配的商品':m.filter==='sent'?'本市场还没有调入委托':'本市场没有短缺商品');return}
   on(n,!!byGroup[i].length);text(n,(i?'贸易商品':'基础贸易商品')+' · '+byGroup[i].length);
   const start=Number(n.props.position[1])+31;
   byGroup[i].forEach((a,j)=>{a.props.position=[String(8+(j%7)*106),String(start+Math.floor(j/7)*50)];a.props.size=['103','48']})
  })
 }
}


if (el('native')) (async()=>{
 const D=await pack('全页数据'),idAll='ssyx.cp17.r18.'+mode14+'.full';
 let M=initM();
 M.page=pagesA[Number(window.frameElement.dataset.firstPage)-1]||'land';
 let navigate=null;
 addEventListener('message',e=>{
   if(e.source!==parent||e.data?.type!=='bookNavigate')return;
   window.openBookPage(e.data.id);
 });
 window.openBookPage=function(id){
   const page=pagesA[Number(id)-1];if(!page)return;
   if(!ready){navigate=page;return}
   if(M.page===page){reveal();parent.postMessage({type:'bookTab',id:String(pagesA.indexOf(page)+1)},'*');return}
   route('tab',page);
 };
 const startAtHome=document.body.hasAttribute('data-start-home');
 if(startAtHome){M.page='home';M.pop=M.edit=null}
 initHome(D,M);
 function reveal(){
  el('stage').hidden=false;el('restart').hidden=true;
 }
 el('restart').onclick=()=>{reveal();el('notice').textContent='已保留本次演练。'};
 function route(op,key,value){
  if(op==='dismiss'){el('stage').hidden=true;el('restart').hidden=false;el('notice').textContent='已关闭研学窗口。';return}
  reveal();
  if(!ready)return;
  if(op==='tab'&&key!==M.page)el('stage').scrollTo(0,0);
  if(op==='jump'){
   const r=personal14(C,D,S,M).find(x=>x[0]===key);if(!r)return;
   S.popup=null;S.edit=false;M.pop=M.edit=null;
   if(M.page==='land')S=switchPlace(S,key);
   else{M.pop=M.page;applyAll(D,M,'choose',key)}
   load('已选择'+r[1]+'。');return
  }
  if(['popup','marketSearch'].includes(op)){S.popup=null;S.edit=false}


  if(op==='capital'){M.page='land';M.pop=M.edit=null;S=switchPlace(S,'2517');S.room=mainID;load('返回威尼斯');return}
  if(op==='marketSearch'){M.pop='market';picker(M,'market');M.edit=null;load();return}
  if(op==='market'){M.market=key;M.filter='all';M.findGood='';load();return}
  if(op==='popup'&&key==='record'){S.popup=null;S.edit=false}if(op==='popup'&&key==='record')M.pickers.record={query:'',offset:0};
  if(op==='return')M.back=false;
  const txt=applyAll(D,M,op,key,value);
  if(op==='tab'||op==='mine'||op==='focus'){S.popup=null;S.edit=false}
  load(txt);
 }

 let revision=0, ready=false,committed=null,savedM=null;
 const C={...await pack('catalog'),...await pack('补充数据')}, frame=el('native');config14(C);let S=fresh();
 if(!C.places[S.place]||(S.holding&&!installedRoom(C,S,S.room)))S=fresh();
 function load(message='',reset=false){
  init14(S);
  ready=false;
  if(S.popup){S.memo??={};S.memo[S.popup]={filter:S.filter,focusID:S.focusID,edit:!!S.edit}}
  if(M.page==='land'&&message&&/已(改建为|新建|拆除|建造|移除)|已建成|已改为|普通区划容量/.test(message)){
    const detail=placeName(C,S)+' · '+message.split('。')[0];
    M.log=[detail,...M.log].slice(0,30);S.history=M.log.slice();
  }

  const pick=currentPick(C,S);
  const hint={land:'点展开选择直辖地产，或在全部地产中查找。',home:'点地块或建筑查看详情。可用地块按主楼和基础槽位推算。',market:'点展开切换自有市场。可在商品栏直接搜索。',company:'点击宗旨卡预览效果，速切立即生效。声誉决议独立执行。',law:'输入名称筛选法组和档位，切换现行法律不改变原案。'};
  el('notice').textContent=message||hint[M.page];
  el('context').textContent=placeName(C,S)+' · 1066-09-15 · '+(S.holding?labelOf(C,S,S.room):'空地产')+
   (S.mode==='built'&&pick.actual!==pick.view?' · 预览未写入':'');
  document.body.dataset.revision=String(++revision);

  document.body.dataset.page=M.page;
  if(M.page==='land'&&C.places[S.place].demo)el('context').textContent=placeName(C,S)+' · 演练地产';
  if(M.page!=='land')el('context').textContent=({home:'庄园建设 · '+D.estateTitle[M.home],market:'市场供需 · '+D.markets[M.market].name,company:'卡里姆商会 · 卡里玛',law:'共和国法 · 威尼斯'})[M.page];
  frame.contentWindow.postMessage({type:'land-update',rev:revision,S:{...S,all12:M},reset},'*');
 }
 function pick(actual,view=actual){S.picks[S.room]={actual,view}}
 function modify(g){
  const old=buildingList(C,S);
  const changed=[...old.filter(x=>!g.includes(x)),...g.filter(x=>!old.includes(x))];
  S.edited=[...new Set([...(S.edited||[]),...changed.map(x=>S.room+'/'+family(x))])];S.built[S.room]=g
 }
 function handle(q){
  const r=row(q.instance||''), g=buildingList(C,S), p=currentPick(C,S);
  const cmd=q.commands.filter(x=>x.source==='mod/gui/ssyx17_window.gui').map(x=>x.text.match(/GetScriptedGui\('([^']+)'\)/)?.[1]).filter(Boolean);
  const has=x=>cmd.includes(x), close=()=>{S.mode='built';S.candidate=null;S.candidateView=null};
  const quick=(name)=>cmd.includes(name);
  if(S.mode==='choose'&&quick('ssyx17_find_building')){S.popup=null;S.edit='building';load('按建筑名筛选，清空关键词可恢复全部。');return}
  if(S.mode==='choose'&&quick('ssyx17_bsearch_clear')){S.buildFilter='';S.candidate=S.candidateView=choiceList(C,S)[0]||null;load();return}
  if(S.panel&&S.holding&&['ssyx17_space','ssyx20_contract','ssyx17_district','ssyx17_new_area'].some(quick)){S.draft=null;S.panel=false}
  if(S.edit==='building')S.edit=false;
  function dialog(kind,edit=false){
   M.pop=M.edit=null;
   const old=S.memo?.[kind];S.popup=kind;S.filter=old?.filter||'';S.focusID=old?.focusID||null;S.edit=false;
   load(kind==='empty'?'选择未建设的男爵领。':'可拖动标题栏，按名称筛选。')
  }
  if(quick('ssyx17_capital')){M.pop=M.edit=null;S=switchPlace(S,'2517');S.room=mainID;S.picks[mainID]={actual:rootType(C,S),view:rootType(C,S)};load('返回威尼斯。');return}
  if(quick('ssyx18_empty')){dialog('empty');return}
  if(quick('ssyx17_page_home')||quick('ssyx17_my_home')){dialog('home');return}
  if(quick('ssyx17_related')){
   const id=C.places[S.place].market;
   if(!D.markets[id]){load('此地产没有所属市场。');return}
   M.back=true;M.pop='market';route('choose',id);return
  }
  if(quick('ssyx17_openlog')){dialog('record');return}
  if(quick('ssyx17_list_land')){dialog('land',quick('ssyx17_search'));return}
  if(quick('ssyx17_page_land')||quick('ssyx17_back')){if(S.popup&&S.memo)delete S.memo[S.popup];S.popup=null;S.edit=false;load();return}
  if(quick('ssyx17_clearquery')){S.filter='';S.focusID=null;S.edit=false;load();return}
  if(quick('ssyx17_search')){S.edit=true;load('输入名称后按回车，按 Esc 取消输入。');return}
  if(quick('ssyx17_land')){
   if(S.popup&&q.instance.startsWith('root/4/10/2/')&&!['land','empty'].includes(S.popup)){
    const rowInfo=popupRows(C,S).find(x=>x[0]===r);
    if(rowInfo){S.focusID=r;load(rowInfo[2])}return
   }
   if(C.places[r]){M.pop=M.edit=null;S=switchPlace(S,r);load(S.holding?'查看'+placeName(C,S)+'。':'空地产 · 选择主楼类型，确认后建造。')}
   return
  }
  if(quick('ssyx18_change')){close();S.popup=null;S.panel=true;S.draft=null;load('选择目标类型，原地产在确认前保持不变。');return}
  if(quick('ssyx18_cancel')){
   if(!S.holding){S=switchPlace(S,S.returnTo||'2517')}else{S.panel=false;S.draft=null}
   load('已返回，未变更地产。');return
  }
  if(S.panel){
   const chosen=Object.keys(C.holdings).find(k=>quick('ssyx18_pick_'+k));
   if(chosen&&chosen!==S.holding){S.draft=chosen;load('仅预览 · 尚未更改。');return}
   if(quick('ssyx18_apply')){
    const was=!!S.holding;
    if(commitType(C,S)){load(placeName(C,S)+(was?' 已改建为':' 已新建')+activeType(C,S).label+'，主楼一级。')}
   }
   return
  }


  if(has('ssyx20_contract')){
   if(!canContract(C,S))return;
   const prev=S.capacity--;
   if(S.mode==='zone'&&!vacancies(C,S))close();
   load('普通区划容量 '+prev+' → '+S.capacity+'，已撤销 1 次扩容。');return
  }
  if(has('ssyx17_space')&&S.holding&&S.capacity<40){let prev=S.capacity++;load('普通区划容量 '+prev+' → '+S.capacity+'；建筑槽不变。');return}
  if(has('ssyx17_district')&&installedRoom(C,S,r)){S.room=r;close();load();return}
  if(has('ssyx17_built')&&g.includes(r)){close();pick(r);load();return}
  if(has('ssyx17_view')&&S.mode==='built'&&C.levels[p.actual]?.includes(r)){pick(p.actual,r);load(r===p.actual?'查看实有等级。':'仅预览，未改变实有等级。');return}
  if(has('ssyx17_view')&&S.mode==='choose'&&S.candidate&&C.levels[S.candidate]?.includes(r)){S.candidateView=r;load('候选等级仅供预览，点锤子仍建一级。');return}
  for(const [name,dir] of [['ssyx_d_up',1],['ssyx_d_down',-1]]){
   const n=neighbors(C,p.actual,dir);
   if(has(name)&&S.mode==='built'&&n&&[p.actual,n].includes(p.view)){
    const check=p.actual===g[0]?landChange(C,S,n):null;
    if(check?.blocked){load(check.hint);return}
    modify(g.map(k=>k===p.actual?n:k));pick(n);
    load('已改为 '+rowVals(C,n).name+'。'+(check?.hint||''));return
   }
  }
  if(has('ssyx_d_remove')&&S.mode==='built'&&p.actual!==g[0]&&g.includes(p.actual)&&p.actual===p.view){
   modify(g.filter(n=>n!==p.actual));pick(g[0]);load('已移除附属建筑；空位可重新建造。');return
  }
  if(has('ssyx17_choose')&&hasSpace(C,S)){
   S.buildFilter='';const options=choiceList(C,S);S.mode='choose';S.candidate=options.includes('castle_court_1')?'castle_court_1':options[0]||null;S.candidateView=S.candidate;load(S.candidate?'图鉴候选 · 点击锤子在样本中建造，游戏资格以实际条件为准。':'原项目没有此区划的可用样本候选；可返回。');return
  }
  if(has('ssyx17_candidate')&&S.mode==='choose'&&choiceList(C,S).includes(r)){S.candidate=r;S.candidateView=r;load('已选择 '+rowVals(C,r).name+'；尚未建造。');return}
  if(has('ssyx_d_build')&&S.mode==='choose'&&hasSpace(C,S)&&choiceList(C,S).includes(S.candidate)){
   const k=S.candidate;modify([...g,k]);close();pick(k);load(rowVals(C,k).name+' 已建成，仅写入离线样本。');return
  }
  if(has('ssyx17_remove_district')){
   const old=S.room;
   if(S.mode!=='built'||!installedRoom(C,S,old)||old===C.holdingRoom)return;
   const ordinary=Object.values(C.regularRooms).includes(old);
   if(old==='sim-military')S.military=false;
   else S.removed.push(old);
   delete S.picks[old];delete S.built[old];
   S.rebuilt=S.rebuilt.filter(k=>k!==old);
   S.room=C.holdingRoom;close();pick(rootType(C,S));
   load('已拆除'+C.labels[old]+'及区内建筑。'+(ordinary?'空余普通区划槽 '+vacancies(C,S)+'。':'普通区划容量不变。'));return
  }
  if(has('ssyx17_new_area')&&vacancies(C,S)>0){
   S.mode='zone';load('点击锤子建造；返回不占用空位。');return
  }
  if(S.mode==='zone'&&vacancies(C,S)>0){
   const kind=Object.keys(C.regularRooms).find(k=>has('ssyx17_zone_'+k));
   if(kind){
    const id=C.regularRooms[kind];if(installedRoom(C,S,id)||!activeType(C,S).allowed.includes(kind+'_district'))return;
    S.removed=S.removed.filter(k=>k!==id);
    if(id==='sim-military')S.military=true;
    S.room=id;S.rebuilt.push(id);close();
    const base=C.levels[C.districts[id][0]][0];modify([base]);pick(base);
    load('已建造'+C.labels[id]+'。当前主楼为一级。');return
   }
  }
  if(has('ssyx17_land_back')){close();load('已取消，未写入。');return}
  if(has('ssyx17_capital')||has('ssyx17_land')){S.room='6211';close();load();return}
 }
 el('reset').onclick=()=>{S=fresh();M=initM();if(startAtHome)M.page='home';initHome(D,M);load('已恢复五页离线样本。',true)};
 addEventListener('message',e=>{
  if(e.source!==frame.contentWindow)return;
  const m=e.data;
  if(m?.type==='filter17'&&ready&&m.rev===revision){
   const kind=m.kind,v=String(m.value??'').slice(0,55);
   if(kind==='estate'&&M.page==='home'){route('search18','',v);return}
   if(kind==='building'&&M.page==='land'&&S.mode==='choose'){
    S.edit=false;S.buildFilter=v;const opts=matching(C,S);
    if(!opts.includes(S.candidate))S.candidate=S.candidateView=opts[0]||null;
    load(opts.length?'':'没有匹配的建筑。');return
   }
   if((kind==='goods'&&M.page==='market')||(kind==='laws'&&M.page==='law')){
    M.edit=kind;const reply=applyAll(D,M,'submit','',v);
    load(reply);return
   }
   return
  }


  if(m?.type==='selector16'&&m.rev===revision&&ready){
   const kind=M.pop||S.popup;if(!kind||kind!==m.kind||kind==='award')return;
   const query=String(m.value||'').slice(0,55);
   if(M.pop){
    M.edit=null;
    if(m.close)M.pop=null;else Object.assign(picker(M,kind),{query,offset:0});
   }else{
    S.edit=false;S.focusID=null;
    if(m.close){if(S.memo)delete S.memo[kind];S.popup=null;S.filter=''}
    else S.filter=query;
   }
   load();return
  }


  if(m?.type==='all12'&&ready&&m.rev===revision){route(...m.args);return}
  if(m?.type==='query-submit'&&M.edit&&ready&&m.rev===revision){route('submit','',m.value);return}
  if(m?.type==='focus-good'&&ready&&m.rev===revision&&C.marketItems[m.good]){
   route('focus',m.good.slice(11));return
  }
  if(m?.type==='query-submit'&&ready&&m.rev===revision){if(S.edit==='building'){
    S.edit=false;
    if(m.value===null){load('已取消输入。');return}
    S.buildFilter=String(m.value).trim().slice(0,55);
    const match=matching(C,S);S.candidate=S.candidateView=match[0]||null;
    load(match.length?'匹配 '+match.length+' 座建筑。':'没有匹配的建筑。清空查找内容可恢复全部。');return
   }
   S.edit=false;S.focusID=null;if(m.value!==null)S.filter=String(m.value).slice(0,55);load();return}
  if(m?.type==='land-listening'){load();return}
  if(m?.type==='land-ready'&&m.rev===revision){
   ready=true;committed=structuredClone(S);savedM=structuredClone(M);
   document.body.dataset.ready=revision;
   if(navigate&&navigate!==M.page){const to=navigate;navigate=null;route('tab',to);return}
   navigate=null;
   parent.postMessage({type:'bookTab',id:String(pagesA.indexOf(M.page)+1)},'*');
   return;
  }
  if(m?.type==='land-error'&&m.rev===revision){
   if(committed){S=structuredClone(committed);M=structuredClone(savedM);ready=true}
   el('notice').textContent='更新失败，保留原画面。'+m.message;return;
  }
  if(m?.type!=='guanchuang-action'||m.detail?.button!=='left')return;
  // Navigation events are replaceable. Never apply an old construction click to a new district.
  if(ready||m.detail.commands.some(c=>c.text.includes("GetScriptedGui('ssyx17_district')")))handle(m.detail);
 });
 const link=el('sample14');
 link.textContent=many14?'切回原样本':'试用多目标';
 link.href=many14?'?sample=original':'?sample=multi';
 el('badge14').textContent=many14?'多目标演示 · 模拟归属':'原始样本';
 frame.srcdoc=window.SSYXBook.page('native.html');
})().catch(e=>{el('notice').textContent=e.message;throw e});
else (async()=>{
 const C={...await pack('catalog'),...await pack('补充数据')};config14(C);
 const actions=await pack('原生动作');const D=await pack('全页数据');
 async function buildTree(S){
  if(S.all12.page!=='land'){
   const base=structuredClone(pristine);
   return drawAll(base,S,D,C)
  }
 const extra=structuredClone(actions);
 const g=buildingList(C,S),p=currentPick(C,S),original=C.districts[S.room];
 const templateRoom=readableRoom(S.room);
 const templateGroup=C.districts[templateRoom];
 const actualRef=templateGroup.find(k=>family(k)===family(p.actual))||templateGroup[0];
 function readableRoom(x){return x.startsWith('sim-')?'sim-military':x}
 const parts=structuredClone(await pack('d'+templateRoom+'_0_'+actualRef));
 const cap=structuredClone(await pack('cap11_all'));
 const mode=S.mode==='built'?null:structuredClone(await pack(S.mode==='zone'?'zone':'choose6211'));
 const kids=n=>[n,...n.children.flatMap(kids)];
 const find=(root,name)=>kids(root).find(n=>n.name===name);
 const names=(root,k)=>kids(root).filter(n=>new RegExp(k).test(n.name));
 const cmd=n=>n.commands?.filter(c=>c.source==='mod/gui/ssyx17_window.gui').map(c=>c.text.match(/GetScriptedGui\('([^']+)'\)/)?.[1]).filter(Boolean)||[];
 const setText=(n,t)=>{if(n){n.text=t;n.props.raw_text=t;n.props.text=t}};
 const tip=(n,t)=>{n.hint=t;n.props.tooltip=t};
 const off=(n,t)=>{n.props.enabled=false;tip(n,t)};
 const on=(n,z)=>{if(n)n.props.visible=!!z};
 function setSelected(n,down,prefix){
  n.props.down=down;
  for(const c of n.children)if(c.name.startsWith(prefix)||c.props.texture?.endsWith('/building_selected_arrow.dds')||c.props.texture?.endsWith('/button_standard_current.dds'))on(c,down);
 }
 function cloneId(node,id){
  const n=structuredClone(node), old=n.id;
  for(const c of kids(n)){c.id=id+c.id.slice(old.length);for(const l of c.layers||[])if(l.id?.startsWith(old))l.id=id+l.id.slice(old.length)}
  return n;
 }
 function splice(n,sets){const v=sets[n.id]||n;v.children=v.children.map(c=>splice(c,sets));return v}
 const root=structuredClone(pristine), land=find(root,'ssyx17_view_land');
 const specialBase=find(land,'ssyx_land_special_areas');
 // The per-district data packs supply the cards. The current native model owns the viewport.
 for(const node of Object.values(parts))if(node.name===specialBase.name){
  node.props.position=specialBase.props.position;node.props.size=specialBase.props.size;
 }
 land.children=land.children.map(x=>(mode?.right&&mode.right.id===x.id)?mode.right:splice(x,parts));
 const left=land.children.find(x=>find(x,'ssyx_land_main_areas'));
 if(left){
  const only=Object.fromEntries(Object.entries(cap).filter(([id,node])=>node.name==='ssyx_land_main_areas'));
  left.children=left.children.map(x=>splice(x,only));
 }
 const free=vacancies(C,S);
 const count=find(land,'ssyx_land_district_count');
 setText(count,activeType(C,S).area+'  ·  普通区划 '+regularUsed(C,S)+' / '+S.capacity);
 const buildArea=find(land,'ssyx_land_empty_area_1');
 const remainingArea=find(land,'ssyx19_remaining');
 on(buildArea,!!S.holding);on(remainingArea,!!S.holding);
 setText(remainingArea,'剩余 '+free+' 个空位');
 buildArea.props.enabled=!!S.holding&&free>0;
 tip(buildArea,free?'建造一个普通区划，占用 1 个普通空位。':'普通区划已满，可增加区划容量或拆除已有普通区划。');
 const mainGroup=kids(land).find(x=>x.children.some(v=>v.name==='ssyx_land_main_card'));
 const proto=mainGroup.children.find(x=>row(x)==='sim-military');
 for(const id of Object.values(C.regularRooms)){
  if(!installedRoom(C,S,id)||mainGroup.children.some(c=>row(c)===id))continue;
  const card=cloneId(proto,proto.id.replace('/row:sim-military/','/row:'+id+'/'));mainGroup.children.push(card);
 }
 for(const group of kids(land)){
  if(group.children.some(c=>/^ssyx_land_(main|special)_card$/.test(c.name)))
   group.children=group.children.filter(c=>!/^ssyx_land_(main|special)_card$/.test(c.name)||installedRoom(C,S,row(c)));
 }
 const remove=find(land,'ssyx_land_remove_district');
 if(remove&&S.mode==='built'){
  if(S.room===C.holdingRoom)off(remove,'地产主区划不能拆除。');
  else{
   remove.props.enabled=true;
   tip(remove,'拆除'+C.labels[S.room]+'及其全部建筑（主楼和 '+(g.length-1)+' 座附属建筑）。'+(Object.values(C.regularRooms).includes(S.room)?'释放一个普通区划槽。':'不占用普通区划槽。'));
  }
 }
 const districtSel=names(land,'^ssyx_land_(main|special)_card$');
 for(const n of districtSel){
  const d=row(n);
  const mainBuilding=rowVals(C,buildingList(C,S,d)[0]);
  const nameNode=n.children.find(c=>c.name==='text_single'&&c.text&&!/^\d+$/.test(c.text));
  if(nameNode)setText(nameNode,labelOf(C,S,d));
  const tx=n.children.find(c=>c.props.texture?.includes('/building_types/'));if(tx)tx.props.texture=mainBuilding.icon;
  tip(n,labelOf(C,S,d)+' · '+mainBuilding.name);
  const number=n.children.find(c=>c.name==='text_single'&&/^\d+$/.test(c.text));
  if(number)setText(number,String(rowVals(C,buildingList(C,S,d)[0]).level));
  setSelected(n,d===S.room,'r4_'+(n.name.includes('main')?'main':'special')+'_card_selected');
  for(const c of n.children)if(c.props.texture?.endsWith('/arrow_down.dds'))on(c,d===S.room);
 }
 const grid=find(land,'ssyx_land_built_grid');
 if(grid&&S.mode==='built'){
  const base=grid.children.slice();
  grid.children=g.map((k,i)=>{
   const template=base.find(n=>row(n)===k)||base.find(n=>family(row(n))===family(k))||extra.built;
   const id=grid.id+'/row:'+k+'/0';const n=cloneId(template,id),b=rowVals(C,k);
   tip(n,b.name);setSelected(n,p.actual===k,'r4_built_slot_selected');
   const nativeIcon=n.children.find(c=>c.props.texture?.startsWith('gfx/interface/icons/building_types/'))||n.children.find(c=>c.props.texture?.includes('flat_icons/hammer'));
   if(nativeIcon&&b.icon)nativeIcon.props.texture=b.icon;
   const txt=n.children.find(c=>c.props.text==='[Scope.BuildingType.GetLevel]');
   setText(txt,String(b.level));
   return n;
  });
  for(const n of names(land,'^ssyx17_empty_building_')){
   const m=n.name.match(/_(\d+)_(\d+)$/), at=+m[2];
   const visible=+m[1]===g.length&&at>=g.length&&at<slotLimit(C,S)+1;
   on(n,visible);
   if(visible&&!n.children.length)n.children=cloneId(extra.empty,n.id).children;
   if(visible&&!choiceList(C,S).length)off(n,'本区划的图鉴候选均已建造。');
  }
  const countNode=find(land,'ssyx_land_attachment_count');
  setText(countNode,'附属建筑槽　'+(g.length-1)+' / '+slotLimit(C,S));
  if(p.actual===g[0]&&p.view!==p.actual)tip(countNode,landChange(C,S,p.view).hint);
 }
 if(S.mode==='choose'){
  const rail=kids(land).find(n=>n.children.some(c=>c.name==='ssyx_land_candidate_card'));
  const group=kids(land).find(n=>n.children.includes(rail));
  if(group)group.children=matching(C,S).map(k=>{
   const wrapper=cloneId(rail,group.id+'/row:'+k+'/0'),n=wrapper.children.find(c=>c.name==='ssyx_land_candidate_card'),b=rowVals(C,k);
   setSelected(n,k===S.candidate,'r4_candidate_card_selected');tip(n,b.name);
   const im=n.children.find(c=>c.props.texture?.startsWith('gfx/interface/icons/building_types/'));
   if(im&&b.icon)im.props.texture=b.icon;
   setText(n.children.find(c=>c.props.text==='[Scope.BuildingType.GetLevel]'),String(b.level));
   return wrapper;
  });
 }
 const view=S.mode==='choose'?(S.candidateView||S.candidate):p.view,actual=S.mode==='choose'?S.candidate:p.actual;
 const detail=find(land,S.mode==='choose'?'ssyx_land_detail_choice':'ssyx_land_detail_built');
 if(detail&&S.mode!=='zone'){
  on(detail,!!view);
  if(view){
   const b=rowVals(C,view),e=C.effects[view];
   const suffix=S.mode==='choose'?'choice':'built';
   setText(find(detail,'ssyx_land_building_name_'+suffix),b.name);
   const hero=detail.children.find(c=>c.props.texture?.startsWith('gfx/interface/icons/building_types/'));
   if(hero&&b.icon)hero.props.texture=b.icon;
   const status=detail.children.find(n=>/^已建\s*\d+\s*级/.test(n.text||''));
   if(status&&p.actual)setText(status,'已建 '+rowVals(C,p.actual).level+' 级     当前预览 '+rowVals(C,view).level+' 级');
   const packFX=await pack('原版效果'),rec=packFX.records[view];
   const full=suffix==='built',sample=full&&p.actual===view&&S.place==='2517'&&rec.room===S.room&&!!rec.building&&!S.rebuilt.includes(S.room)&&!S.edited?.includes(S.room+'/'+family(view));
   const prior=find(detail,'ssyx_land_native_effect_'+suffix);
   const holder=kids(detail).find(x=>x.children.includes(prior));
   const fx=cloneId(packFX.panels[suffix],prior.id);
   const flavor=cloneId(packFX.flavor,holder.id+'/1');
   holder.children=[fx,flavor];
   
   const desc=find(fx,'ssyx_land_native_effect_'+suffix);
   const mlink=find(fx,'ssyx21_market_'+suffix);
   const entries=find(fx,'ssyx21_needs_'+suffix);
   const fmt=x=>String(Math.round(x*100)/100);
   function paragraph(n,txt,width){
    setText(n,txt);on(n,!!txt);if(!txt)return;
    const px=+n.props.fontsize||15;
    const lines=txt.split('\n').reduce((sum,line)=>sum+Math.max(1,Math.ceil([...line].reduce((a,c)=>a+(c.charCodeAt(0)>255?1:.59),0)*px/(width-8))),0);
    n.props.align='left|top';n.props.size=[String(width),String(lines*Math.ceil(px*1.25)+3)];
   }
   function merchant(n,body){
    on(n,!!body);if(!body)return;
    const market=C.places[S.place].market==='111'?'威尼斯市场':placeName(C,S);
    setText(n,'对商人的影响');n.props.align='left|nobaseline';
    tip(n,'对商人的影响　·　'+market+'\n'+body);
   }
   let basic=rec.base;
   if(rec.host&&!sample)basic+=(basic?'\n':'')+rec.host;
   if(rec.terms){
    if(!basic)basic=rec.terms;
    else{basic+='\n条件效果（悬停查看）';tip(desc,rec.terms)}
   }
   paragraph(desc,basic,full?500:380);
   merchant(mlink,rec.market);
   flavor.name='ssyx21_flavor_'+suffix;
   const level=packFX.provinceLevel[S.place];
   let rows=rec.needs.filter(x=>!x.size||x.size===level);
   if(/^castle_0[1-4]$/.test(view)&&S.place==='2517'){
    const active=packFX.records.castle_03.needs.filter(x=>x.filled);
    rows=rows.filter(x=>active.some(y=>x.g===y.g&&x.cond===y.cond&&x.size===y.size));
   }
   if(sample)rows=rows.slice().sort((a,b)=>Number(!!b.filled)-Number(!!a.filled));
   entries.children=rows.map((z,i)=>{
    const category=z.g.startsWith('trade_category_'),preview=!sample;
    const shape=packFX.segments[(full?(preview?'preview':'current'):'choice')+Number(category)];
    const entry=cloneId(shape,entries.id+'/row:'+view+'-'+z.index+'/0');
    const nodes=kids(entry),txt=k=>nodes.find(n=>n.props.text===k);
    const icon=find(entry,'category_or_good_icon'),button=kids(icon).find(n=>n.name==='button'&&n.children.length>0);
    const pic=button.children.find(n=>n.kind==='icon');
    pic.props.texture=z.art;
    let actual=sample?z.filled:null,limit=z.cap*z.each;
    const header=sample?(actual===z.cap?'全部满足':actual?'部分满足':z.cond?'未记录消耗，条件待核':'未满足'):'需求上限';
    const amount=sample?fmt(actual*z.each)+'/'+fmt(limit):fmt(limit);
    const amountBox=button.children.find(n=>n.kind==='textbox');
    setText(amountBox,amount);
    amountBox.props.size=[String(Math.min(88,Math.max(50,amount.length*10+8))),'23'];amountBox.props.align='center';
    button.props.enabled=!!C.marketItems[z.g];
    if(button.props.enabled)button.readoutGood=z.g;
    const more=[z.name+'　·　'+header,'每份 '+fmt(z.each)+'，最多 '+z.cap+' 份',sample?'存档满足 '+actual+' / '+z.cap+' 份，折合 '+fmt(actual*z.each)+' / '+fmt(limit):'最大需求 '+fmt(limit)+'。实际供应量随市场变化。',z.cond?'条件　'+z.cond:'',z.size?'聚落规模 '+z.size:'',z.base,z.trade,button.props.enabled?'点击查看威尼斯市场的该商品。':''].filter(Boolean).join('\n');
    for(const n of [button,pic,icon,amountBox])tip(n,more);
    const list=find(entry,'checkboxes'),boxes=list.children.slice();
    on(list,z.cap>1);
    list.children=z.cap===1?[]:Array.from({length:z.cap},(_,j)=>cloneId(boxes[sample?(j<actual?0:1):2],list.id+'/row:'+j+'/0'));
    tip(list,more);
    if(z.cap>1&&z.cap<5)list.props.position=[String(9*(5-z.cap)),'0'];
    const each=txt('BUILDING_NEED_REPEATING_PER_LEVEL');
    on(each,z.cap>1);each.props.align='left|nobaseline';setText(each,'每 '+fmt(z.each)+' '+z.name+(z.cond.includes('内部供货')?'（仅进口）':''));
    const info=nodes.find(n=>n.props.text?.includes('GetPerLevelModifierDescriptionWithoutMarketEffect'));
    const line=(z.cap>1?'':z.name+'　'+header+'\n')+z.base;
    paragraph(info,line.trim(),full?370:260);tip(info,more);
    merchant(txt('BUILDING_MARKET_EFFECTS'),z.trade);
    const src=txt('BUILDING_NEED_SOURCE_LINE');
    const foot=[preview?'预览 · 供货量未结算':'',z.cond||''].filter(Boolean).join('　');
    src.props.align='left|nobaseline';on(src,!!foot);if(foot){const len=full?29:21;setText(src,foot.length>len?foot.slice(0,len-1)+'…':foot);src.props.size=[full?'490':'376','39'];src.props.maximumsize=[full?'490':'376','39'];tip(src,more);src.props.elide='right'}
    entry.props.alpha=1;
    if(sample&&actual===0)entry.props.alpha=0.65;
    return entry
   });
   on(entries,entries.children.length>0);
   paragraph(flavor,rec.flavor,full?480:380);




   setText(find(detail,'ssyx_land_cost_'+suffix),'原版基础费用　'+e[0]);
   const tm=find(detail,'ssyx_land_time_'+suffix);on(tm,true);setText(tm,'原版基础工期　'+e[1]+' 天');
   const track=kids(detail).find(n=>n.children.some(c=>c.name==='ssyx_land_level_chip'));
   if(track)track.children=(C.levels[actual]||[actual]).map(k=>{
    const existing=track.children.find(n=>row(n)===k);
    const n=existing||cloneId(extra.level,track.id+'/row:'+k+'/0');
    setText(n,String(rowVals(C,k).level));tip(n,rowVals(C,k).name);
    setSelected(n,k===view,'r4_level_chip_selected');
    for(const c of n.children)if(c.name==='r4_level_owned')on(c,S.mode==='built'&&k===actual);
    if(S.mode==='choose'&&k!==actual)tip(n,'只预览该等级，建造仍从一级开始。');
    return n;
   });
   if(S.mode==='built'){
    for(const [token,dir] of [['ssyx_d_up',1],['ssyx_d_down',-1],['ssyx_d_remove',0]]){
     const n=detail.children.find(c=>cmd(c).includes(token));if(!n)continue;
     const i=detail.children.indexOf(n);const from=extra.actions[token];if(!from)continue;
     const x=cloneId(from,n.id);detail.children[i]=x;on(x,true);
     const other=dir?neighbors(C,p.actual,dir):null;
     if(!dir&&p.actual===g[0])off(x,'不能单独拆除主楼。');
     else if(dir&&!other)off(x,dir>0?'没有更高等级。':'已是最低等级。');
     else if(dir&&![p.actual,other].includes(p.view))off(x,'回到实有等级或预览相邻等级后再操作。');
     else if(dir&&p.actual===g[0]){
      const change=landChange(C,S,other);
      x.props.enabled=!change.blocked;tip(x,(dir<0?'回退一级 · ':'升级一级 · ')+rowVals(C,other).name+'\n'+change.hint);
     }
     else if(!dir&&p.view!==p.actual)off(x,'请回到实有等级后再拆除。');
     else{x.props.enabled=true;tip(x,dir?'离线改为 '+rowVals(C,other).name:'移除此附属建筑并释放一个空位。')}
    }
   }
  }
 }
 for(const n of kids(land)){
  const tokens=cmd(n);
  if(tokens.some(t=>t.startsWith('ssyx17_zone_')))n.zoneKey=n.props.tooltip?.match(/GetDistrictType\('([^']+)'\)/)?.[1]; 
  if(tokens.includes('ssyx_d_build')&&!S.candidate)off(n,'先选建筑；尚未建造。');
  if(tokens.includes('ssyx17_space')){
   n.props.enabled=!!S.holding&&S.capacity<40;
   tip(n,S.capacity>=40?'当前计数范围为 40 个普通槽。':'增加 1 个普通区划空位。');
   if(n.name==='ssyx_land_capacity')n.props.accessibleLabel='增加普通区划容量';
  }
  if(tokens.includes('ssyx20_contract')){
   n.props.enabled=canContract(C,S);
   n.props.accessibleLabel='撤销一次普通区划扩容';
   tip(n,!roomBonus(C,S)?'本地产没有可撤销的研学扩容。':!free?'普通区划已满，无法收回已占用的空位。':'撤销 1 次研学扩容。当前已增加 '+roomBonus(C,S)+' 个普通空位。');
  }

  
  if(tokens.some(k=>['ssyx17_list_land','ssyx17_search','ssyx17_related','ssyx17_my_home','ssyx17_my_market','ssyx17_bsearch','ssyx17_find_building','ssyx17_bsearch_clear'].includes(k)))off(n,'独立搜索或其他窗口不在本次离线单页范围。');
  if(tokens.includes('ssyx17_find_building')){n.props.enabled=true;n.previewAction=['input','building'];n.hint='';delete n.props.tooltip;if(S.buildFilter)setText(n,'查找 · '+S.buildFilter.slice(0,9))}
  if(tokens.includes('ssyx17_bsearch_clear')){n.props.enabled=true;on(n,!!S.buildFilter);tip(n,'恢复所有候选建筑')}
  if(extra.pose[n.name]){n.props.position=extra.pose[n.name];n.props.size=extra.size[n.name];}
 }
 if(S.mode==='zone'){
   const remaining=kids(land).find(n=>n.text?.includes('剩余区划槽'));
   setText(remaining,'威尼斯   ·   剩余区划槽 '+free);
   for(const n of kids(land)){
    const button=n.children.find(c=>cmd(c).some(t=>t.startsWith('ssyx17_zone_')));
    if(!button)continue;
    const district=button.props.tooltip?.match(/GetDistrictType\('([^']+)'\)/)?.[1]||button.origin?.tooltip?.match(/GetDistrictType\('([^']+)'\)/)?.[1]||button.zoneKey;
    const info=C.zoneInfo[district];if(!info)continue;
    const id=C.regularRooms[district.replace(/_district$/,'')];
    if(id&&installedRoom(C,S,id)){on(n,false);continue}
    const enabled=!!id&&free>0&&activeType(C,S).allowed.includes(district);
    button.props.enabled=enabled;
    const brief=info.cost+'　·　'+info.days+' 天';
    const sub=n.children.find(c=>c.text?.includes('建造按钮悬浮'));
    if(sub)setText(sub,brief+'　·　'+(enabled?'点击锤子建造':'仅供查阅'));
    tip(button,brief+'\n'+info.effects+'\n'+(enabled?'点击建造'+C.labels[id]:'当前地产类型不含该区划。'));
   }
 }
 const templates=await pack('主地产');
 const ctl=name=>find(land,'ssyx18_'+name);
 const current=activeType(C,S),title=placeName(C,S);
 const applyText=(node,str)=>{
  setText(node,str);
  for(const c of kids(node))if(c.name==='buttonText'||(c.kind==='text_single'&&c!==node))setText(c,str);
 };
 const topcmd=n=>cmd(n).some(k=>['ssyx17_list_land','ssyx17_search','ssyx17_my_home','ssyx17_my_market','ssyx17_related','ssyx17_page_home','ssyx17_page_market','ssyx17_openlog','ssyx17_page_land'].includes(k));
 for(const n of kids(root))if(topcmd(n)){
  n.props.enabled=true;
  if(n.name.includes('home'))tip(n,'浏览同档住所目录');
  if(n.name.includes('market'))tip(n,'查看威尼斯市场商品');
  if(n.name.includes('land')&&n.name!=='ssyx17_tab_land')tip(n,'选择地产或查找空地');
  if(n.name.includes('openlog'))tip(n,'查看本次离线操作');
 }
 setText(find(land,'ssyx_land_title'),title);
 applyText(ctl('change'),S.holding?'改建地产':'建造地产');
 tip(ctl('empty'),'查找可建造主楼的空地产。');
 tip(ctl('change'),S.holding?'预览并更换地产的主楼类型。':'选择要建造的地产类型。');
 for(const n of kids(land))if(n.props.text?.includes("ssyx17_land').Province.GetNameNoTooltip"))setText(n,title);
 if(S.holding){
  const pic=find(land,'ssyx_land_scene');
  if(S.place!=='2517'||S.holding!=='castle_holding'||S.rebuilt.includes(mainID))pic.props.texture=current.picture;
  setText(find(land,'ssyx_land_selected_area'),labelOf(C,S,S.room)+' · '+title);
  if(S.mode==='zone')setText(kids(land).find(n=>n.text?.includes('剩余区划槽')),title+'   ·   剩余区划槽 '+free);
 }else{
  for(const n of left.children){
   if(['ssyx_land_scene','ssyx_land_capacity','ssyx20_less','ssyx_land_district_count'].includes(n.name)||find(n,'ssyx_land_main_areas')||n.name.startsWith('ssyx_land_empty_area_'))on(n,false);
  }
  const msg=cloneId(templates.ssyx18_new,find(land,'ssyx18_new').id);
  setText(msg,'空地产 · '+title+'\\n选择右侧类型，确认后生成主区划。'.replace('\\n','\n'));
  left.children[left.children.findIndex(x=>x.name===msg.name)]=msg;
 }
 if(S.panel){
  on(land.children[1],false);
  const panel=structuredClone(templates.ssyx18_panel);
  land.children[land.children.findIndex(x=>x.name===panel.name)]=panel;
  const elem=k=>find(panel,'ssyx18_'+k);
  setText(elem('heading'),S.holding?'改建主地产':'建造主地产');
  setText(elem('target'),title+'　·　'+(S.holding?current.label+' → ':'空地产 → ')+(C.holdings[S.draft]?.label||'选择类型'));
  on(elem('pick'),!S.draft);
  for(const [k,x] of Object.entries(C.holdings)){
   const btn=elem('pick_'+k),info=elem('show_'+k);
   on(info,k===S.draft);
   setSelected(btn,S.draft===k,'no-button');
   if(k===S.holding){applyText(btn,x.label+' · 当前');off(btn,'当前类型，无需改建。')}
   else tip(btn,C.effects[x.first][2].slice(0,168));
  }
  const confirm=elem('apply');confirm.props.enabled=!!S.draft;
  applyText(confirm,S.holding?'确认改建':'确认建造');
  if(!S.draft){
   tip(confirm,'先选择一种地产类型。');
   setText(elem('impact'),S.holding?'不兼容的区划和附属建筑将被移除。可先预览，返回不会修改地产。':'仅更改当前的离线样本。建造后可以进入主区划并添加建筑。');
  }else{
   const result=planFor(C,S,S.draft),spec=result.spec,base=C.effects[spec.first];
   const lines=base[2].split('\n').filter(x=>x.length>0&&!x.includes('供货效果')&&!x.includes('条件效果'));
   const first=[rowVals(C,spec.first).name+'　·　可用普通区划 '+spec.allowed.length+' 种','基础费用 '+base[0]+'　工期 '+base[1]+' 天','',...lines.slice(0,5)];
   setText(elem('show_'+S.draft),first.join('\n'));
   const drop=result.incompatible.map(id=>C.labels[id]).concat(result.removed.map(x=>rowVals(C,x).name));
   const impact=S.holding?('主楼换为一级。'+(drop.length?'将移除 '+drop.join('、')+'。':'没有不兼容的普通区划和附属。')):'建成后主楼为一级，普通区划空位 '+S.capacity+'。原版费用仅供查阅。';
   setText(elem('impact'),impact);tip(confirm,impact+' 仅作用于本地样本。');
  }
 }
 if(S.popup){
  const win=structuredClone(templates.ssyx17_selector_land);
  land.children=land.children.filter(n=>n.name!==win.name);land.children.push(win);
  win.props.position=['42','83'];win.props.visible=true;
  const head=win.children[4],field=win.children[6],rows=popupRows(C,S);
  setText(head,({empty:'选择空地产',land:'选择地产',market:'威尼斯市场 · 商品',home:'同档住所',record:'研学记录'})[S.popup]+'　'+rows.length);
  head.name='ssyx18_drag_title';
  field.name='ssyx18_filter';applyText(field,S.filter||'输入名称查找');
  const list=kids(win).find(n=>n.children.some(x=>x.id.includes('/row:2517/0')));
  const master=list.children.find(x=>x.id.endsWith('/row:2517/0'));
  list.children=rows.map(([id,name,detail])=>{
   const c=cloneId(master,master.id.replace('/row:2517/','/row:'+id+'/'));
   c.name='ssyx18_lookup_item';
   const nameNode=c.children.find(x=>x.name==='text_single');
   setText(nameNode,name);c.hint='';delete c.props.tooltip;
   setSelected(c,id===S.focusID||(!S.focusID&&S.place===id),'no-marker');
   return c
  });
  on(win.children[10],false);on(win.children[12],false);
  const foot=win.children[11];foot.props.position=['13','298'];foot.props.size=['438','35'];
  setText(foot,(!rows.length?(S.popup==='empty'?'暂无空地产':'没有匹配条目'):rows.find(v=>v[0]===S.focusID)?.[2])||'拖动标题栏移动 · 滚动查看更多');
 }


 return drawAll(root,S,D,C);
 }
// Move the actual native popup in scaled GUI coordinates; keep the text editor inside the preview.
const winPositions=new Map(),typed=new Map(),listOffsets=new Map();

// Reuse the native selector's filter slot. Input belongs to the draggable list.

// Page filters live in their own original fields. Copy the edit buffer across a native pass.
let search17=null;
function field17(S,rev,post){
 const m=S.all12,kind=m.page==='land'&&S.mode==='choose'?'building':m.page==='market'?'goods':m.page==='law'?'laws':m.page==='home'&&m.homes[m.home]?.pick?'estate':null;
 const field=kind&&document.querySelector('[data-op="input"][data-arg="'+kind+'"]');
 const old=search17;if(old)clearTimeout(old.timer);
 if(!field||!field.getClientRects().length){search17=null;return}
 const saved=kind==='estate'?m.homes[m.home].query18||'':kind==='building'?S.buildFilter||'':kind==='goods'?m.findGood:m.lawQuery;
 const same=old?.kind===kind&&old.place===S.place;
 const keep=same&&old.pending!==null&&old.pending.trim()===saved.trim();
 const input=same?old.input:document.createElement('input'),text=keep?input.value:saved,caret=keep?input.selectionStart:text.length;
 const st=search17={kind,place:S.place,input,composing:false,pending:null,timer:0};
 const label={estate:'搜索建筑或升级分支',laws:'查找法律组或法档',goods:'搜索商品',building:'查找建筑'}[kind];
 input.type='search';input.id='ssyx27-'+kind;input.setAttribute('aria-label',label);input.placeholder=label;
 input.maxLength=55;input.spellcheck=false;input.autocomplete='off';input.dataset.pageFilter=kind;
 const indent=kind==='estate'?32:field.querySelector('[data-name="icon_flat_standard_gold"]')?30:9;
 input.style.cssText='position:absolute;inset:0 0 0 '+indent+'px;width:calc(100% - '+indent+'px);height:100%;margin:0;padding:0 7px 0 0;z-index:16;outline:none;color:#f2e5ce;background:transparent;border:0;box-sizing:border-box;font:16px GuanchuangLayoutFont,"Microsoft YaHei",sans-serif;cursor:text;pointer-events:auto;color-scheme:dark';
 for(const node of field.querySelectorAll('.gc-native-text'))node.style.visibility='hidden';
 field.removeAttribute('aria-description');field.removeAttribute('title');field.tabIndex=-1;field.style.cursor='text';
 field.querySelectorAll('input').forEach(n=>{if(n!==input)n.remove()});
 if(input.parentNode!==field)field.appendChild(input);
 input.onfocus=()=>field.style.outline='1px solid #c5a56b';
 input.onblur=()=>field.style.outline='';
 const run=()=>{
  clearTimeout(st.timer);if(st!==search17||!input.isConnected||st.composing||st.pending!==null||input.value===saved)return;
  st.pending=input.value;post('filter17',rev,{kind,value:input.value})
 };
 const queue=()=>{clearTimeout(st.timer);if(!st.composing)st.timer=setTimeout(run,140)};
 input.oninput=queue;input.oncompositionstart=()=>{st.composing=true;clearTimeout(st.timer)};
 input.oncompositionend=()=>{st.composing=false;queue()};
 input.onkeydown=e=>{
  e.stopPropagation();if(e.isComposing||st.composing||e.keyCode===229)return;
  if(e.key==='Escape'){e.preventDefault();input.value='';run();input.blur()}
  if(e.key==='Enter'){e.preventDefault();run()}
 };
 if(input.value!==text)input.value=text;
 if(keep&&!S.popup&&!m.pop){input.focus({preventScroll:true});input.setSelectionRange(caret,caret)}
 if(saved!==text)queue();
}


let inline16=null;
function inlineSearch16(win,S,rev,post){
 const key=S.popup,field=win.querySelector('[data-name=ssyx18_filter]');
 if(!field)return;
 const saved=S.filter||'',old=inline16;
 if(old)clearTimeout(old.timer);
 const same=old&&old.key===key,keep=same&&old.pending!=null&&saved===old.pending;
 const input=same?old.input:document.createElement('input');
 const current=keep?input.value:saved,caret=keep?input.selectionStart:current.length;
 const hint=({land:'搜索地产、地区或类型',empty:'搜索空地产或地区',home:'搜索庄园或住所',market:'搜索市场或地区',record:'搜索研学记录'})[key]||'输入名称';
 const st=inline16={key,input,pending:null,timer:0,composing:false};
 input.type='search';input.maxLength=55;input.autocomplete='off';input.spellcheck=false;
 input.id='ssyx26-inline-search';input.placeholder=hint;input.setAttribute('aria-label',hint);
 input.style.cssText='position:absolute;inset:0;z-index:14;width:100%;height:100%;padding:0 12px;background:transparent;color:#f3e5ca;outline:0;border:0;box-sizing:border-box;pointer-events:auto;cursor:text;font:17px GuanchuangLayoutFont,"Microsoft YaHei",sans-serif;color-scheme:dark';
 for(const node of field.querySelectorAll('.gc-native-text'))node.style.visibility='hidden';
 field.removeAttribute('data-op');field.removeAttribute('aria-description');field.removeAttribute('title');field.tabIndex=-1;
 field.style.pointerEvents='auto';field.style.cursor='text';field.append(input);
 const run=close=>{
  clearTimeout(st.timer);
  if(st!==inline16||st.composing||!input.isConnected)return;
  if(st.pending!==null){st.close=st.close||close;return}
  if(!close&&input.value===saved)return;
  st.pending=input.value;
  post('selector16',rev,{kind:key,value:input.value,close})
 };
 const queue=()=>{clearTimeout(st.timer);if(!st.composing)st.timer=setTimeout(()=>run(false),120)};
 input.onfocus=()=>field.style.outline='1px solid #c2a16c';
 input.onblur=()=>field.style.outline='';
 input.oncompositionstart=()=>{st.composing=true;clearTimeout(st.timer)};
 input.oncompositionend=()=>{st.composing=false;queue()};
 input.oninput=queue;
 input.onkeydown=e=>{
  e.stopPropagation();if(e.isComposing||st.composing||e.keyCode===229)return;
  if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();run(e.key==='Escape')}
 };
 if(input.value!==current)input.value=current;
 input.focus({preventScroll:true});input.setSelectionRange(caret,caret);
 if(keep&&old.close)setTimeout(()=>run(true),10);else if(current!==saved)queue();
}


function placePopup(S,rev,post){
 const m=S.all12;
 if(m.pop||m.edit){
  S={...S,popup:m.pop,edit:m.edit,filter:m.edit==='laws'?m.lawQuery:m.edit==='goods'?m.findGood:m.pickers[m.pop]?.query||''};
 }
 const scene=document.getElementById('gc-scene');
 const pick=n=>scene.querySelector('[data-name="'+n+'"]');
 const win=pick('ssyx17_selector_land');
 if(!S.popup||S.popup==='award'){if(inline16)clearTimeout(inline16.timer);inline16=null}
 const prior=document.getElementById('ssyx18-input-window');
 if(prior)prior.remove();
 const forBuildings=S.edit==='building'&&S.mode==='choose';if(!m.edit&&!forBuildings&&(!S.popup||!win))return;
 function movable(el,head,key,init){
   el.style.pointerEvents='auto';el.style.zIndex='80';
   head.style.pointerEvents='auto';head.style.cursor='move';head.style.touchAction='none';head.style.userSelect='none';
   const apply=([x,y])=>{
    const a=scene.getBoundingClientRect(),b=el.parentNode.getBoundingClientRect(),scale=a.width/scene.offsetWidth;
    const minX=(a.left-b.left)/scale,minY=(a.top-b.top)/scale;
    let nx=Math.min(minX+scene.offsetWidth-el.offsetWidth,Math.max(minX,x)),ny=Math.min(minY+scene.offsetHeight-el.offsetHeight,Math.max(minY,y));
    el.style.left=nx+'px';el.style.top=ny+'px';winPositions.set(key,[nx,ny])
   };
   apply(winPositions.get(key)||init);
   let drag;
   head.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();e.stopPropagation();head.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,el.offsetLeft,el.offsetTop];el.style.zIndex='85'
   };
   head.onpointermove=e=>{
    if(!drag)return;const scale=scene.getBoundingClientRect().width/scene.offsetWidth;
    apply([drag[2]+(e.clientX-drag[0])/scale,drag[3]+(e.clientY-drag[1])/scale])
   };
   head.onpointerup=head.onlostpointercapture=()=>{drag=null;el.style.zIndex='80'};
 }
 if(!forBuildings&&win&&S.popup)movable(win,pick('ssyx18_drag_title'),'list-'+S.popup,S.popup==='award'?[306,188]:[42,83]);
 if(win&&S.popup&&S.popup!=='award'&&!forBuildings&&!['laws','goods'].includes(m.edit)){
  inlineSearch16(win,S,rev,post);return
 }
 if(!S.edit)return;
 const edit=document.createElement('form');edit.id='ssyx18-input-window';
 edit.style.cssText='position:absolute;width:358px;height:136px;pointer-events:auto;background:#20282d;border:2px ridge #a38b63;box-shadow:0 5px 20px #090b0ec9;padding:9px 14px;color:#eadcbf;font:17px GuanchuangLayoutFont,"Microsoft YaHei",sans-serif';
 edit.innerHTML='<div style="height:32px" data-drag>输入名称</div><input type="search" placeholder="搜索当前目录" aria-label="输入名称" autocomplete="off" maxlength="55" style="width:100%;height:36px;color:#eee2cd;border:1px solid #938067;background:#12191e;padding:4px 8px;font:inherit"><div style="display:flex;gap:12px;justify-content:flex-end;margin-top:9px"><button type="button">取消</button><button type="submit">查找</button></div>';
 const input=edit.querySelector('input');const slot=S.place+'-'+(m.edit||'')+'-'+(forBuildings?'building-'+S.room:S.popup);
 input.value=typed.get(slot)??((forBuildings?S.buildFilter:S.filter)||'');
 input.oninput=()=>typed.set(slot,input.value);if(m.edit)edit.querySelector('[data-drag]').textContent=({goods:'查找商品',laws:'查找法律',home:'查找庄园',market:'查找市场',record:'查找记录'})[m.edit];
 if(forBuildings)edit.querySelector('[data-drag]').textContent='查找建筑';
 for(const b of edit.querySelectorAll('button'))b.style.cssText='width:90px;height:32px;background:#33424c;color:#e6d9b9;border:1px solid #947c55;cursor:pointer;font:inherit';
 scene.parentElement.append(edit);
 edit.style.transform=scene.style.transform;edit.style.transformOrigin='0 0';
 const temporary=()=>{edit.style.transform=scene.style.transform;};
 temporary();
 const send=v=>{typed.delete(slot);post('query-submit',+document.body.dataset.frame,{value:v})};
 edit.onsubmit=e=>{e.preventDefault();send(input.value)};
 edit.querySelector('button').onclick=()=>send(null);
 input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();send(null)}};
 scene.append(edit);
 edit.style.transform='none';
 movable(edit,edit.querySelector('[data-drag]'),'editor',[603,255]);
 edit.style.zIndex='99';input.focus({preventScroll:true});input.select()
}


 // This document stays alive until the outer preview is closed.
 const pristine=GC_PREVIEW.model.tree;
 const closeButton=pristine.children[4].children[0].children[2].children[6];
 if(closeButton.name==='button_close'){
   const model=GC_PREVIEW.model;
   model.snapshot={...model.snapshot,placementSource:model.source_sha256,placements:{...model.snapshot?.placements,[closeButton.id]:{left:8,top:8,width:30,height:30,dx:1054,dy:0}}};
   closeButton.previewAction=['dismiss',''];closeButton.hint='关闭研学窗口，保留本次演练';
 }
 let pending=null,running=false,latest=0,shown=null;
 function post(type,rev,details={}){parent.postMessage({type,rev,...details},'*')}
 function visibleScroll(){
  return new Map([...document.querySelectorAll('[data-scroll-viewport]')].map(b=>[b.dataset.scrollViewport,b.scrollTop]));
 }
 function decorateEffects(tree,rev){
  const data=GC_PREVIEW.model,byId=new Map();
  (function visit(x){byId.set(x.id,x);x.children.forEach(visit)})(tree);
  const ink=key=>'rgb('+data.colors[key].slice(0,3).map(n=>Math.round(+n*255)).join(',')+')';
  for(const el of document.querySelectorAll('[data-name^=ssyx21_effects_] [data-instance]')){
   const n=byId.get(el.dataset.instance);if(!n)continue;
   if(n.readoutGood){
    el.onclick=e=>{e.preventDefault();e.stopPropagation();post('focus-good',rev,{good:n.readoutGood})};
    el.style.cursor='pointer';el.setAttribute('aria-label','查看市场中的'+el.getAttribute('aria-description').split('　')[0]);
   }
   const label=el.querySelector(':scope>.gc-native-text');
   if(!label)continue;
   const f=n.props.default_format,raw=n.text;
   if(f==='#underline'){
    Object.assign(label.style,{textDecoration:'underline',textUnderlineOffset:'3px',color:ink('explanation_link'),cursor:'help'});
    continue
   }
   if(!raw||n.authored_kind!=='text_multi')continue;
   const lines=raw.split('\n'),frag=document.createDocumentFragment();
   function part(txt,key,linked=false){
    const span=document.createElement('span');span.textContent=txt;
    if(key)span.style.color=ink(key);
    if(linked){span.style.textDecoration='underline';span.style.cursor='help'}
    frag.append(span)
   }
   lines.forEach((line,i)=>{
    if(i)frag.append(document.createTextNode('\n'));
    if(line.includes('（悬停查看）')){part(line,'explanation_link',true);return}
    if(line.endsWith('效果')||line.includes('全部满足')||line.includes('需求上限')){part(line,'high');return}
    const fields=line.match(/^(.*?　)([-+][\d.]+.*)$/);
    if(!fields){part(line);return}
    part(fields[1]);part(fields[2],'high')
   });
   label.replaceChildren(frag);label.style.display='block';label.style.whiteSpace='pre-wrap';
  }
 }



 let uiRev=0;
 function bindAll(root,rev){
  uiRev=rev;const index=new Map();(function visit(n){if(n.previewAction)index.set(n.id,n);n.children.forEach(visit)})(root);
  for(const e of document.querySelectorAll('[data-instance]')){
   const n=index.get(e.dataset.instance);
   if(!n){delete e.dataset.op;delete e.dataset.arg;continue}
   if(n.estateSelected!==undefined){
    e.style.outline=n.estateSelected?'2px solid #e1b660':'';e.style.outlineOffset='-2px';e.setAttribute('aria-pressed',String(n.estateSelected));
   }
   if(n.activeTier){e.style.outline='1px solid #c4a069';e.style.outlineOffset='-1px'}
   e.dataset.op=n.previewAction[0];e.dataset.arg=n.previewAction[1];e.style.pointerEvents='auto';e.style.cursor=n.props.enabled===false?'default':'pointer';if(n.props.enabled===false&&n.previewAction[0]!=='enact')e.style.opacity='0.65';else e.style.opacity='';
   e.setAttribute('aria-disabled',String(n.props.enabled===false));e.tabIndex=n.props.enabled===false?-1:0
  }
 }
 function allEvent(e){
  if(e.target.id==='ssyx26-inline-search'||e.target.dataset?.pageFilter){if(e.type==='click')e.stopImmediatePropagation();return}
  const el=e.target.closest('[data-op]');if(!el)return;
  if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(el.getAttribute('aria-disabled')==='true')return;
  if(el.dataset.op==='input'){el.querySelector('input')?.focus();return}
  if(el.dataset.op==='dropdown'||el.dataset.op==='expand'){dropdown15?.toggle();return}
  if(el.dataset.op==='jump')dropdown15?.close();
  post('all12',uiRev,{args:[el.dataset.op,el.dataset.arg]})
 }
  
 let dropdown15=null;

 function finish17(root,S){
  const m=S.all12;
  const screen=document.querySelector('[data-name=ssyx17_view_'+m.page+']');if(!screen)return;
  for(const x of screen.querySelectorAll('[data-op]')){
   if(!x.getClientRects().length)continue;
   const op=x.dataset.op,k=x.dataset.arg;
   if(m.page==='home'&&x.dataset.op!=='choose')continue;
   const active=op==='group'?Number(k)===m.group:op==='purpose'?m.purpose===k:op==='enact'?x.getAttribute('aria-disabled')==='true':op==='level'?m.homes[m.home]?.view===k:op==='in'?m.homes[m.home]?.now===k:false;
   if(['purpose','group','enact','level','in','opt'].includes(op)||op==='choose'&&m.pop==='award'){
    x.style.outline=(active?'2px solid #c59e60':'1px solid #735e41');x.style.outlineOffset='-1px';
    x.setAttribute('aria-pressed',String(active));
    x.onpointerenter=()=>{if(!active)x.style.outlineColor='#cdab70'};
    x.onpointerleave=()=>{if(!active)x.style.outlineColor='#735e41'}
   }
  }
  for(const label of screen.querySelectorAll('[data-name=ssyx27_long_good] .gc-native-text'))label.style.fontSize='13px';
  if(m.page==='law'){
   const cell=screen.querySelector('[data-op=group][data-arg="'+m.group+'"]');
   const v=cell?.closest('[data-scroll-viewport]');
   if(v&&cell.getClientRects().length){
    const r=v.getBoundingClientRect(),s=cell.getBoundingClientRect(),scale=r.height/v.offsetHeight;
    if(s.bottom>r.bottom)v.scrollTop+=Math.ceil((s.bottom-r.bottom)/scale)+Math.round((r.height-s.height)/scale/2);
    else if(s.top<r.top)v.scrollTop-=Math.ceil((r.top-s.top)/scale)+Math.round((r.height-s.height)/scale/2)
   }
  }
  if(m.page==='home'){
   const h=m.homes[m.home],mode=h.pick?'options':'inside';
   const frame=screen.querySelector('[data-name=h18_'+mode+'] [data-scroll-viewport]');
   if(frame){
    const n=frame.querySelector('[aria-pressed=true]');
    if(n){
     const box=n.getBoundingClientRect(),r=frame.getBoundingClientRect(),scale=r.height/frame.offsetHeight;
     if(box.bottom>r.bottom)frame.scrollTop+=Math.ceil((box.bottom-r.bottom)/scale);
     if(box.top<r.top)frame.scrollTop-=Math.ceil((r.top-box.top)/scale)
    }else frame.scrollTop=0
   }
  }
 }
  function bindDropdown15(root,S){
  dropdown15=null;
  const k=S.all12.page;if(!labels14[k])return;
  const pick=n=>document.querySelector('[data-name="ssyx25_'+k+'_'+n+'"]');
  const bar=pick('bar'),trigger=pick('toggle'),menu=pick('menu'),box=pick('search'),list=pick('options');
  if(!bar||!menu||!trigger||!box||!list)return;
  const viewport=menu.querySelector('[data-scroll-viewport]');
  const items=Array.from(menu.querySelectorAll('[data-op="jump"]'));
  const rows=personal14(C,D,S,S.all12),current=k==='land'?S.place:S.all12[k];
  const byId=new Map(rows.map(r=>[r[0],r]));
  const active=items.find(r=>r.dataset.arg===current);
  const maxRows=7,step=34;
  const name='ssyx25_'+k+'_popup';
  const more=document.querySelector('[data-name="ssyx27_'+k+'_expand"]');
  more.setAttribute('aria-controls',name);more.setAttribute('aria-haspopup','listbox');
  const decoration=()=>{
   const hot=trigger.matches(':hover,:focus-visible'),expanded=trigger.getAttribute('aria-expanded')==='true';
   trigger.style.boxShadow='inset 0 0 0 '+(expanded||hot?'2px':'1px')+' '+(expanded?'#e5c187':hot?'#c6a56e':'#99794a');
   trigger.style.outline=expanded?'2px solid #d0af72':hot?'1px solid #d6b977':'1px solid #97794f';trigger.style.outlineOffset=expanded?'-2px':'-1px';
   const label=expanded?'收起':'展开';
   const node=more.querySelector('.gc-native-text');if(node&&node.textContent!==label)node.textContent=label;
   more.setAttribute('aria-label',label+labels14[k]);more.setAttribute('aria-expanded',String(expanded));
   more.style.outline=expanded?'1px solid #d6ba86':'';more.style.outlineOffset='-1px';
  };
  trigger.onpointerenter=trigger.onpointerleave=trigger.onfocus=trigger.onblur=decoration;
  menu.style.backgroundColor='#101215';menu.style.outline='1px solid #89704b';menu.style.boxShadow='0 6px 13px #000a';menu.style.overflow='hidden';
  menu.querySelectorAll('[data-ssyx-field]').forEach(n=>n.remove());
  menu.id=name;menu.style.display='none';menu.style.pointerEvents='auto';menu.style.zIndex='75';
  trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-controls',name);trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-label',labels14[k]+'，'+trigger.innerText);decoration();
  list.setAttribute('role','listbox');list.setAttribute('aria-label',labels14[k]);
  for(const [i,x]of items.entries()){
   x.setAttribute('role','option');x.id=name+'_'+i;x.setAttribute('aria-selected',String(x===active));
   x.setAttribute('aria-label',byId.get(x.dataset.arg)[2]);
   x.tabIndex=-1;
  }
  const edit=document.createElement('input');
  edit.dataset.ssyxField='1';edit.type='search';edit.placeholder='搜索'+({land:'直辖地产',home:'住所',market:'市场'})[k];edit.maxLength=48;
  edit.setAttribute('aria-label',edit.placeholder);edit.setAttribute('aria-controls',name);edit.autocomplete='off';edit.spellcheck=false;
  edit.style.cssText='position:absolute;z-index:10;pointer-events:auto;inset:0 4px 0 31px;width:calc(100% - 35px);color:#efe0bf;background:transparent;border:0;outline:0;cursor:text;font:16px GuanchuangLayoutFont,"Microsoft YaHei",sans-serif;color-scheme:dark';
  box.style.pointerEvents='auto';box.append(edit);
  const empty=document.createElement('div');empty.dataset.ssyxField='1';empty.textContent='没有匹配的目标';
  empty.style.cssText='position:absolute;display:none;top:46px;left:14px;height:33px;line-height:33px;font-size:16px;color:#d7ceba;pointer-events:none';menu.append(empty);
  let matches=[],focus=-1,opened=false;
  const move=(i,scroll=true)=>{
   if(focus>=0&&matches[focus])matches[focus].style.boxShadow='';
   focus=i;
   const x=matches[i];
   if(!x){edit.removeAttribute('aria-activedescendant');return}
   edit.setAttribute('aria-activedescendant',x.id);
   x.style.boxShadow='inset 0 0 0 1px #b49c65';
   if(scroll&&viewport){
    const top=i*step,end=top+step;
    if(top<viewport.scrollTop)viewport.scrollTop=top;
    else if(end>viewport.scrollTop+viewport.clientHeight)viewport.scrollTop=end-viewport.clientHeight
   }
  };
  const update=()=>{
   const q=edit.value.trim().toLowerCase();move(-1);matches=[];
   for(const x of items){
    const hit=byId.get(x.dataset.arg)[2].toLowerCase().includes(q);
    x.style.display=hit?'':'none';
    if(hit){x.style.top=matches.length*step+'px';matches.push(x)}
   }
   const h=Math.min(maxRows,Math.max(1,matches.length))*step+2;
   empty.style.display=matches.length?'none':'block';
   menu.style.height=(h+48)+'px';list.style.height=matches.length*step+'px';
   for(let parent=list.parentElement;parent&&parent!==viewport&&parent!==menu;parent=parent.parentElement)parent.style.height=list.style.height;
   if(viewport){
    viewport.style.height=h+'px';viewport.parentElement.style.height=h+'px';viewport.scrollTop=0;
   }
   window.attachLandScroll(root);
   move(q?(matches.length?0:-1):matches.indexOf(active));
  };
  const close=(restore=false)=>{
   if(!opened)return;
   opened=false;trigger.setAttribute('aria-expanded','false');decoration();menu.style.display='none';bar.style.zIndex='';edit.blur();
   if(restore)trigger.focus({preventScroll:true});
  };
  const toggle=()=>{
   if(opened){close(true);return}
   opened=true;bar.style.zIndex='74';bar.style.overflow='visible';
   trigger.setAttribute('aria-expanded','true');decoration();menu.style.display='block';edit.value='';update();
   edit.focus({preventScroll:true})
  };
  const keys=e=>{
   if(e.isComposing||e.keyCode===229)return;
   if(e.key==='Escape')close(true);
   else if(e.key==='Tab'){close(true);return}
   else if(e.key==='ArrowDown')move(Math.min(focus+1,matches.length-1));
   else if(e.key==='ArrowUp')move(focus<0?matches.length-1:Math.max(0,focus-1));
   else if(e.key==='Enter'){const x=matches[focus];if(x)x.click()}
   else return;
   e.stopImmediatePropagation();e.preventDefault()
  };
  edit.addEventListener('input',update);box.addEventListener('click',()=>edit.focus());
  for(const x of items)x.onpointermove=()=>{if(matches.includes(x))move(matches.indexOf(x),false)};
  dropdown15={toggle,close,keys,bar,menu,trigger,isOpen:()=>opened};
 }
 document.addEventListener('keydown',e=>{
  const d=dropdown15;
  if(d?.isOpen())d.keys(e);
  else if(d&&e.target===d.trigger&&e.key==='ArrowDown'){e.preventDefault();e.stopImmediatePropagation();d.toggle()}
 },true);
 document.addEventListener('click',e=>{
  const d=dropdown15;if(!d?.isOpen()||d.bar.contains(e.target))return;
  d.close();if(!e.target.closest('[data-op="tab"],[data-op="popup"],[data-op="mine"],[data-op="capital"]')){e.stopImmediatePropagation();e.preventDefault()}
 },true);
 window.addEventListener('blur',()=>dropdown15?.close());


 document.addEventListener('click',allEvent,true);document.addEventListener('keydown',allEvent,true);
 function publish(root,job){
  const {rev,S,reset}=job;
   if(reset){typed.clear();listOffsets.clear();winPositions.clear()}
   else if(shown?.popup){
    if(!S.popup&&S.place===shown.place){typed.delete(shown.place+'-'+shown.popup);listOffsets.delete(shown.listKey)}
    else if(shown.key)listOffsets.set(shown.listKey,job.positions?.get(shown.key)||0)
   }
   const listKey=S.place+'-'+S.popup+'-'+(S.filter||'');let scrollKey;
  const reading=S.mode==='choose'?S.candidateView||S.candidate:currentPick(C,S).view;
  const positions=job.positions||new Map();
  for(const box of document.querySelectorAll('[data-scroll-viewport]')){
   const name=box.parentElement.dataset.name||'';
   const sameDetail=shown && shown.place===S.place&&shown.room===S.room&&shown.mode===S.mode&&shown.reading===reading;
   const preserve=!reset&&shown?.top===S.all12.page&&shown?.topState===[S.all12.home,S.all12.homes[S.all12.home]?.view,S.all12.group,S.all12.purpose,S.all12.lawQuery,S.all12.pop].join('|')&&shown?.place===S.place&&(name.includes('effect_scroll')?sameDetail:
     name.includes('areas')||(shown?.room===S.room&&shown?.mode===S.mode));
   if(box.closest('[data-name=ssyx17_selector_land]')){scrollKey=box.dataset.scrollViewport;box.scrollTop=listOffsets.get(listKey)||0;continue}
     const keepArea=!reset&&shown?.top===S.all12.page&&(
       name.startsWith('ssyx22_hlevels')||name.startsWith('ssyx22_inside')||
       box.querySelector('[data-op="group"],[data-op="opt"]')||
       box.querySelector('[data-instance*="root/4/14/0/5/"],[data-instance*="root/4/11/0/11/4/"],[data-instance*="root/4/11/0/11/5/"]'));
     box.scrollTop=preserve||keepArea?(positions.get(box.dataset.scrollViewport)||0):0;
  }
  window.attachLandScroll(root);placePopup(S,rev,post);
   decorateEffects(root,rev);
   bindAll(root,rev);bindDropdown15(root,S);field17(S,rev,post);finish17(root,S);
   const title=document.querySelector('header strong');
   if(title)title.textContent=({home:'庄园建设',law:'共和国法',company:'商会管理',land:'地产建设',market:'市场供需'})[S.all12.page];
   for(const [i,pct]of D.xp.entries()){
    const bar=document.querySelector('[data-name=ssyx22_track_'+i+']');if(!bar)continue;
    bar.style.backgroundImage='url("'+D.bar[1]+'"),url("'+D.bar[0]+'")';
    bar.style.backgroundSize=pct+'% 100%,100% 100%';bar.style.backgroundRepeat='no-repeat';bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuenow',pct);
   }
   for(const [name,desc] of [['ssyx_land_capacity','增加普通区划容量'],['ssyx20_less','撤销一次普通区划扩容']]){
    document.querySelector('[data-name="'+name+'"]')?.setAttribute('aria-label',desc);
   }
  shown={top:S.all12.page,topState:[S.all12.home,S.all12.homes[S.all12.home]?.view,S.all12.group,S.all12.purpose,S.all12.lawQuery,S.all12.pop].join('|'),reading,room:S.room,mode:S.mode,place:S.place,popup:S.popup,listKey,key:scrollKey};
  document.body.dataset.frame=rev;
  post('land-ready',rev);
 }
 async function start(root,job){
  GC_PREVIEW.model.tree=root;
  
  for(const src of ['interactive/ck3_save.js','interactive/paint.js','interactive/view.js','interactive/native.js'])
   await new Promise((ok,bad)=>{const s=document.createElement('script');s.src=window.SSYXBook.url(src.split('/').pop());s.onload=ok;s.onerror=()=>bad(Error('读取渲染器失败'));document.body.append(s)});
  await window.GuanchuangReader.mounted;
  publish(root,job);
 }
 // Combine only consecutive uncommitted selections. The outer dispatcher
 // won't admit edits against a target whose selection hasn't been published.
 let turn=0;
 function schedule(){
   if(running||turn)return;
   let fired=false;
   function run(){ if(fired)return; fired=true; clearTimeout(backup); drain(); }
   const backup=setTimeout(run,80);
   turn=requestAnimationFrame(run);
 }
 async function drain(){
  turn=0;
  if(running)return;
  running=true;
  try{
   if(pending){
    const job=pending;pending=null;
    try{
     const root=await buildTree(job.S);
     if(job.rev!==latest)return;
     if(!shown)await start(root,job);
     else {
      job.positions=visibleScroll();
      await GuanchuangReader.changeTree(root,()=>job.rev===latest,()=>publish(root,job));
     }
    }catch(err){
     console.error(err);
     post('land-error',job.rev,{message:err.message});
    }
   }
  }finally{running=false;if(pending)schedule()}
 }
 addEventListener('message',event=>{
  const job=event.data;
  if(event.source!==parent||job?.type!=='land-update'||job.rev<=latest)return;
  latest=job.rev;pending=job;schedule();
 });
 post('land-listening',0);


})().catch(e=>{el('notice').textContent=e.message;parent.postMessage({type:'land-error',rev:0,message:e.message},'*')});
