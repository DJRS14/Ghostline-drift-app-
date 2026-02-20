import 'package:flutter/material.dart';
import '../../core/models/telemetry_sample.dart';
import '../../core/math/angle_utils.dart';

class TelemetryHud extends StatelessWidget {
  final TelemetrySample sample;

  const TelemetryHud({super.key, required this.sample});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.all(16),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Speed: ${msToMph(sample.speed).toStringAsFixed(1)} mph', style: const TextStyle(fontSize: 18)),
            Text('Drift angle: ${radToDeg(sample.driftAngle).toStringAsFixed(1)}°', style: const TextStyle(fontSize: 18)),
            if (sample.confidence != null) Text('Confidence: ${sample.confidence!.toStringAsFixed(0)}%', style: const TextStyle(fontSize: 14)),
          ],
        ),
      ),
    );
  }
}
