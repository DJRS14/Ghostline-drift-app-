import 'dart:async';
import 'package:flutter/material.dart';
import 'package:uuid/uuid.dart';
import '../../core/time/monotonic_clock.dart';
import '../../core/models/run.dart';
import '../../core/models/telemetry_sample.dart';
import '../../sensors/imu_stream.dart';
import '../../sensors/gps_stream.dart';
import '../../sensors/sensor_fusion.dart';
import '../../sensors/calibration/calibration_controller.dart';
import '../../drift/run_state_machine.dart';
import '../../storage/run_repository.dart';
import '../widgets/telemetry_hud.dart';
import 'scoring_screen.dart';

class TelemetryScreen extends StatefulWidget {
  const TelemetryScreen({super.key});

  @override
  State<TelemetryScreen> createState() => _TelemetryScreenState();
}

class _TelemetryScreenState extends State<TelemetryScreen> {
  final ImuStream _imuStream = ImuStream();
  final GpsStream _gpsStream = GpsStream();
  final MonotonicClock _clock = MonotonicClock();
  late final CalibrationController _calibration;
  late final SensorFusion _fusion;
  final RunStateMachine _stateMachine = RunStateMachine();
  final RunRepository _repo = RunRepository();

  StreamSubscription<dynamic>? _fusionSub;
  StreamSubscription<ImuSample>? _imuSub;
  bool _sensorsStarted = false;
  bool _calibrating = false;
  bool _calibrated = false;
  bool _recording = false;
  String _status = 'Start sensors to begin';
  TelemetrySample? _lastSample;

  @override
  void initState() {
    super.initState();
    _calibration = CalibrationController(imuStream: _imuStream, gpsStream: _gpsStream);
    _fusion = SensorFusion(imuStream: _imuStream, gpsStream: _gpsStream, clock: _clock, calibration: _calibration);
  }

  Future<void> _startSensors() async {
    final ok = await _gpsStream.checkPermission();
    if (!ok) {
      setState(() => _status = 'Location permission required');
      return;
    }
    _imuStream.start();
    _gpsStream.start();
    setState(() {
      _sensorsStarted = true;
      _status = 'Sensors on. Calibrate (hold still 2–3s) or start recording.';
    });
  }

  void _startCalibration() {
    _calibration.startStationary();
    setState(() {
      _calibrating = true;
      _status = 'Hold device still for 2–3 seconds...';
    });
    _imuSub = _imuStream.stream.listen((ImuSample s) => _calibration.onImuSample(s));
    Future.delayed(const Duration(milliseconds: 2500), () {
      if (!mounted) return;
      _imuSub?.cancel();
      _imuSub = null;
      _calibration.stopStationary(DateTime.now().millisecondsSinceEpoch / 1000.0);
      setState(() {
        _calibrating = false;
        _calibrated = true;
        _status = 'Calibration done. Start recording when ready.';
      });
    });
  }

  void _startRecording() {
    _clock.start();
    _fusion.start();
    _stateMachine.reset();
    _recording = true;
    _fusionSub = _fusion.stream.listen((sample) {
      if (!mounted) return;
      final wallTime = DateTime.now().millisecondsSinceEpoch / 1000.0;
      _stateMachine.process(sample, wallTime);
      setState(() => _lastSample = sample);
    });
    setState(() => _status = 'Recording... Drive to start run.');
  }

  void _stopRecording() async {
    _fusionSub?.cancel();
    _fusionSub = null;
    _fusion.stop();
    _stateMachine.endRun();
    final result = _stateMachine.lastSoloResult;
    final samples = _stateMachine.samples;
    _recording = false;
    if (samples.isEmpty) {
      setState(() => _status = 'No run recorded.');
      return;
    }
    final runId = const Uuid().v4();
    final startWall = _stateMachine.runStartWallTime != null ? DateTime.fromMillisecondsSinceEpoch((_stateMachine.runStartWallTime! * 1000).round()) : DateTime.now();
    final endWall = DateTime.now();
    double maxSpeed = 0, maxAngle = 0;
    for (final s in samples) {
      if (s.speed > maxSpeed) maxSpeed = s.speed;
      if (s.driftAngle.abs() > maxAngle) maxAngle = s.driftAngle.abs();
    }
    final summary = RunSummary(
      runId: runId,
      startWallTime: startWall,
      endWallTime: endWall,
      durationSeconds: samples.last.t - samples.first.t,
      sampleCount: samples.length,
      maxSpeedMs: maxSpeed,
      maxAngleRad: maxAngle,
      totalScore: result?.totalScore ?? 0,
      bestComboScore: result?.bestComboScore ?? 0,
      totalTransitions: result?.totalTransitions ?? 0,
      startLat: samples.first.latitude,
      startLon: samples.first.longitude,
    );
    await _repo.saveRun(Run(summary: summary, samples: List.from(samples)));
    _stateMachine.reset();
    _clock.reset();
    setState(() {
      _lastSample = null;
      _status = 'Run saved. Id: $runId';
    });
    if (mounted) Navigator.push(context, MaterialPageRoute(builder: (_) => ScoringScreen(result: result, runId: runId)));
  }

  @override
  void dispose() {
    _fusionSub?.cancel();
    _imuSub?.cancel();
    _fusion.dispose();
    _imuStream.dispose();
    _gpsStream.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Telemetry'),
        actions: [TextButton(onPressed: _sensorsStarted && !_calibrating ? (_recording ? _stopRecording : _startRecording) : null, child: Text(_recording ? 'Stop & Save' : 'Record'))],
      ),
      body: SafeArea(
        child: Column(
          children: [
            Padding(padding: const EdgeInsets.all(16), child: Text(_status, style: Theme.of(context).textTheme.bodyMedium)),
            if (!_sensorsStarted) Padding(padding: const EdgeInsets.all(16), child: FilledButton(onPressed: _startSensors, child: const Text('Start sensors'))) else ...[
              if (!_calibrated && !_calibrating) Padding(padding: const EdgeInsets.all(8), child: FilledButton.tonal(onPressed: _startCalibration, child: const Text('Calibrate (2–3s still)'))),
              if (_lastSample != null) TelemetryHud(sample: _lastSample!),
              const Spacer(),
            ],
          ],
        ),
      ),
    );
  }
}
