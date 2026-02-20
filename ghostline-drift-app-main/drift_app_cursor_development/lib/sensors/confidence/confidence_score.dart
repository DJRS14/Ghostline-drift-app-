class ConfidenceInputs {
  final double gpsAccuracyMeters;
  final double speedMs;
  final double gpsAgeSeconds;
  final double calibrationConfidence;
  final bool hasRecentDropout;

  const ConfidenceInputs({this.gpsAccuracyMeters = 0, this.speedMs = 0, this.gpsAgeSeconds = 0, this.calibrationConfidence = 1.0, this.hasRecentDropout = false});
}

double computeConfidenceScore(ConfidenceInputs inputs) {
  double score = 100.0;
  if (inputs.gpsAccuracyMeters > 0) {
    const best = 5.0, poor = 30.0;
    score -= ((inputs.gpsAccuracyMeters - best) / (poor - best)).clamp(0.0, 1.0) * 25;
  } else {
    score -= 20;
  }
  if (inputs.speedMs < 3) score -= 15;
  if (inputs.gpsAgeSeconds > 2) score -= 20;
  else if (inputs.gpsAgeSeconds > 1) score -= 10;
  score -= (1.0 - inputs.calibrationConfidence) * 20;
  if (inputs.hasRecentDropout) score -= 15;
  return score.clamp(0.0, 100.0);
}
