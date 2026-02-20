import 'dart:io';
import 'package:flutter/material.dart';
import '../../export/glcrun_importer.dart';
import '../../storage/run_repository.dart';
import 'run_detail_screen.dart';

class ImportRunScreen extends StatelessWidget {
  const ImportRunScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Import Run')),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Text('Open a .glcrun file from your device (share sheet or file picker).', textAlign: TextAlign.center),
              const SizedBox(height: 24),
              FilledButton.icon(
                icon: const Icon(Icons.folder_open),
                label: const Text('Pick .glcrun file'),
                onPressed: () => ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Use system share/open-with to open .glcrun; app will handle the file.'))),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

Future<void> importGlcRunFileAndNavigate(BuildContext context, String filePath) async {
  final file = File(filePath);
  if (!await file.exists()) return;
  final result = await importGlcRun(file);
  if (result == null || !context.mounted) return;
  final repo = RunRepository();
  await repo.saveRun(result.run);
  if (!context.mounted) return;
  Navigator.of(context).push(MaterialPageRoute(builder: (_) => RunDetailScreen(runId: result.run.summary.runId)));
  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(result.exportedByUsername != null ? 'Imported run by ${result.exportedByUsername}' : 'Run imported')));
}
