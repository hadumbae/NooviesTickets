/**
 * @fileoverview Fieldset containing address, timezone, and coordinate inputs for a theatre.
 */

import {cn} from "@/shared/_feat";
import {ReactElement, useEffect} from "react";
import {useFormContext} from "react-hook-form";
import {Separator} from "@/views/shared/_comp/ui";
import {HookFormSelect} from "@/views/shared/_comp";
import {HookFormCheckbox, HookFormInput} from "@/views/shared/_feat";
import {IANATimezoneOptions, ISO3166Alpha2CountryOptions} from "@/shared/_const";

/** Props for the TheatreSubmitFormLocationFieldset component. */
type InputProps = {
    className?: string;
    disabled?: boolean;
};

/**
 * Renders location-specific form inputs including address details and geographic coordinates.
 */
export function TheatreSubmitFormLocationFieldset(
    {className, disabled}: InputProps
): ReactElement {
    const {resetField, control, watch} = useFormContext();

    const includeCoordinates = watch("location.includeCoordinates");

    useEffect(() => {
        if (!includeCoordinates) {
            resetField("location.coordinates.coordinates.0");
            resetField("location.coordinates.coordinates.1");
        }
    }, [includeCoordinates]);

    return (
        <fieldset className="space-y-4">
            <div>
                <h3 className="fieldset-header">Location</h3>
                <Separator/>
            </div>

            <div className={cn("space-y-4", className)}>
                <HookFormInput
                    name="location.street"
                    disabled={disabled}
                    label="Street"
                    control={control}
                />

                <HookFormInput
                    name="location.city"
                    disabled={disabled}
                    label="City"
                    control={control}
                />

                <HookFormInput
                    name="location.state"
                    disabled={disabled}
                    label="State"
                    control={control}
                />

                <HookFormSelect
                    name="location.country"
                    disabled={disabled}
                    label="Country"
                    options={ISO3166Alpha2CountryOptions}
                />

                <HookFormInput
                    name="location.postalCode"
                    disabled={disabled}
                    label="Postal Code"
                    control={control}
                />

                <HookFormSelect
                    name="location.timezone"
                    disabled={disabled}
                    label="Timezone"
                    options={IANATimezoneOptions}
                />

                <HookFormCheckbox
                    name="location.includeCoordinates"
                    disabled={disabled}
                    label="Include Coordinates?"
                />

                {includeCoordinates && (
                    <>
                        <HookFormInput
                            name="location.coordinates.coordinates.0"
                            disabled={disabled}
                            label="Longitude"
                            control={control}
                        />

                        <HookFormInput
                            name="location.coordinates.coordinates.1"
                            disabled={disabled}
                            label="Latitude"
                            control={control}
                        />
                    </>
                )}
            </div>
        </fieldset>
    )
        ;
}