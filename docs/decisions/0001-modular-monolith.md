# ADR 0001 · TypeScript modular monolith

**Accepted 2026-11-29.** One developer needs a working local tracker before introducing authenticated storage and background integrations.

**Decision.** Use Next.js App Router, React, strict TypeScript and CSS Modules. Keep UI, application commands, pure domain logic and adapters independently testable. Both HTTP handlers and workers invoke the same application rules. Select dependencies only for demonstrated needs.

**Alternatives.** A client-only PWA reduces V0.1 setup but needs a trusted boundary in V0.2. Microservices would distribute transactions and require more deployment and monitoring effort. Tailwind and shadcn/ui can be reconsidered when a particular UI need justifies their browser and maintenance costs.

**Consequence.** One repository and shared rules simplify releases. Server-only capabilities must stay outside client bundles. Test the domain in each selected worker runtime. [Module contracts and release gates](../ARCHITECTURE.md)
