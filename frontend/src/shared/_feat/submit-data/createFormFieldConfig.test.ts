import {createElement, ReactElement} from "react";
import {describe, expect, it} from "vitest";
import {createFormFieldConfig} from "@/shared/_feat/submit-data/createFormFieldConfig.ts";

type Values = {price: number; status: string};

const input = (props: {disabled?: boolean} = {}): ReactElement<{disabled?: boolean}> =>
    createElement("input", props);

describe("createFormFieldConfig", () => {
    it("leaves a field enabled when nothing disables it", () => {
        const field = createFormFieldConfig<Values>({});
        expect(field({key: "price", element: input()}).disabled).toBe(false);
    });

    it("disables a field through its own disabled option", () => {
        const field = createFormFieldConfig<Values>({extraDisabled: false});
        expect(field({key: "status", element: input(), disabled: true}).disabled).toBe(true);
    });

    it("keeps a disabled prop already on the element", () => {
        const field = createFormFieldConfig<Values>({});
        expect(field({key: "status", element: input({disabled: true})}).disabled).toBe(true);
    });

    it("disables a field through disableFields or extraDisabled", () => {
        expect(createFormFieldConfig<Values>({disableFields: {price: true}})({key: "price", element: input()}).disabled).toBe(true);
        expect(createFormFieldConfig<Values>({extraDisabled: true})({key: "price", element: input()}).disabled).toBe(true);
    });

    it("hides a field listed in hideFields", () => {
        const field = createFormFieldConfig<Values>({hideFields: {price: true}});
        expect(field({key: "price", element: input()}).render).toBe(false);
    });
});
