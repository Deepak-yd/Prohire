# ProHire — Freelance Marketplace

React/Vite frontend and Spring Boot API. The marketplace keeps the original ProHire themes, typography, glass surfaces, gradients, backgrounds and animation system. Its content and interactions now follow the freelance project lifecycle.

## Role workflows

- **Visitor:** browse public freelancer profiles, service packages, verified reviews, categories and open projects without signing in.
- **Client:** register, publish a project with budget/skills/category, review freelancer proposals, or request a listed service/custom offer. Accept a proposal, agree milestones, review each submission, approve final delivery or request revision, and post a contract-backed review.
- **Freelancer:** register, complete a profile, publish and manage service packages, search projects, submit a priced proposal and delivery plan, accept or decline client offers, track work, submit milestones and final deliverables.
- **Administrator:** manage account activation, categories, platform settings, support queues and contract reporting without editing private participant contracts.

The application stores project, proposal, contract, milestone, delivery, review, connection, message and support state in the backend database. Contract values are agreement records; **no money is charged, held by escrow or paid out by ProHire**. Email verification and automated password recovery are not implemented.

## Local development (isolated)

Use the explicit `local` Spring profile for an isolated H2 database. Set `PROHIRE_JWT_SECRET` to a new random 32+ byte signing secret. For an optional synthetic administrator, set `PROHIRE_ADMIN_EMAIL` and `PROHIRE_ADMIN_PASSWORD`. Do not use real customer information during smoke testing.

Run the backend with Java 17/Maven:

```sh
cd prohire-java-backend
SPRING_PROFILES_ACTIVE=local mvn spring-boot:run
```

Frontend:

```sh
cd prohire-frontend
npm ci
VITE_API_URL=http://localhost:8080/api npm run dev
npm run build
```

Use the backend synthetic regression script in `prohire-java-backend/scripts/` against an isolated local instance only.

## Production prerequisites

Before hosting, configure the existing Render service with a unique JWT signing secret and rotated database credentials supplied via environment variables, never committed. Rotate or deactivate old demonstration administrator accounts. The startup seeder no longer deletes existing user or marketplace records.

No production deployment or live payment processing is performed by this checkout.
