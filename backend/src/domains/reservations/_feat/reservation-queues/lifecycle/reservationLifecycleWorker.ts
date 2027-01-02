/**
 * @fileoverview BullMQ worker for processing reservation lifecycle background jobs.
 */

import {type Job, Worker} from "bullmq";
import {redisConnection} from "@/config/redis";
import {
    RESERVATION_LIFECYCLE_QUEUE_NAME
} from "@/domains/reservations/_feat/reservation-queues/lifecycle/reservationLifecycleQueue";
import type {ObjectIdString} from "@noovies-tickets/common";
import {
    processReservationLifecycleJob,
    type ReservationLifecycleJobName,
} from "@/domains/reservations/_feat/reservation-queues/lifecycle/processReservationLifecycleJob";

export type {ReservationLifecycleJobName};

/** BullMQ worker instance that handles lifecycle events and expirations for reservations. */
export const reservationLifecycleWorker = new Worker(
    RESERVATION_LIFECYCLE_QUEUE_NAME,
    async ({data, name}: Job<{ reservationId: ObjectIdString }, unknown, ReservationLifecycleJobName>) => {
        await processReservationLifecycleJob(name, data.reservationId);
    },
    {connection: redisConnection, stalledInterval: 30 * 60 * 1000},
);

reservationLifecycleWorker.on("failed", (job, error) => {
    console.warn(`[${RESERVATION_LIFECYCLE_QUEUE_NAME}] Job ${job?.id} Failed: `, error.message);
});

reservationLifecycleWorker.on("error", (error) => {
    console.error(`[${RESERVATION_LIFECYCLE_QUEUE_NAME}] Worker Encountered Error: `, error.message);
});
