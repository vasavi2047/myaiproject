# Requirement Writing and Governance Rules

1. Assign each requirement a unique, stable ID; never reuse retired IDs.
2. Use **shall** for mandatory system behaviour.
3. Write one atomic behaviour per requirement.
4. Avoid ambiguous terms such as fast, easy, robust or user-friendly unless measurable criteria are agreed.
5. Give every requirement a priority: MUST, SHOULD or COULD.
6. Include source, rationale, owner, acceptance criteria and verification method.
7. Acceptance criteria must be observable and testable, including valid, invalid, boundary, unauthorized and failure cases where applicable.
8. Maintain traceability: requirement → design component → API/UI → GitHub issue → test → PR.
9. Record requirement changes with date, author, rationale and approval; assess impact on schemas, APIs, tests and dependent requirements.
10. Do not silently resolve missing or conflicting requirements; record an open decision.
11. Mark a requirement Done only when implementation is merged and acceptance tests pass.

## Example
**FR-INT-02:** The system shall cap a company's intent score at 100 and classify scores 0–39 as Low, 40–69 as Medium and 70–100 as High.

**Verification:** Unit tests for scores 0, 39, 40, 69, 70, 100 and an attempted score above 100.
