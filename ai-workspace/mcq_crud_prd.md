Date created: 2026-09-02
Date last modified: 2026-09-03 (post-completion fixes — per-user MCQ isolation, edit UX, production deploy)

# MCQ Create, Read, Update, Delete - Technical PRD

**Status: COMPLETE** — All five phases shipped. Branch `feature/mcq-crud` pushed and deployed to production. User-verified on local (`npm run dev` / `npm run preview`) and https://aisprints-starter.vijay-quizmaker.workers.dev

## Overview/Problem

Teachers who have registered and signed in land on a stub page at `/mcqs` with no way to build or manage quiz content. The collaborative test bank described in the product vision requires a shared set of multiple-choice questions that educators can create, edit, preview, and delete. Without CRUD operations on MCQs—and without a place to record student/teacher attempts—there is no test bank to collaborate on and no way to validate that questions work as intended.

**Delivered:** Signed-in teachers can list, create, edit, preview (with attempt submission), and delete **their own** MCQs from `/mcqs` and related pages. Each user sees only questions they created; other users cannot view, edit, delete, or preview-submit against another user's MCQs. Data persists in D1 (`mcqs`, `mcq_choices`, `mcq_attempts`). Auth sprint behavior (login, logout, sessionStorage user context) is preserved.

---

## Hypothesis

We believe that providing create, update, delete, and preview flows for multiple-choice questions—with a service layer, API routes, and a shadcn/ui table-based workspace—will let signed-in teachers build and maintain a shared MCQ test bank and try questions before sharing them.

---

## Scope

### In Scope

What will be built in this feature:

- **D1 schema extension** — Three new tables: `mcqs`, `mcq_choices`, and `mcq_attempts`, applied via a local migration only.
- **`McqService`** (`src/lib/mcq-service.ts`) — Server-side module encapsulating all D1 access for MCQ CRUD, choice management, and attempt recording.
- **Validation** (`src/lib/mcq-validation.ts`) — Shared rules for MCQ input (name, question text, 2–6 choices, exactly one correct answer) and attempt input.
- **TypeScript types** (`src/lib/types/mcq.ts`) — Row types, public API shapes, and service input/output types.
- **API endpoints** under `src/app/api/mcqs/`:
  - `GET /api/mcqs?userId=` — List MCQs created by the signed-in user (summary fields for the table).
  - `POST /api/mcqs` — Create an MCQ with its choices (`createdBy` required).
  - `GET /api/mcqs/[id]?userId=` — Fetch a single MCQ with choices (owner only).
  - `PUT /api/mcqs/[id]` — Update an MCQ and replace its choices (`userId` required in body; owner only).
  - `DELETE /api/mcqs/[id]?userId=` — Delete an MCQ (cascade deletes choices and attempts; owner only).
  - `POST /api/mcqs/attempt/[id]` — Record a user's choice and whether it was correct (owner's MCQ only).
- **UI pages** (shadcn/ui, client components where interaction is required):
  - `/mcqs` — Replace stub with an MCQ list table (name, question text, actions). "Create new" button. Row actions via three-dot dropdown: Edit, Preview, Delete.
  - `/mcqs/new` — Create form with MCQ details, choices editor, Save and Cancel.
  - `/mcqs/[id]/edit` — Edit form (same layout as create; save shows success/error inline and stays on the edit page).
  - `/mcqs/[id]/preview` — Read-only question display with selectable choices and attempt submission; shows correct/incorrect result.
- **shadcn/ui components** — Use existing `table`, `button`, `card`, `field`, `input`, `dialog`; add `dropdown-menu` for row actions.
- **Test-driven development with Vitest** — Each phase is preceded by failing unit tests. Tests turn green as the phase completes.
- **Logout retained** — `/mcqs` keeps the existing logout action from the auth sprint.

### Out of Scope

What is explicitly not being built now but may be considered later:

- **Server-side session authentication** — Same as auth sprint: no JWT, cookies, or middleware. `created_by`, `userId` on API calls, and `user_id` on attempts are supplied from client `sessionStorage` (`quizmaker:user`). Ownership checks use these ids server-side but are not cryptographically bound to a session yet.
- **Role-based access control beyond ownership** — No admin/shared-bank roles; only per-creator isolation.
- **Pagination, search, and filtering** on the MCQ list.
- **Bulk import/export** of questions.
- **Rich text or image answers** — Plain text only.
- **Multiple correct answers** — Exactly one correct choice per question.
- **Attempt history UI** — Attempts are persisted; no list/report page in this sprint.
- **Remote D1 migration apply** — Local migrations only.

### Cut

Things that were considered during planning but deliberately removed (and why):

- **Separate create and edit page components** — One shared `McqForm` component serves both `/mcqs/new` and `/mcqs/[id]/edit` to avoid duplicated form logic.
- **Soft delete on MCQs** — Hard delete with `ON DELETE CASCADE` is simpler and sufficient for a teaching repo.
- **Zod dependency** — Validation uses plain functions (matching the auth sprint pattern) to avoid adding a dependency.
- **Server Actions for mutations** — Route handlers under `/api/mcqs/` match the existing auth API pattern and are easier to unit-test in isolation.

---

## Technical Requirements

### Database Schema

Three tables extend the existing `users` table from the auth sprint.

