# Contributing to PREDIXT

Thank you for your interest in contributing to PREDIXT! This document provides guidelines for contributing to the project.

## Getting Started

1. Fork the repository on GitHub
2. Clone your fork locally
3. Set up the development environment (see INSTALL.md)
4. Create a new branch for your feature or bugfix

## Development Setup

```bash
# Install dependencies
npm install

# Set up environment
cp env.example .env

# Set up database
cd backend && npm run db:setup && npm run seed

# Start development servers
npm run dev
```

## Making Changes

1. **Create a Branch**: `git checkout -b feature/your-feature-name`
2. **Make Your Changes**: Write your code following our coding standards
3. **Test Your Changes**: Ensure all tests pass
4. **Commit Your Changes**: Use clear, descriptive commit messages
5. **Push to Your Fork**: `git push origin feature/your-feature-name`
6. **Open a Pull Request**: Submit a PR with a clear description

## Coding Standards

### TypeScript/JavaScript
- Use TypeScript for all new code
- Follow ESLint configuration
- Use meaningful variable and function names
- Add JSDoc comments for public APIs

### Code Style
```typescript
// Good
async function getUserById(userId: string): Promise<User | null> {
  const user = await UserModel.findById(userId);
  return user;
}

// Bad
async function get(id: string) {
  return await UserModel.findById(id);
}
```

### Database
- Always use parameterized queries
- Add proper indexes for new queries
- Include migrations for schema changes

### Frontend
- Use functional components with hooks
- Keep components small and focused
- Use TypeScript for props
- Follow Tailwind CSS conventions

## Commit Messages

Use conventional commit format:

```
type(scope): subject

body

footer
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```
feat(trading): add stop-loss order type

Implements stop-loss orders with automatic triggering
when price reaches specified level.

Closes #123
```

```
fix(auth): resolve JWT expiration issue

Users were being logged out prematurely due to incorrect
token expiration calculation.

Fixes #456
```

## Testing

- Write tests for new features
- Ensure existing tests pass: `npm test`
- Add integration tests for API endpoints
- Test frontend components with React Testing Library

```bash
# Run all tests
npm test

# Run backend tests
cd backend && npm test

# Run frontend tests
cd frontend && npm test

# Run with coverage
npm run test:coverage
```

## Pull Request Process

1. **Update Documentation**: If you change functionality, update relevant docs
2. **Add Tests**: Include tests for new features or bug fixes
3. **Update CHANGELOG**: Add entry to CHANGELOG.md
4. **Describe Changes**: Provide clear description in PR
5. **Link Issues**: Reference related issues

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
Describe how you tested your changes

## Checklist
- [ ] Code follows project style guidelines
- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] All tests passing
- [ ] No console errors
```

## Security

- Never commit secrets, API keys, or passwords
- Use environment variables for sensitive data
- Report security vulnerabilities privately to security@predixt.com
- Don't open public issues for security problems

## Code Review

All submissions require review. We use GitHub pull requests for this purpose.

**What We Look For:**
- Code quality and readability
- Test coverage
- Documentation
- Performance implications
- Security considerations

## Questions?

- Open a GitHub Issue for bug reports or feature requests
- Join our Discord community for discussions
- Email dev@predixt.com for questions

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

Thank you for contributing to PREDIXT! 🚀

