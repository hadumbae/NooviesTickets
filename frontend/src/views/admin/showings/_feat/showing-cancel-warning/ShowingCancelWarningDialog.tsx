/**
 * @fileoverview A confirmation dialog for cancelling a specific showing.
 */

import {MouseEvent, ReactElement} from "react";
import {Loader} from "lucide-react";
import {ObjectIdString} from "@noovies-tickets/common";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/views/shared/_comp/ui";
import {UIOpenStateProps} from "@/shared/_types";
import {handleMutationCallback, handleSubmitResponseError} from "@/shared/_feat";
import {useCancelShowingMutation} from "@/domains/showings/_feat/showing-actions";

/** Props for the ShowingCancelWarningDialog component. */
type DialogProps = UIOpenStateProps & {
    _id: ObjectIdString;
};

/**
 * Asks for confirmation, then cancels the showing through the cancel action.
 *
 * Stays open while the request runs and closes once it succeeds.
 */
export function ShowingCancelWarningDialog(
    {_id, isOpen, setIsOpen}: DialogProps
): ReactElement {
    const {mutateAsync, isPending} = useCancelShowingMutation();

    const cancelShowing = async (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();

        try {
            await mutateAsync({_id});
            handleMutationCallback({messageType: "success", message: "Showing cancelled."});
            setIsOpen(false);
        } catch (error: unknown) {
            handleSubmitResponseError({error});
        }
    };

    return (
        <AlertDialog open={isOpen} onOpenChange={(open) => !isPending && setIsOpen(open)}>
            <AlertDialogContent className="default-container">
                <AlertDialogHeader>
                    <AlertDialogTitle className="primary-text">Proceed to cancel showing?</AlertDialogTitle>
                    <AlertDialogDescription>
                        The showing will be closed to bookings, and all of its active reservations will be
                        cancelled. This cannot be undone. Do you want to proceed?
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel className="dialog-close-btn" disabled={isPending}>
                        Back
                    </AlertDialogCancel>
                    <AlertDialogAction onClick={cancelShowing} className="dialog-action-btn" disabled={isPending}>
                        {isPending ? <Loader className="animate-spin"/> : "Cancel Showing"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
