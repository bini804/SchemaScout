'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function metrics(values) {
  $('metrics').innerHTML = Object.entries(values).map(([key,value]) =>
    '<div><small>'+esc(key)+'</small><strong>'+esc(value)+'</strong></div>').join('');
}

function download(name,data) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.download = name+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const reference = [
  {id:1,team:{name:'Design'},tags:['ux'],active:true},
  {id:2,team:{name:'Platform'},tags:[],active:false,note:null},
  {id:3,team:{name:'Data'},tags:['ml'],active:true,note:'Pilot'}
];
const sample = [
  {id:4,team:{name:'QA'},tags:['test'],active:true},
  {id:'5',team:{},tags:['web',42],active:true},
  {id:6,team:{name:'Tools'},tags:[],active:false,region:'North'}
];
let result;
const pretty = v => JSON.stringify(v,null,2);
function clearReport() {
  result = null;
  $('schema').disabled = $('report').disabled = true;
  $('metrics').innerHTML = $('findings').innerHTML = $('preview').textContent = '';
  $('notice').textContent = 'Run the audit to refresh results.';
}
function run() {
  clearReport();
  let field = 'Reference';
  try {
    const base = parseBatch($('base').value);
    field = 'Incoming';
    const incoming = parseBatch($('incoming').value);
    result = audit(base,incoming,$('policy').value==='strict');
    $('notice').textContent = '';
    const {issues,valid,schema} = result;
    const passed = valid.filter(Boolean).length;
    metrics({'Passed':passed,'Failed':valid.length-passed,'Issues':issues.length});
    $('findings').innerHTML = '<div class="track"><i style="width:'+100*passed/valid.length+'%"></i></div>'+
      '<small>'+passed+' of '+valid.length+' records passed · Paths start at record 0</small>'+
      (issues.length ? issues.slice(0,100).map(issue =>
        '<article><div class="row"><code>'+esc(issue.path)+'</code><span class="tag">'+issue.kind+'</span></div>'+
        (issue.expected?'<p>Expected '+esc(issue.expected)+', found '+issue.actual+'.</p>':'')+'</article>').join('') :
        '<article>All incoming records match the inferred schema.</article>')+
      (issues.length>100?'<p>Showing 100 issues. Export the report for the complete list.</p>':'');
    $('preview').textContent = pretty(schema);
    $('schema').disabled = $('report').disabled = false;
  } catch (e) {
    $('notice').textContent = field+' batch · '+e.message;
  }
}
$('audit').onclick = run;
$('reset').onclick = () => {
  $('base').value = pretty(reference);
  $('incoming').value = pretty(sample);
  $('policy').value = 'strict';
  run();
};
$('good').onclick = () => {
  try {
    $('incoming').value = pretty(parseBatch($('base').value));
    run();
  } catch (e) { $('notice').textContent = 'Reference batch · '+e.message; }
};
$('schema').onclick = () => download('record-schema',result.schema);
$('report').onclick = () => download('schema-audit',result);
for (const id of ['base','incoming']) $(id).oninput = clearReport;
$('policy').onchange = run;
$('reset').click();
