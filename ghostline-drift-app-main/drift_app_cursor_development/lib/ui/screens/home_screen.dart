import 'package:flutter/material.dart';
import 'telemetry_screen.dart';
import 'run_history_screen.dart';
import 'import_run_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Drift App')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          ListTile(title: const Text('Telemetry & Record'), subtitle: const Text('Live sensors, calibration, record run'), leading: const Icon(Icons.speed), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const TelemetryScreen()))),
          const Divider(),
          ListTile(title: const Text('Run History'), subtitle: const Text('Saved runs, replay, export'), leading: const Icon(Icons.history), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const RunHistoryScreen()))),
          const Divider(),
          ListTile(title: const Text('Import Run'), subtitle: const Text('Open .glcrun file'), leading: const Icon(Icons.upload_file), onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ImportRunScreen()))),
        ],
      ),
    );
  }
}
