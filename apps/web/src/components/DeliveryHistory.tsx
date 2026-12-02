import { Delivery } from '../types';

export function DeliveryHistory({ deliveries }: { deliveries: Delivery[] }) {
  return (
    <section className="card">
      <h2>Delivery history</h2>
      {deliveries.length === 0 ? <p>No deliveries yet.</p> : <ul>{deliveries.map((delivery) => (
        <li key={delivery.id}>
          <strong>{delivery.alert_name}</strong>
          <span>{delivery.topic_name}</span>
          <span>{delivery.channel}</span>
          <span className={delivery.status}>{delivery.status}</span>
          <time dateTime={delivery.timestamp}>{new Date(delivery.timestamp).toLocaleString()}</time>
          {delivery.error_details && <small>{delivery.error_details}</small>}
        </li>
      ))}</ul>}
    </section>
  );
}
