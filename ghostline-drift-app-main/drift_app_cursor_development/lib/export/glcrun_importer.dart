import 'dart:convert';
import 'dart:io';
import 'package:archive/archive.dart';
import '../core/models/run.dart';
import '../core/models/telemetry_sample.dart';

class GlcRunImportResult {
  final Run run;
  final String? exportedByUsername;
  const GlcRunImportResult({required this.run, this.exportedByUsername});
}

Future<GlcRunImportResult?> importGlcRun(File file) async {
  try {
    final bytes = await file.readAsBytes();
    final archive = ZipDecoder().decodeBytes(bytes);
    if (archive.isEmpty) return null;
    ArchiveFile? metaFile, teleFile;
    for (final f in archive) {
      if (f.name == 'metadata.json') metaFile = f;
      if (f.name == 'telemetry.json') teleFile = f;
    }
    if (metaFile == null || teleFile == null) return null;
    final meta = jsonDecode(utf8.decode(metaFile.content as List<int>)) as Map<String, dynamic>;
    final teleList = jsonDecode(utf8.decode(teleFile.content as List<int>)) as List<dynamic>;
    final samples = teleList.map((e) => TelemetrySample.fromJson(Map<String, dynamic>.from(e as Map))).toList();
    final runId = meta['runId'] as String? ?? '';
    final startWall = DateTime.tryParse(meta['startWallTime'] as String? ?? '') ?? DateTime.now();
    final endWall = DateTime.tryParse(meta['endWallTime'] as String? ?? '') ?? DateTime.now();
    final summary = RunSummary(
      runId: runId,
      startWallTime: startWall,
      endWallTime: endWall,
      durationSeconds: (meta['durationSeconds'] as num?)?.toDouble() ?? 0,
      sampleCount: (meta['sampleCount'] as int?) ?? samples.length,
      maxSpeedMs: (meta['maxSpeedMs'] as num?)?.toDouble() ?? 0,
      maxAngleRad: (meta['maxAngleRad'] as num?)?.toDouble() ?? 0,
      totalScore: (meta['totalScore'] as num?)?.toDouble() ?? 0,
      bestComboScore: (meta['bestComboScore'] as num?)?.toDouble() ?? 0,
      totalTransitions: (meta['totalTransitions'] as int?) ?? 0,
      startLat: (meta['startLat'] as num?)?.toDouble(),
      startLon: (meta['startLon'] as num?)?.toDouble(),
      exportedByUsername: meta['exportedByUsername'] as String?,
    );
    return GlcRunImportResult(run: Run(summary: summary, samples: samples), exportedByUsername: summary.exportedByUsername);
  } catch (_) {
    return null;
  }
}
