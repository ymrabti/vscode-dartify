const assert = require('assert');
const fs = require('fs');
const path = require('path');
const JsonToDartClassInfo = require('../../src/get_infos');
const { generateClasses } = require('../../src/dartiding');

suite('generateClasses Test Suite', () => {
    test('Should generate a basic Dart class', () => {
        const json = {
            "title": "testing",
            "count": 5
        };
        const info = new JsonToDartClassInfo(json, 'BasicClass').result;
        
        const data = {
            classInfo: info,
            genForms: 'No',
            jsonWild: json,
            basename: 'basic',
            projectName: 'my_project',
            useSeparate: false
        };

        const result = generateClasses(data);

        assert.ok(result.includes('class BasicClass'), 'Missing class structure');
        assert.ok(result.includes('final String title;'), 'Missing title field');
        assert.ok(result.includes('final int count;'), 'Missing count field');
        
        // Check for general methods
        assert.ok(result.includes('BasicClass copyWith({'), 'Missing copyWith');
        assert.ok(result.includes('Map<String,Object?> toJson()') || result.includes('Map<String, Object?> toJson()'), 'Missing toJson');
        assert.ok(result.includes('factory BasicClass.fromJson(Map<String , Object?> json)') || result.includes('factory BasicClass.fromJson(Map<String, Object?> json)'), 'Missing fromJson');
    });

    test('Should generate multiple classes for nested structures', () => {
        const json = {
            "name": "tester",
            "metadata": {
                "version": 1.0,
                "created": "2024-01-01"
            }
        };
        const info = new JsonToDartClassInfo(json, 'ComplexClass').result;
        
        const data = {
            classInfo: info,
            genForms: 'No',
            jsonWild: json,
            basename: 'complex',
            projectName: 'my_project',
            useSeparate: false
        };

        const result = generateClasses(data);
        assert.ok(result.includes('class ComplexClass'));
        assert.ok(result.includes('class Metadata'));
        assert.ok(result.includes('final Metadata metadata;'), 'Missing metadata inner field');
    });

    test('hashCode uses Object.hashAll for all fields', () => {
        const json = { "a": 1, "b": 2, "c": 3, "d": 4 };
        const info = new JsonToDartClassInfo(json, 'TestClass').result;
        
        const data = {
            classInfo: info,
            genForms: 'No',
            jsonWild: json,
            basename: 'test',
            projectName: 'my_project',
            useSeparate: false
        };

        const result = generateClasses(data);
        assert.ok(result.includes('Object.hashAll'), 'Should use hashAll for all fields');
        assert.ok(!result.includes('slice(0, 19)'), 'Should not cap at 19 fields');
    });

    test('Models mode has no Pharmagest, faker, or power_geojson imports', () => {
        const json = { "name": "Ada", "tags": ["a", "b"], "time": "09:30" };
        const info = new JsonToDartClassInfo(json, 'User').result;
        const data = {
            classInfo: info,
            genForms: 'No Thanks',
            jsonWild: json,
            basename: 'user',
            projectName: 'my_project',
            useSeparate: false,
        };

        const result = generateClasses(data);
        assert.ok(result.includes("package:flutter/foundation.dart"));
        assert.ok(result.includes('package:flutter/material.dart'));
        assert.ok(!result.includes('power_geojson'));
        assert.ok(!result.includes('faker'));
        assert.ok(!result.includes('PharmagestAbstractModel'));
        assert.ok(!result.includes('random()'));
        assert.ok(!result.includes('lib.dart'));
        assert.ok(result.includes('return toJson().toString();'));
    });

    test('Models mode without lists or TimeOfDay compiles with no Flutter imports', () => {
        const json = { "name": "Ada", "age": 22 };
        const info = new JsonToDartClassInfo(json, 'User').result;
        const result = generateClasses({
            classInfo: info,
            genForms: 'No Thanks',
            jsonWild: json,
            basename: 'user',
            projectName: 'my_project',
            useSeparate: false,
        });
        assert.ok(!result.includes('import '), 'Should not depend on Flutter packages');
        assert.ok(result.includes('final String name;'));
        assert.ok(result.includes('final int age;'));
    });

    test('Forms mode keeps Pharmagest widgets, random and faker', () => {
        const json = { "name": "Ada" };
        const info = new JsonToDartClassInfo(json, 'User').result;
        const result = generateClasses({
            classInfo: info,
            genForms: 'Yes Please!',
            jsonWild: json,
            basename: 'user',
            projectName: 'my_project',
            useSeparate: false,
        });
        assert.ok(result.includes('extends PharmagestAbstractModel'));
        assert.ok(result.includes('required super.id,'));
        assert.ok(result.includes('factory User.random()'));
        assert.ok(result.includes('faker.fullName'));
        assert.ok(result.includes('PowerJSON(toJson()).toText()'));
        assert.ok(result.includes('fromMap('));
    });

    test('Root id is synthetic only when the JSON has no id', () => {
        const withoutId = new JsonToDartClassInfo({ name: 'Ada' }, 'User').result;
        const withoutIdOut = generateClasses({
            classInfo: withoutId,
            genForms: 'Yes Please!',
            jsonWild: { name: 'Ada' },
            basename: 'user',
            projectName: 'p',
            useSeparate: false,
        });
        assert.ok(withoutIdOut.includes("id: json['id'] as String?,"));

        const withId = new JsonToDartClassInfo({ id: 'abc', name: 'Ada' }, 'User').result;
        const withIdOut = generateClasses({
            classInfo: withId,
            genForms: 'Yes Please!',
            jsonWild: { id: 'abc', name: 'Ada' },
            basename: 'user',
            projectName: 'p',
            useSeparate: false,
        });
        assert.ok(!withIdOut.includes('required super.id,'));
        assert.ok(!withIdOut.includes("id: json['id'] as String?,"));
    });

    test('Wire names round-trip in toJson and fromJson', () => {
        const json = { _nickname: 'A', nom$: '12:43' };
        const info = new JsonToDartClassInfo(json, 'User').result;
        const result = generateClasses({
            classInfo: info,
            genForms: 'No Thanks',
            jsonWild: json,
            basename: 'user',
            projectName: 'my_project',
            useSeparate: false,
        });
        assert.ok(result.includes("'_nickname': nickname"));
        assert.ok(result.includes("json['_nickname'] as String?"));
        assert.ok(result.includes("'nom\\$': nom"));
        assert.ok(result.includes("json['nom\\$']"));
        assert.ok(!result.includes('UserEnum.nickname.name'));
    });

    test('copyWith uses a sentinel for nullable fields', () => {
        const json = { _nickname: 'A', name: 'Ada' };
        const info = new JsonToDartClassInfo(json, 'User').result;
        const result = generateClasses({
            classInfo: info,
            genForms: 'No Thanks',
            jsonWild: json,
            basename: 'user',
            projectName: 'my_project',
            useSeparate: false,
        });
        assert.ok(result.includes('const Object _dartifyUnset = Object();'));
        assert.ok(result.includes('Object? nickname = _dartifyUnset,'));
        assert.ok(
            result.includes(
                'nickname: identical(nickname, _dartifyUnset) ? this.nickname : nickname as String?,'
            )
        );
        assert.ok(result.includes('name: name ?? this.name,'));
    });

    test('fromMap uses the same parsers as fromJson', () => {
        const json = { age: 22, price: 9.5, time: '09:30', when: '2024-01-01' };
        const info = new JsonToDartClassInfo(json, 'User').result;
        const result = generateClasses({
            classInfo: info,
            genForms: 'Yes Please!',
            jsonWild: json,
            basename: 'user',
            projectName: 'p',
            useSeparate: false,
        });
        const fromMap = result.slice(result.indexOf('fromMap('), result.indexOf('random()'));
        assert.ok(fromMap.includes('int.parse('));
        assert.ok(fromMap.includes('double.parse('));
        assert.ok(fromMap.includes('TimeOfDay(hour: int.parse('));
        assert.ok(fromMap.includes('DateTime.parse('));
        assert.ok(!fromMap.includes(' as int'));
        assert.ok(!fromMap.includes(' as double'));
    });

    test('searchFields only lists $ marked built-in fields on the root', () => {
        const json = { name$: 'Ada', age: 22, profile: { city: 'Rabat' } };
        const info = new JsonToDartClassInfo(json, 'User').result;
        const result = generateClasses({
            classInfo: info,
            genForms: 'Yes Please!',
            jsonWild: json,
            basename: 'user',
            projectName: 'p',
            useSeparate: false,
        });
        const search = result.slice(result.indexOf('searchFields()'));
        assert.ok(search.includes("'$name'"));
        assert.ok(!search.includes("'$age'"));
        assert.ok(!search.includes("'$profile'"));
    });

    test('Models mode matches the golden output', () => {
        const json = {
            name: 'Ada',
            _nickname: 'A',
            age: 22,
            tags: ['a', 'b'],
            profile: { city: 'Rabat' },
        };
        const info = new JsonToDartClassInfo(json, 'User').result;
        const result = generateClasses({
            classInfo: info,
            genForms: 'No Thanks',
            jsonWild: json,
            basename: 'user',
            projectName: 'my_project',
            useSeparate: false,
        });
        const golden = fs
            .readFileSync(
                path.join(__dirname, 'fixtures', 'generate_classes_models.golden.dart'),
                'utf8'
            )
            .replace(/\r\n/g, '\n');
        assert.strictEqual(result.replace(/\r\n/g, '\n'), golden);
    });
});
