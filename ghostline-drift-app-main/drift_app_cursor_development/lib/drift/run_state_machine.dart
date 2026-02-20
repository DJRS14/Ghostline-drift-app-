import '../core/models/telemetry_sample.dart';
import 'drift_detection.dart';
import 'solo_scoring.dart';

class RunStateMachine {
  RunDetectionState _det = initDriftDetection();
  SoloComboState _combo = initSoloScoring();
  double _runStartWallTime = 0;
  final List<TelemetrySample> _samples = [];

  RunState get state => _det.state;
  DriftState get driftState => _det.driftState;
  SoloComboState get comboState => _combo;
  List<TelemetrySample> get samples => List.unmodifiable(_samples);

  void reset() {
    _det = initDriftDetection();
    _combo = initSoloScoring();
    _samples.clear();
  }

  ({RunState state, bool isTransition}) process(TelemetrySample sample, double wallTimeSeconds) {
    final dt = _det.lastSampleTime > 0 ? (sample.t - _det.lastSampleTime).clamp(0.001, 0.2) : 0.02;
    _det.lastSampleTime = sample.t;
    final driftActive = updateDriftActive(sample, _det, dt);
    final isTransition = detectTransition(sample, _det);
    if (_det.state == RunState.idle || _det.state == RunState.armed) {
      if (shouldStartRun(sample, _det, driftActive)) {
        _det.state = RunState.running;
        _det.runStartTime = sample.t;
        _runStartWallTime = wallTimeSeconds;
        _samples.clear();
        _combo = initSoloScoring();
      }
    }
    if (_det.state == RunState.running) {
      _samples.add(sample);
      _combo = updateSoloScoring(sample, _combo, driftActive, dt, isTransition);
      if (shouldEndRun(sample, _det, sample.t)) {
        _det.state = RunState.summary;
        _det.straightMotionStart = null;
      }
    }
    return (state: _det.state, isTransition: isTransition);
  }

  void endRun() {
    if (_det.state == RunState.running) _det.state = RunState.summary;
  }

  double? get runStartWallTime => _det.runStartTime != null ? _runStartWallTime : null;
  double? get runStartT => _det.runStartTime;
  SoloScoreResult? get lastSoloResult => _samples.isEmpty ? null : calculateSoloScoreResult(_combo, _samples);
}
