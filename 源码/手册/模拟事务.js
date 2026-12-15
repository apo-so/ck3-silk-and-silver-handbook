const el=id=>document.getElementById(id);
// Per-province state. Only the save-derived Venice starts with districts.

// The switch only changes the isolated preview. Save-derived ownership stays untouched.
const many14=typeof location==='undefined'||new URLSearchParams(location.search).get('sample')!=='original';
const mode14=many14?'multi':'original';
const extra14=[
 ['威尼托','castle_holding','castle_02'],
 ['穆拉诺','city_holding','city_02'],['布拉诺','church_holding','temple_01'],
 ['利多','castle_holding','castle_01'],['托尔切洛','city_holding','city_01'],
 ['基奥贾','castle_holding','castle_02'],['朱代卡','church_holding','temple_02']
];
const labels14={land:'我的直辖',home:'我的住所',market:'我的市场'};
function config14(C){
 if(many14)extra14.forEach(([name,initial],i)=>C.places['ex'+i]={name,county:name==='威尼托'?'威尼托':'威尼斯',initial,limit:3,market:'111',demo:true})
}
function init14(S){
 if(many14)extra14.forEach(([name,kind,b],i)=>{
  const id='ex'+i;if(S.place!==id&&!S.sites[id])S.sites[id]={...fresh(id),holding:kind,built:{[mainID]:[b]},rebuilt:[mainID],capacity:3,panel:false}
 });return S
}
function personal14(C,D,S,m){
 const k=m.page;
 if(k==='land')return Object.entries(C.places).flatMap(([id,p])=>{
  const s=id===S.place?S:S.sites[id];if(!s?.holding)return [];
  return [[id,p.name,p.name+' · '+C.holdings[s.holding].label+' · '+p.county]]
 });
 if(k==='home')return (many14?['43','42','39','51','69','314','50']:[D.myHome]).map(id=>[id,D.homes[id].name.split(' · ')[0],D.estateTitle[id]]);
 if(k==='market')return (many14?['111','58','490','117','396','0','2']:Object.keys(D.markets).filter(id=>D.markets[id].owned)).map(id=>[id,D.markets[id].name,D.markets[id].name+' · '+D.markets[id].region+' #'+id]);
 return []
}
const key='ssyx.cp17.r18.'+mode14+'.land';
const mainID='6211';
const fresh=(place='2517')=>({version:8,place,holding:place==='2517'?'castle_holding':null,room:mainID,capacity:place==='2517'?4:1,
 built:{},removed:[],rebuilt:[],picks:{},mode:'built',candidate:null,sites:{},history:[],panel:place!=='2517',draft:null,popup:null,filter:'',focusID:null});
const placeName=(C,S)=>C.places[S.place].name;
const activeType=(C,S)=>C.holdings[S.holding||'castle_holding'];
const rootType=(C,S)=>buildingList(C,S)[0];
const family=k=>(k||'').replace(/\d+$/,'');
const buildingList=(C,S,id=S.room)=>S.built[id]||C.districts[id]||[];
const rowVals=(C,k)=>{const b=C.rows[k].bindings;return {name:b['Scope.BuildingType.GetNameNoTooltip'],level:b['Scope.BuildingType.GetLevel'],icon:b['Scope.BuildingType.GetTypeIcon']}};
const currentPick=(C,S)=>{
 const g=buildingList(C,S),p=S.picks[S.room];return p&&g.includes(p.actual)?p:{actual:g[0],view:g[0]}
};
const neighbors=(C,k,d)=>{const a=C.levels[k]||[k];return a[a.indexOf(k)+d]};
const choiceList=(C,S)=>{
 const existing=new Set(buildingList(C,S).map(family));
 const types=S.room===mainID?activeType(C,S).options:C.candidates[S.room];
 return (types||[]).filter(k=>C.rows[k]&&!existing.has(family(k)));
};
// Apply only the change in slots supplied by this building. Preserve the existing district's extra grants.
function slotsAfter(C,S,type){
 const original=C.districts[S.room][0],nominal=C.baseSlots[type];
 const extra=S.rebuilt.includes(S.room)?0:Math.max(0,C.limits[S.room]-(C.baseSlots[original]??C.limits[S.room]));
 return (nominal??C.limits[S.room])+extra
}
const slotLimit=(C,S)=>slotsAfter(C,S,rootType(C,S));
function landChange(C,S,type){
 const members=buildingList(C,S).slice(1),slots=slotsAfter(C,S,type),level=+rowVals(C,type).level;
 const blocked=members.length>slots;
 const above=members.filter(k=>C.hostFloor[k]>level).map(k=>rowVals(C,k).name);
 let hint='附属建筑槽 '+slotLimit(C,S)+' → '+slots+'，现有 '+members.length+' 座。';
 if(blocked)hint+='空位不足，不能保留全部附属建筑。';
 else if(above.length)hint+='保留'+above.join('、')+'。低于其建造等级，实际生效情况待游戏核对。';
 return {blocked,hint,slots};
}
const hasSpace=(C,S)=>buildingList(C,S).length < slotLimit(C,S)+1;
const installedRoom=(C,S,id)=>!!S.holding&&Object.hasOwn(C.districts,id)&&(id===mainID||(!S.removed.includes(id)&&
 (S.rebuilt.includes(id)||(S.place==='2517'&&!id.startsWith('sim-')))));
