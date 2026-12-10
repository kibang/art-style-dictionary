(function(){
'use strict';
var S=window.STYLES,V=window.VOCAB,B=window.BLEND,T=window.THUMBS||{},BU=window.BUILD||{};
var byId={};S.forEach(function(s){byId[s.id]=s;});
var AX=['palette','line','texture','lighting','shading'];
var CAT=V.categories;
var LS='artstyles.v1';
var store={favorites:[],collections:[],mixes:[]};
try{var o=JSON.parse(localStorage.getItem(LS)||'{}');for(var k in o)store[k]=o[k];}catch(e){}
function save(){try{localStorage.setItem(LS,JSON.stringify(store));}catch(e){}}
var state={q:'',cat:'all',flt:'all',coll:null,shown:120,layers:[],op:'normal'};
function $(id){return document.getElementById(id);}
function h(tag,attrs,kids){var e=document.createElement(tag);if(attrs)for(var k in attrs){if(k==='class')e.className=attrs[k];else if(k==='text')e.textContent=attrs[k];else if(k.indexOf('on')===0)e.addEventListener(k.slice(2),attrs[k]);else if(attrs[k]!==false&&attrs[k]!=null)e.setAttribute(k,attrs[k]);}(kids||[]).forEach(function(c){if(c==null)return;e.appendChild(typeof c==='string'?document.createTextNode(c):c);});return e;}
function toast(m){var t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){t.hidden=true;},1800);}
function copy(txt){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){toast('복사됨');},function(){fb();});}else fb();function fb(){var ta=h('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('복사됨');}catch(e){toast('복사 실패');}ta.remove();}}
function norm(x){return (x||'').toLowerCase();}
function label(a,v){var t=V[a]&&V[a][v];return t?t.label:v;}
var catLabel=function(c){return CAT[c];};
/* ---------- search ---------- */
S.forEach(function(s){s._txt=norm([s.en,s.ko,s.id,s.kw.join(' '),s.kt.join(' '),CAT[s.c],s.c,s.tr.map(function(t){return t.replace(/^[a-z]+:/,'').replace(/_/g,' ');}).join(' '),AX.map(function(a,i){return label(a,s.ax[i]);}).join(' '),s.ph].join(' | '));s._name=norm(s.en+' '+s.ko);});
function isNew(s){if(s.b==='base')return false;var d=new Date(s.ad+'T00:00:00');return (Date.now()-d.getTime())<=8*864e5;}
function list(){
  var toks=norm(state.q).split(/\s+/).filter(Boolean);
  var out=S.filter(function(s){
    if(state.cat!=='all'&&s.c!==state.cat)return false;
    if(state.flt==='fav'&&store.favorites.indexOf(s.id)<0)return false;
    if(state.flt==='new'&&!isNew(s))return false;
    if(state.flt==='thumb'&&!s.t)return false;
    if(state.flt==='coll'){var c=store.collections.filter(function(c){return c.name===state.coll;})[0];if(!c||c.ids.indexOf(s.id)<0)return false;}
    for(var i=0;i<toks.length;i++)if(s._txt.indexOf(toks[i])<0)return false;return true;});
  if(toks.length)out.sort(function(a,b){function sc(s){var v=0;toks.forEach(function(t){if(s._name.indexOf(t)>=0)v+=3;if(norm(s.en)===t||s.ko===t)v+=5;});return v;}return sc(b)-sc(a);});
  else if(state.flt==='new')out.sort(function(a,b){return a.ad<b.ad?1:-1;});
  else if(state.cat==='all'&&state.flt==='all')out=out.map(function(s,i){return [s,i];}).sort(function(a,b){return (b[0].t-a[0].t)||(a[1]-b[1]);}).map(function(x){return x[0];});
  return out;}
/* ---------- rendering ---------- */
function grad(s){return 'linear-gradient(135deg,'+s.hex.join(',')+')';}
function thumbEl(s,cls){var w=h('div',{class:cls||'th'});if(T[s.id]){w.appendChild(h('img',{src:T[s.id],alt:s.en,loading:'lazy'}));}else{w.appendChild(h('div',{class:'ph',style:'background:'+grad(s)}));w.appendChild(h('span',{class:'soon',text:'준비 중'}));}return w;}
function card(s){
  var fav=store.favorites.indexOf(s.id)>=0;
  var th=thumbEl(s);if(isNew(s))th.appendChild(h('span',{class:'badge',text:'NEW'}));
  var acts=h('div',{class:'acts'},[
    h('button',{class:fav?'on':'',title:'즐겨찾기',text:fav?'★':'☆',onclick:function(e){e.stopPropagation();toggleFav(s.id);}}),
    h('button',{title:'조합에 추가',text:'＋',onclick:function(e){e.stopPropagation();addLayer(s.id);}})]);
  th.appendChild(acts);
  var c=h('div',{class:'card s','data-id':s.id,onclick:function(){openModal(s.id);}},[th,h('div',{class:'meta'},[h('b',{text:s.ko}),h('span',{text:s.en}),h('i',{text:CAT[s.c]})])]);
  return c;}
function renderCats(){var n=$('cats');n.innerHTML='';
  n.appendChild(h('button',{class:state.cat==='all'?'on':'',text:'전체 All',onclick:function(){state.cat='all';state.shown=120;render();}}));
  Object.keys(CAT).forEach(function(c){var cnt=S.filter(function(s){return s.c===c;}).length;n.appendChild(h('button',{class:state.cat===c?'on':'',text:CAT[c]+' '+cnt,onclick:function(){state.cat=c;state.shown=120;render();}}));});}
function renderFilters(){var n=$('filters');n.innerHTML='';
  function fb(id,txt){n.appendChild(h('button',{class:state.flt===id?'on':'',text:txt,onclick:function(){state.flt=id;state.shown=120;render();}}));}
  fb('all','모두');fb('fav','★ 즐겨찾기 '+store.favorites.length);fb('new','🆕 이번 주 새 스타일 '+S.filter(isNew).length);fb('thumb','🖼 썸네일 있음 '+S.filter(function(s){return s.t;}).length);
  n.appendChild(h('span',{class:'sep'}));
  store.collections.forEach(function(c){var on=state.flt==='coll'&&state.coll===c.name;
    n.appendChild(h('span',{class:'coll'},[h('button',{class:on?'on':'',text:'📁 '+c.name+' '+c.ids.length,onclick:function(){state.flt='coll';state.coll=c.name;state.shown=120;render();}}),
      h('button',{title:'이름 변경',text:'✎',onclick:function(){var nn=prompt('컬렉션 이름',c.name);if(nn&&nn.trim()){if(state.coll===c.name)state.coll=nn.trim();c.name=nn.trim();save();render();}}}),
      h('button',{title:'삭제',text:'✕',onclick:function(){if(confirm('컬렉션 "'+c.name+'" 삭제?')){store.collections=store.collections.filter(function(x){return x!==c;});if(state.coll===c.name){state.flt='all';}save();render();}}})]));});
  var inp=h('input',{id:'newcoll',placeholder:'새 컬렉션 이름',style:'padding:4px 8px;border:1px solid #bbb;border-radius:999px;font-size:12px'});
  n.appendChild(inp);n.appendChild(h('button',{text:'＋ 컬렉션',onclick:function(){var v=inp.value.trim();if(!v)return;if(store.collections.some(function(c){return c.name===v;})){toast('이미 있음');return;}store.collections.push({name:v,ids:[],created:new Date().toISOString()});save();render();}}));}
function render(){
  var l=list();$('count').textContent=l.length+' / '+S.length+' styles';
  var g=$('grid');g.innerHTML='';l.slice(0,state.shown).forEach(function(s){g.appendChild(card(s));});
  $('more').hidden=l.length<=state.shown;
  if(!l.length)g.appendChild(h('p',{class:'hint',text:state.flt==='new'?'이번 주 새 스타일이 아직 없어요 (월요일 업데이트 대기).':'결과 없음'}));
  renderCats();renderFilters();$('mixn').textContent=state.layers.length;}
function toggleFav(id){var i=store.favorites.indexOf(id);if(i<0)store.favorites.push(id);else store.favorites.splice(i,1);save();render();}
/* ---------- modal ---------- */
function openModal(id){var s=byId[id];var m=$('mbody');m.innerHTML='';
  var big=thumbEl(s,'big');
  var sel=h('select',{},[h('option',{value:'',text:'컬렉션에 추가…'})].concat(store.collections.map(function(c){return h('option',{value:c.name,text:c.name});})));
  sel.addEventListener('change',function(){if(!sel.value)return;var c=store.collections.filter(function(c){return c.name===sel.value;})[0];if(c.ids.indexOf(id)<0)c.ids.push(id);save();toast(c.name+'에 추가됨');sel.value='';renderFilters();});
  var axt=h('div',{},AX.map(function(a,i){return h('span',{class:'tag',text:a+': '+label(a,s.ax[i])});}));
  var sw=h('div',{style:'display:flex;height:22px;border-radius:6px;overflow:hidden;margin:8px 0'},s.hex.map(function(x){return h('div',{style:'flex:1;background:'+x,title:x});}));
  var pr=h('textarea',{readonly:'readonly',rows:'4'});pr.value='a sphere, a cube and a cone on a plain ground, '+s.ps;
  var src=s.src&&s.src.indexOf('http')===0?h('a',{href:s.src,target:'_blank',rel:'noopener',text:'source ('+s.st+')'}):h('span',{class:'hint',text:'source: '+s.st});
  m.appendChild(h('div',{class:'mgrid'},[big,h('div',{class:'info'},[h('h2',{text:s.ko+'  ·  '+s.en,style:'margin:0 0 4px'}),h('div',{class:'hint',text:s.id+' · '+CAT[s.c]+' · added '+s.ad+(s.b==='base'?'':' ('+s.b+')')}),
    h('div',{style:'margin:8px 0'},s.kw.map(function(k){return h('span',{class:'tag',text:k});})),axt,sw,h('h4',{text:'prompt suffix'}),pr,
    h('div',{class:'row'},[h('button',{text:'suffix 복사',onclick:function(){copy(s.ps);}}),h('button',{text:'전체 프롬프트 복사',onclick:function(){copy(pr.value);}}),h('button',{text:store.favorites.indexOf(id)>=0?'★ 해제':'☆ 즐겨찾기',onclick:function(){toggleFav(id);openModal(id);}}),h('button',{text:'＋ 조합',onclick:function(){addLayer(id);$('modal').hidden=true;}})]),
    h('div',{class:'row'},[sel]),h('div',{},[src])])]));
  $('modal').hidden=false;}
/* ---------- color utils ---------- */
function h2r(x){return [parseInt(x.substr(1,2),16),parseInt(x.substr(3,2),16),parseInt(x.substr(5,2),16)];}
function r2h(c){return '#'+c.map(function(v){v=Math.max(0,Math.min(255,Math.round(v)));return (v<16?'0':'')+v.toString(16);}).join('').toUpperCase();}
function lerp(a,b,w){return a+(b-a)*w;}
function r2hsl(c){var r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,hh=0,s=0;if(mx!==mn){var d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);hh=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hh/=6;}return [hh,s,l];}
function hsl2r(c){var hh=c[0],s=c[1],l=c[2];function f(p,q,t){if(t<0)t+=1;if(t>1)t-=1;if(t<1/6)return p+(q-p)*6*t;if(t<1/2)return q;if(t<2/3)return p+(q-p)*(2/3-t)*6;return p;}if(s===0)return [l*255,l*255,l*255];var q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;return [f(p,q,hh+1/3)*255,f(p,q,hh)*255,f(p,q,hh-1/3)*255];}
var CH={multiply:function(a,b){return a*b/255;},screen:function(a,b){return 255-(255-a)*(255-b)/255;},overlay:function(a,b){return a<128?2*a*b/255:255-2*(255-a)*(255-b)/255;},hard_light:function(a,b){return b<128?2*a*b/255:255-2*(255-a)*(255-b)/255;},
 soft_light:function(a,b){a/=255;b/=255;var r;if(b<=.5)r=a-(1-2*b)*a*(1-a);else{var d=a<=.25?((16*a-12)*a+4)*a:Math.sqrt(a);r=a+(2*b-1)*(d-a);}return r*255;},
 darken:function(a,b){return Math.min(a,b);},lighten:function(a,b){return Math.max(a,b);},color_dodge:function(a,b){return b>=255?255:Math.min(255,a*255/(255-b));},color_burn:function(a,b){return b<=0?0:255-Math.min(255,(255-a)*255/b);},difference:function(a,b){return Math.abs(a-b);},exclusion:function(a,b){return a+b-2*a*b/255;}};
var HSLM={hue:function(a,b){return [b[0],a[1],a[2]];},saturation:function(a,b){return [a[0],b[1],a[2]];},color:function(a,b){return [b[0],b[1],a[2]];},luminosity:function(a,b){return [a[0],a[1],b[2]];}};
var CSSMODE={normal:'normal',add:'normal',multiply:'multiply',screen:'screen',overlay:'overlay',soft_light:'soft-light',hard_light:'hard-light',darken:'darken',lighten:'lighten',color_dodge:'color-dodge',color_burn:'color-burn',difference:'difference',exclusion:'exclusion',hue:'hue',saturation:'saturation',color:'color',luminosity:'luminosity'};
/* ---------- merge engine ---------- */
function vstyle(s){var ax={};AX.forEach(function(a,i){ax[a]=[s.ax[i]];});return {name:s.en,phrase:s.ph,ax:ax,pal:s.hex.slice(),sc:{l:s.sc.l,s:s.sc.s,c:s.sc.c,w:s.sc.w},kw:s.kt.slice(),avoid:[]};}
function uni(a,b){var o=a.slice();b.forEach(function(x){if(o.indexOf(x)<0)o.push(x);});return o;}
function axWords(v,only){var o=[];AX.forEach(function(a){if(only&&only.indexOf(a)<0)return;v.ax[a].forEach(function(x){var l=label(a,x);if(/^no /.test(l))return;if(o.indexOf(l)<0)o.push(l);});});return o;}
function maxContrast(a,ax){return Math.max.apply(null,ax.map(function(x){var t=V[a][x];return t&&t.contrast!=null?t.contrast:.3;}));}
var RULES={
 add:{palette:'U',line:'U',texture:'U',lighting:'U',shading:'U'},
 multiply:{palette:'U',line:'A',texture:'A',lighting:'hi',shading:'U'},
 screen:{palette:'U',line:'U',texture:'U',lighting:'lo',shading:'U'},
 overlay:{palette:'U',line:'A',texture:'A',lighting:'U',shading:'A'},
 soft_light:{palette:'U',line:'A',texture:'A',lighting:'U',shading:'A'},
 hard_light:{palette:'A',line:'B',texture:'B',lighting:'A',shading:'B'},
 darken:{palette:'dark',line:'U',texture:'U',lighting:'hi',shading:'U'},
 lighten:{palette:'light',line:'U',texture:'U',lighting:'lo',shading:'U'},
 color_dodge:{palette:'U',line:'A',texture:'A',lighting:'=glow',shading:'=bloom'},
 color_burn:{palette:'U',line:'A',texture:'A',lighting:'=dramatic',shading:'=chiaro'},
 difference:{palette:'X',line:'X',texture:'X',lighting:'X',shading:'X'},
 exclusion:{palette:'x',line:'x',texture:'x',lighting:'x',shading:'x'},
 hue:{palette:'B',line:'A',texture:'A',lighting:'A',shading:'A'},
 saturation:{palette:'A',line:'A',texture:'A',lighting:'A',shading:'A'},
 color:{palette:'B',line:'A',texture:'A',lighting:'A',shading:'A'},
 luminosity:{palette:'A',line:'A',texture:'A',lighting:'B',shading:'B'}};
var NEUTRAL={palette:'grey',line:'none',texture:'none',lighting:'none',shading:'none'};
function resolveAxis(rule,a,A,B){var x=A.ax[a],y=B.ax[a];
  if(rule==='A')return x.slice();if(rule==='B')return y.slice();if(rule==='U')return uni(x,y);
  if(rule==='hi')return maxContrast(a,x)>=maxContrast(a,y)?x.slice():y.slice();if(rule==='lo')return maxContrast(a,x)<=maxContrast(a,y)?x.slice():y.slice();
  if(rule==='dark')return A.sc.l<=B.sc.l?x.slice():y.slice();if(rule==='light')return A.sc.l>=B.sc.l?x.slice():y.slice();
  if(rule.charAt(0)==='=')return [rule.slice(1)];
  var same=x.length===y.length&&x.every(function(v){return y.indexOf(v)>=0;});
  if(rule==='X')return same?[NEUTRAL[a]]:uni(x,y);if(rule==='x')return same?x.slice():uni(x,y);return x.slice();}
function palMix(mode,A,B,w){var out=[];for(var i=0;i<5;i++){var a=h2r(A.pal[i]),b=h2r(B.pal[i]),r;
  if(mode==='normal')r=b;else if(CH[mode])r=[0,1,2].map(function(k){return CH[mode](a[k],b[k]);});else if(HSLM[mode])r=hsl2r(HSLM[mode](r2hsl(a),r2hsl(b)));else r=a;
  out.push(r2h([lerp(a[0],r[0],w),lerp(a[1],r[1],w),lerp(a[2],r[2],w)]));}return out;}
function scMix(mode,A,B,w){var a=A.sc,b=B.sc,n={l:a.l,s:a.s,c:a.c,w:a.w};function cl(x){return Math.max(0,Math.min(1,x));}
  switch(mode){case 'normal':n={l:lerp(a.l,b.l,w),s:lerp(a.s,b.s,w),c:lerp(a.c,b.c,w),w:w>.5?b.w:a.w};break;
   case 'add':n={l:(a.l+b.l)/2,s:(a.s+b.s)/2,c:(a.c+b.c)/2,w:Math.round((a.w+b.w)/2)};break;
   case 'multiply':n={l:a.l*b.l,s:Math.max(a.s,b.s),c:Math.min(1,a.c+b.c*.5),w:a.w};break;
   case 'screen':n={l:1-(1-a.l)*(1-b.l),s:a.s,c:Math.min(a.c,b.c),w:a.w};break;
   case 'overlay':n={l:a.l,s:a.s,c:cl(a.c+(b.c-.5)*w),w:a.w};break;
   case 'soft_light':n={l:a.l,s:a.s,c:cl(a.c+(b.c-.5)*w*.5),w:a.w};break;
   case 'hard_light':n={l:a.l,s:a.s,c:cl(b.c+(a.c-.5)*w),w:a.w};break;
   case 'darken':n={l:Math.min(a.l,b.l),s:a.s,c:a.c,w:a.w};break;case 'lighten':n={l:Math.max(a.l,b.l),s:a.s,c:a.c,w:a.w};break;
   case 'color_dodge':n={l:cl(a.l+.3*w),s:a.s,c:cl(a.c+.1),w:a.w};break;case 'color_burn':n={l:cl(a.l-.3*w),s:cl(a.s+.1),c:cl(a.c+.2),w:a.w};break;
   case 'difference':n={l:Math.abs(a.l-b.l),s:Math.abs(a.s-b.s),c:Math.abs(a.c-b.c),w:a.w};break;
   case 'exclusion':n={l:(a.l+b.l)/2,s:(a.s+b.s)/2,c:(a.c+b.c)/2,w:a.w};break;
   case 'saturation':n={l:a.l,s:b.s,c:a.c,w:a.w};break;case 'color':n={l:a.l,s:b.s,c:a.c,w:b.w};break;case 'luminosity':n={l:b.l,s:a.s,c:b.c,w:a.w};break;
   case 'subtract':n={l:cl(a.l-w*b.l),s:cl(a.s-w*b.s),c:cl(a.c-w*b.c),w:a.w};break;}
  if(mode!=='normal'&&mode!=='subtract'&&mode!=='add')n={l:lerp(a.l,n.l,w),s:lerp(a.s,n.s,w),c:lerp(a.c,n.c,w),w:n.w};return n;}
function clean(t){return t.replace(/\s+/g,' ').replace(/\s+,/g,',').trim();}
function render_t(tpl,ctx){var t=tpl.replace(/\s*\(also emit[^)]*\)/,'');
  if(ctx.phrase_C)t=t.replace(/\[, \{phrase_C\}\]/,', '+ctx.phrase_C);else t=t.replace(/\[, \{phrase_C\}\]/,'');
  return t.replace(/\{([^}]+)\}/g,function(m,k){var v=ctx[k];if(v==null){var kk=k.replace(/\s+/g,' ');v=ctx[kk];}return v==null?m:v;});}
