(function(){
'use strict';
var KEY='drugdir.v1';
var FIELDS=[['side','Side effects'],['directions','Directions'],['age','Suitable age and cautions']];
var view=document.getElementById('view');
var store=load();
var lastQuery='';
var MASCOT='<svg class="mascot" viewBox="0 0 120 120" aria-hidden="true">'+
'<g transform="rotate(20 60 62)"><rect x="34" y="14" width="52" height="96" rx="26" fill="#fff" stroke="#2e2650" stroke-width="3"/>'+
'<path d="M34 62h52v22a26 26 0 0 1-52 0z" fill="#ffb8cf" stroke="#2e2650" stroke-width="3"/>'+
'<circle class="eye" cx="50" cy="42" r="4" fill="#2e2650"/><circle class="eye" cx="70" cy="42" r="4" fill="#2e2650"/>'+
'<path d="M53 50q7 7 14 0" fill="none" stroke="#2e2650" stroke-width="3" stroke-linecap="round"/>'+
'<circle cx="43" cy="51" r="4" fill="#ffc9da"/><circle cx="77" cy="51" r="4" fill="#ffc9da"/></g>'+
'<path class="spark" d="M16 26l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffd45c"/>'+
'<path class="spark two" d="M103 74l2.500 6.500 6.500 2.500-6.500 2.500-2.500 6.500-2.500-6.500-6.500-2.500 6.500-2.500z" fill="#8fd9b4"/></svg>';

function blank(){return {added:{},extra:{},recent:[],removed:{},rx:[]};}
function load(){
  var raw=null;
  try{raw=localStorage.getItem(KEY);}catch(e){}
  if(!raw)return blank();
  try{return Object.assign(blank(),JSON.parse(raw));}
  catch(e){try{localStorage.setItem(KEY+'.damaged',raw);}catch(x){}return blank();}
}
function save(msg){
  try{localStorage.setItem(KEY,JSON.stringify(store));if(msg){toast(msg);hearts();}return true;}
  catch(e){toast('Could not save on this phone. Check storage or private mode.');return false;}
}
var toastTimer;
function toast(t){var el=document.getElementById('toast');el.textContent=t;el.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.className='';},2600);}
function hearts(){
  ['\u2665','\u2726','\u2665','\u2726','\u2665'].forEach(function(c,i){
    var s=h('span',{'class':'heart','aria-hidden':'true'},c);
    s.style.left=(18+i*16)+'%';s.style.color=['#ff7aa5','#ffc53d','#8d6ff0','#4cc48a','#ff7aa5'][i];s.style.animationDelay=(i*0.06)+'s';
    document.body.append(s);setTimeout(function(){s.remove();},1500);
  });
}
function h(tag,attrs){
  var el=document.createElement(tag);
  Object.keys(attrs||{}).forEach(function(k){
    if(k.slice(0,2)==='on')el.addEventListener(k.slice(2),attrs[k]);else el.setAttribute(k,attrs[k]);
  });
  for(var i=2;i<arguments.length;i++){
    [].concat(arguments[i]).forEach(function(c){if(c!=null&&c!==false)el.append(c);});
  }
  return el;
}
function idOf(name){return name.trim().toLowerCase().replace(/\s+/g,' ');}
function has(o,k){return Object.prototype.hasOwnProperty.call(o,k);}

