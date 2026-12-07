export interface LabTemplateParamDef {
  parameterId: string;
  name: string;
  section?: string;
  unit?: string;
  referenceRange?: string;
  maleRange?: string;
  femaleRange?: string;
  inputType: "NUMBER" | "TEXT" | "SELECT" | "HEADING";
  options?: string[];
  defaultValue?: string;
  displayOrder: number;
  isRequired?: boolean;
}

export interface LabTemplateDef {
  code: string;
  name: string;
  fullForm?: string;
  category: string;
  sampleType: string;
  description: string;
  templateFileName?: string;
  sections: string[];
  parameters: LabTemplateParamDef[];
  defaultRemarks?: string;
  interpretationNotes?: string;
}

export const DEFAULT_LAB_TEMPLATES: LabTemplateDef[] = [
  {
    code: "CBC",
    name: "Complete Blood Count (CBC)",
    fullForm: "Blood Complete Picture (Blood CP / CBC)",
    templateFileName: "Blood cp.xls",
    category: "Hematology",
    sampleType: "Whole Blood (EDTA)",
    description: "Hematological Parameters & Complete Blood Picture Analysis.",
    sections: ["Heamatological Parameters"],
    defaultRemarks: "Sample processed according to standard pathology SOPs.",
    interpretationNotes: "Correlate clinically with patient symptoms.",
    parameters: [
      {
        parameterId: "tlc",
        name: "TLC (WBC's)",
        section: "Heamatological Parameters",
        unit: "10³ / µL",
        referenceRange: "Adult: 4.0 - 11.0, Infant: 6 - 18\nChildren(4 - 7 Yrs): 5 - 15\nChildren(8 - 12 Yrs): 5 - 13",
        inputType: "NUMBER",
        displayOrder: 1,
        isRequired: true,
      },
      {
        parameterId: "rbc",
        name: "RBC's",
        section: "Heamatological Parameters",
        unit: "10⁶ / µL",
        referenceRange: "M: 4.5 - 6.5, F: 3.8 - 5.8\nChildren: 4.0 - 5.4",
        inputType: "NUMBER",
        displayOrder: 2,
        isRequired: true,
      },
      {
        parameterId: "hb",
        name: "Hemoglobin",
        section: "Heamatological Parameters",
        unit: "g / dL",
        referenceRange: "M: 13.5 - 17.5, F: 12.0 - 16.0",
        inputType: "NUMBER",
        displayOrder: 3,
        isRequired: true,
      },
      {
        parameterId: "hct",
        name: "HCT",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "M: 40 - 54, F: 37-47",
        inputType: "NUMBER",
        displayOrder: 4,
      },
      {
        parameterId: "mcv",
        name: "MCV",
        section: "Heamatological Parameters",
        unit: "fL",
        referenceRange: "Adults:74 - 94, Childs:70 - 84",
        inputType: "NUMBER",
        displayOrder: 5,
      },
      {
        parameterId: "mch",
        name: "MCH",
        section: "Heamatological Parameters",
        unit: "pg",
        referenceRange: "27 - 32",
        inputType: "NUMBER",
        displayOrder: 6,
      },
      {
        parameterId: "mchc",
        name: "MCHC",
        section: "Heamatological Parameters",
        unit: "g / dL",
        referenceRange: "31 - 35",
        inputType: "NUMBER",
        displayOrder: 7,
      },
      {
        parameterId: "platelets",
        name: "Platelet Count",
        section: "Heamatological Parameters",
        unit: "10³ / µL",
        referenceRange: "150 - 400",
        inputType: "NUMBER",
        displayOrder: 8,
        isRequired: true,
      },
      {
        parameterId: "neutrophils",
        name: "Neutrophils",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "40 - 75 (Adults)",
        inputType: "NUMBER",
        displayOrder: 9,
      },
      {
        parameterId: "lymphocytes",
        name: "Lymphocytes",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "20 - 50 (Adults)",
        inputType: "NUMBER",
        displayOrder: 10,
      },
      {
        parameterId: "monocytes",
        name: "Monocytes",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "2 - 8 (Adults)",
        inputType: "NUMBER",
        displayOrder: 11,
      },
      {
        parameterId: "eosinophils",
        name: "Eosinophils",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "1 - 6 (Adults)",
        inputType: "NUMBER",
        displayOrder: 12,
      },
    ],
  },
  {
    code: "BLOOD_CP",
    name: "Blood Complete Picture (Blood CP)",
    fullForm: "Blood Complete Picture & Peripheral Smear Analysis",
    templateFileName: "Blood cp.xls",
    category: "Hematology",
    sampleType: "Whole Blood (EDTA)",
    description: "Detailed red cell, white cell, and platelet morphology report.",
    sections: ["Heamatological Parameters"],
    parameters: [
      {
        parameterId: "tlc",
        name: "TLC (WBC's)",
        section: "Heamatological Parameters",
        unit: "10³ / µL",
        referenceRange: "Adult: 4.0 - 11.0, Infant: 6 - 18\nChildren(4 - 7 Yrs): 5 - 15\nChildren(8 - 12 Yrs): 5 - 13",
        inputType: "NUMBER",
        displayOrder: 1,
        isRequired: true,
      },
      {
        parameterId: "rbc",
        name: "RBC's",
        section: "Heamatological Parameters",
        unit: "10⁶ / µL",
        referenceRange: "M: 4.5 - 6.5, F: 3.8 - 5.8\nChildren: 4.0 - 5.4",
        inputType: "NUMBER",
        displayOrder: 2,
        isRequired: true,
      },
      {
        parameterId: "hb",
        name: "Hemoglobin",
        section: "Heamatological Parameters",
        unit: "g / dL",
        referenceRange: "M: 13.5 - 17.5, F: 12.0 - 16.0",
        inputType: "NUMBER",
        displayOrder: 3,
        isRequired: true,
      },
      {
        parameterId: "hct",
        name: "HCT",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "M: 40 - 54, F: 37-47",
        inputType: "NUMBER",
        displayOrder: 4,
      },
      {
        parameterId: "mcv",
        name: "MCV",
        section: "Heamatological Parameters",
        unit: "fL",
        referenceRange: "Adults:74 - 94, Childs:70 - 84",
        inputType: "NUMBER",
        displayOrder: 5,
      },
      {
        parameterId: "mch",
        name: "MCH",
        section: "Heamatological Parameters",
        unit: "pg",
        referenceRange: "27 - 32",
        inputType: "NUMBER",
        displayOrder: 6,
      },
      {
        parameterId: "mchc",
        name: "MCHC",
        section: "Heamatological Parameters",
        unit: "g / dL",
        referenceRange: "31 - 35",
        inputType: "NUMBER",
        displayOrder: 7,
      },
      {
        parameterId: "platelets",
        name: "Platelet Count",
        section: "Heamatological Parameters",
        unit: "10³ / µL",
        referenceRange: "150 - 400",
        inputType: "NUMBER",
        displayOrder: 8,
        isRequired: true,
      },
      {
        parameterId: "neutrophils",
        name: "Neutrophils",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "40 - 75 (Adults)",
        inputType: "NUMBER",
        displayOrder: 9,
      },
      {
        parameterId: "lymphocytes",
        name: "Lymphocytes",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "20 - 50 (Adults)",
        inputType: "NUMBER",
        displayOrder: 10,
      },
      {
        parameterId: "monocytes",
        name: "Monocytes",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "2 - 8 (Adults)",
        inputType: "NUMBER",
        displayOrder: 11,
      },
      {
        parameterId: "eosinophils",
        name: "Eosinophils",
        section: "Heamatological Parameters",
        unit: "%",
        referenceRange: "1 - 6 (Adults)",
        inputType: "NUMBER",
        displayOrder: 12,
      },
    ],
  },
  {
    code: "LFT",
    name: "Liver Function Tests (LFT)",
    fullForm: "Liver Function Tests (Serum Bilirubin, SGPT/ALT, SGOT, ALP, Total Protein, Albumin)",
    templateFileName: "0584  ALT.xlsm",
    category: "Biochemistry",
    sampleType: "Serum",
    description: "Evaluation of liver enzyme and metabolic activity.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "bili_total", name: "Serum Bilirubin (Total)", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "0.2 - 1.2", inputType: "NUMBER", displayOrder: 1, isRequired: true },
      { parameterId: "bili_direct", name: "Serum Bilirubin (Direct)", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "0.0 - 0.3", inputType: "NUMBER", displayOrder: 2 },
      { parameterId: "bili_indirect", name: "Serum Bilirubin (Indirect)", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "0.2 - 0.9", inputType: "NUMBER", displayOrder: 3 },
      { parameterId: "sgpt", name: "SGPT / ALT", section: "Chemical Parameters", unit: "U/L", referenceRange: "Up to 45", maleRange: "Up to 45", femaleRange: "Up to 34", inputType: "NUMBER", displayOrder: 4, isRequired: true },
      { parameterId: "sgot", name: "SGOT / AST", section: "Chemical Parameters", unit: "U/L", referenceRange: "05 - 40", inputType: "NUMBER", displayOrder: 5 },
      { parameterId: "alk_phos", name: "Alkaline Phosphatase (ALP)", section: "Chemical Parameters", unit: "U/L", referenceRange: "80 - 290", inputType: "NUMBER", displayOrder: 6 },
      { parameterId: "total_protein", name: "Total Protein", section: "Chemical Parameters", unit: "g/dl", referenceRange: "6.0 - 8.3", inputType: "NUMBER", displayOrder: 7 },
      { parameterId: "albumin", name: "Serum Albumin", section: "Chemical Parameters", unit: "g/dl", referenceRange: "3.5 - 5.0", inputType: "NUMBER", displayOrder: 8 },
      { parameterId: "globulin", name: "Serum Globulin", section: "Chemical Parameters", unit: "g/dl", referenceRange: "2.3 - 3.5", inputType: "NUMBER", displayOrder: 9 },
      { parameterId: "ag_ratio", name: "A/G Ratio", section: "Chemical Parameters", unit: "Ratio", referenceRange: "1.0 - 2.2", inputType: "NUMBER", displayOrder: 10 },
    ],
  },
  {
    code: "RFT",
    name: "Renal Function Tests (RFT)",
    fullForm: "Renal Function Tests (Blood Urea & Serum Creatinine)",
    templateFileName: "RFTs-.xlsx",
    category: "Biochemistry",
    sampleType: "Serum",
    description: "Assessment of kidney filtration capacity.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "urea", name: "Urea", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "16 - 50", inputType: "NUMBER", displayOrder: 1, isRequired: true },
      { parameterId: "creatinine", name: "Creatinine", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "0.4 - 1.2", inputType: "NUMBER", displayOrder: 2, isRequired: true },
    ],
  },
  {
    code: "LIPID",
    name: "Lipid Profile",
    fullForm: "Complete Fasting Lipid Profile (Cholesterol, Triglycerides, HDL, LDL, VLDL)",
    templateFileName: "Lipid Profile..xls",
    category: "Biochemistry",
    sampleType: "Fasting Serum",
    description: "Cardiovascular lipid risk assessment.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "cholesterol", name: "Serum Cholesterol (Total)", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "130 - 200", inputType: "NUMBER", displayOrder: 1, isRequired: true },
      { parameterId: "triglycerides", name: "Serum Triglycerides", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "50 - 200", inputType: "NUMBER", displayOrder: 2, isRequired: true },
      { parameterId: "hdl", name: "HDL Cholesterol", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "35 - 65", maleRange: "35 - 55", femaleRange: "45 - 65", inputType: "NUMBER", displayOrder: 3 },
      { parameterId: "ldl", name: "LDL Cholesterol", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "Up to 150", inputType: "NUMBER", displayOrder: 4 },
      { parameterId: "vldl", name: "VLDL Cholesterol", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "10 - 40", inputType: "NUMBER", displayOrder: 5 },
      { parameterId: "chol_hdl_ratio", name: "Cholesterol / HDL Ratio", section: "Chemical Parameters", unit: "Ratio", referenceRange: "3.3 - 4.4", inputType: "NUMBER", displayOrder: 6 },
    ],
  },
  {
    code: "URINE_RE",
    name: "Urine Routine Examination (Urine R/E)",
    fullForm: "Urine Routine Examination & Microscopic Analysis (Urine R/E)",
    templateFileName: "Urine RE.xls",
    category: "Clinical Pathology",
    sampleType: "Fresh Urine Sample",
    description: "Physical, chemical, and microscopic examination of urine.",
    sections: ["Physico Chemical Analysis", "Microscopic Analysis"],
    parameters: [
      { parameterId: "color", name: "Colour", section: "Physico Chemical Analysis", inputType: "SELECT", options: ["Light Yellow", "Pale Yellow", "Yellow", "Dark Yellow", "Amber", "Reddish"], defaultValue: "Light Yellow", displayOrder: 1 },
      { parameterId: "appearance", name: "Appearance", section: "Physico Chemical Analysis", inputType: "SELECT", options: ["Clear", "Slightly Turbid", "Turbid"], defaultValue: "Clear", displayOrder: 2 },
      { parameterId: "sp_gravity", name: "Sp.Gravity", section: "Physico Chemical Analysis", referenceRange: "1.005 - 1.030", inputType: "TEXT", defaultValue: "1.015", displayOrder: 3 },
      { parameterId: "ph", name: "Ph", section: "Physico Chemical Analysis", referenceRange: "5.0 - 7.0", inputType: "TEXT", defaultValue: "6.0", displayOrder: 4 },
      { parameterId: "glucose", name: "Glucose", section: "Physico Chemical Analysis", inputType: "SELECT", options: ["Nil", "Trace", "+", "++", "+++", "++++"], defaultValue: "Nil", displayOrder: 5 },
      { parameterId: "proteins", name: "Proteins", section: "Physico Chemical Analysis", inputType: "SELECT", options: ["Nil", "Trace", "+", "++", "+++", "++++"], defaultValue: "Nil", displayOrder: 6 },
      { parameterId: "blood", name: "Blood", section: "Physico Chemical Analysis", inputType: "SELECT", options: ["Nil", "Trace", "+", "++", "+++"], defaultValue: "Nil", displayOrder: 7 },
      { parameterId: "ketones", name: "Ketones", section: "Physico Chemical Analysis", inputType: "SELECT", options: ["Nil", "Trace", "Positive"], defaultValue: "Nil", displayOrder: 8 },
      { parameterId: "leucocytes", name: "Leucocyte Esteras", section: "Physico Chemical Analysis", inputType: "SELECT", options: ["Nil", "+", "++", "+++"], defaultValue: "Nil", displayOrder: 9 },
      { parameterId: "bilirubin", name: "Bilirubin", section: "Physico Chemical Analysis", inputType: "SELECT", options: ["Nil", "Positive"], defaultValue: "Nil", displayOrder: 10 },
      { parameterId: "urobilinogen", name: "Urobilinogen", section: "Physico Chemical Analysis", inputType: "SELECT", options: ["Normal", "Increased"], defaultValue: "Normal", displayOrder: 11 },
      { parameterId: "pus_cells", name: "Pus Cells", section: "Microscopic Analysis", unit: "/HPF", referenceRange: "M: 0 - 3, F: 0 - 5 /HPF", inputType: "TEXT", defaultValue: "1-2", displayOrder: 12 },
      { parameterId: "rbcs", name: "Red Blood Cells", section: "Microscopic Analysis", unit: "/HPF", referenceRange: "0 - 2 /HPF", inputType: "TEXT", defaultValue: "Nil", displayOrder: 13 },
      { parameterId: "ep_cells", name: "Epithelial Cells", section: "Microscopic Analysis", unit: "/HPF", referenceRange: "M: 0 - 3, F: 0 - 10 /HPF", inputType: "TEXT", defaultValue: "Nil", displayOrder: 14 },
    ],
  },
  {
    code: "STOOL_RE",
    name: "Stool Routine Examination (Stool R/E)",
    fullForm: "Stool Routine Examination & Parasitology (Stool R/E)",
    templateFileName: "Stool RE.xls",
    category: "Microbiology",
    sampleType: "Stool Specimen",
    description: "Macroscopic and microscopic stool investigation.",
    sections: ["Physical Analysis", "Microscopic Analysis"],
    parameters: [
      { parameterId: "color", name: "Colour", section: "Physical Analysis", inputType: "SELECT", options: ["Brown", "Yellowish", "Dark Brown", "Greenish", "Blackish"], defaultValue: "Brown", displayOrder: 1 },
      { parameterId: "consistency", name: "Consistency", section: "Physical Analysis", inputType: "SELECT", options: ["Formed", "Semi-Formed", "Soft", "Loose", "Watery"], defaultValue: "Formed", displayOrder: 2 },
      { parameterId: "mucus", name: "Mucus", section: "Physical Analysis", inputType: "SELECT", options: ["Nil", "Present", "Abundant"], defaultValue: "Nil", displayOrder: 3 },
      { parameterId: "frank_blood", name: "Frank Blood", section: "Physical Analysis", inputType: "SELECT", options: ["Nil", "Present"], defaultValue: "Nil", displayOrder: 4 },
      { parameterId: "yeast_cells", name: "Yeast Cells", section: "Microscopic Analysis", unit: "/HPF", referenceRange: "Nil / Few", inputType: "TEXT", defaultValue: "Nil", displayOrder: 5 },
      { parameterId: "pus_cells", name: "Pus Cells", section: "Microscopic Analysis", unit: "/HPF", referenceRange: "Nil / Few", inputType: "TEXT", defaultValue: "Nil", displayOrder: 6 },
      { parameterId: "bacteria", name: "Bacteria", section: "Microscopic Analysis", inputType: "SELECT", options: ["Normal Flora", "Increased"], defaultValue: "Normal Flora", displayOrder: 7 },
      { parameterId: "rbcs", name: "Red Blood Cells", section: "Microscopic Analysis", unit: "/HPF", referenceRange: "Nil", inputType: "TEXT", defaultValue: "Nil", displayOrder: 8 },
      { parameterId: "undigested", name: "Undigested Particles", section: "Microscopic Analysis", inputType: "TEXT", defaultValue: "Nil", displayOrder: 9 },
      { parameterId: "ova", name: "Ova", section: "Microscopic Analysis", inputType: "TEXT", defaultValue: "Nil Seen", displayOrder: 10 },
      { parameterId: "cysts", name: "Cysts", section: "Microscopic Analysis", inputType: "TEXT", defaultValue: "Nil Seen", displayOrder: 11 },
    ],
  },
  {
    code: "WIDAL",
    name: "Widal Test (Serology for Typhoid)",
    fullForm: "Widal Agglutination Serology Test for Salmonella Typhi & Paratyphi Antibodies",
    templateFileName: "Widal Test.xls",
    category: "Serology",
    sampleType: "Serum",
    description: "Agglutination test for Salmonella Typhi & Paratyphi antibodies.",
    sections: ["Antibody Titres"],
    interpretationNotes: "Significant Titre: 1:160 & above. A rising titre is clinically diagnostic.",
    parameters: [
      { parameterId: "typhi_o", name: "Salmonella Typhi 'O' Antibody Titre", section: "Antibody Titres", inputType: "SELECT", options: ["< 1:20", "1:20", "1:40", "1:80", "1:160", "1:320"], defaultValue: "< 1:20", displayOrder: 1, isRequired: true },
      { parameterId: "typhi_h", name: "Salmonella Typhi 'H' Antibody Titre", section: "Antibody Titres", inputType: "SELECT", options: ["< 1:20", "1:20", "1:40", "1:80", "1:160", "1:320"], defaultValue: "< 1:20", displayOrder: 2, isRequired: true },
      { parameterId: "paratyphi_ao", name: "Salmonella Paratyphi 'A-O' Antibody Titre", section: "Antibody Titres", inputType: "SELECT", options: ["< 1:20", "1:20", "1:40", "1:80", "1:160", "1:320"], defaultValue: "< 1:20", displayOrder: 3 },
      { parameterId: "paratyphi_ah", name: "Salmonella Paratyphi 'A-H' Antibody Titre", section: "Antibody Titres", inputType: "SELECT", options: ["< 1:20", "1:20", "1:40", "1:80", "1:160", "1:320"], defaultValue: "< 1:20", displayOrder: 4 },
      { parameterId: "paratyphi_bo", name: "Salmonella Paratyphi 'B-O' Antibody Titre", section: "Antibody Titres", inputType: "SELECT", options: ["< 1:20", "1:20", "1:40", "1:80", "1:160", "1:320"], defaultValue: "< 1:20", displayOrder: 5 },
      { parameterId: "paratyphi_bh", name: "Salmonella Paratyphi 'B-H' Antibody Titre", section: "Antibody Titres", inputType: "SELECT", options: ["< 1:20", "1:20", "1:40", "1:80", "1:160", "1:320"], defaultValue: "< 1:20", displayOrder: 6 },
    ],
  },
  {
    code: "SEMEN",
    name: "Semen Analysis",
    fullForm: "Semen Analysis & Sperm Count, Motility, and Morphology Evaluation",
    templateFileName: "Semen Analysis.xls",
    category: "Microbiology",
    sampleType: "Semen Specimen",
    description: "Seminal fluid parameters, sperm count, motility, and morphology.",
    sections: ["Semen Analysis", "MOTLITY", "Microscopic Analysis"],
    parameters: [
      { parameterId: "sample_collection", name: "Sample Collection", section: "Semen Analysis", inputType: "SELECT", options: ["At Lab", "Home Collection"], defaultValue: "At Lab", displayOrder: 1 },
      { parameterId: "duration_abstinence", name: "Duration of Abstinence", section: "Semen Analysis", inputType: "TEXT", defaultValue: "07 Days", displayOrder: 2 },
      { parameterId: "colour", name: "Colour", section: "Semen Analysis", inputType: "SELECT", options: ["Creamy White", "Pale White", "Greyish White", "Yellowish", "Pale White - Creamy white"], defaultValue: "Creamy White", referenceRange: "Pale White - Creamy white", displayOrder: 3 },
      { parameterId: "consistancy", name: "Consistancy", section: "Semen Analysis", inputType: "SELECT", options: ["Normal", "Thin", "Thick", "Viscous"], defaultValue: "Normal", displayOrder: 4 },
      { parameterId: "volume", name: "Volume", section: "Semen Analysis", unit: "ml", referenceRange: "1.5 ml - 5.0 ml", inputType: "TEXT", defaultValue: "2.5", displayOrder: 5 },
      { parameterId: "liquefaction_time", name: "Liquefaction Time", section: "Semen Analysis", referenceRange: "upto 30 minutes", inputType: "TEXT", defaultValue: "25 minutes", displayOrder: 6 },
      { parameterId: "ph", name: "PH", section: "Semen Analysis", referenceRange: "7.2 - 8.9", inputType: "TEXT", defaultValue: "7.5", displayOrder: 7 },
      { parameterId: "total_sperm_count", name: "Total sperm COUNT / ml", section: "Semen Analysis", unit: "million/ml", referenceRange: "Normal: 60 - 150, Borderline: 20 - 60, Oligo: <20", inputType: "NUMBER", displayOrder: 8, isRequired: true },
      { parameterId: "motility_active", name: "Active", section: "MOTLITY", unit: "%", inputType: "NUMBER", displayOrder: 9 },
      { parameterId: "motility_sluggish", name: "Sluggish", section: "MOTLITY", unit: "%", inputType: "NUMBER", displayOrder: 10 },
      { parameterId: "motility_immotile", name: "Immotile", section: "MOTLITY", unit: "%", referenceRange: "Normal motility: More than 60 %", inputType: "NUMBER", displayOrder: 11 },
      { parameterId: "pus_cells", name: "Pus Cells", section: "Microscopic Analysis", unit: "/HPF", referenceRange: "0 - 5 /HPF", inputType: "TEXT", defaultValue: "1-2", displayOrder: 12 },
      { parameterId: "rbcs", name: "Red Blood Cells", section: "Microscopic Analysis", inputType: "TEXT", defaultValue: "Nil", displayOrder: 13 },
      { parameterId: "morph_normal", name: "Normal", section: "Microscopic Analysis", unit: "%", inputType: "NUMBER", displayOrder: 14 },
      { parameterId: "morph_abnormal", name: "Abnormal", section: "Microscopic Analysis", unit: "%", inputType: "NUMBER", displayOrder: 15 },
    ],
  },
  {
    code: "BLOOD_GROUP",
    name: "Blood Group & Rh Factor",
    fullForm: "ABO Blood Grouping & Rhesus (Rh) Factor Determination",
    templateFileName: "Blood Group.xls",
    category: "Hematology",
    sampleType: "Whole Blood",
    description: "ABO blood grouping and Rh factor determination.",
    sections: ["Blood Group Determination"],
    parameters: [
      { parameterId: "abo", name: "ABO Blood Group", section: "Blood Group Determination", inputType: "SELECT", options: ["A", "B", "AB", "O"], defaultValue: "O", displayOrder: 1, isRequired: true },
      { parameterId: "rh", name: "Rh Factor", section: "Blood Group Determination", inputType: "SELECT", options: ["Positive (+ve)", "Negative (-ve)"], defaultValue: "Positive (+ve)", displayOrder: 2, isRequired: true },
    ],
  },
  {
    code: "BSF",
    name: "Blood Sugar Fasting (BSF)",
    fullForm: "Blood Sugar Fasting (BSF) Quantitative Plasma Glucose",
    templateFileName: "Blood Sugar Fasting.xls",
    category: "Biochemistry",
    sampleType: "Fasting Plasma",
    description: "Fasting plasma glucose concentration.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "bsf", name: "Blood Sugar Fasting", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "70 - 110", inputType: "NUMBER", displayOrder: 1, isRequired: true },
    ],
  },
  {
    code: "BSR",
    name: "Blood Sugar Random (BSR)",
    fullForm: "Blood Sugar Random (BSR) Quantitative Plasma Glucose",
    templateFileName: "BSR.xls",
    category: "Biochemistry",
    sampleType: "Random Plasma",
    description: "Random plasma glucose concentration.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "bsr", name: "Blood Sugar Random", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "70 - 160", inputType: "NUMBER", displayOrder: 1, isRequired: true },
    ],
  },
  {
    code: "BSF_LIPID",
    name: "BSF & Lipid Profile Combined",
    fullForm: "Blood Sugar Fasting & Complete Lipid Profile Dual Panel",
    templateFileName: "BSF. Lipid Profile..xls",
    category: "Biochemistry",
    sampleType: "Fasting Serum & Plasma",
    description: "Combined fasting plasma glucose and comprehensive lipid profile.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "bsf", name: "Blood Sugar Fasting", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "70 - 110", inputType: "NUMBER", displayOrder: 1, isRequired: true },
      { parameterId: "cholesterol", name: "Serum Cholesterol (Total)", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "130 - 200", inputType: "NUMBER", displayOrder: 2, isRequired: true },
      { parameterId: "triglycerides", name: "Serum Triglycerides", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "50 - 200", inputType: "NUMBER", displayOrder: 3, isRequired: true },
      { parameterId: "hdl", name: "HDL Cholesterol", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "35 - 65", inputType: "NUMBER", displayOrder: 4 },
      { parameterId: "ldl", name: "LDL Cholesterol", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "Up to 150", inputType: "NUMBER", displayOrder: 5 },
    ],
  },
  {
    code: "URIC_LIPID",
    name: "Uric Acid & Lipid Profile Combined",
    fullForm: "Serum Uric Acid & Lipid Profile Dual Diagnostic Panel",
    templateFileName: "Uric Acid Lipid Profile.xls",
    category: "Biochemistry",
    sampleType: "Fasting Serum",
    description: "Combined serum uric acid and lipid fractionation profile.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "uric_acid", name: "Serum Uric Acid", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "2.5 - 7.0", maleRange: "3.4 - 7.0", femaleRange: "2.4 - 6.0", inputType: "NUMBER", displayOrder: 1, isRequired: true },
      { parameterId: "cholesterol", name: "Serum Cholesterol (Total)", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "130 - 200", inputType: "NUMBER", displayOrder: 2, isRequired: true },
      { parameterId: "triglycerides", name: "Serum Triglycerides", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "50 - 200", inputType: "NUMBER", displayOrder: 3, isRequired: true },
      { parameterId: "hdl", name: "HDL Cholesterol", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "35 - 65", inputType: "NUMBER", displayOrder: 4 },
      { parameterId: "ldl", name: "LDL Cholesterol", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "Up to 150", inputType: "NUMBER", displayOrder: 5 },
    ],
  },
  {
    code: "HBA1C",
    name: "Glycosylated Hemoglobin (HbA1c)",
    fullForm: "Glycosylated Hemoglobin (HbA1c) 3-Month Glycemic Control Index",
    templateFileName: "CBC.xls",
    category: "Biochemistry",
    sampleType: "Whole Blood (EDTA)",
    description: "Long-term 3-month glycemic control indicator.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "hba1c", name: "Glycosylated Hb (HbA1c)", section: "Chemical Parameters", unit: "%", referenceRange: "4.5 - 6.5", inputType: "NUMBER", displayOrder: 1, isRequired: true },
    ],
  },
  {
    code: "CALCIUM",
    name: "Serum Calcium",
    fullForm: "Total Serum Calcium Quantitative Assay",
    templateFileName: "Calcium.xlsx",
    category: "Biochemistry",
    sampleType: "Serum",
    description: "Total serum calcium level assessment.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "calcium", name: "Serum Calcium", section: "Chemical Parameters", unit: "mg/dl", referenceRange: "8.5 - 10.5", inputType: "NUMBER", displayOrder: 1, isRequired: true },
    ],
  },
  {
    code: "ALT",
    name: "Serum ALT / SGPT",
    fullForm: "Alanine Aminotransferase Specific Liver Assay (ALT / SGPT)",
    templateFileName: "0584  ALT.xlsm",
    category: "Biochemistry",
    sampleType: "Serum",
    description: "Specific liver enzyme assay.",
    sections: ["Chemical Parameters"],
    parameters: [
      { parameterId: "alt", name: "SGPT / ALT", section: "Chemical Parameters", unit: "U/L", referenceRange: "Up to 45", maleRange: "Up to 45", femaleRange: "Up to 34", inputType: "NUMBER", displayOrder: 1, isRequired: true },
    ],
  },
  {
    code: "HPYLORI",
    name: "H. Pylori Antibodies / Antigen",
    fullForm: "Helicobacter Pylori Rapid Serological Antibodies & Antigen Screening",
    templateFileName: "H-Pylori Antibody.xls",
    category: "Serology",
    sampleType: "Serum / Stool",
    description: "Helicobacter Pylori infection screening.",
    sections: ["Serology Assay"],
    parameters: [
      { parameterId: "hpylori_ict", name: "H. Pylori Antibody (ICT)", section: "Serological Screening", inputType: "SELECT", options: ["Negative", "Positive"], defaultValue: "Negative", displayOrder: 1, isRequired: true },
      { parameterId: "hpylori_igg", name: "H. Pylori IgG", section: "Serological Screening", unit: "U/mL", referenceRange: "< 0.9 Negative", inputType: "TEXT", defaultValue: "Negative", displayOrder: 2 },
      { parameterId: "hpylori_igm", name: "H. Pylori IgM", section: "Serological Screening", unit: "U/mL", referenceRange: "< 0.9 Negative", inputType: "TEXT", defaultValue: "Negative", displayOrder: 3 },
    ],
  },
  {
    code: "HBSAG_HCV",
    name: "HBsAg & HCV Screening (ICT)",
    fullForm: "Hepatitis B Surface Antigen (HBsAg) & Hepatitis C Antibody (Anti-HCV) Dual Screening",
    templateFileName: "HBsAg (By ICT) + HCV (ICT) -.xls",
    category: "Serology",
    sampleType: "Serum",
    description: "Hepatitis B Surface Antigen & Anti-HCV rapid screening.",
    sections: ["Viral Serology Screening"],
    parameters: [
      { parameterId: "hbsag", name: "HBsAg (Hepatitis B Surface Ag)", section: "Viral Serology Screening", inputType: "SELECT", options: ["Non-Reactive (Negative)", "Reactive (Positive)"], defaultValue: "Non-Reactive (Negative)", displayOrder: 1, isRequired: true },
      { parameterId: "hcv", name: "Anti-HCV (Hepatitis C Antibody)", section: "Viral Serology Screening", inputType: "SELECT", options: ["Non-Reactive (Negative)", "Reactive (Positive)"], defaultValue: "Non-Reactive (Negative)", displayOrder: 2, isRequired: true },
    ],
  },
  {
    code: "HIV",
    name: "HIV-1/2 Antibody Screening",
    fullForm: "Human Immunodeficiency Virus Type 1 and 2 Antibody Screening Test",
    category: "Serology",
    sampleType: "Per assay instructions",
    description: "HIV-1/2 antibody screening test. A reactive screening result requires follow-up testing before diagnosis.",
    sections: ["HIV Screening"],
    interpretationNotes: "A reactive antibody screening result requires follow-up testing to confirm. A non-reactive result may not exclude infection during the assay window period. Source: CDC, Getting Tested for HIV (cdc.gov/hiv/testing/index.html).",
    parameters: [
      { parameterId: "hiv_screen_result", name: "HIV-1/2 Antibody Screening Result", section: "HIV Screening", inputType: "SELECT", options: ["Non-reactive", "Reactive", "Invalid"], displayOrder: 1, isRequired: true },
    ],
  },
  {
    code: "VDRL",
    name: "VDRL (Syphilis Screening)",
    fullForm: "Venereal Disease Research Laboratory Nontreponemal Screening Test",
    category: "Serology",
    sampleType: "Serum",
    description: "Nontreponemal screening assay for syphilis; reactive results require treponemal confirmation.",
    sections: ["VDRL Syphilis Screening"],
    interpretationNotes: "A reactive nontreponemal result requires a treponemal-specific confirmatory test. Report reactive VDRL titers quantitatively. Source: CDC STI Treatment Guidelines, Syphilis (cdc.gov/std/treatment-guidelines/syphilis.htm).",
    parameters: [
      { parameterId: "vdrl_result", name: "VDRL Qualitative Result", section: "VDRL Syphilis Screening", inputType: "SELECT", options: ["Non-reactive", "Reactive"], displayOrder: 1, isRequired: true },
      { parameterId: "vdrl_titer", name: "VDRL Titer", section: "VDRL Syphilis Screening", unit: "Dilution", inputType: "TEXT", displayOrder: 2 },
      { parameterId: "treponemal_confirmation", name: "Treponemal Confirmatory Test", section: "VDRL Syphilis Screening", inputType: "SELECT", options: ["Not performed", "Non-reactive", "Reactive"], displayOrder: 3 },
    ],
  },
  {
    code: "MP",
    name: "Malarial Parasite (MP)",
    fullForm: "Malarial Parasite Thin/Thick Blood Smear & Rapid ICT Card Assay",
    templateFileName: "MP.xls",
    category: "Hematology",
    sampleType: "Whole Blood",
    description: "Screening for Plasmodium Vivax and Plasmodium Falciparum.",
    sections: ["Parasitology Screening"],
    parameters: [
      { parameterId: "mp_smear", name: "Malarial Parasite Blood Smear", section: "Parasitology Screening", inputType: "SELECT", options: ["Negative for Malarial Parasite", "Positive for P. Vivax", "Positive for P. Falciparum"], defaultValue: "Negative for Malarial Parasite", displayOrder: 1, isRequired: true },
      { parameterId: "mp_ict", name: "MP ICT Rapid Card Test", section: "Parasitology Screening", inputType: "SELECT", options: ["Negative", "Positive (P. Vivax)", "Positive (P. Falciparum)"], defaultValue: "Negative", displayOrder: 2 },
    ],
  },
  {
    code: "PREGNANCY",
    name: "Urine Pregnancy Test (HCG)",
    fullForm: "Urine Human Chorionic Gonadotropin (HCG) Pregnancy Qualitative Assay",
    templateFileName: "Pregnancy Test.xls",
    category: "Clinical Pathology",
    sampleType: "Urine Specimen",
    description: "Qualitative Human Chorionic Gonadotropin (HCG) urine test.",
    sections: ["HCG Screening"],
    parameters: [
      { parameterId: "pregnancy_result", name: "Urine HCG Result", section: "HCG Screening", inputType: "SELECT", options: ["Negative", "Positive"], defaultValue: "Negative", displayOrder: 1, isRequired: true },
    ],
  },
];

