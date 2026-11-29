
CONTEXT (added by the chain initiator on 2026-11-28; keep it when you regenerate next-relay-prompt.txt):

- YOUR STAGE NUMBER: read docs\relay.json FIRST. Your stage number = current_stage. The sentence
  "You are relay stage 1" in the prompt is a template default; ignore it. Take your stage title from
  the STAGE PLAN list by your stage number. The ledger, not the prompt text, is the state machine truth.
- LEDGER HISTORY: the previous chain (batch 73) ended blocked with explicit user approval and was
  archived byte-identically at docs\relay\archive\relay-2026-11-27-batch73-blocked.json
  (sha256 E78B45E66932B0597D67B0267BA25F36AEEEEEF94F3E0FEB53E80EEABFBFE1C4, 12716 bytes).
  The live docs\relay.json is a NEW chain bootstrapped for batches 84-92 (max_stages=9).
  Record this archive fact in the ledger notes through the gate (notes_append) so later links see it.
- THE WORK: batches 84-92 are the upstream sigma-file-manager porting plan in
  docs\plan-2026-11-28-batch83-upstream-inventory.md (section 8 = batch table; read the whole plan,
  plus AGENTS.md house rules, before touching code). Judge ported work ONLY with
  node scripts\audit-upstream-port.mjs (>=90% landed / 60-90% manual review / <60% behind, code-only
  as the second metric). Do not use git cherry and do not use GitHub compare file counts.
- BUILD AND ACCEPTANCE: real-machine acceptance must use a packaged exe (npm run tauri:build);
  tauri dev UI conclusions are void. Pin the Rust toolchain to 1.90.0-x86_64-pc-windows-msvc (cargo
  is not on PATH; .superpowers\sdd\b63-build.cmd has the vcvars64 + rustup injection recipe). Put
  build logs and evidence under .superpowers\sdd\<batchN>\; keep chat to pointers and conclusions.
  Destructive acceptance targets must be self-made fixtures (never %TEMP%, which the ignore rules
  prune); a judgment criterion needs discriminating power: run it once on a good sample and once on
  a bad sample, and 0 hits is never proof that it works.
- SPAWN RECIPE FOR THE NEXT LINK (MCode runtime): use the built-in session_create tool, NOT
  sessions_spawn. Pass only agent_name ("me"), title ("relay-<NN>of09-<short stage title>"),
  workspace_dir ("F:\soft\00selfmade\filemanager\sigma-file-manager", backslashes), model
  (RELAY-ADAPTATION.md section 5 preferred model), content (the full text of
  docs\relay\next-relay-prompt.txt). Never pass effort / defer_first_turn / parent_session_id. Then
  run docs\relay\relay-lock.ps1 -Action adopt -SessionId <new session id>.
- HUMAN CHECKPOINTS (stop the chain with status=blocked through the gate and do not continue):
  git commit / push / tag / stash / checkout, releasing or distributing artifacts, deleting or
  overwriting user data, changing user-level hooks or provider config, paid / quota / account
  decisions, ambiguous or contradictory acceptance criteria, write-set conflicts.
  The working tree already carries 43 uncommitted files from batches 74-82: do not commit them.
