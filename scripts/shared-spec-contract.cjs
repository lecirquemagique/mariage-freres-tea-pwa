'use strict';
// Local validation only. No Google/GitHub clients, network calls, or write adapters.
const crypto=require('node:crypto');
const STATES=['未確認','掲載中','公式掲載なし','公式掲載終了'];
const TEA=['黒茶','青茶','緑茶','白茶','黄茶','後発酵茶','プーアル茶','抹茶','ルイボス','ティザン','マテ','インフュージョン'];
const SHA=/^[a-f0-9]{40}$/;
const KEYS=['registry_schema_version','spec_version','runtime_commit','gas_version','spec_commit','spec_url','bundle_url','spec_digest','updated_at_utc','effective_at_utc','last_verified_at_utc','approval_status','approved_by','approved_at_utc','deployment_status','sheet_registry_status','consumer_major','master_header_digest','images_policy','legacy_policy','sales_policy','write_policy'];
function check(ok,message){if(!ok)throw Error(message);}
function canonical(value){
 if(value===null||typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
 if(typeof value==='number'){check(Number.isFinite(value),'nonfinite number');return JSON.stringify(value);}
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 check(value&&Object.getPrototypeOf(value)===Object.prototype,'plain JSON object required');
 return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
}
const digest=value=>crypto.createHash('sha256').update(canonical(value),'utf8').digest('hex');
function column(n){let s='';for(;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;}
function iso(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)&&!isNaN(Date.parse(value))&&new Date(value).toISOString()===value.replace(/Z$/,value.includes('.')?'Z':'.000Z');}
function validateBundle(bundle){
 const s=bundle?.baseline,h=bundle?.headers;
 check(s?.contract_schema_version===1,'unsupported contract major');
 check(typeof s.spec_version==='string'&&/^mf-prod-[a-z0-9.-]+$/.test(s.spec_version),'invalid spec version');
 check(iso(s.recorded_at),'invalid recorded timestamp');
 check(SHA.test(s.runtime?.github_commit)&&Number.isInteger(s.runtime.gas_version)&&s.runtime.gas_version>0&&s.runtime.state==='verified','invalid runtime baseline');
 check(s.runtime.github_repository==='lecirquemagique/mariage-freres-tea-pwa','unexpected repository');
 check(h?.spreadsheet_id===s.master.spreadsheet_id&&h.sheet_id===s.master.sheet_id&&h.sheet_name===s.master.sheet_name,'Master identity mismatch');
 check(h.range===s.master.header_range&&s.master.header_definition_file==='master-headers.json','header source mismatch');
 check(Array.isArray(h.headers)&&h.headers.length===s.master.column_count&&h.headers.length===91&&h.headers.every(x=>typeof x==='string'&&x.trim())&&new Set(h.headers).size===91,'Master header shape');
 for(const [a1,name]of Object.entries(s.master.key_columns))check(h.headers.find((_,i)=>column(i+1)===a1)===name,'Master key column mismatch: '+a1);
 check(canonical(s.listing.states)===canonical(STATES),'listing enum mismatch');
 check(canonical(s.listing.legacy_read_values)===canonical(['未掲載'])&&s.listing.legacy_display_unchanged===true&&s.listing.automatic_legacy_conversion===false,'legacy conversion forbidden');
 check(s.listing.sales_independent===true&&s.listing.evidence_column==='公式掲載根拠／出典'&&s.listing.negative_decision_requires_complete_market_evidence_and_human_approval===true&&s.listing.blocked_fetch_is_unknown===true,'listing safety mismatch');
 check(canonical(s.listing.protected_unknown_versions)===canonical(['T2215-B01','T935-B01']),'protected unknown versions mismatch');
 check(canonical(s.tea_types.vocabulary)===canonical(TEA)&&s.tea_types.canonical_separator==='、'&&s.tea_types.middle_dot_is_separator===false&&s.tea_types.unknown_terms_not_silently_added===true,'tea taxonomy mismatch');
 check(s.identity.exact_version_required===true&&s.identity.exact_primary_wins===true&&s.identity.numeric_parent_inference===false&&s.identity.tfbf_separate===true&&s.identity.preserve_letter_suffixes===true,'identity safety mismatch');
 check(canonical(s.identity.hybrid_prefixes)===canonical(['TFG','TJC','TA','TB','TC','TE','TF','TP','TJ']),'hybrid prefix mismatch');
 check(h.queue?.headers?.length===19&&new Set(h.queue.headers).size===19&&h.queue.headers[12]==='version_key'&&h.queue.headers[15]==='request_type'&&h.queue.headers[18]==='missing_fields','queue header mismatch');
 check(s.research.pwa_request_type==='complete_card'&&s.research.source==='PWA'&&s.research.exact_existing_version_required===true&&s.research.intake_writes_master===false&&s.research.unknown_ref_must_not_fake_version===true,'research intake mismatch');
 check(s.responsibility.task_must_not_forge_image_intents===true&&s.responsibility.automatic_prompt_updates===false&&s.responsibility.shared_spec_grants_master_write===false,'responsibility mismatch');
 check(['pending','approved'].includes(s.artifact_status.approval)&&['local_only','published'].includes(s.artifact_status.publication),'artifact state mismatch');
 check(s.sources.length>0&&s.sources.every(x=>!x.ref||x.ref===s.runtime.github_commit),'source commit mismatch');
 return {valid:true,spec_version:s.spec_version,spec_digest:digest(bundle),master_header_digest:digest(h)};
}
function parseRows(rows){
 check(Array.isArray(rows)&&canonical(rows[0])===canonical(['key','value','description']),'registry header mismatch');
 const result={};
 for(const row of rows.slice(1)){
  if(row.every(x=>x===''||x===null))continue;
  check(row.length<=3&&KEYS.includes(row[0])&&!Object.hasOwn(result,row[0]),'unknown or duplicate registry key');
  check(typeof row[1]==='string','registry values must be text');result[row[0]]=row[1];
 }
 check(KEYS.every(k=>Object.hasOwn(result,k)),'missing registry key');return result;
}
function evaluate(bundle,registry,observed){
 const result={specUsableForReview:false,masterWriteAllowed:false,newsContinue:true,newProductReportingContinue:true,imageIntentCreationAllowed:false,reasons:[]};
 try{
  const v=validateBundle(bundle),s=bundle.baseline,r=Array.isArray(registry)?parseRows(registry):registry;
  check(r&&KEYS.length===Object.keys(r).length&&KEYS.every(k=>typeof r[k]==='string'),'invalid registry fields');
  check(r.registry_schema_version==='1'&&r.consumer_major==='1'&&observed.consumer_major===1,'unsupported consumer version');
  check(observed.registry_read===true&&observed.bundle_read===true,'fetch failed');
  check(iso(observed.fetched_at)&&iso(observed.now)&&Date.parse(observed.now)-Date.parse(observed.fetched_at)>=-300000&&Date.parse(observed.now)-Date.parse(observed.fetched_at)<=86400000,'stale or future fetch');
  check(r.spec_version===v.spec_version&&r.spec_digest===v.spec_digest&&r.master_header_digest===v.master_header_digest,'version or digest mismatch');
  check(r.runtime_commit===s.runtime.github_commit&&r.runtime_commit===observed.runtime_commit&&r.gas_version===String(s.runtime.gas_version)&&r.gas_version===String(observed.gas_version),'runtime mismatch');
  check(SHA.test(r.spec_commit)&&r.spec_commit===observed.spec_commit,'spec commit mismatch');
  const base='https://github.com/'+s.runtime.github_repository+'/blob/'+r.spec_commit+'/docs/shared-spec/';
  check(r.spec_url===base+'README.md'&&r.bundle_url===base+'production-baseline.json','immutable spec URL mismatch');
  check(r.approval_status==='approved'&&r.approved_by.trim()&&iso(r.approved_at_utc),'approval missing');
  check(r.deployment_status==='verified'&&r.sheet_registry_status==='verified','registry deployment not verified');
  check(s.artifact_status.approval==='approved'&&s.artifact_status.publication==='published','bundle is still a local draft');
  for(const k of ['updated_at_utc','effective_at_utc','last_verified_at_utc','approved_at_utc'])check(iso(r[k])&&Date.parse(r[k])<=Date.parse(observed.now),'invalid or future '+k);
  check(Date.parse(r.effective_at_utc)>=Date.parse(r.approved_at_utc)&&Date.parse(r.last_verified_at_utc)>=Date.parse(r.effective_at_utc),'release timestamp order');
  check(r.images_policy==='pwa_explicit_only'&&r.legacy_policy==='preserve_unlisted'&&r.sales_policy==='independent'&&r.write_policy==='human_approval_required','safety summary mismatch');
  result.specUsableForReview=true;result.spec_version=v.spec_version;result.spec_digest=v.spec_digest;
 }catch(e){result.reasons.push(e.message);}
 return result;
}
module.exports={canonical,digest,column,iso,validateBundle,parseRows,evaluate,KEYS};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),dir=process.argv[2]||path.join(__dirname,'../docs/shared-spec');
 try{const bundle={baseline:JSON.parse(fs.readFileSync(path.join(dir,'production-baseline.json'))),headers:JSON.parse(fs.readFileSync(path.join(dir,'master-headers.json')))};console.log(JSON.stringify({...validateBundle(bundle),artifact_status:bundle.baseline.artifact_status,actual_writes:0,network_requests:0},null,2));}catch(e){console.error(e.message);process.exitCode=1;}
}
