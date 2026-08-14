# 17 CREDENTIAL ACCESS CHECKLIST — Platform Access & Handover Checklist

**System**: NotaSys v2 — Notary Office Management System

---

> [!CAUTION]
> **SECURITY WARNING**:
>
> - **DO NOT SEND SECRETS IN CHAT.**
> - **DO NOT COMMIT SECRETS OR PASSWORDS TO GIT.**
> - This checklist enumerates the systems and permission levels required for a new developer. Secret API keys and database passwords MUST be transferred securely via an encrypted password manager (e.g. 1Password, Bitwarden, or Vault).

---

## 1. System Access Handover Matrix

| System / Platform  | Resource / Organization                     | Required Access Level | Where Access is Granted                    | Verification Command / Check                       |
| ------------------ | ------------------------------------------- | --------------------- | ------------------------------------------ | -------------------------------------------------- |
| **GitHub**         | `sohnngoc/NotaSystem`                       | Write / Maintainer    | GitHub Repository Settings → Collaborators | `git push origin main`                             |
| **Supabase Cloud** | Project: `NotaSys` (`prztwexbafefsfutrrfs`) | Owner / Admin         | Supabase Dashboard → Access Management     | `supabase link --project-ref prztwexbafefsfutrrfs` |
| **Vercel**         | Team / Project: `NotaSys`                   | Member / Deployer     | Vercel Team Settings → Members             | `vercel status` / Deployment dashboard             |

---

## 2. Developer Secret Access Transfer List

Ensure the following 3 environment values are securely provided to the new developer (for insertion into their local `.env.local` file only):

1. **`NEXT_PUBLIC_SUPABASE_URL`**: Hosted Supabase project URL (`https://prztwexbafefsfutrrfs.supabase.co`).
2. **`NEXT_PUBLIC_SUPABASE_ANON_KEY`**: Client-side publishable key.
3. **`SUPABASE_SERVICE_ROLE_KEY`**: Server-side secret key (transfer via password manager only).
