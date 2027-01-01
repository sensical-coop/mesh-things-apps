# API keys that expire, and a profile with sections

- **Author:** graale-ws
- **Status:** Approved
- **Date:** 2026-12-27

---

## Overview

An owner (a registered account) can hold several API keys. Each key has a name and an expiry chosen when it is created: 24 hours, 7 days, 30 days, or no expiration. The profile page of the console gains a side rail with four sections, and one of them lists the keys in a table.

The change spans two repositories that release separately:

- **Backend**: `meshtastic-things`, Django. Paths below starting with `server/` are in it.
- **Web**: `meshtastic-things-apps`, React. Paths starting with `apps/` or `docs/` are in it, unless noted.

Terms used below:

- **Registry API** and **readings API**: the same Django code run as two services. The registry API writes to Postgres. The readings API connects with the Postgres role `readings_ro`, which can only read the tables it is granted.
- **Session**: a browser signed in with a cookie. A script sends `Authorization: Bearer <key>` instead.
- **Permanent key**: a key with no expiration.
- **Temporary key**: a key with an expiry date, whether or not it has passed.

## The Problem

- `Owner.api_key_hash` holds one key per owner. Replacing it breaks every script that uses it at once.
- A key never expires. A key pasted in a notebook or a CI job works until someone remembers to replace it.
- The console shows nothing about the key: not when it was made, nor whether it exists.
- The profile page stacks account data, password, API key, role, emails and account deletion in one column.

## Goals

- An owner can create a key that stops working 24 hours, 7 days or 30 days after its creation, or never.
- Choosing "No expiration" shows a warning before the key is created, and the table marks such keys.
- The console lists every key of the owner with its name, creation date and expiry, and can revoke any of them.
- Keys issued before this change keep working.
- The profile shows one section at a time, picked from a side rail, and each section has its own address.

## Non-Goals

- Showing a full key again after its creation. Only a hash is stored, so it cannot be recovered.
- Permissions per key. A permanent key can do what its owner can; a temporary one cannot do what the Security section lists.
- A "last used" column. The readings API cannot write to Postgres, so it would need a second write path.
- Custom durations, extending a key, renaming a key, emails before expiry, and removing expired rows automatically.
- A superuser managing other owners' keys.

## Decisions Confirmed at Approval

- **Nothing of the key is shown after its creation**: the table identifies a key by its name and draws a row of dots where the key would be. No part of the key is stored besides its hash, so the published privacy texts stay as they are.
- **No sign-up key** (changed on 2027-01-01): `POST /owners` does not issue a key. It used to return a permanent one before the address was verified, and the console never showed it. Consequence: the first key is created from the profile, once the address is verified.

## Critical User Journeys (CUJs)

### CUJ 1: Create a temporary key

- **Given**: a verified owner in the console, on Profile, section API keys.
- **When**: they press "Create key", type a name, keep "30 days" and confirm.
- **Then**: the dialog shows the full key with a copy control and says it is not shown again. After closing, the table has a row with the name, dots in place of the key, today as its creation date and the expiry date.

### CUJ 2: Create a permanent key

- **Given**: the "Create key" dialog is open.
- **When**: they pick "No expiration".
- **Then**: a warning appears under the field: the key works until it is revoked, so anyone who gets hold of it keeps access to the account; prefer an expiry date. They can still create it. Its row shows "No expiration" as an orange label.

### CUJ 3: A key expires

- **Given**: a script using a key created 24 hours ago.
- **When**: it calls either API.
- **Then**: the answer is 401 with "This API key has expired", however often the script retries. The table keeps the row, marked "Expired" in grey, until the owner revokes it.

### CUJ 4: Revoke a key

- **Given**: a table with two keys.
- **When**: the owner opens the row menu of one, picks "Revoke" and confirms.
- **Then**: the row disappears and calls with that key get 401. The other key keeps working.

### CUJ 5: Move between sections

- **Given**: the profile, open on Account.
- **When**: the owner activates "API keys" in the rail.
- **Then**: the content changes, the address becomes `/console/profile?tab=api-keys`, and the rail marks API keys as the current page. Reloading or sharing the address opens the same section. The browser's Back button returns to Account.

### CUJ 6: A key issued before this change

- **Given**: a service configured with the key an owner received at sign-up, or after replacing it.
- **When**: the new backend is deployed.
- **Then**: the key keeps working. It is listed as "Existing key" with "No expiration".

## Technical Plan (Architecture)

### Data

A new table, `api_keys`, one row per key:

