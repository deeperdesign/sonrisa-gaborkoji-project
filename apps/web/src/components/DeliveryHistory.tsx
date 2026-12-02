import { Delivery } from '../types';

interface DeliveryHistoryProps {
  deliveries: Delivery[];
  onClear: () => Promise<void>;
  clearing: boolean;
}

export function DeliveryHistory({ deliveries, onClear, clearing }: DeliveryHistoryProps) {
  return (
    <section className="card">
      <div className="section-header">
        <h2>Delivery history</h2>
        <button type="button" onClick={onClear} disabled={clearing || deliveries.length === 0}>
          {clearing ? 'Deleting…' : 'Delete history'}
        </button>
      </div>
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
