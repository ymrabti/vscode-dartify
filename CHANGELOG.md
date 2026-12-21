# Change Log

All notable changes to the "DARTIFY: JSON to DART data model" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]

## [1.1.1] - 2026-12-21
### Added
- Publish tagged releases to the VS Code Marketplace using GitHub Trusted Publishing.

## [1.1.0] - 2026-12-20
### Fixed
- JSON keys round-trip via `wireName`: `toJson` / `fromJson` use the original key while enum members stay legal Dart identifiers.
- `_` marks optional only; the wire name keeps the underscore.
- `null` sample values produce nullable `dynamic?`.
- Duplicate nested classes compare names and types only; sample values no longer prevent reuse.
- `hashCode` uses `Object.hashAll` so every field counts.
- `TimeOfDay` sorts by `hour * 60 + minute` and decodes from `HH:mm` instead of `DateTime.parse`.
- Only ISO dates/datetimes are treated as `DateTime`.
- Failed file writes are logged and skip the success popup.
- Reading `result` twice no longer flips the class order.
- `sorty` returns a new list; only `$` fields get comparators and `searchFields()` entries.

### Added
- Extension settings (`dartify.defaultClassName`, `dartify.formsMode`, `dartify.separateFiles`, `dartify.outputChannel`), editor and Explorer context menu entries for JSON, a command icon, and an explicit `onCommand` activation event.
- Value enums for small sets of distinct strings in a list, with `wireName` / `fromWire`.
- Heterogeneous lists become `List<dynamic>` with a warning in the Dartify channel.
- Class-name collisions get a numeric suffix (`Profile2`).
- Models mode (forms off) emits SDK/Flutter-only models: no Pharmagest, `faker`, or `power_geojson`; `toString` is plain and `random()` is forms-only.
- `copyWith` uses a private sentinel so nullable fields can be cleared with `null`.
- Field names are camelCase from JSON keys while `wireName` preserves the key; field order follows JSON key order.
- Root synthetic `id` is only added when the JSON has no `id`; `fromJson` reads it as `String?`.
- `fromMap` uses the same parsers as `fromJson`.
- Parsing decision logs in the Dartify channel (wire names, date/time, empty/heterogeneous lists, reused classes, collisions).
- Unit tests for naming, value enums, golden model output, write failures, and pass-1/2 rules.

### Changed
- Forms generation is explicit under the Pharmagest forms prompt; states/views stay with it.
- Shared template helpers (`lines`, header imports) and split views creation/edition templates; removed unused imports, dead `selectFile`, and the hard-coded example path; formatted `src/` and `extension.js`.
- Updated README and tests to reflect the fixed rules.

## [1.0.1] - 2026-02-28
- Fixed a critical bug in the Flutter Forms generation logic that caused incorrect form field types for certain JSON structures.

## [1.0.0]
### Added
- Added comprehensive unit test suite covering core JSON parsing logic, Dart code generators, and utility functions.
- Introduced `npm run test:unit` script for rapid Mocha-based testing.
### Changed
- Ongoing improvements and bug fixes.

`2026-02-27`

## [0.4.4]
### Added
- Advanced generation of Flutter Forms (Creation/Edition).
- Generation of separate or combined Dart files based on user preference.
- Enum and Extensions generation from JSON values.
- Automatic extraction of Flutter project name from `pubspec.yaml` to configure imports.
- View and State class generation for robust state management.
- CopyWith, toJson, fromJson, toString, equals, and hashCode generator algorithm optimized.
- Seamless multi-file generation with auto-linking of imports and models.

### Changed
- Improved nested class handling and null-safety implementation.

## [0.1.0] - Initial release
- Initial capability to convert JSON objects/arrays to Dart data models seamlessly.
