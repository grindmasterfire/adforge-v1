<!--
  functions/src/INFRA_NOTES.md
  Operator checklist — manual GCP console steps. Not executed by code or CI.
  Package 1 of 4: Infrastructure Foundations.
-->

# Gembot forensic infrastructure — operator checklist

## 1. BigQuery log sink (Task 5)

Steps to run manually in the GCP console after this deploy:

1. In Cloud Logging, create a log sink named `gembot-forensic-sink` with
   destination: BigQuery dataset `adforge_forensic_logs` in project `adforgev1`.
2. Filter:
   `resource.type="cloud_function" AND jsonPayload.forensic_serial exists`
3. Create the BigQuery dataset `adforge_forensic_logs` in `us-east1`
   (match Firestore region).
4. Grant law enforcement / auditor access at dataset level only:
   - `roles/bigquery.dataViewer` on dataset `adforge_forensic_logs`
   - `roles/bigquery.jobUser` at project level
   - Never grant project-level Viewer or Editor roles.
5. Verify the sink is active by triggering a test `BAD_ACTOR` classification
   (e.g. send a hotline message containing a keyword trigger) and confirming
   the structured log appears in BigQuery within 5 minutes.

Note: the `gembot_forensic_log` Firestore collection (written by
`functions/src/littleGemForensics.ts`) is the source of truth for the audit
trail today. This sink is an additional export path for querying — it does
not replace the Firestore collection.

## 2. gembot_flags collection split (Task 6 — documentation only, no code changes this package)

**Current state:** the `gembot_flags` collection has two writers with
different schemas and doc-ID formats writing into the same collection:

- `functions/src/gembot.ts` (`gembotWorldWall`) writes doc ID `{postId}`,
  schema `{uid, violation_type, board, timestamp, reviewed}`.
- `logic/slices/socialUtils.ts` (`flagPostAction`) writes doc ID
  `{postId}_{uid}`, schema `{postId, boardId, flaggerUid, flaggerWeight,
  targetUid, timestamp, contentSnapshot}`.

The doc-ID formats differ, so the two writers are not overwriting each
other's documents today — this is a schema-hygiene migration, not an active
data-loss bug. No urgency to rush the code change.

**Target state:**

- `gembot_auto_flags`: server-written by `gembotWorldWall`, doc ID
  `{postId}`, schema `{uid, violation_type, board, timestamp, reviewed}`.
- `gembot_community_flags`: client-written by `flagPostAction()`, doc ID
  `{postId}_{uid}`, schema `{postId, boardId, flaggerUid, flaggerWeight,
  targetUid, timestamp, contentSnapshot}`.

**Migration steps (deferred to a later package):**

1. Update `functions/src/gembot.ts` to write to `gembot_auto_flags` instead
   of `gembot_flags`.
2. Update `logic/slices/socialUtils.ts` `flagPostAction()` to write to
   `gembot_community_flags` instead of `gembot_flags`.
3. Existing `gembot_flags` documents: leave in place, do not delete — they
   become a historical archive. Add a top-level document
   `gembot_flags/MIGRATION_NOTE` with `{migrated_at, reason}` for the audit
   trail.
4. Verify both new collections are receiving writes before considering the
   migration complete.
