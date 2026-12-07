"use client";

import React, { useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { UltrasoundOrderRecord } from "../../lib/mockDataStore";
import { UltrasoundTemplateDef } from "../../lib/ultrasoundTemplateRegistry";

interface Props {
  order: UltrasoundOrderRecord;
  template: UltrasoundTemplateDef;
  sections: Record<string, string>;
  impression: string;
  onParagraphChange: (index: number, value: string) => void;
  onImpressionChange: (value: string) => void;
  onReadyChange: (ready: boolean) => void;
}

function getPlainText(element: HTMLElement): string {
  return element.innerText
    .replace(/\u00a0/g, " ")
    .replace(/\r/g, "")
    .replace(/\n+$/g, "");
}

export const UltrasoundWordPreview: React.FC<Props> = ({
  order,
  template,
  sections,
  impression,
  onParagraphChange,
  onImpressionChange,
  onReadyChange,
}) => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const styleRef = useRef<HTMLDivElement>(null);
  const initialValues = useRef({ sections, impression });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const listeners: Array<{ element: HTMLElement; type: string; handler: EventListener }> = [];
    onReadyChange(false);

    const loadPreview = async () => {
      try {
        const response = await fetch("/api/ultrasound-reports/word", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            ultrasoundOrderId: order.id,
            templateCode: template.code,
            sourceFileName: template.sourceFileName,
            paragraphs: initialValues.current.sections,
            impression: initialValues.current.impression,
          }),
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Could not load the Word report preview.");
        }

        const { renderAsync } = await import("docx-preview");
        if (cancelled || !bodyRef.current || !styleRef.current) return;
        await renderAsync(
          await response.arrayBuffer(),
          bodyRef.current,
          styleRef.current,
          {
            className: "ultrasound-word",
            hideWrapperOnPrint: true,
            ignoreLastRenderedPageBreak: false,
            useBase64URL: true,
          }
        );
        if (cancelled || !bodyRef.current) return;

        const paragraphs = Array.from(
          bodyRef.current.querySelectorAll<HTMLElement>("section.ultrasound-word > article p")
        );
        if (!template.documentParagraphCount || paragraphs.length !== template.documentParagraphCount) {
          throw new Error("The Word preview could not match this template's report lines.");
        }

        const patientDetailElements: HTMLElement[] = [];
        for (const index of template.patientDetailsParagraphIndices || []) {
          const element = paragraphs[index];
          if (!element) throw new Error("A patient-details line is missing from the Word preview.");
          element.classList.add("ultrasound-word-patient-details");
          patientDetailElements.push(element);
        }

        const patientDetailTables = new Set(
          patientDetailElements
            .map((element) => element.closest("table"))
            .filter((table): table is HTMLTableElement => table !== null)
        );
        for (const table of patientDetailTables) {
          const tableParagraphs = Array.from(table.querySelectorAll("p"))
            .filter((paragraph) => paragraph.innerText.trim());
          if (
            tableParagraphs.length &&
            tableParagraphs.every((paragraph) =>
              paragraph.classList.contains("ultrasound-word-patient-details")
            )
          ) {
            table.classList.add("ultrasound-word-patient-details-container");
            continue;
          }

          for (const row of Array.from(table.querySelectorAll("tr"))) {
            const rowParagraphs = Array.from(row.querySelectorAll("p"))
              .filter((paragraph) => paragraph.innerText.trim());
            if (
              rowParagraphs.length &&
              rowParagraphs.every((paragraph) =>
                paragraph.classList.contains("ultrasound-word-patient-details")
              )
            ) {
              row.classList.add("ultrasound-word-patient-details-container");
            }
          }
        }

        const editableParagraphs = new Map(
          (template.reportParagraphs || []).map((paragraph) => [
            paragraph.index,
            {
              label: paragraph.text || "Report line",
              onChange: (value: string) => onParagraphChange(paragraph.index, value),
            },
          ])
        );
        if (template.impressionParagraphIndex !== null && template.impressionParagraphIndex !== undefined) {
          editableParagraphs.set(template.impressionParagraphIndex, {
            label: "Diagnostic impression",
            onChange: onImpressionChange,
          });
        }

        for (const [index, field] of editableParagraphs) {
          const element = paragraphs[index];
          if (!element) throw new Error("A report line is missing from the Word preview.");
          element.contentEditable = "true";
          element.classList.add("ultrasound-word-editable");
          if (index === template.impressionParagraphIndex) {
            element.classList.add("ultrasound-word-impression");
          } else if (index === template.reportParagraphs?.[0]?.index) {
            element.classList.add("ultrasound-word-document-title");
          } else {
            element.classList.add("ultrasound-word-point");
          }
          element.setAttribute("role", "textbox");
          element.setAttribute("aria-label", field.label.slice(0, 160));
          element.setAttribute("spellcheck", "true");

          const inputHandler: EventListener = () => field.onChange(getPlainText(element));
          const pasteHandler: EventListener = (event) => {
            const clipboardEvent = event as ClipboardEvent;
            if (!clipboardEvent.clipboardData) return;
            clipboardEvent.preventDefault();
            const text = clipboardEvent.clipboardData.getData("text/plain");
            const selection = window.getSelection();
            if (!selection || !selection.rangeCount) return;

            const range = selection.getRangeAt(0);
            range.deleteContents();
            const lines = text.split(/\r?\n/);
            let lastNode: Node | null = null;
            lines.forEach((line, lineIndex) => {
              if (lineIndex) {
                lastNode = document.createElement("br");
                range.insertNode(lastNode);
                range.setStartAfter(lastNode);
              }
              const textNode = document.createTextNode(line);
              range.insertNode(textNode);
              range.setStartAfter(textNode);
              lastNode = textNode;
            });
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
            element.dispatchEvent(new Event("input", { bubbles: true }));
          };
          element.addEventListener("input", inputHandler);
          element.addEventListener("paste", pasteHandler);
          listeners.push({ element, type: "input", handler: inputHandler });
          listeners.push({ element, type: "paste", handler: pasteHandler });
        }

        setError("");
        setIsLoading(false);
        onReadyChange(true);
      } catch (reason: unknown) {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "Could not load the Word report preview.");
        setIsLoading(false);
        onReadyChange(false);
      }
    };

    void loadPreview();
    return () => {
      cancelled = true;
      listeners.forEach(({ element, type, handler }) => element.removeEventListener(type, handler));
      onReadyChange(false);
    };
  }, [order.id, template, onImpressionChange, onParagraphChange, onReadyChange]);

  const printPreview = () => {
    if (!bodyRef.current || !styleRef.current) return;
    const printWindow = window.open("", "_blank", "width=1000,height=800");
    if (!printWindow) {
      setError("Allow pop-ups for this site to print the ultrasound report.");
      return;
    }

    const html = `<!doctype html>
      <html><head><meta charset="utf-8"><title>${template.name}</title>
      ${styleRef.current.innerHTML}
      <style>
        html,body{margin:0;padding:0;background:#fff!important}
        .ultrasound-word-wrapper{padding:0!important;background:#fff!important}
        section.ultrasound-word{margin:0 auto!important;box-shadow:none!important}
        .ultrasound-word-editable{outline:none!important}
        section.ultrasound-word p[class*="-num-"]{display:block!important;list-style:none!important;padding-left:0!important}
        section.ultrasound-word p[class*="-num-"]::before{content:none!important;display:none!important}
        section.ultrasound-word article{font-family:Arial,sans-serif!important;color:#1e293b!important;line-height:1.55!important}
        section.ultrasound-word article p{margin-bottom:.55em!important}
        .ultrasound-word-point{display:block!important;box-sizing:border-box!important;width:100%!important}
        .ultrasound-word-impression{display:block!important;box-sizing:border-box!important;width:100%!important}
        .ultrasound-word-document-title{display:block!important;width:100%!important}
        @media print{
          @page{size:A4;margin:0}
          .ultrasound-word-wrapper{padding:0!important}
          section.ultrasound-word{break-after:auto!important;page-break-after:auto!important}
        }
      </style></head><body>${bodyRef.current.innerHTML}</body></html>`;
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onafterprint = () => printWindow.close();
    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 350);
  };
  const isSavedReport = ["SUBMITTED_TO_CONSULTANT", "ACCEPTED"].includes(order.status);

  return (
    <div className="ultrasound-word-print-root">
      <div className="ultrasound-word-print-toolbar mb-3 flex flex-col items-start justify-between gap-3 rounded-lg border bg-slate-50 p-3 text-xs dark:bg-slate-800 sm:flex-row sm:items-center">
        <p>
          Click a report line on the original template page to edit it.
          {!isSavedReport && " Save the report before printing."}
        </p>
        <button
          type="button"
          disabled={isLoading || !!error || !isSavedReport}
          onClick={printPreview}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Printer className="h-4 w-4" /> Print report
        </button>
      </div>
      {isLoading && <p className="mb-3 text-xs text-slate-500">Loading the original Word layout…</p>}
      {error && <p role="alert" className="mb-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
      <div ref={styleRef} />
      <div ref={bodyRef} className="ultrasound-word-preview" aria-busy={isLoading} />
    </div>
  );
};
