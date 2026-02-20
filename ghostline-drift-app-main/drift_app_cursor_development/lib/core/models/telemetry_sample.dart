class TelemetrySample {
  final double t;
  final double speed;
  final double heading;
  final double carYaw;
  final double driftAngle;
  final double latG;
  final double longG;
  final double yawRate;
  final double jerkLat;
  final double jerkYaw;
  final double? latitude;
  final double? longitude;
  final double? altitude;
  final double? confidence;

  const TelemetrySample({
    required this.t,
    required this.speed,
    required this.heading,
    required this.carYaw,
    required this.driftAngle,
    required this.latG,
    required this.longG,
    required this.yawRate,
    required this.jerkLat,
    required this.jerkYaw,
    this.latitude,
    this.longitude,
    this.altitude,
    this.confidence,
  });

  Map<String, dynamic> toJson() => {
        't': t,
        'speed': speed,
        'heading': heading,
        'carYaw': carYaw,
        'driftAngle': driftAngle,
        'latG': latG,
        'longG': longG,
        'yawRate': yawRate,
        'jerkLat': jerkLat,
        'jerkYaw': jerkYaw,
        if (latitude != null) 'latitude': latitude,
        if (longitude != null) 'longitude': longitude,
        if (altitude != null) 'altitude': altitude,
        if (confidence != null) 'confidence': confidence,
      };

  factory TelemetrySample.fromJson(Map<String, dynamic> json) => TelemetrySample(
        t: (json['t'] as num).toDouble(),
        speed: (json['speed'] as num?)?.toDouble() ?? 0,
        heading: (json['heading'] as num?)?.toDouble() ?? 0,
        carYaw: (json['carYaw'] as num?)?.toDouble() ?? 0,
        driftAngle: (json['driftAngle'] as num?)?.toDouble() ?? 0,
        latG: (json['latG'] as num?)?.toDouble() ?? 0,
        longG: (json['longG'] as num?)?.toDouble() ?? 0,
        yawRate: (json['yawRate'] as num?)?.toDouble() ?? 0,
        jerkLat: (json['jerkLat'] as num?)?.toDouble() ?? 0,
        jerkYaw: (json['jerkYaw'] as num?)?.toDouble() ?? 0,
        latitude: (json['latitude'] as num?)?.toDouble(),
        longitude: (json['longitude'] as num?)?.toDouble(),
        altitude: (json['altitude'] as num?)?.toDouble(),
        confidence: (json['confidence'] as num?)?.toDouble(),
      );
}
