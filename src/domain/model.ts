import { z } from 'zod'

// Справочник жанров для проверки каталога и списка фильтров.
export const genres = [
  'Классика',
  'Фантастика',
  'Фэнтези',
  'Романы',
  'Детективы',
  'Приключения',
  'Детские книги',
]

// Цены указаны в целых рублях.
const money = z.int().positive()
// Поля книги проверяем до первого показа каталога.
export const bookSchema = z
  .object({
    id: z.string().min(1),
    title: z.string(),
    author: z.string(),
    description: z.string(),
    price: money,
    oldPrice: money.nullable(),
    genres: z.array(z.enum(genres)).nonempty(),
    rating: z.number().min(0).max(5).multipleOf(0.1),
    inStock: z.boolean(),
    pages: z.int().positive(),
    year: z.int(),
    cover: z.string(),
  })
  .refine((book) => book.oldPrice === null || book.oldPrice > book.price)
export type Book = z.infer<typeof bookSchema>

// Одно ограничение для корзины и уже купленных книг.
export const limit = 10
// Число экземпляров одной книги.
const quantity = z.int().min(1).max(limit)
// В корзине нет копий цен или других данных каталога.
export const lineSchema = z.object({ productId: z.string(), quantity })
export type CartLine = z.infer<typeof lineSchema>

// Для самовывоза схема автоматически исключает поля адреса.
const contact = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Введите минимум 2 символа')
    .max(60, 'Максимум 60 символов'),
  email: z.string().trim().pipe(z.email('Введите корректный email')),
  phone: z
    .string()
    .trim()
    .regex(
      /^(\+7|8|7)(?:[ ()-]*\d){10}[ )]*$/,
      'Введите российский номер с кодом +7 или 8',
    )
    .transform((value) => '+7' + value.replace(/\D/g, '').slice(-10)),
  comment: z.string().max(300, 'Максимум 300 символов').optional(),
})
// Способ получения определяет обязательные поля.
export const customerSchema = z.discriminatedUnion('method', [
  contact.extend({ method: z.literal('pickup') }),
  contact.extend({
    method: z.literal('delivery'),
    city: z.string().trim().min(1, 'Введите город'),
    address: z.string().trim().min(1, 'Введите адрес'),
  }),
])
export type Customer = z.infer<typeof customerSchema>

// Снимок не зависит от дальнейших изменений каталога.
export const orderSchema = z.object({
  id: z.string().min(1),
  date: z.iso.datetime(),
  customer: customerSchema,
  items: z
    .array(
      z.object({
        title: z.string(),
        author: z.string(),
        unitPrice: money,
        quantity,
      }),
    )
    .nonempty(),
  total: money,
})
export type Order = z.infer<typeof orderSchema>
