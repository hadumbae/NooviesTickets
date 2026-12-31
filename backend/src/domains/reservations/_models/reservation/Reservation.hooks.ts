/**
 * @fileoverview Mongoose lifecycle middleware and query hooks for the Reservation model.
 */

import {ReservationSchema} from "./Reservation.schema.js";
import type {HydratedDocument} from "mongoose";
import type {ReservationSchemaFields} from "./Reservation.types.js";
import {DateTime} from "luxon";
import {generateReservationUniqueCode} from "@/domains/reservations/_feat/generate-reservation-code/index.js";
import type {ReservationStatus} from "@noovies-tickets/common";
import {createSoftDeleteMiddleware} from "@/shared/_feat";

/**
 * Mapping of reservation statuses to their mandatory audit timestamp fields.
 */
const REQUIRED_DATES_BY_STATUS: Partial<Record<ReservationStatus, keyof ReservationSchemaFields>> = {
    PAID: "datePaid",
    RUNNING: "dateRunning",
    COMPLETED: "dateCompleted",
    CANCELLED: "dateCancelled",
    REFUNDED: "dateRefunded",
    EXPIRED: "dateExpired",
} as const;

/**
 * Fills the reservation's own generated fields and checks its fields agree with each other.
 *
 * Only touches this document. The snapshot and slug come from `buildReservationDerivedFields`,
 * and seat maps and queue jobs from `afterReservationStatusChange`, both called by the services.
 */
ReservationSchema.pre("validate", async function (this: HydratedDocument<ReservationSchemaFields>, next: () => void) {
    // --- Is New ? ---

    if (this.isNew && !this.uniqueCode) {
        this.uniqueCode = generateReservationUniqueCode();
    }

    // --- Validate Dates ---

    const requiredDate = REQUIRED_DATES_BY_STATUS[this.status];

    if (requiredDate && !this[requiredDate]) {
        this.invalidate(requiredDate, `Required for reservations with status "${this.status}".`);
    }

    if (this.status === "RESERVED" && (this.isNew || this.isModified("expiresAt"))) {
        const now = DateTime.utc();
        const expiresAt = DateTime.fromJSDate(this.expiresAt).toUTC();

        if (!(expiresAt > now)) {
            this.invalidate("expiresAt", "Must be a future date for reserved reservations.");
        }
    }

    // --- Validate Types ---

    if (this.reservationType === "RESERVED_SEATS") {
        if (!Array.isArray(this.selectedSeating) || this.selectedSeating.length === 0) {
            this.invalidate(
                "selectedSeating",
                "Specific seat selections are required for this reservation type.",
            );
        }
    }

    if (this.reservationType === "GENERAL_ADMISSION" && this.selectedSeating?.length) {
        this.invalidate(
            "selectedSeating",
            "Seat selections cannot be provided for general admission bookings.",
        );
    }

    next();
});

/**
 * Enforces soft-deletion filtering globally for all read queries.
 */
ReservationSchema.pre(
    ["find", "findOne", "findOneAndUpdate"],
    {query: true, document: false},
    createSoftDeleteMiddleware(),
);
