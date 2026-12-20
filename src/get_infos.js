const {
  isDate,
  isTimeOfDay,
  isInteger,
  getAdditionalParameters,
  toDartEnumMember,
} = require("./functions");

const VALUE_ENUM_MIN_DISTINCT = 2;
const VALUE_ENUM_MAX_DISTINCT = 10;

/**
 * @typedef {Object} DartParameter
 * @property {string} name Dart field name.
 * @property {string} wireName Original JSON key used by toJson/fromJson.
 * @property {string} dataType Dart type, with `?` when nullable.
 * @property {boolean} required Whether the constructor parameter is required.
 * @property {any} value Sample JSON value.
 * @property {boolean} isArray Whether the sample value is a JSON array.
 * @property {boolean} sortable Whether the key ends with `$`.
 * @property {boolean} includeSearch Whether searchFields() includes the field.
 * @property {string} sort Dart comparator body used by sorty.
 * @property {string} comparable Dart equality expression.
 * @property {string} entryClass Form builder widget class.
 * @property {string} additional Extra form builder arguments.
 * @property {boolean} inbuilt Whether the type is a built-in Dart/Flutter type.
 * @property {string} className Nested class name when not inbuilt.
 * @property {string} [enumName] Value enum name for a string list.
 */

/**
 * @typedef {Object} DartClass
 * @property {string} className
 * @property {DartParameter[]} parameters
 */

/**
 * @typedef {Object} DartValueEnum
 * @property {string} name
 * @property {{member: string, value: string}[]} values
 */

