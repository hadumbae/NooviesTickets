/**
 * @fileoverview Form view component for the seat details panel in the admin interface.
 */

import {ReactElement} from "react";
import {TheatreSeatSubmitFormActions} from "@/views/admin/theatre-seats/_feat/submit-data/view/TheatreSeatSubmitFormActions.tsx";
import {TheatreSeatSubmitFormView} from "@/views/admin/theatre-seats/_feat/submit-data/view/TheatreSeatSubmitFormView.tsx";
import {HideFields} from "@/shared/_types";
import {TheatreSeatFormValues} from "@/domains/theatre-seats/_feat/submit-data/schema/TheatreSeatFormSchema.ts";

/**
 * Renders the seat context panel form view containing the "submit" and "reset" buttons.
 *
 * Theatre and screen are hidden (which hides the whole "Details" fieldset): the panel is only
 * reachable from a screen's page, so both are already fixed by the seat being edited.
 */
export function TheatreSeatContextPanelFormView(): ReactElement {
    const hideFields: HideFields<TheatreSeatFormValues> = {
        theatre: true,
        screen: true,
    };

    return (
        <div className="space-y-5">
            <TheatreSeatSubmitFormView hideFields={hideFields} isNestedView={true}/>
            <TheatreSeatSubmitFormActions/>
        </div>
    );
}
