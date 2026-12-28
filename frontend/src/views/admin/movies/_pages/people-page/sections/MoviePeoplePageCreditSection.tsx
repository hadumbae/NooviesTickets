/**
 * @fileoverview Section component for displaying and paginating movie credits filtered by department.
 */

import {ReactElement} from "react";
import {Loader2} from "lucide-react";
import {cn} from "@/shared/_feat";
import {PaginatedItems} from "@/shared/_types";
import {generatePaginationSchema, ObjectIdString} from "@noovies-tickets/common";
import {PageSectionHeader} from "@/views/shared/_comp/page";
import {QueryDataLoader} from "@/views/shared/_feat";
import {EmptyArrayContainer} from "@/views/shared/_comp/text-display/EmptyArrayContainer.tsx";
import {PaginationRangeButtons} from "@/views/shared/_comp";
import {MovieCastCreditCard, MovieCrewCreditCard} from "@/views/admin/movie-credits/_feat";

import {RoleTypeDepartment} from "@noovies-tickets/common";
import {MovieCreditDetails, MovieCreditDetailsSchema, useFetchPaginatedMovieCredits} from "@/domains/movie-credits";

/** Props for the MoviePeoplePageCreditSection component. */
type SectionProps = {
    department: RoleTypeDepartment;
    movieID: ObjectIdString;
    page: number;
    perPage: number;
    setPage: (page: number) => void;
    className?: string;
};

/** Displays a paginated list of movie credits for a specific department within the movie people page. */
export function MoviePeoplePageCreditSection(
    {className, movieID, department, page, perPage, setPage}: SectionProps
): ReactElement {
    const query = useFetchPaginatedMovieCredits({
        schema: generatePaginationSchema(MovieCreditDetailsSchema),
        page,
        perPage,
        queries: {movie: movieID, department, sortByBillingOrder: 1},
        config: {populate: true, virtuals: true},
    });

    // True while a refetch runs over data already on screen: after a create, edit or delete, or a page change.
    const isRefreshing = query.isFetching && !query.isPending;

    return (
        <section className={cn("space-y-4", className)}>
            <div className="flex items-center gap-2">
                <PageSectionHeader text="Credits"/>
                {isRefreshing && <Loader2 aria-label="Loading credits" className="h-4 w-4 animate-spin text-muted-foreground"/>}
            </div>

            <QueryDataLoader query={query}>
                {({totalItems, items: credits}: PaginatedItems<MovieCreditDetails>) => {
                    if (credits.length === 0) {
                        return (
                            <EmptyArrayContainer
                                text="There Are No Credits"
                                className="h-28"
                            />
                        );
                    }

                    return (
                        <div
                            aria-busy={isRefreshing}
                            className={cn("space-y-5 transition-opacity", isRefreshing && "opacity-50 pointer-events-none")}
                        >
                            <div className="grid grid-cols-1 gap-2">
                                {credits.map((credit) => (
                                    credit.department === "CREW"
                                        ? <MovieCrewCreditCard key={credit._id} credit={credit}/>
                                        : <MovieCastCreditCard key={credit._id} credit={credit}/>
                                ))}
                            </div>

                            <PaginationRangeButtons
                                page={page}
                                perPage={perPage}
                                totalItems={totalItems}
                                setPage={setPage}
                            />
                        </div>
                    );
                }}
            </QueryDataLoader>
        </section>
    );
}