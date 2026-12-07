import assert from "node:assert/strict";
import { DEFAULT_LAB_TEMPLATES } from "../src/lib/labTemplateRegistry";
import { resolveMedicalFitnessTests } from "../src/lib/medicalFitnessCertificate";
import { generateMedicalFitnessCertificatePdf } from "../src/lib/medicalFitnessCertificatePdf";

const templates = DEFAULT_LAB_TEMPLATES;
const groups = resolveMedicalFitnessTests(templates);

assert.equal(groups.length, 7);
assert.equal(groups.find((group) => group.id === "hbsag")?.sources[0]?.template.code, "HBSAG_HCV");
assert.deepEqual(
  groups.find((group) => group.id === "anti_hcv")?.sources[0]?.parameters.map((parameter) => parameter.name),
  ["Anti-HCV (Hepatitis C Antibody)"]
);
assert.equal(groups.find((group) => group.id === "hiv")?.sources[0]?.template.code, "HIV");
assert.deepEqual(
  groups.find((group) => group.id === "blood_cp_esr")?.sources.map((source) => source.template.code),
  ["BLOOD_CP"]
);
assert.ok(
  groups.find((group) => group.id === "blood_cp_esr")?.sources[0]?.parameters.some(
    (parameter) => parameter.name === "ESR (1st hour)" && parameter.unit === "mm/hr"
  )
);
assert.equal(groups.find((group) => group.id === "vdrl")?.sources[0]?.template.code, "VDRL");

const missingGroups = resolveMedicalFitnessTests(
  templates.filter((template) => !["HIV", "BLOOD_CP", "CBC"].includes(template.code))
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