| Column       | Type                       | Notes                                        |
| ------------ | -------------------------- | -------------------------------------------- |
| `id`         | UUID, primary key          | Identifies the key in the API                |
| `owner_id`   | Foreign key to `owners`    | Deleted with its owner                       |
| `name`       | Text, up to 100 characters | Not blank. Not unique                        |
| `key_hash`   | 64 characters, unique      | SHA-256 of the key, as today                 |
| `created_at` | Timestamp                  | Defaults to now, so the migration can set it |
| `expires_at` | Timestamp, nullable        | Null means permanent                         |

The migration creates the table and copies each non-null `Owner.api_key_hash` to a row named "Existing key", with no expiry and the owner's `created_at`. The old schema did not record when a key was replaced, so for a replaced key that date is earlier than the real one.

`Owner.api_key_hash` stays in the database for one release and nothing authenticates with it. It exists so the previous release still runs if a deploy goes back to it (see Rollback). Revoking a key also clears the column when it holds the same hash, so going back does not revive it. A later change drops the column.

A key keeps its format: 43 random characters from `secrets.token_urlsafe(32)`.

### HTTP contract

All three routes belong to the registry API, need a verified owner, and only touch the caller's own keys.

| Route                             | Request              | Answer                                                 |
| --------------------------------- | -------------------- | ------------------------------------------------------ |
| `GET /owners/me/api-keys`         | None                 | 200, list of keys, newest first, expired ones included |
| `POST /owners/me/api-keys`        | `name`, `expires_in` | 201, the key's fields plus `api_key`, the full key     |
| `DELETE /owners/me/api-keys/{id}` | None                 | 204. 404 for an unknown id or another owner's key      |

- A listed key has `id`, `name`, `created_at` and `expires_at`.
- `expires_in` is one of `24h`, `7d`, `30d`, `never`. It is required, so a permanent key needs an explicit `never`.
- `POST /owners/me/rotate-key` is removed. Creating a new key and revoking the old one replaces it, without an interruption.
- Creating and revoking answer 403 to a temporary key (see Security).
- `POST /owners` no longer answers with `api_key` and issues no key.

### Authentication

The class `OwnerBearerAuthentication` decides in this order:

```mermaid
flowchart TD
  A[Request with a key] --> B{Known hash, expired?}
  B -- yes --> E[401 This API key has expired]
  B -- no --> S{Known hash, superuser?}
  S -- yes --> F[Signed in as the key's owner]
  S -- no --> L{Address over the limit of failed attempts?}
  L -- yes --> T[429]
  L -- no --> K{Known hash?}
  K -- no --> C[Count a failed attempt, 401 Invalid API key]
  K -- yes --> F
```

The key and its owner are read in one query, as today. An expired key is refused before the limit and is not counted: it is a real key, not a guess, and counting it would let one forgotten script lock out every other key behind the same address. The authenticated key is available as `request.auth`, which was always null before.

Both services share this class. The `readings_ro` role gets read access to `api_keys`; it already reads `owners`, where the hashes are today. `manage.py provision_read_role` applies the grant on each start of the registry API.

`createsuperuser`, run by hand, creates a permanent key when the owner has none. `seed_from_env` runs on every start of the registry API, so it still creates a key only together with a new owner. Otherwise a restart would replace a key its owner had revoked.

### Web

The page keeps its heading (avatar, name, counts). Below it, a rail and a content column sit side by side from 48rem of container width (`@3xl/page`); under that, the rail becomes a wrapping row of buttons above the content. The rail is 12rem wide with a gap of 1.5rem. Heading, rail and content share one centered container of 64rem at most.

| Section       | `?tab=`         | Content                                          |
| ------------- | --------------- | ------------------------------------------------ |
| Account       | none (default)  | Name and email form, accepted terms, danger zone |
| Access        | `access`        | Password, role, operator request                 |
| Notifications | `notifications` | Email preferences                                |
| API keys      | `api-keys`      | Keys table                                       |

The rail is a `nav` landmark of links with an icon and a label each, and `aria-current="page"` on the selected one. Links, not tabs: each section has its own address and opens in a new browser tab. This differs from the horizontal `PageTabs` of the mesh page on purpose, as requested, because these are settings pages and not views of one record. An unknown `?tab=` value opens Account. The section changes without animation.

The keys table reuses the console's `ListFrame`, `DataTable` and `RowMenu`, as the sinks list does:

