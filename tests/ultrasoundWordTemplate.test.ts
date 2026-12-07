import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { DEFAULT_ULTRASOUND_TEMPLATES } from "../src/lib/ultrasoundTemplateRegistry";
import {
  createBlankUltrasoundWordTemplate,
  generateUltrasoundWordReport,
  getUltrasoundWordTemplateContent,
} from "../src/lib/ultrasoundWordTemplate";

async function run() {
  for (const template of DEFAULT_ULTRASOUND_TEMPLATES) {
    const filePath = path.join(
      process.cwd(),
      "ultrasound_templates",
      "sanitized",
      template.sourceFileName
    );
    const sourceZip = await JSZip.loadAsync(await fs.readFile(filePath));
    const sourceXml = await sourceZip.file("word/document.xml")!.async("text");
    const content = await getUltrasoundWordTemplateContent(template.sourceFileName);

    assert.equal(
      content.documentParagraphCount,
      (sourceXml.match(/<w:p\b/g) || []).length,
      `${template.code} reports the complete Word paragraph count`
    );
    assert.ok(sourceXml.includes("{{PATIENT_NAME}}"), `${template.code} has a patient-name placeholder`);
    assert.match(sourceXml, /\{\{REPORT_DATE(?:_DOT|_DASH)?\}\}/, `${template.code} has a report-date placeholder`);
    assert.ok(content.patientDetailsParagraphIndices.length > 0, `${template.code} identifies patient-detail paragraphs`);
    assert.ok(
      content.patientDetailsParagraphIndices.every(
        (index) => !content.reportParagraphs.some((paragraph) => paragraph.index === index)
      ),
      `${template.code} keeps patient-detail paragraphs separate from report content`
    );
    assert.ok(content.reportParagraphs.length > 0, `${template.code} exposes editable report paragraphs`);
    assert.notEqual(content.impressionParagraphIndex, null, `${template.code} has an impression paragraph`);

    const blankTemplate = await createBlankUltrasoundWordTemplate(template.sourceFileName);
    const blankZip = await JSZip.loadAsync(blankTemplate);
    const blankXml = await blankZip.file("word/document.xml")!.async("text");
    assert.doesNotMatch(blankXml, /\{\{(?:PATIENT_NAME|REPORT_DATE(?:_DOT|_DASH)?|REFERRED_BY)\}\}/);
  }

  for (const code of ["US_PELVIS", "US_TESTIS", "US_THYROID"]) {
    const template = DEFAULT_ULTRASOUND_TEMPLATES.find((item) => item.code === code)!;
    const content = await getUltrasoundWordTemplateContent(template.sourceFileName);
    assert.ok(
      !content.reportParagraphs.some((paragraph) =>
        /^refer(?:red|eed)(?:\s+by)?$/i.test(paragraph.text.trim())
      ),
      `${code} does not expose a referral label as a report point`
    );
  }

  const template = DEFAULT_ULTRASOUND_TEMPLATES[0];
  const content = await getUltrasoundWordTemplateContent(template.sourceFileName);
  const paragraphs = Object.fromEntries(
    content.reportParagraphs.map((paragraph) => [String(paragraph.index), paragraph.text])
  );
  const firstParagraph = content.reportParagraphs[0];
  paragraphs[String(firstParagraph.index)] = "Edited finding & <value>";

  const report = await generateUltrasoundWordReport({
    fileName: template.sourceFileName,
    patientName: "Test Patient & Family",
    age: 28,
    gender: "Female",
    mrNumber: "MR-0001",
    reportDate: "01 Dec 2026",
    consultantName: "Dr. Example",
    paragraphs,
    impression: "Final test impression",
  });
  const reportZip = await JSZip.loadAsync(report);
  const reportXml = await reportZip.file("word/document.xml")!.async("text");
  const firstTemplateZip = await JSZip.loadAsync(await fs.readFile(
    path.join(process.cwd(), "ultrasound_templates", "sanitized", template.sourceFileName)
  ));
  const sourceXml = await firstTemplateZip.file("word/document.xml")!.async("text");

  assert.ok(reportXml.includes("Test Patient &amp; Family"));
  assert.ok(reportXml.includes("Edited finding &amp; &lt;value&gt;"));
  assert.ok(reportXml.includes("Final test impression"));
  assert.doesNotMatch(reportXml, /\{\{(?:PATIENT_NAME|REPORT_DATE(?:_DOT|_DASH)?|REFERRED_BY)\}\}/);
  assert.equal((reportXml.match(/<w:p\b/g) || []).length, (sourceXml.match(/<w:p\b/g) || []).length);
  assert.equal((reportXml.match(/<w:numPr\b/g) || []).length, (sourceXml.match(/<w:numPr\b/g) || []).length);

  const kubTemplate = DEFAULT_ULTRASOUND_TEMPLATES.find((item) => item.code === "US_KUB")!;
  const kubContent = await getUltrasoundWordTemplateContent(kubTemplate.sourceFileName);
  const kubParagraphs = Object.fromEntries(
    kubContent.reportParagraphs.map((paragraph) => [String(paragraph.index), paragraph.text])
  );
  const kubReport = await generateUltrasoundWordReport({
    fileName: kubTemplate.sourceFileName,
    patientName: "Test Patient",
    age: 40,
    gender: "Male",
    mrNumber: "MR-0002",
    reportDate: "01/12/2026",
    consultantName: "Dr. Example",
    paragraphs: kubParagraphs,
    impression: "No abnormality detected",
  });
  const kubZip = await JSZip.loadAsync(kubReport);
  const kubXml = await kubZip.file("word/document.xml")!.async("text");
  assert.ok(kubXml.includes("01.12.2026"), "preserves the source template's dotted date format");

  console.log("Ultrasound Word template tests passed.");
}

run().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
