import { AuthRequiredError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { apiError } from "@/lib/errors";
import { createNoteSchema } from "@/lib/validations";

export async function GET() {
  try {
    const user = await requireUser();
    const notes = await prisma.note.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        body: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return Response.json({ notes });
  } catch (error) {
    if (error instanceof AuthRequiredError) {
      return apiError(401, "UNAUTHORIZED", "Authentication required");
    }
    console.error(error);
    return apiError(500, "INTERNAL_ERROR", "Failed to list notes");
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();

    let json: unknown;
    try {
      json = await request.json();
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON body");
    }

    const parsed = createNoteSchema.safeParse(json);
    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Invalid note payload",
        parsed.error.flatten(),
      );
    }

    const note = await prisma.note.create({
      data: {
        title: parsed.data.title,
        body: parsed.data.body,
        userId: user.id,
      },
      select: {
        id: true,
        title: true,
        body: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return Response.json({ note }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthRequiredError) {
      return apiError(401, "UNAUTHORIZED", "Authentication required");
    }
    console.error(error);
    return apiError(500, "INTERNAL_ERROR", "Failed to create note");
  }
}
