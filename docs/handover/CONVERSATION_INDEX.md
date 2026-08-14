# CONVERSATION INDEX — Project Decision & Chat History Reference

**System**: NotaSys v2 — Notary Office Management System

---

## 1. Raw Chat History Status

- **Status**: **NOT AVAILABLE IN REPOSITORY**
- **Explanation**: The raw ChatGPT conversation transcript is not currently checked into the repository.
- **Authoritative Source**: The actual repository source code, SQL migrations in `supabase/migrations/`, architecture specifications in `docs/architecture/`, and curated decision history in [16_PROJECT_DECISION_TIMELINE.md](file:///Users/panya/Documents/Notary/docs/handover/16_PROJECT_DECISION_TIMELINE.md) are the authoritative sources of project decisions.

---

## 2. Option for Exporting Chat History

If the repository owner wishes to export and package the NotaSys ChatGPT conversation at a later time:

1. Export the conversation from ChatGPT.
2. Isolate the NotaSys-specific conversation lines (ensure no personal or unrelated account history is included).
3. Verify no secrets (database passwords, service role keys, access tokens) are present in the export text.
4. Place the sanitized export in `handover-private/NOTASYS_CHAT_HISTORY/`.
