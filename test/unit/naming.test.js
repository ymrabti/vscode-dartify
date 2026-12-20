const assert = require('assert');
const JsonToDartClassInfo = require('../../src/get_infos');

suite('Naming Test Suite', () => {
    const info = new JsonToDartClassInfo({}, 'Root');

    test('leading underscore is the optional mark and is removed from the field name', () => {
        assert.strictEqual(info.getDartParameterName('_nickname'), 'nickname');
    });

    test('trailing dollar is the sort mark and is removed from the field name', () => {
        assert.strictEqual(info.getDartParameterName('nom$'), 'nom');
        assert.strictEqual(info.getDartParameterName('_datee$'), 'datee');
    });

    test('snake_case fields become camelCase', () => {
        assert.strictEqual(info.getDartParameterName('hired_at'), 'hiredAt');
        assert.strictEqual(info.getDartParameterName('is_admin_user'), 'isAdminUser');
    });

    test('class names split on underscore and punctuation then PascalCase', () => {
        assert.strictEqual(info.getDartClassName('ob_person'), 'ObPerson');
        assert.strictEqual(info.getDartClassName('user-profile'), 'UserProfile');
        assert.strictEqual(info.getDartClassName('profile$'), 'Profile');
    });

    test('wireName preserves the original JSON key', () => {
        const json = { _nickname: 'A', nom$: '12:43', hired_at: '2024-01-01' };
        const result = new JsonToDartClassInfo(json, 'User').result;
        const byName = Object.fromEntries(
            result.class[0].parameters.map((p) => [p.name, p.wireName])
        );
        assert.strictEqual(byName.nickname, '_nickname');
        assert.strictEqual(byName.nom, 'nom$');
        assert.strictEqual(byName.hiredAt, 'hired_at');
    });
});
