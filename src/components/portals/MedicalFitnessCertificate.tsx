"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Search,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { PatientRecord } from "../../lib/mockDataStore";
import { getTodayPKTString } from "../../lib/dateUtils";
import {
  MedicalFitnessTestGroup,
  resolveMedicalFitnessTests,
} from "../../lib/medicalFitnessCertificate";
import { LabTemplateDef, LabTemplateParamDef } from "../../lib/labTemplateRegistry";

interface Props {
  patients: PatientRecord[];
  templates: LabTemplateDef[];
}

function getFieldKey(
  groupId: string,
  templateCode: string,
  parameterId: string
): string {
  return `${groupId}:${templateCode}:${parameterId}`;
}

function isReactive(value: string): boolean {
  return /\breactive\b/i.test(value) && !/\bnon[\s-]*reactive\b|\bnegative\b/i.test(value);
}

function getResultField(
  group: MedicalFitnessTestGroup,
  parameter: LabTemplateParamDef,
  values: Record<string, string>
): string {
  return values[getFieldKey(group.id, group.sources.find((source) =>
    source.parameters.includes(parameter)
  )?.template.code || "", parameter.parameterId)] || "";
}

export const MedicalFitnessCertificate: React.FC<Props> = ({ patients, templates }) => {
  const testGroups = useMemo(() => resolveMedicalFitnessTests(templates), [templates]);
  const missingTests = testGroups.filter((group) => group.sources.length === 0);
  const [patientQuery, setPatientQuery] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<PatientRecord | null>(null);
  const [collectionDate, setCollectionDate] = useState(getTodayPKTString);
  const [results, setResults] = useState<Record<string, string>>({});
  const [fitnessStatus, setFitnessStatus] = useState<"PENDING" | "FIT" | "NOT_FIT">("PENDING");
  const [physicianName, setPhysicianName] = useState("");
  const [physicianQualification, setPhysicianQualification] = useState("");
  const [physicianRegistration, setPhysicianRegistration] = useState("");
  const [preparedBy, setPreparedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [certificateUrl, setCertificateUrl] = useState("");
  const [certificateId, setCertificateId] = useState("");

  const searchedPatients = useMemo(() => {
    const query = patientQuery.trim().toLowerCase();
    if (!query) return [];
    return patients
      .filter((patient) =>
        [patient.fullName, patient.mrNumber, patient.cnic || "", patient.phone]
          .some((value) => value.toLowerCase().includes(query))
      )
      .slice(0, 10);
  }, [patientQuery, patients]);

  const vdrlGroup = testGroups.find((group) => group.id === "vdrl");
  const vdrlResultParameter = vdrlGroup?.sources
    .flatMap((source) => source.parameters)
    .find((parameter) => parameter.parameterId === "vdrl_result" || /qualitative.*result/i.test(parameter.name));
  const vdrlTiterParameter = vdrlGroup?.sources
    .flatMap((source) => source.parameters)
    .find((parameter) => parameter.parameterId === "vdrl_titer" || /titer/i.test(parameter.name));
  const vdrlReactive = vdrlGroup && vdrlResultParameter
    ? isReactive(getResultField(vdrlGroup, vdrlResultParameter, results))
    : false;

  useEffect(() => {
    return () => {
      if (certificateUrl) URL.revokeObjectURL(certificateUrl);
    };
  }, [certificateUrl]);

  const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!selectedPatient) {
      setError("Select a registered patient before generating the certificate.");
      return;
    }
    if (missingTests.length) {
      setError(`Add the missing test template(s) to Test's List: ${missingTests.map((group) => group.label).join(", ")}.`);
      return;
    }
    if (vdrlReactive && vdrlTiterParameter) {
      const titer = getResultField(vdrlGroup!, vdrlTiterParameter, results);
      if (!titer.trim()) {
        setError("Enter the quantitative titer for a reactive VDRL result.");
        return;
      }
    }

    const tests = testGroups.map((group) => ({
      id: group.id,
      fields: group.sources.flatMap((source) =>
        source.parameters
          .filter((parameter) => parameter.inputType !== "HEADING")
          .map((parameter) => ({
            name: parameter.name,
            value: results[getFieldKey(group.id, source.template.code, parameter.parameterId)] || "",
            unit: parameter.unit || "",
            referenceRange: parameter.referenceRange || "",
          }))
      ),
    }));

    setIsGenerating(true);
    try {
      const response = await fetch("/api/lab-reports/medical-fitness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          patientId: selectedPatient.id,
          collectionDate,
          tests,
          fitnessStatus,
          physicianName,
          physicianQualification,
          physicianRegistration,
          preparedBy,
          notes,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Could not generate the medical fitness certificate.");
      }

      const pdf = await response.blob();
      if (certificateUrl) URL.revokeObjectURL(certificateUrl);
      const url = URL.createObjectURL(pdf);
      setCertificateUrl(url);
      setCertificateId(response.headers.get("X-Certificate-Id") || "");
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Could not generate the medical fitness certificate.");
    } finally {
      setIsGenerating(false);
    }
  };

  const updateResult = (key: string, value: string) => {
    setResults((current) => ({ ...current, [key]: value }));
  };

  const renderParameter = (
    group: MedicalFitnessTestGroup,
    templateCode: string,
    parameter: LabTemplateParamDef
  ) => {
    if (parameter.inputType === "HEADING") {
      return (
        <h5 key={getFieldKey(group.id, templateCode, parameter.parameterId)} className="col-span-full border-b border-slate-100 pb-1 pt-2 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:border-slate-700">
          {parameter.name}
        </h5>
      );
    }

    const key = getFieldKey(group.id, templateCode, parameter.parameterId);
    const value = results[key] || "";
    const isTiter = group.id === "vdrl" &&
      (parameter.parameterId === "vdrl_titer" || /titer/i.test(parameter.name));
    const required = !isTiter || vdrlReactive;
    return (
      <label key={key} className="block min-w-0">
        <span className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-200">
          {parameter.name}{required && <span className="text-rose-600"> *</span>}
        </span>
        {parameter.inputType === "SELECT" && parameter.options?.length ? (
          <select
            required={required}
            value={value}
            onChange={(event) => updateResult(key, event.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="">Select result</option>
            {parameter.options.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        ) : (
          <input
            required={required}
            type={parameter.inputType === "NUMBER" ? "number" : "text"}
            step={parameter.inputType === "NUMBER" ? "any" : undefined}
            value={value}
            onChange={(event) => updateResult(key, event.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        )}
        {(parameter.unit || parameter.referenceRange) && (
          <span className="mt-1 block text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
            {[parameter.unit, parameter.referenceRange].filter(Boolean).join(" · ")}
          </span>
        )}
      </label>
    );
  };

  const resetCertificate = () => {
    setPatientQuery("");
    setSelectedPatient(null);
    setCollectionDate(getTodayPKTString());
    setResults({});
    setFitnessStatus("PENDING");
    setPhysicianName("");
    setPhysicianQualification("");
    setPhysicianRegistration("");
    setPreparedBy("");
    setNotes("");
    setError("");
    setCertificateUrl("");
    setCertificateId("");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <FileText className="h-4 w-4" /> Laboratory Services
            </div>
            <h2 className="text-xl font-black sm:text-2xl">Medical Fitness Certificate</h2>
            <p className="mt-1 max-w-2xl text-xs text-slate-300">
              Reuses the configured Test&apos;s List templates and saves the completed certificate to the patient file.
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-[11px] leading-relaxed text-amber-100 sm:max-w-xs">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Fitness is not inferred from laboratory results. A physician must enter and authorize the decision.</span>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="space-y-5 p-4 sm:p-6">
          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
              {error}
            </div>
          )}

          {missingTests.length > 0 && (
            <div role="alert" className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Missing from Test&apos;s List: <strong>{missingTests.map((group) => group.label).join(", ")}</strong>.
                Add the corresponding template before issuing a certificate.
              </span>
            </div>
          )}

          <fieldset disabled={isGenerating || !!certificateUrl} className="w-full min-w-0 space-y-5 border-0 p-0 disabled:opacity-70">
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
              <UserCheck className="h-4 w-4 text-emerald-600" /> Patient details
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                autoComplete="off"
                value={patientQuery}
                onChange={(event) => {
                  setPatientQuery(event.target.value);
                  setSelectedPatient(null);
                }}
                placeholder="Search registered patient by name, MRN, CNIC, or phone"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              {patientQuery && !selectedPatient && (
                <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  {searchedPatients.length ? searchedPatients.map((patient) => (
                    <button
                      key={patient.id}
                      type="button"
                      onClick={() => {
                        setSelectedPatient(patient);
                        setPatientQuery(`${patient.fullName} · ${patient.mrNumber}`);
                      }}
                      className="flex w-full flex-col border-b border-slate-100 px-4 py-2.5 text-left last:border-0 hover:bg-emerald-50 dark:border-slate-800 dark:hover:bg-slate-800"
                    >
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{patient.fullName}</span>
                      <span className="mt-0.5 font-mono text-[10px] text-slate-500">{patient.mrNumber} · {patient.phone}</span>
                    </button>
                  )) : <p className="p-3 text-xs text-slate-500">No matching registered patient.</p>}
                </div>
              )}
            </div>

            {selectedPatient && (
              <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-white p-3 text-xs dark:border-emerald-900/50 dark:bg-slate-900 sm:grid-cols-4">
                <div><span className="block text-[9px] font-bold uppercase text-slate-500">Name</span><strong>{selectedPatient.fullName}</strong></div>
                <div><span className="block text-[9px] font-bold uppercase text-slate-500">MRN</span><strong className="font-mono">{selectedPatient.mrNumber}</strong></div>
                <div><span className="block text-[9px] font-bold uppercase text-slate-500">Age / Gender</span><strong>{selectedPatient.age} / {selectedPatient.gender}</strong></div>
                <div><span className="block text-[9px] font-bold uppercase text-slate-500">CNIC</span><strong>{selectedPatient.cnic || "—"}</strong></div>
              </div>
            )}
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Sample collection date *</span>
              <input
                required
                type="date"
                value={collectionDate}
                onChange={(event) => setCollectionDate(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Prepared by (lab staff) *</span>
              <input
                required
                value={preparedBy}
                onChange={(event) => setPreparedBy(event.target.value)}
                maxLength={120}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          </div>

          {testGroups.map((group) => (
            <section key={group.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">{group.label}</h3>
                  {group.sources.length > 0 && (
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Template: {group.sources.map((source) => source.template.name).join(" + ")}
                    </p>
                  )}
                </div>
                {group.sources.length > 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                )}
              </div>

              {group.id === "vdrl" && (
                <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                  A reactive VDRL is a screening result, not a diagnosis by itself. Record its titer and obtain treponemal confirmation as clinically required.
                </p>
              )}
              {group.id === "hiv" && (
                <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                  A reactive HIV antibody screen requires follow-up testing before diagnosis. A non-reactive result may not exclude infection during the assay window period.
                </p>
              )}

              {group.sources.length === 0 ? (
                <p className="text-xs text-rose-600">No matching test template is configured.</p>
              ) : (
                <div className="space-y-4">
                  {group.sources.map((source) => (
                    <div key={`${group.id}-${source.template.code}`}>
                      {group.sources.length > 1 && (
                        <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">{source.template.name}</h4>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {source.parameters.map((parameter) =>
                          renderParameter(group, source.template.code, parameter)
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}

          <section className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20 sm:p-5">
            <h3 className="mb-3 text-sm font-black text-slate-900 dark:text-white">Physician fitness assessment</h3>
            <div className="mb-3 rounded-lg border border-indigo-100 bg-white px-3 py-2 text-[10px] leading-relaxed text-indigo-800 dark:border-indigo-900 dark:bg-slate-900 dark:text-indigo-200">
              This decision is entered by the physician and is never inferred automatically from the laboratory results.
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold">Physician decision *</span>
                <select
                  required
                  value={fitnessStatus}
                  onChange={(event) => setFitnessStatus(event.target.value as "PENDING" | "FIT" | "NOT_FIT")}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="PENDING">Pending physician review</option>
                  <option value="FIT">Fit (physician assessed)</option>
                  <option value="NOT_FIT">Not fit (physician assessed)</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold">Physician name{fitnessStatus !== "PENDING" && " *"}</span>
                <input
                  required={fitnessStatus !== "PENDING"}
                  value={physicianName}
                  onChange={(event) => setPhysicianName(event.target.value)}
                  maxLength={120}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold">Qualification</span>
                <input
                  value={physicianQualification}
                  onChange={(event) => setPhysicianQualification(event.target.value)}
                  maxLength={120}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold">Registration number</span>
                <input
                  value={physicianRegistration}
                  onChange={(event) => setPhysicianRegistration(event.target.value)}
                  maxLength={80}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
            </div>
            <label className="mt-3 block">
              <span className="mb-1 block text-[11px] font-bold">Physician notes (optional)</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={2000}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          </section>
          </fieldset>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            {certificateUrl ? (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Certificate saved{certificateId ? ` (${certificateId})` : ""}.
                </span>
                <a
                  href={certificateUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                >
                  <Download className="h-4 w-4" /> Open / print PDF
                </a>
                <button type="button" onClick={resetCertificate} className="rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  New certificate
                </button>
              </div>
            ) : <span className="text-[10px] text-slate-500">All test result fields are required before issuing.</span>}
            {!certificateUrl && (
              <button
                type="submit"
                disabled={isGenerating || !selectedPatient || missingTests.length > 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-xs font-black text-white shadow-sm hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                {isGenerating ? "Saving certificate…" : "Generate & save certificate"}
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
};
