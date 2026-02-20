import 'dart:async';
import '../core/models/run.dart';
import '../core/models/telemetry_sample.dart';
import 'timeline_interpolator.dart';

class ReplayController {
  Run? _run;
  double _positionSec = 0;
  bool _playing = false;
  double _playbackSpeed = 1.0;
  Timer? _timer;
  final _positionController = StreamController<double>.broadcast();
  final _sampleController = StreamController<TelemetrySample>.broadcast();

  Run? get run => _run;
  double get positionSec => _positionSec;
  bool get playing => _playing;
  double get durationSec => _run?.samples.isNotEmpty == true ? _run!.samples.last.t : 0;

  Stream<double> get positionStream => _positionController.stream;
  Stream<TelemetrySample> get sampleStream => _sampleController.stream;

  void loadRun(Run run) {
    stop();
    _run = run;
    _positionSec = 0;
    _positionController.add(_positionSec);
    _emitSample();
  }

  void seek(double t) {
    if (_run == null) return;
    _positionSec = t.clamp(0.0, durationSec);
    _positionController.add(_positionSec);
    _emitSample();
  }

  void play() {
    if (_run == null || _positionSec >= durationSec) return;
    _playing = true;
    const step = 0.05;
    _timer = Timer.periodic(Duration(milliseconds: (step * 1000 / _playbackSpeed).round()), (_) {
      if (_run == null || !_playing) return;
      _positionSec += step * _playbackSpeed;
      if (_positionSec >= durationSec) {
        _positionSec = durationSec;
        _playing = false;
        _timer?.cancel();
      }
      _positionController.add(_positionSec);
      _emitSample();
    });
  }

  void pause() {
    _playing = false;
    _timer?.cancel();
    _timer = null;
  }

  void _emitSample() {
    if (_run == null || _run!.samples.isEmpty) return;
    _sampleController.add(interpolateAt(_run!.samples, _positionSec));
  }

  TelemetrySample? get currentSample {
    if (_run == null || _run!.samples.isEmpty) return null;
    return interpolateAt(_run!.samples, _positionSec);
  }

  void stop() {
    pause();
    _run = null;
    _positionSec = 0;
  }

  void dispose() {
    stop();
    _positionController.close();
    _sampleController.close();
  }
}
