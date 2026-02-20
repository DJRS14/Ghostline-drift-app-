import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config/colors.dart';
import '../providers/auth_provider.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Ghostline Drift'),
        actions: [IconButton(icon: Icon(auth.theme == 'dark' ? Icons.light_mode : Icons.dark_mode), onPressed: () => auth.setTheme(auth.theme == 'dark' ? 'light' : 'dark'))],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (user != null)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('Welcome, ${user.username}', style: Theme.of(context).textTheme.titleLarge),
                    if (user.carMake != null || user.carModel != null) Text('${user.carMake ?? ''} ${user.carModel ?? ''}'.trim(), style: Theme.of(context).textTheme.bodyMedium),
                  ]),
                ),
              ),
            const SizedBox(height: 16),
            _FeatureCard(title: 'Live Telemetry', subtitle: 'Real-time drift data', icon: Icons.speed, onTap: () => _placeholder(context, 'Live Telemetry')),
            _FeatureCard(title: 'Drift Scoring', subtitle: 'Score your runs', icon: Icons.star, onTap: () => _placeholder(context, 'Drift Scoring')),
            _FeatureCard(title: 'Camera Overlay', subtitle: 'Record with overlay', icon: Icons.videocam, onTap: () => _placeholder(context, 'Camera Overlay')),
            _FeatureCard(title: 'Leaderboards', subtitle: 'See rankings', icon: Icons.leaderboard, onTap: () => _placeholder(context, 'Leaderboards')),
            _FeatureCard(title: 'Run History', subtitle: 'Past sessions', icon: Icons.history, onTap: () => _placeholder(context, 'Run History')),
            _FeatureCard(title: 'Battles', subtitle: 'Head-to-head', icon: Icons.sports_esports, onTap: () => _placeholder(context, 'Battles')),
            _FeatureCard(title: 'Tandems', subtitle: 'Tandem challenges', icon: Icons.groups, onTap: () => _placeholder(context, 'Tandems')),
            _FeatureCard(title: 'Sight Lap', subtitle: 'Track walkthrough', icon: Icons.directions_car, onTap: () => _placeholder(context, 'Sight Lap')),
          ],
        ),
      ),
    );
  }

  void _placeholder(BuildContext context, String title) {
    Navigator.push(context, MaterialPageRoute(builder: (_) => Scaffold(appBar: AppBar(title: Text(title)), body: Center(child: Text('$title – coming soon.'))));
  }
}

class _FeatureCard extends StatelessWidget {
  final String title, subtitle;
  final IconData icon;
  final VoidCallback onTap;

  const _FeatureCard({required this.title, required this.subtitle, required this.icon, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: ListTile(
        leading: CircleAvatar(backgroundColor: AppColors.primary.withValues(alpha: 0.2), child: Icon(icon, color: AppColors.primary)),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600)),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_right),
        onTap: onTap,
      ),
    );
  }
}
