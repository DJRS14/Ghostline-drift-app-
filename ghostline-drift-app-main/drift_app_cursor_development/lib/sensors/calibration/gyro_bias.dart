class GyroBiasResult {
  final double gxBias, gyBias, gzBias;
  final double timestamp;
  const GyroBiasResult({required this.gxBias, required this.gyBias, required this.gzBias, required this.timestamp});
}

GyroBiasResult estimateGyroBias(List<({double gx, double gy, double gz})> samples, double timestamp) {
  if (samples.isEmpty) return GyroBiasResult(gxBias: 0, gyBias: 0, gzBias: 0, timestamp: timestamp);
  double sx = 0, sy = 0, sz = 0;
  for (final s in samples) {
    sx += s.gx;
    sy += s.gy;
    sz += s.gz;
  }
  final n = samples.length.toDouble();
  return GyroBiasResult(gxBias: sx / n, gyBias: sy / n, gzBias: sz / n, timestamp: timestamp);
}
