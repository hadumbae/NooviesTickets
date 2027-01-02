/**
 * @fileoverview Zod schema for validating showing status, pricing and configuration flags.
 */

import {z} from "zod";
import {
    BooleanValueSchema,
    PositiveNumberSchema,
    preprocessEmptyToUndefined,
    preprocessToBoolean,
    preprocessToNumber,
    ShowingStatusSchema,
} from "@noovies-tickets/common";

/**
 * Schema for showing status, pricing and configuration flags.
 *
 * `status` is display-only: the form shows it in a disabled select, and `ShowingFormSchema`
 * strips it before submitting. The backend sets it (`SCHEDULED` on create, then the queue
 * jobs and the cancel action).
 */
export const ShowingFormStatusSchema = z.object({
    ticketPrice: preprocessToNumber(PositiveNumberSchema),
    status: preprocessEmptyToUndefined(ShowingStatusSchema.optional()),
    config: z.object({
        isActive: preprocessToBoolean(BooleanValueSchema),
        isSpecialEvent: preprocessToBoolean(BooleanValueSchema),
        canReserveSeats: preprocessToBoolean(BooleanValueSchema),
    }),
});

/**
 * Inferred type for showing status, pricing and configuration form values.
 */
export type ShowingFormStatuses = z.infer<typeof ShowingFormStatusSchema>;