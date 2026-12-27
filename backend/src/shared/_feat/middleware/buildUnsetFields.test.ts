import {describe, expect, it, vi} from "vitest";
import type {Request, RequestHandler, Response} from "express";
import {buildUnsetFields} from "@/shared/_feat/middleware/buildUnsetFields";
import {RoleTypeModel} from "@/domains/role-types/_models/RoleType.model";
import {MovieModel} from "@/domains/movies/_models/movie/Movie.model";
import {TheatreSeatModel} from "@/domains/theatre-seats/_models";

/** Runs the middleware on a validated body and returns what it marked for removal. */
function unsetFor(middleware: RequestHandler, validatedBody?: object) {
    const req = {validatedBody} as unknown as Request;
    const next = vi.fn();
    middleware(req, {} as Response, next);
    expect(next).toHaveBeenCalledOnce();
    return req.unsetFields;
}

describe("buildUnsetFields", () => {
    const roleType = buildUnsetFields({model: RoleTypeModel, keys: ["description"]});

    it("unsets a listed field the body leaves out", () => {
        expect(unsetFor(roleType, {roleName: "Director", department: "CREW", category: "Director"}))
            .toEqual({description: 1});
    });

    it("unsets a listed field sent as undefined", () => {
        expect(unsetFor(roleType, {roleName: "Director", description: undefined})).toEqual({description: 1});
    });

    it("unsets nothing when the listed fields are sent", () => {
        expect(unsetFor(roleType, {roleName: "Director", description: "Leads."})).toEqual({});
    });

    it("never unsets a field that isn't listed, even if the body leaves it out", () => {
        const movie = buildUnsetFields({model: MovieModel, keys: ["originalTitle", "tagline", "releaseDate", "trailerURL"]});
        const unset = unsetFor(movie, {title: "Placeholder"});

        expect(unset).toEqual({originalTitle: 1, tagline: 1, releaseDate: 1, trailerURL: 1});
        expect(unset).not.toHaveProperty("posterImage");
        expect(unset).not.toHaveProperty("isAvailable");
    });

    it("unsets the seat-only fields when a seat becomes an aisle", () => {
        const seat = buildUnsetFields({
            model: TheatreSeatModel,
            keys: ["seatLabel", "seatType", "seatNumber", "isAvailable", "priceMultiplier"],
        });

        expect(Object.keys(unsetFor(seat, {row: "A", x: 1, y: 1, layoutType: "AISLE"})).sort())
            .toEqual(["isAvailable", "priceMultiplier", "seatLabel", "seatNumber", "seatType"]);
    });

    it("leaves req.unsetFields alone when there is no validated body", () => {
        expect(unsetFor(roleType, undefined)).toBeUndefined();
    });

    it("throws at startup for a key the model doesn't have", () => {
        // @ts-expect-error "descripton" is not a RoleType field, so the type check rejects it too.
        expect(() => buildUnsetFields({model: RoleTypeModel, keys: ["descripton"]}))
            .toThrow(/RoleType has no field\(s\) descripton/);
    });
});
