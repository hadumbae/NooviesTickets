import {describe, expect, it} from "vitest";
import {Types} from "mongoose";
import {ShowingInputSchema} from "@/domains/showings/_feat/validate-submit/ShowingInputSchema";

const validInput = {
    startAtDate: "2030-01-01",
    startAtTime: "18:00",
    endAtDate: "2030-01-01",
    endAtTime: "20:00",
    timezone: "Europe/London",
    ticketPrice: 10,
    language: "en",
    subtitleLanguages: ["en"],
    movie: new Types.ObjectId().toString(),
    theatre: new Types.ObjectId().toString(),
    screen: new Types.ObjectId().toString(),
    config: {isActive: true},
};

describe("ShowingInputSchema", () => {
    it("accepts input without a status", () => {
        expect(ShowingInputSchema.safeParse(validInput).success).toBe(true);
    });

    it("drops a submitted status so it cannot be set through create or update", () => {
        for (const status of ["SCHEDULED", "RUNNING", "COMPLETED", "CANCELLED", "SOLD_OUT"]) {
            const result = ShowingInputSchema.safeParse({...validInput, status});

            expect(result.success).toBe(true);
            expect(result.data).not.toHaveProperty("status");
        }
    });
});
