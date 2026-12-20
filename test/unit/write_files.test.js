const assert = require('assert');
const { writeGeneratedFiles } = require('../../src/write_files');

suite('writeGeneratedFiles Test Suite', () => {
    const files = [
        { suffix: 'classes.dart', content: 'class A {}', generate: true },
        { suffix: 'views.dart', content: 'class V {}', generate: false },
    ];

    test('Writes generated files and the export barrel', () => {
        const writes = [];
        const success = writeGeneratedFiles(files, {
            currentDir: 'out',
            baseName: 'user',
            writeFileSync: (filePath, content) => writes.push({ filePath, content }),
        });
        assert.strictEqual(success, true);
        assert.strictEqual(writes.length, 2);
        assert.ok(writes[0].filePath.endsWith('user.classes.dart'));
        assert.ok(writes[1].filePath.endsWith('user.export.dart'));
        assert.strictEqual(writes[1].content, "export 'user.classes.dart';");
    });

    test('Returns false and logs when a write fails', () => {
        const logs = [];
        const errors = [];
        let callCount = 0;
        const success = writeGeneratedFiles(files, {
            currentDir: 'out',
            baseName: 'user',
            writeFileSync: () => {
                callCount++;
                if (callCount === 1) throw new Error('disk full');
            },
            log: (message) => logs.push(message),
            error: (message) => errors.push(message),
        });
        assert.strictEqual(success, false);
        assert.ok(logs.some((l) => l.includes('disk full')));
        assert.ok(errors.some((e) => e.includes('Error writing file')));
    });
});
