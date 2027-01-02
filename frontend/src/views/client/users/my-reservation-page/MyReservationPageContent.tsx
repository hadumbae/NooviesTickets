/**
 * @fileoverview Composes the reservation detail, seating, and action sections for the user reservation page.
 */


import {formatReservationDetails} from "@/domains/reservations/_feat/formatters/formatReservationDetails.ts";
import {PageFlexWrapper} from "@/views/shared/_comp/page";
import {MyReservationPageHeader} from "@/views/client/users/my-reservation-page/headers/header.tsx";
import {
    MyReservationInfoCard
} from "@/views/client/users/my-reservation-page/card/MyReservationInfoCard.tsx";
import {
    MyReservationSeatingCard
} from "@/views/client/users/my-reservation-page/card/MyReservationSeatingCard.tsx";
import {
    MyReservationStatusActions
} from "@/views/client/users/my-reservation-page/mutations/MyReservationStatusActions.tsx";
import {useLoggedNavigate} from "@/shared/_feat/navigation/useLoggedNavigate.ts";
import {PopulatedReservation} from "@/domains/reservations/_schema/model";
import {useJoinReservationRoom} from "@/domains/reservations";
import {CurrentUserReservationQueryKeys} from "@/domains/reservations/_feat/fetch-current-user-reservations";
import {ReactElement, useEffect} from "react";

/** Props for the MyReservationPageContent component. */
type ContentProps = {
    reservation: PopulatedReservation;
    setTitle: (title: string) => void;
};

/**
 * Renders the reservation details view including conditional seating maps and status management actions.
 */
export function MyReservationPageContent(
    {reservation, setTitle}: ContentProps
): ReactElement {
    const navigate = useLoggedNavigate();

    useJoinReservationRoom({
        reservationId: reservation._id,
        additionalInvalidateKeys: [CurrentUserReservationQueryKeys.slug({slug: reservation.slug})],
    });

    useEffect(() => {
        setTitle(reservation.uniqueCode);
    }, [reservation, setTitle]);

    const {
        _id,
        reservationType,
        status,
        _ids: {showingID},
        formatted: {movieReleaseDate, movieGenres},
        showing: {movie: {title, posterImage}, config: {isSpecialEvent}},
    } = formatReservationDetails(reservation);

    const navigateToReservations = () => {
        navigate({
            level: "log",
            to: "/account/reservations",
            message: `Navigate after reservation update.`,
            component: MyReservationStatusActions.name,
        });
    }

    return (
        <PageFlexWrapper>
            <MyReservationPageHeader
                movieTitle={title}
                posterImage={posterImage}
                genreNames={movieGenres}
                releaseYear={movieReleaseDate}
                isSpecialEvent={isSpecialEvent}
            />

            <MyReservationInfoCard
                reservation={reservation}
            />

            {
                reservationType === "RESERVED_SEATS" &&
                <MyReservationSeatingCard
                    showingID={showingID}
                    selectedSeating={reservation.selectedSeating!}
                />
            }

            {
                (status === "RESERVED" || status === "PAID") &&
                <MyReservationStatusActions
                    reservationID={_id}
                    onSubmitSuccess={navigateToReservations}
                    status={status}
                />
            }
        </PageFlexWrapper>
    );
}
