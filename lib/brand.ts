import { z } from 'zod'
export const brandSchema = z.object({
  name: z.string().max(120),
  audience: z.string().max(120),
  watermark: z.string().max(61),
  phone: z.string().max(20),
  introName: z.string().max(512).optional(),
  outroName: z.string().max(512).optional(),
  priceList: z.string().max(2000),
  logoUrl: z
    .string()
    .max(2800000)
    .regex(/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/)
    .optional(),
  mark: z
    .object({
      position: z.number().int().min(0).max(8),
      size: z.enum(['small', 'medium', 'large']),
      opacity: z.number().int().min(0).max(100),
      text: z.boolean(),
      logo: z.boolean(),
    })
    .optional(),
})
export type Brand = z.infer<typeof brandSchema>
export const defaultMark: NonNullable<Brand['mark']> = {
  position: 2,
  size: 'medium',
  opacity: 85,
  text: true,
  logo: true,
}
export const positions = [
  'Yuqori chap',
  'Yuqori o‘rta',
  'Yuqori o‘ng',
  'O‘rta chap',
  'Markaz',
  'O‘rta o‘ng',
  'Pastki chap',
  'Pastki o‘rta',
  'Pastki o‘ng',
]

export function brandForCopy({ name, audience, watermark, phone, priceList }: Brand) {
  return { name, audience, watermark, phone, priceList }
}
