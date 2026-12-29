/**
 * @fileoverview Fieldset containing the core identity fields for a Theatre form.
 */

import {ReactElement} from "react";
import {useFormContext} from "react-hook-form";
import {cn} from "@/shared/_feat";
import {Separator} from "@/views/shared/_comp/ui";
import {HookFormInput} from "@/views/shared/_feat";
import {FormFieldsetProps} from "@/shared/_feat/submit-data/formTypes.ts";
import {TheatreFormValues} from "@/domains/theatres/_feat/submit-data";

/**
 * Renders form fields for a theatre's name.
 *
 * Seat capacity is not entered here: it is the sum of the theatre's screen
 * capacities, kept up to date by the API.
 */
export function TheatreSubmitFormDetailsFieldset(
    {disableFields, hideFields, className}: FormFieldsetProps<TheatreFormValues>
): ReactElement {
    const {control} = useFormContext();

    return (
        <fieldset className="space-y-4">
            <div>
                <h3 className="fieldset-header">Theatre</h3>
                <Separator/>
            </div>

            <div className={cn("grid grid-cols-1 gap-4", className)}>
                {
                    !hideFields?.name &&
                    <HookFormInput
                        name="name"
                        label="Name"
                        control={control}
                        disabled={disableFields?.name}
                    />
                }

            </div>
        </fieldset>
    );
}