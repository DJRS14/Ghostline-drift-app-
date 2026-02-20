import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config/colors.dart';
import '../providers/auth_provider.dart';
import '../app.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (user != null) ...[
              Center(
                child: CircleAvatar(
                  radius: 48,
                  backgroundColor: AppColors.primary.withValues(alpha: 0.2),
                  child: Text((user.username.isNotEmpty ? user.username[0] : user.email.isNotEmpty ? user.email[0] : '?').toUpperCase(), style: Theme.of(context).textTheme.headlineMedium?.copyWith(color: AppColors.primary)),
                ),
              ),
              const SizedBox(height: 16),
              Center(child: Text(user.username.isNotEmpty ? user.username : user.email, style: Theme.of(context).textTheme.titleLarge)),
              Center(child: Text(user.email, style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.7)))),
              const SizedBox(height: 24),
              ListTile(leading: const Icon(Icons.dark_mode), title: const Text('Theme'), subtitle: Text(auth.theme == 'dark' ? 'Dark' : 'Light'), trailing: Switch(value: auth.theme == 'dark', onChanged: (_) => auth.setTheme(auth.theme == 'dark' ? 'light' : 'dark'))),
              if (user.carMake != null || user.carModel != null) ListTile(leading: const Icon(Icons.directions_car), title: const Text('Car'), subtitle: Text('${user.carMake ?? ''} ${user.carModel ?? ''}'.trim())),
            ],
            const Divider(),
            ListTile(
              leading: const Icon(Icons.logout, color: AppColors.error),
              title: const Text('Sign out', style: TextStyle(color: AppColors.error, fontWeight: FontWeight.w600)),
              onTap: () async {
                await auth.signOut();
                if (context.mounted) Navigator.of(context).pushAndRemoveUntil(MaterialPageRoute(builder: (_) => const App()), (route) => false);
              },
            ),
          ],
        ),
      ),
    );
  }
}
