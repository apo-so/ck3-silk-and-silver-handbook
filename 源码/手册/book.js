'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)), {chapters,refs,groups,goods,sha,welcome}=window.HANDBOOK;
const ids=['home',...chapters.map(x=>x.id),'about'], find=id=>chapters.find(x=>x.id===id), num=x=>String(x).padStart(2,'0'), label=id=>find(id)?.name||(id==='about'?'版本与查证':'总览'), esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'), art=x=>window.SSYXBook.url('art/'+x+'.png');
let routeId='home',here,photo=0,lessonPage=1;
const nav=id=>'<a data-link="'+id+'" href="#'+id+'"><span class="num">'+(id==='home'?'◆':num(ids.indexOf(id)))+'</span>'+label(id)+'</a>';
$('#toc').innerHTML=nav('home')+'<div class="label">准备</div>'+nav('start')+nav('target')+'<div class="label">五个分页</div>'+ids.slice(3,8).map(nav).join('')+'<div class="label">随手查</div>'+nav('log')+nav('about');
const jump=(id,t,cl='alt')=>'<a class="'+cl+'" href="#'+id+'">'+t+'<span aria-hidden="true">→</span></a>';
const launch=(id,t)=>'<button class="cta" data-play="'+id+'">'+t+' <span aria-hidden="true">↗</span></button>';
const st=(t,r='')=>'<div class="st"><h2>'+t+'</h2>'+(r?'<span class="sub">'+r+'</span>':'')+'</div>';
const mark=(s,click=true)=>'<'+(click?'button data-section="sources"':'span')+' class="mark '+({'实机核对':'game','离线演练':'web','待核':'wait'}[s]||'')+'">'+s+'</'+(click?'button':'span')+'>';
const pathline=s=>'<div class="quick"><b>游戏路径</b><div class="route">'+s.split(' › ').map(x=>'<span>'+x+'</span>').join('<i>›</i>')+'</div></div>';
const note=s=>'<div class="warn"><b>操作提醒</b><p>'+s+'</p></div>';
const pagers=(i)=>'<div class="pager">'+(i>0?'<a href="#'+ids[i-1]+'">← '+label(ids[i-1])+'</a>':'<span></span>')+(i<ids.length-1?'<a href="#'+ids[i+1]+'">'+label(ids[i+1])+' →</a>':'<a href="#home">回到首页 ↑</a>')+'</div>';
const teasers={land:'造空地产、改建主楼，分清扩容与拆区。',estate:'选择住所，分清室内槽与室外地块。',market:'查 44 种商品，处理单项或全市场短缺。',company:'比较四种宗旨，直接开启三项声誉事件。',law:'查 17 组法律，区分现行法与表决原案。',log:'核对结果，排查空位、按钮和搜索问题。'};
const paragraphs=parts=>parts.map(t=>'<p>'+esc(t)+'</p>').join('');
function home(){
 const {intro,why,scope,wood}=welcome;
 return `<div class="hero start" style="--art:url('${art('tgp_silk_road')}')"><div class="rubric">研学工具包　·　交互式玩家手册</div><h1>丝绸与白银</h1><p id="intro">这本手册可以直接动手试。选一章，跟着提示操作观窗，无需启动游戏。<br>${esc(intro)}</p></div>
 <section id="why" class="reader-copy">${st('为什么做这套研学工具包？')}${paragraphs(why.slice(0,-1))}<p class="purpose">${esc(why.at(-1))}</p></section>
 <section class="reader-copy" id="scope">${st('先试一遍，还是直接进游戏？')}<p>${esc(scope)}</p>${pathline(find('start').route)}<div class="row">${jump('start','第一次使用','cta')}${jump('target','选对目标')}</div></section>
 <section class="home-lab reader-copy" id="wood"><div><h3>第一次练习，先看威尼斯的木料</h3>${paragraphs(wood)}</div>${jump('market','跟着市场一章试一遍','cta')}</section>
 <section>${st('你想做什么？','按要改变的对象选章节')}<div class="tiles">${chapters.slice(2).map((x,i)=>`<a class="tile" href="#${x.id}"><div class="art" style="background-image:url('${art(x.art)}')"><span class="numplate">${num(i+3)}</span></div><div class="tiletxt"><h3><img class="portrait" src="${art(x.icon)}" alt="">${x.name}<span>↗</span></h3><p>${teasers[x.id]}</p></div></a>`).join('')}</div></section>
 ${pagers(0)}`
}


