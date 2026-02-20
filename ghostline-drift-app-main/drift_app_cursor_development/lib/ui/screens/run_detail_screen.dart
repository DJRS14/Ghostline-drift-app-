import 'package:flutter/material.dart';
import '../../storage/run_repository.dart';
import '../../replay/replay_controller.dart';
import '../widgets/telemetry_hud.dart';

class RunDetailScreen extends StatefulWidget {
  final String runId;

  const RunDetailScreen({super.key, required this.runId});

  @override
  State<RunDetailScreen> createState() => _RunDetailScreenState();
}

class _RunDetailScreenState extends State<RunDetailScreen> {
  final RunRepository _repo = RunRepository();
  final ReplayController _replay = ReplayController();
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final run = await _repo.getRun(widget.runId);
    if (run == null) {
      setState(() {
        _loading = false;
        _error = 'Run not found';
      });
      return;
    }
    _replay.loadRun(run);
    setState(() => _loading = false);
  }

  @override
  void dispose() {
    _replay.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    if (_error != null) return Scaffold(appBar: AppBar(title: const Text('Run')), body: Center(child: Text(_error!)));
    final run = _replay.run!;
    final duration = _replay.durationSec;
    return Scaffold(
      appBar: AppBar(
        title: Text('Run ${widget.runId.length >= 8 ? widget.runId.substring(0, 8) : widget.runId}'),
        actions: [IconButton(icon: Icon(_replay.playing ? Icons.pause : Icons.play_arrow), onPressed: () { if (_replay.playing) _replay.pause(); else _replay.play(); setState(() {}); })],
      ),
      body: Column(
        children: [
          StreamBuilder<double>(
            stream: _replay.positionStream,
            initialData: _replay.positionSec,
            builder: (context, snap) {
              final pos = snap.data ?? 0;
              return Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text('${pos.toStringAsFixed(1)} / ${duration.toStringAsFixed(1)} s'),
                    Slider(
                      value: duration > 0 ? (pos / duration).clamp(0.0, 1.0) : 0.0,
                      onChanged: duration > 0 ? (v) { _replay.seek(v * duration); setState(() {}); } : null,
                    ),
                  ],
                ),
              );
            },
          ),
          StreamBuilder<dynamic>(
            stream: _replay.sampleStream,
            initialData: _replay.currentSample,
            builder: (context, snap) {
              final sample = snap.data ?? _replay.currentSample;
              if (sample == null) return const SizedBox.shrink();
              return TelemetryHud(sample: sample);
            },
          ),
          if (run.summary.exportedByUsername != null) Padding(padding: const EdgeInsets.all(16), child: Text('Run by: ${run.summary.exportedByUsername}', style: Theme.of(context).textTheme.bodyMedium)),
        ],
      ),
    );
  }
}