export function isBuiltInTemplate(code: string): boolean {
  if (!code) return false;
  const normalized = code.trim().toUpperCase();
  return DEFAULT_LAB_TEMPLATES.some((t) => t.code.toUpperCase() === normalized);
}

// ─── Built-in Template Overrides Storage (localStorage) ──────────────────────

const TEMPLATE_OVERRIDES_KEY = "bilal_hospital_lab_template_overrides";

export function getTemplateOverrides(): Record<string, LabTemplateDef> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(TEMPLATE_OVERRIDES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveTemplateOverride(template: LabTemplateDef): void {
  if (typeof window === "undefined") return;
  try {
    const overrides = getTemplateOverrides();
    overrides[template.code] = template;
    localStorage.setItem(TEMPLATE_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {}
}

export function deleteTemplateOverride(code: string): void {
  if (typeof window === "undefined") return;
  try {
    const overrides = getTemplateOverrides();
    delete overrides[code];
    localStorage.setItem(TEMPLATE_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {}
}

export function isTemplateOverridden(code: string): boolean {
  if (typeof window === "undefined") return false;
  const overrides = getTemplateOverrides();
  return Boolean(overrides[code]);
}

export function resetTemplateToDefault(code: string): void {
  deleteTemplateOverride(code);
}

export function getEffectiveDefaultTemplates(): LabTemplateDef[] {
  const overrides = getTemplateOverrides();
  return DEFAULT_LAB_TEMPLATES.map((t) => overrides[t.code] || t);
}

// ─── Custom Template Storage (localStorage) ─────────────────────────────────

const CUSTOM_TEMPLATES_KEY = "bilal_hospital_custom_lab_templates";

export function getCustomTemplates(): LabTemplateDef[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_TEMPLATES_KEY);
    return raw ? (JSON.parse(raw) as LabTemplateDef[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomTemplate(template: LabTemplateDef): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getCustomTemplates();
    const idx = existing.findIndex((t) => t.code === template.code);
    if (idx >= 0) {
      existing[idx] = template; // update
    } else {
      existing.push(template); // add new
    }
    localStorage.setItem(CUSTOM_TEMPLATES_KEY, JSON.stringify(existing));
  } catch {}
}

export function deleteCustomTemplate(code: string): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getCustomTemplates().filter((t) => t.code !== code);
    localStorage.setItem(CUSTOM_TEMPLATES_KEY, JSON.stringify(existing));
  } catch {}
}

/**
 * Universal save: if it's a built-in template, saves as an override.
 * Otherwise saves as a custom template.
 */
export function saveTemplate(template: LabTemplateDef): void {
  if (isBuiltInTemplate(template.code)) {
    saveTemplateOverride(template);
  } else {
    saveCustomTemplate(template);
  }
}

export function getAllTemplates(): LabTemplateDef[] {
  return [...getEffectiveDefaultTemplates(), ...getCustomTemplates()];
}

export function getTemplateByCode(code: string): LabTemplateDef | undefined {
  if (!code) return undefined;
  const normalized = code.trim().toUpperCase();

  // Resolve exact template codes first. A substring name search for short codes
  // such as "MP" can otherwise match unrelated names such as "Complete Blood Count".
  const effectiveDefaults = getEffectiveDefaultTemplates();
  const customTemplates = getCustomTemplates();
  const exactCustomMatch = customTemplates.find((t) => t.code.trim().toUpperCase() === normalized);
  if (exactCustomMatch) return exactCustomMatch;

  const overrides = getTemplateOverrides();
  if (overrides[normalized]) return overrides[normalized];

  const exactDefaultMatch = effectiveDefaults.find((t) => t.code.trim().toUpperCase() === normalized);
  if (exactDefaultMatch) return exactDefaultMatch;

  // Legacy Blood CP names/codes refer to the Blood CP template.
  if (normalized === "CP" || normalized === "BLOOD CP" || normalized === "BLOOD_CP") {
    if (overrides["BLOOD_CP"]) return overrides["BLOOD_CP"];
    if (overrides["CBC"]) return overrides["CBC"];
    return DEFAULT_LAB_TEMPLATES.find((t) => t.code === "BLOOD_CP") || DEFAULT_LAB_TEMPLATES.find((t) => t.code === "CBC");
  }

  // Match exact display names before the legacy partial-name fallback.
  const allTemplates = [...effectiveDefaults, ...customTemplates];
  const exactNameMatch = allTemplates.find((t) =>
    t.name.trim().toUpperCase() === normalized || t.fullForm?.trim().toUpperCase() === normalized
  );
  if (exactNameMatch) return exactNameMatch;

  // Legacy orders may contain a complete test name rather than its code.
  const customMatch = customTemplates.find(
    (t) => normalized.length >= 4 && t.name.toUpperCase().includes(normalized)
  );
  if (customMatch) return customMatch;
  const defaultMatch = effectiveDefaults.find(
    (t) => normalized.length >= 4 && t.name.toUpperCase().includes(normalized)
  );
  if (defaultMatch) return defaultMatch;

  return undefined;
}

