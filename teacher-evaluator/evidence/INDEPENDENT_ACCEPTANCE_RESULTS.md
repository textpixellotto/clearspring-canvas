# Independent acceptance results — Clear Spring bead sorting (15340)
Private evaluator evidence. Actual local tests, NOT official/customer acceptance.

## Executable acceptance
Node 24.24.0, real final reference/core.js SHA D8AC31439488F3F77F81533D2705C2F3EDD7F9FED4500B3E75B92AA5489E14FE. Independent test source uses the separately frozen contract/oracle and exact 22-event fixture, not the candidate implementation as expected output. Reference 43/43, exit 0. Unimplemented starter SHA 8BCE4351ECA0BAE1CB2C9DFA1B8CA4E46A545A2A440CFA734136988121BF277C gave 2/43, exit 1. No reference/answer/test fixture in the solver-only starter. Alternate intentionally different implementation without imports of reference/oracle/fixture/grader: 43/43 exit 0. Alternate source is private evaluator scratch, not solver input. Nine deliberate corrupted variants each exited 1 (runner 9/9, exit 0), six retaining counts but corrupting actual position, FIFO, station, cooldown, ID or color. File unchanged.

## Per-requirement assessment (each binary; every item observed)
- P01 6/6: only x1–3 integer coverage; real newborn x0 not sorted, later x1, x2 and x3 proofs; x4 exits before potential sort.
- P02 5/5: color exclusion, P1 precedes P3 without duplication, actual FIFO under simultaneous B, isolated tie spawnTick/ID with pure selector immutability.
- P03 4/4: level1 t1→ready3, upgrade cost3/cd1 retains old ready, three consecutive B level2, absolute readiness carries across waves.
- P04 6/6: invalid slot/color/unknown action, occupied, insufficient funds, empty/max upgrade, phase errors, invalid state. Rejected action returns identical state reference; legal input is unmodified and new state is returned.
- W01 4/4: pending spawn prohibits premature wave end, first end global10/4 sorted, second local resets at same global then ends global22/10 sorted, counters/points exact.
- W02 3/3: empty-board natural loss global9 with leaks #1/#2/#3 at g4/g8/g9; third leak prevents same-tick new #4 arrival and locks terminal. Isolated delayed-ready fixture explicitly tests third-leak loss before an otherwise eligible same-color sort; reset restores.
- W03 4/4: two different valid non-perfect winning strategies, terminal guard, slot allocation alternative. Both resolve all22 at positive clarity.
- E01 4/4: hand-frozen complete 22 processing events (wave/local/global/id/color/slot, including same-tick P1-before-P2), all 22 actual arrivals and official 4/6/12 array, conservation rejects corrupt points. Perfect path: initial both built cost8; W1 points4→upgrade B leaves1; W2 points7→upgrade A leaves4; W3 all12 processed gives16. Final global34, 22 sorted, 0 leaked, clarity3, full resolved and won.
- T01 7/7: pause stops timer/ticks, STEP exactly one and stays paused, guards, paused boundary returns plan, detached snapshot, real deterministic replay, reset, 350 mixed actions use independent expectations and verify conservation.
- UI01 actual Chrome 7/7: reference native file:// Canvas, true physical CDP mouse/keyboard clicks, accessible A round and B diamond text, timer actual tick and paused freeze, hand-frozen full route actual user controls (22 events, win16), replay/reset, real no-build loss g9 terminal-disabled UI, narrow 390×844 touch emulation with offline actual Page.reload, zero page JS exceptions/console errors/HTTP requests. Seven actual screenshots. Touch emulation not a physical phone.

## Two different 2-leak routes, do not mix
1. Start with A only (4 cost). W1 two B leaked, two A processed, points6. Build B in plan (4), points2. W2 six processed without upgrade, points8. Upgrade both (6), points2; W3 twelve processed, won with points14, clarity1, total 20 processed/2 leaked. Total spend14.
2. Initial A+B built (8), perfect W1 then only B upgraded (3), never upgrade A. In W3 A id14 leaks local10/global32 and A id18 leaks local12/global34; all22 resolved, 20 processed/2 leaked, clarity1, points17. Total spend11. Both natural routes actually passed the grader.

## Files/commands
On evaluator extraction: put verify.cjs, oracle.cjs, fixture.cjs together in grader/; optional run_negative.cjs, verify_browser.cjs, chrome_cdp.cjs alongside. Node commands, run in writable copy rather than sealed original if output JSON is generated:
```text
node grader/verify.cjs reference/core.js --json reference-results.json
node grader/verify.cjs starter/core.js --json starter-results.json
node grader/run_negative.cjs reference/core.js NEW_PRIVATE_NEGATIVE_DIR
node grader/verify_browser.cjs reference/index.html NEW_PRIVATE_UI_DIR [optional-chrome.exe]
```
Chrome test uses private scratch browser profile, no user account or network; never package profile-private or scratch fault-code files. Actual logs and screenshots alone may be included.

## Evidence digests
verify.cjs FA919C798B4310E5D6BF97AFCC3368488E2F9C054BC0547B7F530F59FB2CD8C0
oracle.cjs E1835310630B4626A7C963DFB9B20D4920DCD896606148D2DB77F7E4309F73B0
fixture.cjs 97DF2FF383B884BA1D11B79D93237E336375DF669E74FC37A6B054850019EED3
run_negative.cjs 8285EE8720803D90202C2145410A7D57A8CF6C85DA8D7FF7212FFEFAA742F4FC
reference-results.json 477476FEAD296293BDE0F28805BFA59C739E40C9A9E58649569D27E45ED51141
reference-replay.log 9C342E3CD4054E96DAB4BD244C5D9F9753DD1FF00AF5D3983FAF4DEC912418B2
starter-results.json E130C8B36058861EEB161C9835F0B16EED18FCE6D3C208AE50DEC6FE12A221DB
starter-replay.log CE2207580DE8F1455D0DC93577B28088C4FFD53037D7693EB89C0C32DE7DF955
NEGATIVE_SUMMARY.json 07B5AF7CE9DCE0C141680C5DEB0DDF52F11F8275FF20AE4F09B32267011FDCB5
alternate-results.json 3928668E79CA8FBA91DE307ACB3BDDD6367FC146E2E3D873B80B562F4C1A1484
alternate-replay.log 73634398C93058AB97DE99BCF2A0DE8363906B4A41E0C6F626D0B136D3944CC2
verify_browser.cjs 8FCF87B3B591240908F50416F6FC115DB8C807FD3807E12988275941BCF81E7B
chrome_cdp.cjs 36BE65D73396AFA5EE20B029266CB2FE5D95D7B8F25B50EDDBBC0D7B0C8C4090
UI_INDEPENDENT_RESULTS.json 2490CB874DC4E1FA2E726CC7F5E52440F28ABF34DB5B36F99063B369274F2BA6
