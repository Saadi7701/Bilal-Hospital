import assert from "node:assert/strict";
import {
  DEFAULT_LAB_TEMPLATES,
  LabTemplateDef,
} from "../src/lib/labTemplateRegistry";
import { resolveMedicalFitnessTests } from "../src/lib/medicalFitnessCertificate";
import { generateMedicalFitnessCertificatePdf } from "../src/lib/medicalFitnessCertificatePdf";

const customTemplate = (code: string, name: string, parameterName: string): LabTemplateDef => ({
  code,
  name,
  category: "Laboratory",
  sampleType: "Serum",
  description: "",
  sections: [],
  parameters: [{
    parameterId: code.toLowerCase(),
    name: parameterName,
    inputType: "TEXT",
    displayOrder: 1,
  }],
});

const templates = [
  ...DEFAULT_LAB_TEMPLATES,
  customTemplate("HIV_SCREEN", "HIV Screening", "HIV 1 & 2 Antibody"),
  customTemplate("ESR", "Erythrocyte Sedimentation Rate", "ESR"),
];
const groups = resolveMedicalFitnessTests(templates);

assert.equal(groups.length, 7);
assert.equal(groups.find((group) => group.id === "hbsag")?.sources[0]?.template.code, "HBSAG_HCV");
assert.deepEqual(
  groups.find((group) => group.id === "anti_hcv")?.sources[0]?.parameters.map((parameter) => parameter.name),
  ["Anti-HCV (Hepatitis C Antibody)"]
);
assert.equal(groups.find((group) => group.id === "hiv")?.sources[0]?.template.code, "HIV_SCREEN");
assert.deepEqual(
  groups.find((group) => group.id === "blood_cp_esr")?.sources.map((source) => source.template.code),
  ["BLOOD_CP", "ESR"]
);
assert.equal(groups.find((group) => group.id === "vdrl")?.sources[0]?.template.code, "VDRL");

const missingGroups = resolveMedicalFitnessTests(
  templates.filter((template) => template.code !== "HIV_SCREEN" && template.code !== "ESR")
);
assert.equal(missingGroups.find((group) => group.id === "hiv")?.sources.length, 0);
assert.equal(missingGroups.find((group) => group.id === "blood_cp_esr")?.sources.length, 0);

const pdf = generateMedicalFitnessCertificatePdf({
  certificateId: "MFC-TEST",
  issuedDate: "2026-03-01",
  collectionDate: "2026-03-01",
  patient: {
    fullName: "Test Patient",
    mrNumber: "MR-0001",
    age: 30,
    gender: "Female",
  },
  tests: groups.map((group) => ({
    id: group.id,
    label: group.label,
    fields: group.sources.flatMap((source) =>
      source.parameters.map((parameter) => ({
        name: parameter.name,
        value: parameter.parameterId === "vdrl_result" ? "Non-reactive" : "Test result",
      }))
    ),
  })),
  fitnessStatus: "PENDING",
  physicianName: "",
  physicianQualification: "",
  physicianRegistration: "",
  preparedBy: "Lab Staff",
  notes: "",
});
assert.ok(pdf.subarray(0, 5).toString("ascii") === "%PDF-");

console.log("Medical fitness certificate tests passed.");
