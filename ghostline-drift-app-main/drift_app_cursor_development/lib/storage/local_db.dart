import 'dart:convert';
import 'dart:io';
import 'package:path_provider/path_provider.dart';
import 'package:path/path.dart' as path;
import '../core/models/run.dart';
import '../core/models/telemetry_sample.dart';

class LocalDb {
  static const String _runsDirName = 'runs';
  static const String _summariesFileName = 'summaries.json';

  Directory? _baseDir;
  Directory? _runsDir;

  Future<Directory> _getBase() async {
    _baseDir ??= await getApplicationDocumentsDirectory();
    return _baseDir!;
  }

  Future<Directory> _getRunsDir() async {
    final base = await _getBase();
    _runsDir ??= Directory(path.join(base.path, _runsDirName));
    if (!await _runsDir!.exists()) await _runsDir!.create(recursive: true);
    return _runsDir!;
  }

  Future<File> _summariesFile() async {
    final base = await _getBase();
    return File(path.join(base.path, _summariesFileName));
  }

  Future<Map<String, RunSummary>> loadSummaries() async {
    final f = await _summariesFile();
    if (!await f.exists()) return {};
    try {
      final list = jsonDecode(await f.readAsString()) as List<dynamic>?;
      if (list == null) return {};
      final map = <String, RunSummary>{};
      for (final e in list) {
        final s = RunSummary.fromJson(Map<String, dynamic>.from(e as Map));
        map[s.runId] = s;
      }
      return map;
    } catch (_) {
      return {};
    }
  }

  Future<void> saveSummaries(Map<String, RunSummary> summaries) async {
    final list = summaries.values.map((s) => s.toJson()).toList();
    final f = await _summariesFile();
    await f.writeAsString(const JsonEncoder.withIndent('  ').convert(list));
  }

  Future<File> _runSamplesFile(String runId) async {
    final dir = await _getRunsDir();
    return File(path.join(dir.path, '$runId.json'));
  }

  Future<void> saveRunSamples(String runId, List<TelemetrySample> samples) async {
    final list = samples.map((s) => s.toJson()).toList();
    final f = await _runSamplesFile(runId);
    await f.writeAsString(const JsonEncoder.withIndent('  ').convert(list));
  }

  Future<List<TelemetrySample>> loadRunSamples(String runId) async {
    final f = await _runSamplesFile(runId);
    if (!await f.exists()) return [];
    try {
      final list = jsonDecode(await f.readAsString()) as List<dynamic>?;
      if (list == null) return [];
      return list.map((e) => TelemetrySample.fromJson(Map<String, dynamic>.from(e as Map))).toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> deleteRun(String runId) async {
    final f = await _runSamplesFile(runId);
    if (await f.exists()) await f.delete();
  }
}
