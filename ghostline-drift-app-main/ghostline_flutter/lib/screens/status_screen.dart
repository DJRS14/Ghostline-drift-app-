import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config/colors.dart';
import '../providers/auth_provider.dart';

class StatusScreen extends StatelessWidget {
  const StatusScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final status = user?.currentStatus ?? 'event_selection';
    final statusColor = status == 'drifting' ? AppColors.primary : AppColors.accent;
    return Scaffold(
      appBar: AppBar(title: const Text('Status')),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    children: [
                      Container(width: 48, height: 48, decoration: BoxDecoration(color: statusColor.withValues(alpha: 0.2), shape: BoxShape.circle), child: Icon(Icons.radio, color: statusColor, size: 28)),
                      const SizedBox(height: 16),
                      Text(status == 'drifting' ? 'Drifting' : 'Event selection', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold, color: statusColor)),
                      const SizedBox(height: 8),
                      Text(status == 'drifting' ? 'You are currently in a drift session.' : 'Select an event to start.', style: Theme.of(context).textTheme.bodyMedium, textAlign: TextAlign.center),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