function kwDiff(a,b){var bs=b.map(norm);return a.filter(function(x){return bs.indexOf(norm(x))<0;});}
function palWords(v){return v.ax.palette.map(function(x){return label('palette',x);}).join(' + ');}
function foldPair(op,A,B,w,pctA){
  var mode=op,rule=RULES[op]||{};var R={name:A.name+' + '+B.name,ax:{},kw:[],avoid:A.avoid.slice(),pal:null,sc:null};
  if(op==='normal'){AX.forEach(function(a){R.ax[a]=w<.25?A.ax[a].slice():w>.75?B.ax[a].slice():(w>=.5?uni(B.ax[a],A.ax[a]):uni(A.ax[a],B.ax[a]));});R.kw=uni(w>=.5?B.kw:A.kw,w>=.5?A.kw:B.kw);R.pal=palMix('normal',A,B,w);R.sc=scMix('normal',A,B,w);}
  else if(op==='subtract'){AX.forEach(function(a){var rest=A.ax[a].filter(function(x){return B.ax[a].indexOf(x)<0;});R.ax[a]=rest.length?rest:(w>=.3?[NEUTRAL[a]]:A.ax[a].slice());});
    R.kw=w>=.3?kwDiff(A.kw,B.kw):A.kw.slice();R.avoid=uni(R.avoid,B.kw.concat(axWords(B)));
    var rem=A.pal.filter(function(x){var a=h2r(x);return B.pal.every(function(y){var b=h2r(y);return Math.sqrt(Math.pow(a[0]-b[0],2)+Math.pow(a[1]-b[1],2)+Math.pow(a[2]-b[2],2))>=60*(0.4+w);});});
    if(!rem.length)rem=['#222222','#555555','#888888','#BBBBBB','#EEEEEE'];var out=[];for(var i=0;out.length<5;i++){var b0=h2r(rem[i%rem.length]),t=Math.floor(i/rem.length)*.18;out.push(r2h([lerp(b0[0],255,t),lerp(b0[1],255,t),lerp(b0[2],255,t)]));}R.pal=out;R.sc=scMix('subtract',A,B,w);}
  else{var ww=w<.3?0:1;AX.forEach(function(a){R.ax[a]=ww?resolveAxis(rule[a]||'A',a,A,B):A.ax[a].slice();});R.kw=(mode==='add'||rule.line==='U')?uni(A.kw,B.kw):(op==='hue'||op==='saturation'||op==='color'||op==='luminosity'||rule.line==='A'?uni(A.kw,B.kw.slice(0,2)):uni(A.kw,B.kw));
    if(op==='add'){var pool=A.pal.concat(B.pal).sort(function(x,y){return r2hsl(h2r(x))[2]-r2hsl(h2r(y))[2];});R.pal=[0,1,2,3,4].map(function(i){return pool[Math.round(i*(pool.length-1)/4)];});}else R.pal=palMix(mode,A,B,w);
    R.sc=scMix(mode,A,B,w);}
  var tpl=(B_ops(op)||{}).prompt||'{A phrase}, {B phrase}';
  var ctx={'A':A.name,'B':B.name,'A phrase':A.phrase,'B phrase':B.phrase,'100-w':Math.round((1-w)*100),'w':Math.round(w*100),
   'A+B traits':clean(uni([A.phrase,B.phrase],axWords(R)).join(', ')),'B palette words':palWords(B),'A palette words':palWords(A),'B palette+lighting words':clean(palWords(B)+', '+B.ax.lighting.map(function(x){return label('lighting',x);}).join(' + ')),
   'B lighting+shading words':clean(B.ax.lighting.map(function(x){return label('lighting',x);}).concat(B.ax.shading.map(function(x){return label('shading',x);})).join(', ')),
   'A-only traits':kwDiff(A.kw,B.kw).join(', '),'B-only traits':kwDiff(B.kw,A.kw).join(', '),'B saturation: vivid|muted':B.sc.s>.55?'vivid':'muted',
   'phrase_A':A.phrase,'phrase_B':B.phrase,'merged axes words':axWords(R).join(', '),'A axes words':axWords(A).join(', '),'B keywords + B axis words':B.kw.concat(axWords(B)).join(', ')};
  R.phrase=clean(render_t(tpl,ctx));return R;}
