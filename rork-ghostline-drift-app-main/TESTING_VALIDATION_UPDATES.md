# Testing Guide: Validation Updates

This guide helps you test the validation system that was recently implemented across all API and service functions.

## 🧪 Pre-Testing Checklist

### 1. **Verify Imports**
Ensure all validation imports are correct:
- `services/api.ts` should import from `@/utils/validation`
- `services/runStorage.ts` should import from `@/utils/validation`
- `services/layoutStorage.ts` should import from `@/utils/validation`

### 2. **Check TypeScript Compilation**
Run TypeScript compiler to check for type errors:
```bash
npx tsc --noEmit --skipLibCheck
```

### 3. **Verify Validation Utility Exists**
Check that `utils/validation.ts` exists and exports all validation functions.

## 📋 Testing Scenarios

### Authentication Functions

#### Test 1: Sign Up Validation
**Test Cases**:
1. ✅ Valid signup: `signUp('user@example.com', 'password123', 'driver1')`
2. ❌ Invalid email: `signUp('invalid-email', 'password123', 'driver1')` → Should throw validation error
3. ❌ Short password: `signUp('user@example.com', '123', 'driver1')` → Should throw validation error
4. ❌ Invalid username: `signUp('user@example.com', 'password123', 'ab')` → Should throw validation error
5. ❌ Username with special chars: `signUp('user@example.com', 'password123', 'user@name')` → Should throw validation error

**Expected Behavior**:
- Valid inputs should proceed normally
- Invalid inputs should throw descriptive errors before any API call
- Errors should be logged with `WARN` level

#### Test 2: Sign In Validation
**Test Cases**:
1. ✅ Valid signin: `signIn('user@example.com', 'password123')`
2. ❌ Invalid email: `signIn('invalid-email', 'password123')` → Should throw validation error
3. ❌ Empty password: `signIn('user@example.com', '')` → Should throw validation error

### Profile Functions

#### Test 3: Update Profile Validation
**Test Cases**:
1. ✅ Valid update: `updateProfile({ username: 'newuser' })`
2. ❌ Invalid username: `updateProfile({ username: 'ab' })` → Should throw validation error
3. ❌ Invalid email: `updateProfile({ email: 'invalid' })` → Should throw validation error
4. ❌ Invalid car make: `updateProfile({ car_make: 'a' })` → Should throw validation error
5. ❌ Invalid status: `updateProfile({ current_status: 'invalid' })` → Should throw validation error

### Run Functions

#### Test 4: Save Run Validation
**Test Cases**:
1. ✅ Valid run: `saveRun(validRunResult)`
2. ❌ Missing run ID: `saveRun({ ...runResult, id: '' })` → Should throw validation error
3. ❌ Invalid mode: `saveRun({ ...runResult, mode: 'invalid' })` → Should throw validation error
4. ❌ Negative duration: `saveRun({ ...runResult, duration: -1 })` → Should throw validation error
5. ❌ Invalid score: `saveRun({ ...runResult, soloScore: { totalScore: -1 } })` → Should throw validation error

#### Test 5: Delete Run Validation
**Test Cases**:
1. ✅ Valid UUID: `deleteRun('550e8400-e29b-41d4-a716-446655440000')`
2. ❌ Invalid UUID: `deleteRun('invalid-id')` → Should throw validation error
3. ❌ Empty ID: `deleteRun('')` → Should throw validation error

### Battle Functions

#### Test 6: Create Battle Validation
**Test Cases**:
1. ✅ Valid battle: `createBattle('opponent', 'track-id', 'one_and_done')`
2. ❌ Invalid username: `createBattle('ab', 'track-id', 'one_and_done')` → Should throw validation error
3. ❌ Invalid battle type: `createBattle('opponent', 'track-id', 'invalid')` → Should throw validation error
4. ❌ Invalid track ID: `createBattle('opponent', 'invalid-uuid', 'one_and_done')` → Should throw validation error

#### Test 7: Accept/Deny Battle Validation
**Test Cases**:
1. ✅ Valid battle ID: `acceptBattle('550e8400-e29b-41d4-a716-446655440000')`
2. ❌ Invalid battle ID: `acceptBattle('invalid')` → Should throw validation error

### Layout Functions

#### Test 8: Save Layout Validation
**Test Cases**:
1. ✅ Valid layout: `saveLayoutLocal(validLayout)`
2. ❌ Invalid layout ID: `saveLayoutLocal({ ...layout, id: 'invalid' })` → Should throw validation error
3. ❌ Invalid name: `saveLayoutLocal({ ...layout, name: 'ab' })` → Should throw validation error
4. ❌ Missing track config: `saveLayoutLocal({ ...layout, trackConfig: null })` → Should throw validation error

### Friend Functions

#### Test 9: Friend Request Validation
**Test Cases**:
1. ✅ Valid username: `sendFriendRequest('validuser')`
2. ❌ Invalid username: `sendFriendRequest('ab')` → Should throw validation error
3. ❌ Invalid request ID: `acceptFriendRequest('invalid')` → Should throw validation error

### Status Functions