var base=window.DRUGS.map(function(r){return {id:idOf(r[0]),name:r[0],use:r[1],cat:r[2],mine:false};});
var baseIds={};base.forEach(function(d){baseIds[d.id]=d;});
function all(){
  var mine=Object.keys(store.added).filter(function(id){return !has(baseIds,id);}).map(function(id){
    var a=store.added[id];return {id:id,name:a.name,use:a.use,cat:'',mine:true};
  });
  Object.keys(store.extra).forEach(function(id){
    if(!has(baseIds,id)&&!has(store.added,id))mine.push({id:id,name:store.extra[id].name||id,use:'No longer in the main list',cat:'',mine:false});
  });
  return base.concat(mine).filter(function(d){return !has(store.removed,d.id);}).sort(function(a,b){return a.name.localeCompare(b.name);});
}
function find(id){return all().filter(function(d){return d.id===id;})[0];}
function link(d){return '#/drug/'+encodeURIComponent(d.id);}
function row(d){
  var letter=d.name.charAt(0).toUpperCase();
  return h('a',{href:link(d)},h('span',{'class':'badge c'+(letter.charCodeAt(0)%5),'aria-hidden':'true'},letter),
    h('span',{'class':'txt'},h('strong',{},d.name),d.mine?' ':null,d.mine?h('span',{'class':'tag'},'Added by you'):null,h('small',{},d.use)));
}
function listOf(drugs){
  var box=h('div',{'class':'list'}),shown=0;
  var more=h('button',{'class':'alt',type:'button',onclick:next},'Show more');
  function next(){drugs.slice(shown,shown+60).forEach(function(d){box.append(row(d));});shown+=60;more.hidden=shown>=drugs.length;}
  next();
  return [box,more];
}
function search(q){
  var words=q.toLowerCase().split(/\s+/).filter(Boolean);
  var first=words.join(' ');
  return all().filter(function(d){
    var x=extraOf(d.id);
    var text=(d.name+' '+d.use+' '+d.cat+' '+(x.note||'')).toLowerCase();
    return words.every(function(w){return text.indexOf(w)>-1;});
  }).sort(function(a,b){
    return (b.name.toLowerCase().indexOf(first)===0)-(a.name.toLowerCase().indexOf(first)===0);
  });
}

function home(){
  var results=h('div',{});
  var hero=h('div',{'class':'hero'});
  hero.innerHTML=MASCOT;
  var pet=hero.firstChild;
  pet.addEventListener('click',function(){pet.classList.add('wiggle');setTimeout(function(){pet.classList.remove('wiggle');},650);});
  hero.append(h('h1',{},'Drug Directory'),h('p',{},'Exclusive app for Dr. Mansi Thakur'));
  var input=h('input',{id:'q',type:'search',autocomplete:'off',placeholder:'Search by medicine or symptom','aria-label':'Search by medicine or symptom',oninput:function(){lastQuery=input.value;draw();}});
  input.value=lastQuery;
  hero.append(input);
  function draw(){
    var q=input.value.trim();
    results.replaceChildren();
    hero.className=q?'hero small':'hero';
    if(!q){
      var recent=store.recent.map(find).filter(Boolean);
      if(recent.length){
        results.append(h('h2',{'class':'center'},'Recently opened'),h('div',{'class':'chips'},recent.map(function(d){return h('a',{href:link(d)},d.name);})));
      }
      results.append(h('p',{'class':'center'},h('a',{href:'#/all'},'Browse all '+all().length+' medicines A to Z')));
      return;
    }
    var found=search(q);
    results.append(h('h2',{},found.length+(found.length===1?' result':' results')));
    if(found.length)results.append.apply(results,listOf(found));
    else results.append(h('p',{},'Not in the list yet. ',h('a',{href:'#/add/'+encodeURIComponent(q)},'Add it')));
  }
  view.replaceChildren(hero,results);
  draw();
}
function browse(){
  view.replaceChildren.apply(view,[h('a',{'class':'back',href:'#/'},'\u2190 Back'),h('h1',{},'All medicines')].concat(listOf(all())));
}

