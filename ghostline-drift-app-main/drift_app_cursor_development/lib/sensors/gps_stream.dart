import 'dart:async';
import 'package:geolocator/geolocator.dart';

class GpsSample {
  final double timestamp;
  final double latitude, longitude;
  final double? altitude;
  final double accuracyMeters;
  final double speedMs;
  final double? headingDeg;
  final double? headingAccuracyDeg;

  const GpsSample({required this.timestamp, required this.latitude, required this.longitude, this.altitude, required this.accuracyMeters, required this.speedMs, this.headingDeg, this.headingAccuracyDeg});

  static GpsSample fromPosition(Position p) {
    final t = p.timestamp != null ? p.timestamp!.millisecondsSinceEpoch / 1000.0 : DateTime.now().millisecondsSinceEpoch / 1000.0;
    return GpsSample(
      timestamp: t,
      latitude: p.latitude,
      longitude: p.longitude,
      altitude: p.altitude,
      accuracyMeters: p.accuracy,
      speedMs: p.speed.abs(),
      headingDeg: p.heading >= 0 ? p.heading : null,
      headingAccuracyDeg: p.headingAccuracy >= 0 ? p.headingAccuracy : null,
    );
  }
}

class GpsStream {
  StreamSubscription<Position>? _sub;
  final _controller = StreamController<GpsSample>.broadcast();
  Stream<GpsSample> get stream => _controller.stream;

  Future<bool> checkPermission() async {
    if (!await Geolocator.isLocationServiceEnabled()) return false;
    var p = await Geolocator.checkPermission();
    if (p == LocationPermission.denied) p = await Geolocator.requestPermission();
    return p == LocationPermission.whileInUse || p == LocationPermission.always;
  }

  void start({double distanceFilter = 0}) {
    _sub = Geolocator.getPositionStream(locationSettings: LocationSettings(accuracy: LocationAccuracy.high, distanceFilter: distanceFilter)).listen((p) => _controller.add(GpsSample.fromPosition(p)));
  }

  void stop() {
    _sub?.cancel();
    _sub = null;
  }

  void dispose() {
    stop();
    _controller.close();
  }
}
