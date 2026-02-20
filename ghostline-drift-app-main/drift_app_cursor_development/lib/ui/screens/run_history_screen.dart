import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import '../../core/models/run.dart';
import '../../storage/run_repository.dart';
import '../../export/glcrun_exporter.dart';
import 'run_detail_screen.dart';

class RunHistoryScreen extends StatefulWidget {
  const RunHistoryScreen({super.key});

  @override
  State<RunHistoryScreen> createState() => _RunHistoryScreenState();
}

class _RunHistoryScreenState extends State<RunHistoryScreen> {
  final RunRepository _repo = RunRepository();
  List<RunSummary> _runs = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final list = await _repo.listRuns();
    setState(() {
      _runs = list;
      _loading = false;
    });
  }

  Future<void> _export(RunSummary s) async {
    final run = await _repo.getRun(s.runId);
    if (run == null) return;
    final dir = (await getApplicationDocumentsDirectory()).path;
    final file = await exportRunToGlcRun(run, getExportDirectory: () => dir);
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Exported: ${file.path}')));
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    return Scaffold(
      appBar: AppBar(title: const Text('Run History')),
      body: _runs.isEmpty
          ? const Center(child: Text('No runs yet. Record from Telemetry.'))
          : ListView.builder(
              itemCount: _runs.length,
              itemBuilder: (context, i) {
                final r = _runs[i];
                return ListTile(
                  title: Text('${r.startWallTime.toIso8601String().substring(0, 19)} · ${r.durationSeconds.toStringAsFixed(0)}s'),
                  subtitle: Text('Score: ${r.totalScore.toStringAsFixed(0)} · ${r.sampleCount} samples'),
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      IconButton(icon: const Icon(Icons.upload), onPressed: () => _export(r)),
                      IconButton(icon: const Icon(Icons.play_circle), onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => RunDetailScreen(runId: r.runId)))),
                    ],
                  ),
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => RunDetailScreen(runId: r.runId))),
                );
              },
            ),
    );
  }
}
