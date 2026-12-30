/**
 * @fileoverview Higher-order factory function for creating reusable form container components integrated with React Hook Form and TanStack Query mutations.
 */

import {ReactElement, ReactNode, useRef} from "react";
import {DefaultValues, FieldValues} from "react-hook-form";
import {Form} from "@/views/shared/_comp/ui/form.tsx";
import {FormValuesConfig, MutationFormResetConfig, MutationResponseConfig} from "@/shared/_feat/submit-data";
import {useGenerateFormID} from "@/shared/_feat/generate-form-keys";
import {BaseFormContextProvider} from "@/shared/_feat/generic-form-context";
import {createFormSubmitHandler} from "@/shared/_feat/forms/createFormSubmitHandler.ts";
import {FormContainerFactoryConfig} from "@/shared/_feat/forms/FormFactoryTypes.ts";

/** Props for the generated SubmitForm container component. */
export type FactoryFormContainerProps<
    TFormValues extends FieldValues,
    TForm extends FieldValues = TFormValues,
    TEditEntity = unknown,
    TReturns = void,
    TMutConfig = void,
> = MutationResponseConfig<TReturns, TForm> & MutationFormResetConfig & FormValuesConfig<TFormValues, TEditEntity> & {
    resetValues?: DefaultValues<TFormValues>;
    children: ReactNode;
} & (TMutConfig extends void ? { mutConfig?: never } : { mutConfig: TMutConfig });

/**
 * Creates a specialised form container component that encapsulates form provider setup, layout context, and async mutation handling.
 */
export function createFormContainer<
    TFormValues extends FieldValues,
    TForm extends FieldValues = TFormValues,
    TEditEntity = unknown,
    TReturns = void,
    TMutConfig = void,
>(
    params: FormContainerFactoryConfig<TFormValues, TForm, TEditEntity, TReturns, TMutConfig>
): (props: FactoryFormContainerProps<TFormValues, TForm, TEditEntity, TReturns, TMutConfig>) => ReactElement {
    const {formName, useSubmitForm, mutation} = params;

    function SubmitForm(
        props: FactoryFormContainerProps<TFormValues, TForm, TEditEntity, TReturns, TMutConfig>
    ): ReactElement {
        const {children, presetValues, editEntity, mutConfig, resetValues, ...submitConfig} = props;

        const formID = useGenerateFormID(formName);

        const form = useSubmitForm({presetValues, editEntity});
        const {mutateAsync, isPending, isError} = mutation(mutConfig as TMutConfig);

        const handleSubmit = createFormSubmitHandler({
            form,
            mutateAsync,
            resetValues,
            ...submitConfig,
        });

        const inFlight = useRef(false);
        const isBusy = isPending || form.formState.isSubmitting;

        const submitData = async (values: TForm): Promise<void> => {
            if (inFlight.current) return;
            inFlight.current = true;

            try {
                await handleSubmit(values);
            } finally {
                inFlight.current = false;
            }
        };


        return (
            <BaseFormContextProvider
                formID={formID}
                isPending={isBusy}
                isError={isError}
                isEditing={!!editEntity}
                submitHandler={submitData}
            >
                <Form {...form}>
                    <form
                        id={formID}
                        onSubmit={form.handleSubmit(
                            // Cast because TS can't verify proper type
                            submitData as Parameters<typeof form.handleSubmit>[0],
                            (errors) => console.error("Form Errors: ", {formID, errors})
                        )}
                    >
                        {children}
                    </form>
                </Form>
            </BaseFormContextProvider>
        );
    }

    return SubmitForm;
}