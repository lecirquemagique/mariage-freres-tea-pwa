# PWA UI release plan — 2026-11-29

Preparation only. No push, Pages switch, GAS deployment or Sheets write is authorized by this record.

## Prepared commits and scope

Current public main: 639d9bb3019dedfcb4c0d477658ea068c6daecaf.
Old active PWA runtime: 8ffaf68069840c176d40b423277a86ff9250e062; GAS98.
New runtime R: a0f61d47bda7775a733633c18f63551c64e8e281, directly on public main.
R contains 22 selected UI implementation/test/document files from helper commits72d0f113,
14a49b5a and UI commits112752286c1c, db30295cc7e5, 780e078a6c67.
Prepared metadata commit P follows R; P is not a production-spec activation commit.

Runtime changes only: index.html, tea-search.js, aroma-filter.js, tea-card.js,
research-request.js, service-worker.js. Cache: mf-tea-pwa-v1-7-ui-cleanup.
app-config.js, sales-state.js, GAS sources, Master, queues, Collector and image workers unchanged.
No whole-branch merge. No Collector/audit/unorganized/log files are included.

complete-card browser's default research-only fixture uses the old repository GAS contract.
It excludes only transport operationId from that fixture invocation; browser payload remains intact.
The optional MF_RESEARCH_BROWSER_HARNESS selects the exact archived GAS98 source and receives
unchanged payload including operationId. Both browser paths must pass. Published source hashes
are checked against the archived deployment manifest. This does not deploy that source.

## Shared-spec proposal and why it stays a draft

Business rules (listing4 + legacy unlisted, independent sales, tea12, identity, intake and explicit
images) and Master/header digest are unchanged. Runtime pointer changes require a new bundle/version.
Proposed version: mf-prod-v98-20261129.2. Headers remain
3b3da117f1ff68d07a9674822207cda2b415943ddd7fcb98a2985a12336d274c.
Candidate: docs/shared-spec/proposals/pwa-ui-20261129/candidate.json.
Candidate digest: 31597de77ab4c2bce93335bdfa03a262d5036ca6bf06036230c373fdd2e37505.

This digest includes planned runtime / pending approval / local-only publication. It is not the
final published digest and must never be placed in a verified registry. Canonical production docs
remain the currently published v1/8ff baseline while production is unchanged.

After explicit publication approval and actual runtime read-back, create final spec commit S from P:
- promote the candidate baseline into docs/shared-spec/production-baseline.json;
- runtime remains R; only now record verified and actual release evidence;
- record actual approval/verification times, approved_by and approved/published artifact status;
- update shared README version/runtime/date/status, CHANGELOG and reusable Sheets template;
- preserve every business-rule block and master-headers.json;
- recompute SHA256(canonical({baseline,headers})); self spec SHA is registry-side only;
- validate with scripts/shared-spec-contract.cjs and tests, then commit S.
S cannot be assigned a truthful final SHA/digest before that future approval/read-back step.
PWA runtime R and specification S are intentionally different fixed commits.

## Exact future publication order (requires separate approval)

0. Read remote main and Pages source; it must still be639d9bb before starting. Recheck GAS98 and
   current registry/header sentinel. Save raw A1:C23 and PWA asset hashes. Abort unexpected drift.
1. In the existing 連携仕様 tab (sheetId2040441470), hold the registry BEFORE changing runtime:
   B13=pending, B16=draft, B17=pending, B10=actual UTC update time. Read-back must confirm the hold.
   No Master/queue/history cell changes. The existing registry evaluator blocks review trust;
   news and new-product reporting continue. Do not alter the ChatGPT scheduled task.
2. Push ONLY R to main with a normal fast-forward push from this isolated release checkout:
   git push origin a0f61d47bda7775a733633c18f63551c64e8e281:refs/heads/main
   Check remote again immediately before push; never force. Do not push the working branch.
3. Wait for GitHub Pages build. GET all six runtime files and unchanged app-config/sales-state,
   normalize CRLF to LF, compare SHA256 to candidate manifest/Git R. Read teaData GET only.
   Verify actual mobile/desktop display and service-worker v1-7. Do not submit a real request/job.
4. Immediately mark registry runtime_commit=R (B4), spec_version=v2 (B3), while still held.
   Clear old spec SHA/URLs/digest and old approval identity/time (B6:B9,B14:B15); set actual B10.
   Use transition_after_runtime_readback in registry-plan.json. This is an explicit migration
   state, not a verified old runtime left behind. No later stage proceeds on unknown state.
5. Produce and test S as above after approved runtime read-back. Recheck remote main must be R.
   Normal FF push S; P is its ancestor and includes only release/spec metadata and validation.
   R->S changes no PWA runtime assets. Verify fixed GitHub blob/raw URLs for README,
   production-baseline.json and master-headers.json; recalculate the bundle digest from downloads.
6. Update only existing 連携仕様 A1:C23 text values, in one batch, with final v2/runtime R/GAS98,
   spec_commit S, SHA-fixed URLs, actual final digest/header digest, approval/effective/readback UTC,
   and verified deployment/registry. Preserve safety-summary keys. Read back and evaluate with
   observed runtime manifest R, GAS98 and fixed spec S. Require pass before calling release complete.
7. Confirm remote main=S; public PWA hashes=R; new cache; GAS/API healthy. Review fixtures cover
   queued/already/deferred/not-needed/failure without actual queue writes. Record all read-backs.

Full previous text values and staged transition maps are in registry-plan.json. Rows are exactly
A1:C23,22keys. During any mismatch the consumer must not trust spec for updates, while news continues.
Never leave transition state unattended: if any stage fails, stop and restore via rollback below.
This preparation performs none of these external mutations.

## Rollback (normal forward commits, no force/reset)

Hold registry first (pending/draft/pending); do not certify old metadata against new runtime.
From current remote main in an isolated checkout, prepare a scoped forward rollback commit:
restore active index.html, research-request.js and service-worker.js to old public main639d9bb;
app-config/sales-state already unchanged. New helper files can remain inert because old index/SW
no longer load them. Restore current canonical shared docs to the old published bundle, with a
release note recording withdrawal. Preserve unrelated later changes; stop on unexplained drift.
Run old baseline browser/cache/intake fixtures and compare old active-asset hashes to8ff/639.
Push normally only after authorized rollback validation; wait for Pages read-back.
Then restore previous registry v1/runtime8ff/spec639/digest324448cc... (exact previous_registry),
using immutable old spec URLs. Refresh registry update/effective/last_verified times only from
actual rollback verification. Evaluate/read back before returning verified. GAS98 is unchanged.
No Master rows or queues are rolled back. Never revert just Sheets to old verified pointers while
new PWA assets are still active. No deploy is needed; no force push, clean or reset is used.

## Checks required before readiness

All release Node tests,9 browser suites, GAS98 pinned-source compatibility, manifest/core cache
upgrade, immutable old production contract validation, planned-contract rejection and finalized
fixture acceptance. Tests must not issue production POSTs. Preserve original branch HEAD and all
14 unorganized file SHA values. Verify release diff path allowlist and remote main again.
