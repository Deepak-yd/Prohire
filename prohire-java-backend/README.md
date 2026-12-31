# ProHire marketplace API

Java 17, Spring Boot 3.2.4, Spring Data JPA. Client and freelancer accounts use existing role identifiers `USER` and `PROFESSIONAL`; admin accounts cannot be registered publicly.

## Local development (isolated H2)

Set a newly generated local JWT secret (at least 32 bytes). This explicit profile does not contact the production database.

```bash
export SPRING_PROFILES_ACTIVE=local
export PROHIRE_JWT_SECRET="$(openssl rand -hex 32)"
# Optional first-time local administrator:
export PROHIRE_ADMIN_EMAIL="admin@example.invalid"
export PROHIRE_ADMIN_PASSWORD="$(openssl rand -hex 16)"
mvn spring-boot:run
```

Local database: `./data/prohire`. It persists across restarts. Never use the production database for tests. The startup runner now seeds only absent marketplace categories and optionally creates the specified absent admin; it never deletes application records.

## Production configuration

Use managed secret environment variables for `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `PROHIRE_JWT_SECRET` (generate a unique value). Existing database and signing credentials previously committed to repository history must be considered exposed and rotated with the providers before production rollout. Do not use the old defaults. Review/deactivate legacy seeded admin/test accounts, and ensure a legitimate admin has separate strong credentials. Optional `PROHIRE_ADMIN_EMAIL` / `PROHIRE_ADMIN_PASSWORD` create an absent account, not reset existing passwords.

## API (prefix `/api`)

- Public: `GET /health`, `/categories`, `/professionals`, `/professionals/{id}`, `/professionals/{id}/services`, `/professionals/{id}/reviews`, `/jobs`. Public views exclude account email, password and private profile fields.
- Auth: `POST /auth/register`, `POST /auth/login`, authenticated `GET/PUT /auth/me`.
- Client projects: `POST /jobs`, owner `PUT /jobs/{id}`, owner `DELETE /jobs/{id}` closes rather than destroys.
- Freelancer proposal: `POST /hires` with `jobId`, `amountValue`, `notes`. Client direct service offer: same route with `professionalId`, `serviceId`, `notes`. Service price is determined server-side. Custom offer: `professionalId`, `serviceTitle`, `amountValue`, `notes`.
- `GET /hires` returns own records (admin can review all). `PUT /hires/{id}` accepts allowed lifecycle changes: pending → ongoing by recipient; pending → cancelled by either party; active delivery → submitted by freelancer (delivery notes required); submitted → ongoing revision or completed by client; active freelancer progress 0–99. Accepting a proposal assigns its project and cancels competing pending proposals.
- Contract milestones: `GET/POST /hires/{id}/milestones`; client creates title/description while active. `PUT /hires/{id}/milestones/{milestoneId}` allows freelancer submission with delivery notes, then client approval or revision (with review notes). All milestones must be approved for final contract delivery.
- Verified review: `POST /hires/{id}/review` completed contract client only, once.
- Messages: `GET /messages/conversations`, `GET /messages/{userId}`, `POST /messages` (own conversations only).
- Connections: send, receive, accept/reject by recipient, withdraw by sender, list accepted contacts.
- Support: private tickets with admin response workflow.
- Admin: user management/deactivation, category management, reporting and platform settings. Deactivation preserves contracts and invalidates access; it does not destroy user data.

No payment processing, escrow, payout, or external messaging is implemented. Contract values are database records, not cash receipts.

## Synthetic regression

With a *fresh* isolated local-profile database and a separately configured synthetic admin, run `PROHIRE_TEST_PASSWORD=... python scripts/smoke-marketplace.py`. The script refuses external hosts and creates fictional users and records. `PROHIRE_SMOKE_URL` defaults to localhost:8083/api.
