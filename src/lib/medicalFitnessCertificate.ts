import { LabTemplateDef, LabTemplateParamDef } from "./labTemplateRegistry";

export const MEDICAL_FITNESS_TEST_IDS = [
  "hbsag",
  "anti_hcv",
  "hiv",
  "blood_cp_esr",
  "urine_re",
  "blood_group",
  "vdrl",
] as const;

export type MedicalFitnessTestId = (typeof MEDICAL_FITNESS_TEST_IDS)[number];

export interface MedicalFitnessTemplateSource {
  template: LabTemplateDef;
  parameters: LabTemplateParamDef[];
}

export interface MedicalFitnessTestGroup {
  id: MedicalFitnessTestId;
  label: string;
  sources: MedicalFitnessTemplateSource[];
}

function getTemplateText(template: LabTemplateDef): string {
  return [
    template.code,
    template.name,
    template.fullForm || "",
    ...template.parameters.map((parameter) => parameter.name),
  ].join(" ");
}

function bestTemplate(
  templates: LabTemplateDef[],
  scoreTemplate: (template: LabTemplateDef) => number
): LabTemplateDef | undefined {
  return templates
    .map((template, index) => ({ template, index, score: scoreTemplate(template) }))
    .filter((match) => match.score > 0)
    .sort((left, right) => right.score - left.score || left.index - right.index)[0]?.template;
}

function nonHeadingParameters(template: LabTemplateDef): LabTemplateParamDef[] {
  return [...template.parameters]
    .filter((parameter) => parameter.inputType !== "HEADING")
    .sort((left, right) => left.displayOrder - right.displayOrder);
}

function source(
  template: LabTemplateDef | undefined,
  parameters?: LabTemplateParamDef[]
): MedicalFitnessTemplateSource[] {
  if (!template) return [];
  const selected = (parameters || nonHeadingParameters(template))
    .filter((parameter) => parameter.inputType !== "HEADING")
    .sort((left, right) => left.displayOrder - right.displayOrder);
  return selected.length ? [{ template, parameters: selected }] : [];
}

function parameterMatchScore(
  template: LabTemplateDef,
  expression: RegExp,
  preferredCodes: string[] = []
): number {
  const matchingParameters = template.parameters.filter((parameter) => expression.test(parameter.name));
  if (!matchingParameters.length && !expression.test(getTemplateText(template))) return 0;
  const preferred = preferredCodes.includes(template.code.toUpperCase()) ? 1000 : 0;
  return preferred + Math.max(matchingParameters.length, 1);
}

function isEsrParameter(parameter: LabTemplateParamDef): boolean {
  return /(?:^|[^a-z])esr(?:[^a-z]|$)|erythrocyte\s+sedimentation/i.test(parameter.name);
}

function matchingParameters(
  template: LabTemplateDef | undefined,
  expression: RegExp
): LabTemplateParamDef[] | undefined {
  const matches = template?.parameters.filter((parameter) =>
    parameter.inputType !== "HEADING" && expression.test(parameter.name)
  ) || [];
  return matches.length ? matches : undefined;
}

export function resolveMedicalFitnessTests(templates: LabTemplateDef[]): MedicalFitnessTestGroup[] {
  const hbsagTemplate = bestTemplate(templates, (template) =>
    parameterMatchScore(template, /hbsag|hepatitis\s+b.*surface/i, ["HBSAG_HCV"])
  );
  const hbsagParameters = matchingParameters(hbsagTemplate, /hbsag|hepatitis\s+b.*surface/i);

  const antiHcvTemplate = bestTemplate(templates, (template) =>
    parameterMatchScore(
      template,
      /anti[\s-]*hcv|hepatitis\s+c|(?:^|[^a-z])hcv(?:[^a-z]|$)/i,
      ["HBSAG_HCV"]
    )
  );
  const antiHcvParameters = matchingParameters(
    antiHcvTemplate,
    /anti[\s-]*hcv|hepatitis\s+c|(?:^|[^a-z])hcv(?:[^a-z]|$)/i
  );

  const hivTemplate = bestTemplate(templates, (template) =>
    parameterMatchScore(
      template,
      /(?:^|[^a-z])hiv(?:[^a-z]|$)|human\s+immunodeficiency/i,
      ["HIV"]
    )
  );

  const bloodCpTemplate = bestTemplate(templates, (template) => {
    const text = getTemplateText(template);
    if (/\bblood\s*(?:complete\s*)?cp\b|\bblood\s+complete\s+picture\b|\bcomplete\s+blood\s+(?:count|picture)\b/i.test(text)) {
      const hasEsrResult = template.parameters.some(isEsrParameter);
      if (hasEsrResult) return 3000 + (template.code.toUpperCase() === "BLOOD_CP" ? 1 : 0);
      if (template.code.toUpperCase() === "BLOOD_CP") return 2000;
      return 100;
    }
    return 0;
  });
  const bloodCpEsrParameters = bloodCpTemplate?.parameters.filter(isEsrParameter) || [];
  const esrTemplate = bloodCpEsrParameters.length
    ? bloodCpTemplate
    : bestTemplate(templates, (template) => {
        const parameterMatches = template.parameters.some(isEsrParameter);
        if (template.code.toUpperCase() === "ESR") return 1000;
        if (parameterMatches) return 100 + (template === bloodCpTemplate ? 0 : 1);
        return 0;
      });

  let bloodCpEsrSources: MedicalFitnessTemplateSource[] = [];
  if (bloodCpTemplate && esrTemplate === bloodCpTemplate) {
    bloodCpEsrSources = source(bloodCpTemplate);
  } else if (bloodCpTemplate && esrTemplate) {
    const esrParameters = esrTemplate.parameters.filter(isEsrParameter);
    bloodCpEsrSources = [
      ...source(bloodCpTemplate),
      ...source(esrTemplate, esrParameters.length ? esrParameters : undefined),
    ];
  }

  const urineTemplate = bestTemplate(templates, (template) => {
    const text = getTemplateText(template);
    if (template.code.toUpperCase() === "URINE_RE") return 2000;
    return /\burine\b/i.test(text) && /routine|r\/e|urine_re/i.test(text) ? 100 : 0;
  });

  const bloodGroupTemplate = bestTemplate(templates, (template) => {
    const text = getTemplateText(template);
    if (template.code.toUpperCase() === "BLOOD_GROUP") return 2000;
    return /blood group|abo blood grouping/i.test(text) ? 100 : 0;
  });

  const vdrlTemplate = bestTemplate(templates, (template) => {
    if (template.code.toUpperCase() === "VDRL") return 2000;
    const text = getTemplateText(template);
    return /\bvdrl\b/i.test(text) ? 100 : 0;
  });

  return [
    { id: "hbsag", label: "HBsAg", sources: source(hbsagTemplate, hbsagParameters) },
    { id: "anti_hcv", label: "Anti-HCV", sources: source(antiHcvTemplate, antiHcvParameters) },
    { id: "hiv", label: "HIV", sources: source(hivTemplate) },
    { id: "blood_cp_esr", label: "Blood CP & ESR", sources: bloodCpEsrSources },
    { id: "urine_re", label: "Urine R/E", sources: source(urineTemplate) },
    { id: "blood_group", label: "Blood Group", sources: source(bloodGroupTemplate) },
    { id: "vdrl", label: "VDRL (Syphilis Screen)", sources: source(vdrlTemplate) },
  ];
}
