# AWS Deployment Guide for GHOSTLINE Drift App

## Overview

This guide explains what needs to be ported to AWS and what can stay as-is. Your app is an **Expo React Native app** with **Supabase backend**, which affects what needs to be migrated.

---

## 🎯 Deployment Scenarios

### Scenario 1: Web Version Hosting (Recommended First Step)
**What:** Host the web build of your Expo app on AWS  
**Why:** Fastest way to get a web version live  
**AWS Services:** S3 + CloudFront

### Scenario 2: Backend Migration (Optional)
**What:** Move from Supabase to AWS services  
**Why:** More control, potentially lower costs at scale  
**AWS Services:** RDS, Cognito, API Gateway, Lambda, S3

### Scenario 3: Mobile App Distribution
**What:** Host app binaries for download  
**Why:** Custom app distribution  
**AWS Services:** S3 + CloudFront

### Scenario 4: CI/CD Pipeline
**What:** Automated builds and deployments  
**Why:** Streamline development workflow  
**AWS Services:** CodeBuild, CodePipeline, ECS/EC2

---

## 📦 What Needs to Be Ported

### ✅ **MUST Port (For Web Hosting)**

#### 1. **Web Build Output**
```
Location: After running `npx expo export:web`
Files: 
  - dist/ folder (or web-build/)
  - All static assets (images, fonts)
  - JavaScript bundles
  - HTML files
```

**What to do:**
```bash
# Build web version
npx expo export:web

# Output will be in web-build/ folder
# Upload entire web-build/ folder to S3
```

#### 2. **Environment Variables**
```
Current: Hardcoded in utils/supabase.ts
AWS: Store in Systems Manager Parameter Store or Secrets Manager
```

**Files to update:**
- `utils/supabase.ts` - Use environment variables
- `app.json` - Update web config if needed

#### 3. **Static Assets**
```
Location: assets/images/
Files:
  - icon.png
  - splash-icon.png
  - adaptive-icon.png
  - favicon.png
```
**Note:** These are already included in the web build, no separate upload needed.

---

### ⚠️ **OPTIONAL Port (Backend Migration)**

If you want to move from Supabase to AWS:

#### 1. **Database Migration**
```
From: Supabase (PostgreSQL)
To: AWS RDS (PostgreSQL) or DynamoDB

What to migrate:
  - All tables (profiles, runs, leaderboards, friends, battles, etc.)
  - Row Level Security policies → IAM policies
  - Database functions → Lambda functions
```

**Files affected:**
- `services/api.ts` - Replace Supabase client with AWS SDK
- `utils/supabase.ts` - Replace with AWS client
- All SQL files in root directory

#### 2. **Authentication**
```
From: Supabase Auth
To: AWS Cognito

What to migrate:
  - User sign up/sign in logic
  - Session management
  - Password reset
```

**Files affected:**
- `contexts/AuthContext.tsx`
- `services/api.ts` (auth functions)

#### 3. **File Storage**
```
From: Supabase Storage
To: AWS S3

What to migrate:
  - Profile pictures
  - Car build images
  - Video recordings (if storing in cloud)
```

**Files affected:**
- `services/api.ts` (uploadProfilePicture, uploadCarPicture)

#### 4. **Real-time Features** (if using)
```
From: Supabase Realtime
To: AWS AppSync or API Gateway WebSocket

What to migrate:
  - Team Tandem real-time sync
  - Battle updates
```

---

### ❌ **DO NOT Port (Keep As-Is)**

#### 1. **Expo Framework Files**
```
Keep these in your repo (not on AWS):
  - app.json
  - expo-env.d.ts
  - metro.config.js
  - All Expo plugins
  - node_modules/
```

**Why:** These are build-time dependencies, not runtime.

#### 2. **Source Code**
```
Keep in Git repository:
  - app/ folder
  - components/ folder
  - hooks/ folder
  - utils/ folder (except supabase.ts if migrating)
  - services/ folder (but update API calls if migrating backend)
```

**Why:** Source code stays in version control, only built output goes to AWS.

#### 3. **Development Dependencies**
```
Keep in package.json:
  - @babel/core
  - eslint
  - typescript
  - All devDependencies
```

**Why:** These are only needed for building, not in production.

---

## 🚀 Quick Start: Web Hosting on AWS

### Step 1: Build Web Version
```bash
# Install dependencies
npm install

# Build for web
npx expo export:web

# Output: web-build/ folder
```

### Step 2: Create S3 Bucket
```bash
# Using AWS CLI
aws s3 mb s3://ghostline-drift-web --region us-east-1

# Enable static website hosting
aws s3 website s3://ghostline-drift-web \
  --index-document index.html \
  --error-document index.html
```

### Step 3: Upload Build
```bash
# Upload web-build/ folder to S3
aws s3 sync web-build/ s3://ghostline-drift-web --delete

# Make files public (or use CloudFront with OAI)
aws s3 cp s3://ghostline-drift-web s3://ghostline-drift-web --recursive --acl public-read
```

### Step 4: Set Up CloudFront (Optional but Recommended)
```bash
# Create CloudFront distribution pointing to S3 bucket
# Benefits:
# - Faster global delivery
# - HTTPS
# - Custom domain
# - Better caching
```

### Step 5: Update Environment Variables
```typescript
// Update utils/supabase.ts to use environment variables
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '...';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '...';
```

**For AWS:**
- Store in Systems Manager Parameter Store
- Or use CloudFormation/CDK to inject at build time
- Or use AWS Amplify (handles this automatically)

---

## 📋 Complete File Checklist

### ✅ Files to Upload to AWS (Web Build)
```
web-build/
├── index.html
├── _expo/
│   ├── static/
│   └── ...
├── assets/
│   └── images/
└── ... (all built files)
```