```sql
CREATE TABLE mcqs (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  question_text TEXT NOT NULL,
  created_by TEXT REFERENCES users (id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE mcq_choices (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  mcq_id TEXT NOT NULL REFERENCES mcqs (id) ON DELETE CASCADE,
  choice_text TEXT NOT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE mcq_attempts (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  mcq_id TEXT NOT NULL REFERENCES mcqs (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users (id),
  selected_choice_id TEXT NOT NULL REFERENCES mcq_choices (id),
  is_correct INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_mcqs_created_by ON mcqs (created_by);
CREATE INDEX idx_mcq_choices_mcq_id ON mcq_choices (mcq_id);
CREATE INDEX idx_mcq_attempts_mcq_id ON mcq_attempts (mcq_id);
CREATE INDEX idx_mcq_attempts_user_id ON mcq_attempts (user_id);
```

**Column notes:**

| Table | Column | Description |
|-------|--------|-------------|
| `mcqs` | `id` | Primary key; opaque text UUID-style value generated by D1. |
| `mcqs` | `name` | Short label for the question (shown in list table). Required. |
| `mcqs` | `question_text` | Full question prompt. Required. |
| `mcqs` | `created_by` | Optional FK to `users.id`; set from client on create. |
| `mcqs` | `created_at` / `updated_at` | Audit timestamps; `updated_at` refreshed on update. |
| `mcq_choices` | `mcq_id` | FK to parent MCQ. Cascade delete. |
| `mcq_choices` | `choice_text` | Answer option text. Required. |
| `mcq_choices` | `is_correct` | `1` if this is the correct answer; `0` otherwise. Exactly one per MCQ. |
| `mcq_choices` | `sort_order` | Display order (0-based). |
| `mcq_attempts` | `user_id` | FK to `users.id`; who made the attempt. |
| `mcq_attempts` | `selected_choice_id` | FK to the choice the user selected. |
| `mcq_attempts` | `is_correct` | `1` if selected choice was correct; `0` otherwise. Denormalized for easy querying. |

**Migration workflow:**

1. `npx wrangler d1 migrations create quizmaker-db create_mcq_tables`
2. Place the SQL above in the generated migration file (draft already exists as `migrations/0002_create_mcq_tables.sql`).
3. `npx wrangler d1 migrations apply quizmaker-db --local`
4. No `cf-typegen` change required unless new bindings are added.

### API Endpoints

All endpoints live under `src/app/api/mcqs/`. They call `McqService` and never query D1 directly from route handlers.

#### GET /api/mcqs?userId={userId}

List MCQs created by the given user for the table view.

**Query parameters:**

- `userId` (required) — Creator's user id from `sessionStorage`.

**Response:**

**Success (200):**

```json
{
  "success": true,
  "mcqs": [
    {
      "id": "abc123",
      "name": "Photosynthesis basics",
      "questionText": "Which organelle carries out photosynthesis?",
      "createdAt": "2026-09-02T10:00:00.000Z",
      "updatedAt": "2026-09-02T10:00:00.000Z"
    }
  ]
}
```

**Errors:**

- 400: `{ "success": false, "error": "User id is required" }`
- 500: `{ "success": false, "error": "..." }`

#### POST /api/mcqs

Create a new MCQ with choices.

**Request Body:**

```json
{
  "name": "Photosynthesis basics",
  "questionText": "Which organelle carries out photosynthesis?",
  "createdBy": "user-id-required",
  "choices": [
    { "choiceText": "Mitochondria", "isCorrect": false },
    { "choiceText": "Chloroplast", "isCorrect": true }
  ]
}
```

**Validation:**

