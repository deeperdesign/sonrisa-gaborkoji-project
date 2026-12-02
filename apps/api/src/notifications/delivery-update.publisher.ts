import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { AuthUser, DeliveryUpdate } from '../types';

export interface DeliveryStreamEvent {
  type: 'delivery.updated';
  id: string;
  data: Omit<DeliveryUpdate, 'userId'>;
}

@Injectable()
export class DeliveryUpdatePublisher {
  private readonly updates = new Subject<DeliveryUpdate>();

  publish(update: DeliveryUpdate): void {
    this.updates.next(update);
  }

  subscribe(user: AuthUser): Observable<DeliveryStreamEvent | { comment: string }> {
    return new Observable((subscriber) => {
      const subscription = this.updates.subscribe((update) => {
        if (user.role !== 'admin' && update.userId !== user.id) return;
        const { userId: _userId, ...safeUpdate } = update;
        subscriber.next({
          type: 'delivery.updated',
          id: update.deliveryId,
          data: safeUpdate
        });
      });
      const keepAlive = setInterval(() => subscriber.next({ comment: 'keep-alive' }), 15000);
      return () => {
        subscription.unsubscribe();
        clearInterval(keepAlive);
      };
    });
  }
}
