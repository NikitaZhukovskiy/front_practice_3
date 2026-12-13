import { useState } from 'react'
import { books, restore, save } from '../storage'
import { calculate, change, makeOrder, selectBooks } from '../domain/shop'
import {
  customerSchema,
  type Book,
  type CartLine,
  type Customer,
  type Order,
} from '../domain/model'

export { genres, limit } from '../domain/model'
export { discount, sorting } from '../domain/shop'

// Находим книгу по стабильному идентификатору маршрута.
export function findBook(id?: string) {
  return books.find((book) => book.id === id)
}

// Возвращаем список по текущему адресу.
export function catalog(params: URLSearchParams) {
  return selectBooks(books, params)
}

// Собираем введённые поля и проверяем их после отправки.
export function validate(data: FormData) {
  return customerSchema.safeParse(Object.fromEntries(data))
}

// Общий экземпляр состояния создаётся в корне приложения.
export function useShop() {
  // Данные этого браузера и сообщение о проблеме записи.
  const [{ lines, orders }, setState] = useState(restore)
  const [error, setError] = useState('')
  // Итоги всегда соответствуют текущим ценам.
  const cart = calculate(lines, books)

  // Обновляем интерфейс только после успешной записи.
  function commit(next: CartLine[], history?: Order[]) {
    try {
      save(next, history)
      setState({ lines: next, orders: history ?? orders })
      setError('')
      return true
    } catch {
      setError(
        'Не удалось сохранить данные. Проверьте доступ к хранилищу браузера.',
      )
      return false
    }
  }
  // Определяем уже добавленное количество.
  function amount(book: Book) {
    return lines.find((line) => line.productId === book.id)?.quantity ?? 0
  }
  // Изменяем количество или удаляем позицию.
  function update(book: Book, quantity: number) {
    commit(change(lines, book, quantity))
  }
  // Удаление работает даже для исчезнувших из каталога книг.
  function remove(id: string) {
    commit(lines.filter((line) => line.productId !== id))
  }
  // Новый локальный номер превышает все ранее присвоенные.
  function checkout(customer: Customer) {
    if (!cart.ready) return
    // Нумерацию начинаем с 1001.
    const id = String(
      orders.reduce(
        (max, order) => Math.max(max, Number(order.id) || 0),
        1000,
      ) + 1,
    )
    // Заказ добавляется первым в историю.
    const order = makeOrder(cart, customer, id, new Date().toISOString())
    if (commit([], [order, ...orders])) return id
  }
  return { cart, orders, amount, update, remove, checkout, error }
}
export type Shop = ReturnType<typeof useShop>
