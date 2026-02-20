# Contributing to Ghostline Drift App

Thank you for contributing to the Ghostline Drift App! This document provides guidelines and instructions for developers working on this project.

## 🌍 Team Information

This project is developed by a **distributed team across multiple time zones**. Please be mindful of:
- **Asynchronous communication** - Not everyone is online at the same time
- **Clear commit messages** - Help others understand your changes
- **Documentation** - Document your changes for future developers
- **Code reviews** - All changes should be reviewed before merging

## 🚀 Getting Started

### Prerequisites

Before you begin, ensure you have:

- **Node.js** (v20 or higher) - [Install with nvm](https://github.com/nvm-sh/nvm)
- **Bun** (latest) - [Install Bun](https://bun.sh/docs/installation)
- **Git** - [Install Git](https://git-scm.com/downloads)
- **Expo CLI** (optional) - `npm install -g expo-cli`
- **Code Editor** - We recommend VS Code or Cursor

### Initial Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd ghostline-drift-app
   ```

2. **Install dependencies:**
   ```bash
   bun install
   # or
   npm install
   ```

3. **Set up environment variables:**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Edit .env and add your Supabase credentials
   # Get credentials from: https://supabase.com/dashboard/project/_/settings/api
   ```

4. **Verify setup:**
   ```bash
   # Start the development server
   bun run start
   # or
   npm start
   ```

## 📝 Development Workflow

### Branch Strategy

We use a **feature branch workflow**:

- `main` - Production-ready code (protected)
- `develop` - Integration branch for features
- `feature/*` - New features
- `fix/*` - Bug fixes
- `hotfix/*` - Critical production fixes

### Creating a New Feature

1. **Create a feature branch:**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes:**
   - Write clean, readable code
   - Follow the existing code style
   - Add comments for complex logic
   - Update documentation if needed

3. **Test your changes:**
   ```bash
   # Run linter
   npm run lint
   
   # Test on web
   bun run start-web
   
   # Test on iOS/Android (if available)
   bun run start
   ```

4. **Commit your changes:**
   ```bash
   git add .
   git commit -m "feat: add your feature description"
   ```

5. **Push and create a Pull Request:**
   ```bash
   git push origin feature/your-feature-name
   ```
   Then create a PR on GitHub.

### Commit Message Guidelines

We follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

**Examples:**
```
feat: add user profile editing
fix: resolve camera recording issue on Android
docs: update API documentation
refactor: split api.ts into smaller modules
```

### Code Style

- **TypeScript** - Use TypeScript for all new code
- **ESLint** - Follow the existing ESLint configuration
- **Prettier** - Code formatting (if configured)
- **Naming** - Use descriptive names, follow existing conventions

### Pull Request Process

1. **Before submitting:**
   - Ensure your code follows the style guide
   - Run the linter: `npm run lint`
   - Test your changes thoroughly
   - Update documentation if needed

2. **PR Description should include:**
   - What changes were made
   - Why the changes were made
   - How to test the changes
   - Screenshots (if UI changes)

3. **Code Review:**
   - At least one approval required before merging
   - Address review comments promptly
   - Be respectful and constructive in reviews

4. **After approval:**
   - Squash commits if requested
   - Merge to target branch
   - Delete feature branch after merge

## 🐛 Reporting Bugs

Use GitHub Issues to report bugs:

1. **Check existing issues** - Don't create duplicates
2. **Use the bug template** - Fill out all relevant information
3. **Include:**
   - Steps to reproduce
   - Expected behavior
   - Actual behavior
   - Screenshots (if applicable)
   - Environment (OS, device, app version)

## 💡 Suggesting Features

1. **Check existing issues** - Your idea might already be discussed
2. **Use the feature template** - Provide clear description
3. **Explain the use case** - Why is this feature needed?

## 🧪 Testing

### Manual Testing

- Test on multiple devices/platforms when possible
- Test both light and dark themes
- Test offline functionality
- Test error scenarios

### Automated Testing

- Unit tests (when added) - Run with `npm test`
- Integration tests (when added)
- E2E tests (when added)

## 📚 Documentation

- **Code comments** - Explain "why", not "what"
- **README updates** - Update if you change setup process
- **API docs** - Update `API_DOCUMENTATION.md` for API changes
- **Component docs** - Document complex components

## 🔒 Security

- **Never commit secrets** - API keys, passwords, tokens
- **Use environment variables** - For all sensitive data
- **Review dependencies** - Keep dependencies updated
- **Report vulnerabilities** - Use GitHub Security Advisories

## 🌐 Working Across Time Zones

### Communication

- **GitHub Issues** - For tracking work and discussions
- **Pull Requests** - For code review and feedback
- **Commit Messages** - For understanding changes
- **Documentation** - For knowledge sharing

### Best Practices

- **Write clear commit messages** - Help others understand changes
- **Document your code** - Explain complex logic
- **Update documentation** - When you change behavior
- **Be patient** - Reviews may take time due to time zones

## 🚨 Emergency Procedures

### Critical Bugs

1. Create a `hotfix/*` branch from `main`
2. Fix the issue
3. Test thoroughly
4. Create PR with `[HOTFIX]` prefix
5. Request urgent review
6. Merge after approval

### Security Issues

1. **DO NOT** create a public issue
2. Contact project maintainers privately
3. Use GitHub Security Advisories if available

## 📞 Getting Help

- **Documentation** - Check `docs/` folder
- **GitHub Issues** - Search existing issues
- **Team Chat** - (Add your team communication channel)
- **Code Review** - Ask questions in PR comments

## ✅ Checklist Before Submitting PR

- [ ] Code follows style guidelines
- [ ] Linter passes (`npm run lint`)
- [ ] Tests pass (if applicable)
- [ ] Documentation updated
- [ ] Commit messages follow conventions
- [ ] No console.log statements (use logger)
- [ ] No hardcoded secrets
- [ ] Environment variables documented

## 🙏 Thank You!

Your contributions make this project better. Thank you for taking the time to contribute!
