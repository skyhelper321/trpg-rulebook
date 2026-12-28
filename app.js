'use strict';
const $=(s,root=document)=>root.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s+/g,' ').trim();
const clean=v=>String(v??'').replace(/<[^>]*>/g,' ').replace(/\\<br>/g,' ').replace(/[*#]/g,'').replace(/\s+/g,' ').trim();
const inline=v=>esc(v).replace(/&lt;\/?b&gt;/g,x=>x.includes('/')?'</strong>':'<strong>').replace(/&lt;br\s*\/?&gt;/gi,'<br>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
const configs={
 home:{title:'ホーム',en:'HOME',index:'00',group:'start'},
 character:{title:'属性・能力値の決定',en:'CHARACTER',index:'01',group:'rule',desc:'属性・初期LNC・能力値の割り振り'},
 combat:{title:'戦闘ルール',en:'COMBAT',index:'02',group:'rule',desc:'行動順・攻撃・スキル・ダウン・防御'},
 drops:{title:'アイテムドロップ判定',en:'REWARDS',index:'03',group:'rule',desc:'戦闘後のドロップと各種アイテム表'},
 demons:{title:'真悪魔リスト',en:'DEMONS',index:'04',group:'db',desc:'悪魔のレベル・種族・相性・習得スキル'},
 skills:{title:'スキルリスト',en:'SKILLS',index:'05',group:'db',desc:'属性・区分・コスト・効果'},
 arcana:{title:'アルカナ',en:'ARCANA',index:'06',group:'db',desc:'アルカナごとの効果'},
 items:{title:'アイテム',en:'ITEMS',index:'07',group:'db',desc:'種別・価格・効果・購入条件'}
};
const ids=Object.keys(configs), ruleIds=ids.filter(k=>configs[k].group==='rule'), dbIds=ids.filter(k=>configs[k].group==='db');
const state={data:null,section:null,entry:null,filters:{},searchIndex:[],lastDetailFocus:null};
const byId=new Map();
const ruleMap=new Map();
const dbMap=new Map();
const PAGE_SIZE=25;
const hash=(section,id)=>'#/'+section+(id?'/'+encodeURIComponent(id):'');
function route(){const parts=location.hash.replace(/^#\/?/,'').split('/');let section=parts[0]||'home';if(!configs[section])section='home';let detail='';try{detail=decodeURIComponent(parts[1]||'')}catch{}return {section,detail}}
function setRoute(s,d){const target=hash(s,d);if(location.hash===target)handleRoute();else location.hash=target;}
function tag(v,kind=''){let cls=kind||({'火炎':'fire','氷結':'ice','電撃':'elec','疾風':'wind','呪怨':'dark','祝福':'light'})[v]||'';return '<span class="tag '+cls+'">'+esc(v)+'</span>'}
const values=v=>Array.isArray(v)?v: v!==null&&v!==undefined&&v!==''?[v]:[];
function tagList(v,kind=''){return values(v).length?'<div class="tags">'+values(v).map(x=>tag(typeof x==='object'?x.label:x,kind)).join('')+'</div>':tag('—','muted')}
function display(v){if(Array.isArray(v))return v.map(x=>typeof x==='object'?x.label:x).join('、');return String(v??'')}
function rowWords(r){return [r.name,...Object.entries(r.props).flatMap(([k,v])=>[k,display(v)])].join(' ')}
function nav(){const groups=[['START',['home']],['RULE BOOK',ruleIds],['DATABASE',dbIds]];$('#navigation').innerHTML=groups.map(([name,keys])=>'<div class="nav-group"><div class="nav-heading">'+name+'</div>'+keys.map(k=>'<a class="nav-link" data-nav="'+k+'" href="'+hash(k)+'"><span class="nav-index">'+configs[k].index+'</span><span>'+configs[k].title+'</span></a>').join('')+'</div>').join('')}
function updateNav(s){document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===s;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
function topline(section){return '<div class="topline"><div class="crumbs"><a href="#/home">RULEBOOK</a>'+(section!=='home'?'<span>/</span>'+esc(configs[section].title):'')+'</div><button type="button" class="top-search search-trigger"><span class="search-icon"></span> 全文検索</button></div>'}
function footer(){return '<footer class="site-footer"><span>女神異聞録TRPG / RULEBOOK</span><span>ルールブック v0.2</span></footer>'}
function shell(section,content){$('#app').innerHTML='<div class="page-wrap">'+topline(section)+content+footer()+'</div>';document.title=(section==='home'?'女神異聞録TRPG':configs[section].title+' | 女神異聞録TRPG')+' — TRPGルールブック'}
function banner(section){const c=configs[section];return '<header class="page-banner"><div class="page-en">'+c.en+'</div><h1>'+c.title+'</h1><p>'+c.desc+'</p></header>'}
function renderHome(){shell('home',`<section class="hero"><div class="hero-art" aria-hidden="true"></div><div class="hero-chop" aria-hidden="true"></div><div class="hero-kicker">TRPG / ONLINE RULEBOOK</div><h1 class="hero-title" aria-label="女神異聞録TRPG"><span class="hero-title-jp">女神異聞録</span><span>TRPG</span></h1><p class="hero-jp">MEGAMI IBUNROKU</p><p class="hero-description">属性・能力値、戦闘ルールから、悪魔やスキルの詳細まで。セッション中に必要な情報をすばやく参照できます。</p><a class="action-link" href="#/character">ルールブックを読む <span aria-hidden="true">→</span></a></section>
<section class="home-section"><div class="section-header"><h2>ルールブック</h2><span class="en">Rules</span></div><div class="chapter-grid">${ruleIds.map(k=>{let c=configs[k];return '<a href="'+hash(k)+'" class="chapter-card" data-index="'+c.index+'"><span class="card-en">'+c.en+'</span><strong>'+c.title+'</strong><p>'+c.desc+'</p><span class="card-arrow" aria-hidden="true">→</span></a>'}).join('')}</div></section>
<section class="home-section"><div class="section-header"><h2>データベース</h2><span class="en">Catalog</span></div><div class="catalog-grid">${dbIds.map(k=>{let c=configs[k];return '<a href="'+hash(k)+'" class="catalog-card"><span class="card-en">'+c.en+'</span><span class="catalog-count">'+dbMap.get(k).rows.length+'<small>件</small></span><strong>'+c.title+'</strong><span class="card-arrow" aria-hidden="true">→</span></a>'}).join('')}</div></section>`)}
// 原稿の限定されたNotion Markdown（見出し、箇条書き、表、コールアウト、折りたたみ）を
// 外部HTMLを実行せず描画する。値や記述は原稿のまま保持する。
function renderTable(raw){const rows=[...raw.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(m=>[...m[1].matchAll(/<t[dh](?:\s[^>]*)?>([\s\S]*?)<\/t[dh]>/g)].map(c=>c[1].trim()));const header=/header-row="true"/.test(raw);return '<div class="table-wrap" tabindex="0" role="region" aria-label="表（横スクロール可能）"><table>'+rows.map((r,i)=>'<tr>'+r.map(v=>{const tagName=header&&i===0?'th':'td';return '<'+tagName+(tagName==='th'?' scope="col"':'')+'>'+inline(v)+'</'+tagName+'>'}).join('')+'</tr>').join('')+'</table></div>'}
function formatRule(rule){let seq=0;const headings=[];const ruleSource=rule.source.replace(/<table-of-contents[^>]*\/>/g,'').replace(/^目次\s*$/m,'').replace(/^<p\s*\/>\s*$/gm,'');const dropHead=/^(初級アイテムドロップ|小秘石アイテムドロップ|中級アイテムドロップ|障石アイテムドロップ|上級アイテムドロップ|レアアイテム)$/;
 const makeHead=(text,level)=>{const id='part-'+(++seq);headings.push({id,text:clean(text),level});return '<h'+level+' id="'+id+'">'+inline(text)+'</h'+level+'>'};
 function blockParse(source){
  const lines=source.split('\n'), output=[];let i=0;
  function listAt(start,depth){const a=[], re=/^(\s*)([-*]|\d+\.)\s+(.+)$/;let pos=start;const first=lines[pos].match(re),type=first[2].includes('.')?'ol':'ul';while(pos<lines.length){const m=lines[pos].match(re);if(!m||m[1].length!==depth||(m[2].includes('.')?'ol':'ul')!==type)break;let item=inline(m[3]);pos++;while(pos<lines.length){const nested=lines[pos].match(re);if(!nested||nested[1].length<=depth)break;const result=listAt(pos,nested[1].length);item+=result.html;pos=result.end}a.push('<li>'+item+'</li>')}return {html:'<'+type+'>'+a.join('')+'</'+type+'>',end:pos}}
  while(i<lines.length){const l=lines[i],t=l.trim();if(!t){i++;continue}
   if(/^<table\b/.test(t)){const start=i;while(i<lines.length&&!lines[i].includes('</table>'))i++;output.push(renderTable(lines.slice(start,i+1).join('\n')));i++;continue}
   if(/^<callout\b/.test(t)){const start=++i;while(i<lines.length&&!lines[i].includes('</callout>'))i++;output.push('<aside class="callout"><span class="callout-label">NOTE</span>'+blockParse(lines.slice(start,i).join('\n'))+'</aside>');i++;continue}
   if(t==='<toggle>'){const start=++i;while(i<lines.length&&!lines[i].includes('</toggle>'))i++;const nested=lines.slice(start,i);const label=nested.shift()||'詳細';output.push('<details><summary>'+inline(label)+'</summary><div>'+blockParse(nested.join('\n'))+'</div></details>');i++;continue}
   const heading=t.match(/^(#{2,4})\s+(.+)$/);if(heading){output.push(makeHead(heading[2],Math.max(2,heading[1].length)));i++;continue}
   if(rule.id==='drops'&&dropHead.test(t)){output.push(makeHead(t,3));i++;continue}
   if(t==='---'){output.push('<hr>');i++;continue}
   if(/^(\s*)([-*]|\d+\.)\s+(.+)$/.test(l)){const m=l.match(/^(\s*)/);const result=listAt(i,m[1].length);output.push(result.html);i=result.end;continue}
   output.push('<p>'+inline(l)+'</p>');i++;
  }
  return output.join('');
 }
 return {html:blockParse(ruleSource),headings};
}
function renderRule(section,detail){const r=ruleMap.get(section),rendered=r.rendered;const i=ruleIds.indexOf(section);shell(section,banner(section)+'<div class="reader-layout"><article class="reader">'+rendered.html+'</article><nav class="toc" aria-label="ページ内目次"><strong>このページの目次</strong>'+rendered.headings.map(h=>'<a href="'+hash(section,h.id)+'">'+esc(h.text)+'</a>').join('')+'</nav></div><nav class="read-next" aria-label="前後の章">'+(i>0?'<a href="'+hash(ruleIds[i-1])+'">← '+configs[ruleIds[i-1]].title+'</a>':'<span></span>')+(i<ruleIds.length-1?'<a href="'+hash(ruleIds[i+1])+'">'+configs[ruleIds[i+1]].title+' →</a>':'<a href="#/demons">真悪魔リスト →</a>')+'</nav>');if(detail)scrollToPart(detail)}
function scrollToPart(detail){if(!/^part-\d+$/.test(detail))return;requestAnimationFrame(()=>document.getElementById(detail)?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}))}
const catalogSettings={
 demons:{filters:[['Class','種族'],['Level','レベル'],['Race','属性（Race）']],sorts:[['level','レベル順'],['name','名前順']],initial:'level'},
 skills:{filters:[['属性','属性'],['区分','区分']],sorts:[['id','ID順'],['name','名前順']],initial:'id'},
 arcana:{filters:[],sorts:[['original','原稿順'],['name','名前順']],initial:'original'},
 items:{filters:[['種別','種別']],sorts:[['name','名前順'],['price','価格：低い順'],['price-desc','価格：高い順']],initial:'name'}
};
function filterState(section){return state.filters[section]??=( {q:'',options:{},sort:catalogSettings[section].initial,page:1} )}
function uniqueValues(rows,k){return [...new Set(rows.flatMap(r=>values(r.props[k])) )].sort((a,b)=>typeof a==='number'&&typeof b==='number'?a-b:String(a).localeCompare(String(b),'ja'))}
function renderCatalog(section){const db=dbMap.get(section), config=catalogSettings[section],f=filterState(section);shell(section,banner(section)+'<section aria-label="'+configs[section].title+'検索"><div class="filter-panel"><div class="filter-search"><label for="catalog-query">キーワード</label><input id="catalog-query" type="search" placeholder="名称・効果などを検索" autocomplete="off" value="'+esc(f.q)+'"></div>'+config.filters.map(([key,label],i)=>'<div><label for="filter-'+i+'">'+label+'</label><select id="filter-'+i+'" data-filter="'+esc(key)+'"><option value="">すべて</option>'+uniqueValues(db.rows,key).map(v=>'<option value="'+esc(v)+'" '+(String(v)===f.options[key]?'selected':'')+'>'+esc(key==='Level'?'Lv. '+v:v)+'</option>').join('')+'</select></div>').join('')+'</div><div class="filter-meta"><span id="result-count" aria-live="polite"></span><label>並び順 <select id="catalog-sort" aria-label="並び順">'+config.sorts.map(([value,label])=>'<option value="'+value+'" '+(f.sort===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label></div><div id="catalog-results"></div></section>');
 $('#catalog-query').addEventListener('input',e=>{f.q=e.target.value;f.page=1;updateCatalog(section)});
 document.querySelectorAll('[data-filter]').forEach(el=>el.addEventListener('change',e=>{f.options[el.dataset.filter]=e.target.value;f.page=1;updateCatalog(section)}));
 $('#catalog-sort').addEventListener('change',e=>{f.sort=e.target.value;f.page=1;updateCatalog(section)});updateCatalog(section)
}
function filteredRows(section){const f=filterState(section),rows=dbMap.get(section).rows;const words=norm(f.q).split(' ').filter(Boolean);const matching=rows.filter(r=>words.every(w=>r.search.includes(w))&&Object.entries(f.options).every(([k,v])=>!v||values(r.props[k]).some(x=>String(x)===v)));const nameSort=(a,b)=>a.name.localeCompare(b.name,'ja',{numeric:true});const numeric=(a,b,k)=>Number(a.props[k]??Number.MAX_SAFE_INTEGER)-Number(b.props[k]??Number.MAX_SAFE_INTEGER);switch(f.sort){case'level':matching.sort((a,b)=>numeric(a,b,'Level')||nameSort(a,b));break;case'id':matching.sort((a,b)=>numeric(a,b,'﻿ID')||nameSort(a,b));break;case'name':matching.sort(nameSort);break;case'price':matching.sort((a,b)=>numeric(a,b,'価格')||nameSort(a,b));break;case'price-desc':matching.sort((a,b)=>numeric(b,a,'価格')||nameSort(a,b));break;}return matching}
function cell(label,content,cls=''){return '<td data-label="'+esc(label)+'" class="'+cls+'">'+content+'</td>'}
function tableRows(section,rows){const cols={demons:['名称','Lv.','種族','属性','弱点',''],skills:['名称','属性','区分','コスト','効果',''],items:['名称','種別','価格','効果','購入条件','']}[section];
 return '<table class="catalog-table"><thead><tr>'+cols.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>{let p=r.props;const link='<a class="entry-link" href="'+hash(section,r.id)+'">'+esc(r.name)+'</a>';let content=cell('名称',link,'name-cell');
 if(section==='demons')content+=cell('レベル','<span class="level">'+esc(p.Level??'—')+'</span>')+cell('種族',tagList(p.Class))+cell('属性',esc(p.Race||'—'))+cell('弱点',tagList(p.弱点,'weak'));
 if(section==='skills')content+=cell('属性',tagList(p.属性))+cell('区分',esc(p.区分||'—'))+cell('コスト',esc(p.コスト||'—'))+cell('効果','<span class="short-effect">'+esc(p.効果||'未記入')+'</span>','effect-cell');
 if(section==='items')content+=cell('種別',tagList(p.種別))+cell('価格',p.価格!==undefined?esc(p.価格.toLocaleString('ja-JP'))+' マッカ':'—')+cell('効果','<span class="short-effect">'+esc(p.効果||'未記入')+'</span>','effect-cell')+cell('購入条件',esc(p.購入条件||'—'));
 return '<tr>'+content+'<td class="entry-arrow"><a href="'+hash(section,r.id)+'" aria-label="'+esc(r.name)+'の詳細">›</a></td></tr>'}).join('')+'</tbody></table>'
}
function updateCatalog(section){const f=filterState(section), matching=filteredRows(section),total=dbMap.get(section).rows.length, max=Math.max(1,Math.ceil(matching.length/PAGE_SIZE));f.page=Math.min(max,Math.max(1,f.page));const page=matching.slice((f.page-1)*PAGE_SIZE,f.page*PAGE_SIZE);$('#result-count').innerHTML='<b>'+matching.length+'</b> / '+total+' 件';
 if(!page.length){$('#catalog-results').innerHTML='<div class="empty">条件に一致する項目がありません。検索条件を変更してください。</div>';return}
 const result=section==='arcana'?'<div class="arcana-grid">'+page.map(r=>'<a class="arcana-card" href="'+hash(section,r.id)+'"><span class="card-en">ARCANA</span><br><strong>'+esc(r.name)+'</strong><p>'+esc(r.props.概要||'概要未記入')+'</p></a>').join('')+'</div>':tableRows(section,page);
 $('#catalog-results').innerHTML=result+(max>1?'<nav class="pagination" aria-label="ページ移動"><button type="button" data-page="-1" '+(f.page===1?'disabled':'')+'>← 前へ</button><span>'+f.page+' / '+max+'</span><button type="button" data-page="1" '+(f.page===max?'disabled':'')+'>次へ →</button></nav>':'');
 $('#catalog-results').querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{f.page+=Number(b.dataset.page);updateCatalog(section);$('#result-count').scrollIntoView({block:'start'})}))
}
function facts(list){return '<dl class="detail-facts">'+list.map(([k,v])=>'<div class="fact"><dt>'+esc(k)+'</dt><dd>'+esc(v===''||v===undefined||v===null?'—':display(v))+'</dd></div>').join('')+'</dl>'}
function section(title,html){return '<section class="detail-section"><h3>'+esc(title)+'</h3>'+html+'</section>'}
const affinityFields=['弱点','耐性','無効','反射','吸収'],affinities=['物理','銃撃','火炎','氷結','電撃','疾風','念動','核熱','祝福','呪怨'];
function affinitiesView(props){return '<div class="affinity-grid">'+affinities.map(a=>{const matches=affinityFields.filter(k=>values(props[k]).includes(a));return '<div class="affinity-cell '+(matches.includes('弱点')?'weak':matches.length?'resist':'neutral')+'"><span class="label">'+a+'</span><span class="value">'+esc(matches.join(' / ')||'—')+'</span></div>'}).join('')+'</div>'}
function skillLinks(p,keys){return '<div class="skill-links">'+keys.map(k=>{const a=values(p[k]);if(!a.length)return '<div class="skill-reference missing"><small>'+k+'</small><span>—</span></div>';return a.map(s=>s.id?'<a class="skill-reference" href="'+hash('skills',s.id)+'"><small>'+k+'</small><span>'+esc(s.label)+'</span><span aria-hidden="true">›</span></a>':'<div class="skill-reference missing"><small>'+k+'</small><span>'+esc(s.label)+'</span></div>').join('')}).join('')+'</div>'}
function openEntry(sectionId,entryId){const entry=byId.get(entryId);if(!entry||entry.section!==sectionId)return false;const r=entry.row,p=r.props,d=$('#entry-dialog');state.entry=entryId;
 if(!d.open)state.lastDetailFocus=document.activeElement;
 let content='';
 switch(sectionId){
 case'demons':content='<div class="entry-summary">'+tag('Lv. '+(p.Level??'—'))+tagList(p.Class)+tagList(p.Race)+'</div>'+section('基本情報',facts([['レベル',p.Level],['種族（Class）',p.Class],['属性（Race）',p.Race],['ステ',p.ステ],['増加ステ',p.増加ステ],['能増LV',p.能増LV]]))+section('属性相性',affinitiesView(p))+section('初期習得スキル',skillLinks(p,['初期習得１','初期習得２','初期習得３','初期習得４']))+section('ランク別習得スキル',skillLinks(p,['ランク１','ランク２','ランク３','ランク４','ランク５']));break;
 case'skills':content='<div class="entry-summary">'+tagList(p.属性)+tagList(p.区分)+'</div>'+facts([['コスト',p.コスト],['ID',p['﻿ID']]])+section('効果','<p class="effect-text">'+esc(p.効果||'原稿に記載なし')+'</p>')+(p.チャットパレット?section('チャットパレット','<div class="clipboard-text">'+esc(p.チャットパレット)+'</div><div class="copy-row"><button class="copy-button" id="copy-chat" type="button">コピー</button><span id="copy-status" role="status"></span></div>'):'');break;
 case'arcana':content=section('概要','<p class="effect-text">'+esc(p.概要||'原稿に記載なし')+'</p>');break;
 case'items':content=facts([['種別',p.種別],['価格',p.価格===undefined?'—':p.価格.toLocaleString('ja-JP')+' マッカ'],['購入条件',p.購入条件]])+section('効果','<p class="effect-text">'+esc(p.効果||'原稿に記載なし')+'</p>');break;
 }
 $('#entry-content').innerHTML='<header class="dialog-header"><div><div class="entry-eyebrow">'+configs[sectionId].en+'</div><h2 id="entry-title">'+esc(r.name)+'</h2></div><button type="button" class="close-button" data-close="entry-dialog" aria-label="閉じる">×</button></header><div class="entry-body">'+content+'</div>';
 $('#copy-chat')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(p.チャットパレット);$('#copy-status').textContent='コピーしました'}catch{$('#copy-status').textContent='コピーできませんでした。テキストを選択してください'}});
 if(!d.open)d.showModal();d.scrollTop=0;$('#entry-content .close-button').focus();return true
}
function closeEntry(navigate=true){const d=$('#entry-dialog');state.entry=null;if(d.open)d.close();if(navigate&&dbIds.includes(state.section))setRoute(state.section);const prev=state.lastDetailFocus;if(prev&&prev.isConnected)prev.focus({preventScroll:true});state.lastDetailFocus=null}
function buildSearch(){state.searchIndex=[];for(const k of ruleIds){const r=ruleMap.get(k),plain=clean(r.source);state.searchIndex.push({title:r.title,category:'ルール',section:k,desc:configs[k].desc,search:norm(r.title+' '+plain),rank:0});
 const temp=document.createElement('div');temp.innerHTML=r.rendered.html;const headingNodes=[...temp.querySelectorAll('h2,h3,h4')];for(const node of headingNodes){let text=node.textContent,detail='';let next=node.nextElementSibling;while(next&&!/^H[234]$/.test(next.tagName)){detail+=' '+next.textContent;next=next.nextElementSibling}state.searchIndex.push({title:text,category:'ルール',section:k,id:node.id,desc:detail.trim().slice(0,160),search:norm(text+' '+detail),rank:1})}}
 for(const k of dbIds){for(const row of dbMap.get(k).rows){const p=row.props;state.searchIndex.push({title:row.name,category:configs[k].title,section:k,id:row.id,desc:display(p.効果||p.概要||[p.Class,p.Race].filter(Boolean)),search:row.search,rank:2})}}
}
function performSearch(){const q=norm($('#global-query').value),el=$('#search-results');if(!q){el.innerHTML='<p class="search-summary">名称・属性・用語・効果など、すべてのページを検索できます。</p>';return}const words=q.split(' ').filter(Boolean),hits=state.searchIndex.filter(x=>words.every(w=>x.search.includes(w))).map(x=>({...x,score: (norm(x.title)===q?100:norm(x.title).startsWith(q)?75:norm(x.title).includes(q)?50:0)+(x.rank===1?4:0)})).sort((a,b)=>b.score-a.score||a.rank-b.rank);
 el.innerHTML='<p class="search-summary">'+hits.length+' 件'+(hits.length>80?'（先頭80件を表示）':'')+'</p>'+(hits.length?hits.slice(0,80).map(x=>'<a class="search-result" href="'+hash(x.section,x.id)+'">'+tag(x.category)+'<div><strong>'+esc(x.title)+'</strong><p>'+esc(x.desc)+'</p></div><span class="card-arrow" aria-hidden="true">›</span></a>').join(''):'<p class="empty">一致する項目がありません。</p>')
}
function openSearch(){if(!state.data)return;const d=$('#search-dialog');if(!d.open)d.showModal();$('#global-query').focus();$('#global-query').select();performSearch()}
function toggleMenu(open){const s=$('#sidebar'),b=$('#menu-toggle');s.classList.toggle('open',open);b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',open?'メニューを閉じる':'メニューを開く');$('#nav-scrim').hidden=!open}
function handleRoute(){if(!state.data)return;const {section,detail}=route(),changed=state.section!==section;if(changed){closeEntry(false);state.section=section;updateNav(section);if(section==='home')renderHome();else if(ruleIds.includes(section))renderRule(section);else renderCatalog(section);window.scrollTo({top:0,behavior:'instant'})}
 if(ruleIds.includes(section)&&detail)scrollToPart(detail);
 if(dbIds.includes(section)){if(detail&&!openEntry(section,detail)){closeEntry(false);setRoute(section)}else if(!detail)closeEntry(false)}else closeEntry(false);
 toggleMenu(false)
}
document.addEventListener('click',e=>{
 const trigger=e.target.closest('.search-trigger');if(trigger){openSearch();return}
 const close=e.target.closest('[data-close]');if(close){if(close.dataset.close==='entry-dialog')closeEntry();else document.getElementById(close.dataset.close)?.close();return}
 if(e.target.closest('#search-results a'))$('#search-dialog').close();
 if(e.target.closest('.skip-link')){e.preventDefault();$('#main').focus()}
});
$('#menu-toggle').addEventListener('click',()=>toggleMenu(!$('#sidebar').classList.contains('open')));
$('#nav-scrim').addEventListener('click',()=>toggleMenu(false));
$('#global-query').addEventListener('input',performSearch);
$('#entry-dialog').addEventListener('cancel',e=>{e.preventDefault();closeEntry()});
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){if(d.id==='entry-dialog')closeEntry();else d.close()}}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}if(e.key==='Escape'&&$('#sidebar').classList.contains('open'))toggleMenu(false)});
window.addEventListener('hashchange',handleRoute);
(async()=>{try{if(window.__RULEBOOK_DATA){state.data=window.__RULEBOOK_DATA;}else{const res=await fetch('./content/data.json');if(!res.ok)throw new Error('読み込みエラー '+res.status);state.data=await res.json();}
 for(const r of state.data.rules){r.rendered=formatRule(r);ruleMap.set(r.id,r)}
 for(const db of state.data.catalogs){for(const row of db.rows){row.search=norm(rowWords(row));byId.set(row.id,{section:db.id,row})}dbMap.set(db.id,db)}
 nav();buildSearch();handleRoute()
 }catch(err){console.error(err);$('#app').innerHTML='<div class="error-state"><h1>読み込みに失敗しました</h1><p>ルールブックのデータを取得できません。ページを再読み込みしてください。</p><button class="copy-button" onclick="location.reload()">再読み込み</button></div>'}})();
