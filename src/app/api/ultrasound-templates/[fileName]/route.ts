import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { DEFAULT_ULTRASOUND_TEMPLATES } from "@/lib/ultrasoundTemplateRegistry";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { fileName: string } }
) {
  const fileName = params.fileName;
  const isAvailable = DEFAULT_ULTRASOUND_TEMPLATES.some(
    (template) => template.sourceFileName === fileName
  );
  if (!isAvailable) {
    return NextResponse.json({ error: "Ultrasound template not found." }, { status: 404 });
  }

  try {
    const file = await readFile(
      path.join(process.cwd(), "ultrasound_templates", "sanitized", fileName)
    );
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return NextResponse.json({ error: "Ultrasound template not found." }, { status: 404 });
    }
    console.error("[Ultrasound Template File GET Error]:", error);
    return NextResponse.json({ error: "Failed to load ultrasound template." }, { status: 500 });
  }
}
