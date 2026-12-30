/**
 * @fileoverview Slide-over panel (Sheet) for creating or updating a Theatre.
 */

import {ReactElement, ReactNode} from 'react';
import {
    Button,
    ScrollArea,
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/views/shared/_comp/ui";
import {UIOpenStateProps} from "@/shared/_types";
import {FormViewProps} from "@/shared/_feat/submit-data/formTypes.ts";
import {TheatreSubmitFormView} from "@/views/admin/theatres/_feat/submit-data/views/TheatreSubmitFormView.tsx";
import {useBaseFormContext} from "@/shared/_feat/generic-form-context";
import {AnimatedLoader} from "@/views/shared/_comp/loaders/AnimatedLoader.tsx";

import {TheatreFormValues} from "@/domains/theatres/_feat/submit-data";

/** Props for the TheatreSubmitFormPanel component. */
type FormPanelProps = FormViewProps<TheatreFormValues> & UIOpenStateProps & {
    children?: ReactNode;
    isEditing?: boolean;
};

/**
 * Slide-over container that houses the Theatre submission form.
 */
export function TheatreSubmitFormPanel(
    {children, disableFields, className, isEditing, isOpen, setIsOpen}: FormPanelProps
): ReactElement {
    const {formID, isPending} = useBaseFormContext();

    const sheetTitle = `${isEditing ? "Update" : "Create"} Theatre`;
    const sheetDescription = `${isEditing ? "Update" : "Create"} theatres by submitting data.`;

    return (
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>{children ? children : "Open"}</SheetTrigger>
            <SheetContent className="flex flex-col">
                <SheetHeader>
                    <SheetTitle>{sheetTitle}</SheetTitle>
                    <SheetDescription>{sheetDescription}</SheetDescription>
                </SheetHeader>

                <ScrollArea className="flex-grow px-1">
                    <div className="space-y-4 px-1">
                        <TheatreSubmitFormView
                            disableFields={isPending ? {...disableFields, name: true, location: true} : disableFields}
                            className={className}
                        />
                        <Button variant="primary" form={formID} type="submit" disabled={isPending} className="w-full">
                            {isPending ? <AnimatedLoader/> : "Submit"}
                        </Button>
                    </div>
                </ScrollArea>
            </SheetContent>
        </Sheet>
    );
}