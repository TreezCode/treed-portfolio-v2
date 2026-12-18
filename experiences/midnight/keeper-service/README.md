# Safe Keeping · private driver backup

The game can run entirely as a guest. One optional Treehouse Arcade credential controls a single driver's versioned snapshots. This service uses no race-room bindings, host credentials, wallet transactions, cookies, social profiles or email. It does not certify a driver's times or ownership for competitive rankings.

## Test locally

From the repository root, run `node --test experiences/midnight/keeper-service/keeper.test.mjs`. The loopback tests use Node 22's built-in SQLite. The Worker tests use the existing cf installation's Miniflare runtime and an isolated D1. Set `CF_PACKAGE` to the installed cf package directory if needed. A missing Miniflare skips those two tests. All verification responses are simulated.

The preview server can call `createKeeper({origin, path})` from [local.mjs](local.mjs), await `service.fetch(request)` and call `service.close()` on shutdown. The origin must be the exact HTTP loopback game origin. Omit the path for memory-only tests or use a dedicated private SQLite file outside the web root. Do not commit that file. The local bypass accepts loopback requests only. A loopback URL on a second device refers to that device, so this proves two local browser profiles rather than remote connectivity.

## Protocol

Every call uses the configured game Origin and the `Authorization` bearer header. The client generates a random 256-bit recovery key and sends a domain-separated credential derived from it. D1 stores a further SHA-256 digest as its lookup key. Anyone holding the credential can read, replace or delete this backup. A lost key has no email reset. A linked device remains trusted until disconnected. Preserve a private driver file too.

| Request | Behavior |
| --- | --- |
| GET `/v1/driver` | Current revision, timestamp in Unix milliseconds, snapshot and up to three newest revision numbers and timestamps. |
| GET `/v1/driver?revision=N` | A retained snapshot without moving the head. To restore it, issue a new write with the current head as base. |
| PUT `/v1/driver` | JSON containing `base`, a fresh `mutation` identifier and the portable `snapshot`. A new account uses base zero plus a hosted `challenge`. Retry uncertain requests with the same mutation ID and identical JSON. |
| DELETE `/v1/driver` | JSON containing only the confirmed current `base`. Erases all retained rows for the driver. Local devices and independently downloaded copies remain. |

The [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) contains the conditional insert, accounting triggers, retention and returned state. The first writer wins. A retry receives its original acknowledgment only while that exact mutation is the current head. A stale writer gets 409 and must read again. A missing account gives 404. A malformed or oversized save gives 400 or 413. A limit or unavailable backend gives 429 or 503. Keep the local driver and pending write in those cases. The Worker validates the envelope and size. The game validates the full save before showing a restore preview. Snapshots are readable to database operators. This is not end-to-end encryption.

## Release 26 compatibility

The local slot uses v6 and the portable file and Safe Keeping use v7 once a driver buys a Classifieds car, installs a higher stage or a new subsystem, or passes a Works test. Earlier garages keep their existing formats, including Stage I parts on the original four systems. The active slot, backup key and D1 schema stay unchanged.

Roll out the v7-capable save Worker before enabling the garage update on each site. An older Worker rejects a v7 write. An older game leaves a newer slot read-only. Keep v7 support on the Worker if the site rolls back. An automatic write cannot lower the snapshot version. The game sends `replaceProject: true` only after the driver confirms replacing an online garage with an earlier format.

Run `node --test experiences/midnight/built-save.test.mjs experiences/midnight/keeper-service/keeper.test.mjs` from the repository root to exercise the two-device comparison, restore, Race Night import, and refusal of incomplete builds and silent downgrades.

## Free-plan staging checklist

Use a separate save Worker and dedicated D1 for each environment. The following are setup notes only. No paid tier or production rollout is implied.

1. Verify the intended account, current Workers Free subscription, available requests, D1 resources and storage with the project's cf CLI before provisioning. Verify the free availability of each binding. If uncertain, leave accounts unconfigured. The console's aggregate allowance includes other applications. [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) list 500 MB per Free database and 5 GB per account. [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) lists 5 million rows read and 100,000 rows written per day. A logical save can modify multiple rows. Provider recovery may retain prior database state for the [Time Travel window](https://developers.cloudflare.com/d1/platform/limits/) after an application delete.
2. Apply [schema.sql](schema.sql) to an empty dedicated database. Use [worker.mjs](worker.mjs) as the only module. Rehearse the target compatibility date before deployment. Local tests use the race service's existing 2026-06-01 baseline. Bind `KEEPER_DB` and exact HTTPS `KEEPER_ORIGIN` without a trailing slash. Do not set `KEEPER_LOCAL` on a hosted service.
3. Provide a dedicated [rate limiter binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) named `KEEPER_LIMITER`, initially 30 requests per 60 seconds. The limiter receives a daily digest of the platform-supplied client IP. Its approximate per-location controls supplement strict D1 admission limits. The Worker refuses requests when the binding is unavailable. Rate limiting inside a Worker cannot prevent incoming requests from consuming the account's Workers allowance.
4. Keep new registrations closed until a dedicated Turnstile widget is scoped to this environment. Store `KEEPER_TURNSTILE_SECRET` as a secret and supply only its public sitekey to the game. The Worker checks [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), hostname, action `keeper_signup` and duplicate use. Successful challenge digests are cleared on later signup attempts after ten minutes. Enable signup with `KEEPER_SIGNUP=1`. Removing this switch preserves existing accounts. `KEEPER_PAUSED=1` halts all requests.
5. The application caps the service at 600 active drivers, 32 new accounts per UTC day and 2,000 accepted writes per UTC day, including signups. The three retained versions each hold at most 128 KiB of UTF-8 JSON. At the cap that's 225 MiB of snapshot data before SQLite overhead. Monitor actual storage and row usage alongside the single aggregate `keeper_meter` row. The meter's day is the UTC epoch day of its most recent accepted save. Reapplying the schema keeps counters intact.
6. Keep private data out of logs and traces. Disable request body, header and URL capture if it could expose credentials or save data. Review retention and privacy copy before a hosted test. Test a real human signup, two devices, losing a connection mid-save, competing revisions and explicit deletion in staging. Leave the public site, existing multiplayer and account-free guest flow intact during that exercise.