const regularUsed=(C,S)=>Object.values(C.regularRooms).filter(k=>installedRoom(C,S,k)).length;
const vacancies=(C,S)=>Math.max(0,S.capacity-regularUsed(C,S));
const labelOf=(C,S,k)=>k===mainID?activeType(C,S).area:C.labels[k];
function planFor(C,S,k){
 const spec=C.holdings[k];
 const incompatible=Object.entries(C.regularRooms).filter(([kind,id])=>installedRoom(C,S,id)&&!spec.allowed.includes(kind+'_district')).map(([,id])=>id);
 const existing=S.holding?buildingList(C,S,mainID).slice(1):[];
 const offered=existing.filter(x=>spec.options.includes(C.levels[x][0]));
 const retain=offered.slice(0,C.baseSlots[spec.first]);
 const removed=existing.filter(x=>!retain.includes(x));
 return {spec,incompatible,retain,removed,demolition:incompatible.flatMap(id=>buildingList(C,S,id)).length+removed.length};
}
function removeRoom(S,id){
 S.removed=[...new Set([...S.removed,id])];delete S.picks[id];delete S.built[id];
 S.rebuilt=S.rebuilt.filter(k=>k!==id);
}
function commitType(C,S){
 if(!S.panel||!C.holdings[S.draft]||S.draft===S.holding)return false;
 const p=planFor(C,S,S.draft);
 for(const id of p.incompatible)removeRoom(S,id);
 S.holding=S.draft;S.draft=null;S.panel=false;S.room=mainID;S.mode='built';S.candidate=null;
 S.built[mainID]=[p.spec.first,...p.retain];S.rebuilt=[...new Set([...S.rebuilt,mainID])];
 delete S.picks[mainID];return true;
}
function switchPlace(S,place){
 if(place===S.place)return {...S,panel:!S.holding,popup:null,filter:'',focusID:null,draft:null,mode:'built'};
 const {sites,history,...current}=S;
 const all={...sites,[S.place]:current},next=all[place]||fresh(place);delete all[place];
 return {...next,sites:all,history,mode:'built',panel:!next.holding,draft:null,candidate:null,focusID:null,popup:null,filter:'',returnTo:S.place}
}
function popupRows(C,S){
 let a=[];
 if(S.popup==='home')a=Object.entries(C.homes).map(([id,h])=>[id,h.name,'住所头衔 '+h.title+'，已建 '+h.buildings+' 座建筑']);
 else if(S.popup==='market')a=Object.entries(C.marketItems).map(([id,name])=>[id,name,'威尼斯市场 · '+name+'　'+(C.marketReadings?.[id]||'本市场暂无此商品的交易数据')]);
 else if(S.popup==='record')a=S.history.map((h,i)=>['log'+i,h,h]);
 else for(const [id,p] of Object.entries(C.places)){
   const t=(id===S.place?S:S.sites[id]||fresh(id)).holding;
   if(S.popup==='empty'&&t)continue;
   let text=p.name+'　·　'+p.county+'　·　'+(t?C.holdings[t].label:'空地产');
   a.push([id,text,text])
 }
 return a.filter(x=>x[1].toLowerCase().includes((S.filter||'').trim().toLowerCase()))
}



