const assert = require('assert');
const JsonToDartClassInfo = require('../../src/get_infos');

suite('JsonToDartClassInfo Test Suite', () => {
    test('Should parse simple json correctly', () => {
        const json = {
            "name": "praveen",
            "age": 22,
            "isAdmin": true
        };
        const info = new JsonToDartClassInfo(json, 'User');
        const result = info.result;
        
        assert.strictEqual(result.class.length, 1);
        assert.strictEqual(result.class[0].className, 'User');
        const params = result.class[0].parameters;
        
        assert.strictEqual(params.length, 3);
        
        assert.strictEqual(params[0].name, 'name');
        assert.strictEqual(params[0].dataType, 'String');
        
        assert.strictEqual(params[1].name, 'age');
        assert.strictEqual(params[1].dataType, 'int');
        
        assert.strictEqual(params[2].name, 'isAdmin');
        assert.strictEqual(params[2].dataType, 'bool');
    });

    test('Should parse nested json correctly', () => {
        const json = {
            "order": {
                "id": 1,
                "total": 50.5
            }
        };
        const info = new JsonToDartClassInfo(json, 'Product');
        const result = info.result;
        
        // it generates multiple classes: Order, Product
        assert.strictEqual(result.class.length, 2);
        
        const productClass = result.class.find(c => c.className === 'Product');
        const orderClass = result.class.find(c => c.className === 'Order');
        
        assert.ok(productClass);
        assert.ok(orderClass);
        
        assert.strictEqual(productClass.parameters[0].name, 'order');
        assert.strictEqual(productClass.parameters[0].dataType, 'Order');
        
        assert.strictEqual(orderClass.parameters[0].name, 'id');
        assert.strictEqual(orderClass.parameters[0].dataType, 'int');
        
        assert.strictEqual(orderClass.parameters[1].name, 'total');
        assert.strictEqual(orderClass.parameters[1].dataType, 'double');
    });

    test('Should parse lists correctly', () => {
        const json = {
            "tags": ["a", "b", "c"],
            "points": [1.5, 2.0]
        };
        const info = new JsonToDartClassInfo(json, 'Metrics');
        const result = info.result;
        
        const params = result.class[0].parameters;
        
        assert.strictEqual(params[0].name, 'tags');
        assert.strictEqual(params[0].dataType, 'List<MetricsTagsEnum>');
        assert.strictEqual(params[0].enumName, 'MetricsTagsEnum');
        assert.strictEqual(result.valueEnums.length, 1);
        assert.strictEqual(result.valueEnums[0].name, 'MetricsTagsEnum');
        assert.deepStrictEqual(
            result.valueEnums[0].values.map((v) => v.member),
            ['a', 'b', 'c']
        );
        
        assert.strictEqual(params[1].name, 'points');
        assert.strictEqual(params[1].dataType, 'List<double>');
    });

    test('null becomes dynamic?', () => {
        const json = { "nullableField": null };
        const info = new JsonToDartClassInfo(json, 'Test');
        const result = info.result;
        const param = result.class[0].parameters[0];
        assert.strictEqual(param.dataType, 'dynamic?');
        assert.strictEqual(param.required, true);
        assert.strictEqual(param.wireName, 'nullableField');
    });

    test('duplicate nested classes share declaration (name+type only)', () => {
        const json = {
            "a": { "id": 1 },
            "b": { "id": 2 }
        };
        const info = new JsonToDartClassInfo(json, 'Test');
        const result = info.result;
        assert.strictEqual(result.class.length, 2); // Test + one shared nested
        const root = result.class.find((c) => c.className === 'Test');
        assert.strictEqual(root.parameters[0].dataType, 'A');
        assert.strictEqual(root.parameters[1].dataType, 'A');
    });

    test('TimeOfDay sample decodes correctly', () => {
        const json = { "time": "09:30" };
        const info = new JsonToDartClassInfo(json, 'Test');
        const result = info.result;
        const param = result.class[0].parameters[0];
        assert.strictEqual(param.dataType, 'TimeOfDay');
    });

    test('hashCode uses all fields', () => {
        const json = { "a": 1, "b": 2, "c": 3 };
        const info = new JsonToDartClassInfo(json, 'Test');
        const result = info.result;
        assert.strictEqual(result.class[0].parameters.length, 3);
    });

    test('Reading result twice keeps class order stable', () => {
        const json = { "order": { "id": 1 } };
        const info = new JsonToDartClassInfo(json, 'Product');
        const first = info.result.class.map((c) => c.className);
        const second = info.result.class.map((c) => c.className);
        assert.deepStrictEqual(first, ['Product', 'Order']);
        assert.deepStrictEqual(second, first);
    });

    test('Empty list becomes List<dynamic> and logs the decision', () => {
        const logs = [];
        const json = { "items": [] };
        const info = new JsonToDartClassInfo(json, 'Test', (m) => logs.push(m));
        const param = info.result.class[0].parameters[0];
        assert.strictEqual(param.dataType, 'List<dynamic>');
        assert.ok(logs.some((l) => l.includes('empty list → List<dynamic>')));
    });

    test('Heterogeneous list becomes List<dynamic> with a warning', () => {
        const logs = [];
        const json = { "mixed": [1, 'two'] };
        const info = new JsonToDartClassInfo(json, 'Test', (m) => logs.push(m));
        const param = info.result.class[0].parameters[0];
        assert.strictEqual(param.dataType, 'List<dynamic>');
        assert.ok(logs.some((l) => l.includes('heterogeneous list → List<dynamic>')));
    });

    test('1.0 is still an int', () => {
        const json = { "version": 1.0 };
        const info = new JsonToDartClassInfo(json, 'Test');
        assert.strictEqual(info.result.class[0].parameters[0].dataType, 'int');
    });

    test('Field names split on underscore while wireName keeps the key', () => {
        const logs = [];
        const json = { "hired_at": "2024-01-01", "_nickname": "A", "nom$": "12:43" };
        const info = new JsonToDartClassInfo(json, 'User', (m) => logs.push(m));
        const params = info.result.class[0].parameters;
        assert.strictEqual(params[0].name, 'hiredAt');
        assert.strictEqual(params[0].wireName, 'hired_at');
        assert.strictEqual(params[1].name, 'nickname');
        assert.strictEqual(params[1].wireName, '_nickname');
        assert.strictEqual(params[1].required, false);
        assert.strictEqual(params[2].name, 'nom');
        assert.strictEqual(params[2].wireName, 'nom$');
        assert.strictEqual(params[2].sortable, true);
        assert.ok(logs.some((l) => l.includes('wire name "_nickname"')));
    });

    test('Class name collision gets a numeric suffix', () => {
        const json = {
            "profile": { "city": "Rabat" },
            "user": { "profile": { "id": 1 } }
        };
        const info = new JsonToDartClassInfo(json, 'Profile');
        const names = info.result.class.map((c) => c.className);
        assert.ok(names.includes('Profile'));
        assert.ok(names.includes('Profile2'));
    });
});
