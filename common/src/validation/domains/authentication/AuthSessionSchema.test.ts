import {z} from "zod";
import {expect} from "vitest";
import {AuthSessionSchema} from "./AuthSessionSchema";
import {generateAuthLoginPayloadSchema} from "./generateAuthLoginPayloadSchema";
import {createSchemaTests, SchemaTestTask} from "../../../utility/testing/createSchemaTests";

const validSession = {
    refreshBy: "2026-12-11T10:12:00.000Z",
    expiresAt: "2026-12-11T10:15:00.000Z",
};

const sessionTasks: SchemaTestTask<typeof AuthSessionSchema>[] = [
    {success: true, description: "valid UTC session timing", values: [validSession]},
    {
        success: false,
        description: "invalid, non-UTC or missing values",
        values: [
            {},
            {...validSession, refreshBy: "2026-12-11T10:12:00.000+08:00"},
            {...validSession, expiresAt: "not a date"},
            {refreshBy: validSession.refreshBy},
        ],
    },
];

createSchemaTests({
    name: "AuthSessionSchema",
    schema: AuthSessionSchema,
    suites: [{description: "session timing", tasks: sessionTasks}],
});

const PayloadSchema = generateAuthLoginPayloadSchema(z.object({name: z.string()}));

const payloadTasks: SchemaTestTask<typeof PayloadSchema>[] = [
    {
        success: true,
        description: "valid payload keeps user and timing",
        values: [{...validSession, user: {name: "Jane Doe"}}],
        callback: (result) => {
            if (result.success) expect(result.data.user.name).toBe("Jane Doe");
        },
    },
    {
        success: false,
        description: "invalid, user fails the injected schema",
        values: [{...validSession, user: {name: 1}}, validSession],
    },
];

createSchemaTests({
    name: "generateAuthLoginPayloadSchema",
    schema: PayloadSchema,
    suites: [{description: "login payload", tasks: payloadTasks}],
});
