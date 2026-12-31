import {describe, expect, it} from "vitest";
import {Types} from "mongoose";
import {ReserveTicketInputSchema} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/inputSchema";

const id = () => new Types.ObjectId().toString();
const base = {showing: id(), currency: "EUR"};

/** Returns the paths of the issues the schema reports, or `[]` if it passes. */
const issuePaths = (input: object) => {
    const result = ReserveTicketInputSchema.safeParse(input);
    return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
};

describe("ReserveTicketInputSchema", () => {
    it("passes a seated booking with one ticket per seat", () => {
        expect(issuePaths({...base, reservationType: "RESERVED_SEATS", ticketCount: 2, selectedSeating: [id(), id()]}))
            .toEqual([]);
    });

    it("passes a general booking without a movie", () => {
        expect(issuePaths({...base, reservationType: "GENERAL_ADMISSION", ticketCount: 3})).toEqual([]);
    });

    it("refuses a seated booking whose ticket count doesn't match the seats", () => {
        expect(issuePaths({...base, reservationType: "RESERVED_SEATS", ticketCount: 3, selectedSeating: [id(), id()]}))
            .toEqual(["ticketCount"]);
    });

    it("refuses a seated booking that picks the same seat twice", () => {
        const seat = id();
        expect(issuePaths({...base, reservationType: "RESERVED_SEATS", ticketCount: 2, selectedSeating: [seat, seat]}))
            .toEqual(["selectedSeating"]);
    });

    it("refuses a fractional ticket count", () => {
        expect(issuePaths({...base, reservationType: "GENERAL_ADMISSION", ticketCount: 1.5})).toEqual(["ticketCount"]);
    });
});
