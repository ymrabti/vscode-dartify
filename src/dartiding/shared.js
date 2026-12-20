function lines(items, fn) {
  return items.map(fn).join("\n");
}

function headerImports(projectName, options = {}) {
  const {
    forms = false,
    lists = false,
    separate = false,
    basename = "",
    material = false,
    faker = false,
    powerGeoJson = false,
    classesImport = false,
  } = options;
  const imports = [];
  if (material) imports.push('import "package:flutter/material.dart";');
  if (lists)
    imports.push("import 'package:flutter/foundation.dart' show listEquals;");
  if (forms) imports.push(`import "package:${projectName}/lib.dart";`);
  if (faker) imports.push('import "package:faker/faker.dart";');
  if (powerGeoJson)
    imports.push('import "package:power_geojson/power_geojson.dart";');
  if (forms) {
    imports.push(
      'import "package:collection/collection.dart";',
      'import "package:flutter_screenutil/flutter_screenutil.dart";',
      'import "package:flutter_form_builder/flutter_form_builder.dart";',
      'import "package:gap/gap.dart";',
      'import "dart:async";',
      'import "package:form_plus/form_plus.dart";',
    );
  }
  if (separate) {
    imports.push(`import "${basename}.enums.dart";`);
    if (classesImport) imports.push(`import "${basename}.classes.dart";`);
  }
  return imports.join("\n");
}

module.exports = {
  lines,
  headerImports,
};
