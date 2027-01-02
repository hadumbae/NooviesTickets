/**
 * @fileoverview Fieldset for showing status, pricing and configuration flags.
 */

import {ReactElement} from 'react';
import {useFormContext} from "react-hook-form";
import {HookFormCheckbox, HookFormInput} from "@/views/shared/_feat";
import {Separator} from "@/views/shared/_comp/ui/separator.tsx";
import {ShowingFormValues} from "@/domains/showings/_schema/form";
import {FormFieldsetProps} from "@/shared/_feat/submit-data/formTypes.ts";
import {cn, createFormFieldConfig, renderFields, useBaseMultiStepFormContext} from "@/shared/_feat";
import {ShowingStatusHookFormSelect} from "@/views/admin/showings/_feat/form-inputs";

/**
 * Form fieldset for showing status, pricing and configuration.
 *
 * Status is shown but always disabled: it is never submitted, as the backend sets it.
 * Cancelling goes through the cancel action on the showing's details page.
 */
export function ShowingSubmitFormStatusFieldset(
    {disableFields, className}: Omit<FormFieldsetProps<ShowingFormValues>, "isNestedView">
): ReactElement {
    const {control} = useFormContext();
    const {isPending} = useBaseMultiStepFormContext();

    const field = createFormFieldConfig({disableFields, extraDisabled: isPending});
    const fields = [
        field({
            key: "ticketPrice",
            element: <HookFormInput
                name="ticketPrice"
                label="Ticket Price"
                control={control}
                description="The base price of the showing."
                type="number"
                min={1}
                step={0.01}
            />
        }),
        field({
            key: "status",
            disabled: true,
            element: <ShowingStatusHookFormSelect
                name="status"
                label="Status"
                control={control}
                description="Set by the system. To cancel, use Cancel Showing on the showing's details page."
            />
        }),
        field({
            key: "config",
            element: <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-2">
                <HookFormCheckbox name="config.isActive" label="Is Active?"/>
                <HookFormCheckbox name="config.isSpecialEvent" label="Is Special Event?"/>
                <HookFormCheckbox name="config.canReserveSeats" label="Can Reserve Seats?"/>
            </div>
        }),
    ];

    return (
        <fieldset className={cn("space-y-3", className)}>
            <div>
                <h3 className="fieldset-header">Status</h3>
                <Separator/>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {renderFields({fields})}
            </div>
        </fieldset>
    );
}
