# Team Access Guide - 24/7 Development

This guide is for overseas development teams working on the Ghostline Drift App project.

## 🌍 24/7 Access Overview

This project is set up for **distributed, asynchronous development** across multiple time zones. All team members have 24/7 access to:

- ✅ **GitHub Repository** - Full code access
- ✅ **Supabase Database** - Shared development database
- ✅ **Documentation** - Complete project documentation
- ✅ **Issue Tracking** - GitHub Issues for task management

## 🔑 Access Credentials

### GitHub Repository Access

1. **Repository URL:** (Add your GitHub repository URL)
2. **Access Level:** Developer/Contributor
3. **Authentication:** SSH keys or Personal Access Token

**Setting up SSH access:**
```bash
# Generate SSH key (if you don't have one)
ssh-keygen -t ed25519 -C "your_email@example.com"

# Add to GitHub: Settings → SSH and GPG keys → New SSH key
# Copy public key: cat ~/.ssh/id_ed25519.pub
```

### Supabase Database Access

**Development Database:**
- **URL:** (Get from project maintainer or Supabase dashboard)
- **Anon Key:** (Get from project maintainer or Supabase dashboard)
- **Access:** Read/Write for development

**Getting credentials:**
1. Contact project maintainer for Supabase project access
2. Or create your own Supabase project for local development
3. See `SUPABASE_SETUP.md` for instructions

### Environment Variables

Each developer needs to set up their own `.env` file:

```bash
# Copy template
cp .env.example .env

# Edit with your credentials
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

## 📋 Initial Setup Checklist

### Day 1: Environment Setup

- [ ] **GitHub Access**
  - [ ] Repository cloned
  - [ ] SSH key configured (or HTTPS with token)
  - [ ] Can push/pull without errors

- [ ] **Development Environment**
  - [ ] Node.js v20+ installed
  - [ ] Bun installed
  - [ ] Dependencies installed (`bun install`)
  - [ ] Development server starts (`bun run start`)

- [ ] **Supabase Setup**
  - [ ] Supabase account created
  - [ ] Project access granted (or own project created)
  - [ ] Database schema set up (run SQL from `BACKEND_SETUP.md`)
  - [ ] `.env` file configured
  - [ ] Can sign up/login in app

- [ ] **Documentation Review**
  - [ ] Read `docs/DEVELOPER_SETUP.md`
  - [ ] Read `docs/CONTRIBUTING.md`
  - [ ] Read `API_DOCUMENTATION.md`
  - [ ] Understand project structure

### Day 2: First Contribution

- [ ] **Pick a task**
  - [ ] Review GitHub Issues
  - [ ] Find "good first issue" or ask for assignment
  - [ ] Understand requirements

- [ ] **Make changes**
  - [ ] Create feature branch
  - [ ] Implement changes
  - [ ] Test locally
  - [ ] Run linter

- [ ] **Submit for review**
  - [ ] Create Pull Request
  - [ ] Fill out PR template
  - [ ] Request review
  - [ ] Address feedback

## 🔄 Daily Workflow

### Starting Your Day

1. **Sync with latest code:**
   ```bash
   git checkout main
   git pull origin main
   ```

2. **Update your feature branch:**
   ```bash
   git checkout your-feature-branch
   git merge main
   # Resolve conflicts if any
   ```

3. **Check for new issues/PRs:**
   - Review GitHub notifications
   - Check for code review requests
   - Review team updates

### During Development

1. **Work on assigned tasks:**
   - Check GitHub Issues for your assignments
   - Update issue status as you work
   - Ask questions in issue comments

2. **Follow development standards:**
   - Write clean, documented code
   - Follow commit message conventions
   - Run linter before committing
   - Test your changes

3. **Communicate progress:**
   - Update issue status
   - Comment on PRs you're reviewing
   - Share blockers in issue comments

### Ending Your Day

1. **Commit and push:**
   ```bash
   git add .
   git commit -m "feat: your feature description"
   git push origin your-feature-branch
   ```

2. **Update task status:**
   - Move issues to "In Progress" or "Review"
   - Create PR if feature is complete
   - Document any blockers

3. **Handoff notes:**
   - Add comments to issues/PRs
   - Document any important findings
   - Note any dependencies

## 🌐 Time Zone Considerations

### Asynchronous Communication

- **GitHub Issues** - Primary communication channel
- **Pull Requests** - Code review and discussion
- **Commit Messages** - Document your changes clearly
- **Code Comments** - Explain complex logic

### Best Practices

1. **Write clear commit messages:**
   ```
   feat: add user profile editing
   fix: resolve camera recording on Android
   docs: update API documentation
   ```

2. **Document your code:**
   - Add comments for complex logic
   - Update README if you change setup
   - Update API docs for API changes

3. **Be descriptive in PRs:**
   - What changes were made
   - Why the changes were made
   - How to test the changes
   - Screenshots if UI changes

4. **Respond to reviews promptly:**
   - Check GitHub notifications regularly
   - Address review comments within 24 hours
   - Ask questions if unclear

## 🚨 Emergency Procedures

### Critical Bugs

1. **Create hotfix branch:**
   ```bash
   git checkout -b hotfix/critical-bug-name main
   ```

2. **Fix and test:**
   - Fix the issue
   - Test thoroughly
   - Document the fix

3. **Create urgent PR:**
   - Prefix title with `[HOTFIX]`
   - Tag maintainers
   - Request urgent review

### Security Issues

1. **DO NOT create public issue**
2. **Contact maintainers privately:**
   - Use GitHub Security Advisories
   - Or direct message maintainers
3. **Do not commit fix until reviewed**

### Blockers

1. **Document the blocker:**
   - Create GitHub Issue
   - Tag as "blocked"
   - Explain the issue clearly

2. **Ask for help:**
   - Tag relevant team members
   - Provide context and error messages
   - Suggest possible solutions

## 📞 Communication Channels

### Primary Channels

- **GitHub Issues** - Task tracking and discussions
- **GitHub Pull Requests** - Code review and feedback
- **GitHub Discussions** - General questions (if enabled)

### When to Use Each

- **GitHub Issues:** Bugs, features, questions, blockers
- **Pull Requests:** Code changes, reviews, discussions
- **Commit Messages:** What changed and why
- **Code Comments:** How code works

## 🔐 Security Guidelines

### Never Commit

- ❌ API keys or secrets
- ❌ Passwords or tokens
- ❌ Personal information
- ❌ `.env` files

### Always Use

- ✅ Environment variables (`.env`)
- ✅ `.env.example` for templates
- ✅ Secure credential storage
- ✅ GitHub Secrets for CI/CD

### If You Accidentally Commit Secrets

1. **Immediately notify maintainers**
2. **Rotate the exposed credentials**
3. **Remove from git history** (maintainers will handle)

## 📊 Progress Tracking

### GitHub Issues

- **Labels:** Use labels to categorize issues
- **Milestones:** Track progress toward goals
- **Projects:** Visualize work (if enabled)

### Daily Standup (Async)

Update your assigned issues with:
- What you worked on yesterday
- What you're working on today
- Any blockers

## ✅ Quality Checklist

Before submitting PR:

- [ ] Code follows style guidelines
- [ ] Linter passes (`npm run lint`)
- [ ] TypeScript compiles without errors
- [ ] Tested on at least one platform
- [ ] Documentation updated (if needed)
- [ ] Commit messages follow conventions
- [ ] No console.log statements (use logger)
- [ ] No hardcoded secrets
- [ ] Environment variables documented

## 🎯 Success Metrics

You're successfully contributing when:

- ✅ PRs are merged regularly
- ✅ Code reviews are positive
- ✅ Issues are resolved
- ✅ Documentation is updated
- ✅ Team communication is clear

## 🆘 Getting Help

1. **Check documentation first:**
   - `docs/DEVELOPER_SETUP.md`
   - `docs/CONTRIBUTING.md`
   - `API_DOCUMENTATION.md`

2. **Search existing issues:**
   - Your question might already be answered

3. **Ask in GitHub Issues:**
   - Create new issue with question
   - Tag as "question"
   - Provide context

4. **Contact maintainers:**
   - For urgent issues
   - For access problems
   - For security concerns

## 📚 Additional Resources

- **Expo Documentation:** [docs.expo.dev](https://docs.expo.dev)
- **React Native Docs:** [reactnative.dev](https://reactnative.dev)
- **Supabase Docs:** [supabase.com/docs](https://supabase.com/docs)
- **GitHub Guides:** [guides.github.com](https://guides.github.com)

## 🎉 Welcome to the Team!

You now have everything you need to contribute effectively. Remember:

- **Communication is key** - Document your work clearly
- **Quality over speed** - Write clean, tested code
- **Ask questions** - Better to ask than guess
- **Be patient** - Reviews take time across time zones

Happy coding! 🚀
