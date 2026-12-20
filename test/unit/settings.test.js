const assert = require('assert');
const {
    DEFAULT_CLASS_NAME,
    getDartifyOptions,
} = require('../../src/settings');

function configStub(values = {}) {
    return {
        get(key, fallback) {
            return Object.prototype.hasOwnProperty.call(values, key)
                ? values[key]
                : fallback;
        },
    };
}

suite('getDartifyOptions Test Suite', () => {
    test('Should default to prompt modes and the current class name', () => {
        assert.deepStrictEqual(getDartifyOptions(configStub()), {
            defaultClassName: DEFAULT_CLASS_NAME,
            formsMode: 'prompt',
            separateFiles: 'prompt',
            outputChannel: 'show',
        });
    });

    test('Should return configured values', () => {
        const options = getDartifyOptions(
            configStub({
                defaultClassName: 'User',
                formsMode: 'forms',
                separateFiles: 'separate',
                outputChannel: 'focus',
            }),
        );
        assert.strictEqual(options.defaultClassName, 'User');
        assert.strictEqual(options.formsMode, 'forms');
        assert.strictEqual(options.separateFiles, 'separate');
        assert.strictEqual(options.outputChannel, 'focus');
    });

    test('Should accept models, single, and hidden modes', () => {
        const options = getDartifyOptions(
            configStub({
                formsMode: 'models',
                separateFiles: 'single',
                outputChannel: 'hidden',
            }),
        );
        assert.strictEqual(options.formsMode, 'models');
        assert.strictEqual(options.separateFiles, 'single');
        assert.strictEqual(options.outputChannel, 'hidden');
    });

    test('Should fall back when configured values are unknown or empty', () => {
        const options = getDartifyOptions(
            configStub({
                defaultClassName: '',
                formsMode: 'bogus',
                separateFiles: 'bogus',
                outputChannel: 'bogus',
            }),
        );
        assert.strictEqual(options.defaultClassName, DEFAULT_CLASS_NAME);
        assert.strictEqual(options.formsMode, 'prompt');
        assert.strictEqual(options.separateFiles, 'prompt');
        assert.strictEqual(options.outputChannel, 'show');
    });
});
