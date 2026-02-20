import 'dart:async';
import 'package:sensors_plus/sensors_plus.dart';

class ImuSample {
  final double timestamp;
  final double ax, ay, az;
  final double gx, gy, gz;
  const ImuSample({required this.timestamp, required this.ax, required this.ay, required this.az, required this.gx, required this.gy, required this.gz});
}

class ImuStream {
  StreamSubscription<AccelerometerEvent>? _accSub;
  StreamSubscription<GyroscopeEvent>? _gyroSub;
  final _controller = StreamController<ImuSample>.broadcast();

  Stream<ImuSample> get stream => _controller.stream;

  void start() {
    double? lastAx, lastAy, lastAz;
    _accSub = accelerometerEventStream().listen((e) {
      lastAx = e.x.toDouble();
      lastAy = e.y.toDouble();
      lastAz = e.z.toDouble();
    });
    _gyroSub = gyroscopeEventStream().listen((e) {
      final t = DateTime.now().millisecondsSinceEpoch / 1000.0;
      _controller.add(ImuSample(timestamp: t, ax: lastAx ?? 0, ay: lastAy ?? 0, az: lastAz ?? 0, gx: e.x.toDouble(), gy: e.y.toDouble(), gz: e.z.toDouble()));
    });
  }

  void stop() {
    _accSub?.cancel();
    _gyroSub?.cancel();
    _accSub = null;
    _gyroSub = null;
  }

  void dispose() {
    stop();
    _controller.close();
  }
}
