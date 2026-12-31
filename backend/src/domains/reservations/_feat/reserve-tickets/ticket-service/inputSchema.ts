/**
 * @fileoverview Zod validation schemas and types for ticket reservation input.
 */

import {z} from "zod";
import {ObjectIdSchema} from "@/shared/_schema/mongoose/ObjectIdSchema";
import {
    generateArraySchema,
    ISO4217CurrencyCodeSchema,
    PositiveIntegerSchema,
    ReservationTypeConstant,
    ReservationTypeSchema
} from "@noovies-tickets/common";

/** Base checkout submission schema providing shared structural validation. */
export const ReserveTicketInputBaseSchema = z.object({
    showing: ObjectIdSchema,
    movie: ObjectIdSchema.optional(),
    ticketCount: PositiveIntegerSchema,
    currency: ISO4217CurrencyCodeSchema,
    reservationType: ReservationTypeSchema,
    selectedSeating: generateArraySchema(ObjectIdSchema)
        .min(1, {message: "Must not be an empty array."})
        .optional()
        .nullable(),
});

/**
 * Validation schema for 'GENERAL_ADMISSION' reservations.
 */
const SubmitGeneralSchema = ReserveTicketInputBaseSchema.extend({
    reservationType: z.literal(ReservationTypeConstant[0]),
    selectedSeating: z
        .union([z.null(), z.undefined()], {
            message: "Must be null or undefined.",
        })
        .optional(),
});

/**
 * Validation schema for 'RESERVED_SEATS' reservations.
 */
const SubmitReservedSchema = ReserveTicketInputBaseSchema.extend({
    reservationType: z.literal(ReservationTypeConstant[1]),
    selectedSeating: generateArraySchema(ObjectIdSchema).min(1, {
        message: "Must not be an empty array.",
    }),
});

/**
 * Final checkout submission schema utilizing a discriminated union.
 *
 * Seated bookings must not pick the same seat twice, and must ask for one ticket per seat.
 */
export const ReserveTicketInputSchema = z
    .discriminatedUnion("reservationType", [SubmitReservedSchema, SubmitGeneralSchema])
    .superRefine((data, ctx) => {
        if (data.reservationType !== "RESERVED_SEATS") return;

        const {selectedSeating, ticketCount} = data;
        const uniqueSeats = new Set(selectedSeating.map((id) => id.toString())).size;

        if (uniqueSeats !== selectedSeating.length) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["selectedSeating"],
                message: "Must not contain the same seat more than once.",
            });
        }

        if (ticketCount !== selectedSeating.length) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["ticketCount"],
                message: "Must match the number of selected seats.",
            });
        }
    });

/** TypeScript type inferred from ReserveTicketInputSchema. */
export type ReserveTicketInputData =
    z.infer<typeof ReserveTicketInputSchema>;
