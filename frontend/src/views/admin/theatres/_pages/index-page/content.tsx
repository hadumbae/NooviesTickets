/**
 * @fileoverview Presentation component for the Theatre Index page content.
 */

import {ReactElement, useState} from "react";
import {PageFlexWrapper} from "@/views/shared/_comp/page";
import {Button} from "@/views/shared/_comp/ui";
import {PageHeader, PaginationRangeButtons} from "@/views/shared/_comp";
import {EmptyArrayContainer} from "@/views/shared/_comp/text-display/EmptyArrayContainer.tsx";

import {TheatreDetails} from "@/domains/theatres/_schema/theatre";
import {TheatreIndexCard} from "@/views/admin/theatres/_comp";
import {Plus} from "lucide-react";
import {
    TheatreIndexQueryOptionsFormSection,
    TheatreSubmitForm,
    TheatreSubmitFormPanel
} from "@/views/admin/theatres/_feat";

/** Props for the TheatreIndexPageContent component. */
type ContentProps = {
    theatres: TheatreDetails[];
    totalItems: number;
    page: number;
    perPage: number;
    setPage: (page: number) => void;
};

/**
 * Renders the primary grid layout and controls for managing theatres.
 */
export function TheatreIndexPageContent(
    {theatres, page, perPage, setPage, totalItems}: ContentProps
): ReactElement {
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    return (
        <PageFlexWrapper>
            <PageHeader
                title="Theatres"
                description="Manage physical cinema locations, total seating capacities, and regional address settings."
                actions={
                    // Stays on the index page after a create: the form clears so the next theatre can be added.
                    <TheatreSubmitForm successMessage="Theatre created." resetOnSuccess>
                        <TheatreSubmitFormPanel isOpen={isSubmitting} setIsOpen={setIsSubmitting}>
                            <Button variant="link" size="sm" aria-label="Add a new theatre">
                                <Plus/> Theatre
                            </Button>
                        </TheatreSubmitFormPanel>
                    </TheatreSubmitForm>
                }
            />

            <TheatreIndexQueryOptionsFormSection/>

            {theatres.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {theatres.map((theatre) => (
                        <TheatreIndexCard
                            key={theatre._id}
                            theatre={theatre}
                        />
                    ))}
                </div>
            ) : (
                <EmptyArrayContainer
                    className="flex-1"
                    text="There are no theatres."
                />
            )}

            <PaginationRangeButtons
                page={page}
                perPage={perPage}
                totalItems={totalItems}
                setPage={setPage}
            />
        </PageFlexWrapper>
    );
}