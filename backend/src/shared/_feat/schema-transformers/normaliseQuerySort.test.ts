import {describe, expect, it} from "vitest";
import {normaliseQuerySort} from "@/shared/_feat/schema-transformers/normaliseQuerySort";

describe("normaliseQuerySort", () => {
    it("renames sortBy keys and converts every sort order to 1 or -1", () => {
        expect(normaliseQuerySort({
            sortByStatus: "asc",
            sortByDateReserved: "descending",
            sortByMovie: "-1",
            sortByDatePaid: 1,
        })).toEqual({status: 1, dateReserved: -1, movie: -1, datePaid: 1});
    });

    it("drops missing values", () => {
        expect(normaliseQuerySort({sortByStatus: undefined, sortByDateReserved: null})).toEqual({});
    });
});
