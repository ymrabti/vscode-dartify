function isInteger(n) {
  // Keep int for values with no fractional part. 1.0 stays int per the rule.
  return n === +n && n === (n | 0);
}

const listRegExp = RegExp(/^List<[a-zA-Z]+[\?]{0,1}>[\?]{0,1}$/);

const DART_KEYWORDS = new Set([
  "abstract",
  "as",
  "assert",
  "async",
  "await",
  "base",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "covariant",
  "default",
  "deferred",
  "do",
  "dynamic",
  "else",
  "enum",
  "export",
  "extends",
  "extension",
  "external",
  "factory",
  "false",
  "final",
  "finally",
  "for",
  "Function",
  "get",
  "hide",
  "if",
  "implements",
  "import",
  "in",
  "interface",
  "is",
  "late",
  "library",
  "mixin",
  "new",
  "null",
  "on",
  "operator",
  "part",
  "required",
  "rethrow",
  "return",
  "sealed",
  "set",
  "show",
  "static",
  "super",
  "switch",
  "sync",
  "this",
  "throw",
  "true",
  "try",
  "type",
  "typedef",
  "var",
  "void",
  "when",
  "while",
  "with",
  "yield",
]);

function isDate(str) {
  // Treat as DateTime only an ISO date or datetime (YYYY-MM-DD with an optional time).
  if (typeof str !== "string") return false;
  const isoDateRegex =
    /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
  if (!isoDateRegex.test(str)) return false;
  const timestamp = Date.parse(str);
  return !isNaN(timestamp);
}

function isTimeOfDay(timeString) {
  // Decode TimeOfDay from HH:mm (24-hour clock).
  if (typeof timeString !== "string") return false;
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(timeString);
  if (!match) {
    return false;
  }

  const hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);

  return hour >= 0 && hour < 24 && minute >= 0 && minute < 60;
}

function isValidURL(input) {
  // Regular expression for URL validation
  const urlRegex =
    /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
  return urlRegex.test(input);
}

function isValidEmail(input) {
  // Regular expression for email validation
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(input);
}