function matching(C,S){return choiceList(C,S).filter(x=>rowVals(C,x).name.toLowerCase().includes((S.buildFilter||'').toLowerCase()))}

// In this save-derived model only the toolkit can adjust capacity. Keep the original province floor.
const roomBonus=(C,S)=>Math.max(0,S.capacity-C.places[S.place].limit);
const canContract=(C,S)=>!!S.holding&&roomBonus(C,S)>0&&vacancies(C,S)>0;

const pagesA=['land','home','market','company','law'];
const initM=()=>({page:'land',home:'43',market:'111',homes:{},orders:{},good:'wood',measure:'net',metric:'demand',filter:'all',findGood:'',group:9,laws:{},lawQuery:'',scheduled:false,current:'family',purpose:'family',done:{},nick:'',pop:null,edit:null,log:[],pickers:{}});
const initHome=(D,m,id=m.home)=>m.homes[id]??={...structuredClone(D.homes[id]),parent:D.homes[id].main,now:D.homes[id].main,view:D.homes[id].main,pick:null};
const changeRoom=(h,k,select=true)=>{h.now=h.view=k;h.pick=null;if(select)h.parent=k};
const fam=(D,k)=>D.rows[k]?.family;
const placed=(h)=>[h.main,...h.outs,...Object.values(h.ins).flat()].filter(Boolean);
const insideKey=(D,h)=>fam(D,h.parent);
const isInternal=(D,k)=>D.rows[k]?.kind==='internal';
const choicesA=(D,h,mode)=>{
 const used=new Set(placed(h).map(k=>fam(D,k)));
 return Object.keys(D.chains).filter(k=>{
  const x=D.rows[k];
  return x.ops.includes('build')&&x.types.includes(h.kind)&&!used.has(k)&&(mode==='in'?isInternal(D,k)&&x.parent===insideKey(D,h):x.kind==='external');
 });
};
const freeA=(h,mode)=>(mode==='in'?h.ins[h.parent]||[]:h.outs.slice(0,h.outsideOpen??h.outs.length)).filter(x=>!x).length;
function estateChange(D,h,k){
 const dst=D.rows[k],inside=h.ins[h.main]||[];
 const outside=Math.min(h.outsideMax,Math.max(0,h.outsideBase+dst.externalTotal));
 const cut=(a,i,tag)=>a.map((id,j)=>id&&j>=i?tag+(j+1)+'（'+D.rows[id].name+'）':'').filter(Boolean);
 const touched=[...cut(inside,dst.slots,'室内槽 '),...cut(h.outs,outside,'室外槽 ')];
 const hint='室内槽 '+inside.length+' → '+dst.slots+'，室外可用总数 '+h.outsideOpen+' → '+outside+'。'+
   (touched.length?'以下槽位已有建筑，无法降级。'+touched.join('、'):'保留已有建筑。');
 return {outside,blocked:touched.length>0,hint,touched};
}

// Keep the slot address in the selection even if the occupied list is sparse.
const slots18=(h,mode)=>mode==='in'?(h.ins[h.parent]||[]):h.outs.slice(0,h.outsideOpen);
const match18=(D,h)=>choicesA(D,h,h.pick).filter(k=>{
 const q=(h.query18||'').trim();
 return !q||D.chains[k].some(v=>D.rows[v].name.includes(q))
});
function choose18(D,h,mode,index){
 if(!['in','out'].includes(mode))return '';
 const slots=slots18(h,mode),i=index==null?slots.indexOf(''):Number(index);
 if(!Number.isInteger(i)||slots[i]!=='')return '这处位置目前不可用。';
 const a=choicesA(D,h,mode);if(!a.length)return '此处没有其他可建建筑。';
 if(!h.pick)h.before18={parent:h.parent,now:h.now,view:h.view};
 h.pick=mode;h.slot18=i;h.query18='';h.now=h.view=a[0];
 return (mode==='in'?'室内槽位 ':'室外地块 ')+(i+1)+'　选择建筑后可直接建造。'
}
function limit18(D,h,op,k){
 if(!k)return '';
 const x=D.rows[h.now];
 if(x.kind==='main'){
  const check=estateChange(D,h,k);
  return check.blocked?'请先腾出'+check.touched.join('、'):''
 }
 if(op==='build'||x.kind==='internal')return '';
 const keep=op==='remove'?0:D.rows[k].slots;
 const used=(h.ins[h.now]||[]).slice(keep).filter(Boolean);
 return used.length?'请先移除室内的'+used.map(s=>D.rows[s].name).join('、'):''
}