#### Test 10: Update Status Validation
**Test Cases**:
1. ✅ Valid status: `updateUserStatus('drifting', 'event-id')`
2. ❌ Invalid status: `updateUserStatus('invalid', 'event-id')` → Should throw validation error
3. ❌ Invalid event ID: `updateUserStatus('drifting', 'a'.repeat(101))` → Should throw validation error

## 🔍 Testing Methods

### Method 1: Manual Testing in App

1. **Start the app**:
   ```bash
   npm start
   # or
   npx expo start
   ```

2. **Test each screen**:
   - Login screen: Try invalid emails/passwords
   - Profile screen: Try invalid usernames/car info
   - Battle screen: Try invalid battle creation
   - Site Lap screen: Try invalid layout names

3. **Check error messages**:
   - Errors should be user-friendly
   - Errors should appear before API calls
   - Errors should be logged in console

### Method 2: Unit Testing (Recommended)

Create test files for validation:

```typescript
// __tests__/validation.test.ts
import { validateEmail, validateUsername, validateUUID } from '@/utils/validation';

describe('Validation Functions', () => {
  test('validateEmail - valid email', () => {
    const result = validateEmail('user@example.com');
    expect(result.isValid).toBe(true);
  });

  test('validateEmail - invalid email', () => {
    const result = validateEmail('invalid-email');
    expect(result.isValid).toBe(false);
    expect(result.error).toBeDefined();
  });

  // Add more tests...
});
```

### Method 3: API Testing with Invalid Inputs

Test API functions directly with invalid inputs:

```typescript
// Test in a development console or test file
import { signUp, createBattle, updateProfile } from '@/services/api';

// Should throw validation error
try {
  await signUp('invalid-email', 'pass', 'ab');
} catch (error) {
  console.log('Validation error:', error.message);
  // Should be a validation error, not an API error
}
```

## ✅ Expected Results

### Successful Validation
- ✅ Valid inputs proceed to API calls
- ✅ No validation errors in logs
- ✅ Normal app behavior

### Failed Validation
- ❌ Invalid inputs throw errors **before** API calls
- ❌ Error messages are descriptive and user-friendly
- ❌ Errors are logged with `WARN` level
- ❌ No network requests are made for invalid inputs
- ❌ User sees clear error message in UI

## 🐛 Common Issues to Check

### Issue 1: Missing Imports
**Symptom**: TypeScript errors about missing validation functions
**Fix**: Ensure `import { ... } from '@/utils/validation'` is present

### Issue 2: Validation Not Running
**Symptom**: Invalid inputs still reach API
**Fix**: Check that validation is called before try block

### Issue 3: Error Messages Not User-Friendly
**Symptom**: Technical error messages shown to users
**Fix**: Ensure `validateAndLog` is used and errors are caught properly

### Issue 4: Type Errors
**Symptom**: TypeScript compilation errors
**Fix**: Check that validation functions match expected types

## 📊 Test Coverage Checklist

- [ ] Authentication functions (signUp, signIn, updateProfile)
- [ ] Run functions (saveRun, deleteRun, loadRun)
- [ ] Battle functions (createBattle, acceptBattle, denyBattle)
- [ ] Layout functions (saveLayout, likeLayout, searchLayouts)
- [ ] Friend functions (sendFriendRequest, acceptFriendRequest)
- [ ] Status functions (updateUserStatus, getUsersByStatus)
- [ ] Leaderboard functions (submitToLeaderboard, getUserLeaderboardRank)
- [ ] Team session functions (createTeamSession, joinTeamSession)
- [ ] Event functions (bookmarkEvent, unbookmarkEvent)
- [ ] Image upload functions (uploadProfilePicture, uploadCarPicture)

## 🚀 Quick Test Script

Run this in your app's console or a test file:

```typescript
// Quick validation test
import { validateEmail, validateUsername, validateUUID } from '@/utils/validation';

const tests = [
  { fn: validateEmail, input: 'user@example.com', expected: true },
  { fn: validateEmail, input: 'invalid', expected: false },
  { fn: validateUsername, input: 'validuser', expected: true },
  { fn: validateUsername, input: 'ab', expected: false },
  { fn: validateUUID, input: '550e8400-e29b-41d4-a716-446655440000', expected: true },
  { fn: validateUUID, input: 'invalid', expected: false },
];

tests.forEach(({ fn, input, expected }) => {
  const result = fn(input);
  const passed = result.isValid === expected;
  console.log(`${passed ? '✅' : '❌'} ${fn.name}('${input}') = ${result.isValid}`);
});
```

## 📝 Testing Notes

1. **Validation happens BEFORE API calls** - Check network tab to confirm
2. **Errors are logged** - Check console for validation warnings
3. **User-friendly messages** - Errors should be readable by end users
4. **Type safety** - TypeScript should catch type mismatches

## 🎯 Next Steps After Testing

1. **Fix any issues found**:
   - Missing validations
   - Incorrect error messages
   - Type errors

2. **Add validation to screens**:
   - Form inputs
   - User interactions
   - Real-time validation feedback

3. **Update tests**:
   - Add unit tests for validation
   - Add integration tests for API validation
   - Add E2E tests for form validation

---

**Last Updated**: Current
**Status**: Ready for Testing








