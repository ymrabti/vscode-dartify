const fs = require("fs");
const path = require("path");

/**
 * Writes generated Dart files and an export barrel next to the JSON file.
 * Returns false when any write fails so callers can skip the success popup.
 */
function writeGeneratedFiles(
  filesToGenerate,
  {
    currentDir,
    baseName,
    writeFileSync = fs.writeFileSync,
    log = () => {},
    error = () => {},
  },
) {
  let success = true;
  for (const file of filesToGenerate) {
    if (!file.generate) continue;
    const filePath = path.join(currentDir, `${baseName}.${file.suffix}`);
    try {
      writeFileSync(filePath, file.content, "utf8");
      log(`Wrote ${filePath}`);
    } catch (err) {
      log(`Error writing file ${filePath}: ${err}`);
      error(`Error writing file ${filePath}: ${err}`);
      success = false;
    }
  }
  const exportPath = path.join(currentDir, `${baseName}.export.dart`);
  const exportContent = filesToGenerate
    .filter((f) => f.generate)
    .map((f) => `export '${baseName}.${f.suffix}';`)
    .join("\n");
  try {
    writeFileSync(exportPath, exportContent, "utf8");
    log(`Wrote ${exportPath}`);
  } catch (err) {
    log(`Error writing file ${exportPath}: ${err}`);
    error(`Error writing file ${exportPath}: ${err}`);
    success = false;
  }
  return success;
}

module.exports = { writeGeneratedFiles };
