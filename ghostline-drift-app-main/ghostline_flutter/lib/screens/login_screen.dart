import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config/colors.dart';
import '../providers/auth_provider.dart';
import 'subscription_screen.dart';
import '../app.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _usernameController = TextEditingController();
  bool _isSignUp = false;
  bool _isLoading = false;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    _usernameController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _isLoading = true);
    try {
      final auth = context.read<AuthProvider>();
      if (_isSignUp) {
        await auth.signUp(_emailController.text.trim(), _passwordController.text,
            username: _usernameController.text.trim().isNotEmpty ? _usernameController.text.trim() : null);
        if (mounted) Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const SubscriptionScreen()));
      } else {
        await auth.login(_emailController.text.trim(), _passwordController.text);
        if (mounted) Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const App()));
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: 48),
                Text('Ghostline Drift', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.bold, color: AppColors.primary), textAlign: TextAlign.center),
                const SizedBox(height: 32),
                if (_isSignUp) ...[
                  TextFormField(controller: _usernameController, decoration: const InputDecoration(labelText: 'Username', border: OutlineInputBorder()), validator: (v) => _isSignUp && (v == null || v.length < 2) ? 'At least 2 characters' : null),
                  const SizedBox(height: 16),
                ],
                TextFormField(controller: _emailController, decoration: const InputDecoration(labelText: 'Email', border: OutlineInputBorder()), keyboardType: TextInputType.emailAddress, validator: (v) => v == null || v.isEmpty ? 'Enter email' : (!v.contains('@') ? 'Invalid email' : null)),
                const SizedBox(height: 16),
                TextFormField(controller: _passwordController, decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder()), obscureText: true, validator: (v) => v == null || v.length < 8 ? 'At least 8 characters' : null),
                const SizedBox(height: 24),
                FilledButton(onPressed: _isLoading ? null : _submit, style: FilledButton.styleFrom(backgroundColor: AppColors.primary, padding: const EdgeInsets.symmetric(vertical: 16)), child: _isLoading ? const SizedBox(height: 24, width: 24, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : Text(_isSignUp ? 'Sign up' : 'Sign in')),
                const SizedBox(height: 16),
                TextButton(onPressed: () => setState(() => _isSignUp = !_isSignUp), child: Text(_isSignUp ? 'Already have an account? Sign in' : 'Create an account')),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
