# Quick Test: Validation System

## ✅ Pre-Flight Check

### 1. Verify Files Exist
- [x] `utils/validation.ts` - Validation utilities
- [x] `services/api.ts` - Imports validation functions
- [x] `services/runStorage.ts` - Imports validation functions
- [x] `services/layoutStorage.ts` - Imports validation functions

### 2. Quick Import Test
Open your app console and run:
```typescript
import { validateEmail, validateUsername } from '@/utils/validation';

// Test validation functions work
console.log(validateEmail('test@example.com')); // Should return { isValid: true }
console.log(validateEmail('invalid')); // Should return { isValid: false, error: '...' }
```

## 🧪 Quick Test Scenarios

### Test 1: Login Screen
1. Open login screen
2. Try to sign in with:
   - ❌ Invalid email: `notanemail` → Should show error before API call
   - ❌ Empty password: `` → Should show error
   - ✅ Valid credentials: `user@example.com` + password → Should proceed

### Test 2: Profile Update
1. Open profile screen
2. Try to update username:
   - ❌ Too short: `ab` → Should show error
   - ❌ Special chars: `user@name` → Should show error
   - ✅ Valid: `validuser` → Should proceed

### Test 3: Battle Creation
1. Open battles screen
2. Try to create battle:
   - ❌ Invalid username: `ab` → Should show error
   - ❌ Invalid battle type: `invalid_type` → Should show error
   - ✅ Valid inputs → Should proceed

### Test 4: Layout Creation
1. Open site lap screen
2. Try to save layout:
   - ❌ Short name: `ab` → Should show error
   - ❌ Missing required fields → Should show error
   - ✅ Valid layout → Should proceed

## 🔍 What to Look For

### ✅ Success Indicators
- Error messages appear **before** any network requests
- Error messages are user-friendly (not technical)
- Console shows validation warnings (not errors)
- App doesn't crash on invalid input

### ❌ Failure Indicators
- Network requests made with invalid data
- Technical error messages shown to users
- App crashes on invalid input
- No error messages shown

## 🚀 Run Tests

### Option 1: Manual Testing
1. Start the app: `npm start` or `npx expo start`
2. Navigate through screens
3. Try invalid inputs
4. Check console for validation logs

### Option 2: Check Console Logs
Look for validation warnings in console:
```
[WARN] [Validation] Validation failed: signUp email - Invalid email format
```

### Option 3: Network Tab
1. Open browser DevTools (if testing on web)
2. Go to Network tab
3. Try invalid inputs
4. **No requests should be made** for invalid inputs

## 📝 Test Checklist

- [ ] Login with invalid email → Error shown, no API call
- [ ] Sign up with short password → Error shown, no API call
- [ ] Update profile with invalid username → Error shown, no API call
- [ ] Create battle with invalid username → Error shown, no API call
- [ ] Save layout with invalid name → Error shown, no API call
- [ ] Delete run with invalid ID → Error shown, no API call
- [ ] All error messages are user-friendly
- [ ] Console shows validation warnings (not errors)
- [ ] No crashes on invalid input

## 🐛 If Tests Fail

1. **Check imports**: Ensure validation functions are imported
2. **Check console**: Look for TypeScript or runtime errors
3. **Check network**: Verify no API calls for invalid inputs
4. **Check logs**: Validation should log warnings, not errors

---

**Ready to test!** Start with the login screen and work through each feature.








