const { yesPlease } = require("..");
const { headerImports, lines } = require("./shared");

function formCreationWidget(className, classNameEnum, params) {
  return `class ${className}FormCreation extends StatefulWidget {
  const ${className}FormCreation({
    Key? key,
    this.initial = const {},
    required this.submit,
}) : super(key: key);
  final Map<String, Object?> initial;
  final FutureOr<bool> Function(${className} data) submit;
  @override
  State<StatefulWidget> createState() {
    return _${className}FormCreationState();
  }
}
class _${className}FormCreationState extends State<${className}FormCreation>{
final GlobalKey<FormBuilderState> formKey = GlobalKey<FormBuilderState>();
final List<Widget> _formElements = [
${lines(
  params,
  (parameter) => `${parameter.entryClass}(
                    name: ${classNameEnum}.${parameter.name}.name ,
                    ${parameter.additional}
      hintText: ${classNameEnum}.${parameter.name}.hintTranslation ,
      label: ${classNameEnum}.${parameter.name}.labelTranslation ,
      optional: ${!parameter.required},
      ),`,
)}
];


  final ScrollController _scrollController = ScrollController();
  @override
  Widget build(BuildContext context) {
    return Scaffold(
    body:AppBarBuilderUI(
      reversed: true,
      scrollController: _scrollController,
      appBarContent: (context, opacity, offset) => Padding(
        padding: EdgeInsets.symmetric(vertical: 8.0.h),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text /** TV **/ (
              translate(AppTranslation.quickAcces),
              textAlign: TextAlign.center,
              textDirection: isArabic() ? TextDirection.rtl : TextDirection.ltr,
              locale: Get.locale,
              style: TextStyle(
                fontSize: getPropWidth(20),
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      ),
      builder: (context, opacity, offset) => FormBuilder(
        key: formKey,
        initialValue: widget.initial,
        autovalidateMode: AutovalidateMode.onUserInteraction,
        onChanged: () {
        },
        onWillPop: () async {
          return !formKey.dirty;
        },
        child: ReusableCustomScrollView(
          scrollController: _scrollController,
        fixedBottom: Padding(
            padding:  EdgeInsets.all(8.0.sp),
            child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
            TextButton(
                onPressed: () => formKey.resetAndBack(),
                child: Text /** TV **/ (
                translate(AppTranslation.cancel),
                textDirection: isArabic() ? TextDirection.rtl : TextDirection.ltr,
                locale: Get.locale,
                ),
            ),
            ElevatedButton(/* FormCreation */
                onPressed: () async{
                if (formKey.validateSave()) {
                    ${className} formValue = ${className}.fromMap(formKey.instantValue);
                    bool result = await widget.submit(formValue);
                    if (result) {
                        Get.back();
                      } 
                } 
                },
                  style: ButtonStyle(
                    backgroundColor: MaterialStatePropertyAll(primaryColor),
                    foregroundColor: MaterialStatePropertyAll(primaryColor.shade50),
                  ),
                child: Row(
                children: [
                    Text /** TV **/ (
                    translate(AppTranslation.valider),
                    textScaleFactor: 1.2,
                    textDirection: isArabic() ? TextDirection.rtl : TextDirection.ltr,
                    locale: Get.locale,
                    ),
                    Gap(10),
                    Gap(10.sp),
                    Icon(CupertinoIcons.checkmark_alt_circle),
                ],
                ),
            ),
        ],
        ),
          ),
        children: _formElements
              .mapIndexed(
                (i, e) => Padding(
                  padding: EdgeInsets.symmetric(horizontal: 8.0.w, vertical: i == 0 ? 140.h : 8.h),
                  child: e,
                ),
              )
              .toList()
              .reversed
              .toList(),
        ),
      ),
    ),);
  }

}`;
}