function extraOf(id){return has(store.extra,id)?store.extra[id]:{};}
function setExtra(id,key,val){
  var x=Object.assign({},extraOf(id));
  if(val)x[key]=val;else delete x[key];
  delete x.name;
  if(Object.keys(x).length){var d=find(id);x.name=d?d.name:id;store.extra[id]=x;}else delete store.extra[id];
}
function detail(id){
  var d=find(id);
  if(!d){location.hash='#/';return;}
  store.recent=[id].concat(store.recent.filter(function(r){return r!==id;})).slice(0,6);
  save();
  var x=extraOf(id);
  function part(i,title,value){return h('section',{'class':'card t'+i},h('h2',{},title),h('div',{'class':value?'val':'val empty'},value||'Not added yet'));}
  var note=h('textarea',{id:'note','aria-label':'My note',placeholder:'Write what you want to remember'});
  note.value=x.note||'';
  var kids=[h('a',{'class':'back',href:'#/'},'\u2190 Back'),h('h1',{},d.name),
    d.mine?h('span',{'class':'tag'},'Added by you'):null,
    part(0,'Used for',d.use),!d.mine&&has(store.added,id)?part(2,'Used for, as you added it',store.added[id].use):null,d.cat?part(4,'Category',d.cat):null,
    FIELDS.map(function(f,i){
      var ref=!d.mine&&has(window.DETAILS,id)?window.DETAILS[id][f[0]]:'';
      return part(i+1,f[1],ref&&x[f[0]]?ref+'\n\nYour addition: '+x[f[0]]:ref||x[f[0]]);
    }),
    !d.mine&&has(window.DETAILS,id)?h('p',{'class':'src'},'Side effects, directions and age summarised from the ',h('a',{href:window.DETAILS[id].src,target:'_blank',rel:'noopener'},'NHS (UK) page'),' on 29 Dec 2026.'):null,
    h('button',{type:'button','class':x.checked?'done':'alt','aria-pressed':x.checked?'true':'false',onclick:function(){setExtra(id,'checked',x.checked?'':'yes');if(save(x.checked?'Tick removed':'Marked as checked'))detail(id);}},x.checked?'\u2713 Checked by you':'Mark as checked'),
    h('button',{type:'button',onclick:function(){rxDraft={name:d.name,use:''};location.hash='#/prescribed';}},'Prescribe this'),
    h('h2',{},'My note'),note,
    h('button',{type:'button',onclick:function(){setExtra(id,'note',note.value.trim());save('Note saved');}},'Save note'),
    h('button',{type:'button','class':'alt',onclick:function(){location.hash='#/edit/'+encodeURIComponent(id);}},'Add or edit details'),
    h('button',{type:'button','class':'del',onclick:function(){removeDrug(d);}},'Delete this medicine'),
    h('p',{'class':'warn'},d.mine?'You typed this entry. Check it against a standard reference before use.':'This list has not been clinically checked. Confirm use, dose and age limits in a standard reference.')];
  view.replaceChildren();
  view.append.apply(view,kids.flat(3).filter(Boolean));
}

function form(editId,prefill){
  var d=editId?find(editId):null;
  if(editId&&!d){location.hash='#/';return;}
  var x=d?extraOf(d.id):{};
  var builtIn=d&&!d.mine;
  var inputs={};
  function field(key,label,value,area){
    var el=h(area?'textarea':'input',{});
    el.value=value||'';inputs[key]=el;
    return h('label',{},label,el);
  }
  var kids=[h('a',{'class':'back',href:d?link(d):'#/'},'\u2190 Back'),h('h1',{},d?(builtIn?d.name:'Edit drug'):'Add a drug')];
  if(!d)kids.push(h('p',{},'Something missing? Add it here. It will be marked "Added by you".'));
  if(!builtIn){
    var nameField=field('name','Drug name (required)',d?d.name:prefill);
    if(d)inputs.name.readOnly=true;
    kids.push(nameField,field('use','Used for (required)',d?d.use:''));
  }
  FIELDS.forEach(function(f){kids.push(field(f[0],f[1],x[f[0]],true));});
  kids.push(field('note','My note',x.note,true));
  kids.push(h('button',{type:'button',onclick:submit},d?'Save':'Save drug'));
  function submit(){
    var id=d?d.id:idOf(inputs.name.value);
    if(!builtIn){
      var name=inputs.name.value.trim(),use=inputs.use.value.trim();
      if(!name||!use){toast('Enter the drug name and what it is used for');return;}
      if(!d&&has(store.removed,id)&&has(baseIds,id)){delete store.removed[id];if(save('That medicine was deleted earlier. It is back now.'))location.hash=link(baseIds[id]);return;}
      if(!d&&find(id)){toast('Already in the list');location.hash=link(find(id));return;}
      store.added[id]={name:name,use:use};
    }
    FIELDS.concat([['note']]).forEach(function(f){setExtra(id,f[0],inputs[f[0]].value.trim());});
    if(save('Saved'))location.hash='#/drug/'+encodeURIComponent(id);
  }
  view.replaceChildren.apply(view,kids);
}

function removeDrug(d){
  if(!confirm(d.mine?'Delete '+d.name+' and its notes? This cannot be undone.':'Delete '+d.name+' from your list? You can bring it back from My notes.'))return;
  if(d.mine){delete store.added[d.id];delete store.extra[d.id];}
  else store.removed[d.id]=d.name;
  store.recent=store.recent.filter(function(r){return r!==d.id;});
  if(save()){toast('Deleted');location.hash='#/';}
}

