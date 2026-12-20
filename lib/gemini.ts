import { z } from 'zod'
import { UserError } from './telegram'

export async function gemini<T extends z.ZodType>(
  prompt: string,
  schema: T,
  pdf?: File,
  timeout = 40000,
): Promise<z.output<T>> {
  const key = process.env.GEMINI_API_KEY
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash'
  if (!key || !/^gemini-[a-z\d.-]+$/i.test(model))
    throw new UserError('Serverda GEMINI_API_KEY va GEMINI_MODEL ni tekshiring.')
  const parts: unknown[] = [{ text: prompt }]
  if (pdf)
    parts.push({
      inlineData: { mimeType: 'application/pdf', data: Buffer.from(await pdf.arrayBuffer()).toString('base64') },
    })
  const json = z.toJSONSchema(schema, { target: 'draft-7' })
  delete json.$schema
  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
    {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(timeout),
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseJsonSchema: json },
      }),
    },
  )
  if (!response.ok)
    throw new UserError('Gemini so‘rovni qabul qilmadi. Model, kalit va xizmat limitini tekshiring.')
  const result = await response.json()
  try {
    const raw = result.candidates[0].content.parts
      .filter((p: { thought?: boolean }) => !p.thought)
      .map((p: { text: string }) => p.text)
      .join('')
    return schema.parse(JSON.parse(raw))
  } catch {
    throw new UserError('Gemini javobini tekshirib bo‘lmadi. Savollar soni, variantlar va matnni tekshiring.')
  }
}
