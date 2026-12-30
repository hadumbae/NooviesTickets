/**
 * @fileoverview Provides select options for ISO 3166-1 alpha-2 country codes.
 */

import {ReactSelectOption} from "@/shared/_types/input/ReactSelectOption.ts";
import {ISO3166Alpha2CodeConstant, ISO3166Alpha2CountryLabelMap} from "@noovies-tickets/common";

/** Country select options, valued by ISO 3166-1 alpha-2 code and sorted by name. */
export const ISO3166Alpha2CountryOptions: ReactSelectOption[] = ISO3166Alpha2CodeConstant
    .map((code): ReactSelectOption => ({
        value: code,
        label: ISO3166Alpha2CountryLabelMap[code],
    }))
    .sort((a, b) => String(a.label).localeCompare(String(b.label)));
