# Dartify

Turn the JSON in the active editor into Dart models: a class, a field enum, value enums, list sorting, and — when you ask for it — Flutter create/edit forms with a screen state and a view.

![Dartify](https://github.com/ymrabti/vscode-dartify/blob/master/assets/dartify_02.jpg?raw=true)

Open a JSON file in a Flutter workspace, run **DARTIFY: Generate classes** (`Ctrl+Shift+Alt+T`), name the root class, then answer the two prompts. The command is also in the context menu of a JSON editor and of `.json` files in the Explorer. Progress and errors show up in the **Dartify** output channel (**View → Output**).

## Settings

Each setting defaults to the prompt-based behavior described below. Change them in **Settings → Extensions → Dartify** or in `settings.json`:

| Setting | Values | Default | Effect |
| --- | --- | --- | --- |
| `dartify.defaultClassName` | string | `DartifyGeneratedCode` | Prefills the entry class name input box. |
| `dartify.formsMode` | `prompt` \| `models` \| `forms` | `prompt` | `prompt` asks about Pharmagest forms; `models` and `forms` skip the prompt (No Thanks / Yes Please). |
| `dartify.separateFiles` | `prompt` \| `single` \| `separate` | `prompt` | `prompt` asks about separate files; `single` replaces the editor buffer; `separate` writes files next to the JSON (still requires a JSON document). |
| `dartify.outputChannel` | `show` \| `focus` \| `hidden` | `show` | Reveals the **Dartify** channel without taking focus (`show`), takes focus (`focus`), or keeps it hidden (`hidden`). |

## What you get

| Prompt | Files |
| --- | --- |
| Separate files: **No Thanks** | One buffer, replacing the selection or the whole document: classes, enums, extensions, and the form files when Pharmagest forms are on. |
| Separate files: **Yes Please** | Next to the JSON, named from its basename: `classes.dart`, `enums.dart`, `extensions.dart`, `export.dart`. Forms also write `states.dart` and `views.dart`. |

Separate files require the active document to be JSON. The first workspace `pubspec.yaml` supplies the package name used in `package:<name>/lib.dart`.

Answer **No Thanks** to **Generate Pharmagest forms** (the default) for **Models** mode: classes, field enums, value enums, `copyWith`, JSON, equality, and `toString` with no Pharmagest, `faker`, or `power_geojson` imports. A model file only imports `package:flutter/foundation.dart` for `listEquals` and `package:flutter/material.dart` for `TimeOfDay` when those types are used.

Answer **Yes Please** for **Forms** mode: the root class extends `PharmagestAbstractModel` and the widgets, reducers, and translations come from that app stack (`form_plus`, `flutter_form_builder`, `power_geojson`, `faker`, and the symbols in `lib.dart`). `random()`, `toMap` / `fromMap`, and `searchFields()` belong to Forms mode.

## The rules

Parsing lives in `src/get_infos.js`. Emission lives in `src/dartiding/`. A sample value decides the type; the key decides the name, nullability, and sort mark.

### Names

| JSON key | Dart field | Wire name in `toJson` / `fromJson` |
| --- | --- | --- |
| `name` | `name` | `"name"` |
| `hired_at` | `hiredAt` | `"hired_at"` |
| `_nickname` | `nickname` | `"_nickname"` |
| `nom$` | `nom` | `"nom$"` |
| nested `profile` | class `Profile` | — |

Field names split on `_` and other punctuation, then camelCase the pieces (`hired_at` → `hiredAt`). Class names split on `_`, `$`, and other punctuation, then PascalCase the pieces (`ob_person` → `ObPerson`). A leading symbol or digit is dropped. Fields are emitted in JSON key order.

The enum member name is a legal Dart identifier. `toJson` / `fromJson` use the original JSON key (`wireName`) as a string literal, so `_nickname` and `nom$` round-trip. A nested class whose key collides with an already emitted class gets a numeric suffix (`Profile2`).

### Types

| Sample value | Dart type |
| --- | --- |
| `"Ada"` | `String` |
| `"2024-01-01"` or an ISO date/datetime | `DateTime` |
| `"09:30"` (`HH:mm`) | `TimeOfDay` |
| `22` | `int` |
| `9.5` | `double` |
| `true` | `bool` |
| `{ "city": "Rabat" }` | a new class named from the key |
| `["a", "b", "a"]` | a value enum, e.g. `List<UserTagsEnum>` |
| `["x", "y"]` (many distinct strings) | `List<String>` (type of the first element) |
| `[1, "two"]` | `List<dynamic>` with a warning in the channel |
| `[]` | `List<dynamic>` |
| `null` | `dynamic?` |

`1.0` is an `int`, because the check is “this number is a whole number”. Only an ISO date or datetime (`YYYY-MM-DD` with an optional time) is a `DateTime`. Nested objects with the same parameter list (names and types only) reuse one class. A list whose elements are a handful (2–10) of distinct strings emits an enhanced `enum` with a `wireName` and `fromWire` helper.

### Nullability

Fields are required and non-nullable unless a key **starts with `_`** or its sample value is `null`. A leading underscore marks optional: the field name drops it, the wire name keeps it, the type gains `?`, the constructor drops `required`, and `toJson` omits the entry when the value is null. A `null` sample becomes `dynamic?`.

```json
{ "_nickname": "A", "name": "Ada" }
```

```dart
final String? nickname;
final String name;
```

### The `$` mark

A key that **ends with `$`** is flagged sortable and searchable. `sorty` only emits comparators for `$` fields, and `searchFields()` (Forms mode, root class) lists only `$` marked built-in fields.

### Each class

Every class is emitted with `final` fields and:

- a constructor
- `copyWith` (nullable fields use a private sentinel so `null` can be written)
- `toJson` / `fromJson`, keyed by the literal wire name
- `toString` (`toJson().toString()` in Models mode; `PowerJSON` in Forms mode)
- `==` (`listEquals` for lists)
- `hashCode` via `Object.hashAll` (every field counts)

Forms mode adds `random()` (`faker` for names, emails, images, urls, passwords; `null` for optional fields), `toMap` / `fromMap`, and `searchFields()`. The original JSON is left in a block comment above the classes. The root class is printed first, then nested classes.

`fromJson` for scalars:

| Type | Required | Optional |
| --- | --- | --- |
| `String`, `bool` | `as String` / `as bool` | `as String?` / `as bool?` |
| `int`, `double` | `int.parse` / `double.parse` on the stringified value | `tryParse` |
| `DateTime` | `DateTime.parse` | `DateTime.tryParse` |
| `TimeOfDay` | `TimeOfDay(hour: int.parse(...), minute: int.parse(...))` from `HH:mm` | `null` when the entry is null, otherwise the same parser |
| nested class | `Profile.fromJson(json[...] as Map<String, Object?>)` | `null` when the entry is null |
| value enum | `EnumName.fromWire(...)` | `null` when the entry is null |
| `List<T>` | `.map` over the list | empty list when the entry is null |

`fromMap` uses the same parsers as `fromJson`; only the map keys differ (form field names).

### Enums and list sorting

Each class gets `${ClassName}Enum` with one member per field, plus `none`. String lists with a small set of distinct values also get a value enum (for example `UserTagsEnum`) with a `wireName` and `fromWire`.

`extension UserSort on List<User>` adds `sorty(UserEnum caseField, {bool desc = false})`. It returns a new list (the receiver is not mutated). Only `$` marked built-in fields get comparators: `compareTo` for strings and dates, `hour * 60 + minute` for `TimeOfDay`, subtraction for numbers, and `0`/`1` for bools.

### Forms, state, and views

Answer **Yes Please** to **Generate Pharmagest forms** and, for every class, Dartify also emits:

| Piece | Role |
| --- | --- |
| `toMap` / `fromMap` | Form values. `int` and `double` are stringified on the way out; `fromMap` parses with the same helpers as `fromJson`. |
| Root `searchFields()` | `$` marked built-in field names, each wrapped as `'$field'`. |
| `${Class}EnumX` | `labelTranslation` and `hintTranslation` via `translate(AppTranslation.<field>)`. |
| `${Class}FormCreation` / `${Class}FormEdition` | `FormBuilder` screens. Create submits `fromMap`. Edit submits `fromMap` and passes `widget.initial.id`. |
| `${Class}_Views` | `StoreBuilder<AppState>` wrappers that dispatch add and update actions. |
| `ScreenState${Class}` | List, sort field, sort direction, `initState` (25 `random()` rows), `emptyState`, and a reducer. |

The root constructor gains `required super.id` only when the JSON has no `id`. When synthetic, `fromJson` reads `json['id'] as String?`.

Form widgets follow the sample:

| Sample | Widget |
| --- | --- |
| text | `FormPlusTextField` |
| date or time | `FormPlusDateTimeField` (`InputType.date`, `.time`, or `.both`) |
| int / double | `FormPlusNumericField<int>` / `<double>` |
| bool | `FormPlusCheckbox` |
| object or list | `FormPlusSearchableDropdown`, filled with `random()` rows |

Dropdowns for objects and lists get `dropdownBuilder`, `itemAsString`, and ten generated items; value-enum dropdowns use the enum's `values`. Email, URL, and phone samples stay `String`; they only change which `faker` helper `random()` calls. The phone widget is present in source and commented out.

## A model, as emitted

Input:

```json
{
    "name": "Ada",
    "_nickname": "A",
    "age": 22,
    "tags": ["a", "b"],
    "profile": { "city": "Rabat" }
}
```

Root class name `User`, Models mode (forms off). The templates do not run `dart format`. This is the same model, spaced so it can be read:

```dart
import 'package:flutter/foundation.dart' show listEquals;

const Object _dartifyUnset = Object();

class User {
  final String name;
  final String? nickname;
  final int age;
  final List<UserTagsEnum> tags;
  final Profile profile;

  User({
    required this.name,
    this.nickname,
    required this.age,
    required this.tags,
    required this.profile,
  });

  User copyWith({
    String? name,
    Object? nickname = _dartifyUnset,
    int? age,
    List<UserTagsEnum>? tags,
    Profile? profile,
  }) {
    return User(
      name: name ?? this.name,
      nickname: identical(nickname, _dartifyUnset) ? this.nickname : nickname as String?,
      age: age ?? this.age,
      tags: tags ?? this.tags,
      profile: profile ?? this.profile,
    );
  }

  Map<String, Object?> toJson() {
    return <String, Object?>{
      'name': name,
      if (nickname != null) '_nickname': nickname,
      'age': age,
      'tags': tags.map<String>((e) => e.wireName).toList(),
      'profile': profile.toJson(),
    };
  }

  factory User.fromJson(Map<String, Object?> json) {
    return User(
      name: json['name'] as String,
      nickname: json['_nickname'] as String?,
      age: int.parse('${json['age']}'),
      tags: (json['tags'] as List<dynamic>)
          .map<UserTagsEnum>((dynamic data) => UserTagsEnum.fromWire(data as String))
          .toList(),
      profile: Profile.fromJson(json['profile'] as Map<String, Object?>),
    );
  }
}

enum UserTagsEnum {
  a('a'),
  b('b');

  const UserTagsEnum(this.wireName);
  final String wireName;

  static UserTagsEnum fromWire(String value) =>
      UserTagsEnum.values.firstWhere((e) => e.wireName == value);
}
```

`Profile` is emitted the same way, with `ProfileEnum`. `copyWith`, `toString`, `==`, and `hashCode` are on every class.

## Where a run is logged

The **Dartify** channel records each file written, an in-editor replace, a cancelled class name, a non-JSON separate-file attempt, and the stack when `JSON.parse` fails. It also logs parsing decisions: wire name versus field name, samples treated as `DateTime` or `TimeOfDay`, empty or heterogeneous lists, reused classes, and class-name collisions. The information and error popups are still there; a failed write skips the success popup.

The plan for tightening these rules and cleaning the generator is [enhance.md](enhance.md).

## Publishing

Pushing a version tag publishes the extension to both Open VSX and the VS Code Marketplace. Open VSX requires the `OVSX_PAT` repository secret. Marketplace publishing uses GitHub OIDC: configure a [Trusted Publishing policy](https://marketplace.visualstudio.com/manage) for publisher `YOUMTINET`, repository `ymrabti/vscode-dartify`, and workflow `publish_open_vsix.yml`, with no environment. When manually retrying a partially failed release, disable **Publish to Open VSX** if that version was already published there.
