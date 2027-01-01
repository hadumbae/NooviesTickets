/**
 * @fileoverview Zod schema and type definitions for validating seat map input data.
 */

import {z} from "zod";
import {PositiveNumberSchema, SeatMapStatusSchema} from "@noovies-tickets/common";
import {ObjectIdSchema} from "@/shared/_schema/mongoose/ObjectIdSchema";
import {ManuallySettableSeatMapStatuses} from "@/domains/seatmaps/_feat/manage-seat-maps/adminSeatMapRules";

/** Zod schema for validating the input required to create or update a seat map entry. */
export const SeatMapInputSchema = z.object({
    seat: ObjectIdSchema,
    showing: ObjectIdSchema,
    basePrice: PositiveNumberSchema,
    priceMultiplier: PositiveNumberSchema,
    overridePrice: PositiveNumberSchema.optional(),
    status: SeatMapStatusSchema,
});

/** Type definition inferred from SeatMapInputSchema. */
export type SeatMapInput = z.infer<typeof SeatMapInputSchema>;

/**
 * Input for an admin creating a seat map by hand: as {@link SeatMapInputSchema}, but the status must be one of
 * {@link ManuallySettableSeatMapStatuses}. Booking sets `RESERVED` and `SOLD`, along with the reservation they
 * belong to.
 */
export const ManualSeatMapCreateInputSchema = SeatMapInputSchema.extend({
    status: z.enum(ManuallySettableSeatMapStatuses, {
        errorMap: () => ({message: "Only AVAILABLE or UNAVAILABLE can be set."}),
    }),
});
