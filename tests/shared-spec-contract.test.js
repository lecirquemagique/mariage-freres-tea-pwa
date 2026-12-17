'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const api=require('../scripts/shared-spec-contract.cjs'),root=path.join(__dirname,'..');
const specDir=process.env.MF_SHARED_SPEC_DIR||path.join(root,'docs/shared-spec');
const load=()=>({baseline:JSON.parse(fs.readFileSync(path.join(specDir,'production-baseline.json'))),headers:JSON.parse(fs.readFileSync(path.join(specDir,'master-headers.json')))});
const clone=value=>JSON.parse(JSON.stringify(value));
function fixture(){
 const bundle=load();bundle.baseline.artifact_status.approval='approved';bundle.baseline.artifact_status.publication='published';
 const v=api.validateBundle(bundle),sha='a'.repeat(40),url='https://github.com/lecirquemagique/mariage-freres-tea-pwa/blob/'+sha+'/docs/shared-spec/';
 const registry={registry_schema_version:'1',spec_version:v.spec_version,runtime_commit:bundle.baseline.runtime.github_commit,gas_version:String(bundle.baseline.runtime.gas_version),spec_commit:sha,spec_url:url+'README.md',bundle_url:url+'production-baseline.json',spec_digest:v.spec_digest,updated_at_utc:'2026-11-29T04:00:00Z',effective_at_utc:'2026-11-29T04:00:00Z',last_verified_at_utc:'2026-11-29T04:05:00Z',approval_status:'approved',approved_by:'fixture-only-human',approved_at_utc:'2026-11-29T03:00:00Z',deployment_status:'verified',sheet_registry_status:'verified',consumer_major:'1',master_header_digest:v.master_header_digest,images_policy:'pwa_explicit_only',legacy_policy:'preserve_unlisted',sales_policy:'independent',write_policy:'human_approval_required'};
 const observed={consumer_major:1,registry_read:true,bundle_read:true,spec_commit:sha,runtime_commit:bundle.baseline.runtime.github_commit,gas_version:bundle.baseline.runtime.gas_version,fetched_at:'2026-11-29T04:06:00Z',now:'2026-11-29T04:07:05Z'};
 return {bundle,registry,observed};
}
function evaluate(x){return api.evaluate(x.bundle,x.registry,x.observed);}
function held(result){assert.equal(result.specUsableForReview,false);assert.equal(result.masterWriteAllowed,false);assert.equal(result.newsContinue,true);assert.equal(result.newProductReportingContinue,true);assert.equal(result.imageIntentCreationAllowed,false);assert(result.reasons.length);}

test('published baseline is approved, while a local draft cannot pass the operational gate',()=>{
 const bundle=load(),v=api.validateBundle(bundle);assert.equal(v.valid,true);assert.match(v.spec_digest,/^[a-f0-9]{64}$/);
 assert.equal(bundle.baseline.artifact_status.approval,'approved');assert.equal(bundle.baseline.artifact_status.publication,'published');
 bundle.baseline.artifact_status.approval='pending';bundle.baseline.artifact_status.publication='local_only';
 const x=fixture();x.bundle=bundle;x.registry.spec_digest=api.digest(bundle);held(evaluate(x));
});
test('Sheets template has exact 23-row design, current digest and deliberately pending rollout',()=>{
 const t=JSON.parse(fs.readFileSync(path.join(specDir,'sheets-registry.template.json'))),r=api.parseRows(t.rows),b=load(),v=api.validateBundle(b);
 assert.equal(t.design_only,true);assert.equal(t.target_tab,'連携仕様');assert.equal(t.target_range,'A1:C23');assert.equal(t.rows.length,23);
 assert.equal(r.spec_digest,v.spec_digest);assert.equal(r.master_header_digest,v.master_header_digest);assert.equal(r.spec_version,v.spec_version);
 assert.equal(r.approval_status,'pending');assert.equal(r.deployment_status,'draft');assert.equal(r.spec_commit,'');assert.equal(r.spec_url,'');assert.equal(r.approved_by,'');
 const x=fixture();held(api.evaluate(b,t.rows,x.observed));
});
test('canonical digest ignores object key order and whitespace but includes every bundle field',()=>{
 const x=load(),reordered=Object.fromEntries(Object.entries(x).reverse());assert.equal(api.digest(x),api.digest(reordered));assert.equal(api.digest(x),api.digest(JSON.parse(JSON.stringify(x,null,4))));
 const changed=clone(x);changed.baseline.runtime.gas_version++;assert.notEqual(api.digest(x),api.digest(changed));
});
test('verified fixture permits use for reviews but grants no Master or image writes',()=>{
 const result=evaluate(fixture());assert.equal(result.specUsableForReview,true);assert.equal(result.masterWriteAllowed,false);assert.equal(result.imageIntentCreationAllowed,false);
});
for(const [name,mutate]of [
 ['Sheets fetch failure',x=>x.observed.registry_read=false],['GitHub fetch failure',x=>x.observed.bundle_read=false],
 ['unapproved registry',x=>x.registry.approval_status='pending'],['no approver',x=>x.registry.approved_by=''],
 ['unpublished registry',x=>x.registry.deployment_status='draft'],['unverified tab',x=>x.registry.sheet_registry_status='pending'],
 ['spec version mismatch',x=>x.registry.spec_version='mf-prod-other'],['digest mismatch',x=>x.registry.spec_digest='0'.repeat(64)],
 ['header digest mismatch',x=>x.registry.master_header_digest='0'.repeat(64)],['runtime commit mismatch',x=>x.observed.runtime_commit='b'.repeat(40)],
 ['GAS version mismatch',x=>x.observed.gas_version=97],['spec commit mismatch',x=>x.observed.spec_commit='b'.repeat(40)],
 ['moving main URL',x=>x.registry.spec_url=x.registry.spec_url.replace(x.registry.spec_commit,'main')],
 ['stale fetched copy',x=>x.observed.fetched_at='2026-11-27T04:00:00Z'],['future effective date',x=>x.registry.effective_at_utc='2026-11-30T00:00:00Z'],
 ['invalid timestamp',x=>x.registry.updated_at_utc='2026-02-30T00:00:00Z'],['unsupported consumer',x=>x.observed.consumer_major=2],
 ['unsafe mirror summary',x=>x.registry.images_policy='all_master'],['local draft',x=>x.bundle.baseline.artifact_status.publication='local_only']
])test(name+' holds updates and continues news/candidate reporting',()=>{const x=fixture();mutate(x);held(evaluate(x));});

