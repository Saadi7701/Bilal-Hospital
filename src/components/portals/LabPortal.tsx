import React, { useState, useEffect, useRef } from "react";
import JSZip from "jszip";
import {
  TestTube,
  FileSpreadsheet,
  Receipt,
  History,
  AlertTriangle,
  CheckCircle2,
  Upload,
  Eye,
  FileText,
  UserCheck,
  Paperclip,
  FlaskConical,
  Clock,
  Printer,
  Search,
  ShieldAlert,
  ChevronRight,
  ChevronDown,
  Info,
  Beaker,
  Microscope,
  Zap,
  RotateCcw,
  ArrowRight,
  PackageCheck,
  Plus,
  Send,
  ListFilter,
  UserPlus,
  Layers,
  Sparkles,
  Filter,
  Download,
  Calendar,
  DollarSign,
  Archive,
  Trash2,
  Pencil,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { StatCard } from "../ui/StatCard";
import { Badge } from "../ui/Badge";
import { Modal } from "../ui/Modal";
import { CashTransactionRecord, LabOrderRecord, PatientRecord } from "../../lib/mockDataStore";
import {
  getTemplateByCode,
  DEFAULT_LAB_TEMPLATES,
  LabTemplateDef,
  LabTemplateParamDef,
  getCustomTemplates,
  saveCustomTemplate,
  deleteCustomTemplate,
  getTemplateOverrides,
  saveTemplateOverride,
  deleteTemplateOverride,
  isTemplateOverridden,
  resetTemplateToDefault,
  isBuiltInTemplate,
  getEffectiveDefaultTemplates,
  getAllTemplates,
  saveTemplate,
} from "../../lib/labTemplateRegistry";
import { labTemplateEngine } from "../../lib/labTemplateEngine";
import { labPdfReportGenerator } from "../../lib/pdfReportGenerator";
import { formatPKTDateAndDay, toPKTDateString } from "../../lib/dateUtils";
import { createPatientApi, fetchLabOrdersFromApi } from "../../lib/apiClient";

  interface LabPortalProps {
    activeTab: string;
    labOrders: LabOrderRecord[];
    patients?: PatientRecord[];
    onAddLabOrder?: (order: LabOrderRecord, transaction?: any) => Promise<LabOrderRecord | null> | LabOrderRecord | null;
    onSubmitLabResult: (
      labOrderId: string,
      resultsJson: string,
      pdfFileName?: string,
      isVersion2?: boolean,
      imageBase64?: string
    ) => void;
    onUpdateLabOrderStatus?: (
      labOrderId: string,
      status: LabOrderRecord["status"]
    ) => void;
    onRefreshLabOrders?: () => void;
    isAdmin?: boolean;
  }

export const LabPortal: React.FC<LabPortalProps> = ({
  activeTab,
  labOrders,
  patients = [],
  onAddLabOrder,
  onSubmitLabResult,
  onUpdateLabOrderStatus,
  onRefreshLabOrders,
  isAdmin,
}) => {
  // Result Entry Pop-up Modal State
  const [selectedOrderForResult, setSelectedOrderForResult] = useState<LabOrderRecord | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<LabTemplateDef | null>(null);
  const [activeTestIndex, setActiveTestIndex] = useState(0);
  const [draftResultsByTest, setDraftResultsByTest] = useState<Record<string, Record<string, string>>>({});
  const [draftRemarksByTest, setDraftRemarksByTest] = useState<Record<string, string>>({});
  const [viewingOrderModal, setViewingOrderModal] = useState<LabOrderRecord | null>(null);

  // Patient Identity Verification State
  const [identityConfirmed, setIdentityConfirmed] = useState(false);

  // Dynamic Parameter Form State
  const [formResults, setFormResults] = useState<Record<string, string>>({});
  const [technicianNotes, setTechnicianNotes] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [uploadedImageBase64, setUploadedImageBase64] = useState<string | undefined>(undefined);
  const [searchMrnQuery, setSearchMrnQuery] = useState("");
  const [labExpenses, setLabExpenses] = useState<CashTransactionRecord[]>([]);
  const [labEarningPeriod, setLabEarningPeriod] = useState<"TODAY" | "WEEK" | "MONTH" | "ALL">("TODAY");
  const [isLoadingLabExpenses, setIsLoadingLabExpenses] = useState(false);
  const [labExpenseError, setLabExpenseError] = useState("");
  const [isLabExpenseModalOpen, setIsLabExpenseModalOpen] = useState(false);
  const [labExpenseCategory, setLabExpenseCategory] = useState("Lab Supplies & Consumables");
  const [labExpenseAmount, setLabExpenseAmount] = useState("");
  const [labExpenseDescription, setLabExpenseDescription] = useState("");
  const [labExpensePaymentMethod, setLabExpensePaymentMethod] = useState("CASH");
  const [isSavingLabExpense, setIsSavingLabExpense] = useState(false);

  // Action Dropdown State for Result Finalization
  const [isActionDropdownOpen, setIsActionDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // "Create New" Test Requisition Modal State
  const [isCreateNewModalOpen, setIsCreateNewModalOpen] = useState(false);
  const [patientSearchInput, setPatientSearchInput] = useState("");
  const [selectedPatientForNew, setSelectedPatientForNew] = useState<PatientRecord | null>(null);
  const [customMrn, setCustomMrn] = useState("");
  const [customPatientName, setCustomPatientName] = useState("");
  const [customCnic, setCustomCnic] = useState("");
  const [customAge, setCustomAge] = useState<number>(35);
  const [customGender, setCustomGender] = useState("Male");
  const [customConsultant, setCustomConsultant] = useState("Dr. Self / Direct Lab Request");
  const [selectedTestCodesForNew, setSelectedTestCodesForNew] = useState<string[]>([]);
  const [newReqTotalAmount, setNewReqTotalAmount] = useState("800");

  // Auto-fetched next sequential MRN (read-only preview — actual MRN assigned on backend)
  const [nextMrn, setNextMrn] = useState<string>("Loading...");
  const [isFetchingMrn, setIsFetchingMrn] = useState(false);

  // Test Catalog ("Test's List") State
  const [catalogSearchQuery, setCatalogSearchQuery] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("ALL");
  const [expandedTestCode, setExpandedTestCode] = useState<string | null>(null);

  // Custom Templates & Template Overrides State (localStorage-backed)
  const [customTemplates, setCustomTemplates] = useState<LabTemplateDef[]>(() => getCustomTemplates());
  const [templateOverrides, setTemplateOverrides] = useState<Record<string, LabTemplateDef>>(() => getTemplateOverrides());

  // ── Template Editor Modal State (Used for Add New & Edit Any Template) ───────
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplateCode, setEditingTemplateCode] = useState<string | null>(null);
  const [isEditingBuiltIn, setIsEditingBuiltIn] = useState(false);
  const [tmplCode, setTmplCode] = useState("");
  const [tmplName, setTmplName] = useState("");
  const [tmplCategory, setTmplCategory] = useState("Biochemistry");
  const [tmplSampleType, setTmplSampleType] = useState("");
  const [tmplDescription, setTmplDescription] = useState("");
  const [tmplDefaultSection, setTmplDefaultSection] = useState("Chemical Parameters");
  const [tmplParams, setTmplParams] = useState<Array<{
    parameterId: string;
    name: string;
    section: string;
    unit: string;
    referenceRange: string;
    inputType: "NUMBER" | "TEXT" | "SELECT" | "HEADING";
    options: string;
  }>>([
    { parameterId: "param_1", name: "", section: "Chemical Parameters", unit: "", referenceRange: "", inputType: "NUMBER", options: "" }
  ]);
  const [tmplError, setTmplError] = useState("");

  // New Requisition Modal Search & Filter State
  const [newReqTemplateSearch, setNewReqTemplateSearch] = useState("");
  const [newReqCategoryFilter, setNewReqCategoryFilter] = useState("ALL");

  // Daily Log Date & Archiving State
  const [selectedLogDate, setSelectedLogDate] = useState<"ALL" | "TODAY" | "YESTERDAY" | "MONTH">("ALL");
  const [showArchivedTab, setShowArchivedTab] = useState(false);
  const [monthlyLabOrders, setMonthlyLabOrders] = useState<LabOrderRecord[]>([]);
  const [isLoadingMonthlyLabOrders, setIsLoadingMonthlyLabOrders] = useState(false);
  const [monthlyLabOrdersError, setMonthlyLabOrdersError] = useState("");
  const [archivedOrderIds, setArchivedOrderIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("lab_archived_order_ids");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Full historical lab orders (all periods) for archive tab
  const [allLabOrders, setAllLabOrders] = useState<LabOrderRecord[]>([]);

  useEffect(() => {
    if (selectedLogDate !== "MONTH" && labEarningPeriod !== "MONTH") return;
    let isCurrentRequest = true;
    setIsLoadingMonthlyLabOrders(true);
    setMonthlyLabOrdersError("");
    fetchLabOrdersFromApi("month")
      .then((orders) => {
        if (isCurrentRequest) setMonthlyLabOrders(orders);
      })
      .catch((error: unknown) => {
        console.error("[Lab Portal] Failed to load monthly lab orders:", error);
        if (isCurrentRequest) {
          setMonthlyLabOrdersError("Unable to load this month's lab orders. Please try again.");
        }
      })
      .finally(() => {
        if (isCurrentRequest) setIsLoadingMonthlyLabOrders(false);
      });
    return () => {
      isCurrentRequest = false;
    };
  }, [selectedLogDate, labEarningPeriod]);

  // Fetch all orders when archive tab is opened
  useEffect(() => {
    if (!showArchivedTab) return;
    fetch("/api/lab-orders?period=all")
      .then((r) => r.json())
      .then((data) => {
        if (data.labOrders && Array.isArray(data.labOrders)) {
          setAllLabOrders(
            data.labOrders.map((l: any) => ({
              id: l._id || l.id,
              orderNumber: l.orderNumber || `LAB-${l._id}`,
              patientId: l.patientId,
              patientName: l.patientName || "",
              mrNumber: l.mrNumber || "",
              cnic: l.cnic || (l.patient ? l.patient.cnic : ""),
              age: l.age || (l.patient ? l.patient.age : 35),
              gender: l.gender || (l.patient ? l.patient.gender : "Male"),
              visitId: l.visitId || "",
              consultantId: l.consultantId || "",
              consultantName: l.consultantName || "Doctor",
              testCategory: l.testCategory || l.category || "General Pathology",
              tests: l.items && l.items.length > 0 ? l.items.map((item: any) => item.testName) : [l.testName || "Lab Test"],
              totalFee: l.totalFee || l.fee || 0,
              priority: l.priority || "NORMAL",
              status: l.status || "ORDERED",
              requestDate: toPKTDateString(l.requestDate),
              createdAt: l.createdAt || l.requestDate,
              currentVersion: l.currentVersion || 1,
              resultsV1: l.resultsV1,
              resultsV2: l.resultsV2,
              revisionReason: l.revisionReason,
              revisionComment: l.revisionComment,
              attachedPdfName: l.attachedPdfName,
              attachedPdfUrl: l.attachedPdfUrl,
              attachedImageBase64: l.attachedImageBase64,
            }))
          );
        }
      })
      .catch(() => {});
  }, [showArchivedTab]);

  // Fetch next MRN preview whenever the new requisition modal opens
  useEffect(() => {
    if (!isCreateNewModalOpen) return;
    setIsFetchingMrn(true);
    fetch("/api/patients/next-mrn")
      .then((r) => r.json())
      .then((data) => {
        if (data.nextMrn) setNextMrn(data.nextMrn);
      })
      .catch(() => setNextMrn("Auto-assigned"))
      .finally(() => setIsFetchingMrn(false));
  }, [isCreateNewModalOpen]);

  useEffect(() => {
    if (activeTab !== "lab_expenses") return;
    let isCurrent = true;
    setIsLoadingLabExpenses(true);
    setLabExpenseError("");

    fetch("/api/cash?period=all")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load laboratory expenses.");
        return data;
      })
      .then((data) => {
        if (!isCurrent) return;
        const expenses = (Array.isArray(data.transactions) ? data.transactions : [])
          .filter((transaction: any) =>
            transaction.transactionType === "EXPENSE" &&
            String(transaction.department || "").toLowerCase() === "laboratory"
          )
          .map((transaction: any): CashTransactionRecord => {
            const transactionDate = transaction.transactionDate || transaction.date;
            const parsedDate = transactionDate ? new Date(transactionDate) : new Date();
            return {
              id: transaction.id || transaction._id || transaction.transactionNumber,
              transactionNumber: transaction.transactionNumber || "—",
              transactionType: "EXPENSE",
              category: transaction.category || "Laboratory Expense",
              department: transaction.department || "Laboratory",
              amount: Number(transaction.amount) || 0,
              paymentMethod: transaction.paymentMethod || "CASH",
              description: transaction.description || "—",
              date: toPKTDateString(parsedDate),
              time: Number.isNaN(parsedDate.getTime()) ? "" : parsedDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              createdBy: transaction.createdBy || transaction.enteredBy || "Lab Staff",
            };
          });
        setLabExpenses(expenses);
      })
      .catch((error) => {
        if (isCurrent) setLabExpenseError(error.message || "Could not load laboratory expenses.");
      })
      .finally(() => {
        if (isCurrent) setIsLoadingLabExpenses(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [activeTab]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsActionDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reset test progression and identity confirmation when a different order is opened.
  useEffect(() => {
    setActiveTestIndex(0);
    setDraftResultsByTest({});
    setDraftRemarksByTest({});
    setIdentityConfirmed(false);
  }, [selectedOrderForResult?.id]);

  // Resolve the selected test form while keeping the same patient/order context.
  useEffect(() => {
    if (selectedOrderForResult) {
      setIsActionDropdownOpen(false);
      const testCode =
        selectedOrderForResult.tests && selectedOrderForResult.tests[activeTestIndex]
          ? selectedOrderForResult.tests[activeTestIndex]
          : "CBC";
      const tmpl = getTemplateByCode(testCode) || DEFAULT_LAB_TEMPLATES[0];
      setActiveTemplate(tmpl);

      // Restore this test's draft, or initialize its own defaults.
      const initial: Record<string, string> = { ...(draftResultsByTest[tmpl.code] || {}) };
      tmpl.parameters.forEach((p) => {
        if (initial[p.parameterId] === undefined && p.defaultValue) initial[p.parameterId] = p.defaultValue;
      });
      setFormResults(initial);
      setTechnicianNotes(draftRemarksByTest[tmpl.code] ?? tmpl.defaultRemarks ?? "");
      setUploadedFileName(`${selectedOrderForResult.mrNumber}_${tmpl.code}_REPORT.pdf`);
    } else {
      setActiveTemplate(null);
    }
  }, [selectedOrderForResult, activeTestIndex, draftResultsByTest, draftRemarksByTest]);

  const handleInputChange = (paramId: string, val: string) => {
    setFormResults((prev) => ({ ...prev, [paramId]: val }));
  };

  const handleLabExpenseSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(labExpenseAmount);
    if (!Number.isFinite(amount) || amount <= 0 || !labExpenseDescription.trim()) {
      setLabExpenseError("Enter a valid amount and expense description.");
      return;
    }

    setIsSavingLabExpense(true);
    setLabExpenseError("");
    try {
      const response = await fetch("/api/cash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionNumber: `TXN-LAB-EXP-${Date.now()}`,
          transactionType: "EXPENSE",
          category: labExpenseCategory,
          department: "Laboratory",
          amount,
          paymentMethod: labExpensePaymentMethod,
          description: labExpenseDescription.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save the lab expense.");

      const saved = data.transaction || {};
      const now = new Date();
      setLabExpenses((current) => [{
        id: saved.id || saved._id || saved.transactionNumber,
        transactionNumber: saved.transactionNumber || `TXN-LAB-EXP-${Date.now()}`,
        transactionType: "EXPENSE",
        category: saved.category || labExpenseCategory,
        department: saved.department || "Laboratory",
        amount: Number(saved.amount ?? amount),
        paymentMethod: saved.paymentMethod || labExpensePaymentMethod,
        description: saved.description || labExpenseDescription.trim(),
        date: toPKTDateString(saved.transactionDate || now),
        time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        createdBy: "Lab Staff",
      }, ...current]);
      setLabExpenseAmount("");
      setLabExpenseDescription("");
      setIsLabExpenseModalOpen(false);
    } catch (error: any) {
      setLabExpenseError(error.message || "Could not save the lab expense.");
    } finally {
      setIsSavingLabExpense(false);
    }
  };

  // Master Finalization Handler (supports "DOCTOR", "PRINT", "BOTH")
  const handleExecuteFinalization = async (actionType: "DOCTOR" | "PRINT" | "BOTH") => {
    if (!selectedOrderForResult || !activeTemplate) return;

    if (!identityConfirmed) {
      alert("PATIENT SAFETY CHECK: Please check the confirmation checkbox verifying Patient MRN & specimen tube identity.");
      return;
    }

    const isV2 = selectedOrderForResult.status === "REVISION_REQUESTED";
    const currentTestCode = activeTemplate.code;
    const testResults = {
      ...draftResultsByTest,
      [currentTestCode]: formResults,
    };
    const testRemarks = {
      ...draftRemarksByTest,
      [currentTestCode]: technicianNotes,
    };

    // Target status depending on action selection
    let targetStatus: LabOrderRecord["status"] = "ACCEPTED";
    if (actionType === "DOCTOR" || actionType === "BOTH") {
      targetStatus = "SUBMITTED_TO_CONSULTANT";
    }

    try {
      const res = await fetch("/api/lab-reports/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          labOrderId: selectedOrderForResult.id,
          testResults: Object.fromEntries(
            Object.entries(testResults).map(([code, results]) => [code, {
              results,
              remarks: testRemarks[code] || activeTemplate.defaultRemarks || "",
            }])
          ),
          resultsJson: JSON.stringify(formResults),
          testCode: currentTestCode,
          remarks: technicianNotes,
          technicianName: "Lab Technologist",
          isVersion2: isV2,
          targetStatus: targetStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Could not finalize this report. The requisition has been saved; please retry.");
        return;
      }
      console.log("Lab report finalized:", data);
    } catch (err) {
      console.error("Finalization error:", err);
      alert("Could not finalize this report due to a network error. The requisition has been saved; please retry.");
      return;
    }

    // Call frontend handler to update master state
    const combinedTestResults = Object.fromEntries(
      Object.entries(testResults).map(([code, results]) => [code, {
        results,
        remarks: testRemarks[code] || "",
      }])
    );
    const combinedResultsJson = JSON.stringify({ __labTests: combinedTestResults });
    onSubmitLabResult(
      selectedOrderForResult.id,
      combinedResultsJson,
      uploadedFileName,
      isV2,
      uploadedImageBase64
    );

    if (onUpdateLabOrderStatus) {
      onUpdateLabOrderStatus(selectedOrderForResult.id, targetStatus);
    }

    // Direct print the report without opening a custom application preview screen.
    if (actionType === "PRINT" || actionType === "BOTH") {
      const finalOrderForPrint = {
        ...selectedOrderForResult,
        resultsV1: combinedResultsJson,
        status: targetStatus,
      };
      const reportSheets = selectedOrderForResult.tests.map((test) => {
        const template = getTemplateByCode(test) || DEFAULT_LAB_TEMPLATES[0];
        return handleGeneratePrintHtml(finalOrderForPrint, template.code, testResults[template.code] || {}, testRemarks[template.code]);
      });
      openDirectPrintWindow(reportSheets);
    }

    setIsActionDropdownOpen(false);
    setSelectedOrderForResult(null);
    setUploadedImageBase64(undefined);
  };

  // Build print-ready report HTML for a direct browser print popup
  const handleGeneratePrintHtml = (
    order: LabOrderRecord,
    requestedTestCode?: string,
    enteredResults?: Record<string, string>,
    enteredRemarks?: string
  ): string => {
    const testCode = requestedTestCode || (order.tests && order.tests[0] ? order.tests[0] : "CBC");
    const tmpl = getTemplateByCode(testCode) || DEFAULT_LAB_TEMPLATES[0];

    let resultsObj: Record<string, string> = enteredResults || {};
    let reportRemarks = enteredRemarks || "";
    if (!enteredResults) {
      try {
        const reportText = order.resultsV2 || order.resultsV1;
        const parsed = reportText ? JSON.parse(reportText) : {};
        const testResult = parsed.__labTests?.[tmpl.code] || parsed.__labTests?.[testCode];
        if (testResult && typeof testResult === "object" && !Array.isArray(testResult)) {
          resultsObj = testResult.results && typeof testResult.results === "object"
            ? testResult.results
            : testResult;
          reportRemarks = testResult.remarks || reportRemarks;
        } else {
          resultsObj = parsed;
        }
      } catch {
        resultsObj = { notes: order.resultsV2 || order.resultsV1 || "" };
      }
    }

    const evaluated = labTemplateEngine.evaluateAllResults(tmpl, resultsObj);

    return labPdfReportGenerator.generateHtmlReport({
      reportId: `LABREP-${order.orderNumber}`,
      orderNumber: order.orderNumber,
      patientName: order.patientName,
      mrNumber: order.mrNumber,
      cnic: order.cnic || "",
      age: order.age || 35,
      gender: order.gender || "Male",
      admissionId: "OPD",
      consultantName: order.consultantName,
      testCategory: tmpl.category,
      testName: tmpl.name,
      sampleDate: order.requestDate || new Date().toLocaleDateString(),
      reportDate: new Date().toLocaleDateString(),
      technicianName: "Lab Technologist",
      template: tmpl,
      evaluatedResults: evaluated,
      remarks: reportRemarks,
      versionNumber: order.currentVersion || 1,
    });
  };

  const openDirectPrintWindow = (html: string | string[]) => {
    const printFrame = document.createElement("iframe");
    printFrame.setAttribute("aria-hidden", "true");
    printFrame.title = "Lab report print frame";
    printFrame.style.cssText = "position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;visibility:visible";
    document.body.appendChild(printFrame);

    const printDocument = printFrame.contentDocument;
    const printWindow = printFrame.contentWindow;
    if (!printDocument || !printWindow) {
      printFrame.remove();
      alert("Could not prepare the report for printing. Please try again.");
      return;
    }

    const pageCss = `
      @page { size: A4 portrait; margin: 0 !important; }
      *, *::before, *::after { box-sizing: border-box !important; }
      html, body { width: 210mm !important; height: 297mm !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: #fff !important; color: #000 !important; }
      body { font-family: Arial, Helvetica, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      #lab-print-document { width: 210mm; }
      .lab-print-sheet { position: relative; width: 210mm; height: 297mm; overflow: hidden; page-break-after: always; break-after: page; }
      .lab-print-sheet:last-child { page-break-after: auto; break-after: auto; }
      .lab-report-document, .lab-report-document * { background: #fff !important; box-shadow: none !important; }
      .lab-report-document { position: absolute !important; top: 64mm !important; left: 10mm !important; width: 190mm !important; max-width: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; color: #000 !important; transform-origin: top left !important; }
      .lab-report-document * { border-color: transparent !important; }
      .lab-report-document table, .lab-report-document thead, .lab-report-document tbody, .lab-report-document tr, .lab-report-document th, .lab-report-document td { border: 0 !important; outline: 0 !important; }
      .lab-report-document th, .lab-report-document td { color: #000 !important; }
      .lab-report-document .flex.justify-between.items-start { display: grid !important; grid-template-columns: 1fr 1fr !important; align-items: start !important; margin: 0 0 10mm !important; padding: 0 !important; border: 0 !important; font-size: 13px !important; line-height: 1.45 !important; }
      .lab-report-document .print-remarks { display: block !important; width: calc(100% - 15mm) !important; margin: 5mm 0 0 15mm !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; background: #fff !important; color: #000 !important; text-align: left !important; }
      .lab-report-document .print-remarks div, .lab-report-document .print-remarks p { margin: 0 0 2mm !important; padding: 0 !important; color: #000 !important; background: #fff !important; text-align: left !important; white-space: pre-wrap !important; overflow-wrap: anywhere !important; line-height: 1.35 !important; }
      .lab-report-document .print-generated-footer { display: none !important; }
      .lab-report-document .report-demographics-left { margin-left: 15mm !important; }
      .lab-report-document .report-demographics-right { margin-right: 20mm !important; }
      .lab-report-document .report-section-title,
      .lab-report-document .report-test-label,
      .lab-report-document .report-test-name { padding-left: 15mm !important; }
      .lab-report-document .report-test-name,
      .lab-report-document th { text-decoration: underline !important; }
      .lab-report-document .report-test-name { font-size: 15px !important; }
      .lab-report-document .report-section-title { font-size: 15px !important; }
      .lab-report-document .report-test-label { font-size: 13px !important; }
      .lab-report-document .mt-4.mb-3 { margin-top: 0 !important; margin-bottom: 3mm !important; }
      .lab-report-document .report-section-title,
      .lab-report-document .report-test-label,
      .lab-report-document .report-test-name { line-height: 1.3 !important; }
      .lab-report-document table { width: 100% !important; table-layout: fixed; border-collapse: collapse; page-break-inside: auto !important; break-inside: auto !important; }
      .lab-report-document th, .lab-report-document td { padding: 7px 4px !important; font-size: 13px !important; line-height: 1.3 !important; vertical-align: top; overflow-wrap: anywhere; word-break: break-word; }
      .lab-report-document th.report-first-col, .lab-report-document td.report-first-col { padding-left: 15mm !important; }
      .lab-report-document th.report-last-col, .lab-report-document td.report-last-col { padding-right: 18mm !important; }
      .lab-report-document tr, .lab-report-document th, .lab-report-document td { page-break-inside: avoid !important; break-inside: avoid !important; }
      @media print { html, body { width: 210mm !important; height: auto !important; overflow: visible !important; } #lab-print-document { width: 210mm !important; } .lab-print-sheet { width: 210mm !important; height: 297mm !important; overflow: hidden !important; page-break-after: always !important; break-after: page !important; } .lab-print-sheet:last-child { page-break-after: auto !important; break-after: auto !important; } }
    `;

    const reports = Array.isArray(html) ? html : [html];
    const reportMarkup = reports
      .map((report) => `<section class="lab-print-sheet">${report.replace(/<style[\s\S]*?<\/style>/i, "")}</section>`)
      .join("");
    printDocument.open();
    printDocument.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title></title></head><body><main id="lab-print-document">${reportMarkup}</main></body></html>`);
    for (const stylesheet of Array.from(document.querySelectorAll('link[rel="stylesheet"]'))) {
      printDocument.head.appendChild(stylesheet.cloneNode(true));
    }
    const copiedStylesheets = Array.from(printDocument.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'));
    const pageStyle = printDocument.createElement("style");
    pageStyle.textContent = pageCss;
    printDocument.head.appendChild(pageStyle);
    printDocument.close();

    const cleanup = () => window.setTimeout(() => printFrame.remove(), 1000);
    printWindow.onafterprint = cleanup;
    window.setTimeout(() => printFrame.remove(), 60000);

    const printWhenReady = async () => {
      try {
        await Promise.all(copiedStylesheets.map((stylesheet) => {
          if (stylesheet.sheet) return Promise.resolve();
          return new Promise<void>((resolve) => {
            const timeout = window.setTimeout(resolve, 5000);
            const finish = () => {
              window.clearTimeout(timeout);
              resolve();
            };
            stylesheet.addEventListener("load", finish, { once: true });
            stylesheet.addEventListener("error", finish, { once: true });
          });
        }));
        await Promise.all(
          Array.from(printDocument.images).map((image) =>
            image.complete ? Promise.resolve() : new Promise<void>((resolve) => {
              image.onload = () => resolve();
              image.onerror = () => resolve();
            })
          )
        );
        if ("fonts" in printDocument) await printDocument.fonts.ready;

        const sheets = Array.from(printDocument.querySelectorAll<HTMLElement>(".lab-print-sheet"));
        if (sheets.length === 0) throw new Error("Lab report content is missing.");

        for (const sheet of sheets) {
          const report = sheet.querySelector<HTMLElement>(".lab-report-document");
          if (!report) throw new Error("A lab report sheet is missing its report content.");
          const availableWidth = sheet.clientWidth - 20 * (96 / 25.4);
          const availableHeight = 215 * (96 / 25.4);
          const scale = Math.min(1, availableWidth / report.scrollWidth, availableHeight / report.scrollHeight);
          report.style.transform = `scale(${scale})`;
        }

        printWindow.focus();
        printWindow.print();
      } catch (error) {
        console.error("Lab report print error:", error);
        printFrame.remove();
        alert("Could not prepare the report for printing. Please try again.");
      }
    };

    window.setTimeout(printWhenReady, 250);
  };

  // Launch New Requisition & Prompt Result Entry
  const handleConfirmNewRequisition = async () => {
    const patientName = selectedPatientForNew ? selectedPatientForNew.fullName : customPatientName.trim();

    if (!patientName) {
      alert("Please select an existing patient or enter Patient Full Name.");
      return;
    }

    if (selectedTestCodesForNew.length === 0) {
      alert("Please select at least one laboratory test template.");
      return;
    }

    const totalFee = Number(newReqTotalAmount);
    if (newReqTotalAmount.trim() === "" || !Number.isFinite(totalFee) || totalFee < 0) {
      alert("Please enter a valid non-negative amount for the selected laboratory tests.");
      return;
    }

    let finalPatientId: string;
    let finalMrn: string;
    let finalCnic: string;

    if (selectedPatientForNew) {
      // Existing registered patient — use their DB ID and MRN directly
      finalPatientId = selectedPatientForNew.id;
      finalMrn = selectedPatientForNew.mrNumber;
      finalCnic = selectedPatientForNew.cnic || "";
    } else {
      // Manual entry — register via centralized patient API first to get a real sequential MRN
      const registeredPatient = await createPatientApi({
        id: "",
        mrNumber: "",
        fullName: customPatientName.trim(),
        fatherHusbandName: "",
        age: customAge,
        gender: customGender,
        phone: "0300-0000000",  // Placeholder; receptionist can update later
        cnic: customCnic.trim() || "",
        bloodGroup: "UNKNOWN",
        registrationDate: new Date().toISOString().split("T")[0],
      });

      if (!registeredPatient) {
        alert("Failed to register new patient. Please try again or register via the Receptionist Portal.");
        return;
      }

      finalPatientId = registeredPatient.id;
      finalMrn = registeredPatient.mrNumber;
      finalCnic = registeredPatient.cnic || customCnic.trim();
    }

    const newOrderNumber = `LAB-${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 90)}`;
    const newOrder: LabOrderRecord = {
      id: `lab-${Date.now()}`,
      orderNumber: newOrderNumber,
      patientId: finalPatientId,
      patientName: patientName,
      mrNumber: finalMrn,
      cnic: finalCnic,
      age: customAge,
      gender: customGender,
      visitId: `vst-direct-${Date.now()}`,
      consultantId: "c-direct",
      consultantName: customConsultant || "Dr. Direct Lab Request",
      testCategory: getTemplateByCode(selectedTestCodesForNew[0])?.category || "General Pathology",
      tests: selectedTestCodesForNew,
      totalFee,
      priority: "NORMAL",
      status: "ORDERED",
      requestDate: new Date().toISOString().split("T")[0],
      currentVersion: 1,
    };

    if (!onAddLabOrder) {
      alert("Lab requisition saving is unavailable. Please refresh the portal and try again.");
      return;
    }

    const savedOrder = await onAddLabOrder(newOrder);
    if (!savedOrder) {
      alert("The lab requisition could not be saved. Please check the patient details and try again.");
      return;
    }

    // Close creation modal and open result entry pop-up on front!
    setIsCreateNewModalOpen(false);
    setSelectedTestCodesForNew([]);
    setNewReqTemplateSearch("");
    setNewReqTotalAmount("");
    setSelectedOrderForResult(savedOrder);
  };

  const handleOpenBlankRequisition = () => {
    setSelectedPatientForNew(null);
    setCustomMrn("");
    setCustomPatientName("");
    setCustomCnic("");
    setPatientSearchInput("");
    setSelectedTestCodesForNew([]);
    setNewReqTemplateSearch("");
    setNewReqTotalAmount("");
    setIsCreateNewModalOpen(true);
  };

  // Launch Result Entry directly from Test Catalog by opening Requisition Modal with patient input
  const handleLaunchResultForTemplate = (tmpl: LabTemplateDef) => {
    setSelectedPatientForNew(null);
    setCustomMrn("");
    setCustomPatientName("");
    setCustomCnic("");
    setSelectedTestCodesForNew([tmpl.code]);
    setIsCreateNewModalOpen(true);
  };

  // Date & Day Formatter Helper
  const formatDateAndDay = (dateStr?: string) => {
    if (!dateStr) dateStr = new Date().toISOString().split("T")[0];
    try {
      const d = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
      if (isNaN(d.getTime())) return dateStr;
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
      const formattedDate = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
      return `${formattedDate} (${dayName})`;
    } catch {
      return dateStr;
    }
  };

  // Filter orders by search query, date filter, and archive status
  // Use PKT (Asia/Karachi) date strings to avoid UTC midnight mismatch
  const todayPKT = toPKTDateString(new Date());
  const yesterdayPKT = toPKTDateString(new Date(Date.now() - 86400000));

  const todayForWeek = new Date(`${todayPKT}T12:00:00Z`);
  const weekStartDate = new Date(todayForWeek);
  weekStartDate.setUTCDate(todayForWeek.getUTCDate() - ((todayForWeek.getUTCDay() + 6) % 7));
  const weekStartPKT = weekStartDate.toISOString().slice(0, 10);
  const weekEndDate = new Date(weekStartDate);
  weekEndDate.setUTCDate(weekStartDate.getUTCDate() + 6);
  const weekEndPKT = weekEndDate.toISOString().slice(0, 10);
  const currentMonthPKT = todayPKT.slice(0, 7);

  const labOrdersWithEarnings = labOrders.filter((order) => Number(order.totalFee) > 0);
  const monthlyLabOrdersWithEarnings = monthlyLabOrders.filter((order) => Number(order.totalFee) > 0);
  const getLabOrderDate = (order: LabOrderRecord) => toPKTDateString(order.createdAt || order.requestDate);
  const todayLabEarnings = labOrdersWithEarnings
    .filter((order) => getLabOrderDate(order) === todayPKT)
    .reduce((sum, order) => sum + Number(order.totalFee), 0);
  const weeklyLabEarnings = labOrdersWithEarnings
    .filter((order) => getLabOrderDate(order) >= weekStartPKT && getLabOrderDate(order) <= weekEndPKT)
    .reduce((sum, order) => sum + Number(order.totalFee), 0);
  const visibleLabEarnings = (labEarningPeriod === "MONTH" ? monthlyLabOrdersWithEarnings : labOrdersWithEarnings)
    .filter((order) => {
      const orderDate = getLabOrderDate(order);
      if (labEarningPeriod === "TODAY") return orderDate === todayPKT;
      if (labEarningPeriod === "WEEK") return orderDate >= weekStartPKT && orderDate <= weekEndPKT;
      if (labEarningPeriod === "MONTH") return orderDate.slice(0, 7) === currentMonthPKT;
      return true;
    })
    .sort((a, b) => new Date(b.createdAt || b.requestDate).getTime() - new Date(a.createdAt || a.requestDate).getTime());

  // When archive tab is active, use the full historical list; otherwise today's prop
  const sourceOrders = selectedLogDate === "MONTH"
    ? monthlyLabOrders
    : showArchivedTab ? allLabOrders : labOrders;

  const filteredOrders = sourceOrders.filter((l) => {
    const isArchived = archivedOrderIds.includes(l.id);
    if (showArchivedTab ? !isArchived : isArchived) return false;

    if (selectedLogDate !== "ALL") {
      if (selectedLogDate === "TODAY" && l.requestDate !== todayPKT) return false;
      if (selectedLogDate === "YESTERDAY" && l.requestDate !== yesterdayPKT) return false;
      if (selectedLogDate === "MONTH" && toPKTDateString(l.requestDate).slice(0, 7) !== currentMonthPKT) return false;
    }

    if (!searchMrnQuery.trim()) return true;
    const q = searchMrnQuery.toLowerCase();
    return (
      l.mrNumber.toLowerCase().includes(q) ||
      l.patientName.toLowerCase().includes(q) ||
      (l.cnic && l.cnic.toLowerCase().includes(q)) ||
      l.orderNumber.toLowerCase().includes(q)
    );
  });

  // Download Daily ZIP Archive Handler
  const handleDownloadDailyZip = async () => {

    const zipSourceOrders = selectedLogDate === "MONTH" ? monthlyLabOrders : labOrders;
    const targetOrders = zipSourceOrders.filter((o) => {
      const isCompleted = o.status === "ACCEPTED" || o.status === "SUBMITTED_TO_CONSULTANT" || Boolean(o.resultsV1);
      const notArchived = !archivedOrderIds.includes(o.id);
      let matchesDate = true;
      if (selectedLogDate === "TODAY") matchesDate = o.requestDate === todayPKT;
      else if (selectedLogDate === "YESTERDAY") matchesDate = o.requestDate === yesterdayPKT;
      else if (selectedLogDate === "MONTH") matchesDate = toPKTDateString(o.requestDate).slice(0, 7) === currentMonthPKT;
      else if (selectedLogDate !== "ALL") matchesDate = o.requestDate === selectedLogDate;
      return isCompleted && notArchived && matchesDate;
    });

    if (targetOrders.length === 0) {
      alert("No finalized daily lab reports found matching your current filter to download.");
      return;
    }

    const zip = new JSZip();
    const dateTag = selectedLogDate === "ALL" || selectedLogDate === "TODAY" ? todayPKT : selectedLogDate;
    const folderName = `BILAL_HOSPITAL_LAB_REPORTS_${dateTag}`;
    const folder = zip.folder(folderName);

    for (const order of targetOrders) {
      const rawCnic = order.cnic && order.cnic.trim() ? order.cnic.trim().replace(/[/\\?%*:|"<>]/g, "-") : "N-A";
      const cleanName = order.patientName ? order.patientName.trim().replace(/[/\\?%*:|"<>]/g, "_") : "PATIENT";
      // Exact filename format: NAME(CNIC).html
      const filename = `${cleanName}(${rawCnic}).html`;

      const testCode = order.tests && order.tests[0] ? order.tests[0] : "CBC";
      const tmpl = getTemplateByCode(testCode) || DEFAULT_LAB_TEMPLATES[0];

      let resultsObj: Record<string, string> = {};
      try {
        const parsed: any = order.resultsV1 ? JSON.parse(order.resultsV1) : {};
        resultsObj = parsed.__labTests?.[tmpl.code]?.results || parsed.__labTests?.[tmpl.code] || parsed;
      } catch {
        resultsObj = { notes: order.resultsV1 || "" };
      }

      const evaluated = labTemplateEngine.evaluateAllResults(tmpl, resultsObj);

      const htmlContent = labPdfReportGenerator.generateHtmlReport({
        reportId: `LABREP-${order.orderNumber}`,
        orderNumber: order.orderNumber,
        patientName: order.patientName,
        mrNumber: order.mrNumber,
        cnic: order.cnic || "",
        age: order.age || 35,
        gender: order.gender || "Male",
        admissionId: "OPD",
        consultantName: order.consultantName,
        testCategory: tmpl.category,
        testName: tmpl.name,
        sampleDate: order.requestDate || new Date().toLocaleDateString(),
        reportDate: new Date().toLocaleDateString(),
        technicianName: "Lab Technologist",
        template: tmpl,
        evaluatedResults: evaluated,
        versionNumber: order.currentVersion || 1,
      });

      if (folder) {
        folder.file(filename, htmlContent);
      }
    }

    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${folderName}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    // Ask to clear daily list
    if (window.confirm(`Downloaded ${targetOrders.length} reports in ZIP format as "${folderName}.zip"!\n\nDo you want to clear these downloaded reports from the active daily list to start a fresh daily list?`)) {
      const updatedArchivedIds = Array.from(new Set([...archivedOrderIds, ...targetOrders.map((o) => o.id)]));
      setArchivedOrderIds(updatedArchivedIds);
      try {
        localStorage.setItem("lab_archived_order_ids", JSON.stringify(updatedArchivedIds));
      } catch {}
    }
  };

  const revisionOrders = filteredOrders.filter((l) => l.status === "REVISION_REQUESTED");
  const pendingOrders = filteredOrders.filter(
    (l) => l.status === "ORDERED" || l.status === "SAMPLE_COLLECTED" || l.status === "PROCESSING"
  );
  const allRevisionOrders = filteredOrders.filter((l) => l.status === "REVISION_REQUESTED");

  // Tab views
  const isQueueTab = activeTab === "lab_queue" || activeTab === "orders" || activeTab === "overview";
  const isResultEntryTab = activeTab === "result_entry";
  const isTestsListTab = activeTab === "tests_list";
  const isLabExpensesTab = activeTab === "lab_expenses";
  const isLabEarningTab = activeTab === "lab_earning";
  const isVersionHistoryTab = activeTab === "version_history";
  const isRevisionTab = activeTab === "revision_notices";

  // Catalog filtered list — built-in (with any overrides applied) + custom templates
  const effectiveDefaultTemplates = DEFAULT_LAB_TEMPLATES.map(
    (t) => templateOverrides[t.code] || t
  );
  const allCatalogTemplates = [...effectiveDefaultTemplates, ...customTemplates];
  const filteredTemplates = allCatalogTemplates.filter((t) => {
    const matchesCategory =
      selectedCategoryFilter === "ALL" ||
      t.category.toUpperCase() === selectedCategoryFilter.toUpperCase();
    if (!catalogSearchQuery.trim()) return matchesCategory;

    const q = catalogSearchQuery.toLowerCase();
    const matchesQuery =
      t.code.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      (t.fullForm && t.fullForm.toLowerCase().includes(q)) ||
      (t.templateFileName && t.templateFileName.toLowerCase().includes(q)) ||
      t.parameters.some((p) => p.name.toLowerCase().includes(q));

    return matchesCategory && matchesQuery;
  });

  // Open modal to add a completely new template
  const handleOpenAddTemplate = () => {
    setEditingTemplateCode(null);
    setIsEditingBuiltIn(false);
    setTmplCode("");
    setTmplName("");
    setTmplCategory("Biochemistry");
    setTmplSampleType("Serum");
    setTmplDescription("");
    setTmplDefaultSection("Chemical Parameters");
    setTmplParams([
      {
        parameterId: `param_${Date.now()}_1`,
        name: "",
        section: "Chemical Parameters",
        unit: "",
        referenceRange: "",
        inputType: "NUMBER",
        options: "",
      },
    ]);
    setTmplError("");
    setIsTemplateModalOpen(true);
  };

  // Open modal to edit ANY existing template (built-in or custom)
  const handleOpenEditTemplate = (tmpl: LabTemplateDef) => {
    const isBuiltIn = isBuiltInTemplate(tmpl.code);
    setEditingTemplateCode(tmpl.code);
    setIsEditingBuiltIn(isBuiltIn);
    setTmplCode(tmpl.code);
    setTmplName(tmpl.name);
    setTmplCategory(tmpl.category || "Biochemistry");
    setTmplSampleType(tmpl.sampleType || "Serum");
    setTmplDescription(tmpl.description || "");
    const defaultSec = tmpl.sections?.[0] || "Chemical Parameters";
    setTmplDefaultSection(defaultSec);
    setTmplParams(
      tmpl.parameters.map((p, idx) => ({
        parameterId: p.parameterId || `param_${idx + 1}`,
        name: p.name || "",
        section: p.section || defaultSec,
        unit: p.unit || "",
        referenceRange: p.referenceRange || "",
        inputType: p.inputType || "NUMBER",
        options: p.options ? p.options.join(", ") : "",
      }))
    );
    setTmplError("");
    setIsTemplateModalOpen(true);
  };

  // Save template (creates new or updates existing built-in/custom)
  const handleSaveTemplate = () => {
    setTmplError("");
    const cleanCode = tmplCode.trim().toUpperCase().replace(/\s+/g, "_");
    if (!cleanCode) {
      setTmplError("Test Code is required.");
      return;
    }
    if (!tmplName.trim()) {
      setTmplError("Test Name is required.");
      return;
    }

    // If adding a new template, ensure code is not already taken
    if (!editingTemplateCode) {
      if (
        DEFAULT_LAB_TEMPLATES.some((t) => t.code === cleanCode) ||
        customTemplates.some((t) => t.code === cleanCode)
      ) {
        setTmplError(`Code "${cleanCode}" already exists. Please choose a unique test code.`);
        return;
      }
    }

    const validParams = tmplParams.filter((p) => p.name.trim());
    if (validParams.length === 0) {
      setTmplError("Please add at least one test parameter.");
      return;
    }

    // Collect all distinct sections
    const distinctSections = Array.from(
      new Set(
        validParams
          .map((p) => p.section.trim() || tmplDefaultSection.trim() || "Chemical Parameters")
          .filter(Boolean)
      )
    );

    const updatedTemplate: LabTemplateDef = {
      code: cleanCode,
      name: tmplName.trim(),
      category: tmplCategory,
      sampleType: tmplSampleType.trim() || "Serum",
      description: tmplDescription.trim() || tmplName.trim(),
      sections:
        distinctSections.length > 0
          ? distinctSections
          : [tmplDefaultSection.trim() || "Chemical Parameters"],
      parameters: validParams.map((p, i) => {
        const fallbackId =
          p.name.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "") || `p_${i + 1}`;
        const finalParamId =
          p.parameterId && !p.parameterId.startsWith("param_") ? p.parameterId : fallbackId;

        return {
          parameterId: finalParamId,
          name: p.name.trim(),
          section: p.section.trim() || tmplDefaultSection.trim() || "Chemical Parameters",
          unit: p.unit.trim() || undefined,
          referenceRange: p.referenceRange.trim() || undefined,
          inputType: p.inputType,
          options:
            p.inputType === "SELECT" && p.options.trim()
              ? p.options.split(",").map((o) => o.trim()).filter(Boolean)
              : undefined,
          displayOrder: i + 1,
        };
      }),
    };

    if (isEditingBuiltIn) {
      saveTemplateOverride(updatedTemplate);
      setTemplateOverrides(getTemplateOverrides());
    } else {
      saveCustomTemplate(updatedTemplate);
      setCustomTemplates(getCustomTemplates());
    }

    setIsTemplateModalOpen(false);
    setEditingTemplateCode(null);
  };

  // Reset a modified built-in template to factory default
  const handleResetTemplate = (code: string) => {
    if (
      window.confirm(
        `Reset template "${code}" to factory default settings? Any customizations will be discarded.`
      )
    ) {
      resetTemplateToDefault(code);
      setTemplateOverrides(getTemplateOverrides());
    }
  };

  // Delete a custom template
  const handleDeleteCustomTemplate = (code: string) => {
    if (!window.confirm(`Delete custom template "${code}"? This cannot be undone.`)) return;
    deleteCustomTemplate(code);
    setCustomTemplates(getCustomTemplates());
  };

  // Filter patients for new requisition modal search
  const searchedPatients = patients.filter((p) => {
    if (!patientSearchInput.trim()) return false;
    const q = patientSearchInput.toLowerCase();
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.mrNumber.toLowerCase().includes(q) ||
      (p.cnic && p.cnic.includes(q)) ||
      p.phone.includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {isLabExpensesTab && (
        <div className="space-y-5">
          <div className="flex flex-col gap-4 rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50 to-white p-5 shadow-sm dark:border-rose-950 dark:from-rose-950/30 dark:to-slate-900 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                <Receipt className="h-4 w-4" />
                <span>Laboratory Finance</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">Lab Expenses</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Record and review laboratory purchases and operating costs.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setLabExpenseError("");
                setIsLabExpenseModalOpen(true);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-md transition-colors hover:bg-rose-500 sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Add Lab Expense
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-rose-200 bg-white p-4 dark:border-rose-950 dark:bg-slate-900">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Recorded Expenses</div>
              <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{labExpenses.length}</div>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-white p-4 dark:border-rose-950 dark:bg-slate-900">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Total Lab Cash Out</div>
              <div className="mt-1 font-mono text-2xl font-black text-rose-600 dark:text-rose-400">
                Rs. {labExpenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0).toLocaleString()}
              </div>
            </div>
          </div>

          {labExpenseError && (
            <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              {labExpenseError}
            </div>
          )}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:px-6">
              <h3 className="font-black text-slate-900 dark:text-white">Laboratory Expense Ledger</h3>
              <p className="mt-1 text-[11px] text-slate-500">Expenses are also recorded in the hospital central cash ledger.</p>
            </div>

            {isLoadingLabExpenses ? (
              <div className="px-4 py-12 text-center text-sm text-slate-500">Loading laboratory expenses…</div>
            ) : labExpenses.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-slate-500">No laboratory expenses have been recorded yet.</div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[800px] text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                        <th className="px-4 py-3">Date & Day</th>
                        <th className="px-4 py-3">Transaction</th>
                        <th className="px-4 py-3">Expense Category</th>
                        <th className="px-4 py-3">Description</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {labExpenses.map((expense) => (
                        <tr key={expense.id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                            {formatPKTDateAndDay(expense.date)}
                            {expense.time && <span className="mt-0.5 block text-[10px] text-slate-400">{expense.time}</span>}
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-slate-700 dark:text-slate-200">{expense.transactionNumber}</td>
                          <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">{expense.category}</td>
                          <td className="max-w-sm whitespace-normal break-words px-4 py-3 text-slate-600 dark:text-slate-300">{expense.description}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{expense.paymentMethod}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-black text-rose-600 dark:text-rose-400">Rs. {Number(expense.amount).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-3 p-3 md:hidden">
                  {labExpenses.map((expense) => (
                    <article key={expense.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="break-words text-sm font-bold text-slate-900 dark:text-white">{expense.category}</h4>
                          <p className="mt-1 break-words text-xs text-slate-600 dark:text-slate-300">{expense.description}</p>
                        </div>
                        <div className="shrink-0 text-right font-mono text-sm font-black text-rose-600 dark:text-rose-400">
                          Rs. {Number(expense.amount).toLocaleString()}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[10px] text-slate-500 dark:border-slate-700">
                        <span>{formatPKTDateAndDay(expense.date)}{expense.time ? ` · ${expense.time}` : ""}</span>
                        <span>{expense.transactionNumber} · {expense.paymentMethod}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {isLabEarningTab && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-white p-5 shadow-sm dark:border-emerald-950 dark:from-emerald-950/30 dark:to-slate-900 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  <DollarSign className="h-4 w-4" />
                  <span>Laboratory Finance</span>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">Lab Earning</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Earnings are calculated from the recorded fee on each laboratory test order.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {([
                  ["TODAY", "Today"],
                  ["WEEK", "This Week"],
                  ["MONTH", "This Month"],
                  ["ALL", "All Records"],
                ] as const).map(([period, label]) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setLabEarningPeriod(period)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${labEarningPeriod === period ? "bg-emerald-600 text-white shadow-sm" : "bg-white text-slate-600 hover:bg-emerald-50 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-white p-4 dark:border-emerald-950 dark:bg-slate-900">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Today&apos;s Test Earnings</div>
              <div className="mt-1 font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">Rs. {todayLabEarnings.toLocaleString()}</div>
              <div className="mt-1 text-[10px] text-slate-400">{formatPKTDateAndDay(todayPKT)}</div>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-white p-4 dark:border-blue-950 dark:bg-slate-900">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">This Week&apos;s Test Earnings</div>
              <div className="mt-1 font-mono text-2xl font-black text-blue-600 dark:text-blue-400">Rs. {weeklyLabEarnings.toLocaleString()}</div>
              <div className="mt-1 text-[10px] text-slate-400">{formatPKTDateAndDay(weekStartPKT)} – {formatPKTDateAndDay(weekEndPKT)}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Orders in View</div>
              <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{visibleLabEarnings.length}</div>
              <div className="mt-1 text-[10px] text-slate-400">{labEarningPeriod === "TODAY" ? "Today" : labEarningPeriod === "WEEK" ? "Current week" : labEarningPeriod === "MONTH" ? "Current month" : "All recorded orders"}</div>
            </div>
          </div>

          {labEarningPeriod === "MONTH" && monthlyLabOrdersError && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {monthlyLabOrdersError}
            </p>
          )}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-1 border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between sm:px-6">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white">Test Earnings Ledger</h3>
                <p className="mt-1 text-[11px] text-slate-500">Order date and time, patient, requested tests, status, and fee recorded.</p>
              </div>
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                Period total: Rs. {visibleLabEarnings.reduce((sum, order) => sum + Number(order.totalFee), 0).toLocaleString()}
              </div>
            </div>

            {visibleLabEarnings.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-slate-500">
                {labEarningPeriod === "MONTH" && isLoadingMonthlyLabOrders ? "Loading this month's lab orders..." : "No paid laboratory test orders in this period."}
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[900px] text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                        <th className="px-4 py-3">Date & Time</th>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Patient / MRN</th>
                        <th className="px-4 py-3">Test(s)</th>
                        <th className="px-4 py-3">Consultant</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Earned</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {visibleLabEarnings.map((order) => {
                        const timestamp = order.createdAt || order.requestDate;
                        const timeLabel = order.createdAt
                          ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" }).format(new Date(order.createdAt))
                          : "—";
                        return (
                          <tr key={order.id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                              {formatPKTDateAndDay(timestamp)}
                              <span className="mt-0.5 block text-[10px] text-slate-400">{timeLabel}</span>
                            </td>
                            <td className="px-4 py-3 font-mono font-bold text-slate-700 dark:text-slate-200">{order.orderNumber}</td>
                            <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">
                              {order.patientName}<span className="mt-0.5 block font-mono text-[10px] font-normal text-amber-600">{order.mrNumber}</span>
                            </td>
                            <td className="max-w-sm whitespace-normal break-words px-4 py-3 text-slate-700 dark:text-slate-200">{order.tests.join(", ")}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{order.consultantName}</td>
                            <td className="px-4 py-3"><Badge variant={order.status === "ACCEPTED" || order.status === "SUBMITTED_TO_CONSULTANT" ? "success" : "warning"}>{order.status}</Badge></td>
                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">Rs. {Number(order.totalFee).toLocaleString()}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-3 p-3 md:hidden">
                  {visibleLabEarnings.map((order) => {
                    const timestamp = order.createdAt || order.requestDate;
                    const timeLabel = order.createdAt
                      ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" }).format(new Date(order.createdAt))
                      : "—";
                    return (
                      <article key={order.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="break-words text-sm font-bold text-slate-900 dark:text-white">{order.patientName}</div>
                            <div className="mt-0.5 font-mono text-[10px] text-amber-600">{order.mrNumber} · {order.orderNumber}</div>
                          </div>
                          <div className="shrink-0 text-right font-mono text-sm font-black text-emerald-600 dark:text-emerald-400">Rs. {Number(order.totalFee).toLocaleString()}</div>
                        </div>
                        <div className="mt-2 break-words text-xs text-slate-600 dark:text-slate-300">{order.tests.join(", ")}</div>
                        <div className="mt-3 flex flex-wrap justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[10px] text-slate-500 dark:border-slate-700">
                          <span>{formatPKTDateAndDay(timestamp)} · {timeLabel}</span>
                          <span>{order.consultantName}</span>
                        </div>
                        <div className="mt-2"><Badge variant={order.status === "ACCEPTED" || order.status === "SUBMITTED_TO_CONSULTANT" ? "success" : "warning"}>{order.status}</Badge></div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* TOP HEADER BANNER WITH "+ CREATE NEW" BUTTON */}
      {!isLabExpensesTab && !isLabEarningTab && <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-950 via-amber-950 to-slate-900 p-6 rounded-2xl border border-amber-800/40 shadow-xl text-white">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
            <TestTube className="w-4 h-4" />
            <span>Bilal Hospital Diagnostic Laboratory System</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
            Reusable Template Pathology Portal
          </h2>
          <p className="text-xs text-slate-300">
            Permanent Patient MRN Files • Excel Template Sync • Interactive PDF Report Generation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* "+ Create New" Button */}
          <button
            onClick={handleOpenBlankRequisition}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center gap-2 shadow-lg hover:shadow-amber-500/20 transition-all cursor-pointer transform hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Create New Test Requisition</span>
          </button>

          {/* Search Input */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search MRN, CNIC, or Patient..."
              value={searchMrnQuery}
              onChange={(e) => setSearchMrnQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900/80 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </div>}

      {/* METRIC CARDS */}
      {!isLabExpensesTab && !isLabEarningTab && <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Requisitions"
          value={labOrders.length}
          subtitle="All Placed Requisitions"
          icon={TestTube}
          iconBg="bg-amber-500/10 text-amber-600 dark:text-amber-400"
        />
        <StatCard
          title="Pending Action"
          value={pendingOrders.length}
          subtitle="Awaiting Sample / Processing"
          icon={Clock}
          iconBg="bg-blue-500/10 text-blue-600 dark:text-blue-400"
        />
        <StatCard
          title="Revision Requests"
          value={revisionOrders.length}
          subtitle="Requires Correction / Re-check"
          icon={AlertTriangle}
          iconBg="bg-rose-500/10 text-rose-600 dark:text-rose-400"
        />
        <StatCard
          title="Registered Templates"
          value={DEFAULT_LAB_TEMPLATES.length}
          subtitle="Matching lab_templates Folder"
          icon={FileSpreadsheet}
          iconBg="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
      </div>
      </>}

      {isLabExpenseModalOpen && (
        <Modal
          isOpen
          onClose={() => !isSavingLabExpense && setIsLabExpenseModalOpen(false)}
          title="Add Laboratory Expense"
          subtitle="Record this expense in the central cash ledger under Laboratory."
          maxWidth="md"
        >
          <form onSubmit={handleLabExpenseSubmit} className="space-y-4 text-xs">
            {labExpenseError && (
              <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2.5 font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                {labExpenseError}
              </div>
            )}
            <div>
              <label htmlFor="lab-expense-category" className="mb-1 block font-bold text-slate-700 dark:text-slate-300">Expense Category *</label>
              <select
                id="lab-expense-category"
                required
                value={labExpenseCategory}
                onChange={(event) => setLabExpenseCategory(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option>Lab Supplies & Consumables</option>
                <option>Lab Equipment & Reagents</option>
                <option>Equipment Maintenance</option>
                <option>Staff Training</option>
                <option>Other Laboratory Expense</option>
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="lab-expense-amount" className="mb-1 block font-bold text-slate-700 dark:text-slate-300">Amount (Rs.) *</label>
                <input
                  id="lab-expense-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={labExpenseAmount}
                  onChange={(event) => setLabExpenseAmount(event.target.value)}
                  placeholder="Enter amount"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono font-bold text-rose-600 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label htmlFor="lab-expense-payment" className="mb-1 block font-bold text-slate-700 dark:text-slate-300">Payment Method *</label>
                <select
                  id="lab-expense-payment"
                  value={labExpensePaymentMethod}
                  onChange={(event) => setLabExpensePaymentMethod(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="lab-expense-description" className="mb-1 block font-bold text-slate-700 dark:text-slate-300">Description / Voucher Note *</label>
              <textarea
                id="lab-expense-description"
                rows={3}
                required
                value={labExpenseDescription}
                onChange={(event) => setLabExpenseDescription(event.target.value)}
                placeholder="Describe what the expense was for"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isSavingLabExpense}
                onClick={() => setIsLabExpenseModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingLabExpense}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2 font-bold text-white hover:bg-rose-500 disabled:cursor-wait disabled:opacity-60"
              >
                <Receipt className="h-4 w-4" />
                {isSavingLabExpense ? "Saving…" : "Save Lab Expense"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* VIEW 1: QUEUE & PENDING ORDERS */}
      {isQueueTab && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-amber-500/30 dark:border-amber-900/40 rounded-2xl shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-500" />
                  <span>Pending Lab Orders ({pendingOrders.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select an order to confirm patient MRN and open pop-up result template entry.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleOpenBlankRequisition}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 font-bold text-xs inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> New Patient Test
                </button>
                <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold text-xs font-mono">
                  {pendingOrders.length} Pending
                </span>
              </div>
            </div>

            {pendingOrders.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500/60" />
                <div className="font-bold text-slate-600 dark:text-slate-300">All Pending Orders Processed</div>
                <p className="text-xs text-slate-400">Click "+ Create New Test Requisition" to add patient lab test.</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-amber-50/50 dark:bg-slate-800/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase border-b border-slate-200 dark:border-slate-800">
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Patient MRN & Name</th>
                      <th className="py-3 px-4">CNIC Number</th>
                      <th className="py-3 px-4">Consultant</th>
                      <th className="py-3 px-4">Requested Test</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {pendingOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-amber-50/20 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-amber-600">{order.orderNumber}</td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          {order.patientName}
                          <span className="block text-[11px] font-mono text-amber-700 dark:text-amber-400">
                            {order.mrNumber}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 font-medium">
                          {order.cnic || "N/A"}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300 font-medium">{order.consultantName}</td>
                        <td className="py-3 px-4 text-slate-900 dark:text-white font-bold">{order.tests.join(", ")}</td>
                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">{order.requestDate || "Today"}</td>
                        <td className="py-3 px-4">
                          <Badge variant={order.status === "REVISION_REQUESTED" ? "danger" : "warning"}>{order.status}</Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2 flex-wrap">
                            <button
                              onClick={() => setSelectedOrderForResult(order)}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1 shadow-sm cursor-pointer"
                            >
                              <FlaskConical className="w-3.5 h-3.5" /> Confirm MRN & Enter Results
                            </button>
                            <button
                              onClick={async () => {
                                if (!window.confirm('Delete this lab order? This cannot be undone.')) return;
                                try {
                                  const res = await fetch(`/api/lab-orders?id=${order.id}`, { method: 'DELETE' });
                                  if (res.ok) {
                                    if (onRefreshLabOrders) onRefreshLabOrders();
                                    else window.location.reload();
                                  } else {
                                    alert('Failed to delete lab order');
                                  }
                                } catch (e) {
                                  console.error('Delete failed:', e);
                                  alert('Error deleting order');
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs inline-flex items-center gap-1 shadow-sm cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ALL REQUISITIONS LOG TABLE */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 space-y-4">
            {/* Header & Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-amber-500" />
                  <span>{showArchivedTab ? "Archived Lab Reports Log" : "All Requisitions & Finalized Reports Log"} ({filteredOrders.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete log of all lab orders from Consultant Portal & Direct Requisitions with Date & Day tracking.
                </p>
              </div>

              {/* Controls Toolbar */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Search Box */}
                <div className="relative min-w-[200px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search MRN, Name, CNIC..."
                    value={searchMrnQuery}
                    onChange={(e) => setSearchMrnQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Date Filter Dropdown */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
                  <button
                    onClick={() => setSelectedLogDate("ALL")}
                    className={`px-2.5 py-1 rounded-lg transition-all ${selectedLogDate === "ALL" ? "bg-amber-500 text-slate-950 shadow-sm" : "text-slate-600 dark:text-slate-300 hover:bg-slate-200"}`}
                  >
                    All Dates
                  </button>
                  <button
                    onClick={() => setSelectedLogDate("TODAY")}
                    className={`px-2.5 py-1 rounded-lg transition-all ${selectedLogDate === "TODAY" ? "bg-amber-500 text-slate-950 shadow-sm" : "text-slate-600 dark:text-slate-300 hover:bg-slate-200"}`}
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setSelectedLogDate("YESTERDAY")}
                    className={`px-2.5 py-1 rounded-lg transition-all ${selectedLogDate === "YESTERDAY" ? "bg-amber-500 text-slate-950 shadow-sm" : "text-slate-600 dark:text-slate-300 hover:bg-slate-200"}`}
                  >
                    Yesterday
                  </button>
                  <button
                    onClick={() => setSelectedLogDate("MONTH")}
                    className={`px-2.5 py-1 rounded-lg transition-all ${selectedLogDate === "MONTH" ? "bg-amber-500 text-slate-950 shadow-sm" : "text-slate-600 dark:text-slate-300 hover:bg-slate-200"}`}
                  >
                    This Month
                  </button>
                </div>

                {/* Archive Toggle Button */}
                <button
                  onClick={() => setShowArchivedTab(!showArchivedTab)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-all ${
                    showArchivedTab
                      ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{showArchivedTab ? "Active Daily List" : `Archived (${archivedOrderIds.length})`}</span>
                </button>

                {/* Download Daily ZIP Archive Button */}
                {!showArchivedTab && (
                  <button
                    onClick={handleDownloadDailyZip}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Daily ZIP</span>
                  </button>
                )}
              </div>
            </div>

            {selectedLogDate === "MONTH" && monthlyLabOrdersError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                {monthlyLabOrdersError}
              </p>
            )}

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-500 uppercase border-b">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4 bg-amber-500/10 text-amber-700 dark:text-amber-400">Date & Day</th>
                    <th className="py-3 px-4">Patient MRN & Name</th>
                    <th className="py-3 px-4">CNIC Number</th>
                    <th className="py-3 px-4">Consultant</th>
                    <th className="py-3 px-4">Requested Test(s)</th>
                    <th className="py-3 px-4">Daily Report PDF Name</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredOrders.map((order) => {
                    const rawCnic = order.cnic && order.cnic.trim() ? order.cnic.trim() : "N-A";
                    const pdfNameFormat = `${order.patientName.trim()}(${rawCnic}).pdf`;

                    return (
                      <tr key={order.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono font-bold text-amber-600">{order.orderNumber}</td>
                        <td className="py-3 px-4 font-mono font-bold text-amber-700 dark:text-amber-400 bg-amber-500/5">
                          {formatDateAndDay(order.requestDate)}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          {order.patientName}
                          <span className="block text-[10px] font-mono text-amber-600">{order.mrNumber}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400 font-bold">{order.cnic || "N/A"}</td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300 font-semibold">{order.consultantName}</td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{order.tests.join(", ")}</td>
                        <td className="py-3 px-4 font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          {order.status === "ACCEPTED" || order.status === "SUBMITTED_TO_CONSULTANT" || order.resultsV1 ? (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800 text-[11px]">
                              <FileText className="w-3 h-3 text-emerald-500" />
                              <span>{pdfNameFormat}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 font-normal italic">Pending Result</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={order.status === "ACCEPTED" || order.status === "SUBMITTED_TO_CONSULTANT" ? "success" : "warning"}>
                            {order.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5">
                          {(order.status === "ACCEPTED" || order.status === "SUBMITTED_TO_CONSULTANT" || order.resultsV1) ? (
                            <button
                              onClick={() => {
                                const testsToPrint = order.tests.length > 0 ? order.tests : ["CBC"];
                                const reportSheets = testsToPrint.map((test) => handleGeneratePrintHtml(order, test));
                                openDirectPrintWindow(reportSheets);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-1 shadow-sm cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" /> Print PDF
                            </button>
                          ) : (
                            <button
                              onClick={() => setSelectedOrderForResult(order)}
                              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1 shadow-sm cursor-pointer"
                            >
                              <FlaskConical className="w-3.5 h-3.5" /> Enter Result
                            </button>
                          )}
                          <button
                            onClick={() => setViewingOrderModal(order)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200"
                          >
                            Details
                          </button>
                          <button
                            onClick={async () => {
                              if (!window.confirm('Delete this lab order? This cannot be undone.')) return;
                              try {
                                const res = await fetch(`/api/lab-orders?id=${order.id}`, { method: 'DELETE' });
                                if (res.ok) {
                                  if (onRefreshLabOrders) onRefreshLabOrders();
                                  else window.location.reload();
                                } else {
                                  alert('Failed to delete lab order');
                                }
                              } catch (e) {
                                console.error('Delete failed:', e);
                                alert('Error deleting order');
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs inline-flex items-center gap-1 shadow-sm cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 text-xs">
                        {selectedLogDate === "MONTH" && isLoadingMonthlyLabOrders ? "Loading this month's lab orders..." : showArchivedTab ? "No archived reports found." : "No requisitions or lab reports found for the selected date filter."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: TEST'S LIST TAB (LABORATORY TEST CATALOG & TEMPLATE REGISTRY) */}
      {isTestsListTab && (
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <ListFilter className="w-5 h-5 text-amber-500" />
                  <span>Diagnostic Test Catalog & Lab Templates ({allCatalogTemplates.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {DEFAULT_LAB_TEMPLATES.length} built-in{Object.keys(templateOverrides).length > 0 ? ` (${Object.keys(templateOverrides).length} customized)` : ""} + <span className="font-bold text-emerald-600">{customTemplates.length} custom</span> templates. Lab staff can edit parameter names, types, units, and ranges for any template.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={handleOpenAddTemplate}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs inline-flex items-center gap-2 shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Add New Template</span>
                </button>
                <div className="relative min-w-[240px]">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by name, code or parameter..."
                    value={catalogSearchQuery}
                    onChange={(e) => setCatalogSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* Department Filter Tabs */}
            <div className="flex flex-wrap gap-2 pt-1">
              {["ALL", "Hematology", "Biochemistry", "Serology", "Clinical Pathology", "Microbiology"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedCategoryFilter === cat
                      ? "bg-amber-500 text-slate-950 shadow-md"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Responsive Line-by-Line / Card Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {filteredTemplates.map((tmpl) => {
                const isExpanded = expandedTestCode === tmpl.code;
                const isCustom = customTemplates.some((ct) => ct.code === tmpl.code);
                const isModifiedBuiltIn = Boolean(templateOverrides[tmpl.code]);

                return (
                  <div
                    key={tmpl.code}
                    className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 space-y-4 hover:border-amber-500/50 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      {/* Top Badges */}
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 font-mono font-black text-xs">
                          {tmpl.code}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {isCustom ? (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                              Custom
                            </span>
                          ) : isModifiedBuiltIn ? (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 text-[10px] font-bold">
                              Customized
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                              Built-in
                            </span>
                          )}
                          <span className="px-2.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold uppercase">
                            {tmpl.category}
                          </span>
                        </div>
                      </div>

                      {/* Title & Full Form */}
                      <div>
                        <h4 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                          {tmpl.name}
                        </h4>
                        {tmpl.fullForm && (
                          <div className="text-xs text-amber-700 dark:text-amber-400 font-medium mt-1 leading-snug">
                            <strong>Full Form:</strong> {tmpl.fullForm}
                          </div>
                        )}
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          {tmpl.description}
                        </p>
                      </div>

                      {/* Associated File Name Badge */}
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono space-y-1">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Excel Template File:</div>
                        <div className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                          <span>{tmpl.templateFileName || `${tmpl.name}.xls`}</span>
                        </div>
                      </div>

                      {/* Sample Type */}
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="font-bold text-slate-400">Sample Required:</span>{" "}
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{tmpl.sampleType}</span>
                      </div>

                      {/* Parameter Breakdown */}
                      <div>
                        <button
                          onClick={() => setExpandedTestCode(isExpanded ? null : tmpl.code)}
                          className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
                        >
                          <span>{isExpanded ? "Hide Test Parameters" : `View Parameters (${tmpl.parameters.length})`}</span>
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                        </button>

                        {isExpanded && (
                          <div className="mt-2 p-3 bg-white dark:bg-slate-900 rounded-xl border text-[11px] space-y-1.5 max-h-48 overflow-y-auto">
                            {tmpl.parameters.map((p) => (
                              <div key={p.parameterId} className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-1">
                                <span className="font-medium text-slate-700 dark:text-slate-300">{p.name}</span>
                                <span className="font-mono text-[10px] text-slate-400">{p.unit || p.referenceRange || "-"}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-2 flex flex-col gap-2">
                      {/* EDIT TEMPLATE BUTTON FOR ALL TEMPLATES */}
                      <button
                        onClick={() => handleOpenEditTemplate(tmpl)}
                        className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Template & Parameters</span>
                      </button>

                      <button
                        onClick={() => handleLaunchResultForTemplate(tmpl)}
                        className="w-full py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <FlaskConical className="w-3.5 h-3.5" />
                        <span>Enter Result for {tmpl.code}</span>
                      </button>

                      {/* Reset button if built-in template has been modified */}
                      {isModifiedBuiltIn && (
                        <button
                          onClick={() => handleResetTemplate(tmpl.code)}
                          className="w-full py-1.5 px-3 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3 text-slate-500" />
                          <span>Reset to Factory Default</span>
                        </button>
                      )}

                      {/* Show delete button only for custom templates */}
                      {isCustom && (
                        <button
                          onClick={() => handleDeleteCustomTemplate(tmpl.code)}
                          className="w-full py-1.5 px-3 rounded-xl bg-rose-100 dark:bg-rose-950/40 hover:bg-rose-200 text-rose-700 dark:text-rose-400 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-rose-200 dark:border-rose-900"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete Custom Template</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: REVISION NOTICES TAB */}
      {isRevisionTab && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-rose-500/30 rounded-2xl shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
                  <RotateCcw className="w-5 h-5" />
                  <span>Revision Requests from Consultants ({allRevisionOrders.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  These lab orders require correction. Click to open result entry pop-up.
                </p>
              </div>
            </div>

            {allRevisionOrders.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500/60" />
                <div className="font-bold">No revision requests at this time.</div>
              </div>
            ) : (
              <div className="space-y-4">
                {allRevisionOrders.map((order) => (
                  <div key={order.id} className="border border-rose-200 dark:border-rose-900/40 rounded-2xl overflow-hidden">
                    <div className="flex items-center justify-between p-4 bg-rose-50 dark:bg-rose-950/30">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/50 flex items-center justify-center">
                          <RotateCcw className="w-4 h-4 text-rose-600" />
                        </div>
                        <div>
                          <div className="font-mono font-black text-rose-700 dark:text-rose-400">{order.orderNumber}</div>
                          <div className="text-[11px] text-slate-500">{order.requestDate}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-slate-900 dark:text-white">{order.patientName}</div>
                        <div className="font-mono text-[11px] text-amber-600">{order.mrNumber}</div>
                      </div>
                    </div>

                    <div className="p-4 space-y-3 text-xs">
                      {order.revisionReason && (
                        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200">
                          <div className="text-[10px] font-bold uppercase text-rose-600 mb-1 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Revision Reason:
                          </div>
                          <div className="font-bold text-rose-800 dark:text-rose-300">{order.revisionReason}</div>
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          onClick={() => setSelectedOrderForResult(order)}
                          className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-sm"
                        >
                          <FlaskConical className="w-4 h-4" /> Re-Enter Corrected Results (v{(order.currentVersion || 1) + 1})
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: CREATE NEW TEST REQUISITION MODAL */}
      {isCreateNewModalOpen && (
        <Modal
          isOpen
          onClose={() => setIsCreateNewModalOpen(false)}
          title="Create New Laboratory Test Requisition"
          subtitle="Select existing patient or enter Name, CNIC, Age & Gender, then select lab tests. MRN is auto-assigned sequentially."
          maxWidth="4xl"
        >
          <div className="space-y-6 text-xs">
            {/* 1. Patient Selection */}
            <div className="space-y-3">
              <label className="font-black uppercase tracking-wider text-slate-500 text-[11px] block">
                1. Select Patient (Existing Search or Manual Input)
              </label>

              {/* Patient Search */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Type to search existing patient by MRN, CNIC, Name, or Phone..."
                  value={patientSearchInput}
                  onChange={(e) => {
                    setPatientSearchInput(e.target.value);
                    setSelectedPatientForNew(null);
                  }}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border font-medium focus:ring-2 focus:ring-amber-500"
                />

                {/* Dropdown search results */}
                {patientSearchInput && searchedPatients.length > 0 && !selectedPatientForNew && (
                  <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border rounded-xl shadow-xl max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                    {searchedPatients.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelectedPatientForNew(p);
                          setCustomPatientName(p.fullName);
                          setCustomMrn(p.mrNumber);
                          setCustomCnic(p.cnic || "");
                          setCustomAge(p.age || 35);
                          setCustomGender(p.gender || "Male");
                        }}
                        className="p-3 hover:bg-amber-50 dark:hover:bg-slate-700 cursor-pointer flex justify-between items-center"
                      >
                        <div>
                          <strong className="text-slate-900 dark:text-white block">{p.fullName}</strong>
                          <span className="text-[10px] text-slate-500">{p.phone} | CNIC: {p.cnic || "N/A"} | Age: {p.age}</span>
                        </div>
                        <span className="font-mono text-amber-600 font-bold text-xs">{p.mrNumber}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Patient Banner OR Manual Entry Fields */}
              {selectedPatientForNew ? (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-amber-600 block">SELECTED PATIENT</span>
                    <strong className="text-slate-900 dark:text-white text-sm">{selectedPatientForNew.fullName}</strong>
                    <div className="text-[11px] font-mono text-amber-700 dark:text-amber-400">
                      MRN: {selectedPatientForNew.mrNumber} | CNIC: {selectedPatientForNew.cnic || "N/A"}
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedPatientForNew(null)}
                    className="px-2.5 py-1 rounded-lg border bg-white dark:bg-slate-800 text-xs font-bold"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border">
                  {/* AUTO-FILL MRN — READ ONLY — assigned by backend on confirmation */}
                  <div>
                    <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">
                      Patient MRN
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-[9px] font-black uppercase">
                        Auto-Assigned
                      </span>
                    </label>
                    <div className={`w-full px-3 py-1.5 rounded-lg border-2 font-mono font-black text-sm flex items-center gap-2
                      ${ isFetchingMrn
                        ? 'border-slate-200 bg-slate-50 dark:bg-slate-900 text-slate-400'
                        : 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                      }`}>
                      {isFetchingMrn ? (
                        <span className="animate-pulse">Fetching MRN...</span>
                      ) : (
                        <>
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                          {nextMrn}
                        </>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Sequential MRN auto-assigned from database — cannot be changed manually.
                    </p>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Patient Full Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Muhammad Ali"
                      value={customPatientName}
                      onChange={(e) => setCustomPatientName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">CNIC Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 37405-1234567-1"
                      value={customCnic}
                      onChange={(e) => setCustomCnic(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border font-mono font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Age & Gender</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={customAge}
                        onChange={(e) => setCustomAge(parseInt(e.target.value) || 30)}
                        className="w-20 px-2 py-1.5 rounded-lg border bg-white dark:bg-slate-900 font-bold text-slate-900 dark:text-white"
                      />
                      <select
                        value={customGender}
                        onChange={(e) => setCustomGender(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border bg-white dark:bg-slate-900 font-bold text-slate-900 dark:text-white"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold block mb-1">Consultant Doctor</label>
                    <input
                      type="text"
                      value={customConsultant}
                      onChange={(e) => setCustomConsultant(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border bg-white dark:bg-slate-900 font-medium text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 2. Select Test Template — Dropdown Multi-Select */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <div>
                  <label className="font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 text-xs block">
                    2. Select Laboratory Test(s)
                    {selectedTestCodesForNew.length > 0 && (
                      <span className="ml-2 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black">
                        {selectedTestCodesForNew.length} selected
                      </span>
                    )}
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Search and select from all available pathology lab tests.
                  </p>
                </div>
                {selectedTestCodesForNew.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedTestCodesForNew([])}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold hover:bg-slate-200 shrink-0"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Dropdown select */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search tests (e.g. CBC, LFT, Urine, Blood...)" 
                  value={newReqTemplateSearch}
                  onChange={(e) => setNewReqTemplateSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs focus:ring-2 focus:ring-amber-500 text-slate-900 dark:text-white"
                />
                {/* Dropdown list */}
                {newReqTemplateSearch.trim() !== "" && (
                  <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                    {DEFAULT_LAB_TEMPLATES.filter((t) => {
                      const q = newReqTemplateSearch.toLowerCase().trim();
                      return (
                        t.code.toLowerCase().includes(q) ||
                        t.name.toLowerCase().includes(q) ||
                        (t.fullForm && t.fullForm.toLowerCase().includes(q)) ||
                        t.category.toLowerCase().includes(q)
                      );
                    }).map((tmpl) => {
                      const isChecked = selectedTestCodesForNew.includes(tmpl.code);
                      return (
                        <button
                          key={tmpl.code}
                          type="button"
                          onClick={() => {
                            if (isChecked) {
                              setSelectedTestCodesForNew(selectedTestCodesForNew.filter((c) => c !== tmpl.code));
                            } else {
                              setSelectedTestCodesForNew([...selectedTestCodesForNew, tmpl.code]);
                            }
                            setNewReqTemplateSearch("");
                          }}
                          className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                            isChecked
                              ? "bg-amber-50 dark:bg-amber-950/40"
                              : "hover:bg-slate-50 dark:hover:bg-slate-700"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 font-mono font-black text-[10px] shrink-0">
                              {tmpl.code}
                            </span>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white text-xs truncate">{tmpl.name}</div>
                              <div className="text-[10px] text-slate-400">{tmpl.category}</div>
                            </div>
                          </div>
                          {isChecked && (
                            <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                    {DEFAULT_LAB_TEMPLATES.filter((t) => {
                      const q = newReqTemplateSearch.toLowerCase().trim();
                      return t.code.toLowerCase().includes(q) || t.name.toLowerCase().includes(q) || (t.fullForm && t.fullForm.toLowerCase().includes(q)) || t.category.toLowerCase().includes(q);
                    }).length === 0 && (
                      <div className="px-4 py-5 text-center text-slate-400 text-xs">
                        No tests match "{newReqTemplateSearch}"
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Show all tests when search is empty — compact dropdown */}
              {newReqTemplateSearch.trim() === "" && (
                <div className="relative">
                  <select
                    onChange={(e) => {
                      const code = e.target.value;
                      if (!code) return;
                      if (!selectedTestCodesForNew.includes(code)) {
                        setSelectedTestCodesForNew([...selectedTestCodesForNew, code]);
                      }
                      e.target.value = "";
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 cursor-pointer"
                    defaultValue=""
                  >
                    <option value="" disabled>— Click to add a test —</option>
                    {["ALL", "Hematology", "Biochemistry", "Serology", "Clinical Pathology", "Microbiology"].map((cat) => {
                      const testsInCat = DEFAULT_LAB_TEMPLATES.filter((t) => cat === "ALL" ? true : t.category === cat);
                      if (cat === "ALL") return null;
                      return (
                        <optgroup key={cat} label={`── ${cat} ──`}>
                          {testsInCat.map((tmpl) => (
                            <option
                              key={tmpl.code}
                              value={tmpl.code}
                              disabled={selectedTestCodesForNew.includes(tmpl.code)}
                            >
                              {selectedTestCodesForNew.includes(tmpl.code) ? "✓ " : ""}{tmpl.code} — {tmpl.name}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Selected tests as removable pills */}
              {selectedTestCodesForNew.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40">
                  <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 mb-2">Selected Tests:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTestCodesForNew.map((code) => {
                      const tmpl = DEFAULT_LAB_TEMPLATES.find((t) => t.code === code);
                      return (
                        <span
                          key={code}
                          className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-xs font-bold text-slate-800 dark:text-white shadow-sm"
                        >
                          <span className="text-amber-600 font-mono text-[10px] font-black">{code}</span>
                          <span className="text-slate-600 dark:text-slate-300">{tmpl?.name || code}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedTestCodesForNew(selectedTestCodesForNew.filter((c) => c !== code))}
                            className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center text-slate-500 transition-colors cursor-pointer text-[10px] font-black leading-none"
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Test Amount */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50">
              <div>
                <label htmlFor="new-lab-order-amount" className="font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 text-[11px] block">
                  3. Total Test Amount (PKR) *
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Enter the combined charge for the {selectedTestCodesForNew.length} selected test{selectedTestCodesForNew.length === 1 ? "" : "s"}.
                </p>
              </div>
              <div>
                <div className="flex items-center rounded-lg border-2 border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 focus-within:ring-2 focus-within:ring-emerald-500">
                  <span className="px-3 text-xs font-black text-emerald-700 dark:text-emerald-400">PKR</span>
                  <input
                    id="new-lab-order-amount"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={newReqTotalAmount}
                    onChange={(e) => setNewReqTotalAmount(e.target.value)}
                    placeholder="Enter total test amount"
                    className="w-full rounded-r-lg px-3 py-2 font-bold text-slate-900 dark:text-white bg-transparent outline-none"
                  />
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Saved with the lab order and recorded as laboratory income when greater than zero.</p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => setIsCreateNewModalOpen(false)}
                className="px-4 py-2 rounded-xl border font-bold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmNewRequisition}
                className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-2 shadow-md cursor-pointer"
              >
                <FlaskConical className="w-4 h-4" />
                <span>Confirm MRN & Enter Results</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL 2: TEMPLATE RESULT ENTRY POP-UP MODAL (STYLED EXACTLY LIKE VIEW PDF REPORT) */}
      {selectedOrderForResult && activeTemplate && (
        <Modal
          isOpen
          onClose={() => setSelectedOrderForResult(null)}
          title={`Laboratory Report Result Entry — ${activeTemplate.name}`}
          subtitle={`${selectedOrderForResult.tests.length > 1 ? `Test ${activeTestIndex + 1} of ${selectedOrderForResult.tests.length} | ` : ""}Patient: ${selectedOrderForResult.patientName} | MRN: ${selectedOrderForResult.mrNumber}`}
          maxWidth="4xl"
        >
          <div className="space-y-6 text-xs max-h-[80vh] overflow-y-auto pr-1">
            {selectedOrderForResult.tests.length > 1 && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
                <div>
                  <div className="font-black">Test {activeTestIndex + 1} of {selectedOrderForResult.tests.length}</div>
                  <div className="text-[11px]">Patient details and identity confirmation are shared across all tests in this order.</div>
                </div>
                <div className="shrink-0 rounded-lg bg-white px-3 py-1.5 font-mono font-bold dark:bg-slate-900">
                  {activeTemplate.code}
                </div>
              </div>
            )}
            {/* OFFICIAL HOSPITAL HEADER BANNER WITHIN MODAL */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 p-5 rounded-2xl border border-amber-500/30 text-white flex justify-between items-center">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Bilal Hospital Diagnostic Laboratory
                </div>
                <h3 className="text-xl font-black text-white">{activeTemplate.name.toUpperCase()}</h3>
                {activeTemplate.fullForm && (
                  <p className="text-xs text-amber-200 mt-0.5">{activeTemplate.fullForm}</p>
                )}
              </div>
              <div className="text-right">
                <span className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-black text-xs">
                  {activeTemplate.code} TEMPLATE
                </span>
                <div className="text-[10px] font-mono text-slate-400 mt-1">
                  Specimen: {activeTemplate.sampleType}
                </div>
              </div>
            </div>

            {/* PATIENT DEMOGRAPHICS & MRN CONFIRMATION BOX */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-amber-200 dark:border-amber-900/40 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">PATIENT NAME</span>
                  <strong className="text-slate-900 dark:text-white text-sm">{selectedOrderForResult.patientName}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">PERMANENT MRN</span>
                  <strong className="text-amber-600 font-mono text-sm">{selectedOrderForResult.mrNumber}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">CNIC NUMBER</span>
                  <strong className="text-slate-900 dark:text-white font-mono text-sm">{selectedOrderForResult.cnic || "N/A"}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">CONSULTANT</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedOrderForResult.consultantName}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">ORDER REQUISITION #</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{selectedOrderForResult.orderNumber}</span>
                </div>
              </div>

              {/* MANDATORY SAFETY CHECKBOX */}
              <label className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-xl border border-amber-300 dark:border-amber-700/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={identityConfirmed}
                  onChange={(e) => setIdentityConfirmed(e.target.checked)}
                  className="w-5 h-5 accent-amber-600 rounded cursor-pointer"
                />
                <span className="font-bold text-slate-900 dark:text-white text-xs">
                  I confirm that I have verified Patient MRN ({selectedOrderForResult.mrNumber}) and identity against the specimen tube container.
                </span>
              </label>
            </div>

            {/* REPORT RESULT ENTRY TABLE (FORMATTED SAME LIKE PDF REPORT RESULT) */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                    <th className="py-3 px-4">Test Parameter</th>
                    <th className="py-3 px-4">Observed Result (Value)</th>
                    <th className="py-3 px-4">Unit</th>
                    <th className="py-3 px-4">Biological Reference Range</th>
                    <th className="py-3 px-4 text-center">Status Flag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeTemplate.parameters.map((param) => {
                    if (param.inputType === "HEADING") {
                      return (
                        <tr key={param.parameterId} className="bg-amber-50/70 dark:bg-slate-800/80 font-bold text-amber-700 dark:text-amber-400">
                          <td colSpan={5} className="py-2.5 px-4 uppercase tracking-wider text-[11px]">
                            {param.name}
                          </td>
                        </tr>
                      );
                    }

                    const currentVal = formResults[param.parameterId] || "";
                    const flag = labTemplateEngine.evaluateResultValue(param, currentVal);

                    return (
                      <tr key={param.parameterId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        {/* Parameter Name */}
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          {param.name}
                          {param.isRequired && <span className="text-rose-500 ml-1">*</span>}
                        </td>

                        {/* Input Field */}
                        <td className="py-2 px-4">
                          {param.inputType === "SELECT" ? (
                            <select
                              value={currentVal}
                              onChange={(e) => handleInputChange(param.parameterId, e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border font-bold text-xs focus:ring-2 focus:ring-amber-500 text-slate-900 dark:text-white"
                            >
                              {(param.options || ["Nil", "Positive"]).map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={currentVal}
                              placeholder={param.defaultValue || "Enter result..."}
                              onChange={(e) => handleInputChange(param.parameterId, e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border font-mono font-bold text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                            />
                          )}
                        </td>

                        {/* Unit */}
                        <td className="py-3 px-4 font-mono text-slate-500">{param.unit || "-"}</td>

                        {/* Reference Range */}
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-pre-line">
                          {param.referenceRange || "Normal"}
                        </td>

                        {/* Status Flag */}
                        <td className="py-3 px-4 text-center">
                          {currentVal && (
                            <span
                              className={`px-2.5 py-1 rounded font-bold text-[10px] uppercase ${
                                flag === "NORMAL"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                                  : "bg-rose-500 text-white font-black"
                              }`}
                            >
                              {flag}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* TECHNICIAN CLINICAL REMARKS */}
            <div className="space-y-1">
              <label className="font-bold text-xs text-slate-700 dark:text-slate-300">
                Technician Remarks & Interpretation:
              </label>
              <textarea
                rows={2}
                value={technicianNotes}
                onChange={(e) => setTechnicianNotes(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border text-xs font-medium text-slate-900 dark:text-white"
              />
            </div>

            {/* Save each test form, then finalize or print the complete multi-test report. */}
            <div className="flex justify-between items-center pt-4 border-t">
              <button
                type="button"
                onClick={() => setSelectedOrderForResult(null)}
                className="px-4 py-2.5 rounded-xl border font-bold text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100"
              >
                Cancel / Save Draft
              </button>

              {activeTestIndex > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const code = activeTemplate.code;
                    setDraftResultsByTest((prev) => ({ ...prev, [code]: formResults }));
                    setDraftRemarksByTest((prev) => ({ ...prev, [code]: technicianNotes }));
                    setActiveTestIndex((index) => index - 1);
                  }}
                  className="px-4 py-2.5 rounded-xl border font-bold text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Previous Test
                </button>
              )}

              {activeTestIndex < selectedOrderForResult.tests.length - 1 && (
                <button
                  type="button"
                  disabled={!identityConfirmed}
                  onClick={() => {
                    const code = activeTemplate.code;
                    setDraftResultsByTest((prev) => ({ ...prev, [code]: formResults }));
                    setDraftRemarksByTest((prev) => ({ ...prev, [code]: technicianNotes }));
                    setActiveTestIndex((index) => index + 1);
                  }}
                  className={`px-5 py-2.5 rounded-xl font-black text-xs text-white inline-flex items-center gap-2 ${identityConfirmed ? "bg-blue-600 hover:bg-blue-500" : "bg-slate-400 cursor-not-allowed opacity-60"}`}
                >
                  <span>Save & Open Next Test</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {activeTestIndex === selectedOrderForResult.tests.length - 1 && (
              <div className="relative" ref={dropdownRef}>
                <div className="inline-flex rounded-xl shadow-lg">
                  {/* Primary Action Button */}
                  <button
                    type="button"
                    disabled={!identityConfirmed}
                    onClick={() => handleExecuteFinalization("BOTH")}
                    className={`px-5 py-2.5 rounded-l-xl font-black text-xs text-white inline-flex items-center gap-2 transition-all ${
                      identityConfirmed
                        ? "bg-amber-600 hover:bg-amber-500 cursor-pointer"
                        : "bg-slate-400 cursor-not-allowed opacity-60"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Finalize Report</span>
                  </button>

                  {/* Dropdown Toggle Button */}
                  <button
                    type="button"
                    disabled={!identityConfirmed}
                    onClick={() => setIsActionDropdownOpen(!isActionDropdownOpen)}
                    className={`px-3 py-2.5 rounded-r-xl border-l border-amber-700 font-bold text-xs text-white inline-flex items-center transition-all ${
                      identityConfirmed
                        ? "bg-amber-700 hover:bg-amber-600 cursor-pointer"
                        : "bg-slate-400 cursor-not-allowed opacity-60"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                {/* Dropdown Menu Items */}
                {isActionDropdownOpen && identityConfirmed && (
                  <div className="absolute right-0 bottom-full mb-2 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50 divide-y divide-slate-100 dark:divide-slate-700 text-xs font-semibold">
                    <button
                      onClick={() => handleExecuteFinalization("DOCTOR")}
                      className="w-full px-4 py-3 text-left hover:bg-amber-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white flex items-center gap-2.5"
                    >
                      <Send className="w-4 h-4 text-amber-600" />
                      <div>
                        <div>Finalize & Send to Doctor</div>
                        <div className="text-[10px] text-slate-400 font-normal">Submits report directly to Consultant Inbox</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleExecuteFinalization("PRINT")}
                      className="w-full px-4 py-3 text-left hover:bg-amber-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white flex items-center gap-2.5"
                    >
                      <Printer className="w-4 h-4 text-blue-600" />
                      <div>
                        <div>Finalize & Print PDF Report</div>
                        <div className="text-[10px] text-slate-400 font-normal">Prints directly to the browser dialog</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleExecuteFinalization("BOTH")}
                      className="w-full px-4 py-3 text-left bg-amber-50/60 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-slate-700 text-amber-900 dark:text-amber-300 flex items-center gap-2.5 font-bold"
                    >
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <div>
                        <div>Finalize: Both (Send + Print)</div>
                        <div className="text-[10px] text-amber-700 dark:text-amber-400 font-normal">Send to Doctor and print directly</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL FOR ORDER DETAILS */}
      {viewingOrderModal && (
        <Modal
          isOpen
          onClose={() => setViewingOrderModal(null)}
          title={`Lab Requisition Details - ${viewingOrderModal.orderNumber}`}
          subtitle={`Patient: ${viewingOrderModal.patientName}`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-2 border">
              <div className="flex justify-between">
                <span className="font-bold text-slate-500">Permanent MRN:</span>
                <span className="font-mono font-bold text-amber-600">{viewingOrderModal.mrNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-slate-500">CNIC Number:</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{viewingOrderModal.cnic || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-slate-500">Consultant:</span>
                <span>{viewingOrderModal.consultantName}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-slate-500">Tests Requested:</span>
                <span className="font-bold text-slate-900 dark:text-white">{viewingOrderModal.tests.join(", ")}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-slate-500">Current Status:</span>
                <Badge variant="warning">{viewingOrderModal.status}</Badge>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setViewingOrderModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
      {/* ═══════════ TEMPLATE BUILDER & EDITOR MODAL ═══════════ */}
      {isTemplateModalOpen && (
        <Modal
          isOpen
          onClose={() => {
            setIsTemplateModalOpen(false);
            setTmplError("");
            setEditingTemplateCode(null);
          }}
          title={
            editingTemplateCode
              ? `Edit Test Template: ${tmplName || editingTemplateCode}`
              : "Add New Lab Test Template"
          }
          subtitle={
            editingTemplateCode
              ? isEditingBuiltIn
                ? "Customize parameter names, types, units, and reference ranges for this test. Factory presets can be restored anytime."
                : "Modify details, parameters, units, and ranges for this custom template."
              : "Create a custom test template that lab staff can immediately use for result entry"
          }
          maxWidth="4xl"
        >
          <div className="space-y-5 text-xs">
            {tmplError && (
              <div className="p-3 rounded-xl bg-rose-100 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {tmplError}
              </div>
            )}

            {/* Row 1: Code + Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px]">
                    Test Code *
                  </label>
                  {editingTemplateCode && (
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                      (Code locked during edit)
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={tmplCode}
                  disabled={Boolean(editingTemplateCode)}
                  onChange={(e) => setTmplCode(e.target.value.toUpperCase())}
                  placeholder="e.g. URIC_ACID"
                  className="w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono font-bold disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <p className="text-[10px] text-slate-400">
                  Unique identifier used by reports and order requisition.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px]">
                  Test Name *
                </label>
                <input
                  type="text"
                  value={tmplName}
                  onChange={(e) => setTmplName(e.target.value)}
                  placeholder="e.g. Serum Uric Acid"
                  className="w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
                />
                <p className="text-[10px] text-slate-400">
                  Full official name printed on patient lab reports.
                </p>
              </div>
            </div>

            {/* Row 2: Category + Sample Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px]">
                  Category / Department *
                </label>
                <select
                  value={tmplCategory}
                  onChange={(e) => setTmplCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {[
                    "Biochemistry",
                    "Hematology",
                    "Serology",
                    "Clinical Pathology",
                    "Microbiology",
                    "Histopathology",
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px]">
                  Sample Required *
                </label>
                <input
                  type="text"
                  value={tmplSampleType}
                  onChange={(e) => setTmplSampleType(e.target.value)}
                  placeholder="e.g. Serum, Whole Blood (EDTA), Urine"
                  className="w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Row 3: Section heading + Description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px]">
                  Default Section Heading
                </label>
                <input
                  type="text"
                  value={tmplDefaultSection}
                  onChange={(e) => setTmplDefaultSection(e.target.value)}
                  placeholder="e.g. Chemical Parameters"
                  className="w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[10px] text-slate-400">
                  Default section grouping used for test parameters.
                </p>
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px]">
                  Description
                </label>
                <input
                  type="text"
                  value={tmplDescription}
                  onChange={(e) => setTmplDescription(e.target.value)}
                  placeholder="Short description of what this diagnostic test measures"
                  className="w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Parameters Table */}
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <label className="font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px] flex items-center gap-2">
                    <span>Test Parameters ({tmplParams.length})</span>
                    <span className="text-[10px] font-normal lowercase text-slate-400">(reorder, rename, set units, ranges & input types)</span>
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTmplParams((prev) => [
                      ...prev,
                      {
                        parameterId: `param_${Date.now()}_${prev.length + 1}`,
                        name: "",
                        section: tmplDefaultSection || "Chemical Parameters",
                        unit: "",
                        referenceRange: "",
                        inputType: "NUMBER",
                        options: "",
                      },
                    ])
                  }
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Parameter
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
                {/* Header Row */}
                <div className="grid grid-cols-12 gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-2.5 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700 items-center">
                  <div className="col-span-1 text-center">Order</div>
                  <div className="col-span-3">Parameter Name *</div>
                  <div className="col-span-2">Section</div>
                  <div className="col-span-1">Unit</div>
                  <div className="col-span-2">Reference Range</div>
                  <div className="col-span-2">Type / Options</div>
                  <div className="col-span-1 text-center">Del</div>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {tmplParams.map((p, i) => (
                    <div
                      key={p.parameterId || i}
                      className="grid grid-cols-12 gap-2 px-3 py-2.5 items-start bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      {/* Order / Reorder */}
                      <div className="col-span-1 flex items-center justify-center gap-0.5 pt-1">
                        <span className="text-[10px] font-mono text-slate-400 w-3 text-center">{i + 1}</span>
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            disabled={i === 0}
                            onClick={() => {
                              setTmplParams((prev) => {
                                const copy = [...prev];
                                const temp = copy[i - 1];
                                copy[i - 1] = copy[i];
                                copy[i] = temp;
                                return copy;
                              });
                            }}
                            className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded disabled:opacity-20 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp className="w-2.5 h-2.5 text-slate-600 dark:text-slate-300" />
                          </button>
                          <button
                            type="button"
                            disabled={i === tmplParams.length - 1}
                            onClick={() => {
                              setTmplParams((prev) => {
                                const copy = [...prev];
                                const temp = copy[i + 1];
                                copy[i + 1] = copy[i];
                                copy[i] = temp;
                                return copy;
                              });
                            }}
                            className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded disabled:opacity-20 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown className="w-2.5 h-2.5 text-slate-600 dark:text-slate-300" />
                          </button>
                        </div>
                      </div>

                      {/* Name */}
                      <div className="col-span-3">
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) =>
                            setTmplParams((prev) =>
                              prev.map((x, j) => (j === i ? { ...x, name: e.target.value } : x))
                            )
                          }
                          placeholder="e.g. Blood Urea"
                          className="w-full px-2.5 py-1.5 rounded-lg border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-semibold"
                        />
                      </div>

                      {/* Section */}
                      <div className="col-span-2">
                        <input
                          type="text"
                          value={p.section}
                          onChange={(e) =>
                            setTmplParams((prev) =>
                              prev.map((x, j) => (j === i ? { ...x, section: e.target.value } : x))
                            )
                          }
                          placeholder="Section name"
                          className="w-full px-2 py-1.5 rounded-lg border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
                        />
                      </div>

                      {/* Unit */}
                      <div className="col-span-1">
                        <input
                          type="text"
                          value={p.unit}
                          onChange={(e) =>
                            setTmplParams((prev) =>
                              prev.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x))
                            )
                          }
                          placeholder="mg/dl"
                          className="w-full px-1.5 py-1.5 rounded-lg border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-mono"
                        />
                      </div>

                      {/* Reference Range */}
                      <div className="col-span-2">
                        <input
                          type="text"
                          value={p.referenceRange}
                          onChange={(e) =>
                            setTmplParams((prev) =>
                              prev.map((x, j) =>
                                j === i ? { ...x, referenceRange: e.target.value } : x
                              )
                            )
                          }
                          placeholder="e.g. 15 - 45"
                          className="w-full px-2 py-1.5 rounded-lg border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-mono"
                        />
                      </div>

                      {/* Input Type & Options */}
                      <div className="col-span-2 space-y-1">
                        <select
                          value={p.inputType}
                          onChange={(e) =>
                            setTmplParams((prev) =>
                              prev.map((x, j) =>
                                j === i ? { ...x, inputType: e.target.value as any } : x
                              )
                            )
                          }
                          className="w-full px-2 py-1.5 rounded-lg border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-medium"
                        >
                          <option value="NUMBER">Number</option>
                          <option value="TEXT">Text</option>
                          <option value="SELECT">Dropdown</option>
                          <option value="HEADING">Heading Only</option>
                        </select>
                        {p.inputType === "SELECT" && (
                          <input
                            type="text"
                            value={p.options}
                            onChange={(e) =>
                              setTmplParams((prev) =>
                                prev.map((x, j) =>
                                  j === i ? { ...x, options: e.target.value } : x
                                )
                              )
                            }
                            placeholder="Options (e.g. Nil,+,++,+++)"
                            className="w-full px-2 py-1 rounded-lg border bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-slate-900 dark:text-white focus:outline-none text-[10px]"
                          />
                        )}
                      </div>

                      {/* Delete */}
                      <div className="col-span-1 text-center pt-1">
                        <button
                          type="button"
                          onClick={() => setTmplParams((prev) => prev.filter((_, j) => j !== i))}
                          disabled={tmplParams.length === 1}
                          className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-200 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-all"
                          title="Remove Parameter"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[10px] text-slate-400">
                Tip: Choose &quot;Dropdown&quot; for qualitative results (e.g. Positive/Negative or Nil/++/+++), or &quot;Number&quot; for automated range flagging.
              </p>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setIsTemplateModalOpen(false);
                  setTmplError("");
                  setEditingTemplateCode(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-300 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveTemplate}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs inline-flex items-center gap-2 shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <PackageCheck className="w-4 h-4" />
                <span>
                  {editingTemplateCode ? "Save Template Changes" : "Save Template & Add to Catalog"}
                </span>
              </button>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
};