function catalogs(x){
 if(!['law','market'].includes(x.id))return '';
 const m=x.id==='market',q=m?'商品':'法组与档位';
 return `<section id="catalog">${st(m?'44 种商品':'17 组法律与 70 个档位')}<input type="search" class="filter" id="lookup" placeholder="${m?'输入商品名，如「木料」':'输入法组或档位，如「驱逐」'}" aria-label="查找${q}"><div id="total" class="note" aria-live="polite"></div><div id="records" class="${m?'goods':'groups'}"></div><p class="note">${m?'索引列出游戏中的商品名称。各市场有没有记录、有没有余量，请看当前市场的需求页。':'名称按法组排列。当前生效与可切换状态以游戏为准。'}</p></section>`
}
function fill(filter=''){
 const list=$('#records');if(!list)return;
 const q=filter.trim();let n=0;
 if(routeId==='market'){
 const items=goods.filter(g=>g[1].includes(q));n=items.length;
 list.innerHTML=items.map(([key,t])=>'<span><img alt="" loading="lazy" src="'+art('trade_good_'+key)+'">'+t+'</span>').join('');
 $('#total').textContent=n?'找到 '+n+' 种商品':'没有匹配的商品。清空后查看全部。'
 }else{
 let g=groups.filter(g=>g.flat().some(t=>t.includes(q)));
 list.innerHTML=g.map(([title,v])=>'<div class="group"><b>'+title+'</b><span>'+v.map(s=>q&&s.includes(q)?'<mark>'+s+'</mark>':s).join('　·　')+'</span></div>').join('');
 $('#total').textContent=g.length?'显示 '+g.length+' 个法组及其全部档位':'没有匹配的法档。清空后查看全部。'
 }}
