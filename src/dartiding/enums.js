const { toDartStringLiteral } = require("../functions");
const { lines } = require("./shared");

module.exports = function generateEnums({ classInfo }) {
  const fieldEnums = classInfo.class.map((myClass) => {
    const classNameEnum = `${myClass.className}Enum`;
    return `

enum ${classNameEnum}{
    ${lines(myClass.parameters, (parameter) => `${parameter.name},`)}
    none,
}

      `;
  });
  const valueEnums = (classInfo.valueEnums || []).map(
    (valueEnum) => `enum ${valueEnum.name} {
    ${valueEnum.values
      .map(({ member, value }) => `${member}(${toDartStringLiteral(value)})`)
      .join(",\n    ")};

    const ${valueEnum.name}(this.wireName);
    final String wireName;

    static ${valueEnum.name} fromWire(String value) =>
        ${valueEnum.name}.values.firstWhere((e) => e.wireName == value);
}
`,
  );
  return `

    
    ${fieldEnums.join("\n")}

${valueEnums.join("\n")}
  
     `;
};
