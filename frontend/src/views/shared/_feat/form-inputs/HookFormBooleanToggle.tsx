/**
 * @fileoverview Yes / No / None toggle component integrated with React Hook Form.
 */

import {ReactElement} from "react";
import {cn} from "@/shared/_feat";
import {HookFormInputControlProps} from "@/shared/_types/input/HookFormInputProps.ts";
import {ControllerProps, FieldValues, useFormContext} from "react-hook-form";
import {Check, Minus, X} from "lucide-react";
import {Button, FormControl, FormField, FormItem, FormLabel,} from "@/views/shared/_comp/ui";

/**
 * Renders a labelled button that cycles a boolean filter between None (`""`), Yes (`"true"`) and No (`"false"`).
 *
 * None means "don't filter", so pair it with a schema that reads `""` as undefined,
 * such as `preprocessEmptyToUndefined(URLParamBooleanSchema)`.
 */
export function HookFormBooleanToggle<TValues extends FieldValues>(
    {name, label, className, disabled}: Omit<HookFormInputControlProps<TValues>, "control">
): ReactElement {
    const {control} = useFormContext<TValues>();

    const options = [
        {label: "None", value: "", color: "text-muted-foreground", icon: Minus},
        {label: "Yes", value: "true", color: "text-green-600 dark:text-green-600", icon: Check},
        {label: "No", value: "false", color: "text-red-600 dark:text-red-600", icon: X},
    ];

    const renderField: ControllerProps<TValues>["render"] = ({field}) => {
        const currentIndex = options.findIndex(opt => opt.value === String(field.value ?? ""));
        const nextIndex = (currentIndex + 1) % options.length;
        const current = options[currentIndex] ?? options[0];

        return (
            <FormItem className={cn(
                "flex items-center justify-between space-y-0",
                "rounded-md border px-3 py-1",
                className,
            )}>
                {label && <FormLabel className="text-sm font-bold">{label}</FormLabel>}

                <FormControl>
                    <Button
                        variant="ghost"
                        type="button"
                        size="sm"
                        disabled={disabled}
                        className={cn("gap-2 font-bold", current.color)}
                        onClick={() => field.onChange(options[nextIndex].value)}
                    >
                        <current.icon size={16}/>
                        <span>{current.label}</span>
                    </Button>
                </FormControl>
            </FormItem>
        );
    }

    return (
        <FormField control={control} name={name} render={renderField}/>
    );
}
