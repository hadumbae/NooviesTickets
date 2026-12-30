/**
 * @fileoverview Provides a list of IANA timezone options for use in select inputs.
 */

import {ReactSelectOption} from "@/shared/_types/input/ReactSelectOption.ts";
import {getTimeZones} from "@vvo/tzdb";

/** Timezone select options, labelled by IANA name ("Asia/Bangkok") and sorted by name. */
export const IANATimezoneOptions: ReactSelectOption[] = getTimeZones()
    .map(({name}) => ({value: name, label: name}))
    .sort((a, b) => a.value.localeCompare(b.value));
