const { yesPlease } = require("..");
const {
  getRandomFactory,
  toJsonForClass,
  fromJsonForClass,
  getDartFromJSON,
  getToMAP,
  toDartStringLiteral,
} = require("../functions");
const { headerImports, lines } = require("./shared");

module.exports = function generateClasses({
  classInfo,
  genForms,
  jsonWild,
  basename,
  projectName,
  useSeparate,
}) {
  const forms = genForms === yesPlease;
  const rootJson =
    typeof jsonWild === "string" ? JSON.parse(jsonWild) : jsonWild;
  const rootHasId =
    rootJson != null &&
    typeof rootJson === "object" &&
    !Array.isArray(rootJson) &&
    Object.prototype.hasOwnProperty.call(rootJson, "id");
  const syntheticRootId = forms && !rootHasId;
  const allParams = classInfo.class.flatMap((cls) => cls.parameters);
  const hasLists = allParams.some((p) => p.isArray);
  const hasTimeOfDay = allParams.some((p) => p.dataType.includes("TimeOfDay"));
  const hasNullable = allParams.some((p) => p.dataType.endsWith("?"));
  const imports = forms
    ? headerImports(projectName, {
        forms: true,
        lists: hasLists,
        separate: useSeparate,
        basename,
      })
    : headerImports(projectName, {
        lists: hasLists,
        separate: useSeparate,
        basename,
        material: hasTimeOfDay,
      });
  const fromJsonExpression = (parameter, jsonKey) =>
    parameter.inbuilt
      ? getDartFromJSON(parameter, jsonKey)
      : fromJsonForClass(parameter, jsonKey);
  const toJsonExpression = (parameter) =>
    parameter.inbuilt
      ? parameter.name
      : toJsonForClass(parameter, parameter.className);

  return `${imports}

${hasNullable ? `const Object _dartifyUnset = Object();` : ""}

/*
${JSON.stringify(rootJson, (key, value) => value, 4)}
*/
    ${classInfo.class
      .map((myClass, indx) => {
        const className = myClass.className;
        const classNameEnum = `${className}Enum`;
        const params = [...myClass.parameters];
        const rootClass = indx == 0;
        const superId = rootClass && syntheticRootId;
        return `

class ${className}${rootClass && forms ? " extends PharmagestAbstractModel" : ""} {
${lines(
  params,
  (parameter) => `    final ${parameter.dataType} ${parameter.name};`,
)}

     ${className}({
    ${superId ? "required super.id," : ""}
        ${lines(
          params,
          (parameter) =>
            `\t\t${parameter.required ? "required" : ""} this.${parameter.name},`,
        )}
    });

    ${className} copyWith({
        ${lines(params, (parameter) => {
          if (parameter.dataType.endsWith("?")) {
            return `\t\tObject? ${parameter.name} = _dartifyUnset, `;
          }
          const paramDtype =
            parameter.dataType + (parameter.dataType === "dynamic" ? "" : "?");
          return `\t\t${paramDtype} ${parameter.name}, `;
        })}}){
        return ${className}(
        ${superId ? "id: id," : ""}
        ${lines(params, (parameter) => {
          if (parameter.dataType.endsWith("?")) {
            const value =
              parameter.dataType === "dynamic" ||
              parameter.dataType === "dynamic?"
                ? parameter.name
                : `${parameter.name} as ${parameter.dataType}`;
            return `${parameter.name}: identical(${parameter.name}, _dartifyUnset) ? this.${parameter.name} : ${value},`;
          }
          return `${parameter.name}: ${parameter.name} ?? this.${parameter.name},`;
        })}
        );
    }
    
    ${rootClass && forms ? "@override" : ""}
    Map<String,Object?> toJson(){
        return <String, Object?>{
            ${lines(params, (parameter) => {
              const nullSafety = parameter.required
                ? ""
                : `if (${parameter.name} != null) `;
              return `${nullSafety}${toDartStringLiteral(parameter.wireName)}: ${toJsonExpression(parameter)},`;
            })}
        };
    }

    ${rootClass && forms ? "@override" : ""}
    ${
      forms
        ? `Map<String,Object?> toMap(){
        return <String, Object?>{
            ${lines(params, (parameter) => {
              const nullSafety = parameter.required
                ? ""
                : `if (${parameter.name} != null) `;
              const value = parameter.enumName
                ? `${parameter.name}.map((e) => e.wireName).toList()`
                : `${parameter.name}${getToMAP(parameter.dataType)}`;
              return `${nullSafety}${classNameEnum}.${parameter.name}.name: ${value},`;
            })}
        };
    }`
        : ""
    }

    factory ${className}.fromJson(Map<String , Object?> json){
        return ${className}(
    ${superId ? `id: json['id'] as String?,` : ""}
            ${lines(params, (parameter) => {
              const keyExpr = `json[${toDartStringLiteral(parameter.wireName)}]`;
              return `${parameter.name}: ${fromJsonExpression(parameter, keyExpr)},`;
            })}
        );
    }

   ${
     forms
       ? ` factory ${className}.fromMap(Map<String , Object?> json, {String? id}){
        return ${className}(
    ${superId ? "id: id ?? faker.guid.guid()," : ""}
            ${lines(params, (parameter) => {
              const keyExpr = `json[${classNameEnum}.${parameter.name}.name]`;
              return `${parameter.name}: ${fromJsonExpression(parameter, keyExpr)},`;
            })}
        );
    }`
       : ""
   }

   ${
     forms
       ? `factory ${className}.random(){
        return ${className}(
    ${superId ? "id: faker.guid.guid()," : ""}
            ${lines(params, (parameter) => {
              const randomValue =
                parameter.enumName && parameter.required
                  ? `${parameter.enumName}.values.toList()`
                  : getRandomFactory(
                      parameter.value,
                      parameter.name,
                      parameter.dataType,
                      !parameter.required,
                    );
              return `${parameter.name}: ${randomValue},`;
            })}
        );
    }`
       : ""
   }

    @override
    String toString(){
        ${
          forms
            ? `return PowerJSON(toJson()).toText();`
            : `return toJson().toString();`
        }
    }


    @override
    bool operator ==(Object other){
        return other is ${className} && 
            other.runtimeType == runtimeType &&//
            ${params.map((parameter) => parameter.comparable).join(" &&// \n")};
    }
      
    @override
    int get hashCode {
        // Hash every field; Object.hash is capped at 20 arguments.
        return Object.hashAll([
            runtimeType,
            ${params.map((parameter) => parameter.name).join(", \n            ")},
        ]);
    }

${
  rootClass && forms
    ? `@override
  List<String> searchFields() {
    return <String>[${params
      .filter((e) => e.inbuilt && e.includeSearch)
      .map((e) => `'\$${e.name}'`)}];
  }`
    : ""
}

}



      `;
      })
      .join("\n")}
  
     `;
};
