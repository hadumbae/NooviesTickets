/**
 * @fileoverview Navigation controls for a multi-step form.
 */

import {ReactElement} from "react";
import {Button} from "@/views/shared/_comp/ui/button.tsx";
import {ChevronLeft, ChevronRight, Loader, RefreshCw} from "lucide-react";
import {useMultiStepFormSetterContext} from "@/shared/_feat/multi-step-form/hooks/useMultiStepFormSetterContext.ts";
import {useBaseMultiStepFormContext} from "@/shared/_feat/multi-step-form/hooks/useBaseMultiStepFormContext.ts";

/** Props for the MultiStepFormStepButtons component. */
type ButtonProps = {
    /** Text of the submit button on the last step. Defaults to "Submit". */
    submitLabel?: string;
};

/**
 * Renders navigation and submission buttons for a wizard-style form.
 *
 * While the form's mutation is pending, every button is disabled and the submit button shows a spinner.
 */
export function MultiStepFormStepButtons({submitLabel = "Submit"}: ButtonProps): ReactElement {
    const {isLastStep, isFirstStep, changeStep, resetForm} = useMultiStepFormSetterContext();
    const {isPending} = useBaseMultiStepFormContext();

    return (
        <div className="grid grid-cols-3 gap-4">
            {
                !isFirstStep() ? (
                    <Button variant="secondary" type="button" onClick={() => changeStep(-1)} disabled={isPending}>
                        <ChevronLeft/>
                    </Button>
                ) : (
                    <div></div>
                )
            }

            <Button variant="outline" type="button" onClick={() => resetForm()} aria-label="Reset form" disabled={isPending}>
                <RefreshCw className="hover:animate-spin"/>
            </Button>

            {
                !isLastStep() && (
                    <Button variant="secondary" type="button" onClick={() => changeStep(1)}>
                        <ChevronRight/>
                    </Button>
                )
            }

            {
                isLastStep() && (
                    <Button variant="primary" type="submit" className="w-full" disabled={isPending}>
                        {isPending ? <Loader className="animate-spin"/> : submitLabel}
                    </Button>
                )
            }
        </div>
    );
}
