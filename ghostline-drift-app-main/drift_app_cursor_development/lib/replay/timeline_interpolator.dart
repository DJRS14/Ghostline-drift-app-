import '../core/models/telemetry_sample.dart';

TelemetrySample interpolateAt(List<TelemetrySample> samples, double t) {
  if (samples.isEmpty) {
    return TelemetrySample(t: t, speed: 0, heading: 0, carYaw: 0, driftAngle: 0, latG: 0, longG: 0, yawRate: 0, jerkLat: 0, jerkYaw: 0);
  }
  if (t <= samples.first.t) return samples.first;
  if (t >= samples.last.t) return samples.last;
  int i = 0;
  while (i + 1 < samples.length && samples[i + 1].t <= t) i++;
  final a = samples[i], b = samples[i + 1];
  final dt = b.t - a.t;
  final frac = dt > 0 ? ((t - a.t) / dt).clamp(0.0, 1.0) : 0.0;
  double lerp(double x, double y) => x + (y - x) * frac;
  return TelemetrySample(
    t: t,
    speed: lerp(a.speed, b.speed),
    heading: lerp(a.heading, b.heading),
    carYaw: lerp(a.carYaw, b.carYaw),
    driftAngle: lerp(a.driftAngle, b.driftAngle),
    latG: lerp(a.latG, b.latG),
    longG: lerp(a.longG, b.longG),
    yawRate: lerp(a.yawRate, b.yawRate),
    jerkLat: lerp(a.jerkLat, b.jerkLat),
    jerkYaw: lerp(a.jerkYaw, b.jerkYaw),
    latitude: a.latitude != null && b.latitude != null ? lerp(a.latitude!, b.latitude!) : (a.latitude ?? b.latitude),
    longitude: a.longitude != null && b.longitude != null ? lerp(a.longitude!, b.longitude!) : (a.longitude ?? b.longitude),
    altitude: a.altitude != null && b.altitude != null ? lerp(a.altitude!, b.altitude!) : (a.altitude ?? b.altitude),
    confidence: a.confidence != null && b.confidence != null ? lerp(a.confidence!, b.confidence!) : (a.confidence ?? b.confidence),
  );
}