function B_ops(op){return (B.ops&&B.ops[op])||(B.modes&&B.modes[op]);}
function merge(layers,op){
  var vs=layers.map(function(l){return {v:vstyle(byId[l.id]),w:l.w/100};});
  if(!vs.length)return null;if(vs.length===1){var v=vs[0].v;v.phrase=byId[layers[0].id].ps;return {v:v,text:byId[layers[0].id].ps,neg:''};}
  if(op==='add'){ // merge all at once
    var acc=vs[0].v;for(var i=1;i<vs.length;i++){acc=foldPair('add',acc,vs[i].v,1);} 
    var rest=vs.slice(2).map(function(x){return x.v.phrase;});
    var tpl=B.ops.add.prompt;var ctx={'phrase_A':vs[0].v.phrase,'phrase_B':vs[1].v.phrase,'phrase_C':rest.join(', '),'merged axes words':axWords(acc).join(', ')};
    return {v:acc,text:clean(render_t(tpl,ctx)),neg:''};}
  var A=vs[0].v,last=null;
  for(var j=1;j<vs.length;j++){var nv=foldPair(op,A,vs[j].v,vs[j].w);last=nv;A=nv;A.phrase=nv.phrase;A.avoid=nv.avoid;}
  var text=A.phrase;var neg='';
  if(op==='subtract')neg=A.avoid.join(', ');
  if(op==='difference')neg='';
  return {v:A,text:text,neg:neg};}
