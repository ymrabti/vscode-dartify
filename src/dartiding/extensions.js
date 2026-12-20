const { yesPlease } = require("..");
const { headerImports, lines } = require("./shared");

module.exports = function generateExtensions({
  classInfo,
  genForms,
  basename,
  projectName,
  useSeparate,
}) {
  const headers = headerImports(projectName, {
    separate: useSeparate,
    basename,
    classesImport: true,
  });
  const forms = genForms === yesPlease;
  return `
${headers}

    ${classInfo.class
      .map((myClass) => {
        const className = myClass.className;
        const classNameEnum = `${className}Enum`;
        const params = [...myClass.parameters];
        const translationCases = lines(
          params,
          (parameter) => `case ${classNameEnum}.${parameter.name}:
        
        return translate(AppTranslation.${parameter.name});`,
        );
        const sortBranches = lines(
          params.filter((e) => e.sortable && e.sort),
          (parameter) => `if(caseField == ${classNameEnum}.${parameter.name}){
            ${parameter.dataType} akey = a.${parameter.name};
            ${parameter.dataType} bkey = b.${parameter.name};
            ${parameter.sort}
          }`,
        );
        return `

${
  forms
    ? `extension ${classNameEnum}X on ${classNameEnum}{
    String get labelTranslation{
    switch(this){
    ${translationCases}
            default:
        return name;
            }
    }
    String get hintTranslation{
    switch(this){
    ${translationCases}
            default:
        return name;
            }
    }
}`
    : ""
}

extension ${className}Sort on List<${className}>{
    List<${className}> sorty(${className}Enum caseField, {bool desc = false}){
      // Return a new list; only fields marked with $ are sortable.
      return List.of(this)
      ..sort((${className} a, ${className} b) {
        int fact = desc ? -1 : 1;
        
          ${sortBranches}
            return 0;
        
      });
  }
}
      `;
      })
      .join("\n")}
  
     `;
};