module.exports = class JsonToDartClassInfo {
  /**
   * @param {any} json
   * @param {string} className
   * @param {(message: string) => void} [log]
   */
  constructor(json, className, log = () => {}) {
    this.log = log;
    this.DartifyClassData = {
      class: [],
      valueEnums: [],
    };
    this.usedClassNames = new Set([className]);
    this.usedEnumNames = new Set([`${className}Enum`]);
    this.DartifyClassData.class.push(this.getClassInfo(json, className));
    // Analysis is complete: reverse once into a new array (root first, then nested).
    this.DartifyClassData.class = [...this.DartifyClassData.class].reverse();
  }

  get result() {
    return this.DartifyClassData;
  }

  getClassInfo(data, className = "DartifyGeneratedDataModel") {
    const classDetails = {
      className: className,
      parameters: [],
    };

    for (const key in data) {
      if (!Object.prototype.hasOwnProperty.call(data, key)) continue;
      const value = data[key];
      const wireName = key;
      const isOptional = key.startsWith("_");
      const name = this.getDartParameterName(key);
      const typeInfo = this.handleMap(value, key, className);
      const suffix = isOptional && !typeInfo.dataType.endsWith("?") ? "?" : "";
      const dartType = `${typeInfo.dataType}${suffix}`;
      const isArr = Array.isArray(value);
      if (name !== wireName) {
        this.log(`${className}.${name}: wire name "${wireName}"`);
      }
      classDetails.parameters.push({
        required: !isOptional,
        name: name,
        wireName: wireName,
        sort: this.getSort(value, key, isOptional),
        sortable: key.endsWith("$"),
        value: value,
        isArray: isArr,
        dataType: dartType,
        comparable: this.getComparable(name, isArr),
        entryClass: this.getEntryClass(value, dartType),
        additional: getAdditionalParameters(
          value,
          dartType,
          name,
          isOptional,
          1,
          typeInfo.enumName,
        ),
        inbuilt: typeInfo.inbuilt,
        includeSearch: key.endsWith("$"),
        className: typeInfo.className || "",
        enumName: typeInfo.enumName,
      });
    }
    return classDetails;
  }

  getDartDataType(value, key, parentClassName) {
    switch (typeof value) {
      case "string":
        if (isDate(value)) {
          this.log(`${key}: sample treated as DateTime`);
          return {
            dataType: "DateTime",
            inbuilt: true,
            className: "",
          };
        } else if (isTimeOfDay(value)) {
          this.log(`${key}: sample treated as TimeOfDay`);
          return {
            dataType: "TimeOfDay",
            inbuilt: true,
            className: "",
          };
        }
        return {
          dataType: "String",
          inbuilt: true,
          className: "",
        };
      case "number":
        if (isInteger(value)) {
          return {
            dataType: "int",
            inbuilt: true,
            className: "",
          };
        }
        return {
          dataType: "double",
          inbuilt: true,
          className: "",
        };
      case "boolean":
        return {
          dataType: "bool",
          inbuilt: true,
          className: "",
        };
      case "object":
        if (Array.isArray(value)) {
          return this.handleList(value, key, parentClassName);
        }

        if (value === null) {
          return {
            dataType: "dynamic?",
            inbuilt: true,
            className: "",
          };
        }
        return {
          dataType: "dynamic",
          inbuilt: true,
          className: "",
        };
      default:
        return {
          dataType: "dynamic",
          inbuilt: true,
          className: "",
        };
    }
  }

  getComparable(name, isArr) {
    return isArr
      ? `listEquals(other.${name}, ${name})`
      : `other.${name} == ${name}`;
  }

  getEntryClass(value, cls) {
    switch (typeof value) {
      case "string":
        if (isDate(value)) {
          return "FormPlusDateTimeField";
        } else if (isTimeOfDay(value)) {
          return "FormPlusDateTimeField";
        }
        /* else if (isValidPhoneNumber(value)) {
                    return 'FormPlusPhoneField';
                } */
        return "FormPlusTextField";
      case "number":
        if (isInteger(value)) {
          return "FormPlusNumericField<int>";
        }
        return "FormPlusNumericField<double>";
      case "boolean":
        return "FormPlusCheckbox";
      default:
        const local =
          typeof cls == "object" && !Array.isArray(cls)
            ? cls
            : cls.replace("List<", "").replace(">", "");
        return `FormPlusSearchableDropdown<${local}, dynamic>`;
    }
  }

  getSort(value, key, optional) {
    const ab = optional ? `if (akey == null || bkey == null) return 0;` : "";
    switch (typeof value) {
      case "string":
        if (isDate(value)) {
          return `
                    ${ab}
                    return fact * akey.compareTo(bkey);`;
        } else if (isTimeOfDay(value)) {
          return `
                    ${ab}
                        int aValue = akey.hour * 60 + akey.minute;
                        int bValue = bkey.hour * 60 + bkey.minute;
                        return  fact * (aValue - bValue);`;
        } else {
          return `
                    ${ab}
                    return fact * akey.compareTo(bkey);`;
        }
      case "number":
        if (isInteger(value)) {
          return `
                    ${ab}return fact * (akey - bkey);`;
        }
        return `
                    ${ab}
                    return fact * akey.compareTo(bkey);`;
      case "boolean":
        return `
                ${ab}
                int aValue = akey ? 1 : 0;
                int bValue = bkey ? 1 : 0;
                return fact * (aValue - bValue);
                `;
      default:
        return "";
    }
  }

  handleMap(dataType, key, parentClassName) {
    if (
      dataType !== null &&
      typeof dataType === "object" &&
      !Array.isArray(dataType)
    ) {
      const baseName = this.getDartClassName(key);
      const candidateName = this.uniqueClassName(baseName);
      const classCount = this.DartifyClassData.class.length;
      const enumCount = this.DartifyClassData.valueEnums.length;
      const usedClassSnapshot = new Set(this.usedClassNames);
      const usedEnumSnapshot = new Set(this.usedEnumNames);
      this.usedClassNames.add(candidateName);
      this.usedEnumNames.add(`${candidateName}Enum`);
      const data = this.getClassInfo(dataType, candidateName);
      const duplicateClass = this.checkIsDuplicateClass(
        this.DartifyClassData.class,
        data,
      );
      if (duplicateClass != null) {
        this.DartifyClassData.class.length = classCount;
        this.DartifyClassData.valueEnums.length = enumCount;
        this.usedClassNames = usedClassSnapshot;
        this.usedEnumNames = usedEnumSnapshot;
        this.log(`${key}: reused class ${duplicateClass.className}`);
        return {
          className: duplicateClass.className,
          dataType: duplicateClass.className,
          inbuilt: false,
        };
      }

      this.DartifyClassData.class.push(data);
      if (candidateName !== baseName) {
        this.log(`${key}: class name collision → ${candidateName}`);
      }
      return {
        className: candidateName,
        dataType: candidateName,
        inbuilt: false,
      };
    }
    return this.getDartDataType(dataType, key, parentClassName);
  }

  handleList(dataType, key, parentClassName) {
    if (dataType.length === 0) {
      this.log(`${key}: empty list → List<dynamic>`);
      return {
        dataType: "List<dynamic>",
        inbuilt: true,
        className: "",
      };
    }
    const tags = dataType.map((element) => this.elementTag(element));
    if (tags.some((tag) => tag !== tags[0])) {
      this.log(`${key}: heterogeneous list → List<dynamic>`);
      return {
        dataType: "List<dynamic>",
        inbuilt: true,
        className: "",
      };
    }
    const first = dataType[0];
    if (tags[0] === "number") {
      const isDouble = dataType.some((element) => !isInteger(element));
      return {
        dataType: `List<${isDouble ? "double" : "int"}>`,
        inbuilt: true,
        className: "",
      };
    }
    if (typeof first === "string") {
      const distinctValues = [...new Set(dataType)];
      if (
        distinctValues.length >= VALUE_ENUM_MIN_DISTINCT &&
        distinctValues.length <= VALUE_ENUM_MAX_DISTINCT
      ) {
        const enumDeclaration = this.createValueEnum(
          distinctValues,
          key,
          parentClassName,
        );
        if (enumDeclaration) {
          this.DartifyClassData.valueEnums.push(enumDeclaration);
          this.usedEnumNames.add(enumDeclaration.name);
          return {
            dataType: `List<${enumDeclaration.name}>`,
            inbuilt: false,
            className: "",
            enumName: enumDeclaration.name,
          };
        }
      }
    }
    const elementType = this.handleMap(first, key, parentClassName);
    return {
      dataType: `List<${elementType.dataType}>`,
      inbuilt: elementType.inbuilt,
      className: elementType.className,
      enumName: elementType.enumName,
    };
  }

  elementTag(value) {
    if (value === null) return "null";
    if (Array.isArray(value)) return "List";
    switch (typeof value) {
      case "string":
        if (isDate(value)) return "DateTime";
        if (isTimeOfDay(value)) return "TimeOfDay";
        return "String";
      case "number":
        return "number";
      case "boolean":
        return "bool";
      case "object":
        return `Object{${Object.keys(value).sort().join(",")}}`;
      default:
        return "dynamic";
    }
  }

  createValueEnum(values, key, parentClassName) {
    const members = [];
    const seenMembers = new Set();
    for (const value of values) {
      const member = toDartEnumMember(value);
      if (!member || seenMembers.has(member)) return null;
      seenMembers.add(member);
      members.push({ member, value });
    }
    if (members.length === 0) return null;
    const baseName = `${parentClassName}${this.getDartClassName(key)}Enum`;
    const name = this.uniqueEnumName(baseName);
    return { name, values: members };
  }

  uniqueClassName(baseName) {
    if (!this.usedClassNames.has(baseName)) return baseName;
    let suffix = 2;
    while (this.usedClassNames.has(`${baseName}${suffix}`)) suffix++;
    return `${baseName}${suffix}`;
  }

  uniqueEnumName(baseName) {
    const isTaken = (name) =>
      this.usedEnumNames.has(name) || this.usedClassNames.has(name);
    if (!isTaken(baseName)) return baseName;
    let suffix = 2;
    while (isTaken(`${baseName}${suffix}`)) suffix++;
    return `${baseName}${suffix}`;
  }

  getDartParameterName(name) {
    if (name == null || name == "")
      throw Error("Please Enter a Valid Parameter Name");
    let fieldName = name.startsWith("_") ? name.slice(1) : name;
    if (fieldName.endsWith("$")) fieldName = fieldName.slice(0, -1);
    const result = this.replaceUnderScoreWithTitle(fieldName);
    if (result === "") throw Error("Please Enter a Valid Parameter Name");
    return result;
  }

  getDartClassName(name) {
    if (name == null || name == "")
      throw Error("Please Enter a Valid Parameter Name");
    let cleanName = name.startsWith("_") ? name.slice(1) : name;
    if (cleanName.endsWith("$")) cleanName = cleanName.slice(0, -1);
    const result = this.replaceUnderScoreWithTitle(cleanName, true);
    if (result === "") throw Error("Please Enter a Valid Parameter Name");
    return result.charAt(0).toUpperCase() + result.slice(1);
  }

  replaceUnderScoreWithTitle(name, isClassName = false) {
    const format = isClassName
      ? /[`!@$%^&*()+\-_=\[\]{};':"\\|,.<>\/?~{0-9}]/
      : /[`!@$%^&*()+\-=\[\]{};':"\\|,.<>\/?~{0-9}]/;
    const firstChar = name.charAt(0);
    if (format.test(firstChar)) {
      name = name.replace(firstChar, "");
    }
    const splitter = isClassName
      ? /[`!@$%^&*()+\-_=\[\]{};':"\\|,.<>\/?~]/
      : /[`!@$%^&*()+\-_=\[\]{};':"\\|,.<>\/?~]/;
    const data = name.split(splitter);
    let finalString = "";
    if (data.length > 0) {
      data.forEach((part, index) => {
        finalString +=
          index !== 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part;
      });
    }
    return finalString;
  }

  checkIsDuplicateClass(array, search) {
    // Compare names and types only (ignore sample values and order).
    const key = (p) => `${p.name}:${p.dataType}`;
    const searchKey = search.parameters.map(key).sort().join("|");
    return array.find((data) => {
      const dataKey = data.parameters.map(key).sort().join("|");
      return dataKey === searchKey;
    });
  }
};
