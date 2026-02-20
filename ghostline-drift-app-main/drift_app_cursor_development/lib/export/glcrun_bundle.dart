import 'dart:convert';
import '../core/models/run.dart';

class GlcRunBundle {
  final Run run;
  final String? exportedByUsername;
  final String formatVersion;

  const GlcRunBundle({required this.run, this.exportedByUsername, this.formatVersion = '1.0'});

  Map<String, dynamic> get metadataJson => {
        'formatVersion': formatVersion,
        'runId': run.summary.runId,
        'startWallTime': run.summary.startWallTime.toIso8601String(),
        'endWallTime': run.summary.endWallTime.toIso8601String(),
        'durationSeconds': run.summary.durationSeconds,
        'sampleCount': run.summary.sampleCount,
        'maxSpeedMs': run.summary.maxSpeedMs,
        'maxAngleRad': run.summary.maxAngleRad,
        'totalScore': run.summary.totalScore,
        'bestComboScore': run.summary.bestComboScore,
        'totalTransitions': run.summary.totalTransitions,
        if (run.summary.startLat != null) 'startLat': run.summary.startLat,
        if (run.summary.startLon != null) 'startLon': run.summary.startLon,
        if (exportedByUsername != null) 'exportedByUsername': exportedByUsername,
      };

  String get telemetryJson => jsonEncode(run.samples.map((s) => s.toJson()).toList());

  String get gpxContent {
    final buf = StringBuffer();
    buf.writeln('<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Drift App"><trk><name>${run.summary.runId}</name><trkseg>');
    for (final s in run.samples) {
      if (s.latitude != null && s.longitude != null) buf.writeln('    <trkpt lat="${s.latitude}" lon="${s.longitude}"></trkpt>');
    }
    buf.writeln('  </trkseg></trk></gpx>');
    return buf.toString();
  }
}
