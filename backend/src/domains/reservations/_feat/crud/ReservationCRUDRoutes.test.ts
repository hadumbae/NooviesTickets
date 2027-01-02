import {describe, expect, it} from "vitest";
import type {Router} from "express";
import {ReservationCRUDRoutes} from "@/domains/reservations/_feat/crud/ReservationCRUDRoutes";
import {isAuth} from "@/domains/authentication/_middleware/isAuth";
import {isAdmin} from "@/domains/authentication/_middleware/isAdmin";

type Layer = {
    route?: {path: string; methods: Record<string, boolean>; stack: {handle: unknown}[]};
};

/** The middleware and handlers Express runs for one route, in order. */
const handlersFor = (router: Router, method: string, path: string): unknown[] => {
    const layer = (router.stack as Layer[]).find(
        ({route}) => route?.path === path && route.methods[method],
    );
    if (!layer?.route) throw new Error(`No ${method.toUpperCase()} ${path} route.`);
    return layer.route.stack.map(({handle}) => handle);
};

describe("ReservationCRUDRoutes", () => {
    it.each([
        ["get", "/item/:_id"],
        ["get", "/item/:slug/slug"],
        ["get", "/query"],
    ])("%s %s requires an admin, checked right after login", (method, path) => {
        const handlers = handlersFor(ReservationCRUDRoutes, method, path);

        expect(handlers[0]).toBe(isAuth);
        expect(handlers[1]).toBe(isAdmin);
    });

    it("has no delete route, so reservations end by cancel, refund or expiry", () => {
        const deletes = (ReservationCRUDRoutes.stack as Layer[]).filter(({route}) => route?.methods.delete);
        expect(deletes).toEqual([]);
    });
});