/* Prescribed: a dated log of medicine and reason. No patient details are asked for. */
var rxDraft=null;
function two(n){return (n<10?'0':'')+n;}
function niceDate(v){return new Date(v+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});}
function niceTime(v){var p=v.split(':'),n=+p[0];return (n%12||12)+':'+p[1]+(n<12?' am':' pm');}
function prescribed(){
  var now=new Date(),draft=rxDraft||{};rxDraft=null;
  var date=h('input',{type:'date',id:'rx-date'}),time=h('input',{type:'time',id:'rx-time'});
  date.value=now.getFullYear()+'-'+two(now.getMonth()+1)+'-'+two(now.getDate());
  time.value=two(now.getHours())+':'+two(now.getMinutes());
  var name=h('input',{id:'rx-name',autocomplete:'off',placeholder:'Start typing the drug name',oninput:suggest});
  var why=h('input',{id:'rx-for',autocomplete:'off',placeholder:'For example: fever',oninput:byReason});
  name.value=draft.name||'';why.value=draft.use||'';
  var picks=h('div',{'class':'chips picks'});
  function suggest(){
    var q=idOf(name.value);picks.replaceChildren();byReason();
    if(q.length<2)return;
    var hits=all().filter(function(d){return d.id.indexOf(q)>-1;}).sort(function(a,b){return (b.id.indexOf(q)===0)-(a.id.indexOf(q)===0);}).slice(0,5);
    if(hits.length===1&&hits[0].id===q)return;
    hits.forEach(function(d){picks.append(h('button',{type:'button',onclick:function(){name.value=d.name;picks.replaceChildren();why.focus();}},d.name));});
  }
  var forPicks=h('div',{});
  /* Medicines whose "used for" text matches. Her own past choices come first. */
  function byReason(){
    forPicks.replaceChildren();
    var q=why.value.trim().toLowerCase();
    if(q.length<3||name.value.trim())return;
    var words=q.split(/\s+/);
    var past={};store.rx.forEach(function(r){if(r.use.toLowerCase().indexOf(q)>-1){var k=idOf(r.name);past[k]=(past[k]||0)+1;}});
    function rank(d){return (past[d.id]||0)*10+(has(window.DETAILS,d.id)||extraOf(d.id).checked?1:0);}
    var hits=all().filter(function(d){
      /* match within one phrase, and skip "without fever" or "... prevention" phrases unless asked for */
      return past[d.id]||d.use.toLowerCase().split(/[,;:]/).some(function(phrase){
        if(/\b(without|not|except|avoid)\b/.test(phrase)||(/\b(prevention|vaccine)\b/.test(phrase)&&!/prevent|vaccin/.test(q)))return false;
        var text=' '+phrase.replace(/[^a-z0-9]+/g,' ');
        return words.every(function(w){return text.indexOf(' '+w)>-1;});
      });
    }).sort(function(a,b){return rank(b)-rank(a);});
    if(!hits.length){forPicks.append(h('p',{'class':'empty'},'No medicine listed for this. You can still type any drug name.'));return;}
    var box=h('div',{'class':'chips picks'}),shown=0;
    var more=h('button',{type:'button','class':'more',onclick:next},'More');
    function next(){
      more.remove();
      hits.slice(shown,shown+8).forEach(function(d){box.append(h('button',{type:'button',onclick:function(){name.value=d.name;forPicks.replaceChildren();picks.replaceChildren();}},d.name));});
      shown+=8;if(shown<hits.length)box.append(more);
    }
    next();
    forPicks.append(h('p',{'class':'src'},'Listed for this ('+hits.length+'). Not clinically checked.'),box);
  }
  function preview(){
    var item={date:date.value,time:time.value,name:name.value.trim(),use:why.value.trim()};
    if(!item.date||!item.time||!item.name||!item.use){toast('Fill in date, time, drug name and what it is for');return;}
    function line(k,v){return h('div',{'class':'line'},h('small',{},k),h('strong',{},v));}
    var chosen=find(idOf(item.name)),warn=!chosen;
    var caution=chosen?[!chosen.mine&&has(window.DETAILS,chosen.id)?window.DETAILS[chosen.id].age:'',extraOf(chosen.id).age].filter(Boolean).join('\n'):'';
    sheet.replaceChildren(h('div',{'class':'panel'},h('h2',{},'Preview'),
      line('Date',niceDate(item.date)),line('Time',niceTime(item.time)),line('Drug name',item.name),line('For what',item.use),
      caution?h('p',{'class':'warn val'},'Age and cautions: '+caution):null,
      warn?h('p',{'class':'warn'},'This name is not in your medicine list. Check the spelling.'):null,
      h('button',{type:'button',onclick:function(){
        item.id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
        store.rx.push(item);
        if(save('Saved to Prescribed')){closeSheet();prescribed();}else store.rx.pop();
      }},'Confirm and save'),
      h('button',{type:'button','class':'alt',onclick:closeSheet},'Go back and edit')));
    sheet.hidden=false;
  }
  var log=store.rx.slice().sort(function(a,b){return (b.date+b.time).localeCompare(a.date+a.time);});
  var list=h('div',{});
  var find_=h('input',{type:'search',id:'rx-search',autocomplete:'off',placeholder:'Search by drug name or for what','aria-label':'Search prescribed drugs',oninput:drawLog});
  function drawLog(){
    var words=find_.value.toLowerCase().split(/\s+/).filter(Boolean);
    var found=log.filter(function(r){var t=(r.name+' '+r.use).toLowerCase();return words.every(function(w){return t.indexOf(w)>-1;});});
    list.replaceChildren.apply(list,found.length?found.map(entry):[h('p',{'class':'empty'},log.length?'No saved entry matches.':'Nothing saved yet.')]);
  }
  function entry(r){
      return h('div',{'class':'rx'},h('span',{'class':'txt'},h('strong',{},r.name),h('span',{},r.use),h('small',{},niceDate(r.date)+', '+niceTime(r.time))),
        h('button',{type:'button','aria-label':'Delete entry for '+r.name,onclick:function(){
          if(!confirm('Delete this entry for '+r.name+'? This cannot be undone.'))return;
          store.rx=store.rx.filter(function(e){return e.id!==r.id;});
          if(save()){toast('Entry deleted');prescribed();}
        }},'\u2715'));
  }
  view.replaceChildren(h('h1',{style:'padding-top:4px'},'Prescribed'),
    h('div',{'class':'two'},h('label',{},'Date',date),h('label',{},'Time',time)),
    h('label',{},'Drug name',name),picks,h('label',{},'For what',why),forPicks,
    h('button',{type:'button',onclick:preview},'Prescribe'),
    h('h2',{},log.length?'Prescribed drugs ('+log.length+')':'Prescribed drugs'),
    log.length?find_:'',list);
  drawLog();
  suggest();
}

