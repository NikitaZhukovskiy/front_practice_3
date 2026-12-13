import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { validate, type Shop } from '../application/shop'
import { Empty, Quantity, price } from './common'

// Одинаковая сводка в корзине и на оформлении.
function Summary({ shop, confirm = false }: { shop: Shop; confirm?: boolean }) {
  // Все суммы рассчитаны доменной функцией.
  const { count, total, original, savings, ready } = shop.cart
  return (
    <section className="panel summary">
      <h2>Ваш заказ</h2>
      <p className="row">
        Всего, шт. <b>{count}</b>
      </p>
      <p className="row">
        Без скидки <b>{price(original)}</b>
      </p>
      <p className="row">
        Скидка <b>{price(savings)}</b>
      </p>
      <h2 className="row">
        К оплате <span>{price(total)}</span>
      </h2>
      {!ready && (
        <p role="alert">
          {count ? 'Удалите недоступные книги из корзины' : 'Корзина пуста'}
        </p>
      )}
      {confirm ? (
        <button type="submit" className="btn" disabled={!ready}>
          Подтвердить заказ
        </button>
      ) : ready ? (
        <Link className="btn" to="/checkout">
          Оформить заказ
        </Link>
      ) : (
        <button className="btn" disabled>
          Оформить заказ
        </button>
      )}
    </section>
  )
}

// Строки корзины с изменением количества и удалением.
export function Cart({ shop }: { shop: Shop }) {
  if (!shop.cart.count) return <Empty title="Корзина пуста" />
  return (
    <>
      <title>Корзина — SoulStore</title>
      <h1>Корзина</h1>
      <div className="split">
        <section>
          {shop.cart.rows.map(({ book, productId, quantity }) => (
            <div className="line" key={productId}>
              {book ? (
                <>
                  <img width="66" src={book.cover} alt="" />
                  <div className="grow">
                    <Link to={'/product/' + productId}>
                      <b>{book.title}</b>
                    </Link>
                    <small>{book.author}</small>
                    {price(book.price)} за шт.
                    {!book.inStock && <small role="alert">Нет в наличии</small>}
                  </div>
                  <Quantity
                    value={quantity}
                    max={book.inStock ? undefined : quantity}
                    set={(value) => shop.update(book, value)}
                  />
                  <b>{price(book.price * quantity)}</b>
                </>
              ) : (
                <span className="grow">
                  Книга удалена из каталога · {quantity} шт.
                </span>
              )}
              <button
                aria-label={'Удалить ' + (book?.title ?? 'книгу')}
                onClick={() => shop.remove(productId)}
              >
                <Trash2 size={20} />
              </button>
            </div>
          ))}
          <Link className="back" to="/">
            Продолжить покупки
          </Link>
        </section>
        <Summary shop={shop} />
      </div>
    </>
  )
}

// Подпись и текст ошибки связаны с полем по идентификатору.
function Field({
  name,
  label,
  error,
  type = 'text',
}: {
  name: string
  label: string
  error?: string
  type?: string
}) {
  // Общие атрибуты для однострочного поля и комментария.
  const props = {
    name,
    id: name,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? name + '-error' : undefined,
  }
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      {name === 'comment' ? (
        <textarea {...props} rows={4} />
      ) : (
        <input {...props} type={type} />
      )}
      {error && (
        <small role="alert" id={name + '-error'}>
          {error}
        </small>
      )}
    </div>
  )
}

// Все ошибки появляются после попытки отправить форму.
export function Checkout({ shop }: { shop: Shop }) {
  // Режим получения, ошибки последней проверки и переход к заказу.
  const [delivery, setDelivery] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const navigate = useNavigate()
  // Невалидная форма не изменяет историю.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!shop.cart.ready) return
    // Схема удаляет лишние поля и нормализует телефон.
    const result = validate(new FormData(event.currentTarget))
    if (!result.success) {
      setErrors(
        Object.fromEntries(
          result.error.issues.map((issue) => [issue.path[0], issue.message]),
        ),
      )
      return
    }
    setErrors({})
    // Номер возвращается только при успешном сохранении.
    const id = shop.checkout(result.data)
    if (id) navigate('/order/' + id, { replace: true })
  }
  return (
    <>
      <title>Оформление заказа — SoulStore</title>
      <h1>Оформление заказа</h1>
      <form onSubmit={submit} className="split" noValidate>
        <section className="fields panel">
          <h2>Контакты</h2>
          <Field name="name" label="Имя" error={errors.name} />
          <Field name="email" label="Email" type="email" error={errors.email} />
          <Field name="phone" label="Телефон" type="tel" error={errors.phone} />
          <fieldset>
            <legend>Способ получения</legend>
            <label>
              <input
                name="method"
                type="radio"
                value="pickup"
                checked={!delivery}
                onChange={() => setDelivery(false)}
              />
              Самовывоз
            </label>
            <label>
              <input
                name="method"
                type="radio"
                value="delivery"
                checked={delivery}
                onChange={() => setDelivery(true)}
              />
              Доставка
            </label>
          </fieldset>
          {delivery && (
            <>
              <Field name="city" label="Город" error={errors.city} />
              <Field name="address" label="Адрес" error={errors.address} />
            </>
          )}
          <Field
            name="comment"
            label="Комментарий (необязательно)"
            error={errors.comment}
          />
        </section>
        <Summary shop={shop} confirm />
      </form>
    </>
  )
}
