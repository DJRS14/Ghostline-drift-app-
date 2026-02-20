import 'dart:convert';
import 'dart:io';
import 'package:archive/archive.dart';
import 'package:path/path.dart' as path;
import '../core/models/run.dart';
import 'glcrun_bundle.dart';

Future<File> exportRunToGlcRun(Run run, {String? exportedByUsername, required String Function() getExportDirectory}) async {
  final bundle = GlcRunBundle(run: run, exportedByUsername: exportedByUsername);
  final metaBytes = utf8.encode(jsonEncode(bundle.metadataJson));
  final teleBytes = utf8.encode(bundle.telemetryJson);
  final gpxBytes = utf8.encode(bundle.gpxContent);
  final archive = Archive();
  archive.addFile(ArchiveFile('metadata.json', metaBytes.length, metaBytes));
  archive.addFile(ArchiveFile('telemetry.json', teleBytes.length, teleBytes));
  archive.addFile(ArchiveFile('gps.gpx', gpxBytes.length, gpxBytes));
  final outDir = getExportDirectory();
  final dir = Directory(outDir);
  if (!await dir.exists()) await dir.create(recursive: true);
  final file = File(path.join(outDir, '${run.summary.runId}.glcrun'));
  await file.writeAsBytes(ZipEncoder().encode(archive)!);
  return file;
}
