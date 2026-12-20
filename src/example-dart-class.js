require("module-alias/register");

const { writeFile } = require("fs");
const { resolve } = require("path");
const { nooThanks } = require(".");
const JsonToDartClassInfo = require("@src/get_infos");
const json = require("@outs/example.json");
const { generateClasses } = require("./dartiding");

function test() {
  const dartData = new JsonToDartClassInfo(json, "TestSectionPharmagest")
    .result;
  const dart = generateClasses({
    jsonWild: JSON.stringify(json),
    classInfo: dartData,
    useSeparate: false,
    basename: "example",
    projectName: "example",
    genForms: nooThanks,
  });
  const outputPath = resolve(__dirname, "../outs/example.dart");
  writeFile(outputPath, dart, (err) => {
    if (err) {
      console.error(err);
      return;
    }
    console.log(`Data has been written to ${outputPath}`);
  });
  return dart;
}
test();
