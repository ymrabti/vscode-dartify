require("module-alias/register");
const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const JsonToDartClassInfo = require("@src/get_infos");
const { yesPlease, nooThanks } = require("@src/index");
const { getDartifyOptions } = require("@src/settings");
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

async function resolveEditor(uri) {
  const activeEditor = vscode.window.activeTextEditor;
  if (!(uri instanceof vscode.Uri)) {
    return activeEditor;
  }
  if (activeEditor && activeEditor.document.uri.toString() === uri.toString()) {
    return activeEditor;
  }
  const document = await vscode.workspace.openTextDocument(uri);
  return vscode.window.showTextDocument(document);
}

async function askFormsMode(formsMode) {
  if (formsMode === "models") {
    return nooThanks;
  }
  if (formsMode === "forms") {
    return yesPlease;
  }
  return vscode.window.showQuickPick([nooThanks, yesPlease], {
    title: "Generate Pharmagest forms 📃 (No Thanks = models only)",
  });
}

async function askSeparateFiles(separateFiles, currentFilePath) {
  if (separateFiles === "single") {
    return nooThanks;
  }
  if (separateFiles === "separate") {
    return yesPlease;
  }
  const separateChoices =
    path.extname(currentFilePath) === ".json"
      ? [yesPlease, nooThanks]
      : [nooThanks, yesPlease];
  return vscode.window.showQuickPick(separateChoices, {
    title: "Generate Separate Files 🖇️",
  });
}

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
  let disposable1 = vscode.commands.registerCommand(
    "dartify.parseJson",
    async function disposable01(uri) {
      const config = getDartifyOptions(
        vscode.workspace.getConfiguration("dartify"),
      );
      let editor;
      try {
        editor = await resolveEditor(uri);
      } catch (error) {
        output.appendLine(
          error instanceof Error ? error.stack || error.message : String(error),
        );
        vscode.window.showErrorMessage("Unable to open the selected file.");
        return;
      }

      if (!editor) {
        vscode.window.showErrorMessage("No active editor found.");
        return;
      }
      const text = editor.document.getText();
      const selection = editor.selection;
      const textSelected = editor.document.getText(selection);
      const textt = !textSelected ? text : textSelected;
      if (config.outputChannel === "show") {
        output.show(true);
      } else if (config.outputChannel === "focus") {
        output.show(false);
      }
      try {
        const json = JSON.parse(textt.trim());
        const className = await vscode.window.showInputBox({
          placeHolder: "Entry class name",
          prompt: "Enter class name",
          value: config.defaultClassName,
        });
        const projectName = flutterProjectName();
        if (className) {
          const useForms = await askFormsMode(config.formsMode);
          const currentFilePath = editor.document.uri.fsPath;
          const useSeparate = await askSeparateFiles(
            config.separateFiles,
            currentFilePath,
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
