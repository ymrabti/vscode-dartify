const DEFAULT_CLASS_NAME = "DartifyGeneratedCode";

const FORMS_MODES = new Set(["prompt", "models", "forms"]);
const SEPARATE_FILES_MODES = new Set(["prompt", "single", "separate"]);
const OUTPUT_CHANNEL_MODES = new Set(["show", "focus", "hidden"]);

function readSetting(config, key, fallback) {
  return config && typeof config.get === "function"
    ? config.get(key, fallback)
    : fallback;
}

function pickOption(value, allowed, fallback) {
  return allowed.has(value) ? value : fallback;
}

/**
 * Reads the Dartify settings from a WorkspaceConfiguration-like object.
 * Unknown values fall back to the existing prompt/current behavior.
 */
function getDartifyOptions(config) {
  const defaultClassName = readSetting(
    config,
    "defaultClassName",
    DEFAULT_CLASS_NAME,
  );
  return {
    defaultClassName:
      typeof defaultClassName === "string" && defaultClassName.length > 0
        ? defaultClassName
        : DEFAULT_CLASS_NAME,
    formsMode: pickOption(
      readSetting(config, "formsMode", "prompt"),
      FORMS_MODES,
      "prompt",
    ),
    separateFiles: pickOption(
      readSetting(config, "separateFiles", "prompt"),
      SEPARATE_FILES_MODES,
      "prompt",
    ),
    outputChannel: pickOption(
      readSetting(config, "outputChannel", "show"),
      OUTPUT_CHANNEL_MODES,
      "show",
    ),
  };
}

module.exports = {
  DEFAULT_CLASS_NAME,
  getDartifyOptions,
};
