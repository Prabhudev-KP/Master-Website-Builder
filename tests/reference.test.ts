import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyzeReference,referenceLimit} from '../packages/reference/index.ts';
test('reference source provenance and semantic detection preserve real line positions',()=>{
 const source='<header>\n<nav>Menu</nav>\n</header>\n<main class="hero">\n<h1>Hello <em>world</em></h1>\n<article>First</article><article>Second</article>\n</main>\n<footer>End</footer>';
 const r=analyzeReference('html',source,'sample.html','file');
 assert.deepEqual(r.source,{kind:'html',name:'sample.html',bytes:Buffer.byteLength(source),lines:8,intake:'file'});
 assert.ok(r.observations.some(o=>o.pattern==='Heading'&&o.line===5&&o.evidence==='<h1> Hello world'));
 assert.ok(r.observations.some(o=>o.pattern==='Hero'&&o.confidence==='inferred'&&o.line===4));
 assert.ok(r.observations.some(o=>o.pattern==='Repeated Articles'&&o.line===6));
 assert.ok(r.observations.some(o=>o.pattern==='Footer'&&o.line===8));
});
test('inert lexical inspection skips scripts, styles, comments, iframe and template bodies, ignores attributes',()=>{
 const source='<script>fetch("https://evil.test"); "<header>secret</header>"</script>\n<style>/* <footer> */</style>\n<!-- <nav>not real</nav> -->\n<iframe src="https://evil.test"><h1>hidden</h1></iframe><template><nav>example</nav></template>\n<img src="https://evil.test/x" onerror="alert(1)" />\n<form action="https://evil.test" onsubmit="alert(2)"><input /></form>\n<h2 title="a > b">Real heading</h2>';
 const r=analyzeReference('html',source);
 assert.equal(r.ignored.activeContainers,4);assert.equal(r.ignored.eventAttributes,2);assert.equal(r.ignored.resourceAttributes,3);
 assert.ok(r.observations.some(o=>o.line===7&&o.evidence.includes('Real heading')));
 assert.ok(r.observations.every(o=>!/(secret|hidden|not real|evil\.test|alert)/.test(o.evidence)));
 assert.ok(!JSON.stringify(r).includes('https://evil.test'));
});
test('prose is inferred only and supports briefs with source line provenance',()=>{
 const r=analyzeReference('prose','# Hero\n- pricing plans\n- contact form\nFooter:');
 assert.equal(r.observations.length,4);assert.ok(r.observations.every(o=>o.confidence==='inferred'));
 assert.deepEqual(r.observations.map(o=>o.line),[1,2,3,4]);assert.match(r.limitations[0]!,/unverified/);
});
test('reference report is bounded and malformed or unsupported input is handled',()=>{
 assert.throws(()=>analyzeReference('html',' '),/Add an HTML/);
 assert.throws(()=>analyzeReference('html','x'.repeat(referenceLimit+1)),/2.5 MB/);
 assert.throws(()=>analyzeReference('html','abc\0'),/binary/);
 const r=analyzeReference('html','<section></section>'.repeat(150));
 assert.equal(r.observations.length,100);assert.ok(r.limitations.some(x=>x.includes('Observation limit')));
 const partial=analyzeReference('html','<header></header><script>unfinished <footer>');
 assert.equal(partial.observations.length,1);assert.ok(partial.limitations.some(x=>x.includes('Unclosed')));
 const unicode=analyzeReference('html','<script>İ</script>\n<footer>End</footer>');
 assert.ok(unicode.observations.some(o=>o.line===2&&o.pattern==='Footer'));
});
