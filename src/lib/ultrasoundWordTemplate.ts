import { readFile } from "fs/promises";
import path from "path";
import JSZip from "jszip";

export interface UltrasoundWordParagraph {
  index: number;
  text: string;
}

export interface UltrasoundWordTemplateContent {
  documentParagraphCount: number;
  patientDetailsParagraphIndices: number[];
  reportParagraphs: UltrasoundWordParagraph[];
  impressionParagraphIndex: number | null;
  impressionPrefix: string;
  impressionText: string;
}

const decodeXml = (value: string) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");

const encodeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const WORD_PARAGRAPH_PATTERN = /<w:p\b[^>]*\/>|<w:p\b[^>]*>[\s\S]*?<\/w:p>/g;

function getParagraphText(paragraph: string): string {
  return paragraph
    .replace(/<w:tab(?:\s[^>]*)?\/>/g, "\t")
    .replace(/<w:br(?:\s[^>]*)?\/>/g, "\n")
    .replace(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g, (_match, text: string) => decodeXml(text))
    .replace(/<[^>]+>/g, "")
    .trim();
}

async function loadWordTemplate(fileName: string): Promise<JSZip> {
  const file = await readFile(
    path.join(process.cwd(), "ultrasound_templates", "sanitized", fileName)
  );
  return JSZip.loadAsync(file);
}

async function getDocumentXml(zip: JSZip): Promise<string> {
  const document = zip.file("word/document.xml");
  if (!document) throw new Error("The ultrasound Word template has no document body.");
  return document.async("text");
}

function inspectParagraphs(documentXml: string) {
  return [...documentXml.matchAll(WORD_PARAGRAPH_PATTERN)].map((match, index) => ({
    index,
    xml: match[0],
    text: getParagraphText(match[0]),
  }));
}

function isPatientDetailsParagraph(text: string): boolean {
  return (
    /\{\{(?:PATIENT_NAME|PATIENT_AGE|PATIENT_ID|PATIENT_GENDER|REPORT_DATE(?:_DOT|_DASH)?|REFERRED_BY)\}\}/.test(text) ||
    /^\s*refer(?:red|eed)(?:\s+by)?\s*[:.-]?\s*$/i.test(text)
  );
}

export async function getUltrasoundWordTemplateContent(
  fileName: string
): Promise<UltrasoundWordTemplateContent> {
  const zip = await loadWordTemplate(fileName);
  const paragraphs = inspectParagraphs(await getDocumentXml(zip));
  const patientDetailsParagraphIndices = paragraphs
    .filter((paragraph) => isPatientDetailsParagraph(paragraph.text))
    .map((paragraph) => paragraph.index);
  const contentParagraphs = paragraphs.filter(
    (paragraph) => paragraph.text && !isPatientDetailsParagraph(paragraph.text)
  );

  let impressionParagraphIndex: number | null = null;
  let impressionPrefix = "";
  let impressionText = "";
  const impressionHeadingPattern = /^(?:impression|conclusion)\b/i;
  const headingOnlyPattern = /^\s*(?:impression|conclusion)\s*[:.-]?\s*$/i;
  const impressionParagraph = [...contentParagraphs]
    .reverse()
    .find((paragraph) => impressionHeadingPattern.test(paragraph.text));

  if (impressionParagraph) {
    impressionParagraphIndex = impressionParagraph.index;
    if (headingOnlyPattern.test(impressionParagraph.text)) {
      const next = contentParagraphs.find((paragraph) => paragraph.index > impressionParagraph.index);
      if (next) {
        impressionParagraphIndex = next.index;
        impressionText = next.text;
      }
    } else {
      impressionPrefix = impressionParagraph.text.match(
        /^\s*(?:impression|conclusion)\s*[:.-]?\s*/i
      )?.[0] || "";
      impressionText = impressionParagraph.text.slice(impressionPrefix.length).trim();
    }
  }

  return {
    documentParagraphCount: paragraphs.length,
    patientDetailsParagraphIndices,
    reportParagraphs: contentParagraphs.filter(
      (paragraph) => paragraph.index !== impressionParagraphIndex
    ),
    impressionParagraphIndex,
    impressionPrefix,
    impressionText,
  };
}