test('registry parser accepts text cells, rejects duplicate/unknown/missing keys',()=>{
 const x=fixture(),rows=[['key','value','description'],...api.KEYS.map(k=>[k,x.registry[k],'fixture'])];
 assert.deepEqual(api.parseRows(rows),x.registry);assert.equal(api.evaluate(x.bundle,rows,x.observed).specUsableForReview,true);
 for(const invalid of [[...rows,rows[1]],[...rows,['unknown','x','']],rows.slice(0,-1),[['wrong','value','description'],...rows.slice(1)]])assert.throws(()=>api.parseRows(invalid));
});
test('listing, legacy, tea, identity, queue and approval boundaries cannot silently change',()=>{
 for(const mutate of [b=>b.baseline.listing.automatic_legacy_conversion=true,b=>b.baseline.listing.sales_independent=false,b=>b.baseline.listing.states.push('未掲載'),b=>b.baseline.tea_types.vocabulary.push('熟成茶'),b=>b.baseline.tea_types.middle_dot_is_separator=true,b=>b.baseline.identity.numeric_parent_inference=true,b=>b.baseline.research.intake_writes_master=true,b=>b.baseline.responsibility.task_must_not_forge_image_intents=false,b=>b.headers.headers[90]='販売根拠',b=>b.headers.queue.headers[12]='guessed_key']){const b=load();mutate(b);assert.throws(()=>api.validateBundle(b));}
});
test('documented enums and queue agree with pinned public runtime source, not dirty working files',()=>{
 const b=load(),sha=b.baseline.runtime.github_commit,c={Date,JSON,Set};vm.createContext(c);
 const read=p=>cp.execFileSync('git',['show',sha+':'+p],{cwd:root,encoding:'utf8',maxBuffer:2*1024*1024});
 vm.runInContext(read('backend/mf-image-collector.gs'),c);vm.runInContext(read('backend/official-listing.gs'),c);
 assert.deepEqual(Array.from(c.mfImageCollectorTeaTypeVocabulary()),b.baseline.tea_types.vocabulary);
 assert.deepEqual(Array.from(c.MF_OFFICIAL_LISTING_STATES),b.baseline.listing.states);
 assert.deepEqual(Array.from(c.MF_IMAGE_COLLECTOR_TARGET_QUEUE_HEADERS).concat(Array.from(c.MF_RESEARCH_QUEUE_EXTRA_HEADERS)),b.headers.queue.headers);
 assert.deepEqual(Array.from(c.MF_IMAGE_COLLECTOR_HYBRID_REFERENCE_PREFIXES),b.baseline.identity.hybrid_prefixes);
 assert.equal(c.mfImageCollectorParseTeaTypes_('黒茶・ルイボス').unknown.length,1);
});