/* ---------- combine UI ---------- */
function addLayer(id){if(state.layers.length>=6){toast('최대 6개');return;}if(state.layers.some(function(l){return l.id===id;})){toast('이미 추가됨');return;}state.layers.push({id:id,w:state.layers.length?60:100});$('mix').hidden=false;renderMix();render();}
function buildOpSelect(){var sel=$('op');sel.innerHTML='';var g1=h('optgroup',{label:'Combine'});['add','subtract'].forEach(function(k){g1.appendChild(h('option',{value:k,text:B.ops[k].label}));});sel.appendChild(g1);
  var g2=h('optgroup',{label:'Blend modes (Photoshop-like)'});Object.keys(B.modes).forEach(function(k){g2.appendChild(h('option',{value:k,text:B.modes[k].label}));});sel.appendChild(g2);sel.value=state.op;}
function preview(){var p=$('preview');p.innerHTML='';var L=state.layers;if(!L.length){p.appendChild(h('div',{class:'hint',style:'padding:20px',text:'카드의 ＋ 로 스타일을 추가하세요'}));return;}
  function layerEl(s){if(T[s.id])return h('img',{src:T[s.id],class:'lay'});return h('div',{class:'lay',style:'background:'+grad(s)});}
  if(state.op==='subtract'&&L.length>1){var cv=h('canvas',{width:'384',height:'384'});p.appendChild(cv);subtractCanvas(cv,L);return;}
  L.forEach(function(l,i){var e=layerEl(byId[l.id]);if(i>0){e.style.mixBlendMode=CSSMODE[state.op]||'normal';e.style.opacity=(l.w/100);}p.appendChild(e);});}
