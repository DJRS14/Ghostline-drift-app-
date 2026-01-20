# Setup Checklist for Overseas Dev Team

Use this checklist to ensure your development environment is properly configured.

## 🔐 Pre-Setup (Before Starting)

- [ ] **GitHub Access**
  - [ ] GitHub account created
  - [ ] SSH key generated and added to GitHub
  - [ ] Repository access granted by maintainer
  - [ ] Can clone repository successfully

- [ ] **Communication Setup**
  - [ ] GitHub notifications enabled
  - [ ] Email notifications configured (optional)
  - [ ] Team communication channel access (if applicable)

## 💻 Development Environment

- [ ] **Node.js Installation**
  - [ ] Node.js v20+ installed
  - [ ] Verify: `node --version` shows v20+
  - [ ] npm available: `npm --version`

- [ ] **Bun Installation**
  - [ ] Bun installed
  - [ ] Verify: `bun --version` shows version number
  - [ ] Bun in PATH

- [ ] **Git Installation**
  - [ ] Git installed
  - [ ] Verify: `git --version`
  - [ ] Git configured:
    - [ ] `git config --global user.name "Your Name"`
    - [ ] `git config --global user.email "your.email@example.com"`

- [ ] **Code Editor**
  - [ ] VS Code or preferred editor installed
  - [ ] Recommended extensions installed (optional)
  - [ ] Editor configured for TypeScript

## 📦 Project Setup

- [ ] **Repository Cloned**
  - [ ] Repository cloned to local machine
  - [ ] Navigate to project directory
  - [ ] Verify: `ls` shows project files

- [ ] **Dependencies Installed**
  - [ ] Run: `bun install` or `npm install`
  - [ ] No errors during installation
  - [ ] `node_modules` folder created

- [ ] **Environment Variables**
  - [ ] `.env.example` file exists
  - [ ] `.env` file created (copy from `.env.example`)
  - [ ] Supabase URL added to `.env`
  - [ ] Supabase anon key added to `.env`
  - [ ] `.env` file in `.gitignore` (should not be committed)

## 🗄️ Supabase Setup

- [ ] **Supabase Account**
  - [ ] Supabase account created
  - [ ] Project access granted (or own project created)
  - [ ] Can access Supabase dashboard

- [ ] **Database Configuration**
  - [ ] Database schema set up (SQL from `BACKEND_SETUP.md` executed)
  - [ ] Tables created successfully
  - [ ] Can query database from Supabase dashboard

- [ ] **API Credentials**
  - [ ] Project URL copied from Supabase
  - [ ] Anon key copied from Supabase
  - [ ] Credentials added to `.env` file

## ✅ Verification Tests

- [ ] **Development Server**
  - [ ] Run: `bun run start`
  - [ ] Server starts without errors
  - [ ] Expo DevTools opens in browser
  - [ ] QR code displayed in terminal

- [ ] **Web Preview**
  - [ ] Run: `bun run start-web`
  - [ ] App loads in browser
  - [ ] No console errors
  - [ ] Can navigate through app

- [ ] **Mobile Preview (Optional)**
  - [ ] Expo Go app installed on phone
  - [ ] Can scan QR code
  - [ ] App loads on device
  - [ ] No connection errors

- [ ] **Authentication Test**
  - [ ] Can access login screen
  - [ ] Can create new account
  - [ ] Can sign in with test account
  - [ ] Can sign out

- [ ] **Code Quality**
  - [ ] Run: `npm run lint`
  - [ ] No linting errors
  - [ ] TypeScript compiles: `bunx tsc --noEmit`
  - [ ] No type errors

## 📚 Documentation Review

- [ ] **Core Documentation Read**
  - [ ] `README.md` - Project overview
  - [ ] `docs/DEVELOPER_SETUP.md` - Setup instructions
  - [ ] `docs/CONTRIBUTING.md` - Development workflow
  - [ ] `docs/TEAM_ACCESS.md` - Team-specific guide

- [ ] **Technical Documentation**
  - [ ] `API_DOCUMENTATION.md` - API reference
  - [ ] `PROJECT_REVIEW.md` - Codebase overview
  - [ ] Project structure understood

- [ ] **Understanding**
  - [ ] Know how to create feature branch
  - [ ] Know how to submit Pull Request
  - [ ] Know how to report bugs
  - [ ] Know how to ask for help

## 🎯 First Contribution

- [ ] **Task Selection**
  - [ ] GitHub Issues reviewed
  - [ ] Task assigned or selected
  - [ ] Requirements understood

- [ ] **Development**
  - [ ] Feature branch created
  - [ ] Changes implemented
  - [ ] Code tested locally
  - [ ] Linter passes

- [ ] **Submission**
  - [ ] Changes committed with proper message
  - [ ] Branch pushed to GitHub
  - [ ] Pull Request created
  - [ ] PR description filled out
  - [ ] Review requested

## 🚀 Ready for 24/7 Development

Once all items above are checked, you're ready to contribute!

### Daily Workflow Reminder

1. **Start of day:**
   - Pull latest changes: `git pull origin main`
   - Check GitHub notifications
   - Review assigned tasks

2. **During development:**
   - Work on assigned issues
   - Commit frequently with clear messages
   - Test your changes
   - Update issue status

3. **End of day:**
   - Push your changes
   - Create/update PRs
   - Document blockers
   - Update task status

### Quick Reference

- **Setup issues?** → See `docs/DEVELOPER_SETUP.md`
- **Workflow questions?** → See `docs/CONTRIBUTING.md`
- **API questions?** → See `API_DOCUMENTATION.md`
- **Team access?** → See `docs/TEAM_ACCESS.md`

---

**Status:** ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Date Completed:** _______________

**Notes:**
_________________________________
_________________________________
_________________________________
