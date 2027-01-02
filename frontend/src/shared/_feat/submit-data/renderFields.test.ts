import {createElement, ReactElement} from "react";
import {describe, expect, it} from "vitest";
import {renderFields} from "@/shared/_feat/submit-data/renderFields.ts";

const input = (props: {disabled?: boolean} = {}): ReactElement<{disabled?: boolean}> =>
    createElement("input", props);

const disabledOf = (element: ReactElement | null) =>
    (element as ReactElement<{disabled?: boolean}>).props.disabled;

describe("renderFields", () => {
    it("leaves the element's own disabled alone when the config does not set one", () => {
        const [field] = renderFields({fields: [{key: "status", render: true, element: input({disabled: true})}]});
        expect(disabledOf(field)).toBe(true);
    });

    it("does not re-enable a disabled element when the config says false", () => {
        const [field] = renderFields({fields: [{key: "status", render: true, disabled: false, element: input({disabled: true})}]});
        expect(disabledOf(field)).toBe(true);
    });

    it("applies the config's disabled when it is set", () => {
        const [field] = renderFields({fields: [{key: "price", render: true, disabled: true, element: input()}]});
        expect(disabledOf(field)).toBe(true);
    });

    it("skips fields that should not render", () => {
        expect(renderFields({fields: [{key: "price", render: false, element: input()}]})).toEqual([null]);
    });
});
