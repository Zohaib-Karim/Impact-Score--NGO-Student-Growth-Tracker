import { type NextRequest, NextResponse } from "next/server"
import { type z } from "zod"

export type JsonValidationResult<T extends z.ZodTypeAny> =
  | { data: z.infer<T>; response?: never }
  | { data?: never; response: NextResponse }

export async function validateJson<T extends z.ZodTypeAny>(
  request: NextRequest,
  schema: T,
): Promise<JsonValidationResult<T>> {
  let body: unknown
  try {
    body = await request.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { response: NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }) }
    }
    throw error
  }

  const result = schema.safeParse(body)
  if (!result.success) {
    return {
      response: NextResponse.json(
        { error: "Invalid request", issues: result.error.issues.map(({ path, message }) => ({ path, message })) },
        { status: 400 },
      ),
    }
  }
  return { data: result.data }
}
