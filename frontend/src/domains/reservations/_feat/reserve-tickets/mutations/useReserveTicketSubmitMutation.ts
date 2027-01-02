/**
 * @fileoverview Mutation hook for submitting ticket reservation data to the API.
 */

import {useMutation, UseMutationResult, useQueryClient} from "@tanstack/react-query";
import {validateData} from "@/shared/_feat";
import {ReserveTicketMutationKeys} from "./mutationKeys";
import {PopulatedReservation, PopulatedReservationSchema,} from "@/domains/reservations/_schema/model";
import {ReserveTicketFormData} from "@/domains/reservations/_feat/reserve-tickets/schema";
import {postReserveTicket} from "@/domains/reservations/_feat/reserve-tickets/repository";
import {
    CurrentUserReservationQueryKeys
} from "@/domains/reservations/_feat/fetch-current-user-reservations/keys/CurrentUserReservationQueryKeys.ts";

/**
 * React Query mutation hook for submitting and validating ticket reservations.
 *
 * On success, refreshes the user's cached reservations so the new booking shows in their list.
 */
export function useReserveTicketSubmitMutation(): UseMutationResult<PopulatedReservation, unknown, ReserveTicketFormData> {
    const queryClient = useQueryClient();

    const reserveTickets = async (values: ReserveTicketFormData) => {
        const {result} = await postReserveTicket(values);

        const {data: parsedData, success, error} = validateData({
            data: result,
            schema: PopulatedReservationSchema,
            message: "Invalid data.",
        });

        if (!success) throw error;
        return parsedData;
    };

    const onSuccess = () => {
        queryClient.invalidateQueries({queryKey: CurrentUserReservationQueryKeys.all, exact: false});
    };

    return useMutation({
        mutationKey: ReserveTicketMutationKeys.reserve(),
        mutationFn: reserveTickets,
        onSuccess,
    });
}