function notes(){
  var mine=all().filter(function(d){return d.mine||has(store.extra,d.id)||has(store.added,d.id);});
  var picker=h('input',{type:'file',accept:'.json,application/json',id:'imp',style:'display:none',onchange:function(){
    var f=picker.files[0];if(!f)return;
    f.text().then(function(t){restore(JSON.parse(t));}).catch(function(){toast('That file is not a Drug Directory backup');});
  }});
  view.replaceChildren(h('h1',{style:'padding-top:20px'},'My notes'));
  if(mine.length){
    view.append(h('div',{'class':'list'},mine.map(function(d){
      var r=row(d),n=extraOf(d.id).note;
      if(n)r.querySelector('small').textContent=n;
      return r;
    })));
  }else view.append(h('p',{'class':'empty'},'Nothing saved yet. Open a medicine to write a note.'));
  var gone=Object.keys(store.removed);
  if(gone.length){
    view.append(h('h2',{},'Deleted medicines'),h('div',{},gone.map(function(id){
      return h('div',{'class':'rx'},h('span',{'class':'txt'},h('strong',{},store.removed[id])),
        h('button',{type:'button','class':'wide',onclick:function(){delete store.removed[id];if(save('Brought back'))notes();}},'Bring back'));
    })));
  }
  view.append(h('h2',{},'Backup'),h('p',{},'Notes, added drugs and the prescribed list stay on this phone only. Save a backup after each camp.'),
    h('button',{type:'button',onclick:backup},'Save backup file'),
    h('label',{'class':'file','for':'imp'},'Restore from backup'),picker);
}
function backup(){
  var json=JSON.stringify({app:'drug-directory',version:1,added:store.added,extra:store.extra,removed:store.removed,rx:store.rx},null,1);
  var name='drug-directory-backup-'+new Date().toISOString().slice(0,10)+'.json';
  if(window.AndroidApp){window.AndroidApp.saveBackup(json,name);return;}
  var blob=new Blob([json],{type:'application/json'});
  var a=h('a',{href:URL.createObjectURL(blob),download:name});
  document.body.append(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},5000);
}
/* Restore merges: nothing already on the phone is deleted or overwritten. */
function restore(data){
  if(!data||data.app!=='drug-directory'){toast('That file is not a Drug Directory backup');return;}
  Object.keys(data.added||{}).forEach(function(id){
    var a=data.added[id];
    if(!has(store.added,id)&&a&&typeof a.name==='string'&&typeof a.use==='string')store.added[id]={name:a.name,use:a.use};
  });
  Object.keys(data.extra||{}).forEach(function(id){
    var inc=data.extra[id]||{};
    ['side','directions','age','note','checked'].forEach(function(k){
      if(typeof inc[k]!=='string')return;
      var cur=extraOf(id)[k];
      if(!cur)setExtra(id,k,inc[k]);
      else if(cur!==inc[k]&&cur.indexOf(inc[k])<0)setExtra(id,k,cur+'\n'+inc[k]);
    });
  });
  Object.keys(data.removed||{}).forEach(function(id){
    if(has(baseIds,id)&&!has(store.extra,id))store.removed[id]=baseIds[id].name;
  });
  (Array.isArray(data.rx)?data.rx:[]).forEach(function(r){
    if(r&&['id','date','time','name','use'].every(function(k){return typeof r[k]==='string';})&&
      !store.rx.some(function(e){return e.id===r.id;}))store.rx.push({id:r.id,date:r.date,time:r.time,name:r.name,use:r.use});
  });
  if(save('Backup restored'))notes();
}

