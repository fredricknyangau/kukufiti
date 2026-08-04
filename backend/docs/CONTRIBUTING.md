# Contributing to KukuFiti Backend

## Development Guidelines
To maintain high code quality and production readiness, please follow these guidelines:

### 1. Code Style
- **Python**: Follow PEP 8. Use `black` for formatting and `isort` for import sorting.
- **Type Hints**: Use type hints for all function signatures and complex variables.
- **File Length**: Keep files under **200 lines**. If a file exceeds this, modularize it into a package.
- **Function Length**: Keep functions under **30 lines**. Extract logic into helper methods if necessary.

### 2. Workflow
- **Branching**: Use `feat/`, `fix/`, or `chore/` prefixes for branches.
- **Commits**: Use [Conventional Commits](https://www.conventionalcommits.org/).
- **Migrations**: Always use Alembic for database changes. Never use `Base.metadata.create_all()`.

### 3. Testing
- Run tests before submitting a PR:
  ```bash
  make test
  ```
- Aim for high test coverage on critical paths (Payments, Auth, AI).

### 4. Security
- Never hardcode secrets.
- Use `pydantic-settings` for configuration management.
- Sanitize all user inputs using Pydantic models.
