import { describe, expect, it } from 'vitest'
import { customerSchema, orderSchema, type Book } from './model'
import { calculate, change, discount, makeOrder, selectBooks } from './shop'

// Независимые от ассортимента примеры для проверки расчётов.
const first: Book = {
  id: 'a',
  title: 'Берег',
  author: 'Мария Мирова',
  price: 750,
  oldPrice: 1000,
  genres: ['Романы'],
  rating: 4.7,
  year: 2023,
  pages: 240,
  inStock: true,
  description: 'Роман',
  cover: '/a.svg',
}
const second: Book = {
  ...first,
  id: 'b',
  title: 'Атлас',
  author: 'Иван Иванов',
  price: 1300,
  oldPrice: null,
  genres: ['Фантастика'],
  rating: 4.9,
  year: 2022,
}
const missing: Book = { ...first, id: 'c', inStock: false }
// Контакты с форматированным телефоном до проверки.
const form = {
  method: 'pickup',
  name: 'Анна',
  phone: '8 (999) 123-45-67',
  email: 'anna@example.org',
}

describe('Каталог', () => {
  it('применяет поиск, несколько жанров, наличие и границы цены', () => {
    // Запрос объединяет жанры и ограничивает остальные поля.
    const query = new URLSearchParams(
      'genre=Романы&genre=Фантастика&stock=1&min=750&max=1300',
    )
    expect(selectBooks([first, second, missing], query)).toEqual([
      first,
      second,
    ])
    query.set('q', ' миРОВА ')
    expect(selectBooks([first, second], query)).toEqual([first])
    query.set('max', '749')
    expect(selectBooks([first, second], query)).toEqual([])
  })
  it.each([
    ['cheap', 'a'],
    ['expensive', 'b'],
    ['title', 'b'],
    ['rating', 'b'],
    ['year', 'a'],
  ])('сортирует по параметру %s без изменения оригинала', (sort, id) => {
    // Меняем начальный порядок для проверки сортировки.
    const books = id === 'a' ? [second, first] : [first, second]
    expect(selectBooks(books, new URLSearchParams({ sort }))[0].id).toBe(id)
    expect(books[0].id).not.toBe(id)
  })
})

describe('Корзина', () => {
  it('ограничивает количество и удаляет строки', () => {
    // Запрос сверх лимита ограничивается десятью экземплярами.
    const lines = change([], first, 12)
    expect(lines).toEqual([{ productId: 'a', quantity: 10 }])
    expect(change(lines, first, 0)).toEqual([])
    expect(change([], missing, 1)).toEqual([])
  })
  it('блокирует увеличение количества и оформление недоступной книги', () => {
    // Имитируем изменение остатков после добавления.
    const lines = [{ productId: missing.id, quantity: 2 }]
    expect(change(lines, missing, 3)).toEqual(lines)
    expect(calculate(lines, [missing]).ready).toBe(false)
    expect(calculate(lines, []).ready).toBe(false)
    expect(calculate([], []).ready).toBe(false)
  })
  it('пересчитывает суммы и скидку по актуальным ценам', () => {
    // Две книги со скидкой и одна по обычной цене.
    const lines = change(change([], first, 2), second, 1)
    expect(discount(first)).toBe(25)
    expect(discount(second)).toBe(0)
    expect(calculate(lines, [first, second])).toMatchObject({
      total: 2800,
      original: 3300,
      savings: 500,
      count: 3,
    })
    expect(calculate(lines, [{ ...first, price: 700 }, second]).total).toBe(
      2700,
    )
  })
})

describe('Оформление', () => {
  it('нормализует телефон и исключает адрес самовывоза', () => {
    expect(
      customerSchema.parse({ ...form, city: 'Москва', address: 'ул. Мира' }),
    ).toEqual({ ...form, phone: '+79991234567' })
  })
  it('требует город и адрес доставки', () => {
    // Пробельная строка не заменяет адрес.
    const delivery = { ...form, method: 'delivery', city: 'Москва' }
    expect(
      customerSchema.safeParse({ ...delivery, address: ' ' }).success,
    ).toBe(false)
    expect(
      customerSchema.safeParse({ ...delivery, address: 'ул. Мира, 1' }).success,
    ).toBe(true)
  })
  it.each([
    { name: 'А' },
    { name: 'я'.repeat(61) },
    { phone: '+1 1234567890' },
    { email: '@' },
    { comment: 'я'.repeat(301) },
  ])('отклоняет неверное поле', (fields) => {
    expect(customerSchema.safeParse({ ...form, ...fields }).success).toBe(false)
  })
  it('сохраняет независимые снимки покупателя и цены', () => {
    // После покупки меняем исходные объекты.
    const customer = customerSchema.parse(form)
    const book = { ...first }
    const basket = calculate(change([], book, 2), [book])
    const order = makeOrder(
      basket,
      customer,
      '1001',
      '2026-01-01T10:00:00.000Z',
    )
    book.price = 10
    customer.name = 'Иван'
    expect(orderSchema.parse(order)).toMatchObject({
      customer: { name: 'Анна' },
      total: 1500,
      items: [{ unitPrice: 750, quantity: 2 }],
    })
  })
})
