import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export interface MedicalFitnessCertificateField {
  name: string;
  value: string;
  unit?: string;
  referenceRange?: string;
}

export interface MedicalFitnessCertificateTest {
  id: string;
  label: string;
  fields: MedicalFitnessCertificateField[];
}

export type MedicalFitnessStatus = "PENDING" | "FIT" | "NOT_FIT";

export interface MedicalFitnessCertificateData {
  certificateId: string;
  issuedDate: string;
  collectionDate: string;
  patient: {
    fullName: string;
    mrNumber: string;
    age: number | null;
    gender: string;
    cnic?: string | null;
  };
  tests: MedicalFitnessCertificateTest[];
  fitnessStatus: MedicalFitnessStatus;
  physicianName: string;
  physicianQualification: string;
  physicianRegistration: string;
  preparedBy: string;
  notes: string;
}

export function generateMedicalFitnessCertificatePdf(
  data: MedicalFitnessCertificateData
): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 29, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("BILAL HOSPITAL", 12, 12);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("LABORATORY SERVICES", 12, 19);
  doc.setFont("helvetica", "bold");
  doc.text("MEDICAL FITNESS CERTIFICATE", pageWidth - 12, 15, { align: "right" });
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.text(data.certificateId, pageWidth - 12, 21, { align: "right" });

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(10, 34, pageWidth - 20, 32, 2, 2, "FD");
  doc.setTextColor(71, 85, 105);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("PATIENT", 14, 41);
  doc.text("MRN", 112, 41);
  doc.text("AGE / GENDER", 14, 50);
  doc.text("CNIC", 112, 50);
  doc.text("SAMPLE DATE", 14, 59);
  doc.text("ISSUED", 112, 59);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(doc.splitTextToSize(data.patient.fullName, 88), 14, 46);
  doc.setFont("helvetica", "normal");
  doc.text(data.patient.mrNumber || "-", 112, 46);
  doc.text(`${data.patient.age ?? "-"} / ${data.patient.gender || "-"}`, 14, 55);
  doc.text(data.patient.cnic || "-", 112, 55);
  doc.text(data.collectionDate, 14, 63);
  doc.text(data.issuedDate, 112, 63);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    "This certificate records the laboratory results below. Fitness is not calculated automatically from test results.",
    10,
    72
  );

  const tableRows = data.tests.flatMap((test) =>
    test.fields.map((field) => [
      `${test.label}\n${field.name}`,
      field.value,
      field.unit || "-",
      field.referenceRange || "-",
    ])
  );

  autoTable(doc, {
    startY: 77,
    margin: { left: 10, right: 10, bottom: 18 },
    head: [["Test / Parameter", "Result", "Unit", "Reference Range"]],
    body: tableRows,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 7.5, cellPadding: 2.2, overflow: "linebreak" },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: 75 },
      1: { cellWidth: 42 },
      2: { cellWidth: 22 },
      3: { cellWidth: "auto" },
    },
    didDrawPage: () => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text("CONFIDENTIAL - FOR AUTHORIZED CLINICAL USE", pageWidth / 2, pageHeight - 8, {
        align: "center",
      });
    },
  });

  const tableEndY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 82;
  let sectionY = tableEndY + 9;
  if (sectionY + 55 > pageHeight - 16) {
    doc.addPage();
    sectionY = 20;
  }

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(10, sectionY, pageWidth - 20, 38, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("PHYSICIAN FITNESS ASSESSMENT", 14, sectionY + 7);
  doc.setFontSize(8);
  doc.text(
    `Decision: ${data.fitnessStatus === "PENDING" ? "PENDING PHYSICIAN REVIEW" : data.fitnessStatus === "FIT" ? "FIT" : "NOT FIT"}`,
    14,
    sectionY + 14
  );
  doc.setFont("helvetica", "normal");
  doc.text(`Physician: ${data.physicianName || "Pending physician review"}`, 14, sectionY + 20);
  doc.text(`Qualification: ${data.physicianQualification || "-"}`, 14, sectionY + 26);
  doc.text(`Registration: ${data.physicianRegistration || "-"}`, 14, sectionY + 32);

  let noteY = sectionY + 45;
  const noteText =
    "HIV antibody screening: a reactive result requires follow-up testing before diagnosis; non-reactive results may not exclude infection during the assay window period. Source: CDC, Getting Tested for HIV (cdc.gov/hiv/testing/index.html). VDRL is a nontreponemal screening test; reactive results require treponemal-specific confirmation and clinical interpretation. Source: CDC STI Treatment Guidelines, Syphilis (cdc.gov/std/treatment-guidelines/syphilis.htm).";
  const noteLines = doc.splitTextToSize(noteText, pageWidth - 24);
  if (noteY + noteLines.length * 4 > pageHeight - 23) {
    doc.addPage();
    noteY = 20;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(noteLines, 12, noteY);

  if (data.notes.trim()) {
    const noteLines = doc.splitTextToSize(`Physician notes: ${data.notes}`, pageWidth - 24);
    noteY += noteLines.length * 4 + 4;
    if (noteY > pageHeight - 25) {
      doc.addPage();
      noteY = 20;
    }
    doc.text(noteLines, 12, noteY);
  }

  const signatureY = Math.max(noteY + 16, sectionY + 48);
  if (signatureY < pageHeight - 13) {
    doc.setDrawColor(100, 116, 139);
    doc.line(112, signatureY, pageWidth - 12, signatureY);
    doc.setFontSize(7);
    doc.text("Physician signature / stamp", 112, signatureY + 4);
    doc.text(`Prepared by: ${data.preparedBy}`, 12, signatureY + 4);
  }

  const pageCount = doc.getNumberOfPages();
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    doc.setPage(pageNumber);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(`Page ${pageNumber} of ${pageCount}`, pageWidth - 10, pageHeight - 8, {
      align: "right",
    });
  }

  return Buffer.from(doc.output("arraybuffer"));
}
