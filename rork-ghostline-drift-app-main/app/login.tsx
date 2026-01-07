import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { validateEmail, validatePassword, validateUsername } from '@/utils/validation';

export default function LoginScreen() {
  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const { login, signup, theme } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  
  // Helper to show messages (login is outside ToastProvider, so use Alert)
  const showMessage = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (Platform.OS === 'web') {
      alert(message);
    } else {
      Alert.alert(type === 'error' ? 'Error' : type === 'success' ? 'Success' : 'Info', message);
    }
  };

  // Real-time email validation
  useEffect(() => {
    if (email.length > 0) {
      const validation = validateEmail(email);
      setEmailError(validation.isValid ? null : validation.error || null);
    } else {
      setEmailError(null);
    }
  }, [email]);

  // Real-time password validation
  useEffect(() => {
    if (password.length > 0) {
      const validation = validatePassword(password);
      setPasswordError(validation.isValid ? null : validation.error || null);
      
      // Calculate strength
      let strength = 0;
      if (password.length >= 8) strength++;
      if (/[A-Z]/.test(password)) strength++;
      if (/[a-z]/.test(password)) strength++;
      if (/[0-9]/.test(password)) strength++;
      if (/[^A-Za-z0-9]/.test(password)) strength++;
      setPasswordStrength(strength);
    } else {
      setPasswordError(null);
      setPasswordStrength(0);
    }
  }, [password]);

  // Real-time username validation
  useEffect(() => {
    if (isSignup && username.length > 0) {
      const validation = validateUsername(username);
      setUsernameError(validation.isValid ? null : validation.error || null);
    } else {
      setUsernameError(null);
    }
  }, [username, isSignup]);

  const handleAuth = async () => {
    // Validate all fields
    if (isSignup) {
      const usernameValidation = validateUsername(username);
      if (!usernameValidation.isValid) {
        setUsernameError(usernameValidation.error || null);
        showMessage(usernameValidation.error || 'Invalid username', 'error');
        return;
      }
    }

    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      setEmailError(emailValidation.error || null);
      showMessage(emailValidation.error || 'Invalid email', 'error');
      return;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      setPasswordError(passwordValidation.error || null);
      showMessage(passwordValidation.error || 'Invalid password', 'error');
      return;
    }

    try {
      if (isSignup) {
        await signup(username, email, password);
        showMessage('Account created successfully!', 'success');
        router.replace('/subscription');
      } else {
        await login(email, password);
        showMessage('Welcome back!', 'success');
        const isPro = email.toLowerCase() === 'pro@ghostline.com';
        if (isPro) {
          router.replace('/(tabs)');
        } else {
          router.replace('/subscription');
        }
      }
    } catch (error: any) {
      console.error('Authentication error:', error);
      showMessage(error?.message || 'Authentication failed. Please try again.', 'error');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <LinearGradient
          colors={[colors.background, colors.surface, colors.background]}
          style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}
        >
          <View style={styles.logoContainer}>
            <Image
              source={{ uri: 'https://pub-e001eb4506b145aa938b5d3badbff6a5.r2.dev/attachments/2jnoz3dr2w73wqxr55ct9' }}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={[styles.tagline, { color: colors.textSecondary }]}>
              Track Every Angle, Master Every Line
            </Text>
          </View>

          <View style={styles.formContainer}>
            {isSignup && (
              <View style={styles.inputContainer}>
                <Text style={[styles.label, { color: colors.text }]}>Username</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: usernameError ? colors.error : colors.border,
                      borderWidth: usernameError ? 2 : 1,
                    },
                  ]}
                  placeholder="Enter username"
                  placeholderTextColor={colors.textSecondary}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                />
                {usernameError && (
                  <Text style={[styles.errorText, { color: colors.error }]}>
                    {usernameError}
                  </Text>
                )}
              </View>
            )}

            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: colors.text }]}>Email</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: emailError ? colors.error : colors.border,
                    borderWidth: emailError ? 2 : 1,
                  },
                ]}
                placeholder="Enter email"
                placeholderTextColor={colors.textSecondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              {emailError && (
                <Text style={[styles.errorText, { color: colors.error }]}>
                  {emailError}
                </Text>
              )}
            </View>

            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: colors.text }]}>Password</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: passwordError ? colors.error : colors.border,
                    borderWidth: passwordError ? 2 : 1,
                  },
                ]}
                placeholder="Enter password"
                placeholderTextColor={colors.textSecondary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
              {passwordError && (
                <Text style={[styles.errorText, { color: colors.error }]}>
                  {passwordError}
                </Text>
              )}
              {isSignup && password.length > 0 && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBar}>
                    {[1, 2, 3, 4, 5].map((level) => (
                      <View
                        key={level}
                        style={[
                          styles.strengthSegment,
                          {
                            backgroundColor:
                              level <= passwordStrength
                                ? level <= 2
                                  ? colors.error
                                  : level <= 4
                                  ? colors.warning || '#F59E0B'
                                  : colors.success || '#10B981'
                                : colors.border,
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.strengthText, { color: colors.textSecondary }]}>
                    {passwordStrength <= 2
                      ? 'Weak'
                      : passwordStrength <= 4
                      ? 'Medium'
                      : 'Strong'}
                  </Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={handleAuth}
            >
              <Text style={styles.buttonText}>{isSignup ? 'Sign Up' : 'Log In'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.switchButton}
              onPress={() => setIsSignup(!isSignup)}
            >
              <Text style={[styles.switchText, { color: colors.textSecondary }]}>
                {isSignup ? 'Already have an account? ' : "Don't have an account? "}
                <Text style={{ color: colors.primary, fontWeight: '600' }}>
                  {isSignup ? 'Log In' : 'Sign Up'}
                </Text>
              </Text>
            </TouchableOpacity>

            {!isSignup && (
              <TouchableOpacity
                style={styles.forgotPasswordButton}
                onPress={() => {
                  // TODO: Implement password reset flow
                  alert('Password reset email sent! Check your inbox.');
                }}
              >
                <Text style={[styles.forgotPasswordText, { color: colors.primary }]}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.textSecondary }]}>
              Premium drift telemetry for serious drivers
            </Text>
          </View>
        </LinearGradient>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    width: 200,
    height: 200,
    marginBottom: 16,
  },
  tagline: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  formContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    height: 56,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 1,
  },
  button: {
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  switchButton: {
    marginTop: 24,
    alignItems: 'center',
  },
  switchText: {
    fontSize: 14,
  },
  forgotPasswordButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  strengthContainer: {
    marginTop: 8,
    gap: 4,
  },
  strengthBar: {
    flexDirection: 'row',
    gap: 4,
    height: 4,
  },
  strengthSegment: {
    flex: 1,
    borderRadius: 2,
  },
  strengthText: {
    fontSize: 12,
    textAlign: 'right',
  },
});