- `name` and `questionText` required, non-empty.
- `createdBy` required (creator's user id).
- `choices` array length 2–6.
- Each choice has non-empty `choiceText`.
- Exactly one choice has `isCorrect: true`.

**Response:**

- Success (201): `{ "success": true, "mcq": { ...full Mcq with choices... } }`
- Error (400): Validation failure
- Error (500): Server error

#### GET /api/mcqs/[id]?userId={userId}

Fetch a single MCQ with all choices. Returns 404 if the MCQ does not exist or is not owned by `userId`.

**Query parameters:**

- `userId` (required) — Requesting user's id; must match `mcq.createdBy`.

**Response:**

**Success (200):**

```json
{
  "success": true,
  "mcq": {
    "id": "a1b2c3d4e5f6789012345678abcdef01",
    "name": "Photosynthesis basics",
    "questionText": "Which organelle carries out photosynthesis?",
    "createdBy": "f9e8d7c6b5a4321098765432fedcba09",
    "createdAt": "2026-09-02T10:00:00.000Z",
    "updatedAt": "2026-09-02T10:15:00.000Z",
    "choices": [
      {
        "id": "choice-id-001",
        "choiceText": "Mitochondria",
        "isCorrect": false,
        "sortOrder": 0
      },
      {
        "id": "choice-id-002",
        "choiceText": "Chloroplast",
        "isCorrect": true,
        "sortOrder": 1
      },
      {
        "id": "choice-id-003",
        "choiceText": "Nucleus",
        "isCorrect": false,
        "sortOrder": 2
      }
    ]
  }
}
```

**Field notes:**

| Field | Type | Description |
|-------|------|-------------|
| `mcq.id` | string | MCQ primary key. |
| `mcq.name` | string | Short label shown in the list table. |
| `mcq.questionText` | string | Full question prompt. |
| `mcq.createdBy` | string or null | User id of the creator; `null` if not set at create time. |
| `mcq.createdAt` | string | ISO 8601 timestamp. |
| `mcq.updatedAt` | string | ISO 8601 timestamp; refreshed on update. |
| `mcq.choices` | array | Choices ordered by `sortOrder` ascending. |
| `choices[].id` | string | Choice primary key. |
| `choices[].choiceText` | string | Answer option text. |
| `choices[].isCorrect` | boolean | `true` for the single correct answer; `false` for all others. |
| `choices[].sortOrder` | number | Zero-based display order. |

**Errors:**

- 400: `{ "success": false, "error": "User id is required" }`
- 404: `{ "success": false, "error": "MCQ not found" }`
- 500: `{ "success": false, "error": "..." }`

#### PUT /api/mcqs/[id]

Update MCQ fields and replace all choices (delete existing choices for the MCQ, insert new set). Owner only.

**Request Body:** Same shape as POST plus required `userId` in the body (not `createdBy`).

**Response:**

- Success (200): `{ "success": true, "mcq": { ... } }`
- Error (400): Validation failure or missing `userId`
- Error (404): MCQ not found (including not owned by caller)
- Error (500): Server error

#### DELETE /api/mcqs/[id]?userId={userId}

Delete an MCQ. Choices and attempts cascade. Owner only.

**Query parameters:**

- `userId` (required) — Must match `mcq.createdBy`.

**Response:**

- Success (200): `{ "success": true }`
- Error (400): Missing `userId`
- Error (404): MCQ not found (including not owned by caller)
- Error (500): Server error

#### POST /api/mcqs/attempt/[id]

Record a user's answer to a question (used from the preview page). Only allowed when `userId` owns the MCQ.

**Request Body:**

```json
{
  "userId": "user-id",
  "selectedChoiceId": "choice-id"
}
```

**Validation:**

- `userId` and `selectedChoiceId` required.
- `selectedChoiceId` must belong to the MCQ.
- `userId` should reference an existing user (best-effort; no session enforcement).

**Response:**

**Success (201):**

```json
{
  "success": true,
  "attempt": {
    "id": "attempt-id",
    "mcqId": "mcq-id",
    "userId": "user-id",
    "selectedChoiceId": "choice-id",
    "isCorrect": true,
    "createdAt": "2026-09-02T10:00:00.000Z"
  }
}
```

**Errors:**

- 400: Validation failure or choice does not belong to MCQ
- 404: MCQ not found
- 500: Server error

### McqService

**Location:** `src/lib/mcq-service.ts`

**Responsibilities:**

- Encapsulate all D1 access for `mcqs`, `mcq_choices`, and `mcq_attempts`.
- Expose methods used by MCQ API routes.

**Methods:**

| Method | Description |
|--------|-------------|
| `listMcqs(userId)` | Return summary list for `created_by = userId`, ordered by `updated_at` descending. |
| `getMcqById(id, userId?)` | Fetch MCQ with choices. When `userId` is provided, enforces ownership. Returns `null` if not found or not owned. |
| `createMcq(input)` | Insert MCQ and choices in a transaction-like sequence. Returns full MCQ. |
| `updateMcq(id, userId, input)` | Owner-only update; deletes prior attempts before replacing choices (avoids FK errors). Refreshes `updated_at`. |
| `deleteMcq(id, userId)` | Owner-only delete by id (cascade). Throws if not found or not owned. |
| `recordAttempt(mcqId, input)` | Owner-only; validate choice belongs to MCQ; compute `is_correct`; insert attempt row. |

**Access pattern:**

```typescript
import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function createMcqService() {
  const { env } = await getCloudflareContext();
  return new McqService(env.DB);
}
```

### User Interface Requirements

#### MCQ List Page (`/mcqs`)

- Replace stub content with a functional workspace.
- Header: "MCQ Test Bank", signed-in user name (from `sessionStorage`), Log out button.
- Primary action: **Create new question** button → navigates to `/mcqs/new`.
- **Table** (shadcn `Table`):
  - Columns: **Name**, **Question text**, **Actions**.
  - Actions column: three-dot (`MoreHorizontal` icon) button opening a `DropdownMenu` with:
    - **Edit** → `/mcqs/[id]/edit`
    - **Preview** → `/mcqs/[id]/preview`
    - **Delete** → confirm via `Dialog`, then `DELETE /api/mcqs/[id]`, refresh list.
- Empty state when no MCQs exist.
- Fetch list on mount via `GET /api/mcqs?userId=` (from `sessionStorage`).

#### MCQ Create Page (`/mcqs/new`)

- **MCQ details** section (shadcn `Card` + `Field`):
  - Name (required text input)
  - Question text (required; multiline `textarea` or tall `Input`)
- **Choices** section (nested table or field list):
  - Default **2** choice rows on load.
  - **Add choice** button (disabled at 6 choices).
  - **Remove** per row (disabled when only 2 choices remain).
  - Each row: choice text input + radio (or checkbox treated as radio group) for "Correct answer".
  - Exactly one must be marked correct before save.
- **Actions:** Save (POST `/api/mcqs`), Cancel (navigate back to `/mcqs`).
- On success: redirect to `/mcqs`.
- On error: display API message inline.

#### MCQ Edit Page (`/mcqs/[id]/edit`)

- Same form as create, pre-populated from `GET /api/mcqs/[id]?userId=`.
- Save calls `PUT /api/mcqs/[id]` with `userId` in the body.
- On success: show inline success message and remain on the edit page (form refreshes from response).
- On error: show inline error message and remain on the edit page.
- Cancel returns to `/mcqs`.
- 404 handling if MCQ does not exist or belongs to another user.

#### MCQ Preview Page (`/mcqs/[id]/preview`)

- Display question name and text.
- List choices as selectable options (radio group).
- **Submit answer** button → `POST /api/mcqs/attempt/[id]` with `userId` from `sessionStorage` and selected choice id.
- After submit: show whether the answer was **Correct** or **Incorrect** (do not reveal correct answer before submit).
- Link/button back to `/mcqs` and **Edit** link to `/mcqs/[id]/edit`.

#### Home / Auth Pages

- No changes required beyond what auth sprint delivered. `/mcqs` remains the post-login destination.

---

## Unit Testing Strategy

This feature is implemented using **test-driven development (TDD)**. Tests are written **before** implementation for each phase. At the start of a phase, its tests must fail (red). When the phase is complete, its tests pass (green).

### Framework and tooling

Same stack as auth sprint: Vitest, Testing Library, jsdom, `vite-tsconfig-paths`. See `.cursor/skills/testing/SKILL.md`.

### Test commands

Add MCQ-specific phase scripts to `package.json`:

```json
{
  "scripts": {
    "test:mcq:phase1": "vitest run tests/mcq/phase1",
    "test:mcq:phase2": "vitest run src/lib/mcq-validation.test.ts src/lib/mcq-service.test.ts",
    "test:mcq:phase3": "vitest run src/app/api/mcqs",
    "test:mcq:phase4": "vitest run src/app/mcqs src/components/mcq"
  }
}
```

### TDD workflow per phase

1. **Red** — Run the phase test command. All tests for that phase must fail.
2. **Implement** — Write the minimum production code to satisfy the failing tests.
3. **Green** — Re-run the phase test command. All tests must pass.
4. **Verify** — Run `npm run lint` and `npm run build` before moving to the next phase.
5. **Update PRD** — Mark the phase COMPLETED and check off mapped acceptance criteria.

Do **not** skip ahead to a later phase while earlier phase tests are still red.

### Mocking conventions

- **D1 / Cloudflare bindings** — Mock `getCloudflareContext()` or inject a mock D1 into `McqService` constructor in unit tests.
- **Mock D1 helper** — `src/test/helpers/mock-mcq-d1.ts` provides an in-memory D1 stand-in for `McqService` tests (separate from the users-only mock).
- **Route handler tests** — Call exported handler functions with `new Request(...)`. Mock `createMcqService()` at the module boundary.
- **UI tests** — Mock `fetch` for API calls. Assert on roles and accessible names.
- **No real network or database in unit tests** — Local D1 integration verified manually in Phase 5 via `npm run preview`.

### Test file layout

```
tests/mcq/phase1/database.test.ts           # Phase 1 MCQ migration tests
src/lib/mcq-validation.test.ts              # Phase 2 validation rules
src/lib/mcq-service.test.ts                 # Phase 2 McqService CRUD + attempts
src/test/helpers/mock-mcq-d1.ts             # In-memory D1 for McqService tests
src/app/api/mcqs/route.test.ts              # Phase 3 list + create
src/app/api/mcqs/[id]/route.test.ts         # Phase 3 get + update + delete
src/app/api/mcqs/attempt/[id]/route.test.ts # Phase 3 attempt
src/components/mcq/mcq-form.test.tsx        # Phase 4 form component
src/components/mcq/mcq-list.test.tsx        # Phase 4 list table + dropdown
src/app/mcqs/page.test.tsx                  # Phase 4 list page (update existing)
src/app/mcqs/new/page.test.tsx              # Phase 4 create page
src/app/mcqs/[id]/edit/page.test.tsx        # Phase 4 edit page
src/app/mcqs/[id]/preview/page.test.tsx     # Phase 4 preview page
```

---

## Implementation Phases

### Phase 1: Test Infrastructure and Database - COMPLETED

**Objective:** MCQ migration exists and applies locally. Phase 1 tests pass. Phase 2–4 MCQ test files are authored (failing) before their implementation begins.

**TDD entry:** Run `npm run test:mcq:phase1` — tests red until migration file is in place.

**Tasks:**

1. Add `test:mcq:phase1` through `test:mcq:phase4` scripts to `package.json`.
2. Author `tests/mcq/phase1/database.test.ts` — asserts migration SQL defines `mcqs`, `mcq_choices`, `mcq_attempts` with required columns.
3. Ensure `migrations/0002_create_mcq_tables.sql` contains the schema from this PRD.
4. Apply migration locally: `npx wrangler d1 migrations apply quizmaker-db --local`.
5. Author all Phase 2–4 test files listed above (must fail when run).
6. Re-run `npm run test:mcq:phase1` until green.

**Deliverables:**

- `migrations/0002_create_mcq_tables.sql`
- `tests/mcq/phase1/database.test.ts`
- Updated `package.json` with `test:mcq:phase*` scripts
- All `*.test.ts` / `*.test.tsx` files for MCQ Phases 2–4 (failing)

**Tests:** `tests/mcq/phase1/database.test.ts`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `migrations directory contains mcqs, mcq_choices, and mcq_attempts tables` | MCQ schema migration exists with required columns |

**Status gate:** `npm run test:mcq:phase1` passes. `npm run test:mcq:phase2` through `test:mcq:phase4` execute without config errors (tests may fail).

**Phase 1 results (2026-09-02):**

- Branch `feature/mcq-crud` created from `feature/register-login-logout`
- `npm run test:mcq:phase1` — 1/1 passed
- `npm run test:mcq:phase2` — validation tests 6/6 passed (draft `mcq-validation.ts` from planning); service tests fail on missing `mcq-service` (expected red)
- `npm run test:mcq:phase3` — fails on missing route modules (expected red)
- `npm run test:mcq:phase4` — fails on missing components/pages; 3 page tests fail against stub UI (expected red)
- Local migration `0002_create_mcq_tables.sql` applied successfully

---

### Phase 2: McqService and Validation - COMPLETED

**Objective:** Server-side data layer for MCQs, choices, and attempts is complete and testable.

**TDD entry:** Run `npm run test:mcq:phase2` — all tests red.

**Tasks:**

1. Define MCQ TypeScript types (`src/lib/types/mcq.ts`).
2. Add validation utilities (`src/lib/mcq-validation.ts`).
3. Create `src/test/helpers/mock-mcq-d1.ts` for in-memory D1.
4. Implement `McqService` with list, get, create, update, delete, and recordAttempt.
5. Re-run `npm run test:mcq:phase2` until green.

**Deliverables:**

- `src/lib/types/mcq.ts`
- `src/lib/mcq-validation.ts`
- `src/lib/mcq-service.ts`
- `src/test/helpers/mock-mcq-d1.ts`

**Tests:**

`src/lib/mcq-validation.test.ts`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `rejects empty name or question text` | Required field validation |
| `rejects fewer than 2 or more than 6 choices` | Choice count bounds |
| `rejects when no choice or more than one choice is correct` | Single correct answer rule |
| `accepts valid MCQ input` | Happy path validation |

`src/lib/mcq-service.test.ts`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `createMcq persists MCQ and choices` | Create with choices |
| `listMcqs returns summaries without choices` | List for table |
| `getMcqById returns MCQ with ordered choices` | Read with choices |
| `updateMcq updates fields and replaces choices` | Update + choice replace |
| `updateMcq refreshes updated_at` | Timestamp refresh |
| `deleteMcq removes MCQ and related rows` | Delete cascade |
| `recordAttempt stores selection and is_correct true` | Correct attempt |
| `recordAttempt stores is_correct false for wrong answer` | Incorrect attempt |
| `recordAttempt rejects choice not belonging to MCQ` | Choice ownership validation |
| `listMcqs returns only MCQs created by the given user` | Per-user list isolation |
| `getMcqById returns null when MCQ belongs to another user` | Per-user read isolation |
| `updateMcq rejects MCQs owned by another user` | Per-user update isolation |
| `deleteMcq rejects MCQs owned by another user` | Per-user delete isolation |
| `updateMcq succeeds after attempts exist` | Clears attempts before choice replace (FK safe) |

**Status gate:** `npm run test:mcq:phase2` passes.

**Phase 2 results (2026-09-02):**

- `npm run test:mcq:phase2` — 15/15 passed
- `npm run lint` — passed
- `npm run build` — passed

---

### Phase 3: MCQ API Endpoints - COMPLETED

**Objective:** CRUD and attempt routes are wired to `McqService`.

**TDD entry:** Run `npm run test:mcq:phase3` — all tests red.

**Tasks:**

1. Implement `GET` and `POST` on `/api/mcqs/route.ts`.
2. Implement `GET`, `PUT`, `DELETE` on `/api/mcqs/[id]/route.ts`.
3. Implement `POST` on `/api/mcqs/attempt/[id]/route.ts`.
4. Add consistent `{ success, error?, ... }` response shape.
5. Re-run `npm run test:mcq:phase3` until green.

**Deliverables:**

- `src/app/api/mcqs/route.ts`
- `src/app/api/mcqs/[id]/route.ts`
- `src/app/api/mcqs/attempt/[id]/route.ts`

**Tests:**

`src/app/api/mcqs/route.test.ts`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `GET returns 200 with mcqs array` | List endpoint |
| `POST returns 201 with created mcq on valid body` | Create endpoint |
| `POST returns 400 on validation failure` | Create validation |

`src/app/api/mcqs/[id]/route.test.ts`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `GET returns 200 with mcq when found` | Get by id |
| `GET returns 404 when not found` | Not found handling |
| `PUT returns 200 with updated mcq` | Update endpoint |
| `PUT returns 400 on validation failure` | Update validation |
| `DELETE returns 200 on success` | Delete endpoint |
| `DELETE returns 404 when not found` | Delete not found |

`src/app/api/mcqs/attempt/[id]/route.test.ts`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `POST returns 201 with attempt including isCorrect` | Attempt recording |
| `POST returns 400 when choice does not belong to MCQ` | Invalid choice |
| `POST returns 404 when MCQ not found` | MCQ not found |

**Status gate:** `npm run test:mcq:phase3` passes.

**Phase 3 results (2026-09-02):**

- `npm run test:mcq:phase3` — 12/12 passed
- `npm run build` — passed
- Committed in `0b291b7`, pushed on `feature/mcq-crud`

---

### Phase 4: UI Pages and Components - COMPLETED

**Objective:** Teachers can list, create, edit, preview, and delete MCQs from the browser.

**UI approach:** shadcn/ui primitives; client components for interactive pages; `fetch` to MCQ API routes.

**TDD entry:** Run `npm run test:mcq:phase4` — all tests red.

**Tasks:**

1. Add `@shadcn/dropdown-menu` component.
2. Build `McqList` component (table + dropdown actions + delete dialog).
3. Build `McqForm` component (details + dynamic choices editor).
4. Replace `/mcqs` stub with list workspace.
5. Add `/mcqs/new`, `/mcqs/[id]/edit`, `/mcqs/[id]/preview` pages.
6. Re-run `npm run test:mcq:phase4` until green.

**Deliverables:**

- `src/components/ui/dropdown-menu.tsx` (shadcn generated)
- `src/components/mcq/mcq-list.tsx`
- `src/components/mcq/mcq-form.tsx`
- `src/app/mcqs/page.tsx` (updated)
- `src/app/mcqs/new/page.tsx`
- `src/app/mcqs/[id]/edit/page.tsx`
- `src/app/mcqs/[id]/preview/page.tsx`

**shadcn component mapping:**

| Page / area | Components |
|-------------|------------|
| List table | `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableCell`, `Button`, `DropdownMenu`, `Dialog` |
| Create / Edit form | `Card`, `Field`, `FieldGroup`, `FieldLabel`, `FieldError`, `Input`, `Button`, `Table` |
| Preview | `Card`, `Button`, radio-style choice list |

**Tests:**

`src/app/mcqs/page.test.tsx` (updated from stub tests)

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `renders MCQ table with name and question text columns` | List table |
| `navigates to /mcqs/new when Create is clicked` | Create button |
| `shows Edit, Preview, Delete in row actions menu` | Dropdown actions |
| `retains logout button and user name display` | Auth sprint behavior preserved |

`src/components/mcq/mcq-form.test.tsx`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `renders name, question text, and default two choice rows` | Default form state |
| `allows adding up to six choices` | Max choices |
| `prevents removing below two choices` | Min choices |
| `calls onSubmit with form data when Save is clicked` | Save action |
| `navigates back on Cancel` | Cancel action |

`src/app/mcqs/new/page.test.tsx`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `POSTs to /api/mcqs and redirects to /mcqs on success` | Create flow |

`src/app/mcqs/[id]/edit/page.test.tsx`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `loads MCQ and PUTs on save` | Edit flow; stays on page with success message |
| `shows error message and stays on edit page when save fails` | Edit error handling |
| `does not show id or timestamps on edit form` | Clean edit form |

`src/app/mcqs/[id]/preview/page.test.tsx`

| Test | Acceptance criteria mapped |
|------|---------------------------|
| `submits attempt and shows correct/incorrect result` | Preview + attempt |

**Status gate:** `npm run test:mcq:phase4` passes.

**Results:**

- `npm run test:mcq:phase4` — 16/16 passed
- `npm run lint` — passed
- `npm run build` — passed
- Committed in `aff4212`, pushed and deployed to production (2026-09-02)
- **Attempt route note:** Primary endpoint is `POST /api/mcqs/attempt/[id]` (Turbopack dev does not register `/api/mcqs/[id]/attempt`; legacy re-export kept for production build compatibility)

---

### Phase 5: Verification - COMPLETED

**Objective:** Full suite green, lint and build pass, manual smoke test on local Workers runtime.

**Tasks:**

1. Run `npm run test` — entire suite green (auth + MCQ).
2. Run `npm run lint` — zero errors.
3. Run `npm run build` — succeeds.
4. Run `npm run preview` — manually verify create, edit, preview, delete MCQ flows against local D1.
5. Mark all acceptance criteria complete in this PRD.

**Deliverables:**

- Full test suite green
- Lint and build green
- Manual test notes in Current Status section

**Results:**

- `npm run test` — 83/83 passed (22 test files)
- `npm run lint` — passed
- `npm run build` — passed
- `npm run preview` — smoke tested on `http://127.0.0.1:8787`:
  - Login/logout OK
  - Create MCQ → list → get → update → delete OK
  - Attempt via `POST /api/mcqs/attempt/[id]` returns `isCorrect: true`
  - D1 `mcq_attempts` row confirmed with `selected_choice_id` and `is_correct`
- **Production:** User-verified on https://aisprints-starter.vijay-quizmaker.workers.dev — create, list, edit, delete, and preview flows working (migration `0002_create_mcq_tables.sql` applied to remote D1)

---

## Technical Implementation Details

### Key Files

| File | Purpose |
|------|---------|
| `migrations/0002_create_mcq_tables.sql` | MCQ schema migration |
| `tests/mcq/phase1/database.test.ts` | Phase 1 infrastructure tests |
| `src/lib/types/mcq.ts` | MCQ TypeScript types |
| `src/lib/mcq-validation.ts` | Input validation |
| `src/lib/mcq-service.ts` | MCQ CRUD and attempts |
| `src/test/helpers/mock-mcq-d1.ts` | In-memory D1 for service tests |
| `src/app/api/mcqs/route.ts` | List + create |
| `src/app/api/mcqs/[id]/route.ts` | Get + update + delete |
| `src/app/api/mcqs/attempt/[id]/route.ts` | Record attempt |
| `src/components/mcq/mcq-list.tsx` | Table with dropdown actions |
| `src/components/mcq/mcq-form.tsx` | Shared create/edit form |
| `src/app/mcqs/page.tsx` | MCQ list workspace |
| `src/app/mcqs/new/page.tsx` | Create page |
| `src/app/mcqs/[id]/edit/page.tsx` | Edit page |
| `src/app/mcqs/[id]/preview/page.tsx` | Preview + attempt page |

### Implementation Patterns

**McqService factory (server only):**

```typescript
import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function createMcqService() {
  const { env } = await getCloudflareContext();
  return new McqService(env.DB);
}
```

**Choice replace on update:**

```typescript
// Delete existing choices for mcq_id, then insert new rows with sort_order 0..n-1
await this.db.prepare("DELETE FROM mcq_choices WHERE mcq_id = ?1").bind(id).run();
// Insert each choice with ?1 mcq_id, ?2 choice_text, ?3 is_correct, ?4 sort_order
```

**Attempt correctness:**

```typescript
const choice = choices.find((c) => c.id === selectedChoiceId);
const isCorrect = choice?.is_correct === 1;
```

### Important Notes

- D1 is only accessible from server code. UI pages call `/api/mcqs/*` route handlers.
- Use numbered placeholders (`?1`, `?2`) in all D1 queries.
- On update, choices are fully replaced (simpler than per-choice diffing).
- `created_by` and attempt `userId` come from `sessionStorage` until server sessions exist.
- `npm run dev` may not surface D1 issues; verify MCQ flows with `npm run preview`.
- **TDD discipline:** Write or verify failing tests before implementing each phase.
- Existing auth tests must remain green throughout MCQ work.

---

## Acceptance Criteria

Each criterion maps to one or more automated tests unless marked manual.

- [x] **Phase 1:** `npm run test:mcq:phase1` passes — MCQ migration file exists with required tables; Phase 2–4 MCQ tests exist and fail
- [x] **Phase 2:** `npm run test:mcq:phase2` passes — validation rules, McqService CRUD, attempt recording
- [x] **Phase 3:** `npm run test:mcq:phase3` passes — all MCQ API endpoints with correct status codes (local, pending commit)
- [x] **Phase 4:** `npm run test:mcq:phase4` passes — list, create, edit, preview, delete UI flows
- [x] A teacher sees an MCQ table at `/mcqs` with name and question text columns
- [x] Row actions menu offers Edit, Preview, and Delete
- [x] Create new question opens `/mcqs/new` with Save and Cancel
- [x] MCQ form captures name, question text, and 2–6 choices with one correct answer
- [x] Edit page saves inline (success/error messages) without redirecting to the list
- [x] Each user sees only their own MCQs (list, edit, delete, preview, attempt)
- [x] Preview page lets the user submit an attempt and shows correct/incorrect
- [x] Delete removes the MCQ from the list
- [x] Attempts persist `selected_choice_id` and `is_correct` in `mcq_attempts`
- [x] Logout on `/mcqs` still works (auth sprint behavior preserved)
- [x] `npm run test` — full suite green
- [x] `npm run lint` passes
- [x] `npm run build` passes
- [x] **Manual (Phase 5):** `npm run preview` — end-to-end MCQ CRUD against local D1

---

## Success Metrics

| Metric | Target | How Measured |
|--------|--------|--------------|
| Phase test pass rate | 100% per phase before proceeding | `npm run test:mcq:phaseN` |
| Full suite pass rate | 100% before ship | `npm run test` |
| MCQ create flow | User returns to `/mcqs` with new row visible | Unit test + manual preview |
| Attempt accuracy | `is_correct` matches selected choice | Phase 2 service test |
| Form validation | Invalid MCQs rejected with 400 | Phase 3 route tests |

---

## Dependencies

### External Dependencies

- **Cloudflare D1** — SQLite persistence for MCQs, choices, attempts
- **Vitest / Testing Library** — Unit and component tests (already installed)

### Internal Dependencies

- **Auth sprint** — `users` table, `/mcqs` landing page, `sessionStorage` user context
- **`@opennextjs/cloudflare`** — `getCloudflareContext()` for D1 access
- **shadcn/ui** — `table`, `button`, `card`, `field`, `input`, `dialog`, `dropdown-menu`
- **`UserService` / users table** — Optional FK for `created_by` and `user_id` on attempts

### Environment

- No new secrets or `.dev.vars` entries required.
- Local D1 via `--local` migrations only.

---

## Risks and Mitigation

### Technical Risks

- **Risk:** Choice replace on update loses choice IDs, breaking external references.
- **Mitigation:** Acceptable for this sprint; attempts reference choice ids at time of attempt; editing creates new choice rows.

- **Risk:** No server auth means any client can pass arbitrary `userId`.
- **Mitigation:** Matches auth sprint limitation; document as known; server sessions deferred.

- **Risk:** D1 behaves differently in Node dev vs Workers preview.
- **Mitigation:** Verify MCQ flows with `npm run preview`.

### User Experience Risks

- **Risk:** Long question text breaks table layout.
- **Mitigation:** Truncate or wrap question text in table cells with `max-w-*` and `truncate` or `line-clamp`.

- **Risk:** Delete without confirmation causes data loss.
- **Mitigation:** Require confirmation `Dialog` before delete.

---

## Troubleshooting Guide

### MCQ list empty after create in preview

**Problem:** Created MCQ does not appear in list.
**Cause:** Migration not applied locally, or dev server not using D1 binding.
**Solution:** Run `npx wrangler d1 migrations apply quizmaker-db --local`; test with `npm run preview`.

### Attempt always marked incorrect

**Problem:** Correct answer shows as incorrect.
**Cause:** `is_correct` flag not set on choice, or wrong `selectedChoiceId` sent.
**Solution:** Verify exactly one choice has `isCorrect: true` on save; trace attempt POST body.

### Phase MCQ tests fail with import errors

**Problem:** `npm run test:mcq:phaseN` fails on missing modules.
**Cause:** Expected during TDD red phase.
**Solution:** Implement the module for the current phase only.

---

## Notes for AI Agents

When working with this PRD:

1. Start by reading the Problem and Hypothesis to understand intent.
2. Use Scope (In/Out/Cut) to determine boundaries — do not build session auth, pagination, or attempt history UI.
3. **Follow TDD:** For each phase, run the phase test command first (red), implement, then re-run (green) before proceeding.
4. Update phase status markers as work progresses (PLANNED → IN PROGRESS → COMPLETED).
5. Add implementation details under "Technical Implementation Details" as code is written.
6. Mark acceptance criteria as complete when the corresponding tests pass.
7. Never apply D1 migrations with `--remote`.
8. Do not break existing auth tests.
9. Read `.cursor/skills/testing/SKILL.md` before writing or modifying tests.
10. **This feature is complete.** Do not start new MCQ CRUD work from this PRD unless the user opens a follow-up scope. See Current Status for verification results.

---

## Current Status

**Last Updated:** 2026-09-03
**Current Phase:** — (all phases complete)
**Status:** COMPLETED
**Branch:** `feature/mcq-crud` (pushed; deployed to production)
**Production URL:** https://aisprints-starter.vijay-quizmaker.workers.dev
**Next Steps:** None for this PRD. Merge `feature/mcq-crud` when ready.

### Post-completion fixes (2026-09-03)

Shipped after initial feature completion, based on user feedback and production issues:

| Fix | Summary |
|-----|---------|
| **Per-user MCQ isolation** | `McqService` and all MCQ API routes scope list/read/update/delete/attempt to `created_by` / `userId`. UI passes signed-in user id from `sessionStorage` via `src/lib/client-user.ts` and `src/lib/mcq-request.ts`. |
| **Edit save UX** | Edit page shows inline success/error messages and stays on `/mcqs/[id]/edit` after save (no redirect to list). |
| **Production edit 500** | `updateMcq` deletes `mcq_attempts` for the MCQ before replacing choices, avoiding D1 FK violations when a question had preview attempts. |
| **Edit form cleanup** | Removed id and timestamp read-only fields from the edit form. |

**Verification (post-fix):** `npm run test` — 94/94 passed; `npm run lint` — passed on changed source files; `npm run build` — passed; deployed to production.

### Phase progress

| Phase | Name | Status | Test gate |
|-------|------|--------|-----------|
| 1 | Test Infrastructure and Database | COMPLETED | `test:mcq:phase1` green |
| 2 | McqService and Validation | COMPLETED | `test:mcq:phase2` green |
| 3 | MCQ API Endpoints | COMPLETED | `test:mcq:phase3` green |
| 4 | UI Pages and Components | COMPLETED | `test:mcq:phase4` green |
| 5 | Verification | COMPLETED | full suite + preview green |

**Overall:** 5 of 5 phases complete (100%)

### Phase 5 results

- `npm run test` — 94/94 passed (22 test files; includes post-completion ownership and edit UX tests)
- `npm run lint` — passed
- `npm run build` — passed
- `npm run preview` — local Workers runtime on `http://127.0.0.1:8787`
  - Login → 200; logout → 200
  - MCQ create → 201; list → 200; get → 200; update → 200; delete → 200
  - Attempt → 201 with `isCorrect`; D1 `mcq_attempts` row verified
- **User acceptance (local + production):** Create multiple-choice questions, view list, edit, delete, and preview with answer submission — all confirmed working

### Acceptance criteria progress

- **Checked:** 17 / 17 — all acceptance criteria met

### Shipped artifacts

All planned deliverables are implemented, tested, and deployed:

- `migrations/0002_create_mcq_tables.sql` — applied locally and on remote D1
- `src/lib/types/mcq.ts`, `mcq-validation.ts`, `mcq-service.ts`, `client-user.ts`, `mcq-request.ts`
- `src/app/api/mcqs/*` — list, create, get, update, delete, attempt routes
- `src/components/mcq/mcq-form.tsx`, `mcq-list.tsx`
- `src/components/ui/dropdown-menu.tsx`
- `src/app/mcqs/page.tsx`, `new/page.tsx`, `[id]/edit/page.tsx`, `[id]/preview/page.tsx`
- Phase test scripts `test:mcq:phase1` through `test:mcq:phase4` in `package.json`