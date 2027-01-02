/**
 * @fileoverview Mutation hook for cancelling a movie showing.
 */

import {useMutation, UseMutationResult, useQueryClient} from "@tanstack/react-query";
import {ObjectIdString} from "@noovies-tickets/common";
import {validateData} from "@/shared/_feat/validate-data/validateData.ts";
import {Showing, ShowingSchema} from "@/domains/showings/_schema/showing/ShowingSchema.ts";
import {patchCancelShowing} from "@/domains/showings/_feat/showing-actions/cancel-showing/patchCancelShowing.ts";
import {ShowingActionsQueryKeys} from "@/domains/showings/_feat/showing-actions/queryKeys.ts";

/** Variables for the cancel showing mutation. */
export type CancelShowingVariables = {
    _id: ObjectIdString;
};

/**
 * Cancels a showing through the admin cancel action and refreshes every showing query.
 *
 * The backend only cancels `SCHEDULED` or `SOLD_OUT` showings, and queues its live reservations
 * for cancellation.
 */
export function useCancelShowingMutation(): UseMutationResult<Showing, unknown, CancelShowingVariables> {
    const queryClient = useQueryClient();

    const cancelShowing = async ({_id}: CancelShowingVariables) => {
        const {result} = await patchCancelShowing({_id});

        const {data: parsed, success, error} = validateData({
            data: result,
            schema: ShowingSchema,
            message: "Invalid data received.",
        });

        if (!success) throw error;
        return parsed;
    };

    const onSuccess = () => {
        queryClient.invalidateQueries({queryKey: ["showings"], exact: false});
    };

    return useMutation({
        mutationKey: ShowingActionsQueryKeys.cancel(),
        mutationFn: cancelShowing,
        onSuccess,
    });
}