function formEditionWidget(className, classNameEnum, params) {
  return `class ${className}FormEdition extends StatefulWidget {
  const ${className}FormEdition({
    Key? key,
    required this.initial,
    required this.submit,
}) : super(key: key);
  final ${className} initial;
  final FutureOr<bool> Function(${className} data) submit;
  @override
  State<StatefulWidget> createState() {
    return _${className}FormEditionState();
  }
}
class _${className}FormEditionState extends State<${className}FormEdition>{
final GlobalKey<FormBuilderState> formKey = GlobalKey<FormBuilderState>();


  final ScrollController _scrollController = ScrollController();
  @override
  Widget build(BuildContext context) {
  final List<Widget> editionFormElements = [
                ${lines(
                  params,
                  (parameter) => `${parameter.entryClass}(
                        name: ${classNameEnum}.${parameter.name}.name ,
                        ${parameter.additional}
                    hintText: ${classNameEnum}.${parameter.name}.hintTranslation ,
                    label: ${classNameEnum}.${parameter.name}.labelTranslation ,
                    optional: ${!parameter.required},
                        formEdition: true,
                      ),`,
                )}
            formKey.showErrors,
            ];

    return Scaffold(
    body:AppBarBuilderUI(
      reversed: true,
      scrollController: _scrollController,
      appBarContent: (context, opacity, offset) => Padding(
        padding: EdgeInsets.symmetric(vertical: 8.0.h),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
              children: [
              Text /** TV **/ (
                translate(AppTranslation.quickAcces),
                textAlign: TextAlign.center,
                textDirection: isArabic() ? TextDirection.rtl : TextDirection.ltr,
                locale: Get.locale,
                style: TextStyle(
                  fontSize: getPropWidth(20),
                  fontWeight: FontWeight.bold,
                ),
               ),
          ],
        ),
      ),
      builder: (context, opacity, offset) => Padding(
                  padding: EdgeInsets.symmetric(horizontal: 8.0.w),
                  child: FormBuilder(
        key: formKey,
        initialValue: widget.initial.toMap(),
        autovalidateMode: AutovalidateMode.onUserInteraction,
        onChanged: () {
          try {
            // ${className} change = ${className}.from Map(formKey.instantValue);
            // change d.value = change != widget.initial;
          } catch (e) {
            // chang ed.value = true;
          }
        },
        onWillPop: () async {
              return !formKey.touched;
        },
        child: ReusableCustomScrollView(
          scrollController: _scrollController,
          fixedBottom: Padding(
                padding: EdgeInsets.all(8.0.sp),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    TextButton(
                onPressed: () => formKey.resetAndBack(),
                      child: Text /** TV **/ (
                        translate(AppTranslation.cancel),
                        textDirection: isArabic() ? TextDirection.rtl : TextDirection.ltr,
                        locale: Get.locale,
                      ),
                    ),
                    ElevatedButton(
                    onPressed: !formKey.touched?null:
                    () async {
                        if (formKey.validateSave()) {
                          ${className} formValue = ${className}.fromMap(formKey.instantValue,
                                  id: widget.initial.id,
                                );
                          bool result = await widget.submit(formValue);
                          if (result) {
                          } else {
                          }
                        } else {
                        }
                      },
                        style: ButtonStyle(
                            backgroundColor: MaterialStatePropertyAll(formKey.formplusColorValue),
                            foregroundColor: MaterialStatePropertyAll(primaryColor.shade50),
                        ),
                      child: Row(
                        children: [
                          Text /** TV **/ (
                            translate(AppTranslation.valider),
                            textDirection: isArabic() ? TextDirection.rtl : TextDirection.ltr,
                            locale: Get.locale,
                          ),
                          Gap(10),
                          Icon(
                            CupertinoIcons.checkmark_alt_circle,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
          children: editionFormElements
              .joinByBuilder(
                (i) => Gap(i == 0 ? 30.h : 15.h),
              )
              .toList()
              .reversed
              .toList(),
        ),
      ),
                ),
    ),);
  }

}`;
}

module.exports = function generateViews({
  classInfo,
  genForms,
  basename,
  projectName,
  useSeparate,
}) {
  const forms = genForms === yesPlease;
  const headers = headerImports(projectName, {
    forms,
    lists: true,
    separate: useSeparate,
    basename,
    material: true,
    faker: true,
    powerGeoJson: true,
    classesImport: true,
  });
  return `
${headers}

    ${classInfo.class
      .map((myClass) => {
        const className = myClass.className;
        const classNameEnum = `${className}Enum`;
        const params = [...myClass.parameters];
        return `


${
  genForms === yesPlease
    ? `class ${className}_Views {
final ${className} model;

${className}_Views({required this.model});



    static Widget formCreation({Map<String, Object?> initial = const {}}) {
        return StoreBuilder<AppState>(
        builder: (context, store) {
            return ${className}FormCreation(
            initial: initial,
            submit: (${className} data) {
                store.dispatch(PharmAction_Abstr_ChangeList(items: [data], add: true));
                return true;
            },
            );
        },
        );
    }


    Widget formEdition() {
        return StoreBuilder<AppState>(
        builder: (context, store) {
            return ${className}FormEdition(
            initial: model,
            submit: (data) {
                store.dispatch(PharmAction_Abstr_Update(item: data));
                return true;
            },
            );
        },
        );
    }

}`
    : ""
}


${forms ? formCreationWidget(className, classNameEnum, params) : ""}

${forms ? formEditionWidget(className, classNameEnum, params) : ""}

      `;
      })
      .join("\n")}
  
     `;
};
