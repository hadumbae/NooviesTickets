/**
 * @fileoverview Popover menu providing administrative actions for a specific showing.
 */

import {ReactElement, ReactNode} from "react";
import {LoggedLink} from "@/views/shared/_feat/navigation/LoggedLink.tsx";
import {SlugString} from "@noovies-tickets/common";
import {Button, buttonVariants, Popover, PopoverContent, PopoverTrigger} from "@/views/shared/_comp/ui";
import {useIsDeletingUIContextActions} from "@/shared/_ctx/ui";

/** Props for the ShowingOptions component. */
type OptionProps = {
    children?: ReactNode;
    showingSlug: SlugString;
    onCancel?: () => void;
};

/** Renders a popover with edit, cancel and delete actions for a movie showing. */
export function ShowingDetailsPageToggles(
    {children, showingSlug, onCancel}: OptionProps
): ReactElement {
    const {open: openDeleting} = useIsDeletingUIContextActions();

    return (
        <Popover>
            <PopoverTrigger asChild>
                {children}
            </PopoverTrigger>

            <PopoverContent className="w-40 flex flex-col p-0">
                <LoggedLink
                    className={buttonVariants({variant: "link"})}
                    to={`/admin/showings/edit/${showingSlug}`}
                >
                    Edit
                </LoggedLink>

                {
                    onCancel && (
                        <Button variant="link" onClick={onCancel}>
                            Cancel Showing
                        </Button>
                    )
                }

                <Button variant="link" onClick={() => openDeleting()}>
                    Delete
                </Button>
            </PopoverContent>
        </Popover>
    );
}
