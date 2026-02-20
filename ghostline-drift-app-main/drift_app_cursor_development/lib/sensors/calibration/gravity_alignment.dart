import 'dart:math' as math;

class GravityAlignmentResult {
  final double gx, gy, gz;
  final double pitchRad, rollRad;
  final double timestamp;
  const GravityAlignmentResult({required this.gx, required this.gy, required this.gz, required this.pitchRad, required this.rollRad, required this.timestamp});
}

GravityAlignmentResult computeGravityAlignment(List<({double ax, double ay, double az})> samples, double timestamp) {
  if (samples.isEmpty) return GravityAlignmentResult(gx: 0, gy: 0, gz: 0, pitchRad: 0, rollRad: 0, timestamp: timestamp);
  double sx = 0, sy = 0, sz = 0;
  for (final s in samples) {
    sx += s.ax;
    sy += s.ay;
    sz += s.az;
  }
  final n = samples.length.toDouble();
  sx /= n;
  sy /= n;
  sz /= n;
  final norm = math.sqrt(sx * sx + sy * sy + sz * sz);
  if (norm < 1e-6) return GravityAlignmentResult(gx: 0, gy: 0, gz: 0, pitchRad: 0, rollRad: 0, timestamp: timestamp);
  final gx = sx / norm, gy = sy / norm, gz = sz / norm;
  final pitchRad = math.atan2(gy, math.sqrt(gx * gx + gz * gz));
  final rollRad = math.atan2(-gx, gz);
  return GravityAlignmentResult(gx: gx, gy: gy, gz: gz, pitchRad: pitchRad, rollRad: rollRad, timestamp: timestamp);
}
