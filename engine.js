'use strict';
function typeOf(v) {
  if (v===null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v==='number' && Number.isInteger(v)) return 'integer';
  return typeof v;
}
const own = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);

function parseBatch(raw) {
  if (raw.length>50000) throw Error('Limit each batch to 50,000 characters.');
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows) || !rows.length || rows.length>500 ||
    rows.some(v => typeOf(v)!=='object')) throw Error('Enter an array of 1–500 objects.');
  function inspect(value,depth) {
    if (depth>15) throw Error('Reduce nesting to 15 levels.');
    if (typeof value==='number' && (!Number.isFinite(value) ||
      (Number.isInteger(value) && !Number.isSafeInteger(value))))
      throw Error('Use finite numbers and quote large integer identifiers.');
    if (value && typeof value==='object') Object.values(value).forEach(v=>inspect(v,depth+1));
  }
  inspect(rows,0);
  return rows;
}

// Only objects contribute to requiredness. Nulls are a separate allowed type.
function infer(values,strict=true) {
  if (!values.length) return {};
  const types = new Set(values.map(typeOf));
  if (types.has('number')) types.delete('integer');
  const schema = {type:types.size===1 ? Array.from(types)[0] : Array.from(types).sort()};
  if (types.has('array')) schema.items = infer(values.filter(Array.isArray).flat(),strict);
  if (types.has('object')) {
    const objects = values.filter(v => typeOf(v)==='object');
    const fields = new Map();
    for (const obj of objects) for (const [name,v] of Object.entries(obj)) {
      if (!fields.has(name)) fields.set(name,[]);
      fields.get(name).push(v);
    }
    schema.properties = Object.create(null);
    schema.required = [];
    schema.additionalProperties = !strict;
    for (const name of Array.from(fields.keys()).sort()) {
      const samples = fields.get(name);
      schema.properties[name] = infer(samples,strict);
      if (samples.length===objects.length) schema.required.push(name);
    }
  }
  return schema;
}

function audit(reference,incoming,strict=true) {
  const schema = {$schema:'https://json-schema.org/draft/2020-12/schema',...infer(reference,strict)};
  const issues = [];
  const segment = key => '/'+key.replace(/~/g,'~0').replace(/\//g,'~1');
  function check(value,rule,path) {
    if (!rule.type) return;
    const choices = [].concat(rule.type);
    const actual = typeOf(value);
    if (!choices.includes(actual) && !(actual==='integer' && choices.includes('number'))) {
      issues.push({path,kind:'Type mismatch',expected:choices.join(' or '),actual});
      return;
    }
    if (actual==='array') value.forEach((v,i) => check(v,rule.items,path+'/'+i));
    if (actual!=='object') return;
    for (const key of rule.required) if (!own(value,key))
      issues.push({path:path+segment(key),kind:'Missing field'});
    for (const [key,v] of Object.entries(value)) {
      const child = path+segment(key);
      if (own(rule.properties,key)) check(v,rule.properties[key],child);
      else if (!rule.additionalProperties) issues.push({path:child,kind:'Unexpected field'});
    }
  }
  const valid = [];
  incoming.forEach((v,i) => {
    const before = issues.length;
    check(v,schema,'/'+i);
    valid.push(issues.length===before);
  });
  return {schema,issues,valid};
}
if (typeof module !== 'undefined') module.exports = {parseBatch,infer,audit};