function getRandomIntInclusive(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function isValidPhoneNumber(input) {
  // Regular expression for phone number validation
  const phoneRegex =
    /^(?:\+?\d{1,3})?[-.\s]?(?:\(?\d{1,4}\)?)?[-.\s]?\d{1,4}[-.\s]?\d{1,4}[-.\s]?\d{1,9}$/;
  return phoneRegex.test(input);
}

/**
 *
 * @param {any} value
 * @param {string} key
 * @returns
 */
function getRandomFactory(value, key, dataType, optional, l = 0) {
  if (optional) {
    return `null`;
  }
  if (dataType === "int") {
    return `randomInt(${Math.round(Math.random() * 50 + 1)})`;
  }
  if (dataType === "double") {
    return `randomDouble(${Math.random() * 50 + 1})`;
  }
  if (dataType === "String") {
    if (key.toLowerCase().includes("name")) {
      return "faker.fullName";
    }
    if (key.toLowerCase().includes("address")) {
      return "faker.fullAddress";
    }
    if (key.toLowerCase().includes("image")) {
      return "faker.img";
    }
    if (key.toLowerCase().includes("username")) {
      return "faker.username";
    }
    if (key.toLowerCase().includes("password")) {
      return "faker.password";
    }
    if (isValidEmail(value)) {
      return `faker.email${getRandomIntInclusive(1, 4)}`;
    }
    if (isValidURL(value)) {
      return `faker.uri${getRandomIntInclusive(1, 3)}`;
    }
    return `faker.str${getRandomIntInclusive(1, 8)}`;
  }
  if (dataType == "DateTime") {
    return "faker.dateTime";
  }
  if (dataType == "TimeOfDay") {
    return `faker.time`;
  }
  if (listRegExp.test(value)) {
    return "List.empty";
  }
  if (dataType === "bool") {
    return "faker.binary";
  }
  if (typeof value == "object" && !Array.isArray(value)) {
    return `${dataType}.random()`;
  }
  if (typeof value == "object" && Array.isArray(value)) {
    const eDatatype = dataType.replace("List<", "").replace(">", "");
    const inList = `${dataType}.generate(10, (index) => ${getRandomFactory(
      value.at(0),
      key,
      eDatatype,
      optional,
    )})`;
    const outList = `${getRandomFactory(value.at(0), key, eDatatype, optional)}`;
    return l === 0 ? inList : outList;
  } else {
    return `${key}`;
  }
}

function getAdditionalParameters(
  value,
  dataType,
  key,
  optional,
  level = 1,
  enumName = null,
) {
  if (enumName && Array.isArray(value)) {
    return `
            dropdownBuilder: (context, item) => Text(item.wireName),
      itemAsString: (item) => item.wireName,
      items: ${enumName}.values,
            `;
  }
  if (typeof value == "string") {
    if (isDate(value)) {
      var parsedDate = new Date(value);
      var isDateTime =
        parsedDate.getUTCHours() !== 0 ||
        parsedDate.getUTCMinutes() !== 0 ||
        parsedDate.getUTCSeconds() !== 0 ||
        parsedDate.getUTCMilliseconds() !== 0;
      if (isDateTime) {
        return "inputType : InputType.both,";
      }
      return "inputType : InputType.date,";
    } else if (isTimeOfDay(value)) {
      return "inputType : InputType.time,";
    }
    return level > 1 ? "" : ``;
  }
  if (typeof value == "object" && !Array.isArray(value)) {
    const eDatatype = dataType.replace("List<", "").replace(">", "");
    return `
            dropdownBuilder: (context, item) => Text('$item'),
      itemAsString: (item) => ${eDatatype != "String" ? "'$item'" : "item"},
      items: List<${dataType}>.generate(10, (index) => ${getRandomFactory(
        value,
        key,
        dataType,
        optional,
        1,
      )}),
            `;
  }
  if (typeof value == "object" && Array.isArray(value)) {
    const eDatatype = dataType.replace("List<", "").replace(">", "");
    return `
            dropdownBuilder: (context, item) => Text('$item'),
      itemAsString: (item) => ${eDatatype != "String" ? "'$item'" : "item"},
      items: List<${eDatatype}>.generate(10, (index) => ${getRandomFactory(
        value,
        key,
        dataType,
        optional,
        1,
      )}),
            `;
  }
  return "";
}

function removeQuestion(str) {
  if (str.endsWith("?")) {
    return str.substring(0, str.length - 1);
  }
  return str;
}

function toJsonForClass(parameter, className) {
  if (parameter.enumName) {
    const optional = !parameter.required ? `?` : "";
    return `${parameter.name}${optional}.map<String>((e) => e.wireName).toList()`;
  }
  if (listRegExp.test(parameter.dataType)) {
    const optional = !parameter.required ? `?` : "";
    const param = parameter.name;
    return `${param}${optional}.map<Map<String,dynamic>>((${className} data)=> data.toJson()).toList()`;
  } else if (`${parameter.dataType}`.endsWith("?")) {
    return `${parameter.name}?.toJson()`;
  }
  return `${parameter.name}.toJson()`;
}

function fromJsonForClass(parameter, keyExpr) {
  const asMap = " as Map<String, Object?>";
  const pfj = `${parameter.className}.fromJson`;
  const isOptDataType = isOptionalDataType(parameter.dataType);
  const checkedType = checkType(parameter.dataType);
  if (parameter.enumName) {
    const pl = `(${keyExpr} as List<dynamic>).map<${parameter.enumName}>((dynamic data) => ${parameter.enumName}.fromWire(data as String)).toList()`;
    return isOptDataType ? `${keyExpr} == null ? ${checkedType} : ${pl}` : pl;
  }
  if (listRegExp.test(parameter.dataType)) {
    const pl = `(${keyExpr} as List<dynamic>).map<${parameter.className}>((dynamic data) => ${pfj}(data${asMap})).toList()`;
    return isOptDataType ? `${keyExpr} == null ? ${checkedType} : ${pl}` : pl;
  }
  return isOptDataType
    ? `${keyExpr} == null ? ${checkedType} : ${pfj}(${keyExpr}${asMap})`
    : `${pfj}(${keyExpr}${asMap})`;
}

function isOptionalDataType(dataType) {
  return dataType.endsWith("?");
}

function checkType(variable) {
  if (variable === "int") {
    return "0";
  } else if (variable === "double") {
    return "0.0";
  } else if (variable === "String") {
    return '""';
  } else if (listRegExp.test(variable)) {
    return `${removeQuestion(variable)}.empty()`;
  } else if (variable === "bool") {
    return "false";
  } else if (["int?", "double?", "String?", "bool?"].includes(variable)) {
    return "null";
  } else if (variable.endsWith("?")) {
    return "null";
  } else {
    return `${removeQuestion(variable)}.fromJson({})`;
  }
}

function getDartFromJSON(p, key) {
  const optional = !p.required;
  const stringified = `'\${${key}}'`;
  switch (typeof p.value) {
    case "string":
      if (isDate(p.value)) {
        return optional
          ? `DateTime.tryParse(${stringified})`
          : `DateTime.parse(${stringified})`;
      } else if (isTimeOfDay(p.value)) {
        const timeExpr = `TimeOfDay(hour: int.parse(${stringified}.split(':')[0]), minute: int.parse(${stringified}.split(':')[1]))`;
        return optional ? `(${key} == null ? null : ${timeExpr})` : timeExpr;
      }
      return `${key} as String${optional ? "?" : ""}`;
    case "number":
      if (isInteger(p.value)) {
        return optional
          ? `int.tryParse(${stringified})`
          : `int.parse(${stringified})`;
      }
      return optional
        ? `double.tryParse(${stringified})`
        : `double.parse(${stringified})`;
    case "boolean":
      return `${key} as bool${optional ? "?" : ""}`;
    case "object":
      if (Array.isArray(p.value)) {
        if (
          typeof p.dataType === "string" &&
          p.dataType.startsWith("List<dynamic>")
        ) {
          return `${key} as ${p.dataType}`;
        }
        const elementSample = p.value[0];
        const element = getDartFromJSON(
          {
            value:
              typeof p.dataType === "string" &&
              p.dataType.startsWith("List<double>") &&
              typeof elementSample === "number" &&
              isInteger(elementSample)
                ? 1.5
                : elementSample,
            required: true,
          },
          "el",
        );
        const mapped = `(${key} as List<Object?>).map((Object? el) => ${element}).toList()`;
        if (optional && p.dataType) {
          return `${key} == null ? ${checkType(p.dataType)} : ${mapped}`;
        }
        return mapped;
      }

      return key;
    default:
      return key;
  }
}

function toDartStringLiteral(value) {
  const escaped = String(value)
    .replace(/\\/g, () => "\\\\")
    .replace(/'/g, () => "\\'")
    .replace(/\$/g, () => "\\$")
    .replace(/\r/g, () => "\\r")
    .replace(/\n/g, () => "\\n");
  return `'${escaped}'`;
}

function toDartEnumMember(value) {
  if (typeof value !== "string") return null;
  const parts = value
    .trim()
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
  if (parts.length === 0) return null;
  let member = parts[0].charAt(0).toLowerCase() + parts[0].slice(1);
  for (let i = 1; i < parts.length; i++) {
    member += parts[i].charAt(0).toUpperCase() + parts[i].slice(1);
  }
  if (!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(member)) return null;
  if (DART_KEYWORDS.has(member)) return null;
  return member;
}

function getToMAP(dataType) {
  switch (dataType) {
    case "int":
    case "int?":
      return `.toString()`;
    case "TimeOfDay":
    case "TimeOfDay?":
      return `.toDateTime()`;

    case "double":
    case "double?":
      return `.toStringAsFixed(2)`;

    default:
      return "";
  }
}

module.exports = {
  isDate,
  isTimeOfDay,
  isInteger,
  isValidEmail,
  isValidURL,
  getRandomIntInclusive,
  getRandomFactory,
  isValidPhoneNumber,
  getAdditionalParameters,
  removeQuestion,
  toJsonForClass,
  fromJsonForClass,
  isOptionalDataType,
  getDartFromJSON,
  getToMAP,
  listRegExp,
  toDartStringLiteral,
  toDartEnumMember,
};
