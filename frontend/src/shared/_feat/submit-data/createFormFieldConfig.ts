/**
 * @fileoverview Utility function for generating conditional render configurations for form fields.
 */

import {FieldValues} from "react-hook-form";
import {DisableFields, HideFields} from "@/shared/_types";
import {ConditionalRenderConfig} from "@/shared/_types/form/HookFormFieldsetConfigTypes.ts";

/** Configuration options for initializing the form field config generator. */
type CreateConfig<TValues extends FieldValues> = {
    disableFields?: DisableFields<TValues>;
    hideFields?: HideFields<TValues>;
    extraDisabled?: boolean;
}

/** Options for a single field passed to the generated factory. */
type FieldConfig<TKeys extends string> = {
    key: TKeys;
    element: ConditionalRenderConfig["element"];
    /** Always disables this field, whatever the fieldset's settings, e.g. a read-only status. */
    disabled?: boolean;
};

/**
 * Creates a factory function that produces conditional rendering and disabled configurations for specific form field keys.
 *
 * A field is disabled if any of these disable it: `extraDisabled` (e.g. while submitting),
 * `disableFields[key]`, the field's own `disabled` option, or a `disabled` prop already on the element.
 * Nothing here can re-enable a field that one of them disabled.
 */
export function createFormFieldConfig<TValues extends FieldValues>(
    {disableFields, hideFields, extraDisabled}: CreateConfig<TValues>
) {
    return <TKeys extends keyof TValues & string>(
        {key, element, disabled}: FieldConfig<TKeys>
    ): ConditionalRenderConfig => ({
        key,
        render: !hideFields?.[key],
        disabled: Boolean(extraDisabled || disableFields?.[key] || disabled || element.props.disabled),
        element,
    });
}