function subtractCanvas(cv,L){var ctx=cv.getContext('2d');var W=384;
  function load(s){return new Promise(function(res){if(!T[s.id]){var c=document.createElement('canvas');c.width=c.height=W;var g=c.getContext('2d');var gr=g.createLinearGradient(0,0,W,W);s.hex.forEach(function(x,i){gr.addColorStop(i/4,x);});g.fillStyle=gr;g.fillRect(0,0,W,W);res(g.getImageData(0,0,W,W));return;}var im=new Image();im.onload=function(){var c=document.createElement('canvas');c.width=c.height=W;var g=c.getContext('2d');g.drawImage(im,0,0,W,W);try{res(g.getImageData(0,0,W,W));}catch(e){res(null);}};im.src=T[s.id];});}
  Promise.all(L.map(function(l){return load(byId[l.id]);})).then(function(d){if(!d[0]){return;}var out=ctx.createImageData(W,W),o=out.data,a=d[0].data;
    for(var i=0;i<o.length;i+=4){for(var k=0;k<3;k++){var v=a[i+k];for(var j=1;j<d.length;j++){if(d[j])v-=d[j].data[i+k]*(L[j].w/100)*0.9;}o[i+k]=Math.max(0,v);}o[i+3]=255;}
    ctx.putImageData(out,0,0);});}
