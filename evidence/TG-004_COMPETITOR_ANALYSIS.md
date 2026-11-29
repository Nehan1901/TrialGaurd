# TG-004 — Competitor Analysis and Product Validation Evidence

## Scope and date

Research was performed on 2026-11-29 using publicly accessible product pages and public repository pages. Findings and feature claims are recorded in `docs/COMPETITOR_ANALYSIS.md` and `docs/PRODUCT_VALIDATION.md`.

## Method and limitation

- Verified claims are limited to the cited public pages, accessed on 2026-11-29.
- Product marketing statements, pricing, privacy claims, and roadmap statements were not independently audited or functionally tested.
- Features not clearly supported by a cited source are marked `Unknown` rather than inferred.
- `Subby.io` was assessed as the URL supplied by the product owner. It is distinct from similarly named mobile products and was not conflated with them.

## Product decision recorded

The product owner approved V0.1 subscription intent values: `cancel_before_renewal`, `decide_before_renewal`, and `continue_subscription`. The default without an explicit user choice is `decide_before_renewal`.

Intent is distinct from actual lifecycle status, cancellation-confirmation status, and reminder delivery/acknowledgement status. It cannot confirm a cancellation or alter provider deadlines and safety-buffer calculations. Detailed lifecycle and database design remain open for TG-005.
