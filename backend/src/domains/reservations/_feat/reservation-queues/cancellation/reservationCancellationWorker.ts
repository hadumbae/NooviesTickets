/**
 * @fileoverview BullMQ worker for processing reservation cancellation background jobs.
 */

import {type Job, Worker} from "bullmq";
import {
    RESERVATION_CANCELLATION_QUEUE_NAME
} from "@/domains/reservations/_feat/reservation-queues/cancellation/reservationCancellationQueue";
import type {ObjectIdString} from "@noovies-tickets/common";
import {redisConnection} from "@/config/redis";
import {
    processReservationCancellationJob,
    type ReservationCancellationJobName,
} from "@/domains/reservations/_feat/reservation-queues/cancellation/processReservationCancellationJob";

export type {ReservationCancellationJobName};

/** BullMQ worker instance that handles cancellation events and status updates for reservations. */
export const reservationCancellationWorker = new Worker(
    RESERVATION_CANCELLATION_QUEUE_NAME,
    async ({name, data}: Job<{ reservationId: ObjectIdString }, unknown, ReservationCancellationJobName>) => {
        await processReservationCancellationJob(name, data.reservationId);
    },
    {connection: redisConnection, stalledInterval: 30 * 60 * 1000}
);

reservationCancellationWorker.on("failed", (job, error) => {
    console.warn(`[${RESERVATION_CANCELLATION_QUEUE_NAME}] Job ${job?.id} Failed: `, error.message);
});

reservationCancellationWorker.on("error", (error) => {
    console.error(`[${RESERVATION_CANCELLATION_QUEUE_NAME}] Worker Encountered Error: `, error.message);
});
