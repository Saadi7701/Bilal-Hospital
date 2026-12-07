import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toPKTDateString } from "@/lib/dateUtils";
import {
  MEDICAL_FITNESS_TEST_IDS,
  MedicalFitnessTestId,
} from "@/lib/medicalFitnessCertificate";
import {
  generateMedicalFitnessCertificatePdf,
  MedicalFitnessCertificateData,
  MedicalFitnessCertificateTest,
  MedicalFitnessStatus,
} from "@/lib/medicalFitnessCertificatePdf";
import { localStorageService } from "@/lib/localStorageService";

export const dynamic = "force-dynamic";

const TEST_LABELS: Record<MedicalFitnessTestId, string> = {
  hbsag: "HBsAg",
  anti_hcv: "Anti-HCV",
  hiv: "HIV",
  blood_cp_esr: "Blood CP & ESR",
  urine_re: "Urine R/E",
  blood_group: "Blood Group",
  vdrl: "VDRL (Syphilis Screen)",
};

class CertificateInputError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown, label: string, maximumLength: number): string {
  if (typeof value !== "string" || value.trim().length > maximumLength) {
    throw new CertificateInputError(`${label} is invalid.`);
  }
  return value.trim();
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function parseTests(value: unknown): MedicalFitnessCertificateTest[] {
  if (!Array.isArray(value) || value.length !== MEDICAL_FITNESS_TEST_IDS.length) {
    throw new CertificateInputError("All seven required screening tests are required.");
  }

  const seen = new Set<string>();
  const tests = value.map((entry) => {
    if (!isRecord(entry) || !Array.isArray(entry.fields)) {
      throw new CertificateInputError("A test result section is invalid.");
    }

    const id = readText(entry.id, "Test ID", 40) as MedicalFitnessTestId;
    if (!MEDICAL_FITNESS_TEST_IDS.includes(id) || seen.has(id)) {
      throw new CertificateInputError("The certificate contains an unsupported or duplicate test.");
    }
    seen.add(id);

    if (entry.fields.length === 0 || entry.fields.length > 80) {
      throw new CertificateInputError(`${TEST_LABELS[id]} must contain valid result fields.`);
    }
    const fields = entry.fields.map((field) => {
      if (!isRecord(field)) throw new CertificateInputError(`${TEST_LABELS[id]} contains an invalid result field.`);
      const name = readText(field.name, "Result name", 140);
      const result = readText(field.value, `${name} result`, 300);
      if (!name || !result) throw new CertificateInputError(`${TEST_LABELS[id]} has an incomplete result.`);
      const unit = readText(field.unit ?? "", "Result unit", 80);
      const referenceRange = readText(field.referenceRange ?? "", "Reference range", 160);
      return { name, value: result, unit, referenceRange };
    });

    return { id, label: TEST_LABELS[id], fields };
  });

  if (seen.size !== MEDICAL_FITNESS_TEST_IDS.length) {
    throw new CertificateInputError("All seven required screening tests are required.");
  }

  const vdrl = tests.find((test) => test.id === "vdrl");
  const vdrlResult = vdrl?.fields.find((field) => /result/i.test(field.name))?.value || "";
  const isReactiveVdrl = /\breactive\b/i.test(vdrlResult) &&
    !/\bnon[\s-]*reactive\b|\bnegative\b/i.test(vdrlResult);
  if (
    isReactiveVdrl &&
    !vdrl?.fields.some((field) => /titer/i.test(field.name) && field.value)
  ) {
    throw new CertificateInputError("A reactive VDRL result requires a quantitative titer.");
  }

  return tests;
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Certificate data is required." }, { status: 400 });
    }

    const patientId = readText(body.patientId, "Patient ID", 100);
    if (!patientId) {
      return NextResponse.json({ error: "Select a registered patient." }, { status: 400 });
    }

    const collectionDate = readText(body.collectionDate, "Collection date", 10);
    if (!isValidDate(collectionDate)) {
      return NextResponse.json({ error: "Enter a valid sample collection date." }, { status: 400 });
    }

