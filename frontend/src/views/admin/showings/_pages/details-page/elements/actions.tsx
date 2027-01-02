/**
 * @fileoverview Action container for the Showing details page providing cancel and delete dialogs.
 */

import {Dispatch, ReactElement, SetStateAction} from "react";
import {ObjectIdString} from "@noovies-tickets/common";
import {ShowingDeleteWarningDialog} from "@/views/admin/showings/_feat/showing-delete-warning";
import {ShowingCancelWarningDialog} from "@/views/admin/showings/_feat/showing-cancel-warning";
import {useNavigateToShowingIndex} from "@/domains/showings/_feat/navigation";
import {useIsDeletingUIContext, useIsDeletingUIContextActions} from "@/shared/_ctx/ui";

/** Props for the ShowingDetailsPageActions component. */
type ActionProps = {
    className?: string
    showingID: ObjectIdString;
    isCancelling: boolean;
    setIsCancelling: Dispatch<SetStateAction<boolean>>;
};

/**
 * Renders the action dialogs for a specific showing: cancel and delete.
 */
export function ShowingDetailsPageActions(
    {className, showingID, isCancelling, setIsCancelling}: ActionProps
): ReactElement {
    const isDeleting = useIsDeletingUIContext();
    const {toggle: toggleDeleting} = useIsDeletingUIContextActions();

    const navigateToIndex = useNavigateToShowingIndex();

    return (
        <div className={className}>
            <ShowingCancelWarningDialog
                _id={showingID}
                isOpen={isCancelling}
                setIsOpen={setIsCancelling}
            />

            <ShowingDeleteWarningDialog
                _id={showingID}
                isOpen={isDeleting}
                setIsOpen={toggleDeleting}
                onSubmitSuccess={() => navigateToIndex()}
                successMessage="Removed."
                hardDelete={false}
            />
        </div>
    );
}