function evidence(x){return `<section id="evidence">${st('实机对照','点击图片放大，可用方向键切换')}<p class="story">${x.story}</p><div class="proofgrid ${x.images.length%2?'':'two'}">${x.images.map(([id,t],i)=>`<button data-photo="${i}"><img loading="lazy" width="320" style="width:100%" src="${window.SSYXBook.url('frames/'+id+'.png')}" alt="${t}"><em>${id[0]<'h'?'R21b':'R21c'}</em>${t}</button>`).join('')}</div></section>`}
function sources(x){return `<section id="sources"><details class="panel"><summary>本章依据与复验位置</summary>${x.refs.map(k=>{let [s,a,t]=refs[k];return '<div class="ref">'+mark(s,false)+'<div><b>'+a+'</b>'+t+'</div></div>'}).join('')}<p class="note">玩家手册 1.0.0 · CK3 1.21.2，内置五页操作样本。<a href="#about">查看版本和证据范围 →</a></p></details></section>`}
function chapter(x){
 const i=ids.indexOf(x.id);
 return `<div class="hero compact" style="--art:url('${art(x.art)}')"><div class="rubric">${num(i)}　${x.name}</div><h1>${x.heading}</h1></div><div id="lead" class="reader-copy">${paragraphs(x.lead)}</div>${pathline(x.route)}
 <nav class="local" aria-label="本章定位"><a href="#${x.id}/steps">怎么操作</a><a href="#${x.id}/detail">条件与分支</a>${catalogs(x)?'<a href="#'+x.id+'/catalog">'+(x.id==='law'?'法律索引':'商品索引')+'</a>':''}<a href="#${x.id}/evidence">实机对照</a><a href="#${x.id}/sources">查证依据</a></nav>
 <section id="steps">${st('跟着做一次',mark('源码推断'))}<div class="walk"><ol class="steps">${x.steps.map(s=>'<li>'+s+'</li>').join('')}</ol><aside class="practice"><h3>在观窗里试试</h3><ol>${x.play.map(t=>'<li>'+t+'</li>').join('')}</ol>${launch(x.id,'放大本章观窗')}</aside></div></section>${note(x.warning)}
 <section id="detail">${st('条件与分支')}<div class="cases">${x.units.map(([a,s,t],i)=>`<article class="case" id="u${i}"><h3>${a}</h3><p>${t}</p>${mark(s)}</article>`).join('')}</div></section>${catalogs(x)}${evidence(x)}${sources(x)}${pagers(i)}`
}
function about(){
 let topics=[
 ['开局与入口','新增重要决议、独立五页窗口、研学记录及搜索事件。没有新增人物右键入口，也无需在原版伯爵领视图里找按钮。','源码推断'],
 ['建造与改建','使用原版的建筑、区划、住所和效果。研学动作可以直接建拆和升降，另给指定地产提供可撤回的普通区划扩容。改建可能删除不兼容的现有内容。','源码推断'],
 ['市场贸易','复用原版市场和商会，按游戏条件签发一年期委托。工具记录了目的地与商品，可定向撤回本人的工具委托。没有承诺永久供货。','源码推断'],
 ['商会与原版决议','以原版商队声誉决议为例，它会检查商人身份、商会宗旨、威望等级及分支经验等。工具按钮直接触发声誉事件，原版仍处理奖励和称号。','源码推断'],
 ['共和国法律','工具可以直接切换支持的法档；议会仍对它正在审议的原案投票。按钮可安排提前截止，不能替议员投赞成票。','源码推断'],
 ['离线可练','可以在样本中建造、改建、拆除、升降级、调入货物、切换宗旨、做声誉决议和改法。操作结果会保留到重置或刷新。','离线演练'],
 ['本版实机证据','沿用 R21c 选地往返、木料调入、花园建拆、放贷人预览、原案反例、主窗移动及城堡提示。R21b 只沿用明确标注的相同功能案例，旧选择列表缺陷不作为当前行为。','实机核对'],
 ['没有覆盖的情况','未逐项实测全部法律、建筑、身份、多人状态和其他 Mod 组合。R21c 的提前结算、每个搜索子窗拖动、每种货物的实际成交仍待核。网页不能给出引擎结果。','待核']
 ];
 return `<div class="hero compact" style="--art:url('${art('fractious')}')"><div class="rubric">09　版本与查证</div><h1>哪些改变发生在游戏里？</h1><p>本书对应 1.0.0 的 CK3 1.21.2 适配版。读完一章，可以用末尾的步骤编号和原图复查。</p></div>
 <section>${st('版本与适用范围')}<p class="intro">这本交互式手册为独立版 1.0.0，观窗仅改变练习样本。要在存档中操作，需另装《丝绸与白银研学工具包》。以下说明对应游戏内工具包正式版 <b>1.0.0</b>，适配 CK3 1.21.2。2026 年 12 月 16 日核对了城堡四级基准和开罗市场委托。威尼斯演练沿用原样本，实机截图保留各自拍摄时的版本。描述文件未列出作者、工坊编号或独立依赖。本书不推断工坊发布状态或未启用相关游戏内容时的行为。</p>
 <p class="intro">原有五页的实机记录来自较早版本。新版市场委托已在开罗复测，其他功能没有全部重测。与本机原版在扫描范围内未发现同路径文件或同类同键覆盖。工具仍会改变原有世界状态，其他修改同一目标或规则的 Mod 可能影响结果。</p></section>
 <section>${st('新增内容与原版行为')}<div class="cases">${topics.map(([a,t,s])=>'<div class="case"><h3>'+a+'</h3><p>'+t+'</p>'+mark(s,false)+'</div>').join('')}</div></section>
 <section>${st('怎样复验')}<p>打开手册首页可直接在常驻观窗操作。进入游戏后，从重要决议打开工具包。先比对两处地产，再去威尼斯查看木料。法律选「驱逐」，确认现行与原案各自的标签。实机图来自受控的存档副本。章节里的 R21c 和 R21b 代表不同测试版本，图上的日期和人物决定这些数值是否能复现。</p><p class="intro">游戏图中读数、脚本允许的行为、网页可操作的样本分开记录。手册新增的导航、全文查找、演练状态栏、练习提示和原图浏览属于研学扩展。演练沿用工程的五页操作模型，布局与游戏部分控件有差异。原版图像素材归原权利人所有。</p>
 <div class="xref">${chapters.map(x=>'<a href="#'+x.id+'/sources">'+x.name+'</a>').join('')}</div>
 <p class="fine">安装版 GUI SHA-256　${sha}</p></section>${pagers(9)}`
}function menu(open){document.body.classList.toggle('menu',open);$('#shade').hidden=!open;$('[aria-label="全书目录"][data-act]').setAttribute('aria-expanded',String(open))}
function closeD(){for(let d of $$('dialog[open]'))d.close()}
function render(){
 const previous=here?.id;
 const [id,anchor]=location.hash.slice(1).split('/');routeId=ids.includes(id)?id:'home';here=find(routeId);
 closeD();menu(false);syncReader(previous!==here?.id);$('#place').textContent=routeId==='home'?'五页观窗':label(routeId);document.title=label(routeId)+' · 丝绸与白银研学工具包交互式玩家手册';
 $$('[data-link]').forEach(a=>{if(a.dataset.link===routeId)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 $('#body').innerHTML=here?chapter(here):routeId==='home'?home():about();
 if($('#lookup')){$('#lookup').oninput=e=>fill(e.target.value);fill()}
 let go=document.getElementById(anchor||'');if(go&&$('#body').contains(go)){if(anchor==='sources')go.querySelector('details').open=true;go.scrollIntoView({block:'start'})}else $('#body').scrollTo(0,0);
}
function search(){
 const q=$('#query').value.toLowerCase().trim(),hits=[];
 function add(id,head,detail,all=false){
  const raw=(head+' '+detail).toLowerCase();if(q&&!raw.includes(q))return;
  if(!q&&!all)return;
  let start=q?Math.max(0,detail.toLowerCase().indexOf(q)-18):0;
  hits.push('<a class="hit" href="#'+id+'"><b>'+esc(head)+'</b><span>'+(start?'…':'')+esc(detail.slice(start,start+85))+(start+85<detail.length?'…':'')+'</span></a>');
 }
 if(q){
  add('home/intro','总览　·　这是什么',welcome.intro);
  add('home/why','总览　·　为什么做这套研学工具包？',welcome.why.join(''));
  add('home/scope','总览　·　网页演练与游戏',welcome.scope);
  add('home/wood','总览　·　威尼斯的木料',welcome.wood.join(''));
 }
 for(const x of chapters){
  add(x.id,x.name+'　·　'+x.heading,x.lead.join(''),true);
  add(x.id+'/steps',x.name+'　·　操作路径',x.route+' '+x.steps.join(' ')+' '+x.warning);
  x.units.forEach(([h,s,t],i)=>add(x.id+'/u'+i,x.name+'　·　'+h,t));
  add(x.id+'/evidence',x.name+'　·　实机对照',x.story+' '+x.images.map(i=>i[1]).join(' '));
  add(x.id+'/steps',x.name+'　·　离线演练',x.play.join(' '));
 }
 if(q){
  for(const [g,v] of groups)add('law/catalog','共和国　·　'+g,v.join(' · '));
  for(const [key,t] of goods)if(t.includes(q))add('market/catalog','商品　·　'+t,'在市场查看需求、进口与缺口。');
 }
 $('#hits').innerHTML=hits.join('')||'<p class="note">没有找到。试试「空位」「声誉」「原案」，或删减关键词。</p>';
 $('#hits').scrollTop=0;
}
const panel=$('#lesson'),host=$('#host');
let activeGuide=null,requested=null,readyTab=false,previousFocus=null;
const tips={1:'点城堡的 2 查看，再点向下箭头降级。',2:'在雅典点空地 4，选花园并建造。',3:'选木料，调入后可撤回委托。',4:'先点工匠看效果，再点速切生效。',5:'切换驱逐法，比较现行法和原案。'};
function hints(k){
 const s=activeGuide?.tab===k?activeGuide:chapters.find(c=>c.tab===k&&['land','market','law','company','estate'].includes(c.id));
 $('#exercise').textContent=['','地产建设','庄园建设','市场供需','商会管理','共和国'][k];
 $('#oneline').textContent=tips[k];
 $('#coach').innerHTML=s.play.map((v,i)=>'<p><b>'+num(i+1)+'</b>'+v+'</p>').join('');
 $('#footnote').textContent=(innerWidth<880?'可左右滑动查看。':'')+({1:'部分直辖关系为演示配置。',2:'雅典等住所使用独立样本。',3:'按市场余货模拟供需。',4:'商会样本独立记录宗旨和声誉。',5:'可改现行法和截止日，票数保持不变。'}[k])+'　离线演练不改存档。'
}
function frame(k){
 readyTab=false;requested=k;lessonPage=k;hints(k);
 const f=document.createElement('iframe');f.title='丝绸与白银 · 可操作观窗';f.loading='eager';f.dataset.firstPage=String(k);f.srcdoc=window.SSYXBook.page('play.html');
 host.dataset.loading='1';host.replaceChildren(f);$('#sandbox').scrollTo(0,0)
}
function send(k){
 const child=host.firstElementChild.contentWindow;
 if(typeof child.openBookPage==='function')child.openBookPage(k);
 else child.postMessage({type:'bookNavigate',id:String(k)},'*')
}
window.addEventListener('message',e=>{
 if(e.source!==host.firstElementChild?.contentWindow||e.data?.type!=='bookTab')return;
 const k=Number(e.data.id);if(!Number.isInteger(k)||k<1||k>5)return;
 readyTab=true;if(requested&&requested!==k){send(requested);return}
 delete host.dataset.loading;requested=null;lessonPage=k;hints(k)
});
function expanded(){return panel.classList.contains('lift')}
function viewMode(on){
 panel.classList.toggle('lift',on);document.body.classList.toggle('viewing',on);
 for(const el of [$('#shelf'),$('#top'),$('#body')])el.inert=on;
 panel.hidden=false;
 $('[data-act=leave]').hidden=!on;
 $('[data-act=leave]').textContent='还原大小';
 panel.setAttribute('role',on?'dialog':'region');
 if(on){panel.setAttribute('aria-modal','true');$('[data-act=leave]').focus({preventScroll:true})}
 else{panel.removeAttribute('aria-modal');if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});previousFocus=null}
}
function showTab(k){
 if(!host.firstElementChild){frame(k);return}
 if(requested===k)return;
 if(requested!==null||lessonPage!==k){
  requested=k;
  if(readyTab)send(k)
 }else hints(k)
}
function syncReader(changed){
 activeGuide=here||null;
 viewMode(false);
 if(changed && !$('#coach').hidden)toggleCoach();
 if(here)showTab(here.tab);
 else if(!host.firstElementChild)frame(1);
 else hints(lessonPage);
}
function lesson(id){
 previousFocus=document.activeElement;
 activeGuide=id?find(id):here;
 viewMode(true);
 showTab(id&&activeGuide?activeGuide.tab:lessonPage);
}
function leave(){activeGuide=here||null;viewMode(false);hints(lessonPage)}

