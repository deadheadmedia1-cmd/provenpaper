# RON Provider Decision Record

Status: **Proof NST selected for launch (manual hosted)**  
Date: October 22, 2026  
Authority: Handoff v1.2

## Decision

1. **Proof Notary-Sourced Transaction (NST)** is the launch provider for independent Florida notaries serving their own clients.
2. Keep **BlueNotary** as a documented alternative if Proof terms fail written confirmation.
3. Launch architecture: ProvenPaper booking + prep → **provider-hosted** session conducted by Damian. Manual dashboard coordination. Embedded video and commercial API deferred.
4. **DocuSign**: ordinary eSignature deferred; DocuSign Notary not leading path.
5. Florida: contract with technology provider **before** RON application (DOS guidance).

## Product gates

| Gate | Current |
| --- | --- |
| RON education | Owner reports certified |
| Provider | Proof NST (evaluate/enroll; get written fees) |
| Florida RON registration | Owner must complete DOS packet before enabling live |
| `ron_live_enabled` | Owner toggle in `/owner/` (default **false**) |

## Operating workflow (Milestone D — implemented)

1. Customer books `online` only when `ron_live_enabled` is true.
2. Owner reviews and confirms the appointment.
3. Owner creates the transaction in the Proof dashboard.
4. Owner saves provider name, external ref, and **private** participant URL in the owner dashboard (URL encrypted at rest via `ACCESS_TOKEN_SECRET`).
5. Verified customers on `/appointment/<token>/` see **Open secure signing room** when session status is `ready` and the appointment is confirmed (or awaiting payment).
6. Identity, signing, sealing, recording, and journal stay in Proof.
7. Owner marks session `completed` / `failed` manually and reconciles artifacts.

## Product behavior while gated

- UI: Online notarization “coming soon” + optional availability notify
- Server: reject confirmed RON appointments while flag is false
- Mobile / loan / care booking may proceed independently

## Forbidden

Iframe unsupported rooms, scrape dashboards, collect provider passwords, invent APIs, expose private links publicly, report simulator sessions as live.

## Enable live RON

In `/owner/`: check the acknowledgment (DOS registration + Proof account ready), then **Enable RON booking**. Or in SQL:

```sql
update public.business_settings
set value = 'true'::jsonb, updated_at = now()
where key = 'ron_live_enabled';
```