function replaceParagraphText(paragraph: string, value: string): string {
  let replacedFirst = false;
  const lineBreakReplacement = "</w:t><w:br/><w:t xml:space=\"preserve\">";
  return paragraph.replace(/<w:t(\s[^>]*)?>([\s\S]*?)<\/w:t>/g, (_match, attrs = "") => {
    if (replacedFirst) return `<w:t${attrs}></w:t>`;
    replacedFirst = true;
    const cleanAttrs = String(attrs).replace(/\s+xml:space="[^"]*"/g, "");
    const encoded = value.split(/\r?\n/).map(encodeXml).join(lineBreakReplacement);
    return `<w:t${cleanAttrs}${/^\s|\s$/.test(value) ? ' xml:space="preserve"' : ""}>${encoded}</w:t>`;
  });
}

function fillPatientDetails(
  paragraph: string,
  details: {
    patientName: string;
    age: number;
    gender: string;
    mrNumber: string;
    reportDate: string;
    consultantName: string;
  }
): string {
  const values: Record<string, string> = {
    PATIENT_NAME: details.patientName,
    PATIENT_AGE: details.age ? String(details.age) : "",
    PATIENT_GENDER: details.gender,
    PATIENT_ID: details.mrNumber,
    REPORT_DATE: details.reportDate,
    REPORT_DATE_DOT: details.reportDate.replace(/\//g, "."),
    REPORT_DATE_DASH: details.reportDate.replace(/\//g, "-"),
    REFERRED_BY: details.consultantName,
  };
  return paragraph.replace(/<w:t(\s[^>]*)?>([\s\S]*?)<\/w:t>/g, (_match, attrs = "", content: string) => {
    const filled = decodeXml(content).replace(
      /\{\{(PATIENT_NAME|PATIENT_AGE|PATIENT_ID|PATIENT_GENDER|REPORT_DATE(?:_DOT|_DASH)?|REFERRED_BY)\}\}/g,
      (_token, key: string) => values[key]
    );
    return `<w:t${attrs}>${encodeXml(filled)}</w:t>`;
  });
}

export async function createBlankUltrasoundWordTemplate(fileName: string): Promise<Buffer> {
  const zip = await loadWordTemplate(fileName);
  const xml = await getDocumentXml(zip);
  const blankXml = xml.replace(
    WORD_PARAGRAPH_PATTERN,
    (paragraph) => paragraph.replace(
      /\{\{(?:PATIENT_NAME|PATIENT_AGE|PATIENT_ID|PATIENT_GENDER|REPORT_DATE(?:_DOT|_DASH)?|REFERRED_BY)\}\}/g,
      "________________"
    )
  );
  zip.file("word/document.xml", blankXml);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

export async function generateUltrasoundWordReport(input: {
  fileName: string;
  patientName: string;
  age: number;
  gender: string;
  mrNumber: string;
  reportDate: string;
  consultantName: string;
  paragraphs: Record<string, string>;
  impression: string;
}): Promise<Buffer> {
  const zip = await loadWordTemplate(input.fileName);
  const originalXml = await getDocumentXml(zip);
  const content = await getUltrasoundWordTemplateContent(input.fileName);
  let paragraphIndex = 0;
  const paragraphValues = new Map(
    content.reportParagraphs.map((paragraph) => [
      paragraph.index,
      input.paragraphs[String(paragraph.index)] ?? paragraph.text,
    ])
  );
  if (content.impressionParagraphIndex !== null) {
    paragraphValues.set(
      content.impressionParagraphIndex,
      `${content.impressionPrefix}${input.impression}`
    );
  }

  const documentXml = originalXml.replace(WORD_PARAGRAPH_PATTERN, (paragraph) => {
    const currentIndex = paragraphIndex++;
    const text = getParagraphText(paragraph);
    if (isPatientDetailsParagraph(text)) {
      return fillPatientDetails(paragraph, input);
    }
    const value = paragraphValues.get(currentIndex);
    return value === undefined ? paragraph : replaceParagraphText(paragraph, value);
  });

  zip.file("word/document.xml", documentXml);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
