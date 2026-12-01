import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ULTRASOUND_TEMPLATES } from "@/lib/ultrasoundTemplateRegistry";
import { generateUltrasoundWordReport } from "@/lib/ultrasoundWordTemplate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderId = String(body.ultrasoundOrderId || body.orderId || "").trim();
    const impression = String(body.impression || "").trim();
    if (!orderId || !impression) {
      return NextResponse.json(
        { error: "Ultrasound order and impression are required." },
        { status: 400 }
      );
    }

    const order = await prisma.ultrasoundOrder.findFirst({
      where: { OR: [{ id: orderId }, { legacyId: orderId }, { orderNumber: orderId }] },
    });
    if (!order) return NextResponse.json({ error: "Ultrasound order not found." }, { status: 404 });

    const patient = await prisma.patient.findUnique({ where: { id: order.patientId } });
    if (!patient) {
      return NextResponse.json({ error: "Patient record not found for this ultrasound order." }, { status: 404 });
    }

    const templateCode = String(body.templateCode || order.templateCode || "").trim();
    const template = DEFAULT_ULTRASOUND_TEMPLATES.find((item) => item.code === templateCode);
    if (!template) {
      return NextResponse.json({ error: "A supported ultrasound Word template is required." }, { status: 400 });
    }
    const sourceFileName = template.sourceFileName;
    if (body.sourceFileName && body.sourceFileName !== sourceFileName) {
      return NextResponse.json({ error: "The Word template does not match the selected ultrasound exam." }, { status: 400 });
    }

    const rawParagraphs =
      body.paragraphs && typeof body.paragraphs === "object" && !Array.isArray(body.paragraphs)
        ? body.paragraphs
        : {};
    const paragraphs = Object.fromEntries(
      Object.entries(rawParagraphs).map(([index, value]) => [index, String(value ?? "")])
    );
    const reportDate = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Karachi",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date());
    const versionNumber = order.currentVersion || 1;
    const file = await generateUltrasoundWordReport({
      fileName: sourceFileName,
      patientName: patient.fullName || order.patientName || "Patient",
      age: patient.age || 0,
      gender: patient.gender || "",
      mrNumber: patient.mrNumber || order.mrNumber || "",
      reportDate,
      consultantName: order.consultantName || "Direct Ultrasound Request",
      paragraphs,
      impression,
    });
    const outputFileName = `${patient.mrNumber || order.mrNumber || "patient"}_${order.orderNumber}_v${versionNumber}.docx`;

    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(outputFileName)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[Ultrasound Word Report Error]:", error);
    return NextResponse.json(
      { error: `Failed to generate the ultrasound Word report: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 }
    );
  }
}
