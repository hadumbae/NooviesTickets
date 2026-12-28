/**
 * @fileoverview Component for displaying metadata and basic information of a movie in a card format.
 */

import {ReactElement} from "react";
import {Separator} from "@/views/shared/_comp/ui";
import {formatMovieRuntime} from "@/domains/movies/_feat/formatters/formatMovieRuntime.ts";
import {ISO3166Alpha2CountryLabelMap} from "@noovies-tickets/common";
import {ISO6391LanguageLabels} from "@/shared/_const";
import {MovieDetails} from "@/domains/movies/_schema/movie/MovieDetailsSchema.ts";
import {LabelContentList, NoneSpan} from "@/views/shared/_comp";
import {BadgeList} from "@/views/shared/_comp/badges";
import {MovieBannerImageCollapsible} from "@/views/admin/movies/_comp/banner-image";

/** Props for the MovieDetailsCardMetaSection component. */
type SectionProps = {
    movie: MovieDetails;
};

/** Renders a section containing movie details such as title, genres, runtime, and origin. */
export function MovieDetailsCardMetaSection(
    {movie: {title, originalTitle, tagline, originalLanguage, country, runtime, genres, bannerImage}}: SectionProps
): ReactElement {
    const movieDuration = formatMovieRuntime(runtime);
    const countryName = ISO3166Alpha2CountryLabelMap[country] ?? country?.toUpperCase() ?? "Unknown";
    const originalLanguageName = ISO6391LanguageLabels[originalLanguage] ?? originalLanguage?.toUpperCase() ?? "Unknown";

    const genreBadges = genres.length > 0
        ? <BadgeList variant={"default"} entries={genres.map(({_id, name}) => ({key: _id, text: name}))}/>
        : <NoneSpan/>;

    return (
        <section className="space-y-3">
            <div>
                <h2 className="primary-text text-lg font-bold">Basic Information</h2>
                <Separator/>
            </div>

            <LabelContentList classNames={{list: "gap-x-10", content: "truncate"}} items={[
                {key: "origTitle", label: "Original Title", content: originalTitle ?? title},
                {key: "tagline", label: "Tagline", content: tagline || <NoneSpan/>},
                {key: "genres", label: "Genres", content: genreBadges},
                {key: "runtime", label: "Runtime", content: movieDuration},
                {key: "country", label: "Country", content: countryName},
                {key: "origLan", label: "Original Language", content: originalLanguageName},
            ]}/>

            {
                bannerImage && (
                    <MovieBannerImageCollapsible url={bannerImage?.secure_url}/>
                )
            }
        </section>
    );
}