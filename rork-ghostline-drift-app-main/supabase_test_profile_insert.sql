-- Test Profile Insert (Run as authenticated user)
-- This helps verify the RLS policy works
-- NOTE: You need to be logged in as a user to test this

-- First, get your current user ID
SELECT auth.uid() as current_user_id;

-- Then try to insert a test profile (replace 'YOUR_USER_ID_HERE' with the ID from above)
-- This should work if the RLS policy is correct
INSERT INTO public.profiles (id, username, email, has_active_subscription)
VALUES (auth.uid(), 'test_user', 'test@example.com', false)
ON CONFLICT (id) DO NOTHING
RETURNING *;










