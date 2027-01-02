/**
 * @fileoverview Page component for creating a new showing in the admin panel.
 */
import {ReactElement} from 'react';
import {PageHeader} from "@/views/shared/_comp";
import {PageFlexWrapper} from "@/views/shared/_comp/page";
import {Card, CardContent} from "@/views/shared/_comp/ui";

import {ShowingDetails} from "@/domains/showings/_schema/showing/ShowingDetailsSchema.ts";
import {useNavigateToShowingDetails} from "@/domains/showings/_feat/navigation/useNavigateToShowingDetails.ts";
import {ShowingSubmitForm, ShowingSubmitFormView} from "@/views/admin/showings/_feat";
import {ShowingSubmitStorageKey} from "@/domains/showings/_feat";
import {ShowingCreateBreadcrumbs} from "@/views/admin/showings/_pages/create-page/breadcrumbs.tsx";

/**
 * Renders the full page layout and form container for creating a new showing.
 */
export function ShowingCreatePage(): ReactElement {
    const navigate = useNavigateToShowingDetails();
    const onShowingCreated = ({slug}: ShowingDetails) => {
        navigate({slug, message: "Navigate to showing after creation."});
    }

    return (
        <PageFlexWrapper>
            <PageHeader
                title="Create Showings"
                description="Enter details and press on `Create Showing` to create showings."
                breadcrumbs={<ShowingCreateBreadcrumbs/>}
            />

            <Card>
                <CardContent className="p-3">
                    <ShowingSubmitForm
                        localStorageKey={ShowingSubmitStorageKey}
                        onSubmitSuccess={onShowingCreated}
                        resetOnSuccess={true}
                    >
                        <ShowingSubmitFormView submitLabel="Create Showing"/>
                    </ShowingSubmitForm>
                </CardContent>
            </Card>
        </PageFlexWrapper>
    );
}
