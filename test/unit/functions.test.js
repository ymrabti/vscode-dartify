const assert = require('assert');
const {
    isInteger,
    isDate,
    isTimeOfDay,
    isValidEmail,
    isValidPhoneNumber,
    getAdditionalParameters,
    fromJsonForClass,
    getDartFromJSON,
    toDartStringLiteral,
    toDartEnumMember,
} = require('../../src/functions');

suite('Utility Functions Test Suite', () => {
    test('isInteger checks for whole numbers', () => {
        assert.strictEqual(isInteger(4), true);
        assert.strictEqual(isInteger(4.5), false);
        assert.strictEqual(isInteger(0), true);
        assert.strictEqual(isInteger("4"), false);
    });

    test('isDate checks for valid ISO dates and rejects time strings', () => {
        assert.strictEqual(isDate('2024-01-01'), true);
        assert.strictEqual(isDate('2024-01-01T12:00:00Z'), true);
        assert.strictEqual(isDate('2024-01-01 12:00'), true);
        assert.strictEqual(isDate('not a date'), false);
        assert.strictEqual(isDate('12abc'), false);
        assert.strictEqual(isDate('09:30'), false);
        assert.strictEqual(isDate('12/31/2024'), false);
    });

    test('isTimeOfDay checks HH:mm values', () => {
        assert.strictEqual(isTimeOfDay('12:30'), true);
        assert.strictEqual(isTimeOfDay('09:30'), true);
        assert.strictEqual(isTimeOfDay('9:30'), true);
        assert.strictEqual(isTimeOfDay('11:45'), true);
        assert.strictEqual(isTimeOfDay('24:00'), false);
        assert.strictEqual(isTimeOfDay('not a time'), false);
    });

    test('TimeOfDay is decoded from HH:mm instead of DateTime.parse', () => {
        const expr = getDartFromJSON(
            { value: '09:30', required: true, dataType: 'TimeOfDay' },
            "json['time']"
        );
        assert.ok(expr.includes('TimeOfDay(hour: int.parse('));
        assert.ok(expr.includes("split(':')[0]"));
        assert.ok(!expr.includes('DateTime.parse'));
    });

    test('Optional list parser falls back to an empty list', () => {
        const expr = getDartFromJSON(
            { value: [1.5, 2.0], required: false, dataType: 'List<double>?' },
            "json['points']"
        );
        assert.ok(expr.includes('List<double>.empty()'));
    });

    test('Additional form parameters honor value enums', () => {
        const additional = getAdditionalParameters(
            ['a', 'b'],
            'List<TagsEnum>',
            'tags',
            false,
            1,
            'TagsEnum'
        );
        assert.ok(additional.includes('items: TagsEnum.values'));
    });

    test('fromJsonForClass escapes wire names', () => {
        const expr = fromJsonForClass(
            {
                name: 'nickname',
                wireName: '_nickname',
                dataType: 'Profile?',
                required: false,
                className: 'Profile',
            },
            "json['_nickname']"
        );
        assert.ok(expr.includes("json['_nickname'] == null ? null : Profile.fromJson("));
    });

    test('toDartStringLiteral escapes quotes, backslashes and $', () => {
        assert.strictEqual(toDartStringLiteral("nom$"), "'nom\\$'");
        assert.strictEqual(toDartStringLiteral("a'b"), "'a\\'b'");
    });

    test('toDartEnumMember builds legal member names', () => {
        assert.strictEqual(toDartEnumMember('active'), 'active');
        assert.strictEqual(toDartEnumMember('in-progress'), 'inProgress');
        assert.strictEqual(toDartEnumMember(''), null);
        assert.strictEqual(toDartEnumMember('1st'), null);
        assert.strictEqual(toDartEnumMember('class'), null);
    });

    if (typeof isValidEmail === 'function') {
        test('isValidEmail checks email format', () => {
            assert.strictEqual(isValidEmail('test@example.com'), true);
            assert.strictEqual(isValidEmail('invalid'), false);
        });
    }
});
