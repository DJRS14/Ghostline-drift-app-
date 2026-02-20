import '../../core/math/angle_utils.dart';

class ForwardAxisAlignmentResult {
  final double yawOffsetRad;
  final double timestamp;
  const ForwardAxisAlignmentResult({required this.yawOffsetRad, required this.timestamp});
}

ForwardAxisAlignmentResult computeForwardAxisAlignment({
  required double integratedYawStart,
  required double integratedYawEnd,
  required double gpsHeadingDegStart,
  required double gpsHeadingDegEnd,
  double timestamp = 0,
}) {
  final headStart = degToRad(gpsHeadingDegStart);
  final headEnd = degToRad(gpsHeadingDegEnd);
  double avgHead = wrapAngle((headStart + headEnd) / 2);
  double avgYaw = wrapAngle((integratedYawStart + integratedYawEnd) / 2);
  return ForwardAxisAlignmentResult(yawOffsetRad: wrapAngle(avgHead - avgYaw), timestamp: timestamp);
}
