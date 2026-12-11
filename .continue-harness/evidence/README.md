# Historical evidence storage

These directories retain historical Pilot commands, reports, and the Harness source used at the time. They are evidence of those runs, not verification of the current source. The latest recorded real-project Pilot results remain the failed runs on 2026-10-09; archiving does not change their outcome.

On 2026-10-26, the two largest `workbench-admin/commands.ndjson` copies in `pilot-rerun-2026-10-09-final/` and `pilot-rerun-2026-10-09-source-current/` were replaced with lossless `commands.ndjson.gz` archives. All original bytes are retained. Historical run manifests, report hashes, and source copies are unchanged.

`archives.json` records each original path, original byte count and SHA-256, plus its archive path, compressed byte count and SHA-256. Run `pnpm check:evidence` to verify both the compressed archive and the restored original bytes. CI runs the same check. The public Site summary remains a summary; these local archives are not copied into the Site.

Inspect an archived log with `gzip -dc <archive-path>`. To restore a file for a local tool, write that output to a temporary path and compare it with the original fingerprint in `archives.json`. Do not edit archived bytes or rewrite historical results to match current behavior.

This reduces the current file contents; it does not rewrite Git history or remove prior blobs from existing clones. Build caches are disposable and are excluded separately. Further evidence retention or removal requires an explicit decision about which run must remain reproducible.
