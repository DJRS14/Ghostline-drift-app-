import 'telemetry_sample.dart';

class RunSummary {
  final String runId;
  final DateTime startWallTime;
  final DateTime endWallTime;
  final double durationSeconds;
  final int sampleCount;
  final double maxSpeedMs;
  final double maxAngleRad;
  final double totalScore;
  final double bestComboScore;
  final int totalTransitions;
  final double? startLat;
  final double? startLon;
  final String? exportedByUsername;

  const RunSummary({
    required this.runId,
    required this.startWallTime,
    required this.endWallTime,
    required this.durationSeconds,
    required this.sampleCount,
    required this.maxSpeedMs,
    required this.maxAngleRad,
    required this.totalScore,
    required this.bestComboScore,
    required this.totalTransitions,
    this.startLat,
    this.startLon,
    this.exportedByUsername,
  });

  Map<String, dynamic> toJson() => {
        'runId': runId,
        'startWallTime': startWallTime.toIso8601String(),
        'endWallTime': endWallTime.toIso8601String(),
        'durationSeconds': durationSeconds,
        'sampleCount': sampleCount,
        'maxSpeedMs': maxSpeedMs,
        'maxAngleRad': maxAngleRad,
        'totalScore': totalScore,
        'bestComboScore': bestComboScore,
        'totalTransitions': totalTransitions,
        if (startLat != null) 'startLat': startLat,
        if (startLon != null) 'startLon': startLon,
        if (exportedByUsername != null) 'exportedByUsername': exportedByUsername,
      };

  factory RunSummary.fromJson(Map<String, dynamic> json) => RunSummary(
        runId: json['runId'] as String,
        startWallTime: DateTime.parse(json['startWallTime'] as String),
        endWallTime: DateTime.parse(json['endWallTime'] as String),
        durationSeconds: (json['durationSeconds'] as num).toDouble(),
        sampleCount: json['sampleCount'] as int,
        maxSpeedMs: (json['maxSpeedMs'] as num).toDouble(),
        maxAngleRad: (json['maxAngleRad'] as num).toDouble(),
        totalScore: (json['totalScore'] as num).toDouble(),
        bestComboScore: (json['bestComboScore'] as num).toDouble(),
        totalTransitions: json['totalTransitions'] as int,
        startLat: (json['startLat'] as num?)?.toDouble(),
        startLon: (json['startLon'] as num?)?.toDouble(),
        exportedByUsername: json['exportedByUsername'] as String?,
      );
}

class Run {
  final RunSummary summary;
  final List<TelemetrySample> samples;
  const Run({required this.summary, required this.samples});
}
