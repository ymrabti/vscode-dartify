require("module-alias/register");
const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const JsonToDartClassInfo = require("@src/get_infos");
const { yesPlease, nooThanks } = require("@src/index");
const { writeGeneratedFiles } = require("@src/write_files");
const {
  generateClasses,
  generateEnums,
  generateExtensions,
  generateViews,
  generateStates,
} = require("./src/dartiding");

const output = vscode.window.createOutputChannel("Dartify");

function flutterProjectName() {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return null;
  }

  const rootPath = workspaceFolders[0].uri.fsPath;
  const pubspecPath = path.join(rootPath, "pubspec.yaml");

  if (!fs.existsSync(pubspecPath)) {
    return null;
  }

  const content = fs.readFileSync(pubspecPath, "utf8");
  const match = content.match(/^name:\s*(\S+)/m);

  return match ? match[1] : null;
}

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
  let disposable1 = vscode.commands.registerCommand(
    "dartify.parseJson",
    async function disposable01() {
      const editor = vscode.window.activeTextEditor;

      if (!editor) {
        vscode.window.showErrorMessage("No active editor found.");
        return;
      }
      const text = editor.document.getText();
      const selection = editor.selection;
      const textSelected = editor.document.getText(selection);
      const textt = !textSelected ? text : textSelected;
      output.show(true);
      try {
        const json = JSON.parse(textt.trim());
        const className = await vscode.window.showInputBox({
          placeHolder: "Entry class name",
          prompt: "Enter class name",
          value: "DartifyGeneratedCode",
        });
        const projectName = flutterProjectName();
        if (className) {
          const useForms = await vscode.window.showQuickPick(
            [nooThanks, yesPlease],
            {
              title: "Generate Pharmagest forms 📃 (No Thanks = models only)",
            },
          );
          const separateChoices = [yesPlease, nooThanks];
          const currentFilePath = editor.document.uri.fsPath;
          const useSeparate = await vscode.window.showQuickPick(
            path.extname(currentFilePath) === ".json"
              ? separateChoices
              : separateChoices.reverse(),
            { title: "Generate Separate Files 🖇️" },
          );
          const dartData = new JsonToDartClassInfo(json, className, (message) =>
            output.appendLine(message),
          ).result;
          ///
          const currentDir = path.dirname(currentFilePath);
          const baseName = path.basename(
            currentFilePath,
            path.extname(currentFilePath),
          );
          const data = {
            classInfo: dartData,
            genForms: useForms,
            jsonWild: json,
            useSeparate: useSeparate == yesPlease,
            basename: baseName,
            projectName: projectName,
          };
          const filesToGenerate = [
            {
              suffix: "classes.dart",
              content: generateClasses(data),
              generate: true,
            },
            {
              suffix: "enums.dart",
              content: generateEnums(data),
              generate: true,
            },
            {
              suffix: "extensions.dart",
              content: generateExtensions(data),
              generate: true,
            },
            {
              suffix: "states.dart",
              content: generateStates(data),
              generate: useForms == yesPlease,
            },
            {
              suffix: "views.dart",
              content: generateViews(data),
              generate: useForms == yesPlease,
            },
          ];

          let writeSuccess = true;
          if (useSeparate == nooThanks) {
            const dart = filesToGenerate
              .filter((f) => f.generate)
              .map((e) => e.content)
              .join("\n");
            const allDocument = new vscode.Range(
              editor.document.lineAt(0).range.start,
              editor.document.lineAt(editor.document.lineCount - 1).range.end,
            );
            editor.edit((builder) => {
              builder.replace(!textSelected ? allDocument : selection, dart);
            });
            output.appendLine("Wrote generated Dart into the editor.");
          } else {
            if (editor.document.languageId !== "json") {
              output.appendLine("Separate files need a JSON file.");
              vscode.window.showErrorMessage("Must a json file.");
              return;
            }

            writeSuccess = writeGeneratedFiles(filesToGenerate, {
              currentDir,
              baseName,
              log: (message) => output.appendLine(message),
              error: (message) => vscode.window.showErrorMessage(message),
            });
          }
          if (writeSuccess) {
            output.appendLine("Classes generated.");
            vscode.window.showInformationMessage(
              `Classes Generated Successfully 🙈✔️`,
            );
          }
        } else {
          output.appendLine("Interrupted.");
          vscode.window.showErrorMessage(`Interrompted 💢❌`);
        }
      } catch (error) {
        output.appendLine(
          error instanceof Error ? error.stack || error.message : String(error),
        );
        vscode.window.showErrorMessage("Invalid Json Formatter");
      }
    },
  );

  context.subscriptions.push(disposable1, output);
}
function deactivate() {}

module.exports = {
  activate,
  deactivate,
};
