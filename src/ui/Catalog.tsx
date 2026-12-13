import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  SlidersHorizontal,
  ShoppingBag,
  Star,
  ArrowLeft,
  ChevronDown,
  Check,
  ArrowDownUp,
} from 'lucide-react'
import {
  catalog,
  discount,
  genres,
  findBook,
  limit,
  sorting,
  type Shop,
} from '../application/shop'
import { Empty, price, plural, Quantity, useFilters } from './common'

// Фильтры цены, наличия и нескольких жанров.
function Filters() {
  // Значения восстанавливаются в том числе при переходе назад.
  const { params, edit, reset } = useFilters()
  return (
    <aside>
      <div className="row">
        <h2>
          <SlidersHorizontal size={20} />
          Фильтры
        </h2>
        <button className="link" onClick={reset}>
          Сбросить
        </button>
      </div>
      <fieldset>
        <legend>Жанр</legend>
        {genres.map((g) => (
          <label key={g}>
            <input
              type="checkbox"
              checked={params.getAll('genre').includes(g)}
              onChange={() => edit('genre', g, true)}
            />
            {g}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Цена, ₽</legend>
        <div className="range">
          {['min', 'max'].map((key, i) => (
            <input
              key={key}
              type="text"
              inputMode="numeric"
              aria-label={i ? 'Цена до' : 'Цена от'}
              placeholder={i ? 'До' : 'От'}
              value={params.get(key) ?? ''}
              onChange={(event) =>
                edit(key, event.target.value.replace(/\D/g, ''))
              }
            />
          ))}
        </div>
      </fieldset>
      <label>
        <input
          type="checkbox"
          checked={params.has('stock')}
          onChange={(event) => edit('stock', event.target.checked ? '1' : '')}
        />
        Только в наличии
      </label>
    </aside>
  )
}

// Каталог и пустой результат поиска.
export function Catalog({ shop }: { shop: Shop }) {
  // Выборка и сортировка определяются адресом.
  const { params, edit, reset } = useFilters()
  const books = catalog(params)
  return (
    <>
      <title>Каталог книг — SoulStore</title>
      <section className="hero">
        <h1>Каталог книг</h1>
        <p>Истории для любого настроения</p>
      </section>
      <div className="layout">
        <Filters />
        <section>
          <div className="row toolbar">
            <b aria-live="polite">
              {books.length} {plural(books.length, ['книга', 'книги', 'книг'])}
            </b>
            <div className="sort">
              <ArrowDownUp size={17} />
              <select
                aria-label="Сортировка"
                value={params.get('sort') ?? ''}
                onChange={(event) => edit('sort', event.target.value)}
              >
                <option value="">По умолчанию</option>
                {sorting.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} />
            </div>
          </div>
          {!books.length ? (
            <div className="empty">
              <h2>Ничего не найдено</h2>
              <button className="btn" onClick={reset}>
                Сбросить фильтры
              </button>
            </div>
          ) : (
            <div className="grid">
              {books.map((book) => {
                // Ссылка назад из карточки вернёт исходную выборку.
                const url = '/product/' + book.id
                const count = shop.amount(book)
                return (
                  <article key={book.id}>
                    <Link
                      className="product"
                      to={url}
                      state={{ catalog: '/?' + params }}
                    >
                      <div className="well">
                        <img src={book.cover} alt="" />
                        {book.oldPrice && (
                          <span className="sale">−{discount(book)}%</span>
                        )}
                      </div>
                      <span className="rating">
                        <Star size={16} fill="currentColor" />
                        {book.rating.toFixed(1)}
                      </span>
                      <h3>{book.title}</h3>
                      <span className="muted">{book.author}</span>
                    </Link>
                    <div className="prices">
                      <strong>{price(book.price)}</strong>
                      {book.oldPrice && <del>{price(book.oldPrice)}</del>}
                    </div>
                    {!book.inStock ? (
                      <button disabled className="btn">
                        Нет в наличии
                      </button>
                    ) : count ? (
                      <Link to="/cart" className="btn added">
                        <Check size={18} />В корзине · {count}
                      </Link>
                    ) : (
                      <button
                        className="btn"
                        onClick={() => shop.update(book, 1)}
                      >
                        <ShoppingBag size={18} />В корзину
                      </button>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </>
  )
}

// Подробности книги и выбор количества с учётом уже добавленных экземпляров.
export function Product({ shop }: { shop: Shop }) {
  // Данные маршрута и количество новых экземпляров.
  const { id } = useParams()
  const { state } = useLocation()
  const [quantity, set] = useState(1)
  const book = findBook(id)
  if (!book) return <Empty title="Товар не найден" />
  // Свободное место в корзине для этой книги.
  const available = limit - shop.amount(book)
  return (
    <>
      <title>{book.title + ' — SoulStore'}</title>
      <Link className="back" to={state?.catalog || '/'}>
        <ArrowLeft size={18} />В каталог
      </Link>
      <section className="detail">
        <div className="well">
          <img src={book.cover} alt={book.title} />
        </div>
        <div>
          <div className="rating">
            <Star size={17} fill="currentColor" />
            {book.rating.toFixed(1)}
          </div>
          <h1>{book.title}</h1>
          <h2>{book.author}</h2>
          <p>{book.description}</p>
          <p className="muted">
            {book.genres.join(' · ')} · {book.pages} стр. · {book.year} г.
          </p>
          <div className="prices">
            <strong>{price(book.price)}</strong>
            {book.oldPrice && (
              <>
                <del>{price(book.oldPrice)}</del>
                <span className="sale">−{discount(book)}%</span>
              </>
            )}
          </div>
          {!book.inStock ? (
            <p>Нет в наличии</p>
          ) : available ? (
            <div className="buy">
              <Quantity value={quantity} set={set} max={available} />
              <button
                className="btn"
                onClick={() => {
                  shop.update(book, shop.amount(book) + quantity)
                  set(1)
                }}
              >
                В корзину
              </button>
            </div>
          ) : (
            <p>В корзине уже {limit} экземпляров</p>
          )}
          {shop.amount(book) > 0 && (
            <Link className="back" to="/cart">
              В корзине · {shop.amount(book)} →
            </Link>
          )}
        </div>
      </section>
    </>
  )
}