function renderMix(){
  $('mixn').textContent=state.layers.length;buildOpSelect();
  var d=B_ops(state.op);$('opdesc').textContent=d?(d.css?'CSS: '+d.css+' · ':'')+(d.axes||''):'';
  var box=$('layers');box.innerHTML='';
  state.layers.forEach(function(l,i){var s=byId[l.id];
    var th=T[s.id]?h('img',{src:T[s.id]}):h('div',{class:'mini',style:'background:'+grad(s)});
    var rng=h('input',{type:'range',min:'0',max:'100',value:String(l.w),oninput:function(){l.w=+rng.value;wv.textContent=l.w+'%';update();}});var wv=h('span',{text:l.w+'%',style:'width:36px;font-size:11px'});
    box.appendChild(h('div',{class:'layer'},[th,h('div',{class:'nm'},[h('b',{text:s.ko}),h('div',{class:'hint',text:(i===0?'A (base) · ':'B'+i+' · ')+s.en})]),i>0||state.layers.length===1?rng:h('span',{class:'hint',text:'base'}),i>0?wv:null,
      h('button',{text:'↑',onclick:function(){if(i>0){var t=state.layers[i-1];state.layers[i-1]=l;state.layers[i]=t;renderMix();}}}),h('button',{text:'✕',onclick:function(){state.layers.splice(i,1);renderMix();render();}})]));});
  update();renderSaved();}
