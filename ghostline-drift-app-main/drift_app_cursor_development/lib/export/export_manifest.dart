class ExportManifest {
  final Set<String> exportedRunIds;
  final DateTime? lastExportTime;
  const ExportManifest({this.exportedRunIds = const {}, this.lastExportTime});
  bool hasExported(String runId) => exportedRunIds.contains(runId);
  ExportManifest addExported(String runId) => ExportManifest(exportedRunIds: {...exportedRunIds, runId}, lastExportTime: DateTime.now());
  Map<String, dynamic> toJson() => {'exportedRunIds': exportedRunIds.toList(), if (lastExportTime != null) 'lastExportTime': lastExportTime!.toIso8601String()};
  factory ExportManifest.fromJson(Map<String, dynamic> json) => ExportManifest(
        exportedRunIds: (json['exportedRunIds'] as List<dynamic>?)?.map((e) => e as String).toSet() ?? {},
        lastExportTime: json['lastExportTime'] != null ? DateTime.parse(json['lastExportTime'] as String) : null,
      );
}
