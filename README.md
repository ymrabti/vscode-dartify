# Dartify

Turn the JSON in the active editor into Dart models: a class, a field enum, list sorting, and — when you ask for it — Flutter create/edit forms with a screen state and a view.

![Dartify](https://github.com/ymrabti/vscode-dartify/blob/master/assets/dartify_02.jpg?raw=true)

Open a JSON file in a Flutter workspace, run **DARTIFY: Generate classes** (`Ctrl+Shift+Alt+T`), name the root class, then answer the two prompts. Progress and errors show up in the **Dartify** output channel (**View → Output**).

## What you get

| Prompt | Files |
| --- | --- |
| Separate files: **No Thanks** | One buffer, replacing the selection or the whole document: classes, enums, extensions, and the form files when forms are on. |
| Separate files: **Yes Please** | Next to the JSON, named from its basename: `classes.dart`, `enums.dart`, `extensions.dart`, `export.dart`. Forms also write `states.dart` and `views.dart`. |

Separate files require the active document to be JSON. The first workspace `pubspec.yaml` supplies the package name used in `package:<name>/lib.dart`.

With forms on, the root class extends `PharmagestAbstractModel` and the widgets, reducers, and translations come from that app stack (`form_plus`, `flutter_form_builder`, `power_geojson`, `faker`, and the symbols in `lib.dart`). Without forms, you still get `power_geojson` for `toString` and `faker` inside `random()`.

## The rules

Parsing lives in `src/get_infos.js`. Emission lives in `src/dartiding/`. A sample value decides the type; the key decides the name, nullability, and sort mark.

### Names

| JSON key | Dart field | Wire name in `toJson` / `fromJson` |
| --- | --- | --- |
| `name` | `name` | `UserEnum.name.name` → `"name"` |
| `hired_at` | `hired_at` | `"hired_at"` |
| `_nickname` | `nickname` | `"nickname"` |
| `nom$` | `nom` | `"nom"` |
| nested `profile` | class `Profile` | — |

Field names keep `_`. Class names split on `_`, `$`, and other punctuation, then PascalCase the pieces (`ob_person` → `ObPerson`). A leading symbol or digit is dropped. Fields are emitted longest name first.

The enum member name is the JSON key the model reads and writes. A leading `_` and a trailing `$` do not survive into that name, so those keys do not round-trip. See [enhance.md](enhance.md).

### Types

| Sample value | Dart type |
| --- | --- |
| `"Ada"` | `String` |
| `"2024-01-01"` or an ISO datetime | `DateTime` |
| `"09:30"` or `"9:30 AM"` | `TimeOfDay` |
| `22` | `int` |
| `9.5` | `double` |
| `true` | `bool` |
| `{ "city": "Rabat" }` | a new class named from the key |
| `["a", "b"]` | `List<String>` (type of the first element) |
| `[]` | `List<dynamic>` |
| `null` | `dynamic` |

`1.0` is an `int`, because the check is “this number is a whole number”. A date is anything `Date.parse` accepts. Nested objects with the same parameter list reuse one class. Two objects that differ only by a sample value stay two classes, because the sample is part of that comparison.

### Nullability

Fields are required and non-nullable. A key that **starts with `_`** is optional: the underscore is removed, the type gains `?`, the constructor drops `required`, and `toJson` omits the entry when the value is null.

```json
{ "_nickname": "A", "name": "Ada" }
```

```dart
final String? nickname;
final String name;
```

### The `$` mark

A key that **ends with `$`** is flagged sortable and searchable. The flag is a comment on the sort branch today. `searchFields()`, when forms are on, lists every built-in field on the root class.

### Each class

Every class is emitted with `final` fields and:

- a constructor
- `copyWith`
- `toJson` / `fromJson`, keyed by `${ClassName}Enum`
- `random()` (`faker` for names, emails, images, urls, passwords; `null` for optional fields)
- `toString` via `PowerJSON(toJson()).toText()`
- `==` (`listEquals` for lists)
- `hashCode` via `Object.hash` (the first 19 fields)

The original JSON is left in a block comment above the classes. Nested classes are printed before the class that contains them.

`fromJson` for scalars:

| Type | Required | Optional |
| --- | --- | --- |
| `String`, `bool` | `as String` / `as bool` | `as String?` / `as bool?` |
| `int`, `double` | `int.parse` / `double.parse` on the stringified value | `tryParse` |
| `DateTime` | `DateTime.parse` | `DateTime.tryParse` |
| `TimeOfDay` | `TimeOfDay.fromDateTime(DateTime.parse(...))` | a null-checking closure around `tryParse` |
| nested class | `Profile.fromJson(json[...] as Map<String, Object?>)` | `null` when the entry is null |
| `List<T>` | `.map` over the list | empty list when the entry is null |

### Enums and list sorting

Each class gets `${ClassName}Enum` with one member per field, plus `none`.

`extension UserSort on List<User>` adds `sorty(UserEnum caseField, {bool desc = false})`. Built-in fields compare with `compareTo`, numeric subtraction, or a bool mapped to `0`/`1`. Nested fields get an empty branch and fall through to `0`. The method sorts the list in place and returns it.

### Forms, state, and views

Answer **Yes Please** to **Generate Flutter Forms** and, for every class, Dartify also emits:

| Piece | Role |
| --- | --- |
| `toMap` / `fromMap` | Form values. `int` and `double` are stringified on the way out. |
| Root `searchFields()` | Built-in field names, each wrapped as `'$field'`. |
| `${Class}EnumX` | `labelTranslation` and `hintTranslation` via `translate(AppTranslation.<field>)`. |
| `${Class}FormCreation` / `${Class}FormEdition` | `FormBuilder` screens. Create submits `fromMap`. Edit submits `fromMap` and passes `widget.initial.id`. |
| `${Class}_Views` | `StoreBuilder<AppState>` wrappers that dispatch add and update actions. |
| `ScreenState${Class}` | List, sort field, sort direction, `initState` (25 `random()` rows), `emptyState`, and a reducer. |

The root constructor gains `required super.id`. That `id` is not read from your JSON.

Form widgets follow the sample:

| Sample | Widget |
| --- | --- |
| text | `FormPlusTextField` |
| date or time | `FormPlusDateTimeField` (`InputType.date`, `.time`, or `.both`) |
| int / double | `FormPlusNumericField<int>` / `<double>` |
| bool | `FormPlusCheckbox` |
| object or list | `FormPlusSearchableDropdown`, filled with `random()` rows |

Dropdowns for objects and lists get `dropdownBuilder`, `itemAsString`, and ten generated items. Email, URL, and phone samples stay `String`; they only change which `faker` helper `random()` calls. The phone widget is present in source and commented out.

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

Root class name `User`, forms off. The templates do not run `dart format`. This is the same model, spaced so it can be read:

```dart
class User {
  final String? nickname;
  final Profile profile;
  final List<String> tags;
  final String name;
  final int age;

  User({
    this.nickname,
    required this.profile,
    required this.tags,
    required this.name,
    required this.age,
  });

  Map<String, Object?> toJson() {
    return <String, Object?>{
      if (nickname != null) UserEnum.nickname.name: nickname,
      UserEnum.profile.name: profile.toJson(),
      UserEnum.tags.name: tags,
      UserEnum.name.name: name,
      UserEnum.age.name: age,
    };
  }

  factory User.fromJson(Map<String, Object?> json) {
    return User(
      nickname: json[UserEnum.nickname.name] as String?,
      profile: Profile.fromJson(json[UserEnum.profile.name] as Map<String, Object?>),
      tags: (json[UserEnum.tags.name] as List<Object?>)
          .map((Object? el) => el as String)
          .toList(),
      name: json[UserEnum.name.name] as String,
      age: int.parse('${json[UserEnum.age.name]}'),
    );
  }
}

enum UserEnum { nickname, profile, tags, name, age, none }
```

`Profile` is emitted the same way, with `ProfileEnum`. `copyWith`, `random`, `toString`, `==`, and `hashCode` are on every class.

## Where a run is logged

The **Dartify** channel records each file written, an in-editor replace, a cancelled class name, a non-JSON separate-file attempt, and the stack when `JSON.parse` fails. The information and error popups are still there.

The plan for tightening these rules and cleaning the generator is [enhance.md](enhance.md).
