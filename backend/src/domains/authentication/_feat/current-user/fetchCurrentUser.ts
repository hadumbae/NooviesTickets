/**
 * @fileoverview Looks up the logged-in user for the current-user endpoint.
 */

import createHttpError from "http-errors";
import {Types} from "mongoose";
import {UserModel} from "@/domains/users/_models/user/User.model";
import {AuthUserSchema, type AuthUser} from "@/domains/authentication/_validation/AuthUserSchema";

type FetchConfig = {
    userID: Types.ObjectId;
};

/**
 * Reads the user fresh from the database rather than trusting the JWT's copy, so a user
 * deactivated or deleted since the token was issued is rejected straight away.
 */
export async function fetchCurrentUser({userID}: FetchConfig): Promise<AuthUser> {
    const user = await UserModel.findById(userID).select("_id name email uniqueCode status roles").lean();

    if (!user || user.status !== "ACTIVE") {
        throw createHttpError(401, "Authentication required: User not found or inactive.");
    }

    const {data, success} = AuthUserSchema.safeParse(user);
    if (!success) {
        throw createHttpError(500, "Unable to load the current user. Please try again.");
    }

    return data;
}
