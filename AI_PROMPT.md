# AI Instructions

## Discuss Before Executing

1. Before making changes, explain the proposed approach and scope, discuss them with me, and wait for explicit confirmation.
2. A progress announcement alone is not approval.
3. Do not edit, move, or delete files, install dependencies, change settings, commit, or deploy before confirmation.
4. Read-only inspection may be used to inform the discussion.
5. Execute only the agreed scope; discuss any additional changes first.

## General Rules

1. Before starting work, read the following documents:
   1. `README.md`
   2. `AI_PROMPT.md`
   3. `PROJECT_BACKGROUND.md`
   4. `SYSTEM_ARCHITECTURE.md`
   5. `IMPLEMENTATION_STATUS.md`
   6. `API_STATUS.md`

2. Keep documentation concise. Do not add unconfirmed requirements or architecture decisions.

3. Do not publish personal information, credentials, or unapproved business details. Do not force-add ignored files.

4. After completing work, briefly record what was actually completed in `IMPLEMENTATION_STATUS.md` and update any changed item statuses. Update `API_STATUS.md` whenever an endpoint is planned or its implementation status changes. Planning or documenting a feature does not mean it has been implemented.

5. Format technical terms, package names, file names, and code identifiers using inline code (backticks).

## Feature Development Workflow

1. Design the database schema.
2. Define shared `API` request and response types, including error responses.
3. Implement the `Admin API` first for administrator-managed data, including authentication and authorization.
4. Implement the `Storefront API` where applicable. For customer-initiated features, follow the business workflow.
5. Verify the APIs, including permissions, error messages, and HTTP status codes.
6. Integrate the `API` with `admin`, where applicable.
7. Integrate the `API` with `storefront`, where applicable.

Keep endpoint entries in `API_STATUS.md` aligned with the corresponding vertical slice in `IMPLEMENTATION_STATUS.md`.

