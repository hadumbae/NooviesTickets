/**
 * @fileoverview Type definitions for the customer profile overview repository.
 */

import {UserUniqueCode} from "@noovies-tickets/common";

/** Configuration for fetching a customer profile view. */
export type GetFetchCustomerProfileViewDataConfig = {
    customerID: UserUniqueCode
}