function update(){preview();var r=merge(state.layers,state.op);var sw=$('swatches');sw.innerHTML='';
  if(!r){$('mixprompt').value='';$('negbox').hidden=true;$('copyneg').hidden=true;$('mixaxes').textContent='';return;}
  r.v.pal.forEach(function(x){sw.appendChild(h('div',{style:'background:'+x,title:x}));});
  var pre='a sphere, a cube and a cone on a plain ground, ';$('mixprompt').value=pre+r.text;
  var hasNeg=!!r.neg;$('negbox').hidden=!hasNeg;$('copyneg').hidden=!hasNeg;$('mixneg').value=r.neg||'';
  $('mixaxes').textContent='axes → '+AX.map(function(a){return a+': '+r.v.ax[a].map(function(x){return label(a,x);}).join(' + ');}).join(' · ')+' · lightness '+r.v.sc.l.toFixed(2)+' · contrast '+r.v.sc.c.toFixed(2);}
function renderSaved(){var b=$('savedmixes');b.innerHTML='';if(!store.mixes.length)return;b.appendChild(h('h4',{text:'저장된 믹스'}));
  store.mixes.forEach(function(m,i){b.appendChild(h('div',{class:'layer'},[h('div',{class:'nm'},[h('b',{text:m.name}),h('div',{class:'hint',text:m.op+' · '+m.layers.map(function(l){return byId[l.id]?byId[l.id].en:l.id;}).join(' + ')})]),
    h('button',{text:'불러오기',onclick:function(){state.layers=m.layers.filter(function(l){return byId[l.id];}).map(function(l){return {id:l.id,w:l.w};});state.op=m.op;renderMix();}}),h('button',{text:'✕',onclick:function(){store.mixes.splice(i,1);save();renderSaved();}})]));});}
