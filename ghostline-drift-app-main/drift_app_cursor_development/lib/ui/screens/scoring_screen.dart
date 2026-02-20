import 'package:flutter/material.dart';
import '../../core/math/angle_utils.dart';
import '../../drift/solo_scoring.dart';

class ScoringScreen extends StatelessWidget {
  final SoloScoreResult? result;
  final String runId;

  const ScoringScreen({super.key, this.result, required this.runId});

  @override
  Widget build(BuildContext context) {
    if (result == null) return Scaffold(appBar: AppBar(title: const Text('Scoring')), body: const Center(child: Text('No score data')));
    final r = result!;
    return Scaffold(
      appBar: AppBar(title: const Text('Solo Score')),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          _Row('Total score', r.totalScore.toStringAsFixed(0)),
          _Row('Best combo', r.bestComboScore.toStringAsFixed(0)),
          _Row('Longest drift', '${r.longestDriftTime.toStringAsFixed(1)} s'),
          _Row('Max speed', '${msToMph(r.maxSpeed).toStringAsFixed(1)} mph'),
          _Row('Max angle', '${radToDeg(r.maxAngle).toStringAsFixed(1)}°'),
          _Row('Transitions', '${r.totalTransitions}'),
          const SizedBox(height: 16),
          Text('Run ID: $runId', style: Theme.of(context).textTheme.bodySmall),
        ],
      ),
    );
  }
}

class _Row extends StatelessWidget {
  final String label, value;
  const _Row(this.label, this.value);
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [Text(label), Text(value, style: const TextStyle(fontWeight: FontWeight.bold))]));
}