/* Updates: version.json on the site is compared with the copy saved on the phone.
   An update replaces only the app files. Notes and added drugs live in localStorage and are not touched. */
var bell=document.getElementById('bell'),sheet=document.getElementById('sheet');
var current=null,latest=null,checkFailed=false;
function getJSON(url){return fetch(url,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();});}
function newer(){return !!(current&&latest&&latest.version>current.version);}
function checkUpdates(){
  return getJSON('version.json').then(function(c){current=c;return getJSON('version.json?check=1');})
    .then(function(l){latest=l;checkFailed=false;},function(){checkFailed=true;})
    .then(function(){
      bell.classList.toggle('has',newer());
      bell.setAttribute('aria-label',newer()?'Updates: a new one is ready':'Updates');
      if(!sheet.hidden)drawSheet();
    });
}
function drawSheet(){
  var box=h('div',{'class':'panel'});
  if(newer()){
    box.append(h('h2',{},'New update ready'),h('ul',{},(latest.notes||[]).map(function(n){return h('li',{},String(n));})),
      h('p',{},'Your notes, added drugs and prescribed list will stay as they are.'),
      h('button',{type:'button',onclick:applyUpdate},'Update now'));
  }else{
    box.append(h('h2',{},checkFailed?'Could not check':'You are up to date'),
      h('p',{},checkFailed?'Connect to the internet and tap the bell again.':'No new updates.'));
  }
  if(current)box.append(h('p',{'class':'empty'},'Version '+current.version+', '+current.date));
  box.append(h('button',{type:'button','class':'alt',onclick:closeSheet},'Close'));
  sheet.replaceChildren(box);
}
function closeSheet(){sheet.hidden=true;}
function applyUpdate(){
  var worker=navigator.serviceWorker&&navigator.serviceWorker.controller;
  if(!worker){location.reload();return;}
  toast('Updating\u2026');
  var channel=new MessageChannel();
  channel.port1.onmessage=function(e){
    if(e.data==='ok')location.reload();else toast('Update failed. Nothing was changed. Try again online.');
  };
  worker.postMessage('update',[channel.port2]);
}
bell.addEventListener('click',function(){sheet.hidden=false;sheet.replaceChildren(h('div',{'class':'panel'},h('p',{},'Checking\u2026')));checkUpdates();});
sheet.addEventListener('click',function(e){if(e.target===sheet)closeSheet();});

function route(){
  var parts=location.hash.slice(2).split('/');
  var page=parts[0],arg='';
  try{arg=decodeURIComponent(parts.slice(1).join('/'));}catch(e){}
  var tab='home';
  closeSheet();
  if(page==='drug')detail(arg);
  else if(page==='edit')form(arg);
  else if(page==='add'){tab='add';form(null,arg);}
  else if(page==='prescribed'){tab='rx';prescribed();}
  else if(page==='notes'){tab='notes';notes();}
  else if(page==='all')browse();
  else home();
  document.querySelectorAll('nav a').forEach(function(a){a.className=a.dataset.tab===tab?'on':'';});
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});
checkUpdates();
})();
