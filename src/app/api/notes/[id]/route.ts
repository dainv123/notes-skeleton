import { AuthRequiredError, requireUser } from "@/lib/auth";
import { normalizeTags, parseTags } from "@/lib/ai/tags";
import { prisma } from "@/lib/db";
import { apiError } from "@/lib/errors";
import { updateNoteSchema } from "@/lib/validations";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const noteSelect = {
  id: true,
  title: true,
  body: true,
  tags: true,
  createdAt: true,
  updatedAt: true,
} as const;

async function findOwnedNote(id: string, userId: string) {
  return prisma.note.findFirst({
    where: { id, userId },
    select: noteSelect,
  });
}

function serializeNote<T extends { tags: string }>(note: T) {
  return {
    ...note,
    tags: parseTags(note.tags),
  };
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const note = await findOwnedNote(id, user.id);
    if (!note) {
      return apiError(404, "NOT_FOUND", "Note not found");
    }
    return Response.json({ note: serializeNote(note) });
  } catch (error) {
    if (error instanceof AuthRequiredError) {
      return apiError(401, "UNAUTHORIZED", "Authentication required");
    }
    console.error(error);
    return apiError(500, "INTERNAL_ERROR", "Failed to load note");
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const existing = await findOwnedNote(id, user.id);
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Note not found");
    }

    let json: unknown;
    try {
      json = await request.json();
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON body");
    }

    const parsed = updateNoteSchema.safeParse(json);
    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Invalid note payload",
        parsed.error.flatten(),
      );
    }

    const note = await prisma.note.update({
      where: { id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.body !== undefined ? { body: parsed.data.body } : {}),
        ...(parsed.data.tags !== undefined
          ? {
              tags: normalizeTags(
                parsed.data.tags.split(",").map((tag) => tag.trim()),
              ),
            }
          : {}),
      },
      select: noteSelect,
    });

    return Response.json({ note: serializeNote(note) });
  } catch (error) {
    if (error instanceof AuthRequiredError) {
      return apiError(401, "UNAUTHORIZED", "Authentication required");
    }
    console.error(error);
    return apiError(500, "INTERNAL_ERROR", "Failed to update note");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const existing = await findOwnedNote(id, user.id);
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Note not found");
    }

    await prisma.note.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthRequiredError) {
      return apiError(401, "UNAUTHORIZED", "Authentication required");
    }
    console.error(error);
    return apiError(500, "INTERNAL_ERROR", "Failed to delete note");
  }
}