    const fitnessStatus = readText(body.fitnessStatus, "Fitness decision", 20) as MedicalFitnessStatus;
    if (!["PENDING", "FIT", "NOT_FIT"].includes(fitnessStatus)) {
      return NextResponse.json({ error: "Select a valid physician fitness decision." }, { status: 400 });
    }

    const physicianName = readText(body.physicianName ?? "", "Physician name", 120);
    if (fitnessStatus !== "PENDING" && !physicianName) {
      return NextResponse.json(
        { error: "A physician name is required for a Fit or Not Fit decision." },
        { status: 400 }
      );
    }

    const tests = parseTests(body.tests);
    const preparedBy = readText(body.preparedBy, "Prepared by", 120);
    if (!preparedBy) {
      return NextResponse.json({ error: "Enter the laboratory staff member preparing the certificate." }, { status: 400 });
    }

    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) {
      return NextResponse.json({ error: "Registered patient not found." }, { status: 404 });
    }

    const issuedDate = toPKTDateString(new Date());
    const certificateId = `MFC-${issuedDate.replace(/-/g, "")}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const certificateData: MedicalFitnessCertificateData = {
      certificateId,
      issuedDate,
      collectionDate,
      patient: {
        fullName: patient.fullName,
        mrNumber: patient.mrNumber,
        age: patient.age,
        gender: patient.gender,
        cnic: patient.cnic,
      },
      tests,
      fitnessStatus,
      physicianName,
      physicianQualification: readText(body.physicianQualification ?? "", "Physician qualification", 120),
      physicianRegistration: readText(body.physicianRegistration ?? "", "Physician registration", 80),
      preparedBy,
      notes: readText(body.notes ?? "", "Physician notes", 2000),
    };

    const pdf = generateMedicalFitnessCertificatePdf(certificateData);
    const fileName = `${patient.mrNumber}_${certificateId}.pdf`;
    const patientInput = {
      id: patient.id,
      mrNumber: patient.mrNumber,
      cnic: patient.cnic,
      fullName: patient.fullName,
      gender: patient.gender,
      age: patient.age,
      phone: patient.phone,
    };
    const savedDocument = localStorageService.saveDocument({
      patient: patientInput,
      admissionNumberOrId: "OPD",
      category: "laboratory",
      fileName,
      data: pdf,
      mimeType: "application/pdf",
    });
    if (!localStorageService.documentExists(savedDocument.relativePath)) {
      throw new Error("The certificate PDF could not be saved to patient storage.");
    }

    const metadata = JSON.stringify({
      ...certificateData,
      patientId: patient.id,
      pdfFileName: savedDocument.fileName,
      pdfPath: savedDocument.relativePath,
      checksum: savedDocument.checksum,
    }, null, 2);
    const savedMetadata = localStorageService.saveDocument({
      patient: patientInput,
      admissionNumberOrId: "OPD",
      category: "laboratory",
      fileName: `${patient.mrNumber}_${certificateId}.json`,
      data: metadata,
      mimeType: "application/json",
    });
    if (!localStorageService.documentExists(savedMetadata.relativePath)) {
      throw new Error("The certificate results could not be saved to patient storage.");
    }

    await prisma.patientDocument.create({
      data: {
        patientId: patient.id,
        documentType: "LABORATORY",
        documentName: `Medical Fitness Certificate (${certificateId})`,
        relativePath: savedDocument.relativePath,
        fileName: savedDocument.fileName,
        mimeType: "application/pdf",
        fileSize: savedDocument.fileSize,
        checksum: savedDocument.checksum,
        status: "VERIFIED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "GENERATED_MEDICAL_FITNESS_CERTIFICATE",
        entityType: "PATIENT_DOCUMENT",
        entityId: certificateId,
        userName: preparedBy,
        userRole: "LAB_STAFF",
        description: `Generated a medical fitness certificate for MRN ${patient.mrNumber}.`,
        status: "SUCCESS",
      },
    });

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${savedDocument.fileName}"`,
        "Cache-Control": "no-store",
        "X-Certificate-Id": certificateId,
      },
    });
  } catch (error: unknown) {
    if (error instanceof CertificateInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[Medical Fitness Certificate Error]:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate the certificate." },
      { status: 500 }
    );
  }
}
