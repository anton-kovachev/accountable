# Coding standards

How code is written in this repository. What the product does is described in [spec.md](spec.md).

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are used as defined in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

## 1. Backend (Python)

### 1.1 Style

- Code MUST follow [PEP 8](https://peps.python.org/pep-0008/), with lines of at most 100 characters.

### 1.2 Typing

- Parameters and return values MUST have explicit types.
- Variables SHOULD be declared with an explicit type, as is favoured in TypeScript: `total_cents: int = 0`.
- Specific types MUST be preferred over `Any` or no type. `Any` MAY be used only where the real type cannot be expressed.

### 1.3 Size

- Functions and methods SHOULD be small: at most 15 to 20 lines.
- Classes SHOULD be relatively small: at most 150 to 200 lines.

### 1.4 Comments

- Code SHOULD explain itself through its names and structure.
- Comments SHOULD be a last resort, for complex workflows and integrations.

## 2. Frontend (TypeScript)

### 2.1 Style

- Style rules MUST be read at the strength RFC 2119 gives their key words. RFC 2119 sets requirement levels only; the code style itself is what ESLint checks, using the Next.js core web vitals and TypeScript rules.

### 2.2 Size

- Functions and methods SHOULD be small.
- Classes and components SHOULD be relatively small.

### 2.3 Comments

- Code SHOULD explain itself. Explicit comments SHOULD NOT be written where clearer code would do. Comments MUST be considered the last option for documenting the code.

## 3. Backend and frontend

### 3.1 Simplicity

- Code MUST NOT be overengineered.
- Abstractions SHOULD be built, and repeated logic extracted, only when there is a real need.

### 3.2 Defensive programming

- Inputs MUST be validated. Outputs SHOULD be validated when needed.
- Failures MUST raise errors or exceptions with detailed messages.

### 3.3 Architecture

- Code MUST strictly follow clean architecture: dependencies point inwards only. The layers and what each may import are in [spec.md, section 3.6](spec.md#36-code-layout-and-libraries).

### 3.4 Dead code

- Unused code MUST be deleted. It MUST NOT be commented out.

### 3.5 Tests

- Tests SHOULD focus on business logic and behaviour.
- Tests SHOULD NOT be tied to implementation details.

## 4. Checks

`npm run check` runs Black, Ruff, mypy (strict) and import-linter on the backend, and ESLint and the TypeScript compiler on the frontend. It does not check function or class size, comments, commented-out code, simplicity, validation or the focus of tests; those are left to review.
