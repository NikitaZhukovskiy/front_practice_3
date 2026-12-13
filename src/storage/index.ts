import { z } from 'zod'
import {
  bookSchema,
  lineSchema,
  orderSchema,
  type CartLine,
  type Order,
} from '../domain/model'
import data from './books.json'

// Vite включает каталог в сборку.
export const books = bookSchema.array().parse(data)
// Все ключи хранилища собраны в одном месте.
const keys = { cart: 'soulstore.cart', orders: 'soulstore.orders' }

// Повреждённая или недоступная запись эквивалентна пустому списку.
export function read<T>(key: string, schema: z.ZodType<T[]>): T[] {
  try {
    return schema.parse(JSON.parse(localStorage.getItem(key) ?? '[]'))
  } catch {
    return []
  }
}

// Загружаем данные один раз при запуске.
export function restore() {
  return {
    lines: read(keys.cart, lineSchema.array()),
    orders: read(keys.orders, orderSchema.array()),
  }
}

// Записываем только изменившиеся списки.
export function save(lines: CartLine[], orders?: Order[]) {
  if (orders) localStorage.setItem(keys.orders, JSON.stringify(orders))
  if (lines.length) localStorage.setItem(keys.cart, JSON.stringify(lines))
  else localStorage.removeItem(keys.cart)
}
