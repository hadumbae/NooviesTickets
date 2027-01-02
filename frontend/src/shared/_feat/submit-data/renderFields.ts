/** @fileoverview Utility for conditionally rendering a list of form fields. */

import {cloneElement, ReactElement} from "react";
import {ConditionalRenderConfig} from "@/shared/_types/form/HookFormFieldsetConfigTypes.ts";

/** Configuration for rendering form field elements. */
type RenderFieldsConfig = {
    fields: ConditionalRenderConfig[];
};

/**
 * Iterates through a collection of fields and clones the visible elements with an associated key.
 *
 * A field is disabled if the config disables it or the element itself sets `disabled`; the config
 * can add a disable but never clear one the element asked for.
 */
export function renderFields({fields}: RenderFieldsConfig): (ReactElement | null)[] {
    return fields.map(
        ({key, render, disabled, element}) => render
            ? cloneElement(element, {key, disabled: disabled || element.props.disabled})
            : null
    )
}