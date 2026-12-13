import { Link, useParams } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import type { Shop } from '../application/shop'
import { Empty, price, plural } from './common'

// Показываем время в часовом поясе браузера.
function date(iso: string) {
  return new Date(iso).toLocaleString('ru-RU', {
    dateStyle: 'long',
    timeStyle: 'short',
  })
}

// История показывает число разных позиций.
export function Orders({ shop }: { shop: Shop }) {
  if (!shop.orders.length) return <Empty title="Заказов пока нет" />
  return (
    <>
      <title>История заказов — SoulStore</title>
      <h1>История заказов</h1>
      {shop.orders.map((order) => (
        <Link className="line" key={order.id} to={'/order/' + order.id}>
          <div className="grow">
            <b>Заказ № {order.id}</b>
            <small>{date(order.date)}</small>
          </div>
          {order.items.length}{' '}
          {plural(order.items.length, ['позиция', 'позиции', 'позиций'])}
          <b>{price(order.total)}</b>
          <ChevronRight />
        </Link>
      ))}
    </>
  )
}

// Данные берём из снимка даже после удаления книги из каталога.
export function OrderPage({ shop }: { shop: Shop }) {
  // Номер из маршрута и соответствующая запись.
  const { id } = useParams()
  const order = shop.orders.find((item) => item.id === id)
  if (!order) return <Empty title="Заказ не найден" orders />
  // Контакты и адрес относятся только к этому заказу.
  const customer = order.customer
  return (
    <>
      <title>{'Заказ № ' + id + ' — SoulStore'}</title>
      <h1>Заказ № {id}</h1>
      <p>{date(order.date)}</p>
      <div className="split">
        <section>
          {order.items.map((item, index) => (
            <div className="line" key={index}>
              <div className="grow">
                <b>{item.title}</b>
                <small>{item.author}</small>
              </div>
              {price(item.unitPrice)} × {item.quantity}
              <b>{price(item.unitPrice * item.quantity)}</b>
            </div>
          ))}
          <h2 className="row">
            Итого <span>{price(order.total)}</span>
          </h2>
          <Link className="back" to="/orders">
            Все заказы →
          </Link>
        </section>
        <section className="panel">
          <h2>Получатель</h2>
          <p>
            {customer.name}
            <br />
            {customer.email}
            <br />
            {customer.phone}
          </p>
          {customer.method === 'delivery' ? (
            <>
              <b>Доставка</b>
              <p>
                {customer.city}, {customer.address}
              </p>
            </>
          ) : (
            <b>Самовывоз</b>
          )}
          {customer.comment && <p>{customer.comment}</p>}
        </section>
      </div>
    </>
  )
}