function toggleCoach(){
 const el=$('#coach');el.hidden=!el.hidden;
 $('[data-act=hint]').setAttribute('aria-expanded',String(!el.hidden));
 $('[data-act=hint]').textContent=el.hidden?'看步骤':'收起步骤'
}


function light(i){
 photo=i;const [key,cap]=here.images[i];let pic=$('#showpic img');pic.src=window.SSYXBook.url('frames/'+key+'.png');pic.alt=cap;
 $('#legend').textContent=(i+1)+' / '+here.images.length+'　'+(key[0]<'h'?'R21b':'R21c')+' · '+key+'　'+cap;
 $('#raw').href=pic.src;for(const b of $$('[data-dir]'))b.disabled=!here.images[i+Number(b.dataset.dir)];
 if(!$('#light').open)$('#light').showModal();
}
function openSearch(){$('#query').value='';search();$('#finder').showModal();$('#query').focus()}
$('#query').addEventListener('input',search);$('#query').addEventListener('keydown',e=>{if(e.key==='Enter')$('#hits a')?.click()});
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-act],[data-play],[data-photo],[data-dir],[data-section],a[href^="#"]');if(!t)return;
 if(t.dataset.play)lesson(t.dataset.play);
 if(t.dataset.photo!=null)light(Number(t.dataset.photo));
 if(t.dataset.dir)light(photo+Number(t.dataset.dir));
 if(t.dataset.section){const d=$('#sources details');d.open=true;d.scrollIntoView()}
 switch(t.dataset.act){
  case 'menu':menu(!document.body.classList.contains('menu'));break;
  case 'play':lesson();break;
  case 'search':openSearch();break;
  case 'dismiss':closeD();break;
  case 'leave':leave();break;
  case 'reset':frame(requested||lessonPage);break;
  case 'hint':toggleCoach();break;
 }
 if(t.matches('a[href^="#"]')&&!t.classList.contains('skip')){
  const h=t.getAttribute('href');const q=t.classList.contains('hit')?$('#query').value.trim():'';
  if(h==='#'+routeId&&!location.hash||location.hash===h){e.preventDefault();render()}
  closeD();menu(false);
  if(q&&h.endsWith('catalog'))setTimeout(()=>{if($('#lookup')){$('#lookup').value=q;fill(q)}},100);
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){menu(false);if(expanded())leave()}
 if($('#light').open&&['ArrowLeft','ArrowRight'].includes(e.key)){
  const i=photo+(e.key==='ArrowRight'?1:-1);if(here.images[i])light(i)
 }
 if(e.key==='/'&&!expanded()&&!e.ctrlKey&&!e.altKey&&!$('dialog[open]')&&!e.target.matches('input,textarea')){e.preventDefault();openSearch()}
});
window.addEventListener('hashchange',render);history.scrollRestoration='manual';render();
