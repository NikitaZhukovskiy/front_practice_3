import {
  limit,
  type Book,
  type CartLine,
  type Customer,
  type Order,
} from './model'

// Подписи и функции сравнения связаны единым ключом URL.
export const sorting = [
  {
    key: 'title',
    label: 'По названию',
    compare: (a: Book, b: Book) => a.title.localeCompare(b.title, 'ru'),
  },
  {
    key: 'cheap',
    label: 'Сначала дешевле',
    compare: (a: Book, b: Book) => a.price - b.price,
  },
  {
    key: 'expensive',
    label: 'Сначала дороже',
    compare: (a: Book, b: Book) => b.price - a.price,
  },
  {
    key: 'rating',
    label: 'По рейтингу',
    compare: (a: Book, b: Book) => b.rating - a.rating,
  },
  {
    key: 'year',
    label: 'По году издания',
    compare: (a: Book, b: Book) => b.year - a.year,
  },
]

// Фильтруем копию, чтобы сортировка не меняла исходный порядок книг.
export function selectBooks(books: Book[], params: URLSearchParams) {
  // Строка поиска без пробелов по краям.
  const query = params.get('q')?.trim().toLowerCase() ?? ''
  // Достаточно совпадения хотя бы одного жанра.
  const selected = params.getAll('genre')
  // Границы цены включены в диапазон.
  const min = Number(params.get('min')) || 0
  const max = Number(params.get('max') || Infinity)
  // Порядок по умолчанию определяется JSON.
  const sort = sorting.find((item) => item.key === params.get('sort'))
  // Фильтры разных групп действуют одновременно.
  const result = books.filter(
    (book) =>
      [book.title, book.author].some((text) =>
        text.toLowerCase().includes(query),
      ) &&
      (!selected.length || selected.some((g) => book.genres.includes(g))) &&
      book.price >= min &&
      book.price <= max &&
      (!params.has('stock') || book.inStock),
  )
  return sort ? result.sort(sort.compare) : result
}

// Процент нужен только для отображения.
export function discount(book: Book) {
  return book.oldPrice
    ? Math.round((100 * (book.oldPrice - book.price)) / book.oldPrice)
    : 0
}

// Ноль удаляет строку. Недоступные книги можно только убрать или уменьшить.
export function change(lines: CartLine[], book: Book, amount: number) {
  // Предыдущее количество позволяет отличить добавление от изменения.
  const current = lines.find((line) => line.productId === book.id)
  if (amount === 0) return lines.filter((line) => line.productId !== book.id)
  if (
    !Number.isInteger(amount) ||
    amount < 1 ||
    (!book.inStock && amount > (current?.quantity ?? 0))
  )
    return lines
  // Повторные добавления ограничены общим лимитом.
  const next = { productId: book.id, quantity: Math.min(amount, limit) }
  return current
    ? lines.map((line) => (line === current ? next : line))
    : [...lines, next]
}

// Сопоставляем строки с актуальным каталогом при каждом пересчёте.
export function calculate(lines: CartLine[], books: Book[]) {
  // Если книгу удалили из файла, оставляем возможность удалить строку.
  const rows = lines.map((line) => ({
    ...line,
    book: books.find((book) => book.id === line.productId),
  }))
  // Считаем суммы в рублях без округления процентов.
  const total = rows.reduce(
    (sum, row) => sum + (row.book?.price ?? 0) * row.quantity,
    0,
  )
  const original = rows.reduce(
    (sum, row) =>
      sum + (row.book?.oldPrice ?? row.book?.price ?? 0) * row.quantity,
    0,
  )
  const count = rows.reduce((sum, row) => sum + row.quantity, 0)
  return {
    rows,
    total,
    original,
    count,
    savings: original - total,
    ready: count > 0 && rows.every((row) => row.book?.inStock),
  }
}
export type Basket = ReturnType<typeof calculate>

// Дата и номер передаются снаружи для воспроизводимых тестов.
export function makeOrder(
  cart: Basket,
  customer: Customer,
  id: string,
  date: string,
): Order {
  if (!cart.ready) throw Error('Проверьте корзину')
  // Копируем только необходимые для истории поля.
  const items = cart.rows.map(({ book, quantity }) => {
    if (!book) throw Error('Книга не найдена')
    return {
      title: book.title,
      author: book.author,
      unitPrice: book.price,
      quantity,
    }
  })
  return { id, date, customer: { ...customer }, items, total: cart.total }
}
