import 'dart:math' as math;

double wrapAngle(double angleRad) {
  const twoPi = 2 * math.pi;
  double a = angleRad;
  while (a > math.pi) a -= twoPi;
  while (a < -math.pi) a += twoPi;
  return a;
}

double degToRad(double deg) => deg * math.pi / 180;
double radToDeg(double rad) => rad * 180 / math.pi;

double normalize(double value, double min, double max) {
  if (max <= min) return 0;
  return ((value - min) / (max - min)).clamp(0.0, 1.0);
}

double msToMph(double ms) => ms * 2.23694;
double mphToMs(double mph) => mph / 2.23694;