/* ---------- export / import ---------- */
function doExport(){var data={version:1,exported:new Date().toISOString(),favorites:store.favorites,collections:store.collections,mixes:store.mixes};var blob=new Blob([JSON.stringify(data,null,1)],{type:'application/json'});var a=h('a',{href:URL.createObjectURL(blob),download:'artstyles-userdata.json'});document.body.appendChild(a);a.click();a.remove();$('iomsg').textContent='내보냄: artstyles-userdata.json';}
function doImport(f){var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);if(!d||d.version!==1)throw new Error('version');
  var replace=confirm('확인 = 현재 데이터와 병합 / 취소 = 덮어쓰기');
  if(!replace){store.favorites=[];store.collections=[];store.mixes=[];}
  (d.favorites||[]).forEach(function(id){if(byId[id]&&store.favorites.indexOf(id)<0)store.favorites.push(id);});
  (d.collections||[]).forEach(function(c){var ex=store.collections.filter(function(x){return x.name===c.name;})[0];var ids=(c.ids||[]).filter(function(id){return byId[id];});if(ex)ids.forEach(function(id){if(ex.ids.indexOf(id)<0)ex.ids.push(id);});else store.collections.push({name:c.name,ids:ids,created:c.created||new Date().toISOString()});});
  (d.mixes||[]).forEach(function(m){if(!store.mixes.some(function(x){return x.name===m.name;}))store.mixes.push(m);});
  save();render();$('iomsg').textContent='불러오기 완료: 즐겨찾기 '+store.favorites.length+', 컬렉션 '+store.collections.length+', 믹스 '+store.mixes.length;}catch(e){$('iomsg').textContent='불러오기 실패: '+e.message;}};r.readAsText(f);}
/* ---------- wiring ---------- */
$('q').addEventListener('input',function(){state.q=this.value;state.shown=120;render();});
$('more').addEventListener('click',function(){state.shown+=120;render();});
$('mclose').addEventListener('click',function(){$('modal').hidden=true;});$('modal').addEventListener('click',function(e){if(e.target===this)this.hidden=true;});
$('btn-mix').addEventListener('click',function(){$('mix').hidden=!$('mix').hidden;renderMix();});$('mixclose').addEventListener('click',function(){$('mix').hidden=true;});
$('btn-io').addEventListener('click',function(){$('iopanel').hidden=false;});$('ioclose').addEventListener('click',function(){$('iopanel').hidden=true;});
$('exp').addEventListener('click',doExport);$('imp').addEventListener('change',function(){if(this.files[0])doImport(this.files[0]);this.value='';});
$('op').addEventListener('change',function(){state.op=this.value;renderMix();});
$('copyprompt').addEventListener('click',function(){copy($('mixprompt').value);});$('copyneg').addEventListener('click',function(){copy($('mixneg').value);});
$('clearmix').addEventListener('click',function(){state.layers=[];renderMix();render();});
$('savemix').addEventListener('click',function(){if(!state.layers.length)return;var n=$('mixname').value.trim()||('mix '+(store.mixes.length+1));store.mixes.push({name:n,op:state.op,layers:state.layers.map(function(l){return {id:l.id,w:l.w};}),prompt:$('mixprompt').value,created:new Date().toISOString()});save();$('mixname').value='';renderSaved();toast('저장됨');});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){$('modal').hidden=true;$('iopanel').hidden=true;}});
$('build').textContent=(BU.count||S.length)+' styles · '+(BU.thumbs||0)+' thumbnails · built '+(BU.built||'');
window.__app={S:S,merge:merge,state:state,addLayer:addLayer,renderMix:renderMix,store:store,byId:byId};
render();
})();