| Column  | Shows                                                                        |
| ------- | ---------------------------------------------------------------------------- |
| Name    | The name                                                                     |
| Key     | Dots, read as "Hidden" by a screen reader                                    |
| Created | Date                                                                         |
| Expires | Date and time; "No expiration" as an orange label; "Expired" as a grey label |
| Actions | Row menu with "Revoke"                                                       |

The creation dialog has two steps in one window. The form asks for a name and an expiry, set to 30 days. The second step shows the full key, as the current rotation dialog does. Revoking asks for confirmation in the shared `ConfirmDialog` and names the key. After either, the list is fetched again. A failure keeps the dialog open and shows the console's usual error message in it.

## Alternatives Considered

### Alternative A: Add an expiry to the single key

- **Pros**: one column, no new table or routes beyond a parameter.
- **Cons**: one row does not make a table. A temporary key for a notebook would replace the permanent key of a service.
- **Reason for Rejection**: it does not cover "see the keys in a table", nor safe replacement.

### Alternative B: Store keys encrypted, so the console can show them again

- **Pros**: the owner can copy a key at any time.
- **Cons**: a leak of the database and the encryption key exposes every account. Contradicts the published privacy texts.
- **Reason for Rejection**: the name is enough to tell keys apart, and a lost key can be replaced.

### Alternative C: Signed tokens that carry their expiry

- **Pros**: no lookup in the database.
- **Cons**: revoking one needs a table of revoked tokens, which is the lookup it avoids. Existing keys would stop working.
- **Reason for Rejection**: it needs the lookup it was meant to avoid, and breaks every key in use.

### Alternative D: One route per profile section

- **Pros**: shorter addresses.
- **Cons**: four routes, titles and loading states. The mesh page already uses `?tab=`.
- **Reason for Rejection**: a second way to address a section of a page.

### Alternative E: Drop `Owner.api_key_hash` in the same release

- **Pros**: one migration, no unused column.
- **Cons**: the staging deploy script goes back to the previous images when a deploy fails, but not to the previous schema. The previous release reads that column whenever it loads an owner, so nobody could sign in, while the health check, which does not load an owner, would pass.
- **Reason for Rejection**: an unused column for one release costs less than that outage.

---

## Non-Functional Requirements

### Security

- The full key appears in one HTTP answer and in the dialog that shows it. The browser does not store it.
- A temporary key must not be a way to get lasting access. A request signed with one gets 403, with "A key that expires cannot do this. Use a key without an expiry date, or sign in.", when it:
  - creates or revokes an API key;
  - changes the account's email address, since the new address could then reset the password;
  - changes the password, since the route tells whether the current password is right;
  - creates a sink (an MQTT login for another service) or issues a new password for one;
  - as a superuser, edits another owner or decides an operator request, since both grant roles.
- These uses of a temporary key are accepted, because they existed before or end on their own: deleting the account and reading secrets the owner can see, such as the shared gateway login.
- Archive credentials and download links obtained with a temporary key end when the key does. Archive credentials cannot last less than 15 minutes, so a key with less time left is refused them.
- An account has at most 20 keys that work. One more is refused with a 409.
- Changing or resetting the password does not revoke keys, as today.

### Rollout

1. The backend is deployed first. The previous release keeps working while the new one starts, because no column it reads is gone. The new readings API starts after the registry API has migrated and granted the table.
2. Between both deploys, the old console's "Generate new key" button fails with its error message. Scripts that call `rotate-key` get 404 and must create and revoke instead.
3. The web client is regenerated from the new schema and deployed.
4. A later release drops `owners.api_key_hash`.

### Rollback

Going back means running the previous images; no migration is undone. Keys created since the deploy stop working while rolled back and work again after deploying forward. Keys that existed before the deploy work throughout, unless revoked.

Keys issued or replaced by the previous release while it runs are only in `owners.api_key_hash`. Before deploying forward again, run one SQL statement by hand for each owner whose hash there is missing from `api_keys`: delete the owner's "Existing key" row and insert one with the current hash. The new release never writes that column, so such a hash can only come from the rollback.

---

## Detailed Implementation Plan

### Target Files to Create/Modify

Backend, branch `feat/api-keys` from `origin/develop`:

1. `server/api/registry/models.py` (Modify): add `ApiKey`, with a class method that takes the owner, name and optional lifetime, and returns the row and the full key. Mark `Owner.api_key_hash` as kept for one release.
2. `server/api/registry/migrations/0024_api_keys.py` (Create): create the table, copy the hashes. The reverse drops the table. The branch `feat/alarm-rules` holds unmerged migrations `0024` and `0025`: whichever merges second renumbers its own.
3. `server/api/registry/authentication.py` (Modify): the order above. `permissions.py` (Modify): unchanged. `views.py` gains one shared check that refuses a temporary key, with its message.
4. `server/api/registry/serializers.py` (Modify): add the read, create and created-key serializers. Update the docstring of `OwnerWithApiKeySerializer`.
5. `server/api/registry/views.py` and `urls.py` (Modify): add the list/create and delete views; remove `OwnerRotateKeyView`; create the sign-up key as a row, in the same transaction as the owner; use the shared check on the routes listed under Security. For `PUT /owners/me` the check applies only when the email changes, before anything is saved.
6. `server/api/registry/management/commands/provision_read_role.py` (Modify): add `api_keys` to `TABLE_GRANTS`.
7. `server/api/registry/management/commands/createsuperuser.py` and `seed_from_env.py` (Modify): use `ApiKey`, with the names "Superuser key" and "Seed key".
8. `server/api/registry/tests/test_api_keys.py` (Create): cases listed below. Existing registry and readings tests that set `api_key_hash` or call `rotate-key` (Modify). `test_provision_read_role.py` and `test_seed_from_env.py` (Modify): one case each, below.
9. `server/mesh_things/examples/registry_api_keys.py` (Create): list, create and revoke keys through the client. `examples/README.md` and `server/mesh_things/README.md` (Modify): mention it.
10. `server/mesh_things/src/mesh_things/__init__.py` (Modify): raise the version. `client/openapi.json` and `client/_namespaces.pyi`: regenerated with `scripts/regen-client-schema.sh`.

Web, branch `feat/profile-rail-api-keys` from `origin/develop`:

1. `docs/openapi.json` and `packages/contracts/src/generated/`: regenerated with `OPENAPI_REF=feat/api-keys bun run openapi:sync` once the backend branch is pushed. The default reference is `main`, which lacks the new routes.
2. `apps/web/src/features/api-key/` (Create): `repository.ts`, `queries.ts`, and in `ui/` `api-keys-panel.tsx`, `create-api-key-dialog.tsx` and `revoke-api-key-dialog.tsx`.
3. `apps/web/src/features/auth/ui/rotate-api-key-dialog.tsx` (Delete). `features/auth/repository.ts` and `ui/access-panel.tsx` (Modify): remove the rotation.
4. `apps/web/src/pages/profile/page.tsx` (Modify) and `profile-rail.tsx` (Create): sections and rail. `profile-heading.tsx` (Modify): the page now sets its width.
5. `apps/web/src/locales/en.json` and `es.json` (Modify).
6. `apps/web/test/profile.test.tsx` and `operator-requests.test.tsx` (Modify: open the section each case needs) and `apps/web/test/api-keys.test.tsx` (Create).
7. `apps/docs/content/docs/en/accounts.mdx` and `es/accounts.mdx` (Modify): keys, expiry and the warning.

Order, each step ending with its checks green: backend 1-8; backend 9-10; web 1-3; web 4-7.

### Verification Plan

- **Backend tests** (`python manage.py test registry readings`), one per behavior:
  - each `expires_in` value sets the right expiry, and a missing or unknown one, or a name that is blank or over 100 characters, gets 400;
  - the full key is in the creation answer and not in the list, and the list holds only the caller's keys;
  - a key works before its expiry and gets 401 after it, for a superuser too, and an expired key does not use up the limit of failed attempts;
  - revoking one key leaves the other working, and another owner's key id gets 404;
  - a temporary key gets 403 on every route listed under Security, and a permanent key does not;
  - `readings_ro` is granted `api_keys`;
  - `createsuperuser` adds a permanent key for an owner with only a temporary one, and `seed_from_env` does not replace a revoked key.
- **Migration**: run forward and back against Postgres with an owner who has a key. After going forward, check that the key authenticates and the row's name, date and expiry. Checked by hand, not kept as a test.
- **Backend static checks**: `makemigrations --check`, `scripts/regen-client-schema.sh`, `scripts/check-client-version.sh origin/develop`, and `pytest` for `server/mesh_things`.
- **Web**: `bun run lint && bun run typecheck && bun run test && bun run --filter web check-messages`, and `react-doctor`. New tests cover: the warning appears only for "No expiration"; the key is shown once and the list is refreshed; an expired and a permanent key are labelled; revoking calls the route; each rail link opens its section and Back returns; an unknown `?tab=` opens Account.
- **In a browser**: the four sections, both dialogs and the table at 390 px and 1440 px wide, in light and dark, by keyboard only.

---

_Drafted with EGM_
