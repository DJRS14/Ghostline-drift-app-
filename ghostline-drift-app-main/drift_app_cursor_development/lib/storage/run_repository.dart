import '../core/models/run.dart';
import 'local_db.dart';

class RunRepository {
  final LocalDb _db = LocalDb();
  Map<String, RunSummary> _summaries = {};
  bool _loaded = false;

  Future<void> _ensureLoaded() async {
    if (!_loaded) {
      _summaries = await _db.loadSummaries();
      _loaded = true;
    }
  }

  Future<List<RunSummary>> listRuns() async {
    await _ensureLoaded();
    final list = _summaries.values.toList();
    list.sort((a, b) => b.startWallTime.compareTo(a.startWallTime));
    return list;
  }

  Future<Run?> getRun(String runId) async {
    await _ensureLoaded();
    final summary = _summaries[runId];
    if (summary == null) return null;
    final samples = await _db.loadRunSamples(runId);
    return Run(summary: summary, samples: samples);
  }

  Future<void> saveRun(Run run) async {
    await _ensureLoaded();
    _summaries[run.summary.runId] = run.summary;
    await _db.saveSummaries(_summaries);
    await _db.saveRunSamples(run.summary.runId, run.samples);
  }

  Future<void> deleteRun(String runId) async {
    await _ensureLoaded();
    _summaries.remove(runId);
    await _db.saveSummaries(_summaries);
    await _db.deleteRun(runId);
  }

  Future<bool> hasRun(String runId) async {
    await _ensureLoaded();
    return _summaries.containsKey(runId);
  }
}
