'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {parseBatch,infer,audit} = require('./engine.js');
test('required, optional and nullable are distinct', () => {
  const r = audit([{x:1,y:'s'},{x:null}],[{x:null},{y:'a'},{x:1,y:null}]);
  assert.deepEqual(r.valid,[true,false,false]);
  assert.deepEqual(r.schema.required,['x']);
});
test('nested arrays identify the failing index', () => {
  const r = audit([{x:[{k:true}]}],[{x:[{k:false},{k:0}]}]);
  assert.equal(r.issues[0].path,'/0/x/1/k');
});
test('empty arrays allow new items', () => assert.deepEqual(infer([[]]).items,{}));
test('unknown fields can be allowed at any depth', () => {
  const example = [[{x:{}}],[{x:{y:1}}]];
  assert.equal(audit(...example).issues.length,1);
  assert.equal(audit(...example,false).issues.length,0);
});
test('reserved property names and JSON Pointer escaping', () => {
  const rows = parseBatch('[{"__proto__":1,"a/b~c":1}]');
  const r = audit(rows,[{}]);
  assert.deepEqual(r.issues.map(i=>i.path),['/0/__proto__','/0/a~1b~0c']);
});
test('integer is a subtype of number', () => {
  assert.equal(infer([1,2.4]).type,'number');
  assert.equal(audit([{v:1.5}],[{v:1}]).valid[0],true);
});
test('invalid records, unsafe integers and deep objects fail', () => {
  for (const text of ['[]','[1]','{}','[{"id":9007199254740993}]','[{"x":'+'['.repeat(20)+'0'+']'.repeat(20)+'}]'])
    assert.throws(()=>parseBatch(text));
});
test('mixed arrays, objects and null can coexist', () => {
  const rows = [{a:{n:1}},{a:null},{a:[1,2]}];
  assert.ok(audit(rows,rows).valid.every(Boolean));
});
