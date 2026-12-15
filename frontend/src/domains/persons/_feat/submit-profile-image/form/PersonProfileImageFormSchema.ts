/**
 * @fileoverview Validation schemas and types for the person profile image upload form.
 */

import {z} from "zod";
import {refineRequireImageFile} from "@/shared/_feat/handle-image-upload";
import {FileInstanceSchema} from "@/shared/_schemas/file-uploads";
import {AnyValues} from "@/shared/_types";

/** Base schema for the person profile image upload form. */
export const PersonProfileImageFormBaseSchema = z.object({
    profileImage: FileInstanceSchema,
});

/** Profile image upload form: requires a non-empty image of an accepted type (the shared `AcceptedImageTypeConstant`). */
export const PersonProfileImageFormSchema = PersonProfileImageFormBaseSchema
    .superRefine(refineRequireImageFile({field: "profileImage"}));

/** Validated profile image form data. */
export type PersonProfileImageFormData = z.infer<typeof PersonProfileImageFormSchema>;

/** Raw profile image form values. */
export type PersonProfileImageFormValues = AnyValues<PersonProfileImageFormData>;
