import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import {
  Search,
  ShoppingBag,
  Package,
  Minus,
  Plus,
  ArrowLeft,
} from 'lucide-react'
import { limit } from '../application/shop'

// Разделяем тысячи и добавляем знак рубля.
export function price(value: number) {
  return value.toLocaleString('ru-RU') + ' ₽'
}

// Согласуем числительное с существительным.
export function plural(n: number, forms: string[]) {
  return forms[
    n % 100 >= 11 && n % 100 <= 14
      ? 2
      : n % 10 === 1
        ? 0
        : n % 10 >= 2 && n % 10 <= 4
          ? 1
          : 2
  ]
}

// Храним фильтры прямо в адресе, не дублируя их в состоянии React.
export function useFilters() {
  // Текущий адрес и переход по новому набору параметров.
  const [params, set] = useSearchParams()
  // Меняем один параметр, сохраняя остальные.
  function edit(key: string, value: string, multiple = false) {
    // Копия исключает изменение объекта текущего маршрута.
    const next = new URLSearchParams(params)
    if (multiple) {
      if (next.getAll(key).includes(value)) next.delete(key, value)
      else next.append(key, value)
    } else if (value) next.set(key, value)
    else next.delete(key)
    set(next)
  }
  return { params, edit, reset: () => set({}) }
}

// На других страницах поиск открывает каталог по Enter.
export function Header({ count }: { count: number }) {
  // Адрес определяет режим работы строки поиска.
  const { pathname } = useLocation()
  const navigate = useNavigate()
  // В каталоге ввод сразу обновляет URL.
  const { params, edit } = useFilters()
  return (
    <header>
      <div className="wrap bar">
        <Link className="logo" to="/">
          <svg width="43" height="42" viewBox="0 0 46 42" aria-hidden="true">
            <circle cx="23" cy="12" r="9" fill="#ffa560" />
            <path
              fill="#fff"
              stroke="white"
              strokeWidth="4"
              d="M5 11Q16 10 23 19Q30 10 41 11V34H5Z"
            />
            <path
              fill="#4376bd"
              d="M6 11Q16 11 22 19V36Q17 29 6 29ZM40 11Q30 11 24 19V36Q30 29 40 29Z"
            />
            <path
              fill="none"
              stroke="#4376bd"
              strokeWidth="3"
              strokeLinecap="round"
              d="M2 17V33Q14 32 21 38H25Q32 32 44 33V17"
            />
          </svg>
          SoulStore
        </Link>
        <form
          key={pathname}
          className="search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            if (pathname !== '/')
              navigate(
                '/?q=' +
                  encodeURIComponent(
                    String(new FormData(event.currentTarget).get('q')),
                  ),
              )
          }}
        >
          <Search size={21} />
          <input
            name="q"
            type="search"
            aria-label="Поиск по названию или автору"
            placeholder="Поиск по названию или автору"
            {...(pathname === '/'
              ? {
                  value: params.get('q') ?? '',
                  onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
                    edit('q', event.target.value),
                }
              : {})}
          />
        </form>
        <nav>
          <Link to="/orders">
            <Package />
            Заказы
          </Link>
          <Link to="/cart">
            <ShoppingBag />
            Корзина <span className="badge">{count}</span>
          </Link>
        </nav>
      </div>
    </header>
  )
}

// Кнопки сохраняют фокус и работают с клавиатуры.
export function Quantity({
  value,
  set,
  max = limit,
}: {
  value: number
  set: (n: number) => void
  max?: number
}) {
  return (
    <div className="quantity">
      <button
        aria-label="Уменьшить количество"
        disabled={value <= 1}
        onClick={() => set(value - 1)}
      >
        <Minus size={16} />
      </button>
      {value}
      <button
        aria-label="Увеличить количество"
        disabled={value >= max}
        onClick={() => set(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  )
}

// Общий вид пустых и недоступных страниц.
export function Empty({
  title,
  orders = false,
}: {
  title: string
  orders?: boolean
}) {
  return (
    <section className="empty">
      <title>{title + ' — SoulStore'}</title>
      <h1>{title}</h1>
      <Link className="btn" to={orders ? '/orders' : '/'}>
        <ArrowLeft size={18} />
        {orders ? 'К истории заказов' : 'В каталог'}
      </Link>
    </section>
  )
}
