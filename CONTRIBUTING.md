# Contributing to AWSTEA

Thank you for your interest in contributing to AWSTEA! This document provides guidelines and instructions for contributing.

## Code of Conduct

This project follows the AWS Open Source Code of Conduct. Please be respectful and constructive in all interactions.

## How to Contribute

### Reporting Bugs

If you find a bug, please create an issue with:
- Clear description of the problem
- Steps to reproduce
- Expected vs actual behavior
- Environment details (AWS region, versions, etc.)
- Relevant logs or error messages

### Suggesting Features

Feature requests are welcome! Please create an issue with:
- Clear description of the feature
- Use case and benefits
- Proposed implementation approach (optional)

### Pull Requests

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/my-feature`
3. **Make your changes**
4. **Add tests** if applicable
5. **Update documentation** if needed
6. **Commit with clear messages**: `git commit -m "Add feature X"`
7. **Push to your fork**: `git push origin feature/my-feature`
8. **Create a Pull Request**

### Development Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   cd backend && npm install
   cd ../frontend && npm install
   ```
3. Set up AWS credentials
4. Configure environment variables

### Code Style

- **TypeScript**: Follow TypeScript best practices
- **Formatting**: Use Prettier (configured in project)
- **Linting**: Run ESLint before committing
- **Comments**: Add JSDoc comments for functions
- **Types**: Avoid `any`, use proper TypeScript types

### Testing

- Write unit tests for new functions
- Ensure all tests pass: `npm test`
- Test Lambda functions locally if possible
- Test infrastructure changes in a dev environment

### Documentation

- Update README.md if needed
- Update relevant docs in `/docs`
- Add JSDoc comments to code
- Update CHANGELOG.md

## Project Structure

```
├── backend/          # Lambda functions and API
├── frontend/         # React web application
├── infrastructure/   # Terraform/Terragrunt IaC
├── docs/            # Documentation
├── scripts/         # Build and deployment scripts
└── examples/        # Example configurations
```

## Commit Messages

Use conventional commit format:
- `feat: Add new feature`
- `fix: Fix bug in X`
- `docs: Update documentation`
- `refactor: Refactor component Y`
- `test: Add tests for Z`
- `chore: Update dependencies`

## Review Process

1. All PRs require at least one review
2. CI/CD checks must pass
3. Documentation must be updated
4. Code must follow style guidelines

## Security

- Never commit credentials or secrets
- Use AWS Secrets Manager for sensitive data
- Follow AWS security best practices
- Report security issues privately

## License

By contributing, you agree that your contributions will be licensed under the MIT-0 License.

## Questions?

Open an issue or reach out to the maintainers.

Thank you for contributing!