### 📝 Files to Update (Environment Variables)
```
utils/supabase.ts          → Use env vars instead of hardcoded values
app.json                   → Update web config if needed
```

### 🔄 Files to Rewrite (If Migrating Backend)
```
services/api.ts            → Replace Supabase calls with AWS SDK
contexts/AuthContext.tsx   → Replace Supabase auth with Cognito
utils/supabase.ts          → Replace with AWS client setup
```

### ❌ Files NOT Needed on AWS
```
app/                       → Source code (stays in Git)
hooks/                     → Source code (stays in Git)
utils/                     → Source code (stays in Git)
services/                  → Source code (stays in Git, but API calls may change)
node_modules/              → Not needed (only build output)
package.json               → Not needed on AWS (only for building)
tsconfig.json             → Not needed on AWS
metro.config.js            → Not needed on AWS
app.json                   → Not needed on AWS (only for building)
```

---

## 🏗️ AWS Architecture Recommendations

### Option 1: Web Only (Simplest)
```
User → CloudFront → S3 (static files)
                ↓
            Supabase (backend stays on Supabase)
```

**Cost:** ~$1-5/month  
**Setup Time:** 1-2 hours

### Option 2: Full AWS Migration
```
User → CloudFront → S3 (static files)
                ↓
            API Gateway → Lambda → RDS
                      ↓
                  Cognito (auth)
                      ↓
                  S3 (file storage)
```

**Cost:** ~$50-200/month (depending on usage)  
**Setup Time:** 1-2 weeks

### Option 3: Hybrid (Recommended)
```
User → CloudFront → S3 (static files)
                ↓
            Supabase (keep backend on Supabase)
            + S3 (for large files/videos)
```

**Cost:** ~$10-30/month  
**Setup Time:** 2-4 hours

---

## 🔧 Required AWS Services

### For Web Hosting Only:
- ✅ **S3** - Static file hosting
- ✅ **CloudFront** - CDN (recommended)
- ✅ **Route 53** - Custom domain (optional)
- ✅ **ACM** - SSL certificate (if using CloudFront)

### For Full Backend Migration:
- ✅ **RDS** - PostgreSQL database
- ✅ **Cognito** - Authentication
- ✅ **API Gateway** - REST API
- ✅ **Lambda** - Serverless functions
- ✅ **S3** - File storage
- ✅ **CloudFront** - CDN
- ✅ **VPC** - Network isolation (optional)

---

## 📊 Size Estimates

### Web Build Size:
```
Typical Expo web build: 2-5 MB (compressed)
After gzip: ~500KB - 1MB
```

### What Gets Uploaded:
```
web-build/ folder: ~5-10 MB (uncompressed)
After CloudFront compression: ~1-2 MB
```

### What Stays in Git:
```
Source code: ~50-100 MB (with node_modules)
Without node_modules: ~5-10 MB
```

---

## 🎯 Recommended Approach

### Phase 1: Web Hosting (Start Here)
1. Build web version: `npx expo export:web`
2. Upload to S3
3. Set up CloudFront
4. Keep Supabase backend (no changes needed)

**Time:** 2-4 hours  
**Cost:** ~$1-5/month

### Phase 2: Optimize (Optional)
1. Move large files (videos) to S3
2. Set up CloudFront caching
3. Add custom domain

**Time:** 2-4 hours  
**Cost:** ~$5-15/month

### Phase 3: Full Migration (If Needed)
1. Migrate database to RDS
2. Set up Cognito
3. Rewrite API layer
4. Migrate file storage

**Time:** 1-2 weeks  
**Cost:** ~$50-200/month

---

## 🔐 Security Considerations

### Current (Supabase):
- ✅ Row Level Security (RLS) policies
- ✅ JWT tokens
- ✅ API keys in client (anon key)

### AWS Migration:
- ✅ IAM policies (replace RLS)
- ✅ Cognito JWT tokens
- ✅ API Gateway API keys
- ✅ S3 bucket policies

---

## 📝 Environment Variables Setup

### For Web Build:
```bash
# .env file (for local development)
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# AWS Systems Manager Parameter Store
/ghostline/supabase/url
/ghostline/supabase/anon-key
```

### For AWS Amplify (Easiest):
```bash
# Amplify automatically handles env vars
# Just add them in Amplify Console
```

---

## 🚦 Next Steps

1. **Decide on approach:**
   - [ ] Web hosting only (keep Supabase)
   - [ ] Full AWS migration
   - [ ] Hybrid approach

2. **If web hosting:**
   - [ ] Build web version
   - [ ] Set up S3 bucket
   - [ ] Set up CloudFront
   - [ ] Test deployment

3. **If backend migration:**
   - [ ] Set up RDS database
   - [ ] Migrate data from Supabase
   - [ ] Set up Cognito
   - [ ] Rewrite API layer
   - [ ] Test all functionality

---

## 💡 Key Takeaways

1. **You DON'T need to port Expo files** - Only the built output
2. **You CAN keep Supabase** - No need to migrate backend immediately
3. **Web build is small** - Easy to host on S3
4. **Source code stays in Git** - Never upload to AWS
5. **Start simple** - Web hosting first, migrate backend later if needed

---

## 📚 Additional Resources

- [Expo Web Deployment](https://docs.expo.dev/distribution/publishing-websites/)
- [AWS S3 Static Website Hosting](https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteHosting.html)
- [AWS CloudFront Setup](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/GettingStarted.html)
- [Supabase to AWS Migration Guide](https://supabase.com/docs/guides/platform/migrating-to-aws)

---

**Questions?** The main decision is: **Keep Supabase or migrate to AWS?** Most apps start with web hosting on AWS while keeping Supabase backend.






