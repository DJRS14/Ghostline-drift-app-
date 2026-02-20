import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config/colors.dart';
import '../providers/auth_provider.dart';
import 'tabs_screen.dart';

class SubscriptionScreen extends StatelessWidget {
  const SubscriptionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Subscription'), actions: [IconButton(icon: const Icon(Icons.logout), onPressed: () => context.read<AuthProvider>().signOut())]),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 24),
              Text('Ghostline Pro', style: Theme.of(context).textTheme.headlineSmall?.copyWith(color: AppColors.primary, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              Text('Unlock live telemetry, drift scoring, camera overlay, leaderboards, and more.', style: Theme.of(context).textTheme.bodyLarge),
              const Spacer(),
              FilledButton(
                onPressed: () => Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const TabsScreen())),
                style: FilledButton.styleFrom(backgroundColor: AppColors.primary, padding: const EdgeInsets.symmetric(vertical: 16)),
                child: const Text('Continue to app'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