const actionHome=(D,h,op)=>{
 const x=D.rows[h.now];if(!x)return null;
 if(x.kind==='main'&&h.now===h.main&&!h.pick){
  if(op!=='up'&&op!=='down')return null;
  const k=op==='up'?x.next[0]:x.prev;
  if(!k||![h.now,k].includes(h.view)||D.rows[k]?.kind!=='main'||D.rows[k].family!==x.family)return null;
  return k
 }
 if(op==='build')return h.pick&&freeA(h,h.pick)&&choicesA(D,h,h.pick).includes(h.now)?h.now:null;
 if(h.pick||!placed(h).includes(h.now))return null;
 if(op==='up'&&x.next.length>1&&h.view===h.now)return null;
 if(op==='up')return x.next.find(k=>D.rows[k].ops.includes('up')&&(h.view===k||h.view===h.now))||null;
 if(op==='down'&&x.ops.includes('down')&&(h.view===h.now||h.view===x.prev))return x.prev;
 if(op==='remove'&&x.ops.includes('remove')&&h.view===h.now)return 'remove';
 return null
};
function editHome(D,h,op){
 const old=h.now,x=D.rows[old],next=actionHome(D,h,op);
 if(!next)return '当前选择不支持此操作。';
 const guard=limit18(D,h,op,next);if(guard)return guard;
 if(x.kind==='main'){
  if(h.main!==old||!['down','up'].includes(op))return '不能单独拆除主楼。';
  const target=D.rows[next],check=estateChange(D,h,next);
  if(check.blocked)return check.hint;
  const members=h.ins[old]||[];
  h.ins[next]=Array.from({length:target.slots},(_,i)=>members[i]||'');
  delete h.ins[old];h.main=next;h.outsideOpen=check.outside;
  changeRoom(h,next);
  return (op==='up'?'主楼升级至':'主楼回退至')+target.name+' '+target.level+' 级。'+check.hint
 }
 const indoor=isInternal(D,old),slots=indoor?h.ins[h.parent]:h.outs;
 const index=op==='build'?h.slot18:slots.indexOf(old);
 if(op==='build'&&(!Number.isInteger(index)||slots18(h,h.pick)[index]!==''||!match18(D,h).includes(old)))return '请重新选择空位与建筑。';
 if(index<0)return '请重新选择建筑。';
 const sub=op==='build'?[]:h.ins[old]||[],keep=next==='remove'?0:D.rows[next].slots;
 if(sub.slice(keep).some(Boolean))return '此操作会移除已用室内槽，请先处理对应室内建筑。';
 if(op!=='build')delete h.ins[old];
 slots[index]=next==='remove'?'':next;
 if(next==='remove'){changeRoom(h,indoor?h.parent:h.main);return '已拆除'+x.name+'，空位已恢复。'}
 if(!indoor)h.ins[next]=Array.from({length:keep},(_,i)=>sub[i]||'');
 changeRoom(h,next,!indoor);
 return (op==='build'?'已建造':op==='up'?'已升级为':'已回退为')+D.rows[next].name+' · '+D.rows[next].level+' 级'
}
const numberA=x=>Number((x||0).toFixed(2)).toLocaleString('zh-CN',{maximumFractionDigits:2});
const shortage=(D,m,g,id=m.market)=>Math.max(0,(D.markets[id].goods[g]?.gap||0)-(m.orders[id]?.[g]?.amount||0));
const outstanding=(m,id,g)=>Object.values(m.orders).reduce((s,book)=>s+(book[g]?.lots?.[id]||0),0);
const surplus=(D,m,id,g)=>Math.max(0,(D.markets[id].goods[g]?.spare||0)-outstanding(m,id,g));
function supplyOne(D,m,g){
 let left=shortage(D,m,g);if(left<=0)return 0;
 const lots={};let amount=0;
 for(const id of D.sources[g]){
  if(id===m.market)continue;
  const n=Math.min(left,surplus(D,m,id,g));if(n<=0)continue;
  lots[id]=n;amount+=n;left-=n;if(left<.001)break;
 }
 if(amount>0){
  const orders=(m.orders[m.market]??={}),o=(orders[g]??={amount:0,lots:{}});
  o.amount+=amount;for(const [id,q] of Object.entries(lots))o.lots[id]=(o.lots[id]||0)+q;
 }
 return amount
}
const lawCurrent=(D,m,i)=>m.laws[i]||D.groups[i].current;
const matchLaw=(D,g,q)=>!q||g.name.includes(q)||g.options.some(k=>D.laws[k].name.includes(q));
const picker=(m,k)=>m.pickers[k]??={offset:0,query:''};
const collection=(D,m,k)=>{
 let a=[];
 if(k==='market')a=[...new Set([...D.favorites,...Object.keys(D.markets)])].map(id=>[id,D.markets[id].name+' · '+D.markets[id].region+' #'+id]);
 if(k==='home')a=[...new Set([...D.featured,...Object.keys(D.homes)])].map(id=>[id,D.estateTitle[id]]);
 if(k==='record')a=m.log.map((v,i)=>['log'+i,v]);
 if(k==='award')a=[['yes','接受新的称号「'+D.event[m.event].nick+'」'],['no','保留现有称号']];
 const q=m.pickers[k]?.query||'';return a.filter(v=>v[1].includes(q))
};
function applyAll(D,m,op,x,val){
 const h=initHome(D,m),group=D.groups[m.group];
 const go=page=>{m.page=page;m.pop=null;m.edit=null};
 const close=()=>{m.pop=null;m.edit=null};
 const select=(k,id)=>{if(k==='home'){m.home=id;initHome(D,m)}else{m.market=id;m.filter='all';m.findGood='';m.good=D.markets[id].goods.wood?'wood':Object.keys(D.markets[id].goods)[0]||'wood'};go(k)};
 const record=s=>{m.log=[s,...m.log].slice(0,30);return s};
 if(op==='tab'){go(x);if(x==='market')m.back=false;return ''}
 if(op==='mine'){select(x,x==='home'?D.myHome:D.myMarket);return x==='home'?'已定位雅典住所。':'已定位首都市场。'}
 if(op==='popup'){m.pop=x;m.edit=null;picker(m,x);return ''}
 if(op==='return'){go('land');return ''}
 if(op==='close'){close();return ''}
 if(op==='input'){m.edit=x;return '输入名称，按回车查找，Esc 取消。'}
 if(op==='clear'||op==='submit'){
  const key=op==='clear'?x:m.edit;m.edit=null;
  if(val===null&&op==='submit')return '已取消输入。';
  const txt=op==='clear'?'':String(val||'').trim();
  if(key==='laws'){
   m.lawQuery=txt;let found=D.groups.findIndex(z=>matchLaw(D,z,txt));if(found>=0&&txt)m.group=found;
   return found<0?'没有匹配的法组或法档。':''
  }
  if(key==='goods'){
   m.findGood=txt;m.filter='all';const found=Object.keys(D.goods).find(k=>D.goods[k].includes(txt));if(txt&&found)m.good=found;
   return found?'':'没有匹配的商品。'
  }
  if(key){let p=picker(m,key);p.offset=0;p.query=txt}
  return ''
 }
 if(op==='prev'||op==='next'){const p=picker(m,m.pop);p.offset+=op==='prev'?-4:4;p.offset=Math.max(0,p.offset);return ''}
 if(op==='choose'){
  if(m.pop==='award'){if(x==='yes')m.nick=D.event[m.event].nick;close();return record('称号选择 · '+(x==='yes'?m.nick:'保留原称号'))}
  if(m.pop==='home'||m.pop==='market')select(m.pop,x);
  return ''
 }
 if(op==='resetView'){h.view=h.now;return '已返回当前建筑。'}
 if(op==='route18'&&D.chains[D.rows[h.now].family].includes(x)){h.view=x;return '预览 '+D.rows[x].name+' 路线。'}
 if(op==='refresh18'){
  h.outsideOpen=Math.min(h.outsideMax,D.geo18[h.kind].base+D.rows[h.main].externalTotal);
  if(!h.pick&&!placed(h).includes(h.now))changeRoom(h,h.main);
  if(!D.chains[D.rows[h.now].family].includes(h.view))h.view=h.now;
  return '已刷新 '+h.name+'，保留当前选择。'
 }
 if(op==='cancel18'){
  const prev=h.before18||{parent:h.main,now:h.main,view:h.main};
  Object.assign(h,prev,{pick:null,query18:'',slot18:null,before18:null});return '已取消，原建筑未改变。'
 }
 if(op==='main'){changeRoom(h,h.main);return ''}
 if(op==='vacant'){const [mode,i]=x.split(':');return choose18(D,h,mode,i)}
 if(op==='search18'){
  if(!h.pick)return '';
  h.query18=String(val||'').slice(0,50);const a=match18(D,h);
  if(a.length&&!a.includes(h.now))h.view=h.now=a[0];
  return a.length?'匹配 '+a.length+' 个可建类型。':'没有匹配的建筑。'
 }
 if(op==='parent'){changeRoom(h,h.parent);return ''}
 if(op==='ext'||op==='in'){changeRoom(h,x,op==='ext');return ''}
 if(op==='level'){if(D.chains[fam(D,h.now)].includes(x))h.view=x;return x===h.now?'查看当前等级。':'预览该级，尚未写入。'}
 if(op==='opt'){if(!h.pick||!match18(D,h).includes(x))return '';h.now=h.view=x;return '建造从第一级开始。'}
 if(op==='empty')return choose18(D,h,x);
 if(op==='modify')return record(h.name+' · '+editHome(D,h,x))
 if(op==='purpose'){m.purpose=x;return '查看'+D.laws['company_purpose_'+x].name+'的效果。'}
 if(op==='instant'){m.purpose=m.current=x;return record('商会宗旨已切换为'+D.laws['company_purpose_'+x].name+'。')}
 if(op==='decision'){
  m.done[x]=true;m.event=x;m.pop='award';picker(m,'award');
  return record('已模拟「'+D.event[x].title+'」的奖励事件，不消耗威望。')
 }
 if(op==='group'){m.group=+x;return ''}
 if(op==='locate'){m.lawQuery='';m.group=D.groups.findIndex(g=>g.options.includes(D.proposal));return '已定位原案，不改变现行法律。'}
 if(op==='enact'&&group.options.includes(x)){m.laws[m.group]=x;return record(group.name+' · 已切换为'+D.laws[x].name+'，原议案不变。')}
 if(op==='schedule'){m.scheduled=true;return record('议案截止日已模拟提前到 1066.9.16，保留当前票势。')}
 if(op==='metric'||op==='measure'||op==='filter'){m[op]=x;if(op==='filter')m.findGood='';return ''}
 if(op==='focus'){m.market='111';m.filter='all';m.findGood='';m.good=x;m.back=true;go('market');return '已定位威尼斯市场 · '+D.goods[x]}
 if(op==='good'){m.good=x;return D.markets[m.market].goods[x]?'':'本市场没有该商品交易记录。'}
 if(op==='supply'){
  const target=D.markets[m.market];let cnt=0;
  if(x==='clear'){cnt=Object.keys(m.orders[m.market]||{}).length;delete m.orders[m.market];return record(target.name+' · 撤回 '+cnt+' 项研学委托。')}
  for(const key of x==='one'?[m.good]:Object.keys(target.goods))if(supplyOne(D,m,key)>0)cnt++;
  return record(target.name+' · '+(cnt?'已模拟新增 '+cnt+' 项调入委托。':'没有可补的缺口或无可用余货。'))
 }
 return ''